import {
  AVATAR_COLORS,
  SHAPE_COUNT,
  SHAPE_NAMES,
  EYES_COUNT,
  MOUTH_COUNT,
  ACCESSORY_COUNT,
  randomAvatar,
  renderAvatarSVG,
} from './avatar.js';
import { PALETTE, BRUSH_SIZES, DrawingCanvas } from './canvas.js';
import { SoundManager } from './sound.js';
import { GameSocket, getApiBase } from './wsClient.js';
import { AdManager } from './ads.js';
import { Native } from './native.js';

const sound = new SoundManager();
const socket = new GameSocket();
const ads = new AdManager();

// ---- Persistent Player Career Stats ----
const STATS_KEY = 'brushblitz_stats';
function loadStats() {
  try {
    const s = JSON.parse(localStorage.getItem(STATS_KEY) || '{}');
    return {
      games: Number(s.games) || 0,
      wins: Number(s.wins) || 0,
      guesses: Number(s.guesses) || 0,
      bestStreak: Number(s.bestStreak) || 0,
      unlockedHats: Array.isArray(s.unlockedHats) ? s.unlockedHats : [],
    };
  } catch {
    return { games: 0, wins: 0, guesses: 0, bestStreak: 0, unlockedHats: [] };
  }
}
let playerStats = loadStats();
function saveStats() {
  try { localStorage.setItem(STATS_KEY, JSON.stringify(playerStats)); } catch {}
}
function renderStats() {
  const g = el('stat-games'), w = el('stat-wins'), gu = el('stat-guesses'), st = el('stat-streak');
  if (g) g.textContent = String(playerStats.games);
  if (w) w.textContent = String(playerStats.wins);
  if (gu) gu.textContent = String(playerStats.guesses);
  if (st) st.textContent = String(playerStats.bestStreak);
}

// ---- Client State ----
const state = {
  selfId: null,
  hostId: null,
  roomCode: null,
  isPrivate: false,
  gameState: 'home',
  drawerId: null,
  myWord: null,
  settings: null,
  avatar: loadSavedAvatar(),
  players: [],
  categories: ['All'],
  lastRevealWord: '',
  typingBots: new Set(),
};

let cursorHideTimer = null;
let roomsPollTimer = null;
let confettiParticles = [];
let confettiRaf = null;

function loadSavedAvatar() {
  try {
    const raw = localStorage.getItem('scribble_avatar');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        shape: Number(parsed.shape) || 0,
        color: Number(parsed.color) || 0,
        eyes: Number(parsed.eyes) || 0,
        mouth: Number(parsed.mouth) || 0,
        accessory: Number(parsed.accessory) || 0,
      };
    }
  } catch {}
  return randomAvatar();
}

function saveAvatar() {
  try {
    localStorage.setItem('scribble_avatar', JSON.stringify(state.avatar));
  } catch {}
}

const el = (id) => document.getElementById(id);

const screenHome = el('screen-home');
const screenGame = el('screen-game');
const stageBox = el('stage-box');
const inputName = el('input-name');
const selectLanguage = el('select-language');
const inputRoomCode = el('input-room-code');
const homeAvatarPreview = el('home-avatar-preview');
const avatarShapeLabel = el('avatar-shape-label');
const onlineCountText = el('online-count-text');
const roomCountText = el('room-count-text');
const publicRoomsList = el('public-rooms-list');

const timerBadge = el('timer-badge');
const timerText = el('timer-text');
const roundText = el('round-text');
const roomCodeChip = el('room-code-chip');
const roomNameChip = el('room-name-chip');
const wordStatusLabel = el('word-status-label');
const categoryChip = el('category-chip');
const wordDisplay = el('word-display');
const playersList = el('players-list');
const playerCountBadge = el('player-count-badge');
const chatMessages = el('chat-messages');
const typingIndicator = el('typing-indicator');
const chatForm = el('chat-form');
const chatInput = el('chat-input');
const chatCharCount = el('chat-char-count');
const drawToolbar = el('draw-toolbar');
const reactionBar = el('reaction-bar');
const emojiStrip = el('emoji-strip');
const floatingEmojiLayer = el('floating-emoji-layer');
const drawerCursor = el('drawer-cursor');
const drawerCursorName = el('drawer-cursor-name');
const toolSizeCursor = el('tool-size-cursor');
const drawCanvasEl = el('draw-canvas');
const confettiCanvas = el('confetti-canvas');
const likeCount = el('like-count');
const dislikeCount = el('dislike-count');
const btnMute = el('btn-mute');

const overlayLobby = el('overlay-lobby');
const overlayPublicWait = el('overlay-public-wait');
const overlayChoose = el('overlay-choose');
const overlayTurnEnd = el('overlay-turn-end');
const overlayGameEnd = el('overlay-game-end');

// Settings controls
const setRoomName = el('set-room-name');
const setMaxPlayers = el('set-max-players');
const setLanguage = el('set-language');
const setCategory = el('set-category');
const setDifficulty = el('set-difficulty');
const setDrawTime = el('set-draw-time');
const setChooseTime = el('set-choose-time');
const setRounds = el('set-rounds');
const setGameMode = el('set-game-mode');
const setWordCount = el('set-word-count');
const setHints = el('set-hints');
const setCanvasTheme = el('set-canvas-theme');
const setBotDifficulty = el('set-bot-difficulty');
const setPublicListed = el('set-public-listed');
const setShowCategory = el('set-show-category');
const setAllowShapes = el('set-allow-shapes');
const setCloseHints = el('set-close-hints');
const setCustomOnly = el('set-custom-only');
const setCustomWords = el('set-custom-words');
const btnStartGame = el('btn-start-game');
const btnAddBot = el('btn-add-bot');
const btnCopyInvite = el('btn-copy-invite');
const lobbyRoleBadge = el('lobby-role-badge');
const lobbyHintText = el('lobby-hint-text');

const allSettingControls = [
  setRoomName, setMaxPlayers, setLanguage, setCategory, setDifficulty,
  setDrawTime, setChooseTime, setRounds, setGameMode, setWordCount, setHints,
  setCanvasTheme, setBotDifficulty, setPublicListed, setShowCategory,
  setAllowShapes, setCloseHints, setCustomOnly, setCustomWords,
];

const canvasEngine = new DrawingCanvas(
  el('draw-canvas'),
  (op) => socket.emit('draw_op', op),
  (x, y) => socket.emit('drawer_cursor', { x, y })
);

