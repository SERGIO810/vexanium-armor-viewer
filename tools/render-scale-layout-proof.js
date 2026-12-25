'use strict';
/*
 * Prova visual de escala e layout, sem navegador (render determinístico
 * do mesmo código da interface, não screenshot):
 * clássica (gabarito intocável) × volumétrica Meka × Simbionte, os três
 * na mesma câmera/escala, com grade de 1 bloco, contorno da silhueta
 * clássica e régua; abaixo, o esquema da nova ordem das seções 1–5.
 * Uso: node tools/render-scale-layout-proof.js [saida.png]
 */
const fs = require('node:fs');
const C = require('../src/armor-core.js');
const SC = require('../src/minecraft-scale.js');
const M = require('../src/model3d.js');
const A = require('../src/advanced-armor.js');
const { pngEncode } = require('./render-model-proof.js');

const FONT = {
  A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'], I: ['111', '010', '010', '010', '111'],
  K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'], M: ['101', '111', '111', '101', '101'],
  N: ['101', '111', '111', '101', '101'], O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'], R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'],
  X: ['101', '101', '010', '101', '101'],
  '1': ['010', '110', '010', '010', '111'], '2': ['110', '001', '010', '100', '111'],
  '3': ['110', '001', '010', '001', '110'], '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '110', '001', '110'], '6': ['011', '100', '110', '101', '010'],
  '7': ['111', '001', '010', '010', '010'], '8': ['010', '101', '010', '101', '010'],
  '9': ['010', '101', '011', '001', '110'], '0': ['010', '101', '101', '101', '010'],
  '.': ['000', '000', '000', '000', '010'], ',': ['000', '000', '000', '010', '100'],
  '>': ['100', '010', '001', '010', '100'],
  ' ': ['000', '000', '000', '000', '000']
};

