import { DurableObject } from 'cloudflare:workers';
import { RoomEngine } from '../server/roomEngine.js';
import { generateRoomCode, sanitizeText } from '../server/utils.js';
import { LANGUAGES, CATEGORIES } from '../server/words.js';

/**
 * Global Durable Object tracking live public rooms and total online players worldwide.
 */
export class RoomDirectoryDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS rooms (
          code TEXT PRIMARY KEY,
          data TEXT NOT NULL,
          updated_at INTEGER NOT NULL
        )
      `);
    });
  }

  pruneStale() {
    const cutoff = Date.now() - 10 * 60 * 1000;
    this.ctx.storage.sql.exec('DELETE FROM rooms WHERE updated_at < ?', cutoff);
  }

  async upsertRoom(summary) {
    if (!summary || !summary.code) return;
    if ((summary.humans || 0) <= 0) {
      this.ctx.storage.sql.exec('DELETE FROM rooms WHERE code = ?', summary.code);
      return;
    }
    this.ctx.storage.sql.exec(
      `INSERT INTO rooms (code, data, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(code) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
      summary.code,
      JSON.stringify(summary),
      Date.now()
    );
  }

  async deleteRoom(code) {
    this.ctx.storage.sql.exec('DELETE FROM rooms WHERE code = ?', code);
  }

  async listRooms() {
    this.pruneStale();
    const rows = this.ctx.storage.sql.exec('SELECT data FROM rooms ORDER BY updated_at DESC').toArray();
    const publicRooms = [];
    let onlinePlayers = 0;
    for (const row of rows) {
      try {
        const info = JSON.parse(row.data);
        onlinePlayers += info.humans || 0;
        if (info.isPublic && (info.humans || 0) > 0) {
          publicRooms.push(info);
        }
      } catch {}
    }
    publicRooms.sort((a, b) => (b.humans || 0) - (a.humans || 0) || (b.updatedAt || 0) - (a.updatedAt || 0));
    return {
      languages: LANGUAGES,
      categories: CATEGORIES,
      onlinePlayers,
      totalRooms: rows.length,
      publicRooms,
    };
  }

  async findPublicRoomCode(language = 'English') {
    const lang = LANGUAGES.includes(language) ? language : 'English';
    const { publicRooms } = await this.listRooms();
    const match = publicRooms.find(
      (r) => r.isPublic && r.language === lang && r.players < r.maxPlayers
    );
    if (match) return { code: match.code, isNew: false };
    return { code: generateRoomCode(6), isNew: true };
  }
}

/**
 * Per-room Durable Object hosting real-time WebSocket multiplayer via RoomEngine.
 */