// ---- Confetti ----
function launchConfetti(count = 70) {
  const rect = stageBox.getBoundingClientRect();
  confettiCanvas.width = Math.max(1, Math.round(rect.width));
  confettiCanvas.height = Math.max(1, Math.round(rect.height));
  const colors = ['#ff3b30', '#ff9500', '#ffe400', '#53e237', '#00d2ff', '#3b82f6', '#a855f7', '#ec4899'];

  for (let i = 0; i < count; i++) {
    confettiParticles.push({
      x: confettiCanvas.width * (0.2 + Math.random() * 0.6),
      y: confettiCanvas.height * 0.25,
      vx: (Math.random() - 0.5) * 11,
      vy: -5 - Math.random() * 8,
      g: 0.28 + Math.random() * 0.14,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.26,
      color: colors[i % colors.length],
      life: 1,
    });
  }
  if (!confettiRaf) tickConfetti();
}

function tickConfetti() {
  const ctx = confettiCanvas.getContext('2d');
  ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  confettiParticles = confettiParticles.filter((p) => p.life > 0.02);

  for (const p of confettiParticles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.g;
    p.rot += p.vr;
    p.life -= 0.014;
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
    ctx.restore();
  }

  if (confettiParticles.length > 0) confettiRaf = requestAnimationFrame(tickConfetti);
  else confettiRaf = null;
}

function spawnFloatingEmoji(emoji, normX = 0.5) {
  const node = document.createElement('div');
  node.className = 'floating-emoji';
  node.textContent = emoji;
  node.style.left = `${Math.max(10, Math.min(90, normX * 100))}%`;
  floatingEmojiLayer.appendChild(node);
  setTimeout(() => node.remove(), 2150);
}

function showToast(msg, type = 'info') {
  const container = el('toast-container');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  container.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

function populateCategories(categories) {
  if (!Array.isArray(categories) || categories.length === 0) return;
  state.categories = categories;
  const current = setCategory.value;
  setCategory.innerHTML = '';
  categories.forEach((cat) => {
    setCategory.add(new Option(cat === 'All' ? 'All Categories' : cat, cat));
  });
  if (categories.includes(current)) setCategory.value = current;
}

// ---- Live Public Rooms Browser ----
async function refreshPublicRooms() {
  try {
    const res = await fetch(`${getApiBase()}/api/meta`);
    if (!res.ok) return;
    const data = await res.json();
    if (data.categories) populateCategories(data.categories);

    const online = data.onlinePlayers || 0;
    const total = data.totalRooms || 0;
    onlineCountText.textContent = `${online} online`;
    roomCountText.textContent = `${total} ${total === 1 ? 'room' : 'rooms'}`;

    const rooms = data.publicRooms || [];
    publicRoomsList.innerHTML = '';
    if (rooms.length === 0) {
      const li = document.createElement('li');
      li.className = 'rooms-empty';
      li.innerHTML = 'No public rooms open right now. Click <strong>Play Online!</strong> or create a custom room and check <em>List in Public Rooms</em>!';
      publicRoomsList.appendChild(li);
      return;
    }

    rooms.forEach((r) => {
      const li = document.createElement('li');
      li.className = 'room-list-item';

      const meta = document.createElement('div');
      meta.className = 'room-list-meta';

      const title = document.createElement('div');
      title.className = 'room-list-title';
      title.textContent = r.roomName || `Room ${r.code}`;

      const sub = document.createElement('div');
      sub.className = 'room-list-sub';
      const stateLabel = r.state === 'lobby' ? 'Lobby' : `Round ${r.round}/${r.totalRounds}`;
      sub.textContent = `${r.language} · ${r.category || 'All'} · ${stateLabel} · ${r.players}/${r.maxPlayers}`;

      meta.appendChild(title);
      meta.appendChild(sub);

      const joinBtn = document.createElement('button');
      joinBtn.className = 'btn btn-green btn-sm';
      joinBtn.textContent = r.players >= r.maxPlayers ? 'Full' : 'Join';
      joinBtn.disabled = r.players >= r.maxPlayers;
      joinBtn.addEventListener('click', () => {
        sound.ensureContext();
        sound.click();
        socket.connectRoom({ mode: 'join', roomCode: r.code, ...getProfilePayload() });
      });

      li.appendChild(meta);
      li.appendChild(joinBtn);
      publicRoomsList.appendChild(li);
    });
  } catch {}
}

function startRoomsPolling() {
  stopRoomsPolling();
  refreshPublicRooms();
  roomsPollTimer = setInterval(refreshPublicRooms, 5000);
}

function stopRoomsPolling() {
  if (roomsPollTimer) {
    clearInterval(roomsPollTimer);
    roomsPollTimer = null;
  }
}

// ---- Static Init ----
function initStaticUI() {
  const savedName = localStorage.getItem('scribble_name');
  if (savedName) inputName.value = savedName;

  const savedLang = localStorage.getItem('scribble_lang');
  if (savedLang && [...selectLanguage.options].some((o) => o.value === savedLang)) {
    selectLanguage.value = savedLang;
  }

  for (let i = 2; i <= 20; i++) setMaxPlayers.add(new Option(String(i), String(i)));
  [15, 30, 45, 60, 80, 100, 120, 150, 180, 240].forEach((s) =>
    setDrawTime.add(new Option(`${s}s`, String(s)))
  );
  [10, 15, 20, 30].forEach((s) => setChooseTime.add(new Option(`${s}s`, String(s))));
  for (let i = 2; i <= 10; i++) setRounds.add(new Option(String(i), String(i)));
  for (let i = 1; i <= 5; i++) setWordCount.add(new Option(String(i), String(i)));
  for (let i = 0; i <= 5; i++) setHints.add(new Option(String(i), String(i)));

  const paletteGrid = el('palette-grid');
  PALETTE.forEach((hex) => {
    const sw = document.createElement('button');
    sw.type = 'button';
    sw.className = 'palette-swatch';
    sw.style.background = hex;
    sw.title = `${hex} (Left/Right click)`;
    sw.addEventListener('contextmenu', (e) => e.preventDefault());
    sw.addEventListener('mousedown', (e) => {
      e.preventDefault();
      if (e.button === 2) {
        canvasEngine.secondaryColor = hex;
        el('color-secondary').style.background = hex;
      } else {
        canvasEngine.primaryColor = hex;
        el('color-primary').style.background = hex;
        if (canvasEngine.tool === 'eraser') setActiveTool('brush');
      }
      sound.click();
    });
    paletteGrid.appendChild(sw);
  });

  const sizesGroup = el('sizes-group');
  BRUSH_SIZES.forEach((sz) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'size-btn' + (sz === canvasEngine.size ? ' active' : '');
    btn.dataset.size = String(sz);
    btn.title = `Size ${sz}px`;
    const dotSize = Math.max(4, Math.min(20, Math.round(sz * 0.52)));
    btn.innerHTML = `<span class="size-dot" style="width:${dotSize}px;height:${dotSize}px"></span>`;
    btn.addEventListener('click', () => {
      canvasEngine.size = sz;
      document.querySelectorAll('.size-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      sound.click();
    });
    sizesGroup.appendChild(btn);
  });

  updateMuteIcon();
  renderHomeAvatar();
  renderStats();
  startRoomsPolling();

  const params = new URLSearchParams(window.location.search);
  const queryCode = params.get('room');
  const pathMatch = window.location.pathname.match(/\/room\/([A-Za-z0-9]+)/i);
  const prefill = queryCode || (pathMatch ? pathMatch[1] : '');
  if (prefill) {
    inputRoomCode.value = prefill.toUpperCase();
    showToast(`Room code "${prefill.toUpperCase()}" ready — enter your name and click Join!`, 'info');
  }
}

function updateMuteIcon() {
  btnMute.textContent = sound.muted ? '🔇' : '🔊';
}

function renderHomeAvatar() {
  homeAvatarPreview.innerHTML = renderAvatarSVG(state.avatar, 118);
  avatarShapeLabel.textContent = SHAPE_NAMES[(state.avatar.shape || 0) % SHAPE_NAMES.length];
}

function setActiveTool(tool) {
  if (
    (tool === 'line' || tool === 'rect' || tool === 'circle') &&
    state.settings &&
    state.settings.allowShapes === false
  ) {
    return;
  }
  canvasEngine.tool = tool;
  drawCanvasEl.classList.toggle('eraser-mode', tool === 'eraser');
  if (tool !== 'eraser') toolSizeCursor.classList.add('hidden');
  document.querySelectorAll('.tool-btn[data-tool]').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === tool);
  });
}

