'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
  [[8,0,8],[8,8,8],[0,0,0]],                  // U (5 bloques, ocasional)
];

const LINE_SCORES = [0, 100, 300, 500, 800];
const U_CHANCE = 0.08; // probabilidad de que salga la pieza U (~1 de cada 12)

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const pauseMenu = document.getElementById('pause-menu');
const resumeBtn = document.getElementById('resume-btn');
const pauseRestartBtn = document.getElementById('pause-restart-btn');
const controlsBtn = document.getElementById('controls-btn');
const pauseControls = document.getElementById('pause-controls');
const startLevelSelect = document.getElementById('start-level');

const startScreen = document.getElementById('start-screen');
const playBtn = document.getElementById('play-btn');
const gameOverRecords = document.getElementById('gameover-records');
const recordForm = document.getElementById('record-form');
const playerName = document.getElementById('player-name');

let board, current, next, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;
let gameStartLevel; // nivel con el que empezó la partida en curso
let activeKeys;     // teclas pulsadas de nuevo desde el inicio o la última pausa
let startLevel = 1; // preferencia para la próxima partida; init() no la resetea
let combo, maxCombo; // piezas consecutivas que limpian líneas
let pendingRecord = null; // puntuación del top aún sin guardar
let started = false; // false hasta pulsar Jugar

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function randomPiece() {
  const type = Math.random() < U_CHANCE ? 8 : Math.floor(Math.random() * 7) + 1;
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function tryRotate() {
  const rotated = rotateCW(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      return;
    }
  }
}

function merge() {
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        board[current.y + r][current.x + c] = current.shape[r][c];
}

function updateLevel() {
  level = gameStartLevel + Math.floor(lines / 10);
  dropInterval = Math.max(100, 1000 - (level - 1) * 90);
}

function clearLines() {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(v => v !== 0)) {
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      r++;
    }
  }
  if (cleared) {
    lines += cleared;
    score += (LINE_SCORES[cleared] || 0) * level;
    updateLevel();
    updateHUD();
  }
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  score += (gy - current.y) * 2;
  current.y = gy;
  lockPiece();
}

function softDrop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  merge();
  const linesBefore = lines;
  clearLines();
  combo = lines > linesBefore ? combo + 1 : 0;
  maxCombo = Math.max(maxCombo, combo);
  spawn();
}

function spawn() {
  current = next;
  next = randomPiece();
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
}

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  context.save();
  context.globalAlpha = alpha ?? 1;
  skin.drawBlock(context, x * size, y * size, size, skin.colors[colorIndex]);
  context.restore(); // la skin puede cambiar globalAlpha, shadowBlur, etc.
}

function drawGrid() {
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--grid').trim();
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // board
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK);

  // ghost
  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, skin.ghostAlpha ?? 0.2);

  // current piece
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);
}

function drawNext() {
  const NB = 30;
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  const shape = next.shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(nextCtx, offX + c, offY + r, shape[r][c], NB);
}

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);
  overlayTitle.textContent = 'GAME OVER';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlay.classList.remove('hidden');
  showGameOverRecords();
}

function showGameOverRecords() {
  updateBests(maxCombo, lines);
  renderRecords();
  pendingRecord = isTopScore(score) ? { score, lines, combo: maxCombo } : null;
  recordForm.hidden = !pendingRecord;
  gameOverRecords.hidden = false;
  if (pendingRecord) {
    playerName.value = '';
    playerName.focus();
  }
}

function savePendingRecord() {
  if (!pendingRecord) return;
  const index = addRecord({ ...pendingRecord, name: playerName.value });
  pendingRecord = null;
  recordForm.hidden = true;
  renderRecords(index);
}

function openPauseMenu() {
  pauseMenu.classList.remove('hidden');
  pauseMenu.focus(); // el foco va al menú, no a un botón: Space no debe activar nada sin querer
}

function closePauseMenu() {
  if (pauseMenu.contains(document.activeElement)) document.activeElement.blur();
  pauseMenu.classList.add('hidden');
}