export class GameRoomDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.clients = new Map(); // clientId -> WebSocket
    this.engine = null;
    this.roomCode = '';
  }

  ensureEngine(code, isPrivate, initialSettings = {}) {
    if (this.engine) return this.engine;
    this.roomCode = code;
    this.engine = new RoomEngine({
      code,
      isPrivate,
      initialSettings,
      sendTo: (clientId, event, data) => {
        const ws = this.clients.get(clientId);
        if (ws) {
          try {
            ws.send(JSON.stringify({ event, data }));
          } catch {}
        }
      },
      broadcast: (event, data, excludeId) => {
        const payload = JSON.stringify({ event, data });
        for (const [id, ws] of this.clients.entries()) {
          if (id === excludeId) continue;
          try {
            ws.send(payload);
          } catch {}
        }
      },
      onDirectoryUpdate: (summary) => {
        const dir = this.env.ROOM_DIRECTORY.getByName('global');
        const promise = summary ? dir.upsertRoom(summary) : dir.deleteRoom(this.roomCode);
        this.ctx.waitUntil(promise);
      },
    });
    return this.engine;
  }

  async fetch(request) {
    const upgradeHeader = request.headers.get('Upgrade');
    if (upgradeHeader !== 'websocket') {
      return new Response('Expected WebSocket', { status: 426 });
    }

    const url = new URL(request.url);
    const code = sanitizeText(url.searchParams.get('room') || 'PUBLIC', 10).toUpperCase();
    const mode = url.searchParams.get('mode') || 'public';
    const language = url.searchParams.get('language') || 'English';
    const ip = request.headers.get('CF-Connecting-IP') || 'edge';

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();

    const clientId = crypto.randomUUID();
    this.clients.set(clientId, server);

    const isPrivateCreate = mode === 'create';
    if (mode === 'join' && !this.engine) {
      server.send(JSON.stringify({ event: 'error_msg', data: { message: `Room "${code}" was not found.` } }));
      server.close(1008, 'Room not found');
      this.clients.delete(clientId);
      return new Response(null, { status: 101, webSocket: client });
    }

    const engine = this.ensureEngine(code, isPrivateCreate, {
      roomName: isPrivateCreate ? 'Private Room' : `${language} Quick Play`,
      language: LANGUAGES.includes(language) ? language : 'English',
      isPublicListed: !isPrivateCreate,
    });

    server.addEventListener('message', (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      const { event, data = {} } = msg || {};
      if (!event) return;

      if (event === 'join') {
        if (isPrivateCreate && data.name && engine.players.length === 0) {
          engine.settings.roomName = `${sanitizeText(data.name, 16)}'s Room`;
        }
        const ok = engine.addPlayer(clientId, { name: data.name, avatar: data.avatar, ip });
        if (!ok) {
          this.clients.delete(clientId);
          server.close(1008, 'Unable to join');
        }
        return;
      }

      engine.handleEvent(clientId, event, data);
      if (event === 'leave_room') {
        this.clients.delete(clientId);
        try {
          server.close(1000, 'Left room');
        } catch {}
      }
    });

    const cleanup = () => {
      if (this.clients.has(clientId)) {
        this.clients.delete(clientId);
        engine.removePlayer(clientId);
      }
    };
    server.addEventListener('close', cleanup);
    server.addEventListener('error', cleanup);

    return new Response(null, { status: 101, webSocket: client });
  }
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS' && url.pathname.startsWith('/api/')) {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname === '/api/meta') {
      const dir = env.ROOM_DIRECTORY.getByName('global');
      const stats = await dir.listRooms();
      return Response.json(stats, { headers: CORS_HEADERS });
    }

    if (url.pathname === '/api/rooms') {
      const dir = env.ROOM_DIRECTORY.getByName('global');
      const stats = await dir.listRooms();
      return Response.json(
        {
          onlinePlayers: stats.onlinePlayers,
          totalRooms: stats.totalRooms,
          rooms: stats.publicRooms,
        },
        { headers: CORS_HEADERS }
      );
    }

    if (url.pathname === '/ws') {
      const mode = url.searchParams.get('mode') || 'public';
      const language = url.searchParams.get('language') || 'English';
      let code = sanitizeText(url.searchParams.get('room') || '', 10).toUpperCase();

      if (mode === 'create' && !code) {
        code = generateRoomCode(6);
      } else if (mode === 'public' || !code) {
        const dir = env.ROOM_DIRECTORY.getByName('global');
        const found = await dir.findPublicRoomCode(language);
        code = found.code;
      }

      const targetUrl = new URL(request.url);
      targetUrl.searchParams.set('room', code);
      const stub = env.GAME_ROOM.getByName(code);
      return stub.fetch(new Request(targetUrl.toString(), request));
    }

    if (url.pathname === '/download/BrushBlitz.apk') {
      const apkUrl =
        'https://github.com/Parth19Chovatiya/BrushBlitz/releases/latest/download/BrushBlitz-debug.apk';
      const upstreamHeaders = new Headers({
        'User-Agent': 'BrushBlitz-App-Download/1.0',
      });
      const range = request.headers.get('Range');
      if (range) upstreamHeaders.set('Range', range);

      try {
        const upstream = await fetch(apkUrl, {
          method: request.method === 'HEAD' ? 'HEAD' : 'GET',
          headers: upstreamHeaders,
          redirect: 'follow',
        });
        if (!upstream.ok && upstream.status !== 206) {
          return Response.redirect(
            'https://github.com/Parth19Chovatiya/BrushBlitz/releases/latest',
            302
          );
        }
        const headers = new Headers({
          'Content-Type': 'application/vnd.android.package-archive',
          'Content-Disposition': 'attachment; filename="BrushBlitz.apk"',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'public, max-age=300',
          'Accept-Ranges': 'bytes',
        });
        const contentLength = upstream.headers.get('Content-Length');
        if (contentLength) headers.set('Content-Length', contentLength);
        const contentRange = upstream.headers.get('Content-Range');
        if (contentRange) headers.set('Content-Range', contentRange);
        return new Response(request.method === 'HEAD' ? null : upstream.body, {
          status: upstream.status,
          headers,
        });
      } catch {
        return Response.redirect(
          'https://github.com/Parth19Chovatiya/BrushBlitz/releases/latest',
          302
        );
      }
    }

    // Serve static frontend assets (and SPA fallback for /room/:code)
    const assetRes = await env.ASSETS.fetch(request);
    if (assetRes.status === 404 && !url.pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(new Request(new URL('/index.html', request.url), request));
    }
    return assetRes;
  },
};
