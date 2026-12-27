'use strict';
/*
 * Prova visual da biblioteca de dependências por classe (render
 * determinístico do mesmo código da interface, não screenshot):
 * antes/depois do vazamento (viseira/antena/núcleo no Samurai),
 * Samurai rolando só com peças dele e a biblioteca de cada classe.
 * Uso: node tools/render-dependencias-classe-proof.js [saida.png]
 */
const fs = require('node:fs');
const M = require('../src/model3d.js');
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
  '.':['000','000','000','000','010'],':':['000','010','000','010','000']
};
const semAcento = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

function estado(line, seed) {
  return CL.createDesignState(ST.LINES[line].classId, seed || 'dep-proof',
    null, ST.taxonomyForLine(line));
}
function renderVol(state, w, h, modules) {
  const design = CL.resolveDesign(state);
  const visual = { theme: design.theme, outline: 18, cleanliness: 85, intensity: 1, speed: 1 };
  const avancado = A.generateAdvancedArmor({
    preset: 'evangelineMeka', thickness: design.thickness,
    modules: modules || design.modules, style: design.style,
    seed: 'dep-proof', visual, effects: { theme: design.theme },
    classState: state, primary: design.colors.primary,
    secondary: design.colors.secondary, accent: design.colors.accent
  });
  return { design, avancado, render: A.renderAdvanced(avancado, {
    width: w, height: h, yaw: M.VIEWS.tresQuartos.yaw,
    pitch: M.VIEWS.tresQuartos.pitch, zoom: 1,
    background: [10, 19, 34, 255],
    atlas: FX.applyEffectToAtlas(avancado, 0.12, visual), capePhase: 0.18 }) };
}

function main() {
  const saida = process.argv[2] || 'preview-dependencias-classe.png';
  const width = 1800, height = 1560;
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
  const fundo = [7, 11, 20], painel = [14, 22, 38], bordaCor = [36, 64, 110];
  const ciano = [34, 211, 238], branco = [232, 241, 255], mutado = [157, 180, 212];
  const vermelho = [248, 113, 113], verde = [74, 222, 128];
  rect(0, 0, width, height, fundo);
  texto(30, 24, 'BIBLIOTECA DE DEPENDENCIAS POR CLASSE - NENHUM MODULO GLOBAL SEM DONO', ciano, 3);

  // Antes (simulação do vazamento) x depois (mesmo pedido, rejeitado).
  const samurai = estado('samurai');
  const cores = CL.resolveDesign(samurai).colors;
  const visual = { theme: 'nenhum', outline: 18, cleanliness: 85, intensity: 1, speed: 1 };
  const antes = A.generateAdvancedArmor({ line: 'ciborgue', preset: 'evangelineMeka',
    modules: ['visor', 'antennae', 'core', 'jetpack', 'pauldrons'],
    seed: 'dep-proof', visual, primary: cores.primary,
    secondary: cores.secondary, accent: cores.accent });
  const depois = renderVol(samurai, 330, 430,
    ['visor', 'antennae', 'core', 'jetpack', 'pauldrons']);
  const painelAntes = (x, titulo, cor, render, linhas) => {
    rect(x, 70, 560, 560, painel); borda(x, 70, 560, 560, cor);
    texto(x + 20, 88, titulo, cor, 3);
    blit(render, x + 115, 130);
    linhas.forEach((linha, i) => texto(x + 20, 568 + i * 20, linha.slice(0, 66), mutado, 2));
  };
  painelAntes(30, 'ANTES - VAZAMENTO', vermelho,
    A.renderAdvanced(antes, { width: 330, height: 430,
      yaw: M.VIEWS.tresQuartos.yaw, pitch: M.VIEWS.tresQuartos.pitch, zoom: 1,
      background: [10, 19, 34, 255],
      atlas: FX.applyEffectToAtlas(antes, 0.12, visual), capePhase: 0.18 }),
    ['MODULOS GLOBAIS DO PRESET ROBOTICO', 'SOBRE O SAMURAI: VISEIRA + ANTENAS', '+ NUCLEO + JETPACK.']);
  painelAntes(620, 'DEPOIS - BIBLIOTECA', verde, depois.render,
    ['MESMO PEDIDO, REJEITADO: ' + depois.avancado.rejectedModules.join(' '),
     'RELEVO SO DA BIBLIOTECA DO SAMURAI:', depois.design.librarySelected.join(' ')]);
  texto(1210, 88, 'REGRA', ciano, 3);
  ['CADA ICONE PERTENCE A UMA CLASSE.', '',
   'TROCAR DE CLASSE TROCA A', 'BIBLIOTECA INTEIRA, CAPA INCLUIDA.', '',
   'ROLAR SO SORTEIA DENTRO DA', 'BIBLIOTECA ATIVA.', '',
   'MODULO ESTRANGEIRO E REJEITADO', 'COM MOTIVO, NUNCA APLICADO.', '',
   'PRESET VOLUMETRICO TEM DONO E', 'NAO INJETA MODULO EM OUTRA CLASSE.']
    .forEach((linha, i) => texto(1210, 130 + i * 26, linha, branco, 2));

  // Samurai rolando várias vezes: só peças dele.
  texto(30, 655, 'SAMURAI ROLANDO 5X - SO PECAS DA BIBLIOTECA DELE', ciano, 3);
  let rolando = estado('samurai', 'dep-rolar');
  for (let i = 0; i < 5; i++) {
    rolando = CL.rollLibrary(CL.rollAll(rolando).state).state;
    const item = renderVol(rolando, 330, 400);
    const x = 30 + i * 352;
    rect(x, 695, 340, 520, painel); borda(x, 695, 340, 520, bordaCor);
    blit(item.render, x + 5, 705);
    texto(x + 14, 1115, 'ROLAGEM ' + (i + 1), branco, 2);
    item.design.library.filter(lib => lib.selected)
      .forEach((lib, j) => texto(x + 14, 1140 + j * 18,
        '+ ' + lib.label.slice(0, 38), verde, 2));
  }

  // Biblioteca de cada classe.
  texto(30, 1245, 'BIBLIOTECA DE CADA CLASSE (+ = PADRAO LIGADO)', ciano, 3);
  ST.CHARACTERS.forEach((line, i) => {
    const x = 30 + (i % 4) * 445, y = 1285 + Math.floor(i / 4) * 135;
    rect(x, y, 430, 125, painel); borda(x, y, 430, 125, bordaCor);
    texto(x + 14, y + 10, ST.LINES[line].label, branco, 2);
    CL.libraryForLine(line).slice(0, 5).forEach((lib, j) =>
      texto(x + 14, y + 36 + j * 18,
        (lib.padrao ? '+ ' : '- ') + lib.label.slice(0, 46),
        lib.padrao ? verde : mutado, 2));
  });

  fs.writeFileSync(saida, pngEncode(width, height, data));
  console.log('prova escrita em ' + saida + ' (' + width + 'x' + height + ')');
}
if (require.main === module) main();
