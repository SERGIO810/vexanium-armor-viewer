/*
 * Simbionte Parasita — Alma do Warden.
 *
 * Design original em pixel art nativo, inspirado apenas no tema/paleta/
 * composição de uma referência enviada pelo Sergio (casca escura,
 * azul-petróleo/ciano, maw, costelas claras e brilhos de alma).
 * Nenhum pixel da imagem de referência é embutido ou copiado.
 *
 * Pulso tipo peito do Warden: núcleo, veias e olhos mudam de cor em
 * ciclo ciano → azul profundo → turquesa claro. O pulso é garantido no
 * preview da fábrica e exportado como frames/emissivo/configuração de
 * partículas para mod/add-on. Resource pack Java vanilla NÃO garante
 * animar a layer da armadura; os frames são base para isso.
 */
(function (global) {
  'use strict';

  const C = typeof module !== 'undefined' && module.exports
    ? require('./armor-core.js')
    : global.ArmorCore;
  const A = typeof module !== 'undefined' && module.exports
    ? require('./advanced-armor.js')
    : global.ArmorAdvanced;

  const BONE = '#d7ded2';
  const MAW = '#010405';
  const PULSE_STOPS = Object.freeze([
    { at: 0.00, color: '#25e6cf' }, // ciano de alma
    { at: 0.38, color: '#0b4f9e' }, // azul profundo
    { at: 0.72, color: '#7ff5e4' }, // turquesa claro
    { at: 1.00, color: '#25e6cf' }
  ]);

  function clamp01(value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fallback;
  }

  function pulseColor(phase, intensity, strong) {
    const p = ((Number(phase) || 0) % 1 + 1) % 1;
    let color = PULSE_STOPS[PULSE_STOPS.length - 1].color;
    for (let i = 1; i < PULSE_STOPS.length; i++) {
      if (p <= PULSE_STOPS[i].at) {
        const prev = PULSE_STOPS[i - 1];
        const span = PULSE_STOPS[i].at - prev.at || 1;
        color = C.mix(prev.color, PULSE_STOPS[i].color, (p - prev.at) / span);
        break;
      }
    }
    const amount = Math.max(0, Math.min(2, Number(intensity == null ? 1 : intensity)));
    if (amount < 1) color = C.mix('#07333d', color, 0.25 + amount * 0.75);
    if (amount > 1) color = C.shade(color, Math.min(0.45, (amount - 1) * 0.45));
    if (strong) color = C.shade(color, 0.22);
    return color;
  }

  function facePixel(data, box, faceName, lx, ly, color) {
    const face = C.facesFor(box).find(item => item.face === faceName);
    if (!face || lx < 0 || ly < 0 || lx >= face.w || ly >= face.h) return null;
    const x = face.x + lx;
    const y = face.y + ly;
    C.setPixel(data, x, y, color);
    return { x, y };
  }

  /*
   * Layers clássicas 64×32 do simbionte. A base é gerada uma vez com
   * acento apagado; só os pixels registrados em glowPixels recebem a
   * cor do pulso. Assim, mudar a fase muda núcleo/veias/olhos — nunca
   * a armadura inteira.
   */
  function generateSymbiontLayers(options) {
    const opts = options || {};
    const seed = opts.seed == null || opts.seed === '' ? 'simbionte-1' : String(opts.seed);
    const phase = clamp01(opts.phase, 0.12);
    const pulseIntensity = opts.pulseIntensity == null ? 1 : Number(opts.pulseIntensity);
    const base = C.generateArmor({
      preset: 'simbionte',
      primary: opts.primary || '#052a33',
      secondary: opts.secondary || '#020a0e',
      accent: '#083f47', // acento apagado da base; o brilho vem do pulso
      style: 'simbionte',
      seed
    });
    const layer1 = base.layer1.slice();
    const layer2 = base.layer2.slice();
    const glow = [];
    const glowKeys = new Set();
    const rng = C.rngFromSeed(seed + ':simbionte');
    const extraSide = rng() < 0.5 ? -1 : 1; // assimetria controlada

    function mark(layer, data, box, face, lx, ly, role) {
      const pos = facePixel(data, box, face, lx, ly,
        pulseColor(phase, pulseIntensity, role === 'core' || role === 'eye'));
      if (!pos) return;
      const key = layer + ':' + pos.x + ':' + pos.y;
      if (!glowKeys.has(key)) {
        glowKeys.add(key);
        glow.push({ layer, x: pos.x, y: pos.y, role });
      }
    }
    function bone(layer, data, box, face, lx, ly) {
      facePixel(data, box, face, lx, ly, BONE);
    }
    function dark(layer, data, box, face, lx, ly) {
      facePixel(data, box, face, lx, ly, MAW);
    }

    // Capacete: olhos de alma + maw escura cercada por dentes de osso.
    for (const lx of [1, 2, 5, 6]) mark(1, layer1, 'head', 'front', lx, 3, 'eye');
    for (let ly = 5; ly <= 7; ly++) for (let lx = 2; lx <= 5; lx++) dark(1, layer1, 'head', 'front', lx, ly);
    for (let lx = 1; lx <= 6; lx++) { bone(1, layer1, 'head', 'front', lx, 4); }
    for (const lx of [1, 6]) for (let ly = 5; ly <= 7; ly++) bone(1, layer1, 'head', 'front', lx, ly);
    for (const lx of [2, 5]) bone(1, layer1, 'head', 'front', lx, 7);
    mark(1, layer1, 'head', 'front', 3, 6, 'vein');
    mark(1, layer1, 'head', 'front', 4, 6, 'vein');
    // Camada externa: tentáculos de casca e pontos de alma.
    for (let i = 0; i < 6; i++) {
      dark(1, layer1, 'headOverlay', 'front', i, i + 1);
      dark(1, layer1, 'headOverlay', 'front', 7 - i, i + 1);
    }
    mark(1, layer1, 'headOverlay', 'front', extraSide < 0 ? 0 : 7, 2, 'vein');
    mark(1, layer1, 'headOverlay', 'top', 3, 3, 'vein');
    mark(1, layer1, 'headOverlay', 'top', 4, 4, 'vein');

    // Peito: costelas claras, núcleo de alma e veias descendo.
    for (let i = 0; i < 5; i++) {
      const ly = 2 + i;
      bone(1, layer1, 'body', 'front', 1, ly);
      bone(1, layer1, 'body', 'front', 6, ly);
      if (i % 2 === 0) { bone(1, layer1, 'body', 'front', 2, ly); bone(1, layer1, 'body', 'front', 5, ly); }
    }
    for (const [lx, ly] of [[3, 3], [4, 3], [2, 4], [3, 4], [4, 4], [5, 4], [3, 5], [4, 5], [3, 6], [4, 6]]) {
      mark(1, layer1, 'body', 'front', lx, ly, 'core');
    }
    for (let ly = 7; ly <= 11; ly++) {
      mark(1, layer1, 'body', 'front', 3, ly, 'vein');
      if (ly % 2 === 1) mark(1, layer1, 'body', 'front', extraSide < 0 ? 2 : 5, ly, 'vein');
    }
    // Costas: coluna de osso com veia de alma.
    for (let ly = 1; ly <= 10; ly += 2) {
      bone(1, layer1, 'body', 'back', 3, ly);
      bone(1, layer1, 'body', 'back', 4, ly);
      mark(1, layer1, 'body', 'back', 3, ly + 1, 'vein');
    }

    // Braços: veia descendo e garras de osso na mão.
    for (let ly = 1; ly <= 10; ly++) mark(1, layer1, 'arm', 'front', ly % 3 === 0 ? 2 : 1, ly, 'vein');
    for (const lx of [0, 2]) bone(1, layer1, 'arm', 'front', lx, 11);
    mark(1, layer1, 'arm', 'front', 1, 11, 'vein');
    for (let ly = 2; ly <= 9; ly += 2) mark(1, layer1, 'arm', 'left', 1, ly, 'vein');

    // Calça (layer 2): veias e tiras rasgadas; botas (layer 1): garras.
    for (let ly = 0; ly <= 8; ly++) {
      mark(2, layer2, 'leg', 'front', ly % 3 === 0 ? 2 : 1, ly, 'vein');
      if (ly % 2 === 0) dark(2, layer2, 'leg', 'front', 3, ly);
    }
    for (let ly = 8; ly <= 11; ly++) mark(1, layer1, 'leg', 'front', 1, ly, 'vein');
    for (const lx of [0, 2]) bone(1, layer1, 'leg', 'front', lx, 11);
    mark(1, layer1, 'leg', 'front', 1, 11, 'vein');
    // Cinto de casca com fivela de alma.
    mark(2, layer2, 'body', 'front', 3, 9, 'core');
    mark(2, layer2, 'body', 'front', 4, 9, 'core');
    bone(2, layer2, 'body', 'front', 2, 9);
    bone(2, layer2, 'body', 'front', 5, 9);

    const icons = base.icons;
    // Ícones ganham olhos/núcleo de alma na fase atual.
    const iconGlow = (icon, points) => {
      for (const [x, y] of points) {
        const [r, g, b] = C.hexToRgb(pulseColor(phase, pulseIntensity, true));
        const i = (y * 16 + x) * 4;
        icon.data[i] = r; icon.data[i + 1] = g; icon.data[i + 2] = b; icon.data[i + 3] = 255;
      }
    };
    iconGlow(icons.helmet, [[5, 6], [10, 6]]);
    iconGlow(icons.chestplate, [[7, 5], [8, 5], [7, 6], [8, 6]]);
    iconGlow(icons.boots, [[4, 11], [11, 11]]);

    return {
      width: C.WIDTH, height: C.HEIGHT,
      layer1, layer2, icons,
      palette: base.palette,
      glowPixels: glow,
      meta: {
        preset: 'simbionteParasita', label: 'Simbionte Parasita — Alma do Warden',
        seed, phase, pulseIntensity,
        note: 'Design original inspirado em referência temática; nenhum pixel da referência foi copiado.'
      }
    };
  }

  function emissiveLayers(classic) {
    const make = layer => {
      const out = C.blankLayer();
      const source = layer === 1 ? classic.layer1 : classic.layer2;
      for (const pixel of classic.glowPixels.filter(p => p.layer === layer)) {
        const i = (pixel.y * C.WIDTH + pixel.x) * 4;
        out[i] = source[i]; out[i + 1] = source[i + 1];
        out[i + 2] = source[i + 2]; out[i + 3] = 255;
      }
      return out;
    };
    return { layer1: make(1), layer2: make(2) };
  }

  function applyPulseToAtlas(design, phase, intensity) {
    const data = new Uint8ClampedArray(design.atlas.data);
    const mask = design.atlas.glowMask || new Uint8Array(design.atlas.width * design.atlas.height);
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i]) continue;
      const [r, g, b] = C.hexToRgb(pulseColor(phase, intensity, mask[i] >= 2));
      data[i * 4] = r; data[i * 4 + 1] = g; data[i * 4 + 2] = b; data[i * 4 + 3] = 255;
    }
    return { width: design.atlas.width, height: design.atlas.height, data, glowMask: mask };
  }

  function emissiveAtlas(design, phase, intensity) {
    const pulsed = applyPulseToAtlas(design, phase, intensity);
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
    return { width, height: height * frames.length, frameWidth: width, frameHeight: height, frames: frames.length, data };
  }

  function pulseFramesAtlas(design, options) {
    const opts = options || {};
    const count = Math.max(2, Math.min(32, opts.frames || 8));
    const frames = [];
    for (let i = 0; i < count; i++) {
      frames.push(applyPulseToAtlas(design, i / count, opts.pulseIntensity).data);
    }
    return frameStrip(frames, design.atlas.width, design.atlas.height);
  }

  function pulseFramesLayers(options) {
    const opts = options || {};
    const count = Math.max(2, Math.min(32, opts.frames || 8));
    const layer1 = [];
    const layer2 = [];
    for (let i = 0; i < count; i++) {
      const classic = generateSymbiontLayers(Object.assign({}, opts, { phase: i / count }));
      layer1.push(classic.layer1);
      layer2.push(classic.layer2);
    }
    return {
      layer1: frameStrip(layer1, C.WIDTH, C.HEIGHT),
      layer2: frameStrip(layer2, C.WIDTH, C.HEIGHT)
    };
  }

  function animationMcmeta(options) {
    const opts = options || {};
    const count = Math.max(2, Math.min(32, opts.frames || 8));
    return {
      animation: {
        frametime: Math.max(1, Math.round(opts.frametime || 4)),
        interpolate: true,
        frames: Array.from({ length: count }, (_, i) => i)
      }
    };
  }

  function flipbookMetadata(options) {
    const opts = options || {};
    const count = Math.max(2, Math.min(32, opts.frames || 8));
    return {
      format: 'vexanium-symbiont-pulse-flipbook',
      version: 1,
      frames: count,
      frameTimeTicks: Math.max(1, Math.round(opts.frametime || 4)),
      interpolate: true,
      cycle: 'ciano → azul profundo → turquesa claro',
      animatedParts: ['núcleo do peito', 'veias de alma', 'olhos'],
      note: 'Base para mod/add-on/emissive. Resource pack Java vanilla não garante animar a layer da armadura; o pulso garantido é o do preview da fábrica.'
    };
  }

  function particleConfig(options) {
    const opts = options || {};
    const effects = A.normalizeEffects(opts.effects, A.ADVANCED_PRESETS.simbionteParasita);
    return {
      format: 'vexanium-symbiont-particles',
      version: 1,
      note: 'Configuração-base para mod/add-on. Partículas/aura não funcionam sozinhas em resource pack Java vanilla.',
      pulse: {
        cycle: ['#25e6cf', '#0b4f9e', '#7ff5e4'],
        speed: effects.pulseSpeed,
        intensity: effects.pulseIntensity,
        parts: ['núcleo do peito', 'veias de alma', 'olhos']
      },
      soulWisps: {
        color: '#25e6cf', coreColor: '#befff6',
        origins: ['núcleo do peito', 'ombros', 'pés', 'capacete'],
        ratePerSecond: Math.round(18 * effects.soulIntensity),
        lifetimeSeconds: [1.6, 3.2],
        upwardSpeed: [0.35, 0.8],
        sway: 0.35,
        intensity: effects.soulIntensity
      },
      blackAura: {
        color: '#020508',
        origins: ['costas', 'ombros', 'pés'],
        ratePerSecond: Math.round(14 * effects.auraIntensity),
        lifetimeSeconds: [2.2, 4.5],
        upwardSpeed: [0.18, 0.45],
        growth: 2.8,
        opacity: 0.34,
        intensity: effects.auraIntensity
      }
    };
  }

  function generateSymbiontArmor(options) {
    const opts = options || {};
    const effects = A.normalizeEffects(opts.effects, A.ADVANCED_PRESETS.simbionteParasita);
    const design = A.generateAdvancedArmor(Object.assign({}, opts, {
      preset: 'simbionteParasita',
      effects
    }));
    const classic = generateSymbiontLayers({
      seed: design.seed,
      phase: effects.phase,
      pulseIntensity: effects.pulseIntensity,
      primary: design.colors.primary,
      secondary: design.colors.secondary
    });
    return {
      design,
      classic,
      emissiveAtlas: emissiveAtlas(design, effects.phase, effects.pulseIntensity),
      emissiveLayers: emissiveLayers(classic),
      particles: particleConfig({ effects }),
      recipe: Object.assign({}, design.recipe, {
        symbiont: {
          label: 'Simbionte Parasita — Alma do Warden',
          reference: 'Inspiração temática apenas; nenhum pixel da imagem de referência foi copiado ou embutido.',
          pulse: particleConfig({ effects }).pulse,
          soulWisps: particleConfig({ effects }).soulWisps,
          blackAura: particleConfig({ effects }).blackAura
        }
      })
    };
  }

  const api = {
    BONE, MAW, PULSE_STOPS,
    pulseColor, generateSymbiontLayers, emissiveLayers,
    applyPulseToAtlas, emissiveAtlas, pulseFramesAtlas, pulseFramesLayers,
    animationMcmeta, flipbookMetadata, particleConfig, generateSymbiontArmor
  };
  global.ArmorSymbiont = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