// Live circular eraser size ring on desktop hover
drawCanvasEl.addEventListener('pointermove', (e) => {
  if (!canvasEngine.canDraw || canvasEngine.tool !== 'eraser' || e.pointerType === 'touch') {
    toolSizeCursor.classList.add('hidden');
    return;
  }
  const rect = drawCanvasEl.getBoundingClientRect();
  const stageRect = stageBox.getBoundingClientRect();
  const scale = rect.width / 800;
  const diameter = Math.max(8, canvasEngine.size * scale);
  toolSizeCursor.style.width = `${diameter}px`;
  toolSizeCursor.style.height = `${diameter}px`;
  toolSizeCursor.style.left = `${e.clientX - stageRect.left}px`;
  toolSizeCursor.style.top = `${e.clientY - stageRect.top}px`;
  toolSizeCursor.classList.remove('hidden');
});

drawCanvasEl.addEventListener('pointerleave', () => {
  toolSizeCursor.classList.add('hidden');
});

function swapColors() {
  const tmp = canvasEngine.primaryColor;
  canvasEngine.primaryColor = canvasEngine.secondaryColor;
  canvasEngine.secondaryColor = tmp;
  el('color-primary').style.background = canvasEngine.primaryColor;
  el('color-secondary').style.background = canvasEngine.secondaryColor;
  sound.click();
}

// ---- Home Controls ----
document.querySelectorAll('.cycle-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const part = btn.dataset.part;
    const dir = Number(btn.dataset.dir);
    const maxMap = {
      shape: SHAPE_COUNT,
      color: AVATAR_COLORS.length,
      eyes: EYES_COUNT,
      mouth: MOUTH_COUNT,
      accessory: ACCESSORY_COUNT,
    };
    const max = maxMap[part];
    state.avatar[part] = ((state.avatar[part] || 0) + dir + max) % max;
    saveAvatar();
    renderHomeAvatar();
    sound.click();
    Native.tap();
  });
});

el('btn-random-avatar').addEventListener('click', () => {
  state.avatar = randomAvatar();
  saveAvatar();
  renderHomeAvatar();
  sound.click();
  Native.tap();
});

el('btn-refresh-rooms').addEventListener('click', () => {
  refreshPublicRooms();
  sound.click();
});

function getProfilePayload() {
  const name = inputName.value.trim();
  const language = selectLanguage.value;
  if (name) localStorage.setItem('scribble_name', name);
  localStorage.setItem('scribble_lang', language);
  return { name, language, avatar: state.avatar };
}

el('btn-play').addEventListener('click', () => {
  sound.ensureContext();
  sound.click();
  socket.connectRoom({ mode: 'public', ...getProfilePayload() });
});

el('btn-create-private').addEventListener('click', () => {
  sound.ensureContext();
  sound.click();
  socket.connectRoom({ mode: 'create', ...getProfilePayload() });
});

el('btn-join-code').addEventListener('click', () => {
  const code = inputRoomCode.value.trim().toUpperCase();
  if (!code) {
    showToast('Enter a room code first.', 'error');
    return;
  }
  sound.ensureContext();
  sound.click();
  socket.connectRoom({ mode: 'join', roomCode: code, ...getProfilePayload() });
});

inputRoomCode.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') el('btn-join-code').click();
});

// ---- Toolbar & Hotkeys ----
document.querySelectorAll('.tool-btn[data-tool]').forEach((btn) => {
  btn.addEventListener('click', () => {
    setActiveTool(btn.dataset.tool);
    sound.click();
  });
});

el('btn-swap-colors').addEventListener('click', swapColors);
el('btn-undo').addEventListener('click', () => {
  canvasEngine.emitUndo();
  sound.click();
});
el('btn-clear').addEventListener('click', () => {
  canvasEngine.emitClear();
  sound.click();
});

window.addEventListener('keydown', (e) => {
  if (!canvasEngine.canDraw) return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  const key = e.key.toLowerCase();
  if (key === 'b') setActiveTool('brush');
  else if (key === 'f') setActiveTool('fill');
  else if (key === 'e') setActiveTool('eraser');
  else if (key === 'l') setActiveTool('line');
  else if (key === 'r') setActiveTool('rect');
  else if (key === 'o') setActiveTool('circle');
  else if (key === 'u') canvasEngine.emitUndo();
  else if (key === 'c') canvasEngine.emitClear();
  else if (key === 's') swapColors();
});

// ---- Header & Reactions ----
btnMute.addEventListener('click', () => {
  sound.toggleMute();
  updateMuteIcon();
});

el('btn-leave').addEventListener('click', () => {
  socket.emit('leave_room');
  socket.close();
  resetToHome();
});

el('btn-like').addEventListener('click', () => {
  socket.emit('react', { kind: 'like' });
  sound.click();
});
el('btn-dislike').addEventListener('click', () => {
  socket.emit('react', { kind: 'dislike' });
  sound.click();
});

document.querySelectorAll('.emoji-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    socket.emit('float_emoji', { emoji: btn.dataset.emoji });
    sound.click();
  });
});

el('btn-save-png').addEventListener('click', () => {
  const safe = (state.lastRevealWord || 'drawing').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  canvasEngine.downloadPNG(`brushblitz-${safe}.png`);
  showToast('Saved drawing as PNG!', 'success');
});

// ---- Chat ----
chatInput.addEventListener('input', () => {
  const len = chatInput.value.length;
  chatCharCount.textContent = len > 0 ? String(len) : '';
});

chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const msg = chatInput.value.trim();
  if (!msg) return;
  socket.emit('chat_send', { message: msg });
  chatInput.value = '';
  chatCharCount.textContent = '';
});

function appendChatMessage({ name, message, kind }) {
  const li = document.createElement('li');
  li.className = `msg-${kind || 'normal'}`;
  if (name) {
    const author = document.createElement('span');
    author.className = 'chat-author';
    author.textContent = `${name}:`;
    li.appendChild(author);
    li.appendChild(document.createTextNode(message));
  } else {
    li.textContent = message;
  }
  chatMessages.appendChild(li);
  while (chatMessages.children.length > 160) chatMessages.removeChild(chatMessages.firstChild);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function renderTypingIndicator() {
  if (state.typingBots.size === 0) {
    typingIndicator.classList.add('hidden');
    return;
  }
  const names = [...state.typingBots];
  typingIndicator.textContent =
    names.length === 1 ? `${names[0]} is typing...` : `${names.join(', ')} are typing...`;
  typingIndicator.classList.remove('hidden');
}

// ---- Settings ----
let settingsDebounce = null;
function sendSettingsNow() {
  if (state.selfId !== state.hostId || !state.isPrivate) return;
  clearTimeout(settingsDebounce);
  socket.emit('update_settings', {
    roomName: setRoomName.value.trim(),
    maxPlayers: Number(setMaxPlayers.value),
    language: setLanguage.value,
    category: setCategory.value,
    difficulty: setDifficulty.value,
    showCategory: setShowCategory.checked,
    drawTime: Number(setDrawTime.value),
    chooseTime: Number(setChooseTime.value),
    rounds: Number(setRounds.value),
    gameMode: setGameMode.value,
    wordCount: Number(setWordCount.value),
    hintsCount: Number(setHints.value),
    allowShapes: setAllowShapes.checked,
    closeGuessHints: setCloseHints.checked,
    canvasTheme: setCanvasTheme.value,
    botDifficulty: setBotDifficulty.value,
    customWords: setCustomWords.value,
    useCustomOnly: setCustomOnly.checked,
    isPublicListed: setPublicListed.checked,
  });
}

function emitSettingsUpdate() {
  if (state.selfId !== state.hostId || !state.isPrivate) return;
  clearTimeout(settingsDebounce);
  settingsDebounce = setTimeout(sendSettingsNow, 180);
}

allSettingControls.forEach((node) => {
  if (node.tagName === 'TEXTAREA' || node.type === 'text') {
    node.addEventListener('input', emitSettingsUpdate);
    node.addEventListener('change', sendSettingsNow);
  } else {
    node.addEventListener('change', sendSettingsNow);
  }
});

btnStartGame.addEventListener('click', () => {
  sound.click();
  socket.emit('start_game');
});

btnAddBot.addEventListener('click', () => {
  sound.click();
  socket.emit('add_bot');
});

btnCopyInvite.addEventListener('click', async () => {
  const url = `${window.location.origin === 'https://localhost' || window.location.origin === 'http://localhost' ? 'https://brushblitz.pages.dev' : window.location.origin}/?room=${state.roomCode}`;
  Native.tap();
  const result = await Native.shareInvite({
    title: 'Join my BrushBlitz room!',
    text: `Draw & guess with me on BrushBlitz! Room code: ${state.roomCode}`,
    url,
  });
  if (result === 'copied') showToast(`Copied invite link: ${url}`, 'success');
  else if (result === 'failed') showToast(`Share code: ${state.roomCode}`, 'info');
});

el('btn-play-again').addEventListener('click', () => {
  sound.click();
  Native.tap();
  ads.cancelPendingInterstitial();
  socket.emit('start_game');
});

el('btn-back-lobby').addEventListener('click', () => {
  sound.click();
  Native.tap();
  ads.cancelPendingInterstitial();
  socket.emit('return_lobby');
});

// ---- UI Renderers ----
function switchScreen(name) {
  screenHome.classList.toggle('active', name === 'home');
  screenGame.classList.toggle('active', name === 'game');
  if (name === 'home') {
    startRoomsPolling();
    ads.showHomeBanner();
  } else {
    stopRoomsPolling();
    ads.hideBanner();
  }
  updateMobileViewport();
}

function hideAllOverlays() {
  overlayLobby.classList.add('hidden');
  overlayPublicWait.classList.add('hidden');
  overlayChoose.classList.add('hidden');
  overlayTurnEnd.classList.add('hidden');
  overlayGameEnd.classList.add('hidden');
}

function setCategoryChip(cat) {
  if (cat) {
    categoryChip.textContent = cat;
    categoryChip.classList.remove('hidden');
  } else {
    categoryChip.classList.add('hidden');
  }
}

function applyShapeVisibility(allowShapes) {
  document.querySelectorAll('.shape-tool').forEach((btn) => {
    btn.classList.toggle('hidden', allowShapes === false);
  });
}

function syncSettingsUI(settings) {
  if (!settings) return;
  state.settings = settings;
  if (document.activeElement !== setRoomName) setRoomName.value = settings.roomName || '';
  setMaxPlayers.value = String(settings.maxPlayers);
  setLanguage.value = settings.language;
  if (settings.category) setCategory.value = settings.category;
  setDifficulty.value = settings.difficulty || 'all';
  setShowCategory.checked = settings.showCategory !== false;
  setDrawTime.value = String(settings.drawTime);
  setChooseTime.value = String(settings.chooseTime || 15);
  setRounds.value = String(settings.rounds);
  setGameMode.value = settings.gameMode;
  setWordCount.value = String(settings.wordCount);
  setHints.value = String(settings.hintsCount);
  setAllowShapes.checked = settings.allowShapes !== false;
  setCloseHints.checked = settings.closeGuessHints !== false;
  setCanvasTheme.value = settings.canvasTheme || 'classic';
  setBotDifficulty.value = settings.botDifficulty || 'medium';
  setPublicListed.checked = Boolean(settings.isPublicListed);
  setCustomOnly.checked = Boolean(settings.useCustomOnly);
  if (document.activeElement !== setCustomWords) setCustomWords.value = settings.customWords || '';

  canvasEngine.setTheme(settings.canvasTheme || 'classic');
  applyShapeVisibility(settings.allowShapes !== false);

  if (settings.roomName) {
    roomNameChip.textContent = settings.roomName;
    roomNameChip.classList.remove('hidden');
  }

  const isHost = state.selfId === state.hostId;
  allSettingControls.forEach((n) => (n.disabled = !isHost));
  btnStartGame.disabled = !isHost;
  btnAddBot.classList.toggle('hidden', !isHost || !state.isPrivate);
  lobbyRoleBadge.textContent = isHost ? 'Host' : 'Player';
  lobbyHintText.textContent = isHost
    ? state.players.length < 2
      ? 'Invite a friend, check "List in Public Rooms", or click "+ Add Bot"!'
      : `Ready! ${state.players.length} players in room.`
    : 'Waiting for the host to start the game...';
}

function renderHint(hint) {
  wordDisplay.innerHTML = '';
  if (!hint || !hint.text) {
    wordDisplay.textContent = '...';
    return;
  }
  const span = document.createElement('span');
  span.textContent = hint.text;
  wordDisplay.appendChild(span);

  if (!hint.hidden && Array.isArray(hint.lengths) && hint.lengths.length > 0) {
    const lenTag = document.createElement('span');
    lenTag.className = 'word-lengths';
    lenTag.textContent = `(${hint.lengths.join(' ')})`;
    wordDisplay.appendChild(lenTag);
  }
}

function renderPlayers(players) {
  state.players = players;
  const maxP = state.settings?.maxPlayers || 8;
  playerCountBadge.textContent = `${players.length}/${maxP}`;

  const sorted = players.slice().sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  playersList.innerHTML = '';

  sorted.forEach((p) => {
    const li = document.createElement('li');
    li.className = 'player-row';
    li.dataset.playerId = p.id;
    if (p.guessed) li.classList.add('guessed');
    if (p.id === state.selfId) li.classList.add('is-self');

    const rankEl = document.createElement('div');
    rankEl.className = 'player-rank';
    rankEl.textContent = `#${p.rank}`;

    const metaEl = document.createElement('div');
    metaEl.className = 'player-meta';

    const nameEl = document.createElement('div');
    nameEl.className = 'player-name';
    nameEl.textContent = `${p.name}${p.id === state.selfId ? ' (You)' : ''}`;
    if (p.isHost) {
      const crown = document.createElement('span');
      crown.textContent = '👑';
      crown.title = 'Room Host';
      nameEl.appendChild(crown);
    }
    if (p.isBot) {
      const botTag = document.createElement('span');
      botTag.className = 'bot-tag';
      botTag.textContent = p.botTrait || 'BOT';
      nameEl.appendChild(botTag);
    }
    if (p.streak >= 2) {
      const st = document.createElement('span');
      st.className = 'streak-tag';
      st.textContent = `🔥${p.streak}x`;
      nameEl.appendChild(st);
    }

    const scoreEl = document.createElement('div');
    scoreEl.className = 'player-score';
    scoreEl.textContent = `${p.score} points`;

    metaEl.appendChild(nameEl);
    metaEl.appendChild(scoreEl);

    const avatarWrap = document.createElement('div');
    avatarWrap.className = 'player-avatar-wrap';
    avatarWrap.innerHTML = renderAvatarSVG(p.avatar, 38);
    if (p.isDrawer) {
      const pen = document.createElement('span');
      pen.className = 'drawer-badge';
      pen.textContent = '✏️';
      pen.title = 'Drawing now';
      avatarWrap.appendChild(pen);
    }

    li.appendChild(rankEl);
    li.appendChild(metaEl);
    li.appendChild(avatarWrap);

    if (p.id !== state.selfId) {
      const kickBtn = document.createElement('button');
      kickBtn.className = 'kick-btn';
      kickBtn.textContent = p.isBot && state.selfId === state.hostId ? 'Remove' : 'Kick';
      kickBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        socket.emit('kick_player', { targetId: p.id });
      });
      li.appendChild(kickBtn);
    }

    playersList.appendChild(li);
  });

  if (state.gameState === 'lobby' && state.isPrivate) {
    const isHost = state.selfId === state.hostId;
    lobbyHintText.textContent = isHost
      ? state.players.length < 2
        ? 'Invite a friend, check "List in Public Rooms", or click "+ Add Bot"!'
        : `Ready! ${state.players.length} players in room.`
      : 'Waiting for the host to start the game...';
  }
}

