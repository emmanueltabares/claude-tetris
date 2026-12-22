# Tetris

Implementación del clásico **Tetris** en JavaScript vanilla, usando HTML5 Canvas y CSS. Sin dependencias externas, sin frameworks, sin proceso de build: solo abrir y jugar.

![Tech](https://img.shields.io/badge/HTML5-Canvas-orange)
![Tech](https://img.shields.io/badge/CSS3-blueviolet)
![Tech](https://img.shields.io/badge/JavaScript-Vanilla-yellow)

---

## Tabla de contenidos

- [Tetris](#tetris)
  - [Tabla de contenidos](#tabla-de-contenidos)
  - [Qué hace el proyecto](#qué-hace-el-proyecto)
  - [Cómo ejecutar el juego](#cómo-ejecutar-el-juego)
    - [Opción 1: abrir el archivo directamente](#opción-1-abrir-el-archivo-directamente)
    - [Opción 2: servidor local (recomendado)](#opción-2-servidor-local-recomendado)
  - [Controles](#controles)
  - [Cómo funciona](#cómo-funciona)
    - [1. `index.html`](#1-indexhtml)
    - [2. `style.css`](#2-stylecss)
    - [3. `game.js`](#3-gamejs)
    - [4. `records.js`](#4-recordsjs)
    - [5. `skins.js`](#5-skinsjs)
    - [Flujo del juego](#flujo-del-juego)
  - [Tecnologías](#tecnologías)
  - [Estructura del proyecto](#estructura-del-proyecto)
  - [Personalización](#personalización)
    - [Añadir una skin](#añadir-una-skin)
  - [Licencia](#licencia)

---

## Qué hace el proyecto

Es una versión jugable del Tetris clásico con todas las mecánicas que esperarías:

- Tablero de **10 × 20** celdas.
- Las **7 piezas estándar** (I, O, T, S, Z, J, L) con colores diferenciados.
- Una **pieza especial U** de 5 bloques (rosa) que aparece ocasionalmente (~8 % de las veces).
- **Rotación** con _wall kicks_ básicos (pequeños desplazamientos para que la pieza pueda rotar pegada a la pared).
- **Soft drop** (bajada acelerada) y **hard drop** (caída instantánea).
- **Pieza fantasma** (_ghost piece_): muestra dónde aterrizará la pieza actual.
- **Vista previa** de la siguiente pieza.
- **Sistema de puntuación** clásico de Tetris (100 / 300 / 500 / 800 multiplicado por nivel).
- **Niveles** que aumentan cada 10 líneas y aceleran la caída.
- **Menú de pausa** con reanudar, reiniciar, lista de controles y selector de nivel inicial (1–10).
- **Game Over** con opción de reinicio.
- **Pantalla de inicio** con los récords y el botón **Jugar**.
- **Récords locales**: top 5 con nombre, mejor combo y líneas máximas, guardados en el navegador.
- **Skins**: Retro, Neon, Pastel y Pixel art. Se cambian al momento con los botones de arriba a la izquierda y la elección se guarda en el navegador.

---

## Cómo ejecutar el juego

No hay nada que instalar ni compilar. Tienes dos opciones:

### Opción 1: abrir el archivo directamente

```bash
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows
```

### Opción 2: servidor local (recomendado)

Cualquier servidor estático funciona. Algunos ejemplos:

```bash
# Con Python 3
python3 -m http.server 8000

# Con Node.js (npx)
npx serve .

# Con PHP
php -S localhost:8000
```

Después abre `http://localhost:8000` en el navegador.

---

## Controles

| Tecla     | Acción                            |
| --------- | --------------------------------- |
| `←` / `→` | Mover la pieza horizontalmente    |
| `↑` o `X` | Rotar la pieza en sentido horario |
| `↓`       | Soft drop (bajar más rápido)      |
| `Espacio` | Hard drop (caída instantánea)     |
| `P` / `Esc` | Abrir / cerrar el menú de pausa |

Con el menú de pausa abierto, las teclas del juego quedan bloqueadas. Si reanudas con una tecla todavía pulsada, no actúa hasta que la vuelvas a pulsar. El **nivel inicial** elegido en el menú se aplica en la próxima partida, no en la actual.

---

## Cómo funciona

El juego se compone de cinco archivos que cooperan:

### 1. `index.html`

Define la estructura visual:

- Un `<canvas id="board">` de **300 × 600** píxeles donde se renderiza el tablero.
- Un panel lateral con `SCORE`, `LINES`, `LEVEL`, vista de la siguiente pieza y la lista de controles.
- Un overlay de **GAME OVER** (`#overlay`) y otro con el menú de **PAUSA** (`#pause-menu`).
- Una pantalla de inicio (`#start-screen`) con los récords y el botón **Jugar**.

### 2. `style.css`

Aporta el aspecto visual con estética _dark / retro arcade_: fondo oscuro, tipografía monoespaciada para los marcadores y _backdrop blur_ en los overlays. Los bloques `:root[data-skin="…"]` del final cambian los colores de la página según la skin, con variantes para tema claro y oscuro (Neon es siempre negro).

### 3. `game.js`

Contiene toda la lógica del juego. A grandes rasgos:

- **Modelo del tablero**: una matriz `ROWS × COLS` donde cada celda guarda `0` (vacía) o un índice de color (1–8) que identifica la pieza.
- **Piezas**: definidas como matrices cuadradas. Para rotar se calcula la transposición + reverso de filas (`rotateCW`).
- **Detección de colisiones** (`collide`): comprueba que ninguna celda de la pieza salga del tablero ni se solape con bloques ya fijados.
- **Wall kicks** (`tryRotate`): si la rotación choca, intenta desplazar la pieza ±1 y ±2 columnas antes de descartar el giro.
- **Game loop** (`loop`): basado en `requestAnimationFrame`, acumula el tiempo transcurrido y baja la pieza una fila cuando se supera `dropInterval`.
- **Limpieza de líneas** (`clearLines`): recorre el tablero de abajo hacia arriba; cada fila completa se elimina y se inserta una vacía en la cima.
- **Puntuación**: usa la tabla clásica `[0, 100, 300, 500, 800]` multiplicada por el nivel actual; el hard drop suma 2 puntos por celda recorrida y el soft drop 1 punto por fila.
- **Nivel y velocidad** (`updateLevel`): la partida empieza en el nivel inicial elegido y sube uno cada 10 líneas; la velocidad de caída se calcula como `max(100, 1000 − (level − 1) × 90)` milisegundos.
- **Ghost piece** (`ghostY`): proyecta la posición final de la pieza actual hacia abajo y la dibuja semitransparente (`globalAlpha = 0.2`, o el `ghostAlpha` de la skin).

### 4. `records.js`

Gestiona los récords; se carga antes que `game.js`.

- Se guardan en `localStorage`, clave `tetris-records`: `{ top: [{ name, score, lines, combo }], bestCombo, maxLines }`. Los datos corruptos se descartan y, sin `localStorage`, los récords duran hasta cerrar la página.
- Si la puntuación entra en el **top 5**, el Game Over pide un nombre (máximo 12 caracteres) y resalta la fila guardada. Al reiniciar sin guardar se usa el nombre escrito o "Anónimo".
- El **combo** es el número de piezas consecutivas que limpian líneas.
- El **mejor combo** y las **líneas máximas** se actualizan al acabar cada partida, entre o no en el top. Una partida reiniciada a medias no cuenta.
- **Borrar récords** pide confirmación: hay que pulsar el botón dos veces.

### 5. `skins.js`

Define `SKINS`: cada skin tiene su paleta (`colors`) y su función para dibujar un bloque (`drawBlock`). Se carga antes que `game.js`, que usa la skin activa en cada redibujado.

### Flujo del juego

```
Jugar → init()
  ├─ createBoard()                  → matriz vacía
  ├─ next = randomPiece()
  ├─ spawn()                        → mueve next a current y genera nueva next
  └─ requestAnimationFrame(loop)
        ↓
   loop(timestamp)
     ├─ acumula dt
     ├─ si dt ≥ dropInterval → baja la pieza o llama a lockPiece()
     ├─ draw()  (grid + tablero + ghost + pieza actual)
     └─ requestAnimationFrame(loop), salvo en Game Over

   keydown → mover / rotar / soft-drop / hard-drop / pausa
```

Cuando una pieza recién generada ya colisiona al aparecer (`spawn`), se dispara `endGame()` y se muestra el overlay de **Game Over** con los récords.

---

## Tecnologías

- **HTML5** — marcado y dos elementos `<canvas>` (tablero y vista previa).
- **CSS3** — _flexbox_, variables de color, `backdrop-filter` y `box-shadow`.
- **JavaScript (ES6+) vanilla** — `const`/`let`, _arrow functions_, _spread operator_, `Array.from`, _template literals_…
- **Canvas 2D API** — para todo el renderizado del juego.
- **`requestAnimationFrame`** — para el bucle de juego sincronizado con el navegador.

**Sin dependencias.** No hay `package.json`, ni bundler, ni transpilador.

---

## Estructura del proyecto

```
03-tetris/
├── index.html      # Estructura del DOM y canvas
├── style.css       # Estilos del juego (dark theme)
├── records.js      # Récords locales (localStorage)
├── skins.js        # Paletas y dibujo de bloques de cada skin
├── game.js         # Toda la lógica del Tetris (~350 líneas)
└── README.md
```

---

## Personalización

Algunos parámetros fáciles de tunear en `game.js`:

| Constante      | Significado                              | Por defecto           |
| -------------- | ---------------------------------------- | --------------------- |
| `COLS`         | Columnas del tablero                     | `10`                  |
| `ROWS`         | Filas del tablero                        | `20`                  |
| `BLOCK`        | Tamaño en píxeles de cada celda          | `30`                  |
| `LINE_SCORES`  | Puntos por 1, 2, 3 o 4 líneas eliminadas | `[0,100,300,500,800]` |
| `U_CHANCE`     | Probabilidad de que salga la pieza U     | `0.08`                |
| `dropInterval` | Velocidad de caída en ms (`updateLevel`) | `1000` en el nivel 1  |

> Si cambias `COLS`, `ROWS` o `BLOCK`, recuerda ajustar también `width` y `height` del `<canvas id="board">` en `index.html` para que coincida (`COLS × BLOCK` × `ROWS × BLOCK`).

### Añadir una skin

1. En `skins.js`, añade una entrada a `SKINS` con `colors` (`null` en el índice 0 y 8 colores) y `drawBlock(context, px, py, size, color)`; `ghostAlpha` es opcional (opacidad de la pieza fantasma). `game.js` ya aplica la transparencia de la pieza fantasma y restaura el contexto después de cada bloque; para atenuar algo, multiplica `globalAlpha` en lugar de asignarlo.
2. En `index.html`, añade un botón a `#skin-selector` con `data-skin` igual a la clave de la skin.
3. Al final de `style.css`, añade `:root[data-skin="clave"]` con las variables de color y, si hace falta, `:root[data-skin="clave"][data-theme="light"]` para el tema claro.

---

## Licencia

Proyecto de uso libre con fines educativos y de práctica.
