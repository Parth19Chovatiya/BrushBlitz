'use strict';

const {
  sanitizeName,
  sanitizeText,
  sanitizeRoomName,
  sanitizeAvatar,
  evaluateGuess,
  makeTypo,
  buildHintDisplay,
  pickRevealableIndices,
  clampInt,
  calculateGuesserPoints,
  calculateDrawerPoints,
} = require('./utils');
const {
  LANGUAGES,
  CATEGORIES,
  getWordCategory,
  getSameCategoryWords,
  getWordPool,
  pickWordChoices,
  parseCustomWords,
} = require('./words');
const { KNOWN_RECIPE_WORDS, generateBotDrawingOps } = require('./botDrawings');

const DEFAULT_SETTINGS = {
  roomName: 'Fun Drawing Room',
  maxPlayers: 8,
  language: 'English',
  category: 'All',
  difficulty: 'all', // 'all' | 'easy' | 'medium' | 'hard'
  showCategory: true,
  drawTime: 80,
  chooseTime: 15,
  rounds: 3,
  gameMode: 'normal', // 'normal' | 'hidden' | 'combination'
  wordCount: 3,
  hintsCount: 2,
  allowShapes: true,
  closeGuessHints: true,
  canvasTheme: 'classic', // 'classic' | 'cream' | 'chalk' | 'grid'
  botDifficulty: 'medium', // 'easy' | 'medium' | 'hard'
  customWords: '',
  useCustomOnly: false,
  isPublicListed: false,
};

const CANVAS_THEMES = ['classic', 'cream', 'chalk', 'grid'];
const DIFFICULTIES = ['all', 'easy', 'medium', 'hard'];
const BOT_DIFFICULTIES = ['easy', 'medium', 'hard'];

const BOT_PROFILES = [
  { name: 'PixelPaws', trait: 'Artist', skill: 0.72, chatStyle: 'friendly' },
  { name: 'DoodleBug', trait: 'Speedster', skill: 0.85, chatStyle: 'excited' },
  { name: 'SketchySam', trait: 'Jokester', skill: 0.58, chatStyle: 'playful' },
  { name: 'InkWizard', trait: 'Thinker', skill: 0.78, chatStyle: 'calm' },
  { name: 'BrushBot', trait: 'Casual', skill: 0.52, chatStyle: 'chill' },
  { name: 'Chalky', trait: 'Artist', skill: 0.7, chatStyle: 'friendly' },
  { name: 'Artie', trait: 'Thinker', skill: 0.76, chatStyle: 'calm' },
  { name: 'CrayonFox', trait: 'Speedster', skill: 0.82, chatStyle: 'excited' },
];

const BOT_WAITING_FOR_DRAW = [
  'waiting for you to draw! 👀',
  'blank canvas art? modern! 😄',
  'ready whenever you are!',
  'hmm still waiting for the first line...',
  'pencil ready? go go go!',
];

const BOT_COMPLIMENTS = [
  'ooh nice drawing!',
  'wait that looks actually good!',
  'ahh I think I see where this is going...',
  'keep going, almost got it!',
  'clean lines! 👏',
  'let me squint real hard 🤔',
];

const ALLOWED_EMOJIS = new Set(['🔥', '😂', '❤️', '👏', '🤯', '❓', '👍', '👎']);

class RoomEngine {
  /**
   * @param {object} opts
   * @param {string} opts.code
   * @param {boolean} opts.isPrivate
   * @param {object} [opts.initialSettings]
   * @param {(clientId: string, event: string, data: any) => void} opts.sendTo
   * @param {(event: string, data: any, excludeId?: string) => void} opts.broadcast
   * @param {(summary: object|null) => void} [opts.onDirectoryUpdate]
   */
  constructor({ code, isPrivate, initialSettings, sendTo, broadcast, onDirectoryUpdate }) {
    this.code = code;
    this.isPrivate = Boolean(isPrivate);
    this.sendTo = sendTo;
    this.broadcast = broadcast;
    this.onDirectoryUpdate = onDirectoryUpdate || (() => {});

    this.hostId = null;
    this.settings = {
      ...DEFAULT_SETTINGS,
      ...(initialSettings || {}),
      isPublicListed: !isPrivate || Boolean(initialSettings?.isPublicListed),
      maxPlayers: isPrivate ? clampInt(initialSettings?.maxPlayers, 2, 20, 8) : 8,
    };

    this.players = [];
    this.bannedIps = new Set();
    this.state = 'lobby'; // 'lobby' | 'choosing' | 'drawing' | 'turn_end' | 'game_end'
    this.currentRound = 0;
    this.turnOrder = [];
    this.turnIndex = -1;
    this.drawerId = null;
    this.wordChoices = [];
    this.currentWord = null;
    this.currentCategory = '';
    this.usedWords = new Set();
    this.revealedIndices = new Set();
    this.hintSchedule = [];
    this.timeLeft = 0;

    // Anti-cheat drawing progress tracking (bots CANNOT guess until player actually draws!)
    this.drawProgress = {
      strokeCount: 0,
      fillCount: 0,
      shapeCount: 0,
      coverageCells: new Set(),
      firstStrokeAt: 0,
      lastStrokeAt: 0,
    };
    this.botState = new Map(); // botId -> { waitingMsgSent, wrongGuesses, typoSent, cracked, nextThinkAt, typingTimer }

    this.timerInterval = null;
    this.botTimers = [];
    this.guessedOrder = [];
    this.guesserPointsSum = 0;
    this.reactions = { likes: new Set(), dislikes: new Set() };
    this.voteKicks = new Map();
    this.drawHistory = [];
    this.strokeGroups = [];
  }

