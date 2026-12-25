'use strict';
/*
 * Gera a prova visual do design avançado sem navegador:
 * clássica 64×32 vs volumétrica, frente/costas/3/4, usando os mesmos
 * rasterizadores determinísticos da interface.
 * Uso: node tools/render-advanced-proof.js [saida.png]
 */
const fs = require('node:fs');
const C = require('../src/armor-core.js');
const M = require('../src/model3d.js');
const A = require('../src/advanced-armor.js');
const { pngEncode } = require('./render-model-proof.js');

const FONT = {
  A: ['010', '101', '111', '101', '101'], C: ['011', '100', '100', '100', '011'],
  E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'],
  I: ['111', '010', '010', '010', '111'], L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'], N: ['101', '111', '111', '101', '101'],
  O: ['010', '101', '101', '101', '010'], R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'],
  '3': ['110', '001', '010', '001', '110'], '4': ['101', '101', '111', '001', '001'],
  '6': ['011', '100', '111', '101', '111'], '2': ['110', '001', '010', '100', '111'],
  '/': ['001', '001', '010', '100', '100'], 'X': ['101', '101', '010', '101', '101'],
  ' ': ['000', '000', '000', '000', '000']
};
function texto(data, width, rotulo, cx, y, escala, cor) {
  let x = Math.round(cx - (rotulo.length * 4 * escala - escala) / 2);
  for (const ch of rotulo.toUpperCase()) {
    (FONT[ch] || FONT[' ']).forEach((linha, gy) => {
      [...linha].forEach((bit, gx) => {
        if (bit !== '1') return;
        for (let dy = 0; dy < escala; dy++) for (let dx = 0; dx < escala; dx++) {
          const i = ((y + gy * escala + dy) * width + x + gx * escala + dx) * 4;
          data[i] = cor[0]; data[i + 1] = cor[1]; data[i + 2] = cor[2]; data[i + 3] = 255;
        }
      });
    });
    x += 4 * escala;
  }
}

function main() {
  const saida = process.argv[2] || 'preview-armadura-volumetrica.png';
  const design = A.generateAdvancedArmor({ preset: 'evangelineMeka', seed: 'vexanium-meka-1' });
  const classica = C.generateArmor({ preset: 'asj', seed: 'vexanium-meka-1' });
  const vistas = [
    { rotulo: 'FRENTE', vista: M.VIEWS.frente },
    { rotulo: 'COSTAS', vista: M.VIEWS.costas },
    { rotulo: '3/4', vista: M.VIEWS.tresQuartos }
  ];
  const pw = 360, ph = 430, rotuloH = 38;
  const width = pw * 2;
  const height = (ph + rotuloH) * vistas.length;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = 7; data[i * 4 + 1] = 11; data[i * 4 + 2] = 20; data[i * 4 + 3] = 255;
  }
  const colar = (render, ox, oy) => {
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
      const de = (y * pw + x) * 4;
      const para = ((oy + y) * width + ox + x) * 4;
      data[para] = render.data[de]; data[para + 1] = render.data[de + 1];
      data[para + 2] = render.data[de + 2]; data[para + 3] = 255;
    }
  };
  vistas.forEach(({ rotulo, vista }, linha) => {
    const oy = linha * (ph + rotuloH);
    colar(M.renderModel({
      layer1: classica.layer1, layer2: classica.layer2, width: pw, height: ph,
      yaw: vista.yaw, pitch: vista.pitch, background: [10, 19, 34, 255]
    }), 0, oy);
    colar(A.renderAdvanced(design, {
      width: pw, height: ph, yaw: vista.yaw, pitch: vista.pitch,
      background: [10, 19, 34, 255]
    }), pw, oy);
    texto(data, width, 'CLASSICA 64X32 ' + rotulo, pw / 2, oy + ph + 9, 3, [125, 211, 252]);
    texto(data, width, 'VOLUMETRICA ' + rotulo, pw + pw / 2, oy + ph + 9, 3, [34, 211, 238]);
  });
  fs.writeFileSync(saida, pngEncode(width, height, data));
  console.log('Prova volumétrica escrita em ' + saida + ' (' + width + '×' + height + ')');
}
if (require.main === module) main();
