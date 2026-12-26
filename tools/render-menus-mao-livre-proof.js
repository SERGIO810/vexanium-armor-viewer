'use strict';
/*
 * Prova visual do estúdio com menus (render determinístico do mesmo
 * código da interface, não screenshot): esquema dos menus, tela Criar
 * guiado, tela Mão livre e sequência rolando só o visor 4 vezes.
 * Uso: node tools/render-menus-mao-livre-proof.js [saida.png]
 */
const fs = require('node:fs');
const C = require('../src/armor-core.js');
const A = require('../src/advanced-armor.js');
const FX = require('../src/clean-effects.js');
const ST = require('../src/studio.js');
const CL = require('../src/classes-cape.js');
const { pngEncode } = require('./render-model-proof.js');

const FONT = {
  A:['010','101','111','101','101'],B:['110','101','110','101','110'],C:['011','100','100','100','011'],
  D:['110','101','101','101','110'],E:['111','100','110','100','111'],F:['111','100','110','100','100'],
  G:['011','100','101','101','011'],H:['101','101','111','101','101'],I:['111','010','010','010','111'],
  J:['001','001','001','101','010'],K:['101','110','100','110','101'],L:['100','100','100','100','111'],
  M:['101','111','111','101','101'],N:['101','111','111','101','101'],O:['010','101','101','101','010'],
  P:['110','101','110','100','100'],Q:['010','101','101','110','011'],R:['110','101','110','101','101'],
  S:['011','100','010','001','110'],T:['111','010','010','010','010'],U:['101','101','101','101','111'],
  V:['101','101','101','101','010'],X:['101','101','010','101','101'],Z:['111','001','010','100','111'],
  '0':['111','101','101','101','111'],'1':['010','110','010','010','111'],'2':['110','001','010','100','111'],
  '3':['110','001','010','001','110'],'4':['101','101','111','001','001'],'/':['001','001','010','100','100'],
  '+':['000','010','111','010','000'],'-':['000','000','111','000','000'],' ':['000','000','000','000','000'],
  '>':['100','010','001','010','100']
};
const semAcento = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function designDe(state) {
  const resolvido = CL.resolveDesign(state);
  return A.generateAdvancedArmor({
    preset: 'evangelineMeka', classState: state, seed: state.baseSeed,
    modules: resolvido.modules, thickness: resolvido.thickness,
    primary: resolvido.colors.primary, secondary: resolvido.colors.secondary,
    accent: resolvido.colors.accent, style: resolvido.style,
    visual: { theme: resolvido.theme, outline: 18, cleanliness: 85, intensity: 1, speed: 1 },
    effects: { theme: resolvido.theme, intensity: 1, speed: 1, auraIntensity: 0.35, soulIntensity: 0.7 }
  });
}