  getDirectorySummary() {
    const humans = this.players.filter((p) => !p.isBot).length;
    if (humans === 0) return null;
    const isListed = !this.isPrivate || this.settings.isPublicListed;
    return {
      code: this.code,
      roomName: this.settings.roomName,
      isPublic: isListed,
      players: this.players.length,
      humans,
      bots: this.players.length - humans,
      maxPlayers: this.settings.maxPlayers,
      language: this.settings.language,
      category: this.settings.category,
      gameMode: this.settings.gameMode,
      state: this.state,
      round: this.currentRound || 0,
      totalRounds: this.settings.rounds,
      updatedAt: Date.now(),
    };
  }

  pushDirectory() {
    try {
      this.onDirectoryUpdate(this.getDirectorySummary());
    } catch {}
  }

  addPlayer(clientId, { name, avatar, ip }) {
    if (this.players.some((p) => p.id === clientId)) return true;
    if (this.players.length >= this.settings.maxPlayers) {
      this.sendTo(clientId, 'error_msg', { message: 'This room is full.' });
      return false;
    }
    if (ip && this.bannedIps.has(ip)) {
      this.sendTo(clientId, 'error_msg', { message: 'You have been kicked from this room.' });
      return false;
    }

    const player = {
      id: clientId,
      name: sanitizeName(name),
      avatar: sanitizeAvatar(avatar),
      score: 0,
      turnPoints: 0,
      streak: 0,
      guessed: false,
      isBot: false,
      ip: ip || null,
    };

    this.players.push(player);
    if (!this.hostId) this.hostId = player.id;

    this.emitSystemMessage(`${player.name} joined the room!`, 'join');
    this.emitRoomSnapshot(clientId);
    this.broadcastPlayers();
    this.pushDirectory();

    if (!this.isPrivate && this.state === 'lobby' && this.players.length >= 2) {
      this.startGame(null);
    }
    return true;
  }

  removePlayer(clientId) {
    const idx = this.players.findIndex((p) => p.id === clientId);
    if (idx === -1) return;
    const [leaving] = this.players.splice(idx, 1);
    this.emitSystemMessage(`${leaving.name} left the room.`, 'leave');

    const humansLeft = this.players.filter((p) => !p.isBot);
    if (humansLeft.length === 0) {
      this.clearTimers();
      this.pushDirectory();
      return;
    }

    if (this.hostId === leaving.id) {
      this.hostId = humansLeft[0].id;
      this.emitSystemMessage(`${humansLeft[0].name} is now the room host.`, 'info');
      this.broadcast('host_changed', { hostId: this.hostId });
    }

    this.broadcastPlayers();
    this.pushDirectory();

    if (this.players.length < 2 && this.state !== 'lobby' && this.state !== 'game_end') {
      this.returnToLobby('Not enough players to continue.');
      return;
    }
    if (this.drawerId === leaving.id && (this.state === 'choosing' || this.state === 'drawing')) {
      this.endTurn('drawer_left');
      return;
    }
    if (this.state === 'drawing') {
      const guessers = this.players.filter((p) => p.id !== this.drawerId);
      if (guessers.length > 0 && guessers.every((p) => p.guessed)) {
        this.endTurn('all_guessed');
      }
    }
  }

