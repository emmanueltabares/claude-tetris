# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Vanilla JavaScript Tetris on HTML5 Canvas. No dependencies, no `package.json`, no build step, no linter, no test suite. The five source files are `index.html`, `style.css`, `records.js`, `skins.js`, and `game.js`. The scripts are classic scripts sharing one global scope (the game must work over `file://`, so no ES modules), and `records.js` and `skins.js` load before `game.js`. The README and all user-facing text (overlay messages, button labels, HUD hints) are in Spanish; keep new UI strings in Spanish.

## Running

Open `index.html` directly in a browser, or serve the folder statically (preferred):

```bash
python -m http.server 8000   # then open http://localhost:8000
npx serve .
```

There are no automated tests. Check changes by playing the game in a browser.

## Architecture (`game.js`)

- **Global mutable state.** All game state is module-level `let` variables (`board`, `current`, `next`, `score`, `lines`, `level`, `paused`, `gameOver`, `lastTime`, `dropAccum`, `dropInterval`, `animId`, `gameStartLevel`, `activeKeys`, `combo`, `maxCombo`, `pendingRecord`, `started`). `init()` resets every one of them (it sets `started` to `true`). Add any new state there as well, or a restart will not reset it. The exception is `startLevel`, a preference set from the pause menu: `init()` copies it to `gameStartLevel`, so changing it only affects the next game.
- **Start screen.** Nothing runs on page load: `#start-screen` is visible and its Jugar button calls `init()`. Until then `started` is `false`, which blocks the keyboard and pause, and `current` is undefined, so guard any redraw outside the loop with `if (current)`.
- **Cell values are color indices.** `board` is a `ROWS × COLS` matrix of `0` (empty) or `1–8`. Each piece shape in `PIECES[type]` is filled with its own `type` number, so the same number indexes the active skin's `colors`. Types 1–7 are the standard pieces, drawn uniformly (`* 7 + 1`) in `randomPiece()`; type 8 is a special 5-block U piece drawn with probability `U_CHANCE`. `PIECES`, `randomPiece()`, and the `colors` of every skin in `skins.js` must stay in sync.
- **Pieces** are `{ type, shape, x, y }`. `shape` is a square matrix copied from `PIECES`. Rotation produces a new matrix (`rotateCW`), and `tryRotate` tries horizontal kicks `[0, -1, 1, -2, 2]`. There is no SRS and no counter-clockwise rotation.
- **`collide(shape, ox, oy)`** handles every movement and placement check. Cells with `y < 0` are allowed (above the board).
- **Lock pipeline:** `lockPiece()` → `merge()` → `clearLines()` (updates score, level and `dropInterval`) → combo update (compares `lines` before and after) → `spawn()`. `spawn()` calls `endGame()` when the new piece collides on arrival.
- **Loop:** `loop()` runs on `requestAnimationFrame`. It adds frame time to `dropAccum` and applies gravity when that reaches `dropInterval`. Pause and game over stop it with `cancelAnimationFrame(animId)`, and resuming restarts it by calling `loop()`. `loop()` must not schedule a frame once `gameOver` is set, because a gravity lock ends the game from inside the frame itself.
- **Rendering:** the board is redrawn in full every frame (`draw()`: grid, locked cells, ghost at the skin's `ghostAlpha` or 0.2, current piece). The next-piece preview (`drawNext()`) is redrawn only from `spawn()` and `applySkin()`. The HUD DOM (`updateHUD()`) is updated after each keypress and line clear.
- **Skins:** `SKINS` in `skins.js` maps a key to `{ colors, drawBlock(context, px, py, size, color), ghostAlpha? }`. `drawBlock()` in `game.js` sets `globalAlpha` (ghost) and wraps the skin's function in `save()`/`restore()`, so a skin must scale alpha with `globalAlpha *= …`, never assign it. `applySkin()` validates the key (fallback `retro`), sets `data-skin` on `<html>`, and redraws the board and preview if `current` exists. The choice is stored in `localStorage` under `skin`.
- **Pause menu:** `P` / `Escape` call `togglePause()`, which shows or hides `#pause-menu` (`#overlay` is only for game over). While `paused`, the `keydown` handler ignores every game key, so the menu's buttons and select keep their native keyboard behavior. `activeKeys` holds the keys freshly pressed since the game started or resumed; repeats of any other key are ignored, so a key held through the menu does nothing until pressed again. Closing the menu blurs its controls.
- **Scoring:** `LINE_SCORES[cleared] * level`, plus 1 point per soft-drop row and 2 points per hard-drop cell. `updateLevel()`, called from `init()` and `clearLines()`, sets the level to `gameStartLevel + floor(lines / 10)` and the drop speed to `max(100, 1000 - (level - 1) * 90)` ms.

## Records (`records.js`)

- Stored in `localStorage` under `tetris-records` as `{ top: [{ name, score, lines, combo }], bestCombo, maxLines }`. Everything read goes through `sanitizeRecords()`; if storage is unavailable, records live in memory only.
- `endGame()` → `showGameOverRecords()` updates `bestCombo`/`maxLines` for every finished game and, if the score enters the top 5, sets `pendingRecord` and shows the name form. `savePendingRecord()` (Guardar, Enter or Reiniciar) saves it at most once by clearing `pendingRecord`.
- `renderRecords(highlight)` repaints every `.records-list` (start screen and game over). Player names must be written with `textContent`, never `innerHTML`.
- The document `keydown` handler ignores events from `#player-name`, so typing a name never triggers game keys.

## Coupled values

- The `<canvas id="board">` size in `index.html` (300×600) must equal `COLS*BLOCK × ROWS*BLOCK`.
- `#next-canvas` (120×120) assumes a 4×4 grid of 30px cells (`NB` and the `4` constants in `drawNext()`).
- The DOM element IDs looked up at the top of `game.js` must match `index.html`.
- The `maxlength` of `#player-name` must equal `NAME_MAX` in `records.js`.
- A skin's key must match in `SKINS`, the `data-skin` button in `#skin-selector` (`index.html`), and the `:root[data-skin="…"]` blocks in `style.css`. Those blocks must stay at the end of the file: they tie in specificity with `:root[data-theme="light"]`. A skin that overrides colors needs a light variant (`[data-skin="…"][data-theme="light"]`), except Neon, which is black in both themes, so any new color variable must also be set there. Retro has no block; it uses the base variables.
