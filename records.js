'use strict';

// Récords locales: carga, validación, guardado, reseteo y render.
// Script clásico cargado antes de game.js, que usa estas funciones como globales.

const RECORDS_KEY = 'tetris-records';
const MAX_RECORDS = 5;
const NAME_MAX = 12; // igual que el maxlength de #player-name
const DEFAULT_NAME = 'Anónimo';
const RESET_TEXT = 'Borrar récords';
const RESET_CONFIRM_TEXT = '¿Seguro? Pulsa otra vez';
const RESET_CONFIRM_MS = 4000;

let records = sanitizeRecords(null);
let memoryOnly = false; // true si localStorage no admite escritura
let resetTimer;

function cleanCount(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

function cleanEntry(entry) {
  const name = typeof entry?.name === 'string' ? entry.name.trim().slice(0, NAME_MAX) : '';
  return {
    name: name || DEFAULT_NAME,
    score: cleanCount(entry?.score),
    lines: cleanCount(entry?.lines),
    combo: cleanCount(entry?.combo),
  };
}

// Convierte cualquier valor en un objeto de récords válido.
function sanitizeRecords(data) {
  const top = (Array.isArray(data?.top) ? data.top : [])
    .map(cleanEntry)
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RECORDS);
  return {
    top,
    bestCombo: Math.max(cleanCount(data?.bestCombo), ...top.map(entry => entry.combo)),
    maxLines: Math.max(cleanCount(data?.maxLines), ...top.map(entry => entry.lines)),
  };
}

function loadRecords() {
  if (memoryOnly) return;
  let raw;
  // sin localStorage se conservan los récords en memoria
  try { raw = localStorage.getItem(RECORDS_KEY); } catch (_) { return; }
  let data = null;
  try { data = JSON.parse(raw); } catch (_) {}
  records = sanitizeRecords(data);
}

function saveRecords() {
  try { localStorage.setItem(RECORDS_KEY, JSON.stringify(records)); } catch (_) { memoryOnly = true; }
}

function isTopScore(score) {
  return score > 0 && (records.top.length < MAX_RECORDS || score > records.top[MAX_RECORDS - 1].score);
}

// Mejor combo y líneas máximas: cuentan en toda partida acabada, entre o no en el top.
function updateBests(combo, lines) {
  loadRecords(); // otra pestaña puede haber guardado
  records.bestCombo = Math.max(records.bestCombo, combo);
  records.maxLines = Math.max(records.maxLines, lines);
  saveRecords();
}

// Inserta la entrada en orden y devuelve su posición (-1 si no entra en el top).
function addRecord(entry) {
  loadRecords();
  if (!isTopScore(entry.score)) return -1;
  const clean = cleanEntry(entry);
  const found = records.top.findIndex(other => clean.score > other.score);
  const index = found === -1 ? records.top.length : found;
  records.top.splice(index, 0, clean);
  records = sanitizeRecords(records);
  saveRecords();
  return index;
}

function resetRecords() {
  records = sanitizeRecords(null);
  try { localStorage.removeItem(RECORDS_KEY); } catch (_) {}
}

// Los nombres los escribe el jugador: siempre textContent, nunca innerHTML.
function createEl(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function createRow(tag, values) {
  const row = createEl('tr');
  row.append(...values.map(value => createEl(tag, value)));
  return row;
}

// Pinta los récords en todos los .records-list; resalta la fila `highlight`.
function renderRecords(highlight = -1) {
  const isEmpty = !records.top.length && !records.bestCombo && !records.maxLines;
  document.querySelectorAll('.records-list').forEach(list => {
    list.replaceChildren();
    if (records.top.length) {
      const table = createEl('table');
      const head = createEl('thead');
      head.append(createRow('th', ['#', 'Nombre', 'Puntos', 'Líneas', 'Combo']));
      const body = createEl('tbody');
      records.top.forEach((entry, i) => {
        const row = createRow('td', [i + 1, entry.name, entry.score.toLocaleString(), entry.lines, entry.combo]);
        if (i === highlight) row.className = 'highlight';
        body.append(row);
      });
      table.append(head, body);
      list.append(table);
    } else {
      list.append(createEl('p', 'Todavía no hay puntuaciones', 'records-empty'));
    }
    list.append(createEl('p', `Mejor combo: ${records.bestCombo} · Líneas máximas: ${records.maxLines}`, 'records-bests'));
  });
  document.querySelectorAll('.reset-records').forEach(btn => {
    disarmReset(btn);
    btn.hidden = isEmpty;
  });
}

// ---- Borrar récords: confirmación en dos pasos en el propio botón ----
function disarmReset(btn) {
  clearTimeout(resetTimer);
  btn.classList.remove('armed');
  btn.textContent = RESET_TEXT;
}

document.querySelectorAll('.reset-records').forEach(btn => {
  // mantener Enter pulsado repite el clic: tampoco cuenta como confirmación
  btn.addEventListener('keydown', e => { if (e.repeat) e.preventDefault(); });
  btn.addEventListener('click', e => {
    if (e.detail > 1) return; // un doble clic no cuenta como confirmación
    if (btn.classList.contains('armed')) {
      resetRecords();
      renderRecords();
      return;
    }
    btn.classList.add('armed');
    btn.textContent = RESET_CONFIRM_TEXT;
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => disarmReset(btn), RESET_CONFIRM_MS);
  });
});

loadRecords();
renderRecords();
