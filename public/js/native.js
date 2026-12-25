// Native platform helpers (Android/iOS via Capacitor) with safe web fallbacks.

const isNative = () => Boolean(window.Capacitor?.isNativePlatform?.());
const plugin = (name) => (isNative() ? window.Capacitor?.Plugins?.[name] : null);

export const Native = {
  isNative,

  async setupStatusBar(color = '#1e318f') {
    const sb = plugin('StatusBar');
    if (!sb) return;
    try {
      await sb.setStyle({ style: 'DARK' });
      await sb.setBackgroundColor({ color });
      await sb.setOverlaysWebView({ overlay: false });
    } catch {}
  },

  bindBackButton(handler) {
    const app = plugin('App');
    if (!app) return;
    try {
      app.addListener('backButton', handler);
    } catch {}
  },

  exitApp() {
    const app = plugin('App');
    try {
      app?.exitApp?.();
    } catch {}
  },

  // Subtle tactile haptics (safe no-op on PC browsers)
  async tap() {
    const h = plugin('Haptics');
    if (h) {
      try { await h.impact({ style: 'LIGHT' }); } catch {}
    }
  },

  async medium() {
    const h = plugin('Haptics');
    if (h) {
      try { await h.impact({ style: 'MEDIUM' }); } catch {}
    }
  },

  async success() {
    const h = plugin('Haptics');
    if (h) {
      try { await h.notification({ type: 'SUCCESS' }); } catch {}
    } else if (navigator.vibrate) {
      try { navigator.vibrate([25, 35, 45]); } catch {}
    }
  },

  async warning() {
    const h = plugin('Haptics');
    if (h) {
      try { await h.notification({ type: 'WARNING' }); } catch {}
    } else if (navigator.vibrate) {
      try { navigator.vibrate(25); } catch {}
    }
  },

  // Opens native Android/iOS Share Sheet (WhatsApp, Discord, Instagram, etc.)
  // Falls back to Web Share API -> clipboard copy on desktop.
  async shareInvite({ title, text, url }) {
    const sh = plugin('Share');
    if (sh) {
      try {
        await sh.share({ title, text, url, dialogTitle: 'Invite friends to BrushBlitz!' });
        return 'shared';
      } catch (err) {
        if (String(err?.message || '').toLowerCase().includes('cancel')) return 'cancelled';
      }
    }
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return 'shared';
      } catch (err) {
        if (err?.name === 'AbortError') return 'cancelled';
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      return 'copied';
    } catch {
      return 'failed';
    }
  },
};