  addBot(requesterId) {
    if (!this.isPrivate || this.hostId !== requesterId) return;
    if (this.players.length >= this.settings.maxPlayers) {
      this.sendTo(requesterId, 'error_msg', { message: 'Room is full, cannot add more bots.' });
      return;
    }
    const usedNames = new Set(this.players.map((p) => p.name));
    const profile =
      BOT_PROFILES.find((p) => !usedNames.has(p.name)) || {
        name: `Bot${Math.floor(10 + Math.random() * 89)}`,
        trait: 'Casual',
        skill: 0.6,
        chatStyle: 'chill',
      };

    const bot = {
      id: `bot-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
      name: profile.name,
      avatar: sanitizeAvatar({}),
      score: 0,
      turnPoints: 0,
      streak: 0,
      guessed: false,
      isBot: true,
      botTrait: profile.trait,
      botSkill: profile.skill,
      ip: null,
    };
    this.players.push(bot);
    this.emitSystemMessage(`${bot.name} (${profile.trait} Bot) joined the room!`, 'join');
    this.broadcastPlayers();
    this.pushDirectory();
  }

  removeBot(requesterId, botId) {
    if (this.hostId !== requesterId) return;
    const idx = this.players.findIndex((p) => p.id === botId && p.isBot);
    if (idx === -1) return;
    const [removed] = this.players.splice(idx, 1);
    this.botState.delete(removed.id);
    this.emitSystemMessage(`${removed.name} was removed.`, 'leave');
    this.broadcastPlayers();
    this.pushDirectory();

    if (this.drawerId === removed.id && (this.state === 'choosing' || this.state === 'drawing')) {
      this.endTurn('drawer_left');
    } else if (this.players.length < 2 && this.state !== 'lobby' && this.state !== 'game_end') {
      this.returnToLobby('Not enough players to continue.');
    }
  }

  updateSettings(requesterId, raw) {
    if (!this.isPrivate || this.hostId !== requesterId) return;
    if (this.state !== 'lobby' && this.state !== 'game_end') return;

    const minPlayers = Math.max(2, this.players.length);
    this.settings = {
      roomName: sanitizeRoomName(raw?.roomName, this.settings.roomName),
      maxPlayers: clampInt(raw?.maxPlayers, minPlayers, 20, this.settings.maxPlayers),
      language: LANGUAGES.includes(raw?.language) ? raw.language : this.settings.language,
      category: CATEGORIES.includes(raw?.category) ? raw.category : this.settings.category,
      difficulty: DIFFICULTIES.includes(raw?.difficulty) ? raw.difficulty : this.settings.difficulty,
      showCategory: raw?.showCategory !== undefined ? Boolean(raw.showCategory) : this.settings.showCategory,
      drawTime: clampInt(raw?.drawTime, 15, 240, this.settings.drawTime),
      chooseTime: clampInt(raw?.chooseTime, 10, 30, this.settings.chooseTime),
      rounds: clampInt(raw?.rounds, 2, 10, this.settings.rounds),
      gameMode: ['normal', 'hidden', 'combination'].includes(raw?.gameMode)
        ? raw.gameMode
        : this.settings.gameMode,
      wordCount: clampInt(raw?.wordCount, 1, 5, this.settings.wordCount),
      hintsCount: clampInt(raw?.hintsCount, 0, 5, this.settings.hintsCount),
      allowShapes: raw?.allowShapes !== undefined ? Boolean(raw.allowShapes) : this.settings.allowShapes,
      closeGuessHints:
        raw?.closeGuessHints !== undefined ? Boolean(raw.closeGuessHints) : this.settings.closeGuessHints,
      canvasTheme: CANVAS_THEMES.includes(raw?.canvasTheme) ? raw.canvasTheme : this.settings.canvasTheme,
      botDifficulty: BOT_DIFFICULTIES.includes(raw?.botDifficulty)
        ? raw.botDifficulty
        : this.settings.botDifficulty,
      customWords: typeof raw?.customWords === 'string' ? raw.customWords.slice(0, 4000) : this.settings.customWords,
      useCustomOnly: Boolean(raw?.useCustomOnly),
      isPublicListed: raw?.isPublicListed !== undefined ? Boolean(raw.isPublicListed) : this.settings.isPublicListed,
    };

    this.broadcast('settings_updated', this.settings);
    this.pushDirectory();
  }

  startGame(requesterId) {
    if (requesterId && this.hostId !== requesterId) return;
    if (this.players.length < 2) {
      if (requesterId) {
        this.sendTo(requesterId, 'error_msg', {
          message: 'At least 2 players are required. Invite a friend or click "+ Add Bot".',
        });
      }
      return;
    }
    if (this.settings.useCustomOnly) {
      const parsed = parseCustomWords(this.settings.customWords);
      if (parsed.length < 3) {
        if (requesterId) {
          this.sendTo(requesterId, 'error_msg', {
            message: 'Add at least 3 custom words (comma-separated) or disable "Custom words only".',
          });
        }
        return;
      }
    }

    this.clearTimers();
    for (const p of this.players) {
      p.score = 0;
      p.turnPoints = 0;
      p.streak = 0;
      p.guessed = false;
    }
    this.usedWords.clear();
    this.currentRound = 1;
    this.turnOrder = this.players.map((p) => p.id);
    this.turnIndex = -1;

    this.broadcast('game_started', {
      rounds: this.settings.rounds,
      settings: this.settings,
    });
    this.broadcastPlayers();
    this.pushDirectory();
    this.nextTurn();
  }

  returnToLobby(reason = '') {
    this.clearTimers();
    this.state = 'lobby';
    this.drawerId = null;
    this.currentWord = null;
    this.currentCategory = '';
    this.wordChoices = [];
    this.revealedIndices.clear();
    this.drawHistory = [];
    this.strokeGroups = [];
    this.botState.clear();
    for (const p of this.players) {
      p.guessed = false;
      p.turnPoints = 0;
    }
    if (reason) this.emitSystemMessage(reason, 'info');
    this.broadcast('back_to_lobby', {
      settings: this.settings,
      hostId: this.hostId,
      players: this.serializePlayers(),
    });
    this.pushDirectory();
  }

  nextTurn() {
    this.clearTimers();

    const activeIds = new Set(this.players.map((p) => p.id));
    this.turnOrder = this.turnOrder.filter((id) => activeIds.has(id));
    for (const p of this.players) {
      if (!this.turnOrder.includes(p.id)) this.turnOrder.push(p.id);
    }

    if (this.players.length < 2) {
      this.returnToLobby('Not enough players to continue.');
      return;
    }

    this.turnIndex++;
    if (this.turnIndex >= this.turnOrder.length) {
      this.currentRound++;
      if (this.currentRound > this.settings.rounds) {
        this.endGame();
        return;
      }
      this.turnIndex = 0;
      this.turnOrder = this.players.map((p) => p.id);
    }

    const drawerId = this.turnOrder[this.turnIndex];
    const drawer = this.players.find((p) => p.id === drawerId);
    if (!drawer) {
      this.nextTurn();
      return;
    }

    this.state = 'choosing';
    this.drawerId = drawer.id;
    this.currentWord = null;
    this.currentCategory = '';
    this.revealedIndices.clear();
    this.hintSchedule = [];
    this.guessedOrder = [];
    this.guesserPointsSum = 0;
    this.reactions = { likes: new Set(), dislikes: new Set() };
    this.drawHistory = [];
    this.strokeGroups = [];
    this.botState.clear();
    this.resetDrawProgress();
    for (const p of this.players) {
      p.guessed = false;
      p.turnPoints = 0;
    }

    const pool = getWordPool(
      this.settings.language,
      this.settings.customWords,
      this.settings.useCustomOnly,
      this.settings.category,
      this.settings.difficulty
    );
    const preferred = drawer.isBot && !this.settings.useCustomOnly ? KNOWN_RECIPE_WORDS : null;
    this.wordChoices = pickWordChoices(
      pool,
      this.usedWords,
      this.settings.wordCount,
      this.settings.gameMode,
      preferred
    );

    this.broadcast('canvas_clear', {});
    this.broadcastPlayers();
    this.emitSystemMessage(`${drawer.name} is choosing a word!`, 'turn');

    this.timeLeft = this.settings.chooseTime || 15;
    this.broadcast('turn_choosing', {
      round: this.currentRound,
      totalRounds: this.settings.rounds,
      drawerId: drawer.id,
      drawerName: drawer.name,
      timeLeft: this.timeLeft,
    });
    this.pushDirectory();

    if (drawer.isBot) {
      const t = setTimeout(() => {
        if (this.state === 'choosing' && this.drawerId === drawer.id) {
          const chosen = this.wordChoices[Math.floor(Math.random() * this.wordChoices.length)];
          this.selectWord(drawer.id, chosen);
        }
      }, 1500 + Math.floor(Math.random() * 1400));
      this.botTimers.push(t);
    } else {
      this.sendTo(drawer.id, 'word_choices', { words: this.wordChoices, timeLeft: this.timeLeft });
    }

    this.timerInterval = setInterval(() => {
      if (this.state !== 'choosing') return;
      this.timeLeft--;
      this.broadcast('timer_tick', { timeLeft: this.timeLeft });
      if (this.timeLeft <= 0) {
        const autoWord = this.wordChoices[Math.floor(Math.random() * this.wordChoices.length)];
        this.selectWord(drawer.id, autoWord);
      }
    }, 1000);
  }

  resetDrawProgress() {
    this.drawProgress = {
      strokeCount: 0,
      fillCount: 0,
      shapeCount: 0,
      coverageCells: new Set(),
      firstStrokeAt: 0,
      lastStrokeAt: 0,
    };
  }

  recordDrawProgress(op) {
    const dp = this.drawProgress;
    const now = Date.now();
    if (op.type === 'clear') {
      // If drawer wipes the canvas clean, reset progress so bots don't guess off an empty canvas!
      this.resetDrawProgress();
      return;
    }
    if (!dp.firstStrokeAt) dp.firstStrokeAt = now;
    dp.lastStrokeAt = now;

    if (op.type === 'stroke') {
      if (op.tool !== 'eraser') {
        dp.strokeCount++;
        const cell1 = `${Math.floor(op.x1 / 50)},${Math.floor(op.y1 / 50)}`;
        const cell2 = `${Math.floor(op.x2 / 50)},${Math.floor(op.y2 / 50)}`;
        dp.coverageCells.add(cell1);
        dp.coverageCells.add(cell2);
      }
    } else if (op.type === 'shape') {
      dp.shapeCount++;
      dp.strokeCount += 4;
      const s = op.shape;
      if (s?.k === 'rect') {
        dp.coverageCells.add(`${Math.floor(s.x / 50)},${Math.floor(s.y / 50)}`);
        dp.coverageCells.add(`${Math.floor((s.x + s.w) / 50)},${Math.floor((s.y + s.h) / 50)}`);
      } else if (s?.k === 'circle' || s?.k === 'ellipse') {
        dp.coverageCells.add(`${Math.floor(s.cx / 50)},${Math.floor(s.cy / 50)}`);
        dp.coverageCells.add(`${Math.floor((s.cx + (s.r || s.rx)) / 50)},${Math.floor(s.cy / 50)}`);
      }
    } else if (op.type === 'fill') {
      dp.fillCount++;
    }
  }

  selectWord(playerId, word) {
    if (this.state !== 'choosing' || this.drawerId !== playerId) return;
    if (!this.wordChoices.includes(word)) return;

    this.clearTimers();
    this.state = 'drawing';
    this.currentWord = word;
    this.currentCategory = this.settings.showCategory ? getWordCategory(word) : '';
    this.usedWords.add(word.toLowerCase());
    this.revealedIndices.clear();
    this.resetDrawProgress();
    this.timeLeft = this.settings.drawTime;

    const revealIndices =
      this.settings.gameMode === 'hidden'
        ? []
        : pickRevealableIndices(word, this.settings.hintsCount);

    this.hintSchedule = revealIndices.map((charIdx, i) => {
      const revealAt = Math.max(
        8,
        Math.round(this.settings.drawTime * (1 - (i + 1) / (revealIndices.length + 1.25)))
      );
      return { charIdx, revealAt, revealed: false };
    });

    const drawer = this.players.find((p) => p.id === this.drawerId);
    const hint = buildHintDisplay(word, this.revealedIndices, this.settings.gameMode);

    this.broadcast('turn_drawing', {
      round: this.currentRound,
      totalRounds: this.settings.rounds,
      drawerId: this.drawerId,
      drawerName: drawer ? drawer.name : '',
      timeLeft: this.timeLeft,
      drawTime: this.settings.drawTime,
      hint,
      category: this.currentCategory,
      gameMode: this.settings.gameMode,
      allowShapes: this.settings.allowShapes,
      canvasTheme: this.settings.canvasTheme,
    });

    if (drawer && !drawer.isBot) {
      this.sendTo(drawer.id, 'drawer_word', { word });
    }

    // Initialize realistic per-bot thinking state!
    this.initBotThinkers();

    if (drawer && drawer.isBot) {
      this.scheduleBotDrawing(word, drawer);
    }

    this.timerInterval = setInterval(() => {
      if (this.state !== 'drawing') return;
      this.timeLeft--;

      let hintUpdated = false;
      for (const h of this.hintSchedule) {
        if (!h.revealed && this.timeLeft <= h.revealAt) {
          h.revealed = true;
          this.revealedIndices.add(h.charIdx);
          hintUpdated = true;
        }
      }
      if (hintUpdated) {
        const updatedHint = buildHintDisplay(this.currentWord, this.revealedIndices, this.settings.gameMode);
        this.broadcast('hint_update', { hint: updatedHint });
      }

      // Tick authentic human-like bot AI EVERY second based on ACTUAL canvas progress!
      this.tickBotAI();

      this.broadcast('timer_tick', { timeLeft: this.timeLeft });

      if (this.timeLeft <= 0) {
        this.endTurn('timeout');
      }
    }, 1000);
  }

  initBotThinkers() {
    this.botState.clear();
    const elapsedBase = Date.now();
    const diffMult =
      this.settings.botDifficulty === 'hard'
        ? 0.78
        : this.settings.botDifficulty === 'easy'
        ? 1.38
        : 1.0;

    const sameCatPool = getSameCategoryWords(this.currentWord, this.settings.language, 12);

    for (const p of this.players) {
      if (!p.isBot || p.id === this.drawerId) continue;
      const skill = p.botSkill || 0.65;
      // Thresholds for when a bot is allowed to even TRY cracking the word
      const minStrokesToCrack = Math.round((10 - skill * 3.5) * diffMult); // ~5–11 strokes
      const minCellsToCrack = Math.round((5 - skill * 1.5) * diffMult); // ~3–6 grid cells
      const minSecAfterDraw = Math.round((9 - skill * 4) * diffMult); // ~4–11s after first stroke
      const willSolve = Math.random() < (this.settings.botDifficulty === 'hard' ? 0.92 : this.settings.botDifficulty === 'easy' ? 0.62 : 0.8);

      this.botState.set(p.id, {
        waitingMsgSent: false,
        complimentSent: false,
        wrongCount: 0,
        maxWrongBeforeSolve: 1 + Math.floor(Math.random() * (p.botTrait === 'Jokester' ? 3 : 2)),
        typoSent: false,
        willSolve,
        sameCatGuesses: sameCatPool.slice().sort(() => Math.random() - 0.5),
        minStrokesToCrack: Math.max(4, minStrokesToCrack),
        minCellsToCrack: Math.max(3, minCellsToCrack),
        minSecAfterDraw: Math.max(4, minSecAfterDraw),
        nextActionAt: elapsedBase + 4500 + Math.floor(Math.random() * 5000),
      });
    }
  }

  botTypeAndSend(bot, text, delayMs = 950) {
    if (this.state !== 'drawing' || bot.guessed) return;
    this.broadcast('bot_typing', { name: bot.name, id: bot.id, typing: true });
    const t = setTimeout(() => {
      this.broadcast('bot_typing', { name: bot.name, id: bot.id, typing: false });
      if (this.state !== 'drawing' || bot.guessed) return;
      this.handleGuess(bot, text);
    }, delayMs);
    this.botTimers.push(t);
  }

  tickBotAI() {
    if (this.state !== 'drawing' || !this.currentWord) return;
    const now = Date.now();
    const drawer = this.players.find((p) => p.id === this.drawerId);
    const dp = this.drawProgress;
    const totalDrawUnits = dp.strokeCount;
    const cellCount = dp.coverageCells.size;
    const secSinceFirstStroke = dp.firstStrokeAt ? (now - dp.firstStrokeAt) / 1000 : 0;
    const secElapsed = this.settings.drawTime - this.timeLeft;
    const hintsRevealed = this.revealedIndices.size;

    for (const bot of this.players) {
      if (!bot.isBot || bot.id === this.drawerId || bot.guessed) continue;
      const bs = this.botState.get(bot.id);
      if (!bs || now < bs.nextActionAt) continue;

      // 1. ZERO DRAWING YET -> NEVER GUESS THE WORD! Just act like a curious waiting player.
      if (totalDrawUnits < 3 || cellCount < 2) {
        if (!bs.waitingMsgSent && secElapsed >= 6 && drawer && !drawer.isBot) {
          bs.waitingMsgSent = true;
          const waitMsg = BOT_WAITING_FOR_DRAW[Math.floor(Math.random() * BOT_WAITING_FOR_DRAW.length)];
          this.broadcast('chat_message', {
            playerId: bot.id,
            name: bot.name,
            message: waitMsg,
            kind: 'normal',
          });
          bs.nextActionAt = now + 6000 + Math.random() * 4000;
        } else {
          bs.nextActionAt = now + 2200;
        }
        continue;
      }

      // 2. Player HAS started drawing, check if enough drawing / hints exist to solve!
      const drawingLooksClear =
        totalDrawUnits >= bs.minStrokesToCrack &&
        cellCount >= bs.minCellsToCrack &&
        secSinceFirstStroke >= bs.minSecAfterDraw;
      const lotsOfHints = hintsRevealed >= 2 && totalDrawUnits >= 3;
      const canAttemptSolve = bs.willSolve && (drawingLooksClear || lotsOfHints);

      // Early compliments / emoji reaction on real human drawings
      if (!bs.complimentSent && drawer && !drawer.isBot && totalDrawUnits >= 5 && Math.random() < 0.4) {
        bs.complimentSent = true;
        const comp = BOT_COMPLIMENTS[Math.floor(Math.random() * BOT_COMPLIMENTS.length)];
        this.broadcast('chat_message', {
          playerId: bot.id,
          name: bot.name,
          message: comp,
          kind: 'normal',
        });
        if (Math.random() < 0.55) {
          this.broadcast('float_emoji', {
            emoji: ['🔥', '👏', '❤️', '😂'][Math.floor(Math.random() * 4)],
            x: 0.2 + Math.random() * 0.6,
            name: bot.name,
          });
        }
        bs.nextActionAt = now + 3500 + Math.random() * 3000;
        continue;
      }

      // Wrong plausible same-category guess first (authentic human behavior!)
      if (!canAttemptSolve || bs.wrongCount < bs.maxWrongBeforeSolve) {
        const fakeGuess = bs.sameCatGuesses.shift();
        if (fakeGuess && evaluateGuess(fakeGuess, this.currentWord) === 'wrong') {
          bs.wrongCount++;
          bs.nextActionAt = now + 4500 + Math.random() * 4500;
          this.botTypeAndSend(bot, fakeGuess, 900 + Math.floor(Math.random() * 600));
          continue;
        }
      }

      // Maybe make a realistic human typo (close guess!) once before getting it right
      if (canAttemptSolve && !bs.typoSent && this.currentWord.length >= 4 && Math.random() < 0.35) {
        const typo = makeTypo(this.currentWord);
        if (typo && evaluateGuess(typo, this.currentWord) === 'close') {
          bs.typoSent = true;
          bs.nextActionAt = now + 2600 + Math.random() * 2000;
          this.botTypeAndSend(bot, typo, 800);
          continue;
        }
      }

      // Finally solve the word — ONLY when player has genuinely drawn enough!
      if (canAttemptSolve) {
        bs.nextActionAt = now + 999999;
        this.botTypeAndSend(bot, this.currentWord, 1000 + Math.floor(Math.random() * 900));
      } else {
        bs.nextActionAt = now + 3000 + Math.random() * 2500;
      }
    }
  }

  getOpAnchorPoint(op) {
    if (op.type === 'stroke') return { x: op.x2, y: op.y2 };
    if (op.type === 'shape' && op.shape) {
      const s = op.shape;
      if (s.k === 'rect') return { x: s.x + s.w / 2, y: s.y + s.h / 2 };
      if (s.k === 'circle' || s.k === 'ellipse') return { x: s.cx, y: s.cy };
      if (s.k === 'poly' && s.pts?.length) return { x: s.pts[0][0], y: s.pts[0][1] };
    }
    return null;
  }

  scheduleBotDrawing(word, drawer) {
    const ops = generateBotDrawingOps(word);
    const totalMs = Math.min(13000, Math.max(5000, ops.length * 175));
    const stepDelay = totalMs / Math.max(1, ops.length);

    ops.forEach((op, idx) => {
      const t = setTimeout(() => {
        if (this.state !== 'drawing') return;
        const pt = this.getOpAnchorPoint(op);
        if (pt) {
          this.broadcast('drawer_cursor', { x: pt.x, y: pt.y, name: drawer.name });
        }
        this.applyDrawOp(this.drawerId, op);
      }, 450 + Math.round(idx * stepDelay));
      this.botTimers.push(t);
    });

    const cat = getWordCategory(word);
    if (cat && this.settings.gameMode !== 'hidden') {
      const nudgeTimer = setTimeout(() => {
        if (this.state === 'drawing' && this.guessedOrder.length === 0) {
          this.broadcast('chat_message', {
            playerId: drawer.id,
            name: drawer.name,
            message: `hint: think about "${cat}"! 🎨`,
            kind: 'guessed_chat',
          });
        }
      }, 17000);
      this.botTimers.push(nudgeTimer);
    }
  }

  handleChat(clientId, rawMsg) {
    const player = this.players.find((p) => p.id === clientId);
    if (!player) return;
    const msg = sanitizeText(rawMsg, 120);
    if (!msg) return;
    this.handleGuess(player, msg);
  }

  handleGuess(player, msg) {
    const isDrawingPhase = this.state === 'drawing' && this.currentWord;
    const isDrawer = player.id === this.drawerId;

    if (!isDrawingPhase) {
      this.broadcast('chat_message', {
        playerId: player.id,
        name: player.name,
        message: msg,
        kind: 'normal',
      });
      return;
    }

    if (isDrawer || player.guessed) {
      for (const p of this.players) {
        if (!p.isBot && (p.id === this.drawerId || p.guessed)) {
          this.sendTo(p.id, 'chat_message', {
            playerId: player.id,
            name: player.name,
            message: msg,
            kind: 'guessed_chat',
          });
        }
      }
      return;
    }

    const verdict = evaluateGuess(msg, this.currentWord);
    if (verdict === 'exact') {
      player.guessed = true;
      player.streak = (player.streak || 0) + 1;
      this.guessedOrder.push(player.id);
      const streakBonus = player.streak >= 2 ? Math.min(80, (player.streak - 1) * 25) : 0;
      const pts =
        calculateGuesserPoints(this.timeLeft, this.settings.drawTime, this.guessedOrder.length) +
        streakBonus;
      player.score += pts;
      player.turnPoints = pts;
      this.guesserPointsSum += pts;

      this.broadcast('player_guessed', {
        playerId: player.id,
        name: player.name,
        points: pts,
        streak: player.streak,
        order: this.guessedOrder.length,
      });
      const streakTxt = player.streak >= 2 ? ` (🔥 ${player.streak}x streak!)` : '';
      this.emitSystemMessage(`${player.name} guessed the word!${streakTxt}`, 'guessed');
      this.broadcastPlayers();

      if (!player.isBot) {
        this.sendTo(player.id, 'drawer_word', { word: this.currentWord });
      }

      const guessers = this.players.filter((p) => p.id !== this.drawerId);
      if (guessers.length > 0 && guessers.every((p) => p.guessed)) {
        this.endTurn('all_guessed');
      } else if (this.timeLeft > 25 && this.guessedOrder.length === 1) {
        const half = Math.max(25, Math.floor(this.settings.drawTime * 0.65));
        if (this.timeLeft > half) {
          this.timeLeft = half;
          this.broadcast('timer_tick', { timeLeft: this.timeLeft });
        }
      }
      return;
    }

    if (verdict === 'close' && this.settings.closeGuessHints) {
      if (!player.isBot) {
        this.sendTo(player.id, 'chat_message', {
          playerId: 'system',
          name: '',
          message: `'${msg}' is close!`,
          kind: 'close',
        });
      }
      return;
    }

    this.broadcast('chat_message', {
      playerId: player.id,
      name: player.name,
      message: msg,
      kind: 'normal',
    });
  }

  endTurn(reason) {
    if (this.state !== 'drawing' && this.state !== 'choosing') return;
    this.clearTimers();
    const word = this.currentWord || '';
    const drawer = this.players.find((p) => p.id === this.drawerId);

    for (const p of this.players) {
      if (p.id !== this.drawerId && !p.guessed) p.streak = 0;
    }

    const guessersCount = this.players.filter((p) => p.id !== this.drawerId).length;
    if (drawer && reason !== 'drawer_left') {
      const drawerPts = calculateDrawerPoints(
        this.guesserPointsSum,
        this.guessedOrder.length,
        guessersCount
      );
      drawer.score += drawerPts;
      drawer.turnPoints = drawerPts;
    }

    this.state = 'turn_end';
    this.timeLeft = 5;

    const results = this.players
      .map((p) => ({
        id: p.id,
        name: p.name,
        turnPoints: p.turnPoints,
        totalScore: p.score,
        isDrawer: p.id === this.drawerId,
      }))
      .sort((a, b) => b.turnPoints - a.turnPoints);

    if (word) {
      const reasonText =
        reason === 'all_guessed'
          ? `Everyone guessed it! The word was '${word}'.`
          : reason === 'drawer_left'
          ? `The drawer left! The word was '${word}'.`
          : `Time's up! The word was '${word}'.`;
      this.emitSystemMessage(reasonText, 'reveal');
    }

    this.broadcast('turn_ended', {
      word,
      reason,
      results,
      likes: this.reactions.likes.size,
      dislikes: this.reactions.dislikes.size,
      nextIn: 5,
    });
    this.broadcastPlayers();

    this.timerInterval = setTimeout(() => {
      if (this.state === 'turn_end') this.nextTurn();
    }, 5000);
  }

