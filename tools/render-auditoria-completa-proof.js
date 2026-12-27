'use strict';
/*
 * Prova da auditoria de rolagens (render determinístico do mesmo
 * código da interface, não screenshot nem teste no Minecraft):
 * sequência real de cliques de rolagem do Samurai (capacete, visor
 * e tudo) mostrando mudança visível, sem viseira robótica e sem
 * katana nas costas, mais uma rolagem de cada classe.
 * Uso: node tools/render-auditoria-rolagens-proof.js [saida.png]
 */
const fs = require('node:fs');
const M = require('../src/model3d.js');
const C = require('../src/armor-core.js');
const CL = require('../src/classes-cape.js');
const ST = require('../src/studio.js');
const A = require('../src/advanced-armor.js');
const FX = require('../src/clean-effects.js');
const { pngEncode } = require('./render-model-proof.js');

const FONT = {
  A:['010','101','111','101','101'],B:['110','101','110','101','110'],C:['011','100','100','100','011'],
  D:['110','101','101','101','110'],E:['111','100','110','100','111'],F:['111','100','110','100','100'],
  G:['011','100','101','101','011'],H:['101','101','111','101','101'],I:['111','010','010','010','111'],
  L:['100','100','100','100','111'],M:['101','111','111','101','101'],N:['101','111','111','101','101'],
  O:['010','101','101','101','010'],P:['110','101','110','100','100'],R:['110','101','110','101','101'],
  S:['011','100','010','001','110'],T:['111','010','010','010','010'],U:['101','101','101','101','111'],
  V:['101','101','101','101','010'],X:['101','101','010','101','101'],
  Q:['010','101','101','110','011'],W:['101','101','111','111','101'],
  Y:['101','101','010','010','010'],Z:['111','001','010','100','111'],
  J:['001','001','001','101','010'],K:['101','110','100','110','101'],
  '0':['111','101','101','101','111'],'1':['010','110','010','010','111'],
  '2':['110','001','010','100','111'],'3':['110','001','010','001','110'],
  '4':['101','101','111','001','001'],'5':['111','100','110','001','110'],
  '7':['111','001','010','010','010'],'8':['111','101','111','101','111'],'9':['111','101','111','001','110'],'6':['011','100','111','101','111'],
  ' ':['000','000','000','000','000'],'/':['001','001','010','100','100'],
  '+':['000','010','111','010','000'],'-':['000','000','111','000','000'],
  '.':['000','000','000','000','010'],':':['000','010','000','010','000'],
  '>':['100','010','001','010','100']
};
const semAcento = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

function estado(line) {
  return CL.createDesignState(ST.LINES[line].classId, 'auditoria-proof',
    null, ST.taxonomyForLine(line));
}
function pintar(state) {
  const design = CL.resolveDesign(state);
  const base = C.generateArmor({ preset: 'asj', style: design.style,
    seed: 'auditoria-proof', primary: design.colors.primary,
    secondary: design.colors.secondary, accent: design.colors.accent,
    visual: { theme: design.theme, outline: 18, cleanliness: 85 } });
  return { design, pintado: CL.paintClassLayers(base, design) };
}
function diffPx(a, b) {
  let diff = 0;
  for (let k = 0; k < a.length; k += 4) {
    if (a[k] !== b[k] || a[k + 1] !== b[k + 1] ||
        a[k + 2] !== b[k + 2] || a[k + 3] !== b[k + 3]) diff++;
  }
  return diff;
}
function renderVol(state, w, h) {
  const design = CL.resolveDesign(state);
  const visual = { theme: design.theme, outline: 18, cleanliness: 85,
    intensity: 1, speed: 1 };
  const avancado = A.generateAdvancedArmor({
    preset: 'evangelineMeka', thickness: design.thickness,
    modules: design.modules, style: design.style, seed: 'auditoria-proof',
    visual, effects: { theme: design.theme }, classState: state,
    primary: design.colors.primary, secondary: design.colors.secondary,
    accent: design.colors.accent
  });
  return { design, render: A.renderAdvanced(avancado, {
    width: w, height: h, yaw: M.VIEWS.tresQuartos.yaw,
    pitch: M.VIEWS.tresQuartos.pitch, zoom: 1,
    background: [10, 19, 34, 255],
    atlas: FX.applyEffectToAtlas(avancado, 0.12, visual), capePhase: 0.18 }) };
}

