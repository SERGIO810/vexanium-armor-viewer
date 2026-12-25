'use strict';
/*
 * Gera a imagem de prova do modelo pronto 3D sem navegador:
 * usa o mesmo rasterizador determinístico da interface (src/model3d.js)
 * e escreve um PNG com zlib da biblioteca padrão do Node.
 *
 * Uso: node tools/render-model-proof.js [saida.png]
 * Linha 1: preset ASJ NET (frente, costas, direita, 3/4), com sombreamento.
 * Linha 2: fixture diagnóstica (frente, costas, esquerda, topo), cores exatas.
 */
const fs = require('node:fs');
const zlib = require('node:zlib');
const C = require('../src/armor-core.js');
const M = require('../src/model3d.js');

const FONT = {
  A: ['010', '101', '111', '101', '101'], C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'], G: ['011', '100', '101', '101', '011'],
  I: ['111', '010', '010', '010', '111'], J: ['001', '001', '001', '101', '010'],
  N: ['101', '111', '111', '101', '101'], O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'], Q: ['010', '101', '101', '010', '001'],
  R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'], U: ['101', '101', '101', '101', '111'],
  '3': ['110', '001', '010', '001', '110'], '4': ['101', '101', '111', '001', '001'],
  '/': ['001', '001', '010', '100', '100'], ' ': ['000', '000', '000', '000', '000']
};

function desenharTexto(data, width, texto, cx, y, escala, cor) {
  const largura = texto.length * 4 * escala - escala;
  let x = Math.round(cx - largura / 2);
  for (const ch of texto.toUpperCase()) {
    const glifo = FONT[ch] || FONT[' '];
    glifo.forEach((linha, gy) => {
      [...linha].forEach((bit, gx) => {
        if (bit !== '1') return;
        for (let dy = 0; dy < escala; dy++) {
          for (let dx = 0; dx < escala; dx++) {
            const px = x + gx * escala + dx;
            const py = y + gy * escala + dy;
            const i = (py * width + px) * 4;
            data[i] = cor[0]; data[i + 1] = cor[1]; data[i + 2] = cor[2]; data[i + 3] = 255;
          }
        }
      });
    });
    x += 4 * escala;
  }
}

function pngEncode(width, height, rgba) {
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0; // filtro none
    Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4)
      .copy(raw, y * (1 + width * 4) + 1);
  }
  const chunk = (tipo, dados) => {
    const cab = Buffer.alloc(8);
    cab.writeUInt32BE(dados.length, 0);
    cab.write(tipo, 4, 'ascii');
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(C.crc32(Buffer.concat([Buffer.from(tipo, 'ascii'), dados])), 0);
    return Buffer.concat([cab, dados, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bits por canal
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

function main() {
  const saida = process.argv[2] || 'preview-modelo-3d.png';
  const asj = C.generateArmor({ preset: 'asj', seed: 'vexanium-1' });
  const diag = M.diagnosticTextures();
  const paineis = [
    { rotulo: 'ASJ FRENTE', tex: asj, vista: M.VIEWS.frente, shade: true },
    { rotulo: 'ASJ COSTAS', tex: asj, vista: M.VIEWS.costas, shade: true },
    { rotulo: 'ASJ DIREITA', tex: asj, vista: M.VIEWS.direita, shade: true },
    { rotulo: 'ASJ 3/4', tex: asj, vista: M.VIEWS.tresQuartos, shade: true },
    { rotulo: 'DIAG FRENTE', tex: diag, vista: M.VIEWS.frente, shade: false },
    { rotulo: 'DIAG COSTAS', tex: diag, vista: M.VIEWS.costas, shade: false },
    { rotulo: 'DIAG ESQUERDA', tex: diag, vista: M.VIEWS.esquerda, shade: false },
    { rotulo: 'DIAG TOPO', tex: diag, vista: M.VIEWS.topo, shade: false }
  ];
  const pw = 300, ph = 350, rotuloH = 34, cols = 4;
  const width = pw * cols;
  const height = (ph + rotuloH) * 2;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = 7; data[i * 4 + 1] = 11; data[i * 4 + 2] = 20; data[i * 4 + 3] = 255;
  }
  paineis.forEach((painel, indice) => {
    const render = M.renderModel({
      layer1: painel.tex.layer1, layer2: painel.tex.layer2,
      width: pw, height: ph,
      yaw: painel.vista.yaw, pitch: painel.vista.pitch,
      shade: painel.shade, background: [10, 19, 34, 255]
    });
    const ox = (indice % cols) * pw;
    const oy = Math.floor(indice / cols) * (ph + rotuloH);
    for (let y = 0; y < ph; y++) {
      for (let x = 0; x < pw; x++) {
        const de = (y * pw + x) * 4;
        const para = ((oy + y) * width + ox + x) * 4;
        data[para] = render.data[de];
        data[para + 1] = render.data[de + 1];
        data[para + 2] = render.data[de + 2];
        data[para + 3] = 255;
      }
    }
    desenharTexto(data, width, painel.rotulo, ox + pw / 2, oy + ph + 8, 3, [125, 211, 252]);
  });
  fs.writeFileSync(saida, pngEncode(width, height, data));
  console.log('Prova do modelo 3D escrita em ' + saida + ' (' + width + '×' + height + ')');
}

if (require.main === module) main();
module.exports = { pngEncode };
