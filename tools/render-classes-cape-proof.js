'use strict';
/*
 * Prova visual de classes/arquétipos, capa e rolagem por parte
 * (render determinístico do mesmo código da interface, não screenshot):
 * grade com 6 classes em frente/costas (capa visível), mesma câmera e
 * escala, + antes/depois rolando só capacete e capa.
 * Design original inspirado em arquétipos; nenhum asset de outro mod.
 * Uso: node tools/render-classes-cape-proof.js [saida.png]
 */
const fs = require('node:fs');
const A = require('../src/advanced-armor.js');
const FX = require('../src/clean-effects.js');
const CL = require('../src/classes-cape.js');
const { pngEncode } = require('./render-model-proof.js');

const FONT = {
  A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'], J: ['001', '001', '001', '101', '010'],
  K: ['101', '110', '100', '110', '101'], L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'], N: ['101', '111', '111', '101', '101'],
  O: ['010', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'],
  Q: ['010', '101', '101', '110', '011'], R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'],
  X: ['101', '101', '010', '101', '101'], Z: ['111', '001', '010', '100', '111'],
  '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'],
  '2': ['110', '001', '010', '100', '111'], '/': ['001', '001', '010', '100', '100'],
  '+': ['000', '010', '111', '010', '000'], '-': ['000', '000', '111', '000', '000'],
  ' ': ['000', '000', '000', '000', '000']
};
const semAcento = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function designClasse(classId, state) {
  const def = CL.CLASSES[classId];
  return A.generateAdvancedArmor({
    preset: 'evangelineMeka', classState: state, seed: state.baseSeed,
    modules: def.modules, thickness: def.thickness,
    primary: def.primary, secondary: def.secondary, accent: def.accent,
    style: def.style,
    visual: { theme: def.theme, outline: 18, cleanliness: 85, intensity: 1, speed: 1 },
    effects: { theme: def.theme, intensity: 1, speed: 1, auraIntensity: 0.3, soulIntensity: 0.7 }
  });
}

function main() {
  const saida = process.argv[2] || 'preview-classes-capa-reroll.png';
  const pw = 300, ph = 420, rotuloH = 64, tituloH = 56;
  const classes = ['magoArcano', 'chefeAbissal', 'ninja', 'morte', 'ciborgue', 'evangeline'];
  const width = pw * classes.length;
  const height = tituloH + (ph + rotuloH) * 2 + 44 + (ph + rotuloH);
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = 7; data[i * 4 + 1] = 11; data[i * 4 + 2] = 20; data[i * 4 + 3] = 255;
  }
  const setPx = (x, y, cor) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = (y * width + x) * 4;
    data[i] = cor[0]; data[i + 1] = cor[1]; data[i + 2] = cor[2]; data[i + 3] = 255;
  };
  const texto = (rotulo, cx, y, escala, cor) => {
    const limpo = semAcento(rotulo).toUpperCase();
    let x = Math.round(cx - (limpo.length * 4 * escala - escala) / 2);
    for (const ch of limpo) {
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
  const painel = (design, ox, oy, yaw, fase) => {
    const visual = design.visual;
    const render = A.renderAdvanced(design, {
      width: pw, height: ph, yaw, pitch: 0.12,
      background: [10, 19, 34, 255],
      atlas: FX.applyEffectToAtlas(design, fase, visual),
      capePhase: fase,
      effects: Object.assign({}, design.effects, { time: 1.4 + fase })
    });
    colar(render, ox, oy);
  };

  texto('CLASSES + CAPA - MESMA CAMERA E ESCALA', width / 2, 14, 3, [103, 232, 249]);
  texto('DESIGN ORIGINAL POR ARQUETIPOS - SEM COPIAR ASSETS DE MODS', width / 2, 36, 2, [157, 180, 212]);

  classes.forEach((classId, i) => {
    let state = CL.createDesignState(classId, 'classes-prova-1');
    // Ciborgue nasce sem capa; na prova ela é ligada para mostrar o recurso.
    if (classId === 'ciborgue') state = CL.setCape(state, { enabled: true });
    const design = designClasse(classId, state);
    const resolvido = CL.resolveDesign(state);
    painel(design, i * pw, tituloH, 0, 0.15);
    texto(resolvido.classLabel + ' FRENTE', i * pw + pw / 2, tituloH + ph + 10, 2, [232, 241, 255]);
    texto(resolvido.tags.slice(0, 2).join(' + '), i * pw + pw / 2, tituloH + ph + 32, 2, [157, 180, 212]);
    const oy2 = tituloH + ph + rotuloH;
    painel(design, i * pw, oy2, Math.PI, 0.4);
    texto(resolvido.classLabel + ' COSTAS', i * pw + pw / 2, oy2 + ph + 10, 2, [232, 241, 255]);
    texto('CAPA ' + resolvido.parts.capa.label, i * pw + pw / 2, oy2 + ph + 32, 2, [103, 232, 249]);
  });

  // Antes/depois: rolar só capacete e capa do Mago Arcano.
  const oy3 = tituloH + (ph + rotuloH) * 2 + 44;
  texto('ROLAR SO CAPACETE + CAPA (RESTO INTACTO)', width / 2, oy3 - 34, 3, [251, 191, 36]);
  const antesState = CL.createDesignState('magoArcano', 'classes-prova-1');
  let depoisState = CL.rollPart(antesState, 'capacete').state;
  depoisState = CL.rollPart(depoisState, 'capa').state;
  const antes = designClasse('magoArcano', antesState);
  const depois = designClasse('magoArcano', depoisState);
  const rAntes = CL.resolveDesign(antesState);
  const rDepois = CL.resolveDesign(depoisState);
  const colunas = [
    [antes, 0, 'ANTES FRENTE', rAntes.parts.capacete.label + ' + ' + rAntes.parts.capa.label],
    [antes, Math.PI, 'ANTES COSTAS', 'CAPA COM EMBLEMA ' + rAntes.cape.emblem],
    [depois, 0, 'DEPOIS FRENTE', rDepois.parts.capacete.label + ' + ' + rDepois.parts.capa.label],
    [depois, Math.PI, 'DEPOIS COSTAS', 'SO CAPACETE E CAPA MUDARAM']
  ];
  colunas.forEach(([design, yaw, titulo, linha], i) => {
    const ox = Math.floor((width - pw * 4) / 2) + i * pw;
    painel(design, ox, oy3, yaw, i < 2 ? 0.15 : 0.45);
    texto(titulo, ox + pw / 2, oy3 + ph + 10, 2, [251, 191, 36]);
    texto(linha, ox + pw / 2, oy3 + ph + 32, 2, [232, 241, 255]);
  });

  fs.writeFileSync(saida, pngEncode(width, height, data));
  console.log('Prova classes/capa/rolagem escrita em ' + saida +
    ' (' + width + '×' + height + '), 6 classes frente/costas + antes/depois');
}
if (require.main === module) main();