function showScorePopup(playerId, pts) {
  const row = playersList.querySelector(`[data-player-id="${playerId}"]`);
  if (!row) return;
  const pop = document.createElement('span');
  pop.className = 'score-pop';
  pop.textContent = `+${pts}`;
  row.appendChild(pop);
  setTimeout(() => pop.remove(), 1350);
}

function updateTimer(val) {
  timerText.textContent = String(Math.max(0, val));
  const isUrgent = state.gameState === 'drawing' && val > 0 && val <= 15;
  timerBadge.classList.toggle('urgent', isUrgent);
}

function hideDrawerCursor() {
  drawerCursor.classList.add('hidden');
  clearTimeout(cursorHideTimer);
}

function resetToHome() {
  state.gameState = 'home';
  state.roomCode = null;
  state.drawerId = null;
  state.myWord = null;
  state.typingBots.clear();
  renderTypingIndicator();
  canvasEngine.setCanDraw(false);
  canvasEngine.setTheme('classic');
  canvasEngine.clearLocal();
  drawToolbar.classList.add('hidden');
  reactionBar.classList.add('hidden');
  emojiStrip.classList.add('hidden');
  setCategoryChip('');
  hideDrawerCursor();
  hideAllOverlays();
  chatMessages.innerHTML = '';
  switchScreen('home');
  if (window.location.pathname !== '/' || window.location.search) {
    window.history.replaceState({}, '', '/');
  }
}

// ---- Socket Event Handlers ----
socket.on('room_joined', (data) => {
  state.selfId = data.selfId;
  state.hostId = data.hostId;
  state.roomCode = data.code;
  state.isPrivate = data.isPrivate;
  state.gameState = data.state;
  state.drawerId = data.drawerId;
  state.settings = data.settings;
  state.typingBots.clear();
  renderTypingIndicator();

  if (data.categories) populateCategories(data.categories);

  switchScreen('game');
  hideAllOverlays();
  hideDrawerCursor();
  chatMessages.innerHTML = '';
  roundText.textContent = `Round ${data.round} of ${data.totalRounds}`;
  updateTimer(data.timeLeft || data.settings.drawTime);
  likeCount.textContent = String(data.likes || 0);
  dislikeCount.textContent = String(data.dislikes || 0);
  setCategoryChip(data.category || '');
  canvasEngine.setTheme(data.settings.canvasTheme || 'classic');

  roomCodeChip.textContent = `CODE: ${data.code}`;
  roomCodeChip.classList.remove('hidden');
  window.history.replaceState({}, '', `/?room=${data.code}`);

  canvasEngine.replayOps(data.drawHistory || []);
  renderPlayers(data.players || []);
  syncSettingsUI(data.settings);

  if (data.state === 'lobby') {
    wordStatusLabel.textContent = data.isPrivate ? 'CUSTOM LOBBY' : 'MATCHMAKING';
    wordDisplay.textContent = data.isPrivate ? 'Waiting to start' : 'Finding players';
    canvasEngine.setCanDraw(false);
    drawToolbar.classList.add('hidden');
    reactionBar.classList.add('hidden');
    emojiStrip.classList.add('hidden');
    if (data.isPrivate) overlayLobby.classList.remove('hidden');
    else overlayPublicWait.classList.remove('hidden');
  } else if (data.state === 'drawing') {
    wordStatusLabel.textContent = 'GUESS THIS';
    renderHint(data.hint);
    reactionBar.classList.remove('hidden');
    emojiStrip.classList.remove('hidden');
  }
  sound.join();
});

