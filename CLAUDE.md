# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Vanilla JavaScript Tetris on HTML5 Canvas. No dependencies, no `package.json`, no build step, no linter, no test suite. The four source files are `index.html`, `style.css`, `skins.js`, and `game.js`; the last two are classic scripts (no ES modules, so `file://` works) and `skins.js` must load first. The README and all user-facing text (overlay messages, button labels, HUD hints) are in Spanish; keep new UI strings in Spanish.

## Running

Open `index.html` directly in a browser, or serve the folder statically (preferred):

```bash
python -m http.server 8000   # then open http://localhost:8000
npx serve .
```

There are no automated tests. Check changes by playing the game in a browser.

## Architecture (`game.js`)

- **Global mutable state.** All game state is module-level `let` variables (`board`, `current`, `next`, `score`, `lines`, `level`, `paused`, `gameOver`, `lastTime`, `dropAccum`, `dropInterval`, `animId`). `init()` resets every one of them. Add any new state there as well, or a restart will not reset it.
- **Cell values are color indices.** `board` is a `ROWS × COLS` matrix of `0` (empty) or `1–8`. Each piece shape in `PIECES[type]` is filled with its own `type` number, so the same number indexes the active skin's `colors`. Types 1–7 are the standard pieces, drawn uniformly (`* 7 + 1`) in `randomPiece()`; type 8 is a special 5-block U piece drawn with probability `U_CHANCE`. `PIECES`, `randomPiece()`, and the `colors` of every skin in `skins.js` must stay in sync.
- **Pieces** are `{ type, shape, x, y }`. `shape` is a square matrix copied from `PIECES`. Rotation produces a new matrix (`rotateCW`), and `tryRotate` tries horizontal kicks `[0, -1, 1, -2, 2]`. There is no SRS and no counter-clockwise rotation.
- **`collide(shape, ox, oy)`** handles every movement and placement check. Cells with `y < 0` are allowed (above the board).
- **Lock pipeline:** `lockPiece()` → `merge()` → `clearLines()` (updates score, level and `dropInterval`) → `spawn()`. `spawn()` calls `endGame()` when the new piece collides on arrival.
- **Loop:** `loop()` runs on `requestAnimationFrame`. It adds frame time to `dropAccum` and applies gravity when that reaches `dropInterval`. Pause and game over stop it with `cancelAnimationFrame(animId)`, and resuming restarts it by calling `loop()`.
- **Rendering:** the board is redrawn in full every frame (`draw()`: grid, locked cells, ghost at the skin's `ghostAlpha` or 0.2, current piece). The next-piece preview (`drawNext()`) is redrawn only from `spawn()` and `applySkin()`. The HUD DOM (`updateHUD()`) is updated after each keypress and line clear.
- **Skins:** `SKINS` in `skins.js` maps a key to `{ colors, drawBlock(context, px, py, size, color), ghostAlpha? }`. `drawBlock()` in `game.js` sets `globalAlpha` (ghost) and wraps the skin's function in `save()`/`restore()`, so a skin must scale alpha with `globalAlpha *= …`, never assign it. `applySkin()` validates the key (fallback `retro`), sets `data-skin` on `<html>`, and redraws the board and preview if `current` exists. The choice is stored in `localStorage` under `skin`.
- **Scoring:** `LINE_SCORES[cleared] * level`, plus 1 point per soft-drop row and 2 points per hard-drop cell. The level is `floor(lines / 10) + 1`, and the drop speed is `max(100, 1000 - (level - 1) * 90)` ms.

## Coupled values

- The `<canvas id="board">` size in `index.html` (300×600) must equal `COLS*BLOCK × ROWS*BLOCK`.
- `#next-canvas` (120×120) assumes a 4×4 grid of 30px cells (`NB` and the `4` constants in `drawNext()`).
- The DOM element IDs looked up at the top of `game.js` must match `index.html`.
- A skin's key must match in `SKINS`, the `data-skin` button in `#skin-selector` (`index.html`), and the `:root[data-skin="…"]` blocks in `style.css`. Those blocks must stay at the end of the file: they tie in specificity with `:root[data-theme="light"]`. A skin that overrides colors needs a light variant (`[data-skin="…"][data-theme="light"]`), except Neon, which is black in both themes, so any new color variable must also be set there. Retro has no block; it uses the base variables.

## Known quirk

`togglePause()` shows the overlay when pausing but never adds the `hidden` class back on resume, so the "PAUSA" overlay stays on screen after unpausing.