  endGame() {
    this.clearTimers();
    this.state = 'game_end';
    const standings = this.players
      .slice()
      .sort((a, b) => b.score - a.score)
      .map((p, i) => ({
        rank: i + 1,
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        score: p.score,
        isBot: p.isBot,
      }));

    this.emitSystemMessage(
      standings.length > 0
        ? `Game over! ${standings[0].name} wins with ${standings[0].score} pts!`
        : 'Game over!',
      'winner'
    );

    this.broadcast('game_ended', {
      standings,
      hostId: this.hostId,
      isPrivate: this.isPrivate,
    });
    this.pushDirectory();

    if (!this.isPrivate) {
      this.timerInterval = setTimeout(() => {
        if (this.state === 'game_end' && this.players.length >= 2) this.startGame(null);
        else if (this.state === 'game_end') this.returnToLobby('Waiting for more players...');
      }, 10000);
    }
  }

  applyDrawOp(senderId, op) {
    if (this.state !== 'drawing' || this.drawerId !== senderId) return;
    if (!op || typeof op !== 'object') return;

    if (op.type === 'stroke') {
      const clean = {
        type: 'stroke',
        tool: op.tool === 'eraser' ? 'eraser' : 'brush',
        color: typeof op.color === 'string' ? op.color.slice(0, 16) : '#000000',
        size: Math.max(2, Math.min(80, Number(op.size) || 8)),
        x1: Math.max(0, Math.min(800, Number(op.x1) || 0)),
        y1: Math.max(0, Math.min(600, Number(op.y1) || 0)),
        x2: Math.max(0, Math.min(800, Number(op.x2) || 0)),
        y2: Math.max(0, Math.min(600, Number(op.y2) || 0)),
        isNewStroke: Boolean(op.isNewStroke),
      };
      if (clean.isNewStroke || this.strokeGroups.length === 0) {
        this.strokeGroups.push(this.drawHistory.length);
      }
      if (this.drawHistory.length < 15000) this.drawHistory.push(clean);
      this.recordDrawProgress(clean);
      this.broadcast('draw_op', clean);
    } else if (op.type === 'shape' && op.shape && typeof op.shape === 'object') {
      // Allow bots to draw vector shapes always; check allowShapes for humans
      const sender = this.players.find((p) => p.id === senderId);
      if (sender && !sender.isBot && !this.settings.allowShapes) return;
      const clean = { type: 'shape', shape: op.shape };
      this.strokeGroups.push(this.drawHistory.length);
      if (this.drawHistory.length < 15000) this.drawHistory.push(clean);
      this.recordDrawProgress(clean);
      this.broadcast('draw_op', clean);
    } else if (op.type === 'fill') {
      const clean = {
        type: 'fill',
        color: typeof op.color === 'string' ? op.color.slice(0, 16) : '#000000',
        x: Math.max(0, Math.min(799, Math.floor(Number(op.x) || 0))),
        y: Math.max(0, Math.min(599, Math.floor(Number(op.y) || 0))),
      };
      this.strokeGroups.push(this.drawHistory.length);
      if (this.drawHistory.length < 15000) this.drawHistory.push(clean);
      this.recordDrawProgress(clean);
      this.broadcast('draw_op', clean);
    } else if (op.type === 'clear') {
      this.drawHistory = [];
      this.strokeGroups = [];
      this.recordDrawProgress({ type: 'clear' });
      this.broadcast('canvas_clear', {});
    } else if (op.type === 'undo') {
      if (this.strokeGroups.length > 0) {
        const lastIdx = this.strokeGroups.pop();
        this.drawHistory = this.drawHistory.slice(0, lastIdx);
        this.broadcast('canvas_replay', { ops: this.drawHistory });
      }
    }
  }