socket.on('settings_updated', (settings) => {
  syncSettingsUI(settings);
  roundText.textContent = `Round 1 of ${settings.rounds}`;
});

socket.on('host_changed', ({ hostId }) => {
  state.hostId = hostId;
  if (state.gameState === 'lobby' && state.isPrivate) syncSettingsUI(state.settings);
});

socket.on('players_update', ({ players, hostId }) => {
  if (hostId) state.hostId = hostId;
  renderPlayers(players);
});

socket.on('game_started', ({ rounds, settings }) => {
  if (settings) syncSettingsUI(settings);
  hideAllOverlays();
  roundText.textContent = `Round 1 of ${rounds}`;
  sound.turnStart();
});

socket.on('back_to_lobby', ({ settings, hostId, players }) => {
  state.gameState = 'lobby';
  state.hostId = hostId;
  state.drawerId = null;
  state.myWord = null;
  state.typingBots.clear();
  renderTypingIndicator();
  canvasEngine.setCanDraw(false);
  canvasEngine.clearLocal();
  drawToolbar.classList.add('hidden');
  reactionBar.classList.add('hidden');
  emojiStrip.classList.add('hidden');
  setCategoryChip('');
  hideDrawerCursor();
  hideAllOverlays();
  wordStatusLabel.textContent = state.isPrivate ? 'CUSTOM LOBBY' : 'MATCHMAKING';
  wordDisplay.textContent = 'Lobby';
  renderPlayers(players);
  syncSettingsUI(settings);
  if (state.isPrivate) overlayLobby.classList.remove('hidden');
  else overlayPublicWait.classList.remove('hidden');
});

socket.on('turn_choosing', ({ round, totalRounds, drawerId, drawerName, timeLeft }) => {
  ads.hideBanner();
  state.gameState = 'choosing';
  state.drawerId = drawerId;
  state.myWord = null;
  state.typingBots.clear();
  renderTypingIndicator();
  hideAllOverlays();
  hideDrawerCursor();
  canvasEngine.setCanDraw(false);
  canvasEngine.clearLocal();
  drawToolbar.classList.add('hidden');
  reactionBar.classList.add('hidden');
  emojiStrip.classList.add('hidden');
  setCategoryChip('');
  likeCount.textContent = '0';
  dislikeCount.textContent = '0';

  roundText.textContent = `Round ${round} of ${totalRounds}`;
  wordStatusLabel.textContent = 'CHOOSING WORD';
  wordDisplay.textContent = `${drawerName}...`;
  updateTimer(timeLeft);

  overlayChoose.classList.remove('hidden');
  const isMe = drawerId === state.selfId;
  el('choose-drawer-view').classList.toggle('hidden', !isMe);
  el('choose-wait-view').classList.toggle('hidden', isMe);

  if (!isMe) {
    el('choose-wait-text').textContent = `${drawerName} is choosing a word!`;
    const drawerObj = state.players.find((p) => p.id === drawerId);
    el('choose-wait-avatar').innerHTML = drawerObj ? renderAvatarSVG(drawerObj.avatar, 86) : '';
  }
});

socket.on('word_choices', ({ words }) => {
  const row = el('word-choices-row');
  row.innerHTML = '';
  words.forEach((word) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'word-choice-btn';
    btn.textContent = word;
    btn.addEventListener('click', () => {
      sound.click();
      socket.emit('select_word', { word });
    });
    row.appendChild(btn);
  });
});

socket.on('turn_drawing', ({ round, totalRounds, drawerId, timeLeft, hint, category, allowShapes, canvasTheme }) => {
  ads.hideBanner();
  state.gameState = 'drawing';
  state.drawerId = drawerId;
  hideAllOverlays();
  roundText.textContent = `Round ${round} of ${totalRounds}`;
  updateTimer(timeLeft);
  setCategoryChip(category || '');
  if (canvasTheme) canvasEngine.setTheme(canvasTheme);
  canvasEngine.clearLocal();
  applyShapeVisibility(allowShapes !== false);

  const isMe = drawerId === state.selfId;
  canvasEngine.setCanDraw(isMe);
  drawToolbar.classList.toggle('hidden', !isMe);
  reactionBar.classList.toggle('hidden', isMe);
  emojiStrip.classList.toggle('hidden', isMe);
  updateMobileViewport();

  if (isMe) {
    hideDrawerCursor();
    setActiveTool('brush');
    // Default stroke to white when drawing on dark chalkboard
    if (canvasTheme === 'chalk' && canvasEngine.primaryColor === '#000000') {
      canvasEngine.primaryColor = '#ffffff';
      el('color-primary').style.background = '#ffffff';
    }
    wordStatusLabel.textContent = 'DRAW THIS';
    chatInput.placeholder = 'Chat with players who guessed...';
  } else {
    wordStatusLabel.textContent = 'GUESS THIS';
    renderHint(hint);
    chatInput.placeholder = 'Type your guess here...';
  }
  sound.turnStart();
});

socket.on('drawer_word', ({ word }) => {
  state.myWord = word;
  wordStatusLabel.textContent = state.drawerId === state.selfId ? 'DRAW THIS' : 'GUESSED!';
  wordDisplay.textContent = word;
});

socket.on('hint_update', ({ hint }) => {
  if (state.drawerId !== state.selfId && !state.myWord) renderHint(hint);
});

socket.on('timer_tick', ({ timeLeft }) => {
  updateTimer(timeLeft);
  if (state.gameState === 'drawing' && timeLeft > 0 && timeLeft <= 10) sound.tick(timeLeft <= 5);
});

socket.on('draw_op', (op) => {
  if (state.drawerId === state.selfId) return;
  canvasEngine.applyOp(op);
});

socket.on('drawer_cursor', ({ x, y, name }) => {
  if (state.drawerId === state.selfId || state.gameState !== 'drawing') return;
  drawerCursor.style.left = `${(x / 800) * 100}%`;
  drawerCursor.style.top = `${(y / 600) * 100}%`;
  drawerCursorName.textContent = name || '';
  drawerCursor.classList.remove('hidden');
  clearTimeout(cursorHideTimer);
  cursorHideTimer = setTimeout(hideDrawerCursor, 1800);
});

socket.on('canvas_clear', () => canvasEngine.clearLocal());
socket.on('canvas_replay', ({ ops }) => canvasEngine.replayOps(ops));

socket.on('reaction_update', ({ likes, dislikes }) => {
  likeCount.textContent = String(likes);
  dislikeCount.textContent = String(dislikes);
});

socket.on('float_emoji', ({ emoji, x }) => spawnFloatingEmoji(emoji, x));

