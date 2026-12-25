/*
 * Design avançado — armadura volumétrica.
 *
 * Inspiração apenas conceitual: armaduras modulares com placas grossas,
 * ombreiras, mochila/jetpack, núcleo de energia e sensores. Nenhum
 * modelo, textura ou asset do Mekanism/Minecraft é copiado aqui.
 *
 * Limite honesto: resource pack Java vanilla só troca a textura 64×32;
 * ele NÃO cria geometria nova. Espessura real e partes fora da silhueta
 * vanilla vivem neste modelo customizado (Blockbench/Bedrock/mod). Para
 * o pacote Java, generateVanillaSimulation() apenas simula placas,
 * bevel e sombra dentro da textura clássica.
 *
 * Coordenadas iguais às do modelo clássico (pixels Minecraft):
 * x cresce para a esquerda do personagem, y para cima, z para a frente.
 */
(function (global) {
  'use strict';

  const C = typeof module !== 'undefined' && module.exports
    ? require('./armor-core.js')
    : global.ArmorCore;
  const M = typeof module !== 'undefined' && module.exports
    ? require('./model3d.js')
    : global.ArmorModel3D;

  const ATLAS_SIZE = 256;

  const MODULES = Object.freeze({
    pauldrons: 'Ombreiras grandes em camadas',
    jetpack: 'Mochila / jetpack com tanques',
    core: 'Núcleo de energia no peito',
    antennae: 'Antenas e sensores',
    visor: 'Viseira reforçada',
    gauntlets: 'Manoplas volumosas',
    kneePads: 'Joelheiras salientes',
    waistSkirts: 'Saias laterais da cintura',
    reinforcedBoots: 'Botas reforçadas',
    backFins: 'Aletas nas costas'
  });

  const ADVANCED_PRESETS = Object.freeze({
    evangelineMeka: {
      label: 'Evangeline Meka · ASJ NET',
      primary: '#1e40af', secondary: '#0f172a', accent: '#22d3ee',
      style: 'runas', thickness: 1.5,
      modules: ['pauldrons', 'jetpack', 'core', 'antennae', 'visor', 'gauntlets', 'kneePads', 'waistSkirts', 'reinforcedBoots', 'backFins']
    },
    titan: {
      label: 'Titã',
      primary: '#475569', secondary: '#1f2937', accent: '#fb923c',
      style: 'placas', thickness: 2.4,
      modules: ['pauldrons', 'jetpack', 'core', 'visor', 'gauntlets', 'kneePads', 'waistSkirts', 'reinforcedBoots']
    },
    recon: {
      label: 'Recon',
      primary: '#0f766e', secondary: '#111827', accent: '#a3e635',
      style: 'listras', thickness: 0.9,
      modules: ['core', 'antennae', 'visor', 'kneePads', 'reinforcedBoots', 'backFins']
    },
    paladinTech: {
      label: 'Paladino Tech',
      primary: '#e5e7eb', secondary: '#334155', accent: '#facc15',
      style: 'placas', thickness: 1.7,
      modules: ['pauldrons', 'core', 'visor', 'gauntlets', 'kneePads', 'waistSkirts', 'reinforcedBoots', 'backFins']
    }
  });

  function clampThickness(value) {
    const n = Number(value == null ? 1.5 : value);
    if (!Number.isFinite(n)) return 1.5;
    return Math.max(0.5, Math.min(3, Math.round(n * 4) / 4));
  }

  function normalizeModules(modules, preset) {
    const source = Array.isArray(modules) ? modules : (preset ? preset.modules : []);
    const out = {};
    for (const key of Object.keys(MODULES)) out[key] = source.includes(key);
    return out;
  }

  function noise(seed, x, y, salt) {
    let h = C.hashSeed(seed) ^ Math.imul(x + 1, 374761393) ^
      Math.imul(y + 1, 668265263) ^ Math.imul(salt + 1, 2246822519);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function cuboidBounds(cuboid) {
    const [cx, cy, cz] = cuboid.center;
    const [w, h, d] = cuboid.size;
    return {
      min: [cx - w / 2, cy - h / 2, cz - d / 2],
      max: [cx + w / 2, cy + h / 2, cz + d / 2],
      size: cuboid.size.slice()
    };
  }

  function uvFootprint(size) {
    const w = Math.max(1, Math.ceil(size[0]));
    const h = Math.max(1, Math.ceil(size[1]));
    const d = Math.max(1, Math.ceil(size[2]));
    return { w, h, d, width: 2 * d + 2 * w, height: d + h };
  }

  function faceRects(cuboid) {
    const { w, h, d } = uvFootprint(cuboid.size);
    const u = cuboid.uv[0], v = cuboid.uv[1];
    return {
      top:    { x: u + d,         y: v,     w, h: d },
      bottom: { x: u + d + w,     y: v,     w, h: d },
      right:  { x: u,             y: v + d, w: d, h },
      front:  { x: u + d,         y: v + d, w, h },
      left:   { x: u + d + w,     y: v + d, w: d, h },
      back:   { x: u + 2 * d + w, y: v + d, w, h }
    };
  }

  function packAtlas(cuboids) {
    const order = cuboids.map((cuboid, index) => ({ cuboid, index, fp: uvFootprint(cuboid.size) }))
      .sort((a, b) => b.fp.height - a.fp.height || a.index - b.index);
    let x = 0, y = 0, shelfHeight = 0;
    for (const item of order) {
      if (item.fp.width > ATLAS_SIZE || item.fp.height > ATLAS_SIZE) {
        throw new Error('Cuboide maior que o atlas: ' + item.cuboid.id);
      }
      if (x + item.fp.width > ATLAS_SIZE) {
        x = 0;
        y += shelfHeight;
        shelfHeight = 0;
      }
      if (y + item.fp.height > ATLAS_SIZE) {
        throw new Error('Atlas 256×256 insuficiente para o modelo avançado.');
      }
      item.cuboid.uv = [x, y];
      x += item.fp.width;
      shelfHeight = Math.max(shelfHeight, item.fp.height);
    }
    return { width: ATLAS_SIZE, height: ATLAS_SIZE, usedHeight: y + shelfHeight };
  }

  function buildCuboids(options) {
    const opts = options || {};
    const preset = ADVANCED_PRESETS[opts.preset] || ADVANCED_PRESETS.evangelineMeka;
    const thickness = clampThickness(opts.thickness == null ? preset.thickness : opts.thickness);
    const modules = normalizeModules(opts.modules, preset);
    const seed = opts.seed == null || opts.seed === '' ? 'vexanium-meka-1' : String(opts.seed);
    const rng = C.rngFromSeed(seed + ':advanced');
    const jitter = () => Math.round((rng() - 0.5) * 2) / 2; // -0,5 / 0 / +0,5 determinístico
    const t = thickness;
    const cuboids = [];
    const add = (id, label, group, center, size, role, moduleKey) => {
      cuboids.push({
        id, label, group, center, size, role: role || 'primary',
        module: moduleKey || null, uv: [0, 0]
      });
    };
    const sides = [
      { key: 'Right', label: 'direito', sign: -1 },
      { key: 'Left', label: 'esquerdo', sign: 1 }
    ];

    // Corpo base neutro: referência de escala sob a armadura.
    add('base_head', 'Cabeça base', 'corpo', [0, 28, 0], [8, 8, 8], 'skin');
    add('base_body', 'Tronco base', 'corpo', [0, 18, 0], [8, 12, 4], 'body');
    for (const s of sides) {
      add('base_arm_' + s.key.toLowerCase(), 'Braço ' + s.label + ' base', 'corpo', [s.sign * 6, 18, 0], [4, 12, 4], 'skin');
      add('base_leg_' + s.key.toLowerCase(), 'Perna ' + s.label + 'a base', 'corpo', [s.sign * 2, 6, 0], [4, 12, 4], 'body');
    }

    // Cascos principais com espessura real (inflate vira dimensão).
    add('helmet_shell', 'Capacete volumétrico', 'capacete', [0, 28, 0], [8 + 2 * t, 8 + 2 * t, 8 + 2 * t], 'primary');
    add('helmet_crown_plate', 'Placa superior do capacete', 'capacete', [0, 32 + t + 0.5, 0], [6 + t, 1, 6 + t], 'secondary');
    add('helmet_chin_guard', 'Proteção de queixo', 'capacete', [0, 24.2, 4 + t], [6, 2.2, 1.2], 'secondary');
    add('chest_shell', 'Peitoral volumétrico', 'peitoral', [0, 18.5, 0], [8 + 2 * t, 11, 4 + 2 * t], 'primary');
    add('abdomen_shell', 'Abdômen segmentado', 'peitoral', [0, 12.7, 0], [7 + 1.5 * t, 3.4, 3.6 + 1.5 * t], 'secondary');
    add('pelvis_shell', 'Cintura volumétrica', 'cintura', [0, 10.8, 0], [8 + 1.6 * t, 3, 4 + 1.6 * t], 'secondary');

    // Placas sobrepostas em degraus: frente, costas e laterais.
    for (let i = 0; i < 3; i++) {
      const y = 21.5 - i * 3.1;
      const w = 7.6 - i * 0.7 + jitter() * 0.4;
      add('chest_front_plate_' + i, 'Placa frontal ' + (i + 1), 'peitoral',
        [0, y, 2 + t + 0.55 + i * 0.18], [w, 2.5, 1.1], i === 1 ? 'secondary' : 'primary');
      add('chest_back_plate_' + i, 'Placa das costas ' + (i + 1), 'peitoral',
        [0, y, -2 - t - 0.55 - i * 0.18], [w, 2.5, 1.1], i === 1 ? 'primary' : 'secondary');
    }
    for (const s of sides) {
      add('chest_side_plate_' + s.key.toLowerCase(), 'Placa lateral ' + s.label, 'peitoral',
        [s.sign * (4 + t + 0.45), 18.5, 0], [0.9, 8.5, 4.6], 'secondary');
      add('arm_shell_' + s.key.toLowerCase(), 'Braço volumétrico ' + s.label, 'bracos',
        [s.sign * 6, 18, 0], [4 + 2 * t, 12, 4 + 2 * t], 'primary');
      add('forearm_plate_' + s.key.toLowerCase(), 'Placa do antebraço ' + s.label, 'bracos',
        [s.sign * (6 + 2 + t + 0.35), 15, 0], [0.8, 6.5, 4.4], 'secondary');
      add('leg_shell_' + s.key.toLowerCase(), 'Perna volumétrica ' + s.label, 'pernas',
        [s.sign * 2, 6, 0], [4 + 1.7 * t, 12, 4 + 1.7 * t], 'primary');
      add('thigh_plate_' + s.key.toLowerCase(), 'Placa da coxa ' + s.label, 'pernas',
        [s.sign * 2, 8.8, 2 + 0.85 * t + 0.45], [4.4, 4.6, 0.9], 'secondary');
      add('shin_plate_' + s.key.toLowerCase(), 'Placa da canela ' + s.label, 'pernas',
        [s.sign * 2, 3.2, 2 + 0.85 * t + 0.5], [4.6, 5.2, 1], 'primary');
      add('boot_base_' + s.key.toLowerCase(), 'Bota ' + s.label, 'botas',
        [s.sign * 2, 1.1, 0.7], [4.8 + t, 2.2, 6.4 + t], 'secondary');
    }

    if (modules.pauldrons) {
      for (const s of sides) {
        for (let i = 0; i < 3; i++) {
          add('pauldron_' + s.key.toLowerCase() + '_' + i,
            'Ombreira ' + s.label + ' camada ' + (i + 1), 'modulos',
            [s.sign * (7.2 + i * 1.15), 24.6 - i * 1.55, 0],
            [6.8 - i * 0.8 + t * 0.5, 2.2, 7.2 - i * 0.7], i === 1 ? 'secondary' : 'primary', 'pauldrons');
        }
        add('pauldron_light_' + s.key.toLowerCase(), 'Luz da ombreira ' + s.label, 'modulos',
          [s.sign * 9.8, 25.2, 3.2], [1.4, 1, 0.7], 'accent', 'pauldrons');
      }
    }

    if (modules.jetpack) {
      add('jetpack_body', 'Mochila / jetpack', 'modulos', [0, 19, -5.2 - t], [8.5, 10.5, 3.2], 'primary', 'jetpack');
      add('jetpack_back_panel', 'Painel traseiro do jetpack', 'modulos', [0, 19.4, -7 - t], [4.8, 7.6, 0.7], 'secondary', 'jetpack');
      add('jetpack_core_light', 'Luz central do jetpack', 'modulos', [0, 20.2, -7.6 - t], [1.8, 3.8, 0.5], 'accent', 'jetpack');
      add('jetpack_top', 'Topo do jetpack', 'modulos', [0, 24.8, -5.2 - t], [7, 1.6, 3.8], 'primary', 'jetpack');
      for (const s of sides) {
        add('jetpack_tank_' + s.key.toLowerCase(), 'Tanque ' + s.label, 'modulos',
          [s.sign * 3.1, 19.2, -7.3 - t], [2.5, 8.5, 2.5], 'primary', 'jetpack');
        add('jetpack_nozzle_' + s.key.toLowerCase(), 'Bocal ' + s.label, 'modulos',
          [s.sign * 3.1, 13.4, -7.3 - t], [3.1, 2.4, 3.1], 'dark', 'jetpack');
        add('jetpack_light_' + s.key.toLowerCase(), 'Luz do jetpack ' + s.label, 'modulos',
          [s.sign * 3.1, 22.8, -8.8 - t], [1.5, 1.2, 0.5], 'accent', 'jetpack');
      }
    }

    if (modules.core) {
      add('core_housing', 'Carcaça do núcleo', 'modulos', [0, 19.4, 3.2 + t], [4.6, 4.6, 1.2], 'dark', 'core');
      add('core_crystal', 'Núcleo de energia', 'modulos', [0, 19.4, 4 + t], [2.7, 2.7, 1.1], 'accent', 'core');
      add('core_crystal_inner', 'Centro do núcleo', 'modulos', [0, 19.4, 4.7 + t], [1.3, 1.3, 0.8], 'accentLight', 'core');
      add('core_conduit_top', 'Condutor superior do núcleo', 'modulos', [0, 22.4, 3.1 + t], [1, 2, 0.7], 'accent', 'core');
      add('core_conduit_bottom', 'Condutor inferior do núcleo', 'modulos', [0, 16.4, 3.1 + t], [1, 2, 0.7], 'accent', 'core');
    }

    if (modules.antennae) {
      for (const s of sides) {
        const h = 6.5 + Math.max(0, jitter()) + (s.sign > 0 ? 1 : 0);
        add('antenna_' + s.key.toLowerCase(), 'Antena ' + s.label, 'modulos',
          [s.sign * (4.6 + t * 0.4), 32 + t + h / 2, -1.5], [0.55, h, 0.55], 'dark', 'antennae');
        add('antenna_tip_' + s.key.toLowerCase(), 'Sensor da antena ' + s.label, 'modulos',
          [s.sign * (4.6 + t * 0.4), 32 + t + h + 0.45, -1.5], [1.15, 0.9, 1.15], 'accent', 'antennae');
        add('ear_sensor_' + s.key.toLowerCase(), 'Sensor lateral ' + s.label, 'modulos',
          [s.sign * (4.7 + t), 28.8, 0], [1, 3.2, 3.4], 'secondary', 'antennae');
      }
    }

    if (modules.visor) {
      add('visor_brow', 'Viseira reforçada', 'modulos', [0, 29.6, 4.4 + t], [8.6, 1.7, 1.3], 'dark', 'visor');
      add('visor_glass', 'Vidro da viseira', 'modulos', [0, 28.2, 4.35 + t], [7.2, 1.5, 0.8], 'accent', 'visor');
      for (const s of sides) {
        add('visor_guard_' + s.key.toLowerCase(), 'Guarda da viseira ' + s.label, 'modulos',
          [s.sign * (4.5 + t), 28.6, 2.8], [1, 3.6, 3.8], 'secondary', 'visor');
      }
    }

    if (modules.gauntlets) {
      for (const s of sides) {
        add('gauntlet_' + s.key.toLowerCase(), 'Manopla ' + s.label, 'modulos',
          [s.sign * 6, 11.4, 0.3], [5.8 + t, 4.8, 5.8 + t], 'secondary', 'gauntlets');
        add('gauntlet_knuckles_' + s.key.toLowerCase(), 'Nós da manopla ' + s.label, 'modulos',
          [s.sign * 6, 10.2, 3.2 + t * 0.5], [5.2, 1.6, 1.2], 'primary', 'gauntlets');
        add('gauntlet_light_' + s.key.toLowerCase(), 'Luz da manopla ' + s.label, 'modulos',
          [s.sign * (8.8 + t * 0.5), 12.2, 0], [0.6, 1.4, 2.2], 'accent', 'gauntlets');
      }
    }

    if (modules.kneePads) {
      for (const s of sides) {
        add('knee_pad_' + s.key.toLowerCase(), 'Joelheira ' + s.label, 'modulos',
          [s.sign * 2, 6.1, 3.1 + t], [4.9, 3.6, 1.5], 'secondary', 'kneePads');
        add('knee_core_' + s.key.toLowerCase(), 'Centro da joelheira ' + s.label, 'modulos',
          [s.sign * 2, 6.1, 4 + t], [1.7, 1.7, 0.8], 'accent', 'kneePads');
      }
    }

    if (modules.waistSkirts) {
      for (const s of sides) {
        for (let i = 0; i < 3; i++) {
          add('waist_skirt_' + s.key.toLowerCase() + '_' + i,
            'Saia lateral ' + s.label + ' placa ' + (i + 1), 'modulos',
            [s.sign * (5.1 + i * 0.75), 9.4 - i * 2.05, 0],
            [1.15, 3.4, 6.4 - i * 0.55], i === 1 ? 'primary' : 'secondary', 'waistSkirts');
        }
      }
      add('waist_skirt_front', 'Placa frontal da cintura', 'modulos', [0, 8.8, 3.2 + t * 0.5], [5.4, 4.4, 1], 'primary', 'waistSkirts');
      add('waist_skirt_back', 'Placa traseira da cintura', 'modulos', [0, 8.8, -3.2 - t * 0.5], [5.4, 4.4, 1], 'secondary', 'waistSkirts');
    }

    if (modules.reinforcedBoots) {
      for (const s of sides) {
        add('boot_toe_' + s.key.toLowerCase(), 'Biqueira reforçada ' + s.label, 'modulos',
          [s.sign * 2, 1.25, 4.4 + t * 0.4], [5.4, 2.5, 2.4], 'primary', 'reinforcedBoots');
        add('boot_heel_' + s.key.toLowerCase(), 'Calcanhar reforçado ' + s.label, 'modulos',
          [s.sign * 2, 1.1, -3.4], [5.2, 2.2, 1.8], 'dark', 'reinforcedBoots');
        add('boot_fin_' + s.key.toLowerCase(), 'Aleta da bota ' + s.label, 'modulos',
          [s.sign * (5 + t * 0.4), 3.4, -1.6], [0.75, 4.6, 3.4], 'secondary', 'reinforcedBoots');
        add('boot_light_' + s.key.toLowerCase(), 'Luz da bota ' + s.label, 'modulos',
          [s.sign * 2, 2.15, 5.8 + t * 0.4], [2.4, 0.8, 0.5], 'accent', 'reinforcedBoots');
      }
    }

    if (modules.backFins) {
      for (const s of sides) {
        const h = 11 + Math.max(0, jitter() * 2);
        add('back_fin_' + s.key.toLowerCase(), 'Aleta das costas ' + s.label, 'modulos',
          [s.sign * (5.4 + t * 0.4), 23.5, -4.6 - t * 0.4], [0.85, h, 4.8], 'primary', 'backFins');
        add('back_fin_edge_' + s.key.toLowerCase(), 'Borda luminosa da aleta ' + s.label, 'modulos',
          [s.sign * (5.4 + t * 0.4), 23.5 + h / 2 - 0.6, -6.9 - t * 0.4], [0.95, 1.2, 0.7], 'accent', 'backFins');
      }
    }

    return { cuboids, thickness, modules, seed, preset };
  }

  function roleColor(role, pal) {
    return {
      primary: pal.primary,
      secondary: pal.secondary,
      accent: pal.accent,
      accentLight: pal.accentLight,
      dark: pal.dark,
      light: pal.light,
      skin: '#c8a07a',
      body: '#334155'
    }[role] || pal.primary;
  }

  function setAtlasPixel(data, x, y, hex) {
    if (x < 0 || y < 0 || x >= ATLAS_SIZE || y >= ATLAS_SIZE) return;
    const [r, g, b] = C.hexToRgb(hex);
    const i = (y * ATLAS_SIZE + x) * 4;
    data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
  }

  function paintAtlas(cuboids, pal, seed) {
    const data = new Uint8ClampedArray(ATLAS_SIZE * ATLAS_SIZE * 4);
    cuboids.forEach((cuboid, cuboidIndex) => {
      const base = roleColor(cuboid.role, pal);
      const rects = faceRects(cuboid);
      for (const [face, rect] of Object.entries(rects)) {
        for (let ly = 0; ly < rect.h; ly++) {
          for (let lx = 0; lx < rect.w; lx++) {
            const edgeX = lx === 0 || lx === rect.w - 1;
            const edgeY = ly === 0 || ly === rect.h - 1;
            const seam = (lx % 4 === 3 && rect.w > 5) || (ly % 4 === 3 && rect.h > 5);
            const rivet = rect.w > 3 && rect.h > 3 &&
              ((lx === 1 && ly === 1) || (lx === rect.w - 2 && ly === 1) ||
               (lx === 1 && ly === rect.h - 2) || (lx === rect.w - 2 && ly === rect.h - 2));
            const lightStrip = cuboid.role !== 'accent' && cuboid.role !== 'accentLight' &&
              face === 'front' && rect.w >= 5 && rect.h >= 5 &&
              ly === Math.floor(rect.h / 2) && lx > 1 && lx < rect.w - 2 &&
              noise(seed, cuboidIndex, lx, 91) < 0.42;
            let color = base;
            if (face === 'top') color = C.shade(base, 0.16);
            if (face === 'bottom') color = C.shade(base, -0.38);
            if (face === 'back') color = C.shade(base, -0.14);
            if (face === 'right') color = C.shade(base, -0.08);
            if (noise(seed, rect.x + lx, rect.y + ly, cuboidIndex + 3) < 0.10) {
              color = C.shade(color, -0.13);
            }
            if (seam) color = C.shade(base, -0.34);
            if (edgeY && ly === 0) color = C.shade(base, 0.34);       // bevel superior
            else if (edgeY) color = C.shade(base, -0.42);             // sombra inferior
            else if (edgeX && lx === 0) color = C.shade(base, 0.20);  // bevel lateral
            else if (edgeX) color = C.shade(base, -0.28);
            if (rivet) color = pal.accentLight;
            if (lightStrip) color = pal.accent;
            setAtlasPixel(data, rect.x + lx, rect.y + ly, color);
          }
        }
      }
    });
    return { width: ATLAS_SIZE, height: ATLAS_SIZE, data };
  }

  function designBounds(cuboids) {
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (const cuboid of cuboids) {
      const b = cuboidBounds(cuboid);
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], b.min[i]);
        max[i] = Math.max(max[i], b.max[i]);
      }
    }
    return { min, max, size: max.map((v, i) => v - min[i]) };
  }

  function generateAdvancedArmor(options) {
    const opts = options || {};
    const presetKey = ADVANCED_PRESETS[opts.preset] ? opts.preset : 'evangelineMeka';
    const preset = ADVANCED_PRESETS[presetKey];
    const primary = opts.primary || preset.primary;
    const secondary = opts.secondary || preset.secondary;
    const accent = opts.accent || preset.accent;
    const style = C.STYLES[opts.style] ? opts.style : preset.style;
    const built = buildCuboids(Object.assign({}, opts, { preset: presetKey }));
    const atlasInfo = packAtlas(built.cuboids);
    const pal = C.paletteFor(primary, secondary, accent);
    const atlas = paintAtlas(built.cuboids, pal, built.seed);
    const bounds = designBounds(built.cuboids);
    const recipe = {
      format: 'vexanium-advanced-armor',
      version: 1,
      name: opts.name || preset.label,
      preset: presetKey,
      thickness: built.thickness,
      modules: Object.keys(MODULES).filter(key => built.modules[key]),
      colors: { primary, secondary, accent },
      style,
      seed: built.seed,
      atlas: { width: atlas.width, height: atlas.height },
      cuboidCount: built.cuboids.length,
      bounds,
      note: 'Modelo customizado. Resource pack Java vanilla não cria esta geometria; use Blockbench, Bedrock geometry ou mod/GeckoLib.'
    };
    return {
      preset: presetKey,
      presetLabel: preset.label,
      thickness: built.thickness,
      modules: built.modules,
      colors: { primary, secondary, accent },
      style,
      seed: built.seed,
      palette: pal,
      cuboids: built.cuboids,
      atlas,
      atlasInfo,
      bounds,
      recipe
    };
  }

  function faceVertices(cuboid, face) {
    const { min, max } = cuboidBounds(cuboid);
    const [x0, y0, z0] = min;
    const [x1, y1, z1] = max;
    switch (face) {
      case 'front': return [[x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1]];
      case 'back': return [[x1, y1, z0], [x0, y1, z0], [x0, y0, z0], [x1, y0, z0]];
      case 'right': return [[x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [x0, y0, z0]];
      case 'left': return [[x1, y1, z1], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1]];
      case 'top': return [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
      case 'bottom': return [[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]];
      default: throw new Error('Face desconhecida: ' + face);
    }
  }

  function sampleAtlas(atlas, rect, s, t) {
    const tx = rect.x + Math.min(rect.w - 1, Math.max(0, Math.floor(s * rect.w)));
    const ty = rect.y + Math.min(rect.h - 1, Math.max(0, Math.floor(t * rect.h)));
    const i = (ty * atlas.width + tx) * 4;
    return [atlas.data[i], atlas.data[i + 1], atlas.data[i + 2], atlas.data[i + 3]];
  }

  function renderAdvanced(design, options) {
    const opts = options || {};
    const width = opts.width || 420;
    const height = opts.height || 500;
    const yaw = opts.yaw || 0;
    const pitch = opts.pitch == null ? 0.12 : opts.pitch;
    const zoom = opts.zoom || 1;
    const shade = opts.shade !== false;
    const background = opts.background || [10, 19, 34, 255];
    const data = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i++) {
      data[i * 4] = background[0]; data[i * 4 + 1] = background[1];
      data[i * 4 + 2] = background[2]; data[i * 4 + 3] = background[3];
    }
    const depth = new Float32Array(width * height).fill(-Infinity);
    const scale = Math.min(width / 36, height / 52) * zoom;
    const cx = width / 2;
    const cy = height / 2 + 21 * scale;
    const project = p => {
      const [x, y, z] = M.rotatePoint(p, yaw, pitch);
      return [cx + x * scale, cy - y * scale, z];
    };

    for (const cuboid of design.cuboids) {
      const rects = faceRects(cuboid);
      for (const face of Object.keys(M.FACE_NORMALS)) {
        const normal = M.rotatePoint(M.FACE_NORMALS[face], yaw, pitch);
        if (normal[2] <= 0.001) continue;
        const pts = faceVertices(cuboid, face).map(project);
        const st = [[0, 0], [1, 0], [1, 1], [0, 1]];
        const factor = shade ? M.FACE_SHADE[face] : 1;
        for (const tri of [[0, 1, 2], [0, 2, 3]]) {
          const [a, b, c] = tri.map(i => pts[i]);
          const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
          if (Math.abs(area) < 1e-9) continue;
          const minX = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
          const maxX = Math.min(width - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
          const minY = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])));
          const maxY = Math.min(height - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
          for (let py = minY; py <= maxY; py++) {
            for (let px = minX; px <= maxX; px++) {
              const x = px + 0.5, y = py + 0.5;
              const w0 = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / area;
              const w1 = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / area;
              const w2 = 1 - w0 - w1;
              if (w0 < -0.001 || w1 < -0.001 || w2 < -0.001) continue;
              const z = w0 * a[2] + w1 * b[2] + w2 * c[2];
              const idx = py * width + px;
              if (z <= depth[idx]) continue;
              const s = w0 * st[tri[0]][0] + w1 * st[tri[1]][0] + w2 * st[tri[2]][0];
              const t = w0 * st[tri[0]][1] + w1 * st[tri[1]][1] + w2 * st[tri[2]][1];
              const [r, g, bl, alpha] = sampleAtlas(design.atlas, rects[face], s, t);
              if (alpha < 128) continue;
              depth[idx] = z;
              data[idx * 4] = Math.min(255, r * factor);
              data[idx * 4 + 1] = Math.min(255, g * factor);
              data[idx * 4 + 2] = Math.min(255, bl * factor);
              data[idx * 4 + 3] = 255;
            }
          }
        }
      }
    }
    return { width, height, data };
  }

  /*
   * Versão vanilla honesta: continua 64×32 e só simula volume com
   * placas, bevel, costuras e sombras. Não cria ombreira/jetpack fora
   * da silhueta porque o resource pack Java não muda a geometria.
   */
  function generateVanillaSimulation(options) {
    const opts = options || {};
    const design = opts.design || generateAdvancedArmor(opts);
    const classic = C.generateArmor({
      preset: opts.classicPreset || 'asj',
      primary: design.colors.primary,
      secondary: design.colors.secondary,
      accent: design.colors.accent,
      style: design.style,
      seed: design.seed
    });
    const pal = design.palette;
    const simulate = (source, layer) => {
      const out = source.slice();
      const mask = C.usedMask(layer);
      for (let y = 0; y < C.HEIGHT; y++) {
        for (let x = 0; x < C.WIDTH; x++) {
          const i = y * C.WIDTH + x;
          if (!mask[i] || source[i * 4 + 3] < 24) continue;
          const face = C.faceAt(x, y);
          if (!face) continue;
          const lx = x - face.x, ly = y - face.y;
          const current = C.rgbToHex(source[i * 4], source[i * 4 + 1], source[i * 4 + 2]);
          let color = current;
          if (ly === 0) color = C.shade(current, 0.38);
          else if (ly === face.h - 1) color = C.shade(current, -0.42);
          else if (lx === 0) color = C.shade(current, 0.22);
          else if (lx === face.w - 1) color = C.shade(current, -0.30);
          else if (ly % 3 === 2) color = C.shade(current, -0.26); // degrau entre placas
          else if (ly % 3 === 0) color = C.shade(current, 0.16);
          if ((lx === 1 || lx === face.w - 2) && ly % 3 === 1) color = pal.accentLight; // rebite
          if (face.box === 'body' && face.face === 'front' && design.modules.core &&
              lx >= 3 && lx <= 4 && ly >= 4 && ly <= 5) color = pal.accent;
          if (face.box === 'head' && face.face === 'front' && design.modules.visor &&
              ly === 3 && lx >= 1 && lx <= 6) color = pal.accent;
          if (face.box === 'arm' && ly <= 2 && design.modules.pauldrons) {
            color = ly === 0 ? pal.light : pal.secondary;
          }
          const [r, g, b] = C.hexToRgb(color);
          out[i * 4] = r; out[i * 4 + 1] = g; out[i * 4 + 2] = b; out[i * 4 + 3] = 255;
        }
      }
      return out;
    };
    return {
      width: C.WIDTH,
      height: C.HEIGHT,
      layer1: simulate(classic.layer1, 1),
      layer2: simulate(classic.layer2, 2),
      icons: classic.icons,
      palette: pal,
      meta: Object.assign({}, classic.meta, {
        advancedPreset: design.preset,
        thickness: design.thickness,
        modules: Object.keys(MODULES).filter(key => design.modules[key]),
        simulation: 'Espessura simulada em textura vanilla 64×32; geometria real exige modelo customizado.'
      })
    };
  }

  function deterministicUuid(text) {
    const parts = [];
    for (let i = 0; i < 4; i++) {
      let h = C.hashSeed(text + ':' + i);
      h ^= h >>> 16;
      parts.push(h.toString(16).padStart(8, '0'));
    }
    return parts[0] + '-' + parts[1].slice(0, 4) + '-4' + parts[1].slice(5, 8) +
      '-a' + parts[2].slice(1, 4) + '-' + parts[2].slice(4) + parts[3].slice(0, 8);
  }

  function exportBlockbench(design, textureName) {
    const elements = design.cuboids.map(cuboid => {
      const b = cuboidBounds(cuboid);
      const rects = faceRects(cuboid);
      const uv = rect => [rect.x, rect.y, rect.x + rect.w, rect.y + rect.h];
      return {
        name: cuboid.id,
        box_uv: true,
        rescale: false,
        locked: false,
        render_order: 'default',
        allow_mirror_modeling: true,
        from: b.min,
        to: b.max,
        autouv: 0,
        color: cuboid.role === 'accent' ? 4 : cuboid.role === 'secondary' ? 1 : 0,
        origin: cuboid.center,
        uv_offset: cuboid.uv,
        faces: {
          north: { uv: uv(rects.back), texture: 0 },
          east: { uv: uv(rects.left), texture: 0 },
          south: { uv: uv(rects.front), texture: 0 },
          west: { uv: uv(rects.right), texture: 0 },
          up: { uv: uv(rects.top), texture: 0 },
          down: { uv: uv(rects.bottom), texture: 0 }
        },
        type: 'cube',
        uuid: deterministicUuid('element:' + cuboid.id + ':' + design.seed)
      };
    });
    const groups = [...new Set(design.cuboids.map(c => c.group))];
    const outliner = groups.map(group => ({
      name: group,
      origin: [0, 0, 0],
      bedrock_binding: '',
      color: 0,
      uuid: deterministicUuid('group:' + group + ':' + design.seed),
      export: true,
      mirror_uv: false,
      isOpen: true,
      locked: false,
      visibility: true,
      autouv: 0,
      selected: false,
      children: design.cuboids.filter(c => c.group === group)
        .map(c => deterministicUuid('element:' + c.id + ':' + design.seed))
    }));
    return {
      meta: { format_version: '4.10', model_format: 'generic', box_uv: true },
      name: 'vexanium_armadura_volumetrica',
      model_identifier: 'vexanium_advanced_armor',
      parent: '',
      ambientocclusion: true,
      front_gui_light: false,
      visible_box: [2, 3, 2],
      variable_placeholders: '',
      resolution: { width: design.atlas.width, height: design.atlas.height },
      elements,
      outliner,
      textures: [{
        path: '',
        name: textureName || 'vexanium_armadura_volumetrica_atlas.png',
        folder: '',
        namespace: '',
        id: '0',
        group: '',
        width: design.atlas.width,
        height: design.atlas.height,
        uv_width: design.atlas.width,
        uv_height: design.atlas.height,
        particle: false,
        render_mode: 'default',
        render_sides: 'auto',
        frame_time: 1,
        frame_order_type: 'loop',
        frame_order: '',
        frame_interpolate: false,
        visible: true,
        mode: 'bitmap',
        saved: true,
        uuid: deterministicUuid('texture:' + design.seed),
        relative_path: textureName || 'vexanium_armadura_volumetrica_atlas.png'
      }]
    };
  }

  function exportBedrockGeometry(design, identifier) {
    const groups = [...new Set(design.cuboids.map(c => c.group))];
    const bones = [{ name: 'root', pivot: [0, 0, 0] }];
    for (const group of groups) {
      bones.push({
        name: group,
        parent: 'root',
        pivot: [0, 0, 0],
        cubes: design.cuboids.filter(c => c.group === group).map(cuboid => {
          const b = cuboidBounds(cuboid);
          return {
            origin: b.min,
            size: cuboid.size,
            uv: cuboid.uv
          };
        })
      });
    }
    return {
      format_version: '1.12.0',
      'minecraft:geometry': [{
        description: {
          identifier: identifier || 'geometry.vexanium_advanced_armor',
          texture_width: design.atlas.width,
          texture_height: design.atlas.height,
          visible_bounds_width: 4,
          visible_bounds_height: 4,
          visible_bounds_offset: [0, 1.5, 0]
        },
        bones
      }]
    };
  }

  function exportGeckoLibGeometry(design) {
    // GeckoLib usa a mesma família de geometria Bedrock 1.12.0.
    // Isto é uma base estrutural para mod; animações, item/armor layer
    // e registro no mod ainda precisam ser ligados no projeto Java.
    return exportBedrockGeometry(design, 'geometry.vexanium_advanced_armor_geckolib');
  }

  const api = {
    ATLAS_SIZE, MODULES, ADVANCED_PRESETS,
    clampThickness, normalizeModules, cuboidBounds, uvFootprint, faceRects,
    packAtlas, buildCuboids, paintAtlas, designBounds, generateAdvancedArmor,
    faceVertices, renderAdvanced, generateVanillaSimulation,
    exportBlockbench, exportBedrockGeometry, exportGeckoLibGeometry
  };
  global.ArmorAdvanced = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
