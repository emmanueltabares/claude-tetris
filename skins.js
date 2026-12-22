'use strict';

// Cada skin define:
//   colors    → paleta por tipo de pieza (índices 1–8; el 0 es la celda vacía)
//   drawBlock → dibuja un bloque de lado `size` con la esquina superior izquierda en (px, py)
//   ghostAlpha → opcional: opacidad de la pieza fantasma (0.2 si no se indica)
// game.js fija globalAlpha antes de llamar a drawBlock y restaura el contexto después, así que
// para dibujar algo más tenue hay que multiplicar (`globalAlpha *= …`), nunca asignar.
// El resto del aspecto (página, panel, tablero) está en style.css, en :root[data-skin="…"].

// Textura 7×7 de la skin pixel: '+' aclara, '-' oscurece, '.' deja el color base.
const PIXEL_TEXTURE = [
  '++++++-',
  '+....--',
  '+.+.-.-',
  '+..-..-',
  '+.-.+.-',
  '+-....-',
  '-------',
];

// Bloques neon ya dibujados, por color y tamaño: repetir shadowBlur en cada frame es costoso.
const neonSprites = new Map();
const NEON_GLOW = 12;

function neonSprite(color, size) {
  const key = color + size;
  if (!neonSprites.has(key)) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = size + NEON_GLOW * 2;
    const context = sprite.getContext('2d');
    context.translate(NEON_GLOW, NEON_GLOW);
    context.strokeStyle = color;
    context.lineWidth = 2;
    context.shadowColor = color;
    context.shadowBlur = NEON_GLOW;
    context.strokeRect(3, 3, size - 6, size - 6);
    // relleno tenue, sin glow
    context.shadowBlur = 0;
    context.globalAlpha = 0.35;
    context.fillStyle = color;
    context.fillRect(4, 4, size - 8, size - 8);
    neonSprites.set(key, sprite);
  }
  return neonSprites.get(key);
}

// Traza un rectángulo redondeado (arcTo en vez de roundRect, que falta en navegadores antiguos).
function roundedRect(context, x, y, w, h, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + w, y, x + w, y + h, radius);
  context.arcTo(x + w, y + h, x, y + h, radius);
  context.arcTo(x, y + h, x, y, radius);
  context.arcTo(x, y, x + w, y, radius);
  context.closePath();
}

const SKINS = {
  retro: {
    colors: [
      null,
      '#4dd0e1', // I - cyan
      '#ffd54f', // O - yellow
      '#ba68c8', // T - purple
      '#81c784', // S - green
      '#e57373', // Z - red
      '#90caf9', // J - azul pálido
      '#ffb74d', // L - orange
      '#f06292', // U - pink (pieza especial)
    ],
    drawBlock(context, px, py, size, color) {
      context.fillStyle = color;
      context.fillRect(px + 1, py + 1, size - 2, size - 2);
      // highlight
      context.fillStyle = 'rgba(255,255,255,0.12)';
      context.fillRect(px + 1, py + 1, size - 2, 4);
    },
  },

  neon: {
    ghostAlpha: 0.45,
    colors: [null, '#00f0ff', '#fff000', '#c640ff', '#39ff14', '#ff3131', '#4d7cff', '#ff9100', '#ff2bd6'],
    drawBlock(context, px, py, size, color) {
      context.drawImage(neonSprite(color, size), px - NEON_GLOW, py - NEON_GLOW);
    },
  },

  pastel: {
    ghostAlpha: 0.45,
    colors: [null, '#a0dfe6', '#f8e3a0', '#d3b8ec', '#b2e2b8', '#f6b0b0', '#b0c8f5', '#fbcba2', '#f7b6d6'],
    drawBlock(context, px, py, size, color) {
      context.fillStyle = color;
      roundedRect(context, px + 1, py + 1, size - 2, size - 2, 8);
      context.fill();
      // contorno: separa los tonos suaves del fondo claro
      context.strokeStyle = 'rgba(70,40,90,0.3)';
      context.lineWidth = 1;
      roundedRect(context, px + 1.5, py + 1.5, size - 3, size - 3, 7.5);
      context.stroke();
      // brillo
      context.fillStyle = 'rgba(255,255,255,0.5)';
      roundedRect(context, px + 7, py + 5, size - 14, 4, 2);
      context.fill();
    },
  },

  pixel: {
    ghostAlpha: 0.3,
    colors: [null, '#29adff', '#ffd000', '#9a5fc4', '#00b843', '#e8304f', '#5a6ee0', '#f08a00', '#ff77a8'],
    drawBlock(context, px, py, size, color) {
      context.fillStyle = color;
      context.fillRect(px + 1, py + 1, size - 2, size - 2);
      const texel = (size - 2) / PIXEL_TEXTURE.length;
      for (const [mark, tone] of [['+', 'rgba(255,255,255,0.35)'], ['-', 'rgba(0,0,0,0.3)']]) {
        context.fillStyle = tone;
        for (let r = 0; r < PIXEL_TEXTURE.length; r++)
          for (let c = 0; c < PIXEL_TEXTURE[r].length; c++)
            if (PIXEL_TEXTURE[r][c] === mark)
              context.fillRect(px + 1 + c * texel, py + 1 + r * texel, texel, texel);
      }
    },
  },
};
