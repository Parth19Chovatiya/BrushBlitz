'use strict';

const path = require('path');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const { WebSocketServer } = require('ws');
const { RoomEngine } = require('./roomEngine');
const { generateRoomCode, sanitizeText } = require('./utils');
const { LANGUAGES, CATEGORIES } = require('./words');

const PORT = Number(process.env.PORT) || 3000;

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 * 1024 });

// In-memory room & directory maps for local Node.js development
const rooms = new Map(); // code -> { engine, clients: Map<id, ws> }
const directory = new Map(); // code -> summary

function sendWs(ws, event, data) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify({ event, data }));
  }
}

function createRoomInstance(code, isPrivate, initialSettings = {}) {
  const clients = new Map();
  const engine = new RoomEngine({
    code,
    isPrivate,
    initialSettings,
    sendTo: (clientId, event, data) => sendWs(clients.get(clientId), event, data),
    broadcast: (event, data, excludeId) => {
      for (const [id, ws] of clients.entries()) {
        if (id !== excludeId) sendWs(ws, event, data);
      }
    },
    onDirectoryUpdate: (summary) => {
      if (!summary) {
        directory.delete(code);
      } else {
        directory.set(code, summary);
      }
    },
  });
  const entry = { engine, clients };
  rooms.set(code, entry);
  return entry;
}

function findOrCreatePublicRoom(language) {
  const lang = LANGUAGES.includes(language) ? language : 'English';
  for (const entry of rooms.values()) {
    const e = entry.engine;
    const isListed = !e.isPrivate || e.settings.isPublicListed;
    if (isListed && e.settings.language === lang && e.players.length < e.settings.maxPlayers) {
      return entry;
    }
  }
  let code = generateRoomCode(6);
  while (rooms.has(code)) code = generateRoomCode(6);
  return createRoomInstance(code, false, {
    roomName: `${lang} Quick Play`,
    language: lang,
    isPublicListed: true,
    maxPlayers: 8,
  });
}

function getPublicDirectoryStats() {
  const publicRooms = [];
  let onlinePlayers = 0;
  for (const info of directory.values()) {
    onlinePlayers += info.humans || 0;
    if (info.isPublic && info.humans > 0) {
      publicRooms.push(info);
    }
  }
  publicRooms.sort((a, b) => b.humans - a.humans || b.updatedAt - a.updatedAt);
  return {
    languages: LANGUAGES,
    categories: CATEGORIES,
    onlinePlayers,
    totalRooms: directory.size,
    publicRooms,
  };
}

app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/api/meta', (req, res) => {
  res.json(getPublicDirectoryStats());
});

app.get('/api/rooms', (req, res) => {
  const stats = getPublicDirectoryStats();
  res.json({
    onlinePlayers: stats.onlinePlayers,
    totalRooms: stats.totalRooms,
    rooms: stats.publicRooms,
  });
});

// SPA fallback for invite URLs like /room/ABC123
app.use((req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

server.on('upgrade', (req, socket, head) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname !== '/ws') {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => {
    wss.emit('connection', ws, req, url);
  });
});

wss.on('connection', (ws, req, url) => {
  const clientId = crypto.randomUUID();
  const ip = req.socket?.remoteAddress || 'local';
  let activeRoom = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    const { event, data = {} } = msg || {};
    if (!event) return;

    if (event === 'join') {
      if (activeRoom) {
        activeRoom.engine.removePlayer(clientId);
        activeRoom.clients.delete(clientId);
        activeRoom = null;
      }
      const mode = data.mode || url.searchParams.get('mode') || 'public';
      const language = data.language || url.searchParams.get('language') || 'English';
      const roomCode = sanitizeText(data.roomCode || url.searchParams.get('room') || '', 10).toUpperCase();

      if (mode === 'create') {
        let code = generateRoomCode(6);
        while (rooms.has(code)) code = generateRoomCode(6);
        activeRoom = createRoomInstance(code, true, {
          roomName: `${sanitizeText(data.name, 16) || 'Host'}'s Room`,
          language: LANGUAGES.includes(language) ? language : 'English',
        });
      } else if (mode === 'join' && roomCode) {
        activeRoom = rooms.get(roomCode);
        if (!activeRoom) {
          sendWs(ws, 'error_msg', { message: `Room "${roomCode}" was not found.` });
          return;
        }
      } else {
        activeRoom = findOrCreatePublicRoom(language);
      }

      activeRoom.clients.set(clientId, ws);
      const ok = activeRoom.engine.addPlayer(clientId, {
        name: data.name,
        avatar: data.avatar,
        ip,
      });
      if (!ok) {
        activeRoom.clients.delete(clientId);
        activeRoom = null;
      }
      return;
    }

    if (activeRoom) {
      activeRoom.engine.handleEvent(clientId, event, data);
      if (event === 'leave_room') {
        activeRoom.clients.delete(clientId);
        if (activeRoom.engine.players.filter((p) => !p.isBot).length === 0) {
          activeRoom.engine.clearTimers();
          rooms.delete(activeRoom.engine.code);
          directory.delete(activeRoom.engine.code);
        }
        activeRoom = null;
      }
    }
  });

  ws.on('close', () => {
    if (activeRoom) {
      activeRoom.engine.removePlayer(clientId);
      activeRoom.clients.delete(clientId);
      if (activeRoom.engine.players.filter((p) => !p.isBot).length === 0) {
        activeRoom.engine.clearTimers();
        rooms.delete(activeRoom.engine.code);
        directory.delete(activeRoom.engine.code);
      }
      activeRoom = null;
    }
  });
});

server.listen(PORT, () => {
  console.log(`Scribble.io server running at http://localhost:${PORT}`);
});