  handleCursor(clientId, payload = {}) {
    if (this.state !== 'drawing' || this.drawerId !== clientId) return;
    const player = this.players.find((p) => p.id === clientId);
    this.broadcast(
      'drawer_cursor',
      {
        x: Math.max(0, Math.min(800, Number(payload.x) || 0)),
        y: Math.max(0, Math.min(600, Number(payload.y) || 0)),
        name: player ? player.name : '',
      },
      clientId
    );
  }

  handleReaction(clientId, kind) {
    if (this.state !== 'drawing' || clientId === this.drawerId) return;
    const player = this.players.find((p) => p.id === clientId);
    if (!player) return;

    if (kind === 'like') {
      if (this.reactions.likes.has(player.id)) return;
      this.reactions.dislikes.delete(player.id);
      this.reactions.likes.add(player.id);
      this.emitSystemMessage(`${player.name} liked the drawing!`, 'like');
      this.broadcast('float_emoji', { emoji: '👍', x: 0.72 + Math.random() * 0.2, name: player.name });
    } else if (kind === 'dislike') {
      if (this.reactions.dislikes.has(player.id)) return;
      this.reactions.likes.delete(player.id);
      this.reactions.dislikes.add(player.id);
      this.emitSystemMessage(`${player.name} disliked the drawing!`, 'dislike');
      this.broadcast('float_emoji', { emoji: '👎', x: 0.72 + Math.random() * 0.2, name: player.name });
    }
    this.broadcast('reaction_update', {
      likes: this.reactions.likes.size,
      dislikes: this.reactions.dislikes.size,
    });
  }

