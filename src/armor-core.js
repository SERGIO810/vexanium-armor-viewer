/*
 * Fábrica de Armaduras — núcleo puro 64×32.
 *
 * A textura Minecraft é a fonte da verdade: layer 1 e layer 2 têm
 * exatamente 64×32 pixels. Nenhuma imagem livre/IA é esticada para cá;
 * referências externas só entram depois de redução + quantização.
 */
(function (global) {
  'use strict';

  const WIDTH = 64;
  const HEIGHT = 32;
  const ICON_SIZE = 16;

  // Origens UV do layout humanoid/legacy 64×32. Dentro de uma caixa
  // w×h×d em (u,v): topo (u+d,v), base (u+d+w,v), direita (u,v+d),
  // frente (u+d,v+d), esquerda (u+d+w,v+d), trás (u+2d+w,v+d).
  const BOXES = Object.freeze({
    head:        { label: 'Capacete',        u: 0,  v: 0,  w: 8, h: 8,  d: 8 },
    headOverlay: { label: 'Capacete externo',u: 32, v: 0,  w: 8, h: 8,  d: 8 },
    leg:         { label: 'Perna / bota',    u: 0,  v: 16, w: 4, h: 12, d: 4 },
    body:        { label: 'Peitoral / cinto',u: 16, v: 16, w: 8, h: 12, d: 4 },
    arm:         { label: 'Braço',           u: 40, v: 16, w: 4, h: 12, d: 4 }
  });

  function facesFor(boxName) {
    const b = BOXES[boxName];
    if (!b) throw new Error('Caixa UV desconhecida: ' + boxName);
    const defs = [
      ['top',    'topo',     b.u + b.d,         b.v,       b.w, b.d],
      ['bottom', 'base',     b.u + b.d + b.w,   b.v,       b.w, b.d],
      ['right',  'direita',  b.u,               b.v + b.d, b.d, b.h],
      ['front',  'frente',   b.u + b.d,         b.v + b.d, b.w, b.h],
      ['left',   'esquerda', b.u + b.d + b.w,   b.v + b.d, b.d, b.h],
      ['back',   'trás',     b.u + 2 * b.d + b.w, b.v + b.d, b.w, b.h]
    ];
    return defs.map(([face, faceLabel, x, y, w, h]) => ({
      box: boxName, boxLabel: b.label, face, faceLabel,
      label: b.label + ' · ' + faceLabel, x, y, w, h
    }));
  }

  const ALL_FACES = Object.freeze(Object.keys(BOXES).flatMap(facesFor));

  // Regiões realmente usadas por cada layer. O restante fica transparente:
  // layer 1 = capacete + peitoral/braços + botas (parte baixa da perna);
  // layer 2 = cinto (parte baixa do tronco) + calça (perna sem a bota).
  function usedMask(layer) {
    const mask = new Uint8Array(WIDTH * HEIGHT);
    const paint = (boxName, rowFrom, rowTo) => {
      for (const f of facesFor(boxName)) {
        const horizontal = f.face === 'top' || f.face === 'bottom';
        const y0 = horizontal ? f.y : f.y + Math.max(0, rowFrom);
        const y1 = horizontal ? f.y + f.h : f.y + Math.min(f.h, rowTo);
        for (let y = y0; y < y1; y++) {
          for (let x = f.x; x < f.x + f.w; x++) mask[y * WIDTH + x] = 1;
        }
      }
    };
    if (layer === 1) {
      paint('head', 0, 8); paint('headOverlay', 0, 8);
      paint('body', 0, 12); paint('arm', 0, 12); paint('leg', 8, 12);
    } else if (layer === 2) {
      paint('body', 8, 12); paint('leg', 0, 9);
    } else {
      throw new Error('Layer inválida: ' + layer);
    }
    return mask;
  }

  const PRESETS = Object.freeze({
    simbionte: { label: '★ Simbionte Parasita — Alma do Warden', primary: '#052a33', secondary: '#020a0e', accent: '#25e6cf', style: 'simbionte' },
    asj:      { label: 'ASJ NET · Evangeline', primary: '#1e40af', secondary: '#0f172a', accent: '#22d3ee', style: 'runas' },
    diamante: { label: 'Diamante',  primary: '#37c8c3', secondary: '#1d7f86', accent: '#c8fffb', style: 'cristal' },
    ferro:    { label: 'Ferro',     primary: '#c9ced6', secondary: '#7d8590', accent: '#f2f5f8', style: 'placas' },
    ouro:     { label: 'Ouro',      primary: '#f2c230', secondary: '#b97d10', accent: '#fff0a6', style: 'placas' },
    netherita:{ label: 'Netherita', primary: '#4a3a3f', secondary: '#241d20', accent: '#a86a4a', style: 'placas' },
    couro:    { label: 'Couro',     primary: '#9a6735', secondary: '#65401f', accent: '#d9a45f', style: 'organico' },
    esmeralda:{ label: 'Esmeralda', primary: '#1fae62', secondary: '#0d6b3a', accent: '#a7f3c5', style: 'cristal' },
    ametista: { label: 'Ametista',  primary: '#8b5cf6', secondary: '#4c1d95', accent: '#e9d5ff', style: 'runas' },
    obsidiana:{ label: 'Obsidiana', primary: '#241433', secondary: '#0d0716', accent: '#7c3aed', style: 'cristal' },
    cobre:    { label: 'Cobre',     primary: '#c96f3f', secondary: '#7c3f21', accent: '#53c2a8', style: 'organico' }
  });

  const STYLES = Object.freeze({
    placas: 'Placas reforçadas',
    runas: 'Runas luminosas',
    cristal: 'Cristal facetado',
    organico: 'Orgânico / couro',
    listras: 'Listras de batalha',
    simbionte: 'Simbionte / alma do Warden'
  });

  const cacheHex = new Map();
  function hexToRgb(hex) {
    const chave = String(hex || '').trim();
    let rgb = cacheHex.get(chave);
    if (!rgb) {
      const m = /^#?([0-9a-f]{6})$/i.exec(chave);
      if (!m) throw new Error('Cor inválida: ' + hex);
      const n = parseInt(m[1], 16);
      rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      if (cacheHex.size > 4096) cacheHex.clear();
      cacheHex.set(chave, rgb);
    }
    return rgb;
  }
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }
  const cacheCor = new Map();
  function shade(hex, amount) {
    const chave = 's' + hex + '|' + amount;
    let cor = cacheCor.get(chave);
    if (!cor) {
      const [r, g, b] = hexToRgb(hex);
      const f = v => amount >= 0 ? v + (255 - v) * amount : v * (1 + amount);
      cor = rgbToHex(f(r), f(g), f(b));
      if (cacheCor.size > 8192) cacheCor.clear();
      cacheCor.set(chave, cor);
    }
    return cor;
  }
  function mix(a, b, t) {
    const chave = 'm' + a + '|' + b + '|' + t;
    let cor = cacheCor.get(chave);
    if (!cor) {
      const A = hexToRgb(a), B = hexToRgb(b);
      cor = rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
      if (cacheCor.size > 8192) cacheCor.clear();
      cacheCor.set(chave, cor);
    }
    return cor;
  }

  function hashSeed(seed) {
    const s = String(seed == null ? 'vexanium' : seed);
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rngFromSeed(seed) {
    let a = hashSeed(seed) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Ruído determinístico por coordenada: mesma semente ⇒ mesmo pixel.
  function noise(seed, x, y, salt) {
    let h = hashSeed(seed) ^ Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(salt + 1, 2246822519);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function blankLayer() { return new Uint8ClampedArray(WIDTH * HEIGHT * 4); }
  function setPixel(data, x, y, hex, alpha) {
    if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return;
    const [r, g, b] = hexToRgb(hex);
    const i = (y * WIDTH + x) * 4;
    data[i] = r; data[i + 1] = g; data[i + 2] = b;
    data[i + 3] = alpha == null ? 255 : alpha;
  }
  function getPixel(data, x, y) {
    const i = (y * WIDTH + x) * 4;
    return [data[i], data[i + 1], data[i + 2], data[i + 3]];
  }

  function paletteFor(primary, secondary, accent) {
    return {
      dark: shade(secondary, -0.42),
      shadow: shade(primary, -0.34),
      primary,
      light: shade(primary, 0.28),
      secondary,
      secondaryDark: shade(secondary, -0.28),
      accent,
      accentLight: shade(accent, 0.35),
      outline: shade(secondary, -0.34)
    };
  }

  function normalizeVisualDesign(input) {
    const opts = input || {};
    const clamp = (v, fallback) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : fallback;
    };
    return {
      theme: opts.theme || 'tecnologico',
      outline: clamp(opts.outline, 18),
      cleanliness: clamp(opts.cleanliness, 85),
      intensity: Number.isFinite(Number(opts.intensity)) ? Math.max(0, Math.min(2, Number(opts.intensity))) : 1,
      speed: Number.isFinite(Number(opts.speed)) ? Math.max(0.1, Math.min(3, Number(opts.speed))) : 1,
      legacy: !!opts.legacy
    };
  }

  function patternColor(pal, style, seed, face, lx, ly, salt, visualInput) {
    const visual = normalizeVisualDesign(visualInput);
    const { w, h } = face;
    const edge = lx === 0 || ly === 0 || lx === w - 1 || ly === h - 1;
    const n = noise(seed, face.x + lx, face.y + ly, salt);
    const centerX = Math.floor(w / 2);
    const frontBack = face.face === 'front' || face.face === 'back';

    if (visual.legacy) {
      // Estilo anterior, mantido só para comparação antes/depois:
      // contorno escuro em toda face, ruído e detalhes repetidos.
      if (face.face === 'bottom') return pal.dark;
      if (face.face === 'top') return n < 0.18 ? pal.light : pal.primary;
      if (edge) return shade(pal.secondary, -0.58);
      if ((lx + ly) % 5 === 0) return pal.accentLight;
      if (ly % 4 === 3 || (lx % 2 === 0 && ly % 2 === 0)) return pal.shadow;
      return n < 0.24 ? pal.secondary : pal.primary;
    }

    // Design limpo: superfície grande primeiro, poucos degraus de sombra.
    let base = pal.primary;
    if (face.face === 'top') base = mix(pal.primary, pal.light, 0.55);
    else if (face.face === 'bottom') base = pal.dark;
    else if (face.face === 'back') base = mix(pal.primary, pal.shadow, 0.45);
    else if (face.face === 'right' || face.face === 'left') base = mix(pal.primary, pal.secondary, 0.38);
    else if (ly < Math.max(1, Math.floor(h / 4))) base = mix(pal.primary, pal.light, 0.28);
    else if (ly >= h - Math.max(1, Math.floor(h / 4))) base = mix(pal.primary, pal.shadow, 0.42);

    const detail = 100 - visual.cleanliness;
    // Ruído quase some no padrão limpo; só volta se a limpeza baixar.
    if (n < detail / 100 * 0.16) base = shade(base, -0.08);

    // Uma costura larga por peça, não uma grade de listras.
    const seamY = Math.floor(h * 0.62);
    if (detail > 18 && ly === seamY && face.face !== 'top' && face.face !== 'bottom') {
      base = mix(base, pal.shadow, 0.45);
    }

    // Pontos focais por estilo: poucos, legíveis e com função.
    if (style === 'runas' && frontBack && lx === centerX && ly % 3 === 1) return pal.accent;
    if (style === 'runas' && frontBack && ly % 6 === 4 && Math.abs(lx - centerX) <= 1) return pal.accentLight;
    if (style === 'cristal' && frontBack && Math.abs(lx - centerX) + Math.abs(ly - Math.floor(h / 2)) <= 1) return pal.accentLight;
    if (style === 'cristal' && frontBack && lx === centerX) base = mix(base, pal.accent, 0.35);
    if (style === 'organico' && (ly === Math.floor(h / 2) || ly === Math.floor(h / 2) + 1)) base = mix(base, pal.secondary, 0.55);
    if (style === 'organico' && frontBack && (lx + ly) % 7 === 0) return pal.accent;
    if (style === 'listras' && ly >= Math.floor(h / 3) && ly < Math.floor(h * 2 / 3)) {
      base = mix(base, pal.secondary, 0.5);
    }
    if (style === 'listras' && ly === Math.floor(h / 2)) return pal.accent;
    if (style === 'simbionte') {
      base = mix(base, pal.secondary, face.face === 'front' ? 0.25 : 0.45);
      if (frontBack && lx === centerX && ly % 3 === 1) return pal.accent;
      if (detail > 35 && (lx + ly * 2) % 13 === 0) return pal.light;
    }
    if (style === 'placas' && frontBack &&
        (lx === 1 || lx === w - 2) && (ly === seamY - 1 || ly === 1)) return pal.accent;
    if (style === 'placas' && frontBack && ly === seamY) base = mix(base, pal.secondary, 0.45);

    if (edge && visual.outline > 0) {
      // Borda fina e derivada da própria peça; 0 desliga, 100 escurece forte.
      const target = shade(pal.secondary, -0.55);
      return mix(base, target, visual.outline / 100 * 0.82);
    }
    return base;
  }

  function paintBox(data, boxName, pal, style, seed, rowFrom, rowTo, salt, visual) {
    for (const face of facesFor(boxName)) {
      const horizontal = face.face === 'top' || face.face === 'bottom';
      for (let ly = 0; ly < face.h; ly++) {
        if (!horizontal && (ly < rowFrom || ly >= rowTo)) continue;
        for (let lx = 0; lx < face.w; lx++) {
          setPixel(data, face.x + lx, face.y + ly,
            patternColor(pal, style, seed, face, lx, ly, salt, visual));
        }
      }
    }
  }

  function paintFaceDetail(data, boxName, faceName, rows, pal) {
    const face = facesFor(boxName).find(f => f.face === faceName);
    const legend = { A: pal.accent, L: pal.accentLight, D: pal.dark, S: pal.secondary, P: pal.primary, B: '#d7ded2', M: '#010405' };
    rows.forEach((row, ly) => {
      [...row].forEach((ch, lx) => {
        if (legend[ch] && lx < face.w && ly < face.h) setPixel(data, face.x + lx, face.y + ly, legend[ch]);
      });
    });
  }

  function generateArmor(options) {
    const opts = options || {};
    const preset = PRESETS[opts.preset] || PRESETS.asj;
    const primary = opts.primary || preset.primary;
    const secondary = opts.secondary || preset.secondary;
    const accent = opts.accent || preset.accent;
    const style = STYLES[opts.style] ? opts.style : (preset.style || 'placas');
    const seed = opts.seed == null || opts.seed === '' ? 'vexanium-1' : String(opts.seed);
    const pal = paletteFor(primary, secondary, accent);
    const visual = normalizeVisualDesign(opts.visual || opts);

    const layer1 = blankLayer();
    const layer2 = blankLayer();

    // Layer 1 — capacete, peitoral + braços, botas.
    paintBox(layer1, 'head', pal, style, seed, 0, 8, 1, visual);
    paintBox(layer1, 'body', pal, style, seed, 0, 12, 2, visual);
    paintBox(layer1, 'arm', pal, style, seed, 0, 12, 3, visual);
    paintBox(layer1, 'leg', pal, style, seed, 8, 12, 4, visual);
    // Camada externa do capacete: só acentos, para dar profundidade.
    paintFaceDetail(layer1, 'headOverlay', 'front', [
      '........', '........', '........', '..AAAA..',
      '........', '........', '........', '........'
    ], pal);
    paintFaceDetail(layer1, 'headOverlay', 'top', [
      '........', '........', '...AA...', '...AA...',
      '........', '........', '........', '........'
    ], pal);
    if (style === 'simbionte') {
      // Maw com dentes de osso, olhos de alma, costelas e núcleo central.
      paintFaceDetail(layer1, 'head', 'front', [
        '........', '.S....S.', '........', '.AA..AA.',
        '..BBBB..', '.BMMMMB.', '.BMMMMB.', '..B..B..'
      ], pal);
      paintFaceDetail(layer1, 'body', 'front', [
        '.S....S.', '.BB..BB.', 'B..AA..B', '.BAAAA B'.replace(' ', 'B'),
        '.BAAAA B'.replace(' ', 'B'), 'B..AA..B', '.BB..BB.', 'B...A..B',
        '.B..A.B.', '..B..B..', '...AA...', '........'
      ], pal);
      paintFaceDetail(layer1, 'body', 'back', [
        '...BB...', '..B..B..', '...AA...', '..B..B..',
        '.B.AA.B.', '..B..B..', '.B....B.', '..B..B..',
        '...AA...', '..B..B..', '.S....S.', '........'
      ], pal);
    } else {
      // Visor e emblema do peito (frente e costas desenhadas, não espelhadas cegas).
      paintFaceDetail(layer1, 'head', 'front', [
        '........', '........', '........', '.AAAAAA.',
        '.A....A.', '........', '..D..D..', '........'
      ], pal);
      paintFaceDetail(layer1, 'body', 'front', [
        '........', '........', '...AA...', '..AAAA..',
        '..AAAA..', '...AA...', '...AA...', '........',
        '........', '........', '........', '........'
      ], pal);
      paintFaceDetail(layer1, 'body', 'back', [
        '........', '...AA...', '..A..A..', '........',
        '...AA...', '........', '........', '........',
        '........', '........', '........', '........'
      ], pal);
    }

    // Layer 2 — cinto + calça.
    paintBox(layer2, 'body', pal, style, seed, 8, 12, 5, visual);
    paintBox(layer2, 'leg', pal, style, seed, 0, 9, 6, visual);
    paintFaceDetail(layer2, 'body', 'front', [
      '........', '........', '........', '........',
      '........', '........', '........', '........',
      'SSSSSSSS', 'SS.AA.SS', 'SS.AA.SS', 'SSSSSSSS'
    ], pal);

    const icons = {
      helmet: makeIcon('helmet', pal, style, seed, visual),
      chestplate: makeIcon('chestplate', pal, style, seed, visual),
      leggings: makeIcon('leggings', pal, style, seed, visual),
      boots: makeIcon('boots', pal, style, seed, visual)
    };

    return {
      width: WIDTH, height: HEIGHT, layer1, layer2, icons,
      palette: pal,
      meta: { preset: opts.preset || 'asj', primary, secondary, accent, style, seed, visual }
    };
  }

  // Ícones 16×16 desenhados por mapa de pixels (sem copiar asset do jogo).
  const ICON_MAPS = {
    helmet: [
      '................','.....PPPPPP.....','...PPPPPPPPPP...','..PPLLPPPPSSPP..',
      '..PLPPPPPPSSPP..','..PPPPPPPPPPPP..','..PPAAAAAAAA PP..'.replace(' ','P'),
      '..PPA......APP..','..PP........PP..','..PP........PP..','..PPP......PPP..',
      '...PP......PP...','...SSS....SSS...','................','................','................'
    ],
    chestplate: [
      '................','..PPP......PPP..','.PPPPP....PPPPP.','.PPLPPPPPPPPSSP.','..PPPPAAAA PPP..'.replace(' ','P'),
      '...PPPA..APPP...','...PPPPPPPPPP...','...PPSPPPPSSP...','...PPPPPPPPPP...',
      '...PPPPPPPPPP...','...PPSPPPPSSP...','...PPPPPPPPPP...','...SSSSSSSSSS...',
      '................','................','................'
    ],
    leggings: [
      '................','...SSSSSSSSSS...','...SS.AA..SS....'.slice(0,16),
      '...PPPPPPPPPP...','...PPPPPPPPPP...','...PPPP..PPPP...','...PPPP..PPPP...',
      '...PPSP..PSPP...','...PPPP..PPPP...','...PPPP..PPPP...','...PPPP..PPPP...',
      '...PPPP..PPPP...','...SSSS..SSSS...','................','................','................'
    ],
    boots: [
      '................','................','................','...PPP....PPP...',
      '...PPP....PPP...','...PPP....PPP...','...PPP....PPP...','...PPP....PPP...',
      '...PPPP...PPPP..','..PPPPPP.PPPPPP.','..PPPPPP.PPPPPP.','..PAAAAA.PAAAAA.',
      '..SSSSSS.SSSSSS.','................','................','................'
    ]
  };

  function makeIcon(kind, pal, style, seed, visualInput) {
    const visual = normalizeVisualDesign(visualInput);
    const map = ICON_MAPS[kind];
    if (!map) throw new Error('Ícone desconhecido: ' + kind);
    const data = new Uint8ClampedArray(ICON_SIZE * ICON_SIZE * 4);
    const legend = { P: pal.primary, S: mix(pal.primary, shade(pal.secondary, -0.55), visual.outline / 100 * 0.82), A: pal.accent, L: pal.light, D: pal.dark };
    map.forEach((row, y) => {
      [...row.padEnd(ICON_SIZE, '.')].slice(0, ICON_SIZE).forEach((ch, x) => {
        if (!legend[ch]) return;
        let color = legend[ch];
        if (ch === 'P' && noise(seed, x, y, kind.length) < (100 - visual.cleanliness) / 100 * 0.12) color = pal.shadow;
        const [r, g, b] = hexToRgb(color);
        const i = (y * ICON_SIZE + x) * 4;
        data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
      });
    });
    return { width: ICON_SIZE, height: ICON_SIZE, data };
  }

  /*
   * Quantização de referência: recebe pixels já reduzidos para 64×32
   * (a redução acontece no navegador com suavização) e força paleta
   * limitada + máscara UV da layer. Referência nunca vira textura crua.
   */
  function quantizeReference(rgba, layer, maxColors) {
    if (!rgba || rgba.length !== WIDTH * HEIGHT * 4) {
      throw new Error('Referência precisa estar reduzida para 64×32 antes da quantização.');
    }
    const limit = Math.max(2, Math.min(32, maxColors || 12));
    const mask = usedMask(layer);
    const buckets = new Map();
    for (let i = 0; i < WIDTH * HEIGHT; i++) {
      if (!mask[i] || rgba[i * 4 + 3] < 24) continue;
      const key = [rgba[i * 4] >> 4, rgba[i * 4 + 1] >> 4, rgba[i * 4 + 2] >> 4].join(',');
      const bucket = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
      bucket.count++; bucket.r += rgba[i * 4]; bucket.g += rgba[i * 4 + 1]; bucket.b += rgba[i * 4 + 2];
      buckets.set(key, bucket);
    }
    const palette = [...buckets.values()]
      .sort((a, b) => b.count - a.count).slice(0, limit)
      .map(b => [Math.round(b.r / b.count), Math.round(b.g / b.count), Math.round(b.b / b.count)]);
    const out = blankLayer();
    for (let i = 0; i < WIDTH * HEIGHT; i++) {
      if (!mask[i] || rgba[i * 4 + 3] < 24 || palette.length === 0) continue;
      const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
      let best = palette[0], bestDist = Infinity;
      for (const c of palette) {
        const dist = (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2;
        if (dist < bestDist) { bestDist = dist; best = c; }
      }
      out[i * 4] = best[0]; out[i * 4 + 1] = best[1]; out[i * 4 + 2] = best[2]; out[i * 4 + 3] = 255;
    }
    return { data: out, palette: palette.map(c => rgbToHex(c[0], c[1], c[2])) };
  }

  function countColors(data) {
    const seen = new Set();
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      seen.add(data[i] + ',' + data[i + 1] + ',' + data[i + 2] + ',' + data[i + 3]);
    }
    return seen.size;
  }

  function faceAt(x, y) {
    return ALL_FACES.find(f => x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.h) || null;
  }

  function exportPlan(name) {
    const slug = String(name || 'vexanium').toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'vexanium';
    return {
      slug,
      layer1: slug + '_layer_1_64x32.png',
      layer2: slug + '_layer_2_64x32.png',
      icons: {
        helmet: slug + '_helmet_16x16.png',
        chestplate: slug + '_chestplate_16x16.png',
        leggings: slug + '_leggings_16x16.png',
        boots: slug + '_boots_16x16.png'
      },
      pack: slug + '_resource_pack_java.zip',
      // Caminhos Java: atuais (1.21.2+) e legados incluídos no mesmo pacote.
      packEntries: [
        'pack.mcmeta',
        'assets/minecraft/textures/entity/equipment/humanoid/diamond.png',
        'assets/minecraft/textures/entity/equipment/humanoid_leggings/diamond.png',
        'assets/minecraft/textures/models/armor/diamond_layer_1.png',
        'assets/minecraft/textures/models/armor/diamond_layer_2.png',
        'assets/minecraft/textures/item/diamond_helmet.png',
        'assets/minecraft/textures/item/diamond_chestplate.png',
        'assets/minecraft/textures/item/diamond_leggings.png',
        'assets/minecraft/textures/item/diamond_boots.png'
      ]
    };
  }

  // ZIP somente com entradas "store" (sem compressão), sem dependência externa.
  const CRC_TABLE = (() => {
    const table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
    return table;
  })();
  function crc32(bytes) {
    let crc = -1;
    for (let i = 0; i < bytes.length; i++) crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ bytes[i]) & 0xFF];
    return (crc ^ -1) >>> 0;
  }
  function createZipStore(entries) {
    const encoder = new TextEncoder();
    const chunks = [];
    const central = [];
    let offset = 0;
    for (const entry of entries) {
      const nameBytes = encoder.encode(entry.name);
      const data = entry.data instanceof Uint8Array ? entry.data : encoder.encode(String(entry.data));
      const crc = crc32(data);
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true); // nomes em UTF-8
      local.setUint16(8, 0, true);      // store
      local.setUint32(14, crc, true);
      local.setUint32(18, data.length, true);
      local.setUint32(22, data.length, true);
      local.setUint16(26, nameBytes.length, true);
      chunks.push(new Uint8Array(local.buffer), nameBytes, data);

      const cen = new DataView(new ArrayBuffer(46));
      cen.setUint32(0, 0x02014b50, true);
      cen.setUint16(4, 20, true);
      cen.setUint16(6, 20, true);
      cen.setUint16(8, 0x0800, true);
      cen.setUint32(16, crc, true);
      cen.setUint32(20, data.length, true);
      cen.setUint32(24, data.length, true);
      cen.setUint16(28, nameBytes.length, true);
      cen.setUint32(42, offset, true);
      central.push(new Uint8Array(cen.buffer), nameBytes);
      offset += 30 + nameBytes.length + data.length;
    }
    const centralSize = central.reduce((sum, c) => sum + c.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, entries.length, true);
    end.setUint16(10, entries.length, true);
    end.setUint32(12, centralSize, true);
    end.setUint32(16, offset, true);
    const all = [...chunks, ...central, new Uint8Array(end.buffer)];
    const total = all.reduce((sum, c) => sum + c.length, 0);
    const out = new Uint8Array(total);
    let pos = 0;
    for (const chunk of all) { out.set(chunk, pos); pos += chunk.length; }
    return out;
  }

  /*
   * Validação de layer enviada para visualização/comparação.
   * Só aceita exatamente 64×32; nunca redimensiona em silêncio,
   * porque layer de armadura com outro tamanho não bate no UV.
   */
  function validateLayerDimensions(width, height) {
    if (width === WIDTH && height === HEIGHT) return { ok: true, width, height };
    return {
      ok: false, width, height,
      error: `Layer inválida: ${width}×${height}. Envie um PNG de exatamente 64×32.`
    };
  }
  function validateLayerPixels(data) {
    if (!data || data.length !== WIDTH * HEIGHT * 4) {
      throw new Error('Layer precisa ter exatamente 64×32 pixels RGBA.');
    }
    return data;
  }

  function luminance(r, g, b) { return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }
  function saturation(r, g, b) {
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    return max === 0 ? 0 : (max - min) / max;
  }
  function gradientColor(pal, t) {
    // Escada de tons da base: escuro -> secundária -> primária -> claro.
    const stops = [pal.outline, pal.secondaryDark, pal.secondary, pal.shadow, pal.primary, pal.light];
    const pos = Math.max(0, Math.min(0.9999, t)) * (stops.length - 1);
    const i = Math.floor(pos);
    return mix(stops[i], stops[i + 1], pos - i);
  }

  /*
   * Deriva uma armadura nova a partir de um modelo-base, mantendo as
   * bases iguais: mesma máscara de transparência (silhueta), mesma
   * estrutura UV e mesma distribuição de tons/peças. O que muda é a
   * paleta (cores/material escolhidos), detalhes do estilo e uma
   * variação determinística por semente. Fidelidade 1 = só remapeia
   * a paleta; fidelidade 0 = variação máxima sem quebrar a máscara.
   * O modelo-base não é alterado.
   */
  function deriveFromBase(base, options) {
    if (!base) throw new Error('Modelo-base ausente para derivação.');
    validateLayerPixels(base.layer1);
    validateLayerPixels(base.layer2);
    const opts = options || {};
    const preset = PRESETS[opts.preset] || PRESETS.asj;
    const primary = opts.primary || preset.primary;
    const secondary = opts.secondary || preset.secondary;
    const accent = opts.accent || preset.accent;
    const style = STYLES[opts.style] ? opts.style : (preset.style || 'placas');
    const seed = opts.seed == null || opts.seed === '' ? 'vexanium-base-1' : String(opts.seed);
    const fidelity = Math.max(0, Math.min(1, opts.fidelity == null ? 0.72 : Number(opts.fidelity)));
    const pal = paletteFor(primary, secondary, accent);
    const visual = normalizeVisualDesign(opts.visual || opts);

    // Faixa de luminância dos pixels opacos da base, para remapear
    // os tons relativos sem achatar o desenho original.
    let minLum = 1, maxLum = 0;
    for (const dados of [base.layer1, base.layer2]) {
      for (let i = 0; i < dados.length; i += 4) {
        if (dados[i + 3] < 24) continue;
        const lum = luminance(dados[i], dados[i + 1], dados[i + 2]);
        if (lum < minLum) minLum = lum;
        if (lum > maxLum) maxLum = lum;
      }
    }
    if (maxLum <= minLum) { minLum = 0; maxLum = 1; }

    const derivarLayer = (dados, salt) => {
      const out = blankLayer();
      for (let y = 0; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
          const i = (y * WIDTH + x) * 4;
          const alpha = dados[i + 3];
          if (alpha < 24) continue; // máscara/silhueta da base é sagrada
          const r = dados[i], g = dados[i + 1], b = dados[i + 2];
          const lum = (luminance(r, g, b) - minLum) / (maxLum - minLum);
          const sat = saturation(r, g, b);
          // Pixels vivos/brilhantes da base viram acento; o resto segue
          // a escada de tons, preservando onde cada peça/placa estava.
          let cor = (sat > 0.55 && lum > 0.42)
            ? (lum > 0.78 ? pal.accentLight : pal.accent)
            : gradientColor(pal, lum);
          // Fidelidade mistura com a cor original da base.
          if (fidelity > 0) cor = mix(cor, rgbToHex(r, g, b), fidelity * 0.35);
          // Variação determinística por semente, sem tocar na máscara.
          const variacao = (noise(seed, x, y, salt) - 0.5) * 0.34 * (1 - fidelity) * (100 - visual.cleanliness) / 100;
          cor = shade(cor, variacao);
          // Detalhe do estilo só onde a base já tinha pixel e com
          // probabilidade menor quando a fidelidade é alta.
          const face = faceAt(x, y);
          if (face && noise(seed, x, y, salt + 40) < (0.10 * (1 - fidelity) + 0.015) * (100 - visual.cleanliness) / 100) {
            cor = patternColor(pal, style, seed, face, x - face.x, y - face.y, salt, visual);
          }
          const [nr, ng, nb] = hexToRgb(cor);
          out[i] = nr; out[i + 1] = ng; out[i + 2] = nb; out[i + 3] = alpha;
        }
      }
      return out;
    };

    const layer1 = derivarLayer(base.layer1, 11);
    const layer2 = derivarLayer(base.layer2, 12);
    const icons = {
      helmet: makeIcon('helmet', pal, style, seed, visual),
      chestplate: makeIcon('chestplate', pal, style, seed, visual),
      leggings: makeIcon('leggings', pal, style, seed, visual),
      boots: makeIcon('boots', pal, style, seed, visual)
    };
    return {
      width: WIDTH, height: HEIGHT, layer1, layer2, icons, palette: pal,
      meta: {
        preset: opts.preset || 'asj', primary, secondary, accent, style, seed,
        fidelity, visual, derivedFrom: base.label || base.id || 'modelo-base'
      }
    };
  }

  // Diferença pixel a pixel entre duas layers 64×32 (para comparação).
  function diffLayers(a, b) {
    validateLayerPixels(a);
    validateLayerPixels(b);
    const data = blankLayer();
    let different = 0, opaqueA = 0, opaqueB = 0;
    for (let i = 0; i < WIDTH * HEIGHT; i++) {
      const j = i * 4;
      if (a[j + 3] >= 24) opaqueA++;
      if (b[j + 3] >= 24) opaqueB++;
      const igual = a[j] === b[j] && a[j + 1] === b[j + 1] &&
        a[j + 2] === b[j + 2] && a[j + 3] === b[j + 3];
      if (!igual) {
        different++;
        data[j] = 255; data[j + 1] = 0; data[j + 2] = 255; data[j + 3] = 255;
      } else if (a[j + 3] >= 24) {
        data[j] = 40; data[j + 1] = 60; data[j + 2] = 90; data[j + 3] = 255;
      }
    }
    return {
      data, different, total: WIDTH * HEIGHT, opaqueA, opaqueB,
      percentDifferent: Math.round(different / (WIDTH * HEIGHT) * 1000) / 10
    };
  }

  const api = {
    WIDTH, HEIGHT, ICON_SIZE, BOXES, ALL_FACES, PRESETS, STYLES,
    facesFor, usedMask, faceAt, hexToRgb, rgbToHex, shade, mix,
    hashSeed, rngFromSeed, blankLayer, setPixel, getPixel,
    paletteFor, generateArmor, makeIcon, quantizeReference,
    validateLayerDimensions, validateLayerPixels, deriveFromBase, diffLayers,
    countColors, exportPlan, crc32, createZipStore, normalizeVisualDesign, patternColor
  };
  global.ArmorCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