function togglePause() {
  if (!started || gameOver) return;
  paused = !paused;
  activeKeys.clear();
  if (!paused) {
    closePauseMenu();
    lastTime = performance.now();
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    openPauseMenu();
  }
}

function loop(ts) {
  const dt = ts - lastTime;
  lastTime = ts;
  dropAccum += dt;
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
    } else {
      lockPiece();
    }
  }
  draw();
  if (!gameOver) animId = requestAnimationFrame(loop);
}

function init() {
  started = true;
  board = createBoard();
  score = 0;
  lines = 0;
  gameStartLevel = startLevel;
  updateLevel();
  activeKeys = new Set();
  combo = 0;
  maxCombo = 0;
  pendingRecord = null;
  paused = false;
  gameOver = false;
  dropAccum = 0;
  lastTime = performance.now();
  next = randomPiece();
  spawn();
  updateHUD();
  startScreen.classList.add('hidden');
  gameOverRecords.hidden = true;
  overlay.classList.add('hidden');
  closePauseMenu();
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

document.addEventListener('keydown', e => {
  if (e.target === playerName) {
    // una tecla mantenida desde la partida no debe escribir en el campo recién enfocado
    if (e.repeat && !playerName.value) e.preventDefault();
    return;
  }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (e.repeat || !started || gameOver || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    togglePause();
    return;
  }
  if (!started || paused || gameOver) return;
  if (!e.repeat) activeKeys.add(e.code);
  else if (!activeKeys.has(e.code)) { // sigue pulsada desde antes de reanudar
    if (e.code === 'Space') e.preventDefault();
    return;
  }
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) current.x--;
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) current.x++;
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
  }
  updateHUD();
});

playBtn.addEventListener('click', init);

restartBtn.addEventListener('click', () => {
  savePendingRecord();
  init();
});

recordForm.addEventListener('submit', e => {
  e.preventDefault();
  savePendingRecord();
});

// ---- Menú de pausa ----
resumeBtn.addEventListener('click', togglePause);
pauseRestartBtn.addEventListener('click', init);

controlsBtn.addEventListener('click', () => {
  pauseControls.hidden = !pauseControls.hidden;
  controlsBtn.setAttribute('aria-expanded', !pauseControls.hidden);
});

startLevelSelect.addEventListener('change', () => {
  startLevel = Number(startLevelSelect.value);
});

// ---- Skins (definidas en skins.js; retro por defecto) ----
const skinButtons = document.querySelectorAll('#skin-selector button');
let skin;

function applySkin(name) {
  const key = Object.hasOwn(SKINS, name) ? name : 'retro';
  skin = SKINS[key];
  document.documentElement.dataset.skin = key;
  for (const btn of skinButtons) btn.setAttribute('aria-pressed', btn.dataset.skin === key);
  if (current) { draw(); drawNext(); } // redibuja (útil en pausa / game over)
}

for (const btn of skinButtons) {
  btn.addEventListener('click', () => {
    try { localStorage.setItem('skin', btn.dataset.skin); } catch (_) {}
    applySkin(btn.dataset.skin);
    btn.blur(); // evita que Space (caída) active el botón
  });
}

// Con un botón enfocado por teclado, Space elige la skin en lugar de soltar la pieza
document.getElementById('skin-selector').addEventListener('keydown', e => {
  if (e.code === 'Space') e.stopPropagation();
});

let savedSkin = 'retro';
try { savedSkin = localStorage.getItem('skin'); } catch (_) {}
applySkin(savedSkin);

// ---- Tema claro / oscuro (oscuro por defecto) ----
const themeToggle = document.getElementById('theme-toggle');

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeToggle.setAttribute('aria-checked', theme === 'light');
  if (current) draw(); // redibuja (útil en pausa / game over)
}

themeToggle.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('theme', theme); } catch (_) {}
  applyTheme(theme);
  themeToggle.blur(); // evita que Space (caída) active el botón
});

let savedTheme = 'dark';
try { savedTheme = localStorage.getItem('theme') === 'light' ? 'light' : 'dark'; } catch (_) {}
document.documentElement.dataset.theme = savedTheme;
themeToggle.setAttribute('aria-checked', savedTheme === 'light');
