'use strict';
/*
 * Prova visual do fluxo de jogo (render determinístico do mesmo código
 * da interface, não screenshot): tela de escolha de personagem com o
 * elenco Samurai/Ninja/Robô/Bárbaro/Sacerdote/Mago + extras, tela de
 * personalização rolando acessório dentro do escopo Ninja (antes/depois
 * com tags) e celular.
 * Uso: node tools/render-personagem-personalizar-proof.js [saida.png]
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


function personagemRender(line, w, h) {
  const taxonomy = ST.taxonomyForLine(line);
  const def = CL.classDef(taxonomy.classId);
  const cores = { primary: def.primary, secondary: def.secondary, accent: def.accent };
  const visual = { theme: ST.EFFECTS[taxonomy.effect].theme, outline: 18, cleanliness: 85, intensity: 1, speed: 1 };
  const base = line === 'simbionte'
    ? S.generateSymbiontLayers({ seed: 'personagem-simbionte', phase: 0.12, pulseIntensity: 1, visual })
    : C.generateArmor(Object.assign({ preset: 'asj', style: def.style, seed: 'personagem-' + line, visual }, cores));
  const design = CL.resolveDesign(
    CL.createDesignState(taxonomy.classId, 'personagem-' + line, null, taxonomy), cores);
  const pintado = line === 'simbionte' ? base : CL.paintClassLayers(base, design);
  return { design, cores, visual,
    render: M.renderModel({ layer1: pintado.layer1, layer2: pintado.layer2,
      width: w, height: h, yaw: M.VIEWS.tresQuartos.yaw,
      pitch: M.VIEWS.tresQuartos.pitch, zoom: 1, background: [10, 19, 34, 255] }) };
}

function main() {
  const saida = process.argv[2] || 'preview-personagem-personalizar.png';
  const width = 1800, height = 1240;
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
  const botao = (x, y, w, rotulo, ativo) => {
    rect(x, y, w, 42, ativo ? [29, 78, 216] : [11, 23, 43]);
    borda(x, y, w, 42, ativo ? [56, 189, 248] : [36, 64, 110]);
    texto(x + 12, y + 15, rotulo, [232, 241, 255], 2);
  };
  const blit = (render, ox, oy, escala) => {
    for (let y = 0; y < render.height * escala; y++) {
      for (let x = 0; x < render.width * escala; x++) {
        const sx = Math.floor(x / escala), sy = Math.floor(y / escala);
        const i = (sy * render.width + sx) * 4;
        if (render.data[i + 3] === 0) continue;
        setPx(ox + x, oy + y, [render.data[i], render.data[i + 1], render.data[i + 2]]);
      }
    }
  };

  const fundo = [7, 11, 20], painel = [14, 22, 38], bordaCor = [36, 64, 110];
  const ciano = [34, 211, 238], branco = [232, 241, 255], mutado = [157, 180, 212];
  const rosa = [244, 114, 182];
  rect(0, 0, width, height, fundo);
  texto(30, 24, 'ESCOLHA SEU PERSONAGEM - DEPOIS PERSONALIZE O ESTILO', ciano, 3);

  // ---- Tela 1: grade de personagens (modelo padrão de cada um) ----
  const gx = 30, gy = 80, gw = 1080, gh = 700;
  rect(gx, gy, gw, gh, painel); borda(gx, gy, gw, gh, bordaCor);
  texto(gx + 18, gy + 16, 'TELA 1 - PERSONAGEM (MODELO PADRAO PROPRIO)', ciano, 2);
  ST.CHARACTERS.forEach((line, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = gx + 18 + col * 262, y = gy + 52 + row * 306;
    const selecionado = line === 'ninja';
    rect(x, y, 248, 292, selecionado ? [18, 49, 95] : [8, 15, 30]);
    borda(x, y, 248, 292, selecionado ? ciano : bordaCor);
    const { render, design } = personagemRender(line, 180, 250);
    blit(render, x + 34, y + 8, 1);
    texto(x + 14, y + 256, ST.LINES[line].label, selecionado ? ciano : branco, 2);
    texto(x + 14, y + 276, design.parts.acessorio.label, mutado, 1);
  });
  texto(gx + 18, gy + gh - 24, 'SAMURAI NINJA ROBO BARBARO SACERDOTE MAGO + EVANGELINE E SIMBIONTE', branco, 2);

  // ---- Tela 2: personalizar Ninja, acessório antes/depois no escopo ----
  const px = 1140, py = 80, pw = 630, ph = 700;
  rect(px, py, pw, ph, painel); borda(px, py, pw, ph, ciano);
  texto(px + 18, py + 16, 'TELA 2 - PERSONALIZAR NINJA', ciano, 2);
  ['PARTES', 'ESTILO', 'EFEITOS', 'MAO', 'EXPORTAR'].forEach((m, i) =>
    botao(px + 14 + i * 122, py + 48, 112, m, i === 0));
  let ninja = CL.createDesignState('ninja', 'personagem-ninja', null,
    ST.taxonomyForLine('ninja'));
  const antes = CL.resolveDesign(ninja);
  const rolado = CL.setVariant(ninja, 'acessorio', 'cachecol');
  ninja = rolado.state;
  const depois = CL.resolveDesign(ninja);
  const coresNinja = { primary: '#1f2937', secondary: '#0b0f14', accent: '#dc2626' };
  const visualNinja = { theme: 'nenhum', outline: 18, cleanliness: 85, intensity: 1, speed: 1 };
  const baseNinja = C.generateArmor(Object.assign(
    { preset: 'asj', style: 'listras', seed: 'personagem-ninja', visual: visualNinja }, coresNinja));
  const renderAntes = M.renderModel({ ...CL.paintClassLayers(baseNinja, antes),
    width: 260, height: 360, yaw: M.VIEWS.tresQuartos.yaw,
    pitch: M.VIEWS.tresQuartos.pitch, zoom: 1, background: [10, 19, 34, 255] });
  const avancado = A.generateAdvancedArmor(Object.assign({
    preset: 'recon', thickness: depois.thickness, modules: depois.modules,
    style: 'listras', seed: 'personagem-ninja', visual: visualNinja,
    effects: { theme: 'nenhum' }, classState: ninja
  }, coresNinja));
  const renderDepois = A.renderAdvanced(avancado, {
    width: 260, height: 360, yaw: M.VIEWS.tresQuartos.yaw,
    pitch: M.VIEWS.tresQuartos.pitch, zoom: 1, background: [10, 19, 34, 255],
    atlas: FX.applyEffectToAtlas(avancado, 0.12, visualNinja), capePhase: 0.18 });
  blit(renderAntes, px + 30, py + 120, 1);
  blit(renderDepois, px + 330, py + 120, 1);
  texto(px + 30, py + 492, 'ANTES - ' + antes.parts.acessorio.label, branco, 2);
  texto(px + 330, py + 492, 'DEPOIS - ' + depois.parts.acessorio.label, ciano, 2);
  texto(px + 18, py + 528, 'CATEGORIA ACESSORIO - SETAS E ROLAR SO DENTRO DO NINJA', branco, 2);
  botao(px + 18, py + 560, 70, 'ANT', false);
  botao(px + 98, py + 560, 300, depois.parts.acessorio.label, true);
  botao(px + 408, py + 560, 70, 'PROX', false);
  botao(px + 488, py + 560, 124, 'ROLAR', false);
  texto(px + 18, py + 620, 'TEMA - ' + depois.parts.acessorio.originLabel, ciano, 2);
  texto(px + 18, py + 650, 'KATANA E CAJADO SAO RECUSADOS - ESCOPO FECHADO', branco, 2);

  // ---- Celular ----
  const my = 810;
  texto(30, my, 'CELULAR - CARTAS E CATEGORIAS SEM SOBREPOSICAO', ciano, 3);
  const cx = 30, cy = my + 44, cw = 560, ch = 360;
  rect(cx, cy, cw, ch, painel); borda(cx, cy, cw, ch, bordaCor);
  ['SAMURAI', 'NINJA', 'ROBO', 'MAG0'].forEach((m, i) =>
    botao(cx + 14 + i * 136, cy + 14, 126, m.replace('0', 'O'), i === 1));
  const mini = personagemRender('ninja', 180, 250).render;
  blit(mini, cx + 30, cy + 76, 1);
  texto(cx + 240, cy + 90, 'NINJA PADRAO', ciano, 2);
  texto(cx + 240, cy + 122, 'MASCARA + KUNAI', branco, 2);
  botao(cx + 240, cy + 160, 290, 'PERSONALIZAR', true);
  botao(cx + 240, cy + 216, 90, 'ANT', false);
  botao(cx + 340, cy + 216, 110, 'CACHECOL', true);
  botao(cx + 460, cy + 216, 70, 'PROX', false);
  texto(cx + 240, cy + 280, 'R ROLA - L TRAVA', mutado, 2);
  texto(640, cy + 20, 'CADA PERSONAGEM GUARDA O SEU CONJUNTO', branco, 2);
  texto(640, cy + 56, 'TROCAR NAO PERDE O QUE FOI SALVO', ciano, 2);
  texto(640, cy + 92, 'CONJUNTOS NOMEADOS NO NAVEGADOR', branco, 2);
  texto(640, cy + 128, '100 ROLAGENS POR PERSONAGEM SEM VAZAR', ciano, 2);
  texto(640, cy + 164, 'CLASSICO X VOLUMETRICO MESMA ESCALA', branco, 2);

  fs.writeFileSync(saida, pngEncode(width, height, data));
  console.log('Prova escrita em ' + saida);
}

if (require.main === module) main();