socket.on('bot_typing', ({ name, typing }) => {
  if (typing) state.typingBots.add(name);
  else state.typingBots.delete(name);
  renderTypingIndicator();
});

socket.on('chat_message', (msg) => {
  appendChatMessage(msg);
  if (msg.kind === 'close') {
    sound.closeGuess();
    Native.warning();
    chatInput.classList.add('pulse-close');
    setTimeout(() => chatInput.classList.remove('pulse-close'), 800);
  }
});

socket.on('player_guessed', ({ playerId, points, streak }) => {
  sound.correctGuess();
  setTimeout(() => showScorePopup(playerId, points), 80);
  if (playerId === state.selfId) {
    Native.success();
    playerStats.guesses++;
    if ((streak || 1) > playerStats.bestStreak) playerStats.bestStreak = streak || 1;
    saveStats();
    renderStats();
    stageBox.classList.add('flash-correct');
    setTimeout(() => stageBox.classList.remove('flash-correct'), 900);
    launchConfetti(55);
    const sText = streak >= 2 ? ` · 🔥 ${streak}x streak!` : '';
    showToast(`Correct! +${points} points${sText}`, 'success');
  }
});

socket.on('turn_ended', ({ word, reason, results, likes, dislikes }) => {
  state.gameState = 'turn_end';
  state.lastRevealWord = word || '';
  state.typingBots.clear();
  renderTypingIndicator();
  canvasEngine.setCanDraw(false);
  drawToolbar.classList.add('hidden');
  reactionBar.classList.add('hidden');
  emojiStrip.classList.add('hidden');
  hideDrawerCursor();
  hideAllOverlays();

  toolSizeCursor.classList.add('hidden');
  if (reason === 'all_guessed') launchConfetti(65);

  el('reveal-word-text').textContent = word || '—';
  el('turn-end-reason').textContent =
    reason === 'all_guessed'
      ? 'Everyone guessed the word!'
      : reason === 'drawer_left'
      ? 'The drawer left the game.'
      : "Time's up!";

  const list = el('turn-results-list');
  list.innerHTML = '';
  (results || []).forEach((r) => {
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = `${r.name}${r.isDrawer ? ' ✏️' : ''}`;
    const pts = document.createElement('span');
    pts.className = r.turnPoints > 0 ? 'pts-pos' : 'pts-zero';
    pts.textContent = r.turnPoints > 0 ? `+${r.turnPoints}` : '+0';
    li.appendChild(name);
    li.appendChild(pts);
    list.appendChild(li);
  });

  el('end-likes').textContent = String(likes || 0);
  el('end-dislikes').textContent = String(dislikes || 0);
  overlayTurnEnd.classList.remove('hidden');
  sound.turnEnd();
  updateMobileViewport();
});

socket.on('game_ended', ({ standings, hostId, isPrivate }) => {
  state.gameState = 'game_end';
  state.hostId = hostId;
  state.typingBots.clear();
  renderTypingIndicator();
  canvasEngine.setCanDraw(false);
  drawToolbar.classList.add('hidden');
  reactionBar.classList.add('hidden');
  emojiStrip.classList.add('hidden');
  hideDrawerCursor();
  hideAllOverlays();

  launchConfetti(110);

  const podium = el('podium-container');
  podium.innerHTML = '';
  const order = [standings[1], standings[0], standings[2]].filter(Boolean);
  order.forEach((p) => {
    const spot = document.createElement('div');
    spot.className = `podium-spot rank-${p.rank}`;
    spot.innerHTML = `
      ${renderAvatarSVG(p.avatar, p.rank === 1 ? 66 : 52)}
      <div class="podium-name"></div>
      <div class="podium-block">
        <div class="podium-rank-num">#${p.rank}</div>
        <div class="podium-score-num">${p.score} pts</div>
      </div>
    `;
    spot.querySelector('.podium-name').textContent = p.name;
    podium.appendChild(spot);
  });

  const rest = el('final-standings-list');
  rest.innerHTML = '';
  standings.slice(3).forEach((p) => {
    const li = document.createElement('li');
    li.textContent = `#${p.rank} ${p.name} — ${p.score} pts`;
    rest.appendChild(li);
  });

  const isHost = state.selfId === hostId;
  el('btn-play-again').classList.toggle('hidden', !isPrivate || !isHost);
  el('btn-back-lobby').classList.toggle('hidden', !isPrivate || !isHost);

  overlayGameEnd.classList.remove('hidden');
  sound.victory();
  Native.success();
  playerStats.games++;
  if (standings[0] && standings[0].id === state.selfId) {
    playerStats.wins++;
  }
  saveStats();
  renderStats();
  ads.maybeShowGameOverInterstitial(() => state.gameState === 'game_end');
});

socket.on('kicked', ({ reason }) => {
  showToast(reason || 'You were kicked from the room.', 'error');
  socket.close();
  resetToHome();
});

socket.on('error_msg', ({ message }) => {
  showToast(message || 'Something went wrong.', 'error');
});

// ---- Mobile Virtual Keyboard Layout Keeper (iOS Safari + Android Chrome) ----
// Keeps the header, full drawing canvas, and guess box locked inside the exact
// visual viewport (handling BOTH height shrink AND iOS visualViewport.offsetTop).
const panelCenterEl = document.querySelector('.panel-center');
const stageBoxEl = el('stage-box');
let vvRaf = null;

function fitCanvasBox() {
  if (!stageBoxEl || !panelCenterEl) return;
  const isKb = document.body.classList.contains('keyboard-open');
  if (!isKb) {
    stageBoxEl.style.width = '';
    stageBoxEl.style.height = '';
    return;
  }
  const availW = panelCenterEl.clientWidth;
  const availH = panelCenterEl.clientHeight;
  if (availW <= 0 || availH <= 0) return;
  const scale = Math.min(availW / 800, availH / 600);
  stageBoxEl.style.width = `${Math.floor(800 * scale)}px`;
  stageBoxEl.style.height = `${Math.floor(600 * scale)}px`;
}

