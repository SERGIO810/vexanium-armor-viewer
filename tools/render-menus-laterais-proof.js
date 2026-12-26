'use strict';
/*
 * Prova visual dos menus laterais (render determinístico do mesmo código,
 * não screenshot): desktop esquerda principais / centro preview / direita
 * secundários, mão livre antes/depois pintando, e celular.
 * Uso: node tools/render-menus-laterais-proof.js [saida.png]
 */
const fs = require('node:fs');
const C = require('../src/armor-core.js');
const M = require('../src/model3d.js');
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
  ' ':['000','000','000','000','000'],'/':['001','001','010','100','100'],
  '+':['000','010','111','010','000'],'-':['000','000','111','000','000']
};
const semAcento = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

function main() {
  const saida = process.argv[2] || 'preview-menus-laterais.png';
  const width = 1600, height = 980;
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
  const texto = (x, y, t, cor, escala) => {
    escala = escala || 2;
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
    rect(x, y, w, 44, ativo ? [29, 78, 216] : [11, 23, 43]);
    borda(x, y, w, 44, ativo ? [56, 189, 248] : [36, 64, 110]);
    texto(x + 14, y + 16, rotulo, [232, 241, 255], 2);
  };

  const fundo = [7, 11, 20], painel = [14, 22, 38], bordaCor = [36, 64, 110];
  const ciano = [34, 211, 238], branco = [232, 241, 255], mutado = [157, 180, 212];
  rect(0, 0, width, height, fundo);
  texto(30, 24, 'MENUS LATERAIS - TELA UNICA SEM SCROLL DA PAGINA', ciano, 3);

  // ---- Desktop: esquerda / centro / direita ----
  const dx = 30, dy = 80, dw = 1060, dh = 560;
  rect(dx, dy, dw, dh, painel); borda(dx, dy, dw, dh, bordaCor);
  // Esquerda: principais
  rect(dx + 12, dy + 12, 180, dh - 24, [8, 15, 30]); borda(dx + 12, dy + 12, 180, dh - 24, bordaCor);
  texto(dx + 26, dy + 28, 'PRINCIPAIS', ciano, 2);
  const menus = ['CRIAR', 'MAO LIVRE', 'PARTES', 'EFEITOS', 'COMPARAR', 'ITENS', 'EXPORTAR'];
  menus.forEach((m, i) => botao(dx + 24, dy + 58 + i * 56, 156, m, i === 1));
  // Centro: preview + ações
  const cx = dx + 208, cw = 430;
  rect(cx, dy + 12, cw, dh - 24, [8, 15, 30]); borda(cx, dy + 12, cw, dh - 24, ciano);
  texto(cx + 16, dy + 28, 'CENTRO - MODELO SEMPRE VISIVEL', ciano, 2);
  ['GERAR', 'ROLAR TUDO', 'DESFAZER'].forEach((b, i) =>
    botao(cx + 16 + i * 138, dy + 56, 128, b, i === 0));
  botao(cx + 16, dy + 108, 128, 'VANILLA', false);
  botao(cx + 154, dy + 108, 128, 'GECKOLIB', true);

  const gerado = C.generateArmor({ seed: 'vexanium-1' });
  const antes = gerado.layer1.slice();
  // Mão livre de verdade: pinta uma cruz ciano no peito via lógica pura.
  const depois = gerado.layer1.slice();
  for (const p of FH.pointsBetween({ x: 24, y: 14 }, { x: 31, y: 14 })) {
    FH.applyTool(depois, 'pencil', p.x, p.y, '#22d3ee', false);
  }
  for (const p of FH.pointsBetween({ x: 27, y: 11 }, { x: 27, y: 18 })) {
    FH.applyTool(depois, 'pencil', p.x, p.y, '#facc15', false);
  }
  const render = M.renderModel({
    layer1: depois, layer2: gerado.layer2, width: 360, height: 500,
    yaw: M.VIEWS.frente.yaw, pitch: M.VIEWS.frente.pitch, zoom: 1,
    background: [10, 19, 34, 255]
  });
  const escalaRender = 0.62;
  for (let y = 0; y < render.height * escalaRender; y++) {
    for (let x = 0; x < render.width * escalaRender; x++) {
      const sx = Math.floor(x / escalaRender), sy = Math.floor(y / escalaRender);
      const i = (sy * render.width + sx) * 4;
      setPx(cx + 104 + x, dy + 168 + y, [render.data[i], render.data[i + 1], render.data[i + 2]]);
    }
  }
  // Direita: secundários contextuais (mão livre)
  const rx = dx + 654, rw = dw - 666;
  rect(rx, dy + 12, rw, dh - 24, [8, 15, 30]); borda(rx, dy + 12, rw, dh - 24, bordaCor);
  texto(rx + 16, dy + 28, 'DIREITA - MAO LIVRE', ciano, 2);
  ['PINCEL', 'BORRACHA', 'CONTA-GOTAS', 'PREENCHER', 'LINHA', 'RETANGULO'].forEach((t, i) =>
    botao(rx + 16 + (i % 2) * 188, dy + 56 + Math.floor(i / 2) * 56, 178, t, i === 0));
  // Antes/depois da textura pintada
  const desenharLayer = (layer, ox, oy, titulo) => {
    texto(ox, oy, titulo, mutado, 2);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) {
      const [r, g, b, a] = FH.getPixel(layer, x, y);
      rect(ox + x * 3, oy + 22 + y * 3, 3, 3, a ? [r, g, b] : [27, 42, 68]);
    }
    borda(ox - 3, oy + 19, 64 * 3 + 6, 32 * 3 + 6, bordaCor);
  };
  desenharLayer(antes, rx + 16, dy + 240, 'ANTES');
  desenharLayer(depois, rx + 204, dy + 240, 'DEPOIS DE PINTAR');
  texto(rx + 16, dy + 392, 'CLIQUE E ARRASTO PINTAM', ciano, 2);
  texto(rx + 16, dy + 420, 'PREVIEW ATUALIZA NA HORA', branco, 2);
  botao(rx + 16, dy + 460, 240, 'APLICAR COMO BASE', true);

  // ---- Celular ----
  const px = 1130, py = 80, pw = 420, ph = 560;
  rect(px, py, pw, ph, painel); borda(px, py, pw, ph, bordaCor);
  texto(px + 16, py + 16, 'CELULAR', ciano, 2);
  menus.slice(0, 4).forEach((m, i) => botao(px + 14 + i * 100, py + 46, 92, m.split(' ')[0], i === 1));
  rect(px + 14, py + 106, pw - 28, 220, [8, 15, 30]); borda(px + 14, py + 106, pw - 28, 220, ciano);
  texto(px + 28, py + 122, 'PREVIEW FIXO NO TOPO', ciano, 2);
  for (let y = 0; y < render.height * 0.32; y++) {
    for (let x = 0; x < render.width * 0.32; x++) {
      const sx = Math.floor(x / 0.32), sy = Math.floor(y / 0.32);
      const i = (sy * render.width + sx) * 4;
      setPx(px + 152 + x, py + 150 + y, [render.data[i], render.data[i + 1], render.data[i + 2]]);
    }
  }
  rect(px + 14, py + 342, pw - 28, ph - 356, [8, 15, 30]);
  borda(px + 14, py + 342, pw - 28, ph - 356, bordaCor);
  texto(px + 28, py + 358, 'SECUNDARIOS ABAIXO', ciano, 2);
  texto(px + 28, py + 386, 'SO ESTE PAINEL ROLA', branco, 2);
  botao(px + 28, py + 420, 170, 'GERAR', true);
  botao(px + 212, py + 420, 170, 'EXPORTAR', false);

  texto(30, 680, 'ESQUERDA ESCOLHE A FUNCAO - CENTRO NUNCA SAI DA TELA - DIREITA MOSTRA SO AS OPCOES DELA', branco, 2);
  texto(30, 716, 'GERAR NAO EXIGE ROLAR A PAGINA PROCURANDO MENU', ciano, 2);

  fs.writeFileSync(saida, pngEncode(width, height, data));
  console.log('Prova escrita em ' + saida);
}

if (require.main === module) main();