function main() {
  const saida = process.argv[2] || 'preview-menus-mao-livre.png';
  const width = 1500, height = 1180;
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
  const texto = (rotulo, x, y, escala, cor, centro) => {
    const limpo = semAcento(rotulo).toUpperCase();
    let cx = centro ? Math.round(x - (limpo.length * 4 * escala - escala) / 2) : x;
    for (const ch of limpo) {
      (FONT[ch] || FONT[' ']).forEach((linha, gy) => {
        [...linha].forEach((bit, gx) => {
          if (bit !== '1') return;
          rect(cx + gx * escala, y + gy * escala, escala, escala, cor);
        });
      });
      cx += 4 * escala;
    }
  };
  const colar = (render, ox, oy) => {
    for (let y = 0; y < render.height; y++) for (let x = 0; x < render.width; x++) {
      const de = (y * render.width + x) * 4;
      const para = ((oy + y) * width + ox + x) * 4;
      data[para] = render.data[de]; data[para + 1] = render.data[de + 1];
      data[para + 2] = render.data[de + 2]; data[para + 3] = 255;
    }
  };

  rect(0, 0, width, height, [7, 11, 20]);
  texto('ESTUDIO COM MENUS - UMA AREA POR VEZ', width / 2, 18, 3, [103, 232, 249], true);
  texto('PREVIEW SEMPRE AO LADO - ESTADO PRESERVADO AO TROCAR DE MENU', width / 2, 48, 2, [157, 180, 212], true);

  // Esquema dos menus.
  ST.AREAS.forEach((area, i) => {
    const x = 30 + i * 208, y = 86;
    rect(x, y, 192, 74, i === 0 ? [7, 89, 133] : [11, 23, 43]);
    borda(x, y, 192, 74, i === 0 ? [103, 232, 249] : [35, 64, 95]);
    texto(area.label, x + 96, y + 22, 2, [255, 255, 255], true);
    texto(i === 0 ? 'ABERTO' : 'MENU', x + 96, y + 46, 2, [157, 180, 212], true);
  });

  // Criar guiado: linha -> subestilo -> efeito -> parte.
  texto('CRIAR GUIADO', 390, 190, 3, [232, 241, 255], true);
  const passos = [
    ['1 LINHA', 'MEKA'], ['2 SUBESTILO', 'RECON'],
    ['3 EFEITO', 'TECNOLOGICO'], ['4 PARTE', 'VISOR']
  ];
  passos.forEach(([titulo, valor], i) => {
    const x = 30 + i * 188, y = 232;
    rect(x, y, 172, 112, [11, 23, 43]); borda(x, y, 172, 112, [56, 189, 248]);
    texto(titulo, x + 86, y + 18, 2, [125, 211, 252], true);
    texto(valor, x + 86, y + 52, 2, [255, 255, 255], true);
    if (i < 3) texto('>', x + 180, y + 46, 3, [103, 232, 249], true);
  });
  texto('CRIATIVIDADE 65 - TEMA SECUNDARIO COM PESO - SURPREENDA-ME', 390, 366, 2, [157, 180, 212], true);

  // Mão livre: layer ampliada com grade.
  texto('MAO LIVRE GUIADO', 1130, 190, 3, [232, 241, 255], true);
  let state = CL.createDesignState('evangeline', 'vexanium-1', null,
    ST.taxonomyForLine('meka', { substyle: 'recon', creativity: 65 }));
  const base = C.generateArmor({ seed: 'vexanium-1' });
  const layers = CL.paintClassLayers(base, CL.resolveDesign(state));
  const escala = 10, ox = 820, oy = 232;
  rect(ox - 8, oy - 8, 64 * escala + 16, 32 * escala + 16, [11, 23, 43]);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) {
    const [r, g, b, a] = C.getPixel(layers.layer1, x, y);
    rect(ox + x * escala, oy + y * escala, escala - 1, escala - 1,
      a ? [r, g, b] : [22, 34, 54]);
  }
  texto('PINCEL BORRACHA LINHA RETANGULO ESPELHAR CAPA', 1130, 590, 2, [157, 180, 212], true);
  texto('APLICAR COMO BASE SEM APAGAR O ORIGINAL', 1130, 618, 2, [103, 232, 249], true);

  // Sequência rolando só o visor 4 vezes.
  texto('ROLAR SO O VISOR - 4 VEZES, SEM REPETIR', width / 2, 664, 3, [232, 241, 255], true);
  for (let i = 0; i < 4; i++) {
    const resultado = CL.rollPart(state, 'visor');
    state = resultado.state;
    const design = designDe(state);
    const render = A.renderAdvanced(design, {
      width: 330, height: 390, yaw: 0, pitch: 0.1,
      background: [10, 19, 34, 255],
      atlas: FX.applyEffectToAtlas(design, 0.15, design.visual),
      capePhase: 0.15,
      effects: Object.assign({}, design.effects, { time: 1.2 })
    });
    const x = 45 + i * 365, y = 706;
    colar(render, x, y);
    borda(x, y, 330, 390, [35, 64, 95]);
    texto((i + 1) + ' ' + resultado.toLabel, x + 165, y + 404, 2, [255, 255, 255], true);
    texto('ANTES ' + resultado.fromLabel, x + 165, y + 430, 2, [157, 180, 212], true);
  }

  fs.writeFileSync(saida, pngEncode(width, height, data));
  console.log('Prova escrita em ' + saida + ' (' + width + 'x' + height + ')');
}

if (require.main === module) main();