  handleFloatEmoji(clientId, emoji) {
    if (!ALLOWED_EMOJIS.has(emoji)) return;
    const player = this.players.find((p) => p.id === clientId);
    this.broadcast('float_emoji', {
      emoji,
      x: 0.15 + Math.random() * 0.7,
      name: player ? player.name : '',
    });
  }

  handleKick(requesterId, targetId) {
    const voter = this.players.find((p) => p.id === requesterId);
    const target = this.players.find((p) => p.id === targetId);
    if (!voter || !target || voter.id === target.id) return;

    if (target.isBot && this.hostId === voter.id) {
      this.removeBot(requesterId, target.id);
      return;
    }

    if (this.isPrivate && this.hostId === voter.id) {
      this.executeKick(target, 'Kicked by room host.');
      return;
    }

    if (!this.voteKicks.has(target.id)) this.voteKicks.set(target.id, new Set());
    const votes = this.voteKicks.get(target.id);
    if (votes.has(voter.id)) return;
    votes.add(voter.id);

    const humans = this.players.filter((p) => !p.isBot).length;
    const required = Math.max(2, Math.ceil(humans / 2));
    this.emitSystemMessage(`${voter.name} voted to kick ${target.name} (${votes.size}/${required})`, 'warn');
    if (votes.size >= required) this.executeKick(target, 'Kicked by vote.');
  }

