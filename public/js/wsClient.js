// Lightweight native WebSocket client — works identically on BOTH
// local Node.js (ws) AND Cloudflare Workers + Durable Objects!

export class GameSocket {
  constructor() {
    this.ws = null;
    this.handlers = new Map();
    this.activeRoomUrl = null;
    this.connected = false;
  }

  on(event, fn) {
    if (!this.handlers.has(event)) this.handlers.set(event, []);
    this.handlers.get(event).push(fn);
  }

  dispatch(event, data) {
    const list = this.handlers.get(event);
    if (!list) return;
    for (const fn of list) {
      try {
        fn(data);
      } catch (err) {
        console.error(`[ws:${event}]`, err);
      }
    }
  }

  connectRoom({ mode, roomCode, name, avatar, language }) {
    this.close();
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const qs = new URLSearchParams();
    qs.set('mode', mode || 'public');
    if (roomCode) qs.set('room', roomCode);
    if (language) qs.set('language', language);
    const url = `${proto}//${window.location.host}/ws?${qs.toString()}`;
    this.activeRoomUrl = url;

    const ws = new WebSocket(url);
    this.ws = ws;

    ws.addEventListener('open', () => {
      this.connected = true;
      this.emit('join', { mode, roomCode, name, avatar, language });
    });

    ws.addEventListener('message', (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg && msg.event) {
          this.dispatch(msg.event, msg.data);
        }
      } catch {}
    });

    ws.addEventListener('close', () => {
      this.connected = false;
      this.dispatch('disconnected', {});
    });

    ws.addEventListener('error', () => {
      this.dispatch('error_msg', { message: 'Connection error — please try again.' });
    });
  }

  emit(event, data = {}) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ event, data }));
  }

  close() {
    if (this.ws) {
      try {
        this.ws.close();
      } catch {}
      this.ws = null;
    }
    this.connected = false;
  }
}
