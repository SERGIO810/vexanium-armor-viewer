'use strict';
/*
 * Prova visual do design limpo + efeito animado (render determinístico
 * do mesmo código da interface, não screenshot):
 * mesma armadura no estilo poluído anterior × limpo tecnológico,
 * frente e 3/4 na mesma câmera/escala; abaixo, espada flamejante e
 * cajado mágico em duas fases da animação.
 * Uso: node tools/render-clean-animated-proof.js [saida.png]
 */
const fs = require('node:fs');
const A = require('../src/advanced-armor.js');
const FX = require('../src/clean-effects.js');
const { pngEncode } = require('./render-model-proof.js');

const FONT = {
  A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'], I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'], L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'], N: ['101', '111', '111', '101', '101'],
  O: ['010', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'],
  R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'], U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'], X: ['101', '101', '010', '101', '101'],
  '1': ['010', '110', '010', '010', '111'], '2': ['110', '001', '010', '100', '111'],
  '3': ['110', '001', '010', '001', '110'], '4': ['101', '101', '111', '001', '001'],
  '0': ['111', '101', '101', '101', '111'], '5': ['111', '100', '110', '001', '110'],
  '6': ['011', '100', '110', '101', '010'], '7': ['111', '001', '010', '010', '010'],
  '8': ['010', '101', '010', '101', '010'], '9': ['010', '101', '011', '001', '110'],
  '/': ['001', '001', '010', '100', '100'], ' ': ['000', '000', '000', '000', '000']
};

