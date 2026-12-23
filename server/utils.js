'use strict';

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(length = 6) {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

function sanitizeText(input, maxLen = 100) {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeName(input) {
  const cleaned = sanitizeText(input, 20);
  return cleaned || `Player${Math.floor(100 + Math.random() * 900)}`;
}

function sanitizeRoomName(input, fallback = 'BrushBlitz Room') {
  const cleaned = sanitizeText(input, 32);
  return cleaned || fallback;
}

function normalizeGuess(str) {
  if (typeof str !== 'string') return '';
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s*\+\s*/g, ' ')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const prev = new Array(n + 1);
  const curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

function evaluateGuess(guessRaw, targetRaw) {
  const guess = normalizeGuess(guessRaw);
  const target = normalizeGuess(targetRaw);
  if (!guess || !target) return 'wrong';
  if (guess === target) return 'exact';

  const guessCompact = guess.replace(/\s+/g, '');
  const targetCompact = target.replace(/\s+/g, '');
  if (guessCompact === targetCompact) return 'exact';

  const dist = levenshtein(guess, target);
  if (target.length >= 3 && dist <= (target.length >= 7 ? 2 : 1)) {
    return 'close';
  }
  if (
    guess.length >= 3 &&
    target.includes(' ') &&
    target.split(' ').some((part) => part.length >= 3 && guess === part)
  ) {
    return 'close';
  }
  return 'wrong';
}

function makeTypo(word) {
  const clean = String(word || '').toLowerCase();
  if (clean.length < 4) return null;
  const idx = 1 + Math.floor(Math.random() * (clean.length - 2));
  const r = Math.random();
  if (r < 0.4 && clean[idx] !== ' ' && clean[idx + 1] !== ' ') {
    // Swap two adjacent letters (e.g. "pizza" -> "pizaz")
    return clean.slice(0, idx) + clean[idx + 1] + clean[idx] + clean.slice(idx + 2);
  }
  if (r < 0.75 && clean[idx] !== ' ') {
    // Drop a letter (e.g. "dragon" -> "drgon")
    return clean.slice(0, idx) + clean.slice(idx + 1);
  }
  // Double a letter (e.g. "tiger" -> "tiiger")
  return clean.slice(0, idx) + clean[idx] + clean.slice(idx);
}

function difficultyOfWord(word) {
  const clean = String(word || '').trim();
  const len = clean.replace(/\s+/g, '').length;
  const words = clean.split(/\s+/).length;
  if (words >= 2 || len >= 9) return 'hard';
  if (len >= 6) return 'medium';
  return 'easy';
}

function buildHintDisplay(word, revealedIndices, gameMode) {
  if (!word) return { text: '', lengths: [] };
  if (gameMode === 'hidden') {
    return { text: '?????', lengths: [], hidden: true };
  }
  let text = '';
  const lengths = [];
  let currentWordLen = 0;

  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    if (ch === ' ') {
      if (currentWordLen > 0) lengths.push(currentWordLen);
      currentWordLen = 0;
      text += '  ';
    } else if (ch === '-' || ch === '+' || ch === "'") {
      if (currentWordLen > 0 && ch === '+') {
        lengths.push(currentWordLen);
        currentWordLen = 0;
      }
      text += ch;
    } else {
      currentWordLen++;
      text += revealedIndices.has(i) ? ch : '_';
    }
  }
  if (currentWordLen > 0) lengths.push(currentWordLen);

  return { text, lengths, hidden: false };
}

function pickRevealableIndices(word, maxHints) {
  if (!word || maxHints <= 0) return [];
  const candidates = [];
  for (let i = 0; i < word.length; i++) {
    if (/[a-zA-Z0-9\u00C0-\u024F]/.test(word[i])) candidates.push(i);
  }
  const cap = Math.min(maxHints, Math.max(0, Math.floor(candidates.length * 0.5)));
  const shuffled = candidates.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, cap);
}

function clampInt(value, min, max, fallback) {
  const num = Number.parseInt(value, 10);
  if (Number.isNaN(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function sanitizeAvatar(avatar) {
  return {
    shape: clampInt(avatar?.shape, 0, 5, Math.floor(Math.random() * 6)),
    color: clampInt(avatar?.color, 0, 31, Math.floor(Math.random() * 32)),
    eyes: clampInt(avatar?.eyes, 0, 17, Math.floor(Math.random() * 18)),
    mouth: clampInt(avatar?.mouth, 0, 17, Math.floor(Math.random() * 18)),
    accessory: clampInt(avatar?.accessory, 0, 15, 0),
  };
}

function calculateGuesserPoints(timeLeft, drawTime, guessOrder) {
  const timeRatio = drawTime > 0 ? Math.max(0, Math.min(1, timeLeft / drawTime)) : 0;
  const orderBonus = Math.max(0.6, 1 - (guessOrder - 1) * 0.07);
  const raw = (120 + 380 * timeRatio) * orderBonus;
  return Math.max(50, Math.round(raw));
}

function calculateDrawerPoints(guesserPointsSum, correctCount, totalGuessers) {
  if (totalGuessers <= 0 || correctCount <= 0) return 0;
  const completionRatio = correctCount / totalGuessers;
  const avgGuesser = guesserPointsSum / correctCount;
  return Math.max(40, Math.round(avgGuesser * (0.45 + 0.55 * completionRatio)));
}

module.exports = {
  generateRoomCode,
  sanitizeText,
  sanitizeName,
  sanitizeRoomName,
  normalizeGuess,
  evaluateGuess,
  makeTypo,
  difficultyOfWord,
  buildHintDisplay,
  pickRevealableIndices,
  clampInt,
  sanitizeAvatar,
  calculateGuesserPoints,
  calculateDrawerPoints,
};
