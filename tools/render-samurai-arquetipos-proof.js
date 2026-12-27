'use strict';
/*
 * Prova visual dos arquétipos (render determinístico do mesmo código
 * da interface, não screenshot): 3 arquétipos Samurai clássico +
 * volumétrico, rolagem com anti-repetição mostrando variedade e
 * grade dos arquétipos das outras classes.
 * Uso: node tools/render-samurai-arquetipos-proof.js [saida.png]
 */
const fs = require('node:fs');
const C = require('../src/armor-core.js');
const M = require('../src/model3d.js');
const CL = require('../src/classes-cape.js');
const ST = require('../src/studio.js');
const A = require('../src/advanced-armor.js');
const FX = require('../src/clean-effects.js');
const S = require('../src/symbiont-armor.js');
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
  '.':['000','000','000','000','010']
};
const semAcento = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();



function estadoArquetipo(line, archetypeId) {
  return CL.setArchetype(CL.createDesignState(ST.LINES[line].classId,
    'arquetipo-' + line, null, ST.taxonomyForLine(line), archetypeId), archetypeId);
}
function renderArquetipo(line, archetypeId, w, h, volumetrico) {
  const state = estadoArquetipo(line, archetypeId);
  const design = CL.resolveDesign(state);
  const cores = design.colors;
  const visual = { theme: design.theme, outline: 18, cleanliness: 85,
    intensity: 1, speed: 1 };
  if (volumetrico) {
    const avancado = A.generateAdvancedArmor({
      preset: line === 'simbionte' ? 'simbionteParasita' : 'evangelineMeka',
      thickness: design.thickness, modules: design.modules,
      style: design.style, seed: 'arquetipo-' + line, visual,
      effects: { theme: design.theme }, classState: state,
      primary: cores.primary, secondary: cores.secondary, accent: cores.accent
    });
    return { design, render: A.renderAdvanced(avancado, {
      width: w, height: h, yaw: M.VIEWS.tresQuartos.yaw,
      pitch: M.VIEWS.tresQuartos.pitch, zoom: 1,
      background: [10, 19, 34, 255],
      atlas: FX.applyEffectToAtlas(avancado, 0.12, visual), capePhase: 0.18 }) };
  }
  const base = line === 'simbionte'
    ? S.generateSymbiontLayers({ seed: 'arquetipo-simbionte', phase: 0.12,
        pulseIntensity: 1, visual })
    : C.generateArmor(Object.assign({ preset: 'asj', style: design.style,
        seed: 'arquetipo-' + line, visual }, cores));
  const pintado = line === 'simbionte' ? base : CL.paintClassLayers(base, design);
  return { design, render: M.renderModel({ layer1: pintado.layer1,
    layer2: pintado.layer2, width: w, height: h,
    yaw: M.VIEWS.tresQuartos.yaw, pitch: M.VIEWS.tresQuartos.pitch,
    zoom: 1, background: [10, 19, 34, 255] }) };
}