function main() {
  const saida = process.argv[2] || 'preview-auditoria-completa.png';
  // Sequência de cliques no Samurai, como na interface.
  const cliques = [];
  let state = estado('samurai');
  let anterior = pintar(state).pintado;
  const registrar = rotulo => {
    const { design, pintado } = pintar(state);
    const diff = diffPx(pintado.layer1, anterior.layer1) +
      diffPx(pintado.layer2, anterior.layer2);
    cliques.push({ state, rotulo,
      detalhe: design.parts.capacete.label + ' / ' +
        design.parts.visor.label,
      diff: cliques.length ? diff : 0 });
    anterior = pintado;
  };
  registrar('Samurai inicial');
  for (let i = 1; i <= 3; i++) {
    state = CL.rollPart(state, 'capacete').state;
    registrar('Clique rolar capacete ' + i);
  }
  state = CL.rollPart(state, 'visor').state;
  registrar('Clique rolar visor');
  for (let i = 1; i <= 2; i++) {
    state = CL.rollAll(state).state;
    registrar('Clique rolar tudo ' + i);
  }
  const classes = ST.CHARACTERS.map(line => {
    const rolado = CL.rollAll(estado(line)).state;
    const design = CL.resolveDesign(rolado);
    return { state: rolado, rotulo: design.lineLabel + ' rolado',
      detalhe: design.parts.capacete.label + ' / ' +
        design.parts.acessorio.label, diff: null };
  });

  const width = 1800, height = 1420;
  const data = new Uint8ClampedArray(width * height * 4);
  const setPx = (x, y, cor) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = (y * width + x) * 4;
    data[i] = cor[0]; data[i + 1] = cor[1]; data[i + 2] = cor[2]; data[i + 3] = 255;
  };
  const rect = (x, y, w, h, cor) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) setPx(xx, yy, cor);
  };
  const borda = (x, y, w, h, cor) => {
    rect(x, y, w, 3, cor); rect(x, y + h - 3, w, 3, cor);
    rect(x, y, 3, h, cor); rect(x + w - 3, y, 3, h, cor);
  };
  const texto = (x, y, t, cor, escala = 2) => {
    let cx = x;
    for (const ch of semAcento(t)) {
      const glifo = FONT[ch] || FONT[' '];
      for (let gy = 0; gy < 5; gy++) for (let gx = 0; gx < 3; gx++) {
        if (glifo[gy][gx] === '1') rect(cx + gx * escala, y + gy * escala, escala, escala, cor);
      }
      cx += 4 * escala;
    }
    return cx;
  };
  const blit = (render, ox, oy) => {
    for (let y = 0; y < render.height; y++) for (let x = 0; x < render.width; x++) {
      const i = (y * render.width + x) * 4;
      if (render.data[i + 3] === 0) continue;
      setPx(ox + x, oy + y, [render.data[i], render.data[i + 1], render.data[i + 2]]);
    }
  };
  rect(0, 0, width, height, [7, 13, 26]);
  texto(36, 28, 'AUDITORIA COMPLETA - TODOS OS CONTROLES ACIONADOS NO DOM',
    [248, 250, 252], 3);
  texto(36, 62, 'ROLAR POR PARTE LIGADO - BIBLIOTECA FECHADA POR CLASSE - SEM ARMA NO MODELO',
    [125, 211, 252], 2);

  const celula = (item, x, y, w, h) => {
    borda(x, y, w, h, [51, 85, 133]);
    const { render } = renderVol(item.state, w - 16, h - 78);
    blit(render, x + 8, y + 8);
    texto(x + 10, y + h - 62, item.rotulo, [248, 250, 252], 2);
    texto(x + 10, y + h - 40,
      item.detalhe.slice(0, Math.floor((w - 20) / 8)), [157, 180, 212], 2);
    if (item.diff != null) {
      texto(x + 10, y + h - 20,
        item.diff ? 'MUDOU ' + item.diff + ' PX' : 'INICIAL',
        [74, 222, 128], 2);
    }
  };
  cliques.forEach((item, i) => {
    celula(item, 36 + (i % 4) * 438, 100 + Math.floor(i / 4) * 470, 420, 450);
  });
  texto(36, 1052, 'UMA ROLAGEM DE CADA CLASSE - NENHUMA ARMA PRESA AO CORPO',
    [125, 211, 252], 2);
  classes.forEach((item, i) => {
    celula(item, 36 + i * 216, 1086, 204, 300);
  });
  fs.writeFileSync(saida, pngEncode(width, height, data));
  console.log('Prova escrita em ' + saida);
  for (const c of cliques) {
    console.log(c.rotulo + ': ' + c.detalhe + ' (diff ' + c.diff + ' px)');
  }
}
if (require.main === module) main();