function updateMobileViewport() {
  const vv = window.visualViewport;
  const isMobile = window.innerWidth <= 780;
  const inGame = state.gameState !== 'home' && screenGame.classList.contains('active');

  if (!isMobile || !inGame) {
    document.body.classList.remove('keyboard-open', 'mobile-locked');
    document.documentElement.style.removeProperty('--vvh');
    document.documentElement.style.removeProperty('--vv-top');
    fitCanvasBox();
    return;
  }

  const height = vv ? vv.height : window.innerHeight;
  const offsetTop = vv ? vv.offsetTop : 0;
  document.documentElement.style.setProperty('--vvh', `${Math.round(height)}px`);
  document.documentElement.style.setProperty('--vv-top', `${Math.round(offsetTop)}px`);

  // Detect keyboard open on BOTH Android (layout shrinks) & iOS (visualViewport shrinks/pans)
  const chatFocused = document.activeElement === chatInput;
  const screenH = Math.max(window.screen?.height || 0, window.innerHeight);
  const heightShrank =
    window.innerHeight - height > 100 ||
    (chatFocused && screenH - height > 160);
  const kbOpen =
    (state.gameState === 'drawing' || state.gameState === 'choosing' || state.gameState === 'turn_end') &&
    (chatFocused || heightShrank);

  document.body.classList.toggle('keyboard-open', kbOpen);
  // Lock page scroll while actively drawing/guessing on mobile (keep lobby scrollable)
  const lockGame = kbOpen || state.gameState === 'drawing';
  document.body.classList.toggle('mobile-locked', lockGame);

  if (kbOpen) {
    if (window.scrollY > 0 || window.scrollX > 0) {
      window.scrollTo(0, 0);
    }
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  if (vvRaf) cancelAnimationFrame(vvRaf);
  vvRaf = requestAnimationFrame(() => {
    fitCanvasBox();
    if (kbOpen) chatMessages.scrollTop = chatMessages.scrollHeight;
  });
}

// Re-sync repeatedly during iOS/Android keyboard slide-in animation
function scheduleViewportSync() {
  updateMobileViewport();
  [60, 140, 260, 420, 650].forEach((ms) => setTimeout(updateMobileViewport, ms));
}

chatInput.addEventListener('focus', scheduleViewportSync);
chatInput.addEventListener('blur', () => {
  [60, 180, 360].forEach((ms) => setTimeout(updateMobileViewport, ms));
});

if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', updateMobileViewport);
  window.visualViewport.addEventListener('scroll', updateMobileViewport);
}
window.addEventListener('resize', updateMobileViewport);
window.addEventListener('orientationchange', scheduleViewportSync);
window.addEventListener('scroll', () => {
  if (document.body.classList.contains('keyboard-open') && window.scrollY > 0) {
    window.scrollTo(0, 0);
  }
}, { passive: true });

// ---- PWA Install Prompt & Service Worker Registration ----
const btnInstallApp = el('btn-install-app');
const linkDownloadApk = el('link-download-apk');
const footerDownloadApk = el('footer-download-apk');
const footerApkSep = el('footer-apk-sep');
let deferredInstallPrompt = null;

// Hide APK download links when already running inside the native Android app
if (window.Capacitor?.isNativePlatform?.()) {
  if (linkDownloadApk) linkDownloadApk.classList.add('hidden');
  if (footerDownloadApk) footerDownloadApk.classList.add('hidden');
  if (footerApkSep) footerApkSep.classList.add('hidden');
} else {
  if (linkDownloadApk) {
    linkDownloadApk.addEventListener('click', () => {
      sound.click();
      showToast('Downloading BrushBlitz.apk (17 MB)… Tap "Download anyway" if prompted.', 'info');
    });
  }
}

function isStandaloneApp() {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true ||
    Boolean(window.Capacitor?.isNativePlatform?.())
  );
}

const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;

if (btnInstallApp && !isStandaloneApp() && isIOS) {
  btnInstallApp.classList.remove('hidden');
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (btnInstallApp && !isStandaloneApp()) {
    btnInstallApp.classList.remove('hidden');
  }
});

if (btnInstallApp) {
  btnInstallApp.addEventListener('click', async () => {
    sound.click();
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const { outcome } = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (outcome === 'accepted') {
        btnInstallApp.classList.add('hidden');
        showToast('BrushBlitz installed! Open it from your home screen.', 'success');
      }
      return;
    }
    if (isIOS) {
      showToast('Tap Share in Safari → "Add to Home Screen" to install BrushBlitz!', 'info');
    } else {
      showToast('Open your browser menu → "Install BrushBlitz" or "Add to Home screen".', 'info');
    }
  });
}

window.addEventListener('appinstalled', () => {
  if (btnInstallApp) btnInstallApp.classList.add('hidden');
  deferredInstallPrompt = null;
});

if ('serviceWorker' in navigator && !window.Capacitor?.isNativePlatform?.()) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

// ---- Native App AdMob (Banner / Interstitial / Rewarded) ----
const btnRewardHat = el('btn-reward-hat');
if (ads.available()) {
  if (btnRewardHat) {
    btnRewardHat.classList.remove('hidden');
    btnRewardHat.addEventListener('click', async () => {
      sound.click();
      btnRewardHat.disabled = true;
      const earned = await ads.showRewardedAd();
      btnRewardHat.disabled = false;
      if (earned) {
        const rareHats = [1, 2, 7, 8, 9, 10, 12, 13, 14, 15];
        const picked = rareHats[Math.floor(Math.random() * rareHats.length)];
        if (!playerStats.unlockedHats.includes(picked)) {
          playerStats.unlockedHats.push(picked);
          saveStats();
        }
        state.avatar.accessory = picked;
        saveAvatar();
        renderHomeAvatar();
        sound.victory();
        Native.success();
        showToast('🎁 Unlocked a rare hat for your avatar!', 'success');
      } else {
        showToast('Ad closed before reward — try again anytime!', 'info');
      }
    });
  }
  ads.init().then(() => {
    if (state.gameState === 'home') ads.showHomeBanner();
  });
}

// ---- Native Status Bar, Back Button & Offline Banner ----
Native.setupStatusBar('#1e318f');

let lastBackPress = 0;
Native.bindBackButton(() => {
  // 1. If keyboard/input is focused, close it first
  if (document.activeElement === chatInput) {
    chatInput.blur();
    return;
  }
  // 2. If inside a room/match, leave cleanly to Home screen
  if (state.gameState !== 'home') {
    ads.cancelPendingInterstitial();
    socket.emit('leave_room');
    socket.close();
    resetToHome();
    Native.tap();
    return;
  }
  // 3. On Home screen, double-tap Back to exit (standard Play Store behavior)
  const now = Date.now();
  if (now - lastBackPress < 2000) {
    Native.exitApp();
  } else {
    lastBackPress = now;
    showToast('Press back again to exit BrushBlitz', 'info');
  }
});

const netBanner = el('net-status-banner');
function showNetBanner(text, isOnline = false) {
  if (!netBanner) return;
  netBanner.textContent = text;
  netBanner.classList.toggle('online', isOnline);
  netBanner.classList.remove('hidden');
  if (isOnline) setTimeout(() => netBanner.classList.add('hidden'), 2200);
}
window.addEventListener('offline', () => showNetBanner('⚠️ No internet connection — waiting to reconnect...'));
window.addEventListener('online', () => {
  showNetBanner('✅ Back online!', true);
  refreshPublicRooms();
});
socket.on('disconnected', () => {
  if (state.gameState !== 'home') {
    showNetBanner('⚠️ Disconnected from room — tap Leave or rejoin with code.');
  }
});

initStaticUI();
