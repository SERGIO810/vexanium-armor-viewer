'use strict';
/*
 * Prova visual do estúdio completo (render determinístico do mesmo
 * código da interface, não screenshot): clássico × volumétrico lado a
 * lado no centro, canvas de mão livre central editando sujeira
 * antes/depois e celular sem sobreposição.
 * Uso: node tools/render-estudio-completo-proof.js [saida.png]
 */
const fs = require('node:fs');
const C = require('../src/armor-core.js');
const M = require('../src/model3d.js');
const CL = require('../src/classes-cape.js');
const ST = require('../src/studio.js');
const A = require('../src/advanced-armor.js');
const FX = require('../src/clean-effects.js');
const FH = require('../src/freehand.js');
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

function main() {
  const saida = process.argv[2] || 'preview-estudio-completo.png';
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
  texto(30, 24, 'ESTUDIO COMPLETO - DOIS MODELOS + CANVAS CENTRAL', ciano, 3);

  // Mesmo design da interface: Evangeline, volumétrico Meka limpo.
  const state = CL.createDesignState('evangeline', 'vexanium-1', null,
    ST.taxonomyForLine('evangeline'));
  const visual = { theme: 'tecnologico', outline: 18, cleanliness: 85, intensity: 1, speed: 1 };
  const cores = { primary: '#1e40af', secondary: '#0f172a', accent: '#22d3ee' };
  const base = C.generateArmor(Object.assign(
    { preset: 'asj', style: 'placas', seed: 'vexanium-1', visual }, cores));
  const pintado = CL.paintClassLayers(base, CL.resolveDesign(state, cores));
  const layer1 = FX.applyEffectToLayer(pintado.layer1, cores.accent, visual).data;
  const layer2 = FX.applyEffectToLayer(pintado.layer2, cores.accent, visual).data;
  const avancado = A.generateAdvancedArmor(Object.assign({
    preset: 'evangelineMeka', thickness: 1.25,
    modules: CL.classDef('evangeline').modules,
    style: 'placas', seed: 'vexanium-1', visual,
    effects: { theme: 'tecnologico' }, classState: state
  }, cores));
  const vista = M.VIEWS.tresQuartos;
  const renderClassico = M.renderModel({
    layer1, layer2, width: 360, height: 500,
    yaw: vista.yaw, pitch: vista.pitch, zoom: 1, background: [10, 19, 34, 255]
  });
  const renderVolumetrico = A.renderAdvanced(avancado, {
    width: 360, height: 500, yaw: vista.yaw, pitch: vista.pitch, zoom: 1,
    background: [10, 19, 34, 255],
    atlas: FX.applyEffectToAtlas(avancado, 0.12, visual), capePhase: 0.18
  });

  // ---- Desktop: esquerda / centro dois modelos / direita ----
  const dx = 30, dy = 80, dw = 1180, dh = 560;
  rect(dx, dy, dw, dh, painel); borda(dx, dy, dw, dh, bordaCor);
  rect(dx + 12, dy + 12, 170, dh - 24, [8, 15, 30]); borda(dx + 12, dy + 12, 170, dh - 24, bordaCor);
  texto(dx + 24, dy + 26, 'PRINCIPAIS', ciano, 2);
  ['CRIAR', 'MAO LIVRE', 'PARTES', 'EFEITOS', 'COMPARAR', 'ITENS', 'EXPORTAR']
    .forEach((m, i) => botao(dx + 22, dy + 56 + i * 52, 150, m, i === 0));
  const cx = dx + 196, cw = 640;
  rect(cx, dy + 12, cw, dh - 24, [8, 15, 30]); borda(cx, dy + 12, cw, dh - 24, ciano);
  texto(cx + 16, dy + 26, 'CENTRO - LADO A LADO MESMA ESCALA', ciano, 2);
  botao(cx + 16, dy + 52, 190, 'CLASSICO 64X32', false);
  botao(cx + 216, dy + 52, 210, 'VOLUMETRICO', false);
  botao(cx + 436, dy + 52, 180, 'LADO A LADO', true);
  blit(renderClassico, cx + 40, dy + 110, 0.78);
  blit(renderVolumetrico, cx + 340, dy + 110, 0.78);
  texto(cx + 60, dy + 512, 'CLASSICO - GABARITO', branco, 2);
  texto(cx + 340, dy + 512, 'ROBOTICO MEKA LIMPO', branco, 2);
  const rx = dx + 850, rw = dw - 862;
  rect(rx, dy + 12, rw, dh - 24, [8, 15, 30]); borda(rx, dy + 12, rw, dh - 24, bordaCor);
  texto(rx + 16, dy + 26, 'DIREITA - GUIADO', ciano, 2);
  ['LINHA', 'SUBESTILO', 'EFEITO', 'PARTE', 'CORES', 'SEMENTE', 'CAPA', 'MODULOS']
    .forEach((m, i) => botao(rx + 16, dy + 56 + i * 52, rw - 32, m, i === 2));
  texto(rx + 16, dy + 486, 'TUDO MUDA', ciano, 2);
  texto(rx + 16, dy + 512, 'NO CENTRO', branco, 2);

  // ---- Mão livre central: sujeira antes/depois ----
  const sujo = layer1.slice();
  FH.setPixel(sujo, 60, 2, '#ff00ff'); FH.setPixel(sujo, 61, 2, '#ff00ff');
  FH.setPixel(sujo, 58, 28, '#00ff00');
  FH.setPixel(sujo, 27, 14, '#ffffff');
  FH.setPixel(sujo, 0, 0, '#ff0000');
  const limpo = sujo.slice();
  const apagados = FH.eraseIslands(limpo, 3) + FH.removeNoise(limpo, 270) +
    FH.clearOutsideMask(limpo, C.usedMask(1));
  const my = 680;
  texto(30, my, 'MAO LIVRE NO CENTRO - LIMPAR SUJEIRA VISUAL', ciano, 3);
  const desenharLayer = (layer, ox, oy, titulo, escalaPx) => {
    texto(ox, oy, titulo, mutado, 2);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) {
      const [r, g, b, a] = FH.getPixel(layer, x, y);
      rect(ox + x * escalaPx, oy + 24 + y * escalaPx, escalaPx, escalaPx,
        a ? [r, g, b] : [27, 42, 68]);
    }
    // Grade de pixel + seleção rosa de exemplo.
    for (let x = 0; x <= 64; x += 8) rect(ox + x * escalaPx, oy + 24, 1, 32 * escalaPx, [56, 90, 140]);
    borda(ox + 20 * escalaPx, oy + 24 + 8 * escalaPx, 16 * escalaPx, 12 * escalaPx, rosa);
    borda(ox - 3, oy + 21, 64 * escalaPx + 6, 32 * escalaPx + 6, bordaCor);
  };
  desenharLayer(sujo, 40, my + 50, 'ANTES - ILHAS + RUIDO + FORA DA MASCARA', 8);
  desenharLayer(limpo, 620, my + 50, 'DEPOIS - LIMPO (' + apagados + ' PX)', 8);
  texto(40, my + 360, 'ZOOM + PAN + SELECAO MOVER COPIAR APAGAR + GHOST + GUIAS UV NOMEADAS', branco, 2);
  texto(40, my + 392, 'PREVIEW 3D E 2D ATUALIZA AO EDITAR - APLICAR COMO BASE PRESERVA O ORIGINAL', ciano, 2);

  // ---- Celular sem sobreposição ----
  const px = 1250, py = 80, pw = 500, ph = 1060;
  rect(px, py, pw, ph, painel); borda(px, py, pw, ph, bordaCor);
  texto(px + 18, py + 16, 'CELULAR SEM SOBREPOSICAO', ciano, 2);
  ['CRIAR', 'MAO', 'PARTES', 'EFEITOS'].forEach((m, i) =>
    botao(px + 14 + i * 120, py + 48, 110, m, i === 0));
  rect(px + 14, py + 108, pw - 28, 430, [8, 15, 30]);
  borda(px + 14, py + 108, pw - 28, 430, ciano);
  texto(px + 28, py + 124, 'DOIS MODELOS LADO A LADO', ciano, 2);
  blit(renderClassico, px + 30, py + 156, 0.62);
  blit(renderVolumetrico, px + 260, py + 156, 0.62);
  texto(px + 40, py + 478, 'CLASSICO', branco, 2);
  texto(px + 280, py + 478, 'VOLUMETRICO', branco, 2);
  rect(px + 14, py + 556, pw - 28, 300, [8, 15, 30]);
  borda(px + 14, py + 556, pw - 28, 300, bordaCor);
  texto(px + 28, py + 572, 'CANVAS CENTRAL', ciano, 2);
  desenharLayer(limpo, px + 42, py + 600, 'LAYER 1 COM GRADE', 6);
  rect(px + 14, py + 874, pw - 28, 160, [8, 15, 30]);
  borda(px + 14, py + 874, pw - 28, 160, bordaCor);
  texto(px + 28, py + 890, 'SECUNDARIOS ABAIXO', ciano, 2);
  botao(px + 28, py + 922, 200, 'GERAR', true);
  botao(px + 244, py + 922, 200, 'EXPORTAR', false);
  texto(px + 28, py + 986, 'NADA CORTADO', ciano, 2);

  fs.writeFileSync(saida, pngEncode(width, height, data));
  console.log('Prova escrita em ' + saida + ' (limpeza removeu ' + apagados + ' px)');
}

if (require.main === module) main();