function main() {
  const saida = process.argv[2] || 'preview-escala-layout.png';
  const pw = 360, ph = 500, rotuloH = 64, esquemaH = 300;
  const width = pw * 3;
  const height = ph + rotuloH + esquemaH;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = 7; data[i * 4 + 1] = 11; data[i * 4 + 2] = 20; data[i * 4 + 3] = 255;
  }
  const setPx = (x, y, cor) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = (y * width + x) * 4;
    data[i] = cor[0]; data[i + 1] = cor[1]; data[i + 2] = cor[2]; data[i + 3] = 255;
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
  const retangulo = (x0, y0, x1, y1, cor, tracejado) => {
    for (let x = Math.round(x0); x <= Math.round(x1); x++) {
      if (!tracejado || Math.floor(x / 6) % 2 === 0) { setPx(x, Math.round(y0), cor); setPx(x, Math.round(y1), cor); }
    }
    for (let y = Math.round(y0); y <= Math.round(y1); y++) {
      if (!tracejado || Math.floor(y / 6) % 2 === 0) { setPx(Math.round(x0), y, cor); setPx(Math.round(x1), y, cor); }
    }
  };
  const colar = (render, ox) => {
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
      const de = (y * pw + x) * 4;
      const para = (y * width + ox + x) * 4;
      data[para] = render.data[de]; data[para + 1] = render.data[de + 1];
      data[para + 2] = render.data[de + 2]; data[para + 3] = 255;
    }
  };
  // Grade de 1 bloco + contorno da silhueta clássica, na mesma câmera.
  const escala = SC.frameScale(pw, ph, 1);
  const sobreporGabarito = ox => {
    const px = x => ox + pw / 2 + x * escala;
    const py = y => ph / 2 + (SC.FRAME.centerY - y) * escala;
    for (let gx = -16; gx <= 16; gx += 16) {
      for (let y = Math.round(py(40)); y <= Math.round(py(-4)); y += 3) setPx(Math.round(px(gx)), y, [45, 80, 115]);
    }
    for (let gy = 0; gy <= 32; gy += 16) {
      for (let x = Math.round(px(-15)); x <= Math.round(px(15)); x += 3) setPx(x, Math.round(py(gy)), [45, 80, 115]);
    }
    retangulo(px(SC.VANILLA_ARMOR.min[0]), py(SC.VANILLA_ARMOR.max[1]),
      px(SC.VANILLA_ARMOR.max[0]), py(0), [250, 204, 21], true);
    return { px, py };
  };

  const classica = C.generateArmor({ preset: 'asj', seed: 'escala-1' });
  const meka = A.generateAdvancedArmor({ preset: 'evangelineMeka', seed: 'escala-1' });
  const simbionte = A.generateAdvancedArmor({
    preset: 'simbionteParasita', seed: 'escala-1',
    effects: { pulseSpeed: 1, pulseIntensity: 1.1, auraIntensity: 0.8, soulIntensity: 0.9 }
  });
  const vista = { width: pw, height: ph, yaw: 0, pitch: 0.12, background: [10, 19, 34, 255] };
  const colunas = [
    {
      titulo: 'CLASSICA GABARITO',
      medida: '18X33,5 PX',
      render: M.renderModel(Object.assign({}, vista, { layer1: classica.layer1, layer2: classica.layer2 })),
      bounds: null
    },
    {
      titulo: 'MEKA RECALIBRADO',
      medida: meka.bounds.size.map(v => v.toFixed(1).replace('.', ',')).join('X') + ' PX',
      render: A.renderAdvanced(meka, vista),
      bounds: meka.bounds
    },
    {
      titulo: 'SIMBIONTE',
      medida: simbionte.bounds.size.map(v => v.toFixed(1).replace('.', ',')).join('X') + ' PX',
      render: A.renderAdvanced(simbionte, Object.assign({}, vista, {
        effects: Object.assign({}, simbionte.effects, { time: 1.35 })
      })),
      bounds: simbionte.bounds
    }
  ];
  colunas.forEach((coluna, i) => {
    const ox = i * pw;
    colar(coluna.render, ox);
    const { px, py } = sobreporGabarito(ox);
    if (coluna.bounds) {
      retangulo(px(coluna.bounds.min[0]), py(coluna.bounds.max[1]),
        px(coluna.bounds.max[0]), py(coluna.bounds.min[1]), [244, 114, 182], false);
    }
    texto('0 PX', ox + 34, Math.round(py(0)) - 16, 2, [157, 180, 212]);
    texto('32 PX', ox + 40, Math.round(py(32)) - 16, 2, [157, 180, 212]);
    texto(coluna.titulo, ox + pw / 2, ph + 10, 3, [125, 211, 252]);
    texto(coluna.medida, ox + pw / 2, ph + 34, 2, [249, 168, 212]);
  });

  // Esquema da nova ordem das seções (miniatura, não screenshot).
  const topo = ph + rotuloH;
  texto('NOVA ORDEM DA PAGINA', width / 2, topo + 14, 3, [232, 241, 255]);
  const secoes = ['1 GERAR', '2 MODELO', '3 AVANCADO', '4 EDITOR', '5 EXPORTAR'];
  const caixaW = 184, caixaH = 150, gap = 18;
  const inicioX = (width - (caixaW * secoes.length + gap * (secoes.length - 1))) / 2;
  secoes.forEach((rotulo, i) => {
    const x0 = inicioX + i * (caixaW + gap);
    const y0 = topo + 64;
    for (let y = y0; y < y0 + caixaH; y++) for (let x = x0; x < x0 + caixaW; x++) {
      setPx(x, y, i === 2 ? [18, 48, 66] : [14, 28, 48]);
    }
    retangulo(x0, y0, x0 + caixaW, y0 + caixaH, [36, 64, 110], false);
    texto(rotulo, x0 + caixaW / 2, y0 + 18, 3, [34, 211, 238]);
    for (let linha = 0; linha < 4; linha++) {
      retangulo(x0 + 18, y0 + 58 + linha * 22, x0 + caixaW - 18, y0 + 70 + linha * 22,
        [70, 105, 150], false);
    }
    if (i < secoes.length - 1) texto('>', x0 + caixaW + gap / 2, y0 + caixaH / 2 - 8, 3, [125, 211, 252]);
  });
  texto('MESMA CAMERA NOS TRES MODELOS', width / 2, topo + 64 + caixaH + 22, 2, [157, 180, 212]);

  fs.writeFileSync(saida, pngEncode(width, height, data));
  console.log('Prova escala/layout escrita em ' + saida + ' (' + width + '×' + height + ')');
  console.log('Meka', meka.bounds.size, 'Simbionte', simbionte.bounds.size);
}
if (require.main === module) main();
