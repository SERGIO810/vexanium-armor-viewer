'use strict';
/*
 * Prova visual do Simbionte Parasita sem navegador:
 * clássica 64×32 × volumétrica (frente/costas/3/4) e duas fases do
 * pulso do núcleo, com aura negra e almas no render volumétrico.
 * Uso: node tools/render-symbiont-proof.js [saida.png]
 */
const fs = require('node:fs');
const M = require('../src/model3d.js');
const A = require('../src/advanced-armor.js');
const S = require('../src/symbiont-armor.js');
const { pngEncode } = require('./render-model-proof.js');

const FONT = {
  A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'], E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'], I: ['111', '010', '010', '010', '111'],
  L: ['100', '100', '100', '100', '111'], M: ['101', '111', '111', '101', '101'],
  N: ['101', '111', '111', '101', '101'], O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'], R: ['110', '101', '110', '101', '101'],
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
  const saida = process.argv[2] || 'preview-simbionte-parasita.png';
  const seed = 'simbionte-1';
  const efeitos = { pulseSpeed: 1, pulseIntensity: 1.15, auraIntensity: 0.95, soulIntensity: 1 };
  const designBase = A.generateAdvancedArmor({ preset: 'simbionteParasita', seed, effects: efeitos });
  const designFase = fase => Object.assign({}, designBase, {
    atlas: S.applyPulseToAtlas(designBase, fase, efeitos.pulseIntensity)
  });
  const classicaFase = fase => S.generateSymbiontLayers({
    seed, phase: fase, pulseIntensity: efeitos.pulseIntensity
  });

  const pw = 360, ph = 430, rotuloH = 38;
  const linhas = [
    { rotulo: 'FRENTE', vista: M.VIEWS.frente, fase: 0.05 },
    { rotulo: 'COSTAS', vista: M.VIEWS.costas, fase: 0.05 },
    { rotulo: '3/4', vista: M.VIEWS.tresQuartos, fase: 0.05 },
    { rotulo: 'PULSO', vista: M.VIEWS.frente, fase: null }
  ];
  const width = pw * 2;
  const height = (ph + rotuloH) * linhas.length;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = 4; data[i * 4 + 1] = 10; data[i * 4 + 2] = 14; data[i * 4 + 3] = 255;
  }
  const colar = (render, ox, oy) => {
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
      const de = (y * pw + x) * 4;
      const para = ((oy + y) * width + ox + x) * 4;
      data[para] = render.data[de]; data[para + 1] = render.data[de + 1];
      data[para + 2] = render.data[de + 2]; data[para + 3] = 255;
    }
  };

  linhas.forEach(({ rotulo, vista, fase }, linha) => {
    const oy = linha * (ph + rotuloH);
    if (fase !== null) {
      const classica = classicaFase(fase);
      colar(M.renderModel({
        layer1: classica.layer1, layer2: classica.layer2, width: pw, height: ph,
        yaw: vista.yaw, pitch: vista.pitch, background: [10, 26, 38, 255]
      }), 0, oy);
      colar(A.renderAdvanced(designFase(fase), {
        width: pw, height: ph, yaw: vista.yaw, pitch: vista.pitch,
        background: [10, 26, 38, 255],
        effects: Object.assign({}, efeitos, { time: 1.35 })
      }), pw, oy);
      texto(data, width, 'SIMBIONTE CLASSICA ' + rotulo, pw / 2, oy + ph + 9, 3, [125, 245, 228]);
      texto(data, width, 'SIMBIONTE VOLUMETRICA ' + rotulo, pw + pw / 2, oy + ph + 9, 2, [37, 230, 207]);
    } else {
      // Duas fases do pulso lado a lado: ciano forte × azul profundo.
      for (const [coluna, f] of [[0, 0.02], [1, 0.40]]) {
        colar(A.renderAdvanced(designFase(f), {
          width: pw, height: ph, yaw: vista.yaw, pitch: vista.pitch,
          background: [10, 26, 38, 255],
          effects: Object.assign({}, efeitos, { time: 2.1 + coluna })
        }), coluna * pw, oy);
      }
      texto(data, width, 'PULSO CIANO', pw / 2, oy + ph + 9, 3, [37, 230, 207]);
      texto(data, width, 'PULSO AZUL PROFUNDO', pw + pw / 2, oy + ph + 9, 3, [96, 165, 250]);
    }
  });

  fs.writeFileSync(saida, pngEncode(width, height, data));
  console.log('Prova simbionte escrita em ' + saida + ' (' + width + '×' + height + ')');
}
if (require.main === module) main();
