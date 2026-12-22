# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Vanilla JavaScript Tetris on HTML5 Canvas. No dependencies, no `package.json`, no build step, no linter, no test suite. The three source files are `index.html`, `style.css`, and `game.js`. The README and all user-facing text (overlay messages, button labels, HUD hints) are in Spanish; keep new UI strings in Spanish.

## Running

Open `index.html` directly in a browser, or serve the folder statically (preferred):

```bash
python -m http.server 8000   # then open http://localhost:8000
npx serve .
```

There are no automated tests. Check changes by playing the game in a browser.

## Architecture (`game.js`)

- **Global mutable state.** All game state is module-level `let` variables (`board`, `current`, `next`, `score`, `lines`, `level`, `paused`, `gameOver`, `lastTime`, `dropAccum`, `dropInterval`, `animId`, `gameStartLevel`, `activeKeys`). `init()` resets every one of them. Add any new state there as well, or a restart will not reset it. The exception is `startLevel`, a preference set from the pause menu: `init()` copies it to `gameStartLevel`, so changing it only affects the next game.
- **Cell values are color indices.** `board` is a `ROWS × COLS` matrix of `0` (empty) or `1–8`. Each piece shape in `PIECES[type]` is filled with its own `type` number, so the same number indexes `COLORS`. Types 1–7 are the standard pieces, drawn uniformly (`* 7 + 1`) in `randomPiece()`; type 8 is a special 5-block U piece drawn with probability `U_CHANCE`. `PIECES`, `COLORS`, and `randomPiece()` must stay in sync.
- **Pieces** are `{ type, shape, x, y }`. `shape` is a square matrix copied from `PIECES`. Rotation produces a new matrix (`rotateCW`), and `tryRotate` tries horizontal kicks `[0, -1, 1, -2, 2]`. There is no SRS and no counter-clockwise rotation.
- **`collide(shape, ox, oy)`** handles every movement and placement check. Cells with `y < 0` are allowed (above the board).
- **Lock pipeline:** `lockPiece()` → `merge()` → `clearLines()` (updates score, level and `dropInterval`) → `spawn()`. `spawn()` calls `endGame()` when the new piece collides on arrival.
- **Loop:** `loop()` runs on `requestAnimationFrame`. It adds frame time to `dropAccum` and applies gravity when that reaches `dropInterval`. Pause and game over stop it with `cancelAnimationFrame(animId)`, and resuming restarts it by calling `loop()`.
- **Rendering:** the board is redrawn in full every frame (`draw()`: grid, locked cells, ghost at alpha 0.2, current piece). The next-piece preview (`drawNext()`) is redrawn only from `spawn()`. The HUD DOM (`updateHUD()`) is updated after each keypress and line clear.
- **Pause menu:** `P` / `Escape` call `togglePause()`, which shows or hides `#pause-menu` (`#overlay` is only for game over). While `paused`, the `keydown` handler ignores every game key, so the menu's buttons and select keep their native keyboard behavior. `activeKeys` holds the keys freshly pressed since the game started or resumed; repeats of any other key are ignored, so a key held through the menu does nothing until pressed again. Closing the menu blurs its controls.
- **Scoring:** `LINE_SCORES[cleared] * level`, plus 1 point per soft-drop row and 2 points per hard-drop cell. `updateLevel()`, called from `init()` and `clearLines()`, sets the level to `gameStartLevel + floor(lines / 10)` and the drop speed to `max(100, 1000 - (level - 1) * 90)` ms.

## Coupled values

- The `<canvas id="board">` size in `index.html` (300×600) must equal `COLS*BLOCK × ROWS*BLOCK`.
- `#next-canvas` (120×120) assumes a 4×4 grid of 30px cells (`NB` and the `4` constants in `drawNext()`).
- The DOM element IDs looked up at the top of `game.js` must match `index.html`.