function main() {
  const saida = process.argv[2] || 'preview-samurai-arquetipos.png';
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
    for (let y = 0; y < render.height; y++) {
      for (let x = 0; x < render.width; x++) {
        const i = (y * render.width + x) * 4;
        if (render.data[i + 3] === 0) continue;
        setPx(ox + x, oy + y, [render.data[i], render.data[i + 1], render.data[i + 2]]);
      }
    }
  };
  const fundo = [7, 11, 20], painel = [14, 22, 38], bordaCor = [36, 64, 110];
  const ciano = [34, 211, 238], branco = [232, 241, 255], mutado = [157, 180, 212];
  const vermelho = [248, 113, 113];
  rect(0, 0, width, height, fundo);
  texto(30, 24, 'SAMURAI - 3 ARQUETIPOS DAS REFERENCIAS - CLASSICO X VOLUMETRICO', ciano, 3);

  // Samurai: 3 arquétipos, clássico + volumétrico lado a lado.
  CL.archetypesForLine('samurai').forEach((a, i) => {
    const x = 30 + i * 590, y = 80;
    rect(x, y, 560, 470, painel); borda(x, y, 560, 470, vermelho);
    texto(x + 18, y + 16, a.label, branco, 3);
    const classico = renderArquetipo('samurai', a.id, 250, 350, false);
    const volumetrico = renderArquetipo('samurai', a.id, 250, 350, true);
    blit(classico.render, x + 20, y + 60);
    blit(volumetrico.render, x + 290, y + 60);
    texto(x + 20, y + 420, 'CLASSICO 64X32', mutado, 2);
    texto(x + 290, y + 420, 'VOLUMETRICO', mutado, 2);
  });

  // Rolagem com anti-repetição: sequência de variantes do capacete.
  const ry = 580;
  rect(30, ry, 1740, 210, painel); borda(30, ry, 1740, 210, ciano);
  texto(48, ry + 16, 'ROLAGEM COM ANTI-REPETICAO - CAPACETE DO SAMURAI', ciano, 2);
  let state = estadoArquetipo('samurai', 'roninCarmesim');
  const sequencia = [CL.resolveDesign(state).parts.capacete.label];
  for (let i = 0; i < 7; i++) {
    const r = CL.rollPart(state, 'capacete');
    state = r.state;
    sequencia.push(r.toLabel);
  }
  sequencia.forEach((rotulo, i) => {
    const x = 48 + i * 214;
    rect(x, ry + 56, 200, 74, [8, 15, 30]); borda(x, ry + 56, 200, 74, bordaCor);
    texto(x + 10, ry + 66, String(i + 1), ciano, 2);
    // Quebra o rótulo em duas linhas curtas.
    const palavras = rotulo.split(' ');
    texto(x + 10, ry + 92, palavras.slice(0, 2).join(' '), branco, 1);
    texto(x + 10, ry + 106, palavras.slice(2).join(' '), mutado, 1);
    if (i < sequencia.length - 1) texto(x + 200, ry + 84, '>', ciano, 2);
  });
  const relatorio = CL.varietyReport(state);
  texto(48, ry + 152, relatorio.rotulo, branco, 2);
  const matriz = CL.coverageMatrix({});
  const celulas = Object.values(matriz).flatMap(archs =>
    Object.values(archs).flatMap(a => Object.values(a.partes)));
  texto(48, ry + 180, 'VERIFICACAO PROFUNDA - ' + celulas.length +
    ' CELULAS CLASSE X ARQUETIPO X PARTE - MINIMO ' +
    Math.min(...celulas.map(c => c.total)) + ' VARIANTES POR PARTE', ciano, 2);

  // Grade dos arquétipos das outras classes.
  const gy = 830;
  texto(30, gy, '18 ARQUETIPOS - 6 CLASSES X 3 (+ EVANGELINE/SIMBIONTE)', ciano, 3);
  const outras = ST.CHARACTERS.filter(l => l !== 'samurai');
  outras.forEach((line, li) => {
    const x = 30 + li * 248, y = gy + 44;
    texto(x, y, ST.LINES[line].label, branco, 2);
    CL.archetypesForLine(line).forEach((a, ai) => {
      const yy = y + 30 + ai * 172;
      rect(x, yy, 232, 162, painel); borda(x, yy, 232, 162, bordaCor);
      const { render } = renderArquetipo(line, a.id, 104, 142, false);
      blit(render, x + 6, yy + 10);
      const palavras = a.label.split(' ');
      texto(x + 118, yy + 18, palavras[0], branco, 1);
      texto(x + 118, yy + 34, palavras.slice(1).join(' '), mutado, 1);
    });
  });

  fs.writeFileSync(saida, pngEncode(width, height, data));
  console.log('Prova escrita em ' + saida);
}

if (require.main === module) main();