function main() {
  const saida = process.argv[2] || 'preview-design-limpo-animado.png';
  const pw = 360, ph = 500, rotuloH = 58, itemH = 360;
  const width = pw * 4;
  const height = ph + rotuloH + itemH + rotuloH;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = 7; data[i * 4 + 1] = 11; data[i * 4 + 2] = 20; data[i * 4 + 3] = 255;
  }
  const setPx = (x, y, cor, alpha) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = (y * width + x) * 4;
    const a = alpha == null ? 1 : alpha;
    data[i] = data[i] * (1 - a) + cor[0] * a;
    data[i + 1] = data[i + 1] * (1 - a) + cor[1] * a;
    data[i + 2] = data[i + 2] * (1 - a) + cor[2] * a;
    data[i + 3] = 255;
  };
  const texto = (rotulo, cx, y, escala, cor) => {
    let x = Math.round(cx - (rotulo.length * 4 * escala - escala) / 2);
    for (const ch of rotulo.toUpperCase()) {
      (FONT[ch] || FONT[' ']).forEach((linha, gy) => {
        [...linha].forEach((bit, gx) => {
          if (bit !== '1') return;
          for (let dy = 0; dy < escala; dy++) for (let dx = 0; dx < escala; dx++) {
            setPx(x + gx * escala + dx, y + gy * escala + dy, cor);
          }
        });
      });
      x += 4 * escala;
    }
  };
  const colar = (render, ox, oy) => {
    for (let y = 0; y < render.height; y++) for (let x = 0; x < render.width; x++) {
      const de = (y * render.width + x) * 4;
      const para = ((oy + y) * width + ox + x) * 4;
      data[para] = render.data[de];
      data[para + 1] = render.data[de + 1];
      data[para + 2] = render.data[de + 2];
      data[para + 3] = 255;
    }
  };

  const base = { preset: 'evangelineMeka', seed: 'design-limpo-1' };
  const antes = A.generateAdvancedArmor(Object.assign({}, base, {
    visual: { theme: 'tecnologico', outline: 100, cleanliness: 0, legacy: true },
    effects: { theme: 'tecnologico', intensity: 1, speed: 1, auraIntensity: 0, soulIntensity: 0 }
  }));
  const depois = A.generateAdvancedArmor(Object.assign({}, base, {
    visual: { theme: 'tecnologico', outline: 18, cleanliness: 85, intensity: 1, speed: 1 },
    effects: { theme: 'tecnologico', intensity: 1, speed: 1, auraIntensity: 0.35, soulIntensity: 0.8 }
  }));
  const colunas = [
    ['ANTES POLUIDO FRENTE', antes, { yaw: 0, pitch: 0.12 }, 0.12, 1.1],
    ['LIMPO TECH FRENTE', depois, { yaw: 0, pitch: 0.12 }, 0.12, 1.1],
    ['ANTES POLUIDO 3/4', antes, { yaw: -0.65, pitch: 0.18 }, 0.12, 1.1],
    ['LIMPO TECH 3/4', depois, { yaw: -0.65, pitch: 0.18 }, 0.55, 2.2]
  ];
  colunas.forEach(([titulo, design, vista, fase, tempo], i) => {
    const render = A.renderAdvanced(design, Object.assign({}, vista, {
      width: pw, height: ph, background: [10, 19, 34, 255],
      atlas: FX.applyEffectToAtlas(design, fase, design.visual),
      effects: Object.assign({}, design.effects, { time: tempo })
    }));
    colar(render, i * pw, 0);
    texto(titulo, i * pw + pw / 2, ph + 12, 3, i % 2 ? [103, 232, 249] : [251, 191, 36]);
    const metricas = FX.visualTransitions(design.atlas.data, 256, 256);
    texto((i % 2 ? 'DEPOIS ' : 'ANTES ') + metricas.transitions, i * pw + pw / 2, ph + 36, 2, [157, 180, 212]);
  });

  const itemTop = ph + rotuloH;
  const itens = [
    ['ESPADA FASE 1', FX.generateItem('sword', { seed: 'design-limpo-1' }), 0.08, 0.8],
    ['ESPADA FASE 2', FX.generateItem('sword', { seed: 'design-limpo-1' }), 0.55, 2.1],
    ['CAJADO FASE 1', FX.generateItem('staff', { seed: 'design-limpo-1' }), 0.08, 0.8],
    ['CAJADO FASE 2', FX.generateItem('staff', { seed: 'design-limpo-1' }), 0.55, 2.1]
  ];
  itens.forEach(([titulo, item, fase, tempo], i) => {
    const ox = i * pw;
    for (let y = 0; y < itemH; y++) for (let x = 0; x < pw; x++) {
      const dist = Math.hypot(x - pw / 2, y - itemH / 2) / (pw / 2);
      const glow = Math.max(0, 1 - dist);
      setPx(ox + x, itemTop + y, [
        10 + glow * 18, 19 + glow * 34, 34 + glow * 55
      ]);
    }
    const animado = FX.applyEffectToItem(item, fase, { intensity: 1.15 });
    const escala = 9;
    const inicioX = ox + (pw - item.width * escala) / 2;
    const inicioY = itemTop + (itemH - item.height * escala) / 2;
    for (let y = 0; y < item.height; y++) for (let x = 0; x < item.width; x++) {
      const de = (y * item.width + x) * 4;
      if (animado.data[de + 3] < 24) continue;
      for (let dy = 0; dy < escala; dy++) for (let dx = 0; dx < escala; dx++) {
        setPx(inicioX + x * escala + dx, inicioY + y * escala + dy,
          [animado.data[de], animado.data[de + 1], animado.data[de + 2]]);
      }
    }
    const tema = FX.THEMES[item.theme];
    const cor = tema.particle === '#fb923c' ? [251, 146, 60] : [103, 232, 249];
    for (let n = 0; n < 22; n++) {
      const ciclo = (tempo * 0.22 + n * 0.173) % 1;
      const cx = ox + pw / 2 + Math.sin(tempo * 2 + n * 2.3) * (46 + ciclo * 42);
      const cy = itemTop + itemH - 34 - ciclo * (itemH - 70);
      const raio = 2 + ciclo * 4;
      for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
        if (Math.hypot(x, y) <= raio) {
          setPx(cx + x, cy + y, cor, 0.55 * Math.sin(Math.PI * ciclo));
        }
      }
    }
    texto(titulo, ox + pw / 2, itemTop + itemH + 12, 3, [232, 241, 255]);
    texto(item.theme === 'flamejante' ? 'BRASAS NA CANALETA E GEMA' : 'ORBE E RUNAS SIMPLES',
      ox + pw / 2, itemTop + itemH + 36, 2, [157, 180, 212]);
  });

  fs.writeFileSync(saida, pngEncode(width, height, data));
  console.log('Prova design limpo/animado escrita em ' + saida + ' (' + width + '×' + height + ')');
  console.log('Transições atlas antes/depois:',
    FX.visualTransitions(antes.atlas.data, 256, 256).transitions,
    FX.visualTransitions(depois.atlas.data, 256, 256).transitions);
}
if (require.main === module) main();
