'use strict';
/*
 * Prova visual do alternador Vanilla normal × GeckoLib animado
 * (render determinístico do mesmo código da interface, não screenshot):
 * o MESMO design (preset, cores, semente, contorno, limpeza e tema)
 * nos dois modos, frente e 3/4, na mesma câmera/escala.
 * Uso: node tools/render-vanilla-geckolib-proof.js [saida.png]
 */
const fs = require('node:fs');
const C = require('../src/armor-core.js');
const M = require('../src/model3d.js');
const A = require('../src/advanced-armor.js');
const FX = require('../src/clean-effects.js');
const RM = require('../src/render-modes.js');
const { pngEncode } = require('./render-model-proof.js');

const FONT = {
  A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'], I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'], K: ['101', '110', '100', '110', '101'],
  L: ['100', '100', '100', '100', '111'], M: ['101', '111', '111', '101', '101'],
  N: ['101', '111', '111', '101', '101'], O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'], R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'],
  X: ['101', '101', '010', '101', '101'],
  W: ['101', '101', '101', '111', '101'], Y: ['101', '101', '010', '010', '010'],
  Z: ['111', '001', '010', '100', '111'],
  '1': ['010', '110', '010', '010', '111'], '2': ['110', '001', '010', '100', '111'],
  '3': ['110', '001', '010', '001', '110'], '4': ['101', '101', '111', '001', '001'],
  '6': ['011', '100', '110', '101', '010'], '0': ['111', '101', '101', '101', '111'],
  '/': ['001', '001', '010', '100', '100'], '+': ['000', '010', '111', '010', '000'],
  ' ': ['000', '000', '000', '000', '000']
};

function main() {
  const saida = process.argv[2] || 'preview-vanilla-geckolib.png';
  const pw = 360, ph = 500, rotuloH = 92;
  const width = pw * 4;
  const height = ph + rotuloH;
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
  const particulas = (ox, tempo) => {
    for (let n = 0; n < 26; n++) {
      const ciclo = (tempo * 0.22 + n * 0.173) % 1;
      const cx = ox + pw / 2 + Math.sin(tempo * 2 + n * 2.3) * (52 + ciclo * 46);
      const cy = ph - 40 - ciclo * (ph - 110);
      const raio = 2 + ciclo * 4;
      for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) {
        if (Math.hypot(x, y) <= raio) {
          setPx(cx + x, cy + y, [103, 232, 249], 0.6 * Math.sin(Math.PI * ciclo));
        }
      }
    }
  };

  // Um único design; só o modo muda.
  const ajustes = {
    preset: 'asj', presetAvancado: 'evangelineMeka',
    primary: '#1e40af', secondary: '#0f172a', accent: '#22d3ee',
    style: 'runas', seed: 'vanilla-geckolib-1', thickness: 1.25,
    visual: { theme: 'tecnologico', outline: 18, cleanliness: 85, intensity: 1, speed: 1 },
    effects: { theme: 'tecnologico', intensity: 1, speed: 1, auraIntensity: 0.35, soulIntensity: 0.8 }
  };
  const classico = C.generateArmor({
    preset: ajustes.preset, primary: ajustes.primary,
    secondary: ajustes.secondary, accent: ajustes.accent,
    style: ajustes.style, seed: ajustes.seed, visual: ajustes.visual
  });
  const volumetrico = A.generateAdvancedArmor({
    preset: ajustes.presetAvancado, thickness: ajustes.thickness,
    primary: ajustes.primary, secondary: ajustes.secondary, accent: ajustes.accent,
    style: ajustes.style, seed: ajustes.seed,
    visual: ajustes.visual, effects: ajustes.effects
  });

  const colunas = [
    ['VANILLA FRENTE', 'vanilla', { yaw: 0, pitch: 0.12 }, 0.12, 1.1,
      '64X32 SEM MOD', 'LAYERS + ICONES + PACOTE JAVA'],
    ['GECKOLIB FRENTE', 'geckolib', { yaw: 0, pitch: 0.12 }, 0.12, 1.1,
      'VOLUMETRICO + EFEITO', 'GEO + ANIMACAO + GLOWMASK'],
    ['VANILLA 3/4', 'vanilla', { yaw: -0.65, pitch: 0.18 }, 0.12, 1.1,
      'SEM PARTICULAS NEM PULSO', 'ESPESSURA SO NA TEXTURA'],
    ['GECKOLIB 3/4', 'geckolib', { yaw: -0.65, pitch: 0.18 }, 0.55, 2.2,
      'PONTOS FOCAIS ANIMADOS', 'PARTICULAS + RECEITA + BBMODEL']
  ];
  colunas.forEach(([titulo, modo, vista, fase, tempo, linha1, linha2], i) => {
    const perfil = RM.modeProfile(modo);
    const render = perfil.volumetric
      ? A.renderAdvanced(volumetrico, Object.assign({}, vista, {
          width: pw, height: ph, background: [10, 19, 34, 255],
          atlas: FX.applyEffectToAtlas(volumetrico, fase, ajustes.visual),
          effects: Object.assign({}, ajustes.effects, { time: tempo })
        }))
      : M.renderModel({
          layer1: classico.layer1, layer2: classico.layer2,
          width: pw, height: ph, yaw: vista.yaw, pitch: vista.pitch,
          background: [10, 19, 34, 255]
        });
    colar(render, i * pw, 0);
    if (perfil.particles) particulas(i * pw, tempo);
    const cor = perfil.volumetric ? [103, 232, 249] : [251, 191, 36];
    texto(titulo, i * pw + pw / 2, ph + 12, 3, cor);
    texto(linha1, i * pw + pw / 2, ph + 40, 2, [232, 241, 255]);
    texto(linha2, i * pw + pw / 2, ph + 62, 2, [157, 180, 212]);
  });

  fs.writeFileSync(saida, pngEncode(width, height, data));
  console.log('Prova Vanilla × GeckoLib escrita em ' + saida +
    ' (' + width + '×' + height + '), mesmo design/semente ' + ajustes.seed);
}
if (require.main === module) main();
