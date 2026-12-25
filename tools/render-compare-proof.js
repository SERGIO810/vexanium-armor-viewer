'use strict';
/*
 * Gera a imagem de prova da comparação de modelos sem navegador:
 * atual (gerado) vs referência Evangeline ASJ NET embutida vs novo
 * derivado da base, todos no mesmo ângulo, usando o rasterizador
 * determinístico da interface (src/model3d.js).
 * Uso: node tools/render-compare-proof.js [saida.png]
 */
const fs = require('node:fs');
const C = require('../src/armor-core.js');
const R = require('../src/reference-models.js');
const M = require('../src/model3d.js');
const { pngEncode } = require('./render-model-proof.js');

const FONT = {
  A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'], G: ['011', '100', '101', '101', '011'],
  I: ['111', '010', '010', '010', '111'], J: ['001', '001', '001', '101', '010'],
  L: ['100', '100', '100', '100', '111'], N: ['101', '111', '111', '101', '101'],
  O: ['010', '101', '101', '101', '010'], R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'],
  '3': ['110', '001', '010', '001', '110'], '4': ['101', '101', '111', '001', '001'],
  '/': ['001', '001', '010', '100', '100'], ' ': ['000', '000', '000', '000', '000']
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
  const saida = process.argv[2] || 'preview-comparacao-modelos.png';
  const atual = C.generateArmor({ preset: 'diamante', seed: 'comparar' });
  const referencia = R.decodeReferenceModel('evangeline');
  const derivado = C.deriveFromBase(referencia, {
    preset: 'ametista', primary: '#8b5cf6', secondary: '#4c1d95',
    accent: '#e9d5ff', style: 'runas', seed: 'filha-1', fidelity: 0.72
  });
  const vistas = [M.VIEWS.frente, M.VIEWS.tresQuartos];
  const modelos = [
    { rotulo: 'ATUAL', tex: atual },
    { rotulo: 'EVANGELINE REF', tex: referencia },
    { rotulo: 'NOVO DA BASE', tex: derivado }
  ];
  const pw = 300, ph = 350, rotuloH = 34, cols = modelos.length;
  const width = pw * cols;
  const height = (ph + rotuloH) * vistas.length;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = 7; data[i * 4 + 1] = 11; data[i * 4 + 2] = 20; data[i * 4 + 3] = 255;
  }
  vistas.forEach((vista, linha) => {
    modelos.forEach((modelo, coluna) => {
      const render = M.renderModel({
        layer1: modelo.tex.layer1, layer2: modelo.tex.layer2,
        width: pw, height: ph, yaw: vista.yaw, pitch: vista.pitch,
        background: [10, 19, 34, 255]
      });
      const ox = coluna * pw, oy = linha * (ph + rotuloH);
      for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
        const de = (y * pw + x) * 4;
        const para = ((oy + y) * width + ox + x) * 4;
        data[para] = render.data[de]; data[para + 1] = render.data[de + 1];
        data[para + 2] = render.data[de + 2]; data[para + 3] = 255;
      }
      texto(data, width, modelo.rotulo + ' ' + vista.label.replace(' do personagem', ''),
        ox + pw / 2, oy + ph + 8, 3, [125, 211, 252]);
    });
  });
  fs.writeFileSync(saida, pngEncode(width, height, data));
  console.log('Prova de comparação escrita em ' + saida + ' (' + width + '×' + height + ')');
}
if (require.main === module) main();