  executeKick(target, reason) {
    this.voteKicks.delete(target.id);
    if (target.ip && this.isPrivate) this.bannedIps.add(target.ip);
    this.sendTo(target.id, 'kicked', { reason });
    this.removePlayer(target.id);
  }

  handleEvent(clientId, event, data = {}) {
    switch (event) {
      case 'update_settings': this.updateSettings(clientId, data); break;
      case 'add_bot': this.addBot(clientId); break;
      case 'remove_bot': this.removeBot(clientId, data.botId); break;
      case 'start_game': this.startGame(clientId); break;
      case 'return_lobby':
        if (this.hostId === clientId) this.returnToLobby('Host returned the room to the lobby.');
        break;
      case 'select_word': this.selectWord(clientId, data.word); break;
      case 'draw_op': this.applyDrawOp(clientId, data); break;
      case 'drawer_cursor': this.handleCursor(clientId, data); break;
      case 'chat_send': this.handleChat(clientId, data.message); break;
      case 'react': this.handleReaction(clientId, data.kind); break;
      case 'float_emoji': this.handleFloatEmoji(clientId, data.emoji); break;
      case 'kick_player': this.handleKick(clientId, data.targetId); break;
      case 'leave_room': this.removePlayer(clientId); break;
      default: break;
    }
  }

