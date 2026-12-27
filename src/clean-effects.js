/*
 * Design limpo + efeitos animados por tema.
 *
 * Regra visual: forma grande e superfície lisa primeiro; detalhe só em
 * pontos focais (viseira/olhos, núcleo, uma linha de energia por membro,
 * gema/orbe do item). A animação é uma camada separada sobre esses
 * pontos e partículas ao redor — nunca ruído piscando na textura toda.
 *
 * Limite honesto: o efeito animado é garantido no preview da fábrica.
 * Frames/emissivo/partículas exportados são base para mod/add-on ou
 * textura animada onde a plataforma suportar; resource pack Java
 * vanilla não garante animar layer de armadura nem criar partículas.
 */
(function (global) {
  'use strict';

  const C = typeof module !== 'undefined' && module.exports
    ? require('./armor-core.js')
    : global.ArmorCore;

  const THEMES = Object.freeze({
    tecnologico: {
      label: 'Tecnológico · energia limpa',
      stops: ['#22d3ee', '#2563eb', '#a5f3fc', '#22d3ee'],
      particle: '#22d3ee', particleCore: '#ecfeff', aura: '#082f49',
      focal: 'viseira, núcleo e linhas de energia'
    },
    flamejante: {
      label: 'Flamejante · brasas e núcleo quente',
      stops: ['#f97316', '#dc2626', '#fde68a', '#f97316'],
      particle: '#fb923c', particleCore: '#fef3c7', aura: '#450a0a',
      focal: 'bordas quentes, núcleo e brasas subindo'
    },
    magico: {
      label: 'Mágico / Alma · runas e wisps',
      stops: ['#25e6cf', '#7c3aed', '#a5f3fc', '#25e6cf'],
      particle: '#67e8f9', particleCore: '#f5d0fe', aura: '#1e1b4b',
      focal: 'runas simples, núcleo/orbe e wisps'
    },
    alma: {
      label: 'Alma · wisps e coração pulsante',
      stops: ['#67e8f9', '#0e7490', '#f5d0fe', '#67e8f9'],
      particle: '#a5f3fc', particleCore: '#ffffff', aura: '#164e63',
      focal: 'olhos, coração/orbe e wisps de alma'
    },
    sagrado: {
      label: 'Sagrado · luz dourada focal',
      stops: ['#facc15', '#f59e0b', '#fef9c3', '#facc15'],
      particle: '#fde68a', particleCore: '#ffffff', aura: '#713f12',
      focal: 'halo, núcleo, runa e bordas de estandarte'
    },
    eclipse: {
      label: 'Eclipse · sombra com coroa de luz',
      stops: ['#e879f9', '#312e81', '#f8fafc', '#e879f9'],
      particle: '#c084fc', particleCore: '#ffffff', aura: '#1e1b4b',
      focal: 'contorno do visor, núcleo e coroa de luz'
    },
    nenhum: {
      label: 'Nenhum · só design limpo',
      stops: ['#94a3b8', '#64748b', '#cbd5e1', '#94a3b8'],
      particle: '#94a3b8', particleCore: '#f8fafc', aura: '#0f172a',
      focal: 'pontos focais estáticos, sem partículas'
    }
  });

  function clamp(value, min, max, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  }

  function normalizeDesign(input) {
    const opts = input || {};
    const theme = THEMES[opts.theme] ? opts.theme : 'tecnologico';
    return {
      theme,
      outline: Math.round(clamp(opts.outline, 0, 100, 18)),
      cleanliness: Math.round(clamp(opts.cleanliness, 0, 100, 85)),
      intensity: clamp(opts.intensity, 0, 2, 1),
      speed: clamp(opts.speed, 0.1, 3, 1),
      legacy: !!opts.legacy
    };
  }

  function cycleColor(stops, phase) {
    const p = ((Number(phase) || 0) % 1 + 1) % 1;
    const scaled = p * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(scaled));
    return C.mix(stops[i], stops[i + 1], scaled - i);
  }

  function effectColor(theme, phase, intensity, strong, accent) {
    const key = THEMES[theme] ? theme : 'tecnologico';
    if (key === 'nenhum') return accent || THEMES.nenhum.stops[0];
    let color = cycleColor(THEMES[key].stops, phase);
    const amount = clamp(intensity, 0, 2, 1);
    if (amount < 1) color = C.mix('#172033', color, 0.3 + amount * 0.7);
    if (amount > 1) color = C.shade(color, Math.min(0.42, (amount - 1) * 0.42));
    if (strong) color = C.shade(color, 0.2);
    return color;
  }

  function applyEffectToAtlas(design, phase, input) {
    const settings = normalizeDesign(Object.assign({}, design && design.visual, input));
    const data = new Uint8ClampedArray(design.atlas.data);
    const mask = design.atlas.glowMask || new Uint8Array(design.atlas.width * design.atlas.height);
    if (settings.theme !== 'nenhum') {
      for (let i = 0; i < mask.length; i++) {
        if (!mask[i]) continue;
        // Fluxo: pontos fortes e fracos têm fases levemente deslocadas,
        // para a energia parecer viajar sem piscar a armadura inteira.
        const localPhase = phase + (mask[i] >= 2 ? 0 : 0.16);
        const [r, g, b] = C.hexToRgb(effectColor(
          settings.theme, localPhase, settings.intensity, mask[i] >= 2, design.colors.accent));
        data[i * 4] = r; data[i * 4 + 1] = g; data[i * 4 + 2] = b; data[i * 4 + 3] = 255;
      }
    }
    return { width: design.atlas.width, height: design.atlas.height, data, glowMask: mask };
  }

  function emissiveAtlas(design, phase, input) {
    const pulsed = applyEffectToAtlas(design, phase, input);
    const data = new Uint8ClampedArray(pulsed.data.length);
    for (let i = 0; i < pulsed.glowMask.length; i++) {
      if (!pulsed.glowMask[i]) continue;
      data[i * 4] = pulsed.data[i * 4];
      data[i * 4 + 1] = pulsed.data[i * 4 + 1];
      data[i * 4 + 2] = pulsed.data[i * 4 + 2];
      data[i * 4 + 3] = 255;
    }
    return { width: pulsed.width, height: pulsed.height, data, glowMask: pulsed.glowMask };
  }

  function frameStrip(frames, width, height) {
    const data = new Uint8ClampedArray(width * height * frames.length * 4);
    frames.forEach((frame, index) => data.set(frame, index * width * height * 4));
    return {
      width, height: height * frames.length,
      frameWidth: width, frameHeight: height, frames: frames.length, data
    };
  }

  function effectFramesAtlas(design, input) {
    const opts = input || {};
    const count = Math.max(2, Math.min(32, opts.frames || 8));
    const frames = [];
    for (let i = 0; i < count; i++) {
      frames.push(applyEffectToAtlas(design, i / count, opts).data);
    }
    return frameStrip(frames, design.atlas.width, design.atlas.height);
  }

  function animationMetadata(input) {
    const opts = input || {};
    const settings = normalizeDesign(opts);
    const count = Math.max(2, Math.min(32, opts.frames || 8));
    return {
      format: 'vexanium-clean-effect-animation',
      version: 1,
      theme: settings.theme,
      frames: count,
      frameTimeTicks: Math.max(1, Math.round(4 / settings.speed)),
      interpolate: true,
      animatedParts: [THEMES[settings.theme].focal],
      mcmeta: {
        animation: {
          frametime: Math.max(1, Math.round(4 / settings.speed)),
          interpolate: true,
          frames: Array.from({ length: count }, (_, i) => i)
        }
      },
      note: 'Textura animada depende da plataforma/destino. Para layer de armadura e partículas, trate como base para mod/add-on; o preview da fábrica é onde a animação é garantida.'
    };
  }

  function particleConfig(input, context) {
    const settings = normalizeDesign(input);
    const theme = THEMES[settings.theme];
    const active = settings.theme !== 'nenhum';
    return {
      format: 'vexanium-clean-effect-particles',
      version: 1,
      context: context || 'armor',
      theme: settings.theme,
      note: 'Configuração-base para mod/add-on. Partículas não funcionam sozinhas em resource pack Java vanilla.',
      focalGlow: {
        parts: [theme.focal],
        cycle: theme.stops.slice(0, 3),
        speed: settings.speed,
        intensity: settings.intensity
      },
      particles: {
        color: theme.particle,
        coreColor: theme.particleCore,
        motion: settings.theme === 'flamejante'
          ? 'brasas subindo pelas bordas'
          : (settings.theme === 'magico' || settings.theme === 'alma' || settings.theme === 'eclipse')
            ? 'wisps orbitando e subindo devagar'
            : 'faíscas de energia fluindo para cima',
        ratePerSecond: active ? Math.round(16 * settings.intensity) : 0,
        lifetimeSeconds: [1.4, 3.0],
        upwardSpeed: [0.3, 0.75],
        sway: ['magico','alma','eclipse','sagrado'].includes(settings.theme) ? 0.45 : 0.22,
        intensity: active ? settings.intensity : 0
      },
      aura: {
        color: theme.aura,
        ratePerSecond: active ? Math.round(8 * settings.intensity) : 0,
        opacity: ['magico','alma','eclipse'].includes(settings.theme) ? 0.28 : 0.16,
        growth: 2.4,
        intensity: active ? settings.intensity : 0
      },
      design: {
        outline: settings.outline,
        cleanliness: settings.cleanliness
      }
    };
  }

  // ---------- Itens animados: mesma linguagem, forma limpa primeiro ----------
  const ITEM_SIZE = 32;

  function pointInPolygon(x, y, polygon) {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const [xi, yi] = polygon[i];
      const [xj, yj] = polygon[j];
      const crosses = ((yi > y) !== (yj > y)) &&
        x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
      if (crosses) inside = !inside;
    }
    return inside;
  }

  function distanceToSegment(x, y, a, b) {
    const vx = b[0] - a[0], vy = b[1] - a[1];
    const wx = x - a[0], wy = y - a[1];
    const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / (vx * vx + vy * vy || 1)));
    return Math.hypot(x - (a[0] + t * vx), y - (a[1] + t * vy));
  }

  function generateItem(kind, input) {
    const opts = input || {};
    const theme = THEMES[opts.theme] ? opts.theme : (kind === 'staff' ? 'magico' : 'flamejante');
    const settings = normalizeDesign(Object.assign({}, opts, { theme }));
    const seed = opts.seed == null || opts.seed === '' ? 'item-limpo-1' : String(opts.seed);
    const data = new Uint8ClampedArray(ITEM_SIZE * ITEM_SIZE * 4);
    const glowMask = new Uint8Array(ITEM_SIZE * ITEM_SIZE);
    const set = (x, y, color, glow) => {
      if (x < 0 || y < 0 || x >= ITEM_SIZE || y >= ITEM_SIZE) return;
      const [r, g, b] = C.hexToRgb(color);
      const i = (y * ITEM_SIZE + x) * 4;
      data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
      if (glow) glowMask[y * ITEM_SIZE + x] = glow;
    };
    const edgeColor = base => C.mix(base, C.shade(base, -0.55), settings.outline / 100 * 0.8);

    if (kind === 'sword') {
      const blade = [[13, 21], [24, 5], [28, 2], [29, 6], [17, 23]];
      const guardA = [9, 20], guardB = [17, 28];
      const handleA = [13, 24], handleB = [6, 30];
      for (let y = 0; y < ITEM_SIZE; y++) for (let x = 0; x < ITEM_SIZE; x++) {
        const px = x + 0.5, py = y + 0.5;
        if (pointInPolygon(px, py, blade)) {
          const edge = distanceToSegment(px, py, [17, 23], [29, 6]) < 1.1 ||
            distanceToSegment(px, py, [13, 21], [24, 5]) < 0.9;
          const fuller = distanceToSegment(px, py, [16, 20], [26, 6]) < 0.85;
          let color = x + y > 34 ? '#cbd5e1' : '#94a3b8';
          if (edge) color = edgeColor(color);
          if (fuller) color = effectColor(theme, 0.12, settings.intensity, true);
          set(x, y, color, fuller ? 2 : 0);
        }
        if (distanceToSegment(px, py, guardA, guardB) < 1.55) {
          set(x, y, distanceToSegment(px, py, guardA, guardB) > 1.15 ? edgeColor('#b45309') : '#f59e0b');
        }
        if (distanceToSegment(px, py, handleA, handleB) < 1.35) {
          set(x, y, distanceToSegment(px, py, handleA, handleB) > 0.95 ? edgeColor('#451a03') : '#78350f');
        }
      }
      // Gema focal e três brasas fixas na textura; o resto do fogo é partícula.
      for (const [x, y] of [[13, 24], [12, 25], [14, 25], [13, 26]]) {
        set(x, y, effectColor(theme, 0.12, settings.intensity, true), 2);
      }
      for (const [x, y] of [[21, 12], [24, 16], [18, 8]]) {
        set(x, y, effectColor(theme, 0.3, settings.intensity, false), 1);
      }
      return {
        kind, label: 'Espada flamejante', width: ITEM_SIZE, height: ITEM_SIZE,
        data, glowMask, theme, seed, visual: settings
      };
    }

    if (kind === 'staff') {
      const shaftA = [9, 30], shaftB = [20, 10];
      for (let y = 0; y < ITEM_SIZE; y++) for (let x = 0; x < ITEM_SIZE; x++) {
        const px = x + 0.5, py = y + 0.5;
        if (distanceToSegment(px, py, shaftA, shaftB) < 1.45) {
          const edge = distanceToSegment(px, py, shaftA, shaftB) > 1.05;
          set(x, y, edge ? edgeColor('#4c1d95') : '#6d28d9');
        }
        // Duas runas simples no cabo, sem cobrir o item de símbolos.
        if ((Math.abs(px - 14.5) < 0.8 && Math.abs(py - 20) < 0.8) ||
            (Math.abs(px - 12) < 0.8 && Math.abs(py - 25) < 0.8)) {
          set(x, y, effectColor(theme, 0.2, settings.intensity, false), 1);
        }
        const orbDist = Math.hypot(px - 22, py - 7);
        if (orbDist <= 5.2) {
          const strong = orbDist <= 2.2;
          const ring = orbDist > 3.7 && orbDist <= 4.6;
          let color = C.mix('#312e81', '#7c3aed', Math.max(0, 1 - orbDist / 5.2) * 0.55);
          if (px < 21 && py < 6) color = C.shade(color, 0.22);
          if (px > 24 && py > 9) color = C.shade(color, -0.24);
          if (strong) color = effectColor(theme, 0.12, settings.intensity, true);
          else if (ring) color = C.mix(color, effectColor(theme, 0.35, settings.intensity, false), 0.65);
          set(x, y, orbDist > 4.7 ? edgeColor(color) : color, strong ? 2 : ring ? 1 : 0);
        }
        // Garras limpas segurando o orbe.
        if (distanceToSegment(px, py, [17, 12], [19, 5]) < 1.05 ||
            distanceToSegment(px, py, [27, 12], [25, 5]) < 1.05) {
          set(x, y, '#c4b5fd');
        }
      }
      return {
        kind, label: 'Cajado mágico', width: ITEM_SIZE, height: ITEM_SIZE,
        data, glowMask, theme, seed, visual: settings
      };
    }
    throw new Error('Item desconhecido: ' + kind);
  }

  function applyEffectToItem(item, phase, input) {
    const settings = normalizeDesign(Object.assign({}, item.visual, input, { theme: item.theme }));
    const data = new Uint8ClampedArray(item.data);
    if (settings.theme !== 'nenhum') {
      for (let i = 0; i < item.glowMask.length; i++) {
        if (!item.glowMask[i]) continue;
        const [r, g, b] = C.hexToRgb(effectColor(
          settings.theme, phase + (item.glowMask[i] >= 2 ? 0 : 0.18),
          settings.intensity, item.glowMask[i] >= 2));
        data[i * 4] = r; data[i * 4 + 1] = g; data[i * 4 + 2] = b; data[i * 4 + 3] = 255;
      }
    }
    return Object.assign({}, item, { data, visual: settings });
  }

  function emissiveItem(item, phase, input) {
    const pulsed = applyEffectToItem(item, phase, input);
    const data = new Uint8ClampedArray(pulsed.data.length);
    for (let i = 0; i < item.glowMask.length; i++) {
      if (!item.glowMask[i]) continue;
      data[i * 4] = pulsed.data[i * 4];
      data[i * 4 + 1] = pulsed.data[i * 4 + 1];
      data[i * 4 + 2] = pulsed.data[i * 4 + 2];
      data[i * 4 + 3] = 255;
    }
    return { width: item.width, height: item.height, data, glowMask: item.glowMask };
  }

  function effectFramesItem(item, input) {
    const opts = input || {};
    const count = Math.max(2, Math.min(32, opts.frames || 8));
    const frames = [];
    for (let i = 0; i < count; i++) frames.push(applyEffectToItem(item, i / count, opts).data);
    return frameStrip(frames, item.width, item.height);
  }

  // Métrica simples de poluição: transições de cor entre vizinhos.
  function visualTransitions(data, width, height) {
    let transitions = 0;
    let opaque = 0;
    const colorAt = i => data[i * 4 + 3] < 24 ? -1 :
      (data[i * 4] << 16) | (data[i * 4 + 1] << 8) | data[i * 4 + 2];
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const color = colorAt(i);
      if (color < 0) continue;
      opaque++;
      if (x + 1 < width && colorAt(i + 1) >= 0 && colorAt(i + 1) !== color) transitions++;
      if (y + 1 < height && colorAt(i + width) >= 0 && colorAt(i + width) !== color) transitions++;
    }
    return { transitions, opaque, ratio: opaque ? transitions / opaque : 0 };
  }

  // Efeito visível também no clássico: pixels na cor de acento (pontos
  // focais pintados pelo gerador/classe) assumem a cor do tema. Sem isso
  // trocar o efeito não mudava nenhum pixel da layer 64×32.
  function applyEffectToLayer(data, accentHex, input, phase) {
    const settings = normalizeDesign(input);
    const out = new Uint8ClampedArray(data);
    if (settings.theme === 'nenhum') return { data: out, changed: 0 };
    const accent = C.hexToRgb(accentHex || '#22d3ee');
    const accentLight = C.hexToRgb(C.shade(accentHex || '#22d3ee', 0.35));
    const target = C.hexToRgb(effectColor(
      settings.theme, phase == null ? 0.12 : phase, settings.intensity, true, accentHex));
    const targetLight = C.hexToRgb(C.shade(
      effectColor(settings.theme, phase == null ? 0.12 : phase, settings.intensity, true, accentHex), 0.35));
    let changed = 0;
    for (let i = 0; i < out.length; i += 4) {
      if (out[i + 3] === 0) continue;
      const px = [out[i], out[i + 1], out[i + 2]];
      const dist = c => Math.abs(px[0]-c[0]) + Math.abs(px[1]-c[1]) + Math.abs(px[2]-c[2]);
      const use = dist(accent) <= 12 ? target : dist(accentLight) <= 12 ? targetLight : null;
      if (!use) continue;
      if (out[i] !== use[0] || out[i+1] !== use[1] || out[i+2] !== use[2]) changed++;
      out[i] = use[0]; out[i + 1] = use[1]; out[i + 2] = use[2];
    }
    return { data: out, changed };
  }

  const api = {
    THEMES, ITEM_SIZE, normalizeDesign, effectColor,
    applyEffectToAtlas, applyEffectToLayer, emissiveAtlas, effectFramesAtlas,
    animationMetadata, particleConfig,
    generateItem, applyEffectToItem, emissiveItem, effectFramesItem,
    visualTransitions, frameStrip
  };
  global.ArmorCleanEffects = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