  serializePlayers() {
    const sorted = this.players.slice().sort((a, b) => b.score - a.score);
    const rankMap = new Map();
    sorted.forEach((p, i) => rankMap.set(p.id, i + 1));

    return this.players.map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      score: p.score,
      streak: p.streak || 0,
      rank: rankMap.get(p.id) || 1,
      guessed: p.guessed,
      isDrawer: p.id === this.drawerId,
      isHost: p.id === this.hostId,
      isBot: p.isBot,
      botTrait: p.botTrait || '',
    }));
  }

  broadcastPlayers() {
    this.broadcast('players_update', {
      players: this.serializePlayers(),
      hostId: this.hostId,
    });
  }

  emitSystemMessage(message, kind = 'info') {
    this.broadcast('chat_message', { playerId: 'system', name: '', message, kind });
  }

  emitRoomSnapshot(clientId) {
    const hint = this.currentWord
      ? buildHintDisplay(this.currentWord, this.revealedIndices, this.settings.gameMode)
      : { text: '', lengths: [] };

    this.sendTo(clientId, 'room_joined', {
      code: this.code,
      isPrivate: this.isPrivate,
      hostId: this.hostId,
      selfId: clientId,
      settings: this.settings,
      state: this.state,
      round: this.currentRound || 1,
      totalRounds: this.settings.rounds,
      drawerId: this.drawerId,
      timeLeft: this.timeLeft,
      hint,
      category: this.currentCategory,
      players: this.serializePlayers(),
      drawHistory: this.drawHistory,
      likes: this.reactions.likes.size,
      dislikes: this.reactions.dislikes.size,
      languages: LANGUAGES,
      categories: CATEGORIES,
    });
  }

  clearTimers() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      clearTimeout(this.timerInterval);
      this.timerInterval = null;
    }
    while (this.botTimers.length > 0) clearTimeout(this.botTimers.pop());
  }
}

module.exports = { RoomEngine, DEFAULT_SETTINGS, CANVAS_THEMES, DIFFICULTIES, BOT_DIFFICULTIES };
