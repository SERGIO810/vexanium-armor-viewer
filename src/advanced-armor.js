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
  const SC = typeof module !== 'undefined' && module.exports
    ? require('./minecraft-scale.js')
    : global.ArmorScale;
  const CL = typeof module !== 'undefined' && module.exports
    ? require('./classes-cape.js')
    : global.ArmorClasses;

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
    backFins: 'Aletas nas costas',
    maw: 'Boca / maw com dentes de osso',
    ribcage: 'Costelas claras e núcleo de alma',
    tentacles: 'Tentáculos nas costas e ombros',
    soulVeins: 'Veias de alma luminosas',
    clawBoots: 'Botas com garras',
    tornSkirts: 'Saias rasgadas de casca'
  });

  // Cada preset volumétrico tem dono: a biblioteca da sua classe.
  const PRESET_OWNERS = Object.freeze({
    simbionteParasita: 'simbionte', evangelineMeka: 'evangeline',
    titan: 'ciborgue', recon: 'ciborgue', paladinTech: 'ciborgue'
  });
  const ADVANCED_PRESETS = Object.freeze({
    simbionteParasita: {
      label: '★ Simbionte Parasita — Alma do Warden',
      primary: '#052a33', secondary: '#020a0e', accent: '#25e6cf',
      style: 'simbionte', thickness: 1.25,
      modules: ['pauldrons', 'core', 'gauntlets', 'kneePads', 'waistSkirts',
        'reinforcedBoots', 'backFins', 'maw', 'ribcage', 'tentacles',
        'soulVeins', 'clawBoots', 'tornSkirts'],
      effects: { theme: 'magico', pulseSpeed: 1, pulseIntensity: 1, auraIntensity: 0.85, soulIntensity: 0.9 }
    },
    evangelineMeka: {
      label: 'Evangeline ASJ NET (tecnológica)',
      primary: '#1e40af', secondary: '#0f172a', accent: '#22d3ee',
      style: 'runas', thickness: 1.25,
      modules: ['pauldrons', 'jetpack', 'core', 'visor', 'gauntlets', 'kneePads', 'waistSkirts', 'reinforcedBoots']
    },
    titan: {
      label: 'Titã',
      primary: '#475569', secondary: '#1f2937', accent: '#fb923c',
      style: 'placas', thickness: 2,
      modules: ['pauldrons', 'jetpack', 'core', 'visor', 'gauntlets', 'kneePads', 'waistSkirts', 'reinforcedBoots']
    },
    recon: {
      label: 'Recon',
      primary: '#0f766e', secondary: '#111827', accent: '#a3e635',
      style: 'listras', thickness: 0.75,
      modules: ['core', 'antennae', 'visor', 'kneePads', 'reinforcedBoots', 'backFins']
    },
    paladinTech: {
      label: 'Paladino Tech',
      primary: '#e5e7eb', secondary: '#334155', accent: '#facc15',
      style: 'placas', thickness: 1.5,
      modules: ['pauldrons', 'core', 'visor', 'gauntlets', 'kneePads', 'waistSkirts', 'reinforcedBoots', 'backFins']
    }
  });

  // Espessura em px Minecraft sobre o corpo vanilla. O teto de 2,5 px
  // evita o efeito "personagem gigante": mesmo no máximo, o casco fica
  // a poucos px da silhueta clássica (inflate vanilla = 1 px).
  function clampThickness(value) {
    const n = Number(value == null ? 1.25 : value);
    if (!Number.isFinite(n)) return 1.25;
    return Math.max(0.5, Math.min(2.5, Math.round(n * 4) / 4));
  }

  function normalizeModules(modules, preset) {
    const source = Array.isArray(modules) ? modules : (preset ? preset.modules : []);
    const out = {};
    for (const key of Object.keys(MODULES)) out[key] = source.includes(key);
    return out;
  }

  // Relevo permitido para uma classe = formas ligadas pelos itens da
  // biblioteca dela. Qualquer outro módulo é estrangeiro e cai fora.
  function reliefAllowedForLine(line) {
    return new Set(CL.libraryForLine(line)
      .map(item => item.relief).filter(Boolean));
  }
  function filterModulesForLine(line, modules) {
    const allowed = reliefAllowedForLine(line);
    const source = Array.isArray(modules) ? modules : [];
    return {
      kept: source.filter(key => allowed.has(key)),
      rejected: source.filter(key => !allowed.has(key))
    };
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
    const modules = normalizeModules(
      opts.line ? filterModulesForLine(opts.line,
        Array.isArray(opts.modules) ? opts.modules : preset.modules).kept
        : opts.modules, preset);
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
    add('helmet_crown_plate', 'Placa superior do capacete', 'capacete', [0, 32 + t + 0.25, 0], [6 + t, 0.75, 6 + t], 'secondary');
    add('helmet_chin_guard', 'Proteção de queixo', 'capacete', [0, 24.2, 3.8 + t], [6, 2.2, 1], 'secondary');
    add('chest_shell', 'Peitoral volumétrico', 'peitoral', [0, 18.5, 0], [8 + 1.6 * t, 11, 4 + 1.6 * t], 'primary');
    add('abdomen_shell', 'Abdômen segmentado', 'peitoral', [0, 12.7, 0], [7 + 1.2 * t, 3.4, 3.6 + 1.2 * t], 'secondary');
    add('pelvis_shell', 'Cintura volumétrica', 'cintura', [0, 10.8, 0], [8 + 1.3 * t, 3, 4 + 1.3 * t], 'secondary');

    // Placas sobrepostas em degraus: frente, costas e laterais.
    for (let i = 0; i < 3; i++) {
      const y = 21.5 - i * 3.1;
      const w = 7.6 - i * 0.7 + jitter() * 0.4;
      add('chest_front_plate_' + i, 'Placa frontal ' + (i + 1), 'peitoral',
        [0, y, 2 + t + 0.35 + i * 0.12], [w, 2.5, 0.9], i === 1 ? 'secondary' : 'primary');
      add('chest_back_plate_' + i, 'Placa das costas ' + (i + 1), 'peitoral',
        [0, y, -2 - t - 0.35 - i * 0.12], [w, 2.5, 0.9], i === 1 ? 'primary' : 'secondary');
    }
    for (const s of sides) {
      add('chest_side_plate_' + s.key.toLowerCase(), 'Placa lateral ' + s.label, 'peitoral',
        [s.sign * (4 + 0.8 * t + 0.15), 18.5, 0], [0.6, 8.5, 4.4], 'secondary');
      add('arm_shell_' + s.key.toLowerCase(), 'Braço volumétrico ' + s.label, 'bracos',
        [s.sign * 6, 18, 0], [4 + 1.6 * t, 12, 4 + 1.6 * t], 'primary');
      add('forearm_plate_' + s.key.toLowerCase(), 'Placa do antebraço ' + s.label, 'bracos',
        [s.sign * (8 + 0.8 * t - 0.05), 15, 0], [0.6, 6.5, 4.2], 'secondary');
      add('leg_shell_' + s.key.toLowerCase(), 'Perna volumétrica ' + s.label, 'pernas',
        [s.sign * 2, 6, 0], [4 + 1.4 * t, 12, 4 + 1.4 * t], 'primary');
      add('thigh_plate_' + s.key.toLowerCase(), 'Placa da coxa ' + s.label, 'pernas',
        [s.sign * 2, 8.8, 2 + 0.85 * t + 0.3], [4.4, 4.6, 0.8], 'secondary');
      add('shin_plate_' + s.key.toLowerCase(), 'Placa da canela ' + s.label, 'pernas',
        [s.sign * 2, 3.2, 2 + 0.85 * t + 0.35], [4.6, 5.2, 0.9], 'primary');
      add('boot_base_' + s.key.toLowerCase(), 'Bota ' + s.label, 'botas',
        [s.sign * 2, 1.1, 0.5], [4.4 + 0.6 * t, 2.2, 5.6 + 0.6 * t], 'secondary');
    }

    if (modules.pauldrons) {
      for (const s of sides) {
        const asym = opts.preset === 'simbionteParasita' ? (s.sign > 0 ? 0.95 : 0.82) : 1;
        for (let i = 0; i < 3; i++) {
          add('pauldron_' + s.key.toLowerCase() + '_' + i,
            'Ombreira ' + s.label + ' camada ' + (i + 1), 'modulos',
            [s.sign * (6.6 + i * 0.7), 23.8 - i * 1.4, 0],
            [(5.2 - i * 0.5 + t * 0.3) * asym, 1.8 * asym, 6 - i * 0.5], i === 1 ? 'secondary' : 'primary', 'pauldrons');
        }
        if (opts.preset === 'simbionteParasita') {
          add('pauldron_spike_' + s.key.toLowerCase(), 'Espinho da ombreira ' + s.label, 'modulos',
            [s.sign * 8.4, 26.2 + (s.sign > 0 ? 0.6 : 0), -1.8], [0.9, 3, 0.9], 'bone', 'pauldrons');
        }
        add('pauldron_light_' + s.key.toLowerCase(), 'Luz da ombreira ' + s.label, 'modulos',
          [s.sign * 8.9, 24.4, 2.8], [1.1, 1, 0.7], 'accent', 'pauldrons');
      }
    }

    if (modules.jetpack) {
      add('jetpack_body', 'Mochila / jetpack', 'modulos', [0, 19, -4.6 - t * 0.5], [7.6, 9.8, 2.6], 'primary', 'jetpack');
      add('jetpack_back_panel', 'Painel traseiro do jetpack', 'modulos', [0, 19.4, -6.1 - t * 0.5], [4.8, 7.6, 0.6], 'secondary', 'jetpack');
      add('jetpack_core_light', 'Luz central do jetpack', 'modulos', [0, 20.2, -6.55 - t * 0.5], [1.8, 3.8, 0.5], 'accent', 'jetpack');
      add('jetpack_top', 'Topo do jetpack', 'modulos', [0, 24.4, -4.6 - t * 0.5], [6.6, 1.4, 3.2], 'primary', 'jetpack');
      for (const s of sides) {
        add('jetpack_tank_' + s.key.toLowerCase(), 'Tanque ' + s.label, 'modulos',
          [s.sign * 3.1, 19.2, -6.2 - t * 0.5], [2.2, 8.5, 2.2], 'primary', 'jetpack');
        add('jetpack_nozzle_' + s.key.toLowerCase(), 'Bocal ' + s.label, 'modulos',
          [s.sign * 3.1, 13.6, -6.2 - t * 0.5], [2.8, 2.2, 2.8], 'dark', 'jetpack');
        add('jetpack_light_' + s.key.toLowerCase(), 'Luz do jetpack ' + s.label, 'modulos',
          [s.sign * 3.1, 22.8, -7.5 - t * 0.5], [1.5, 1.2, 0.5], 'accent', 'jetpack');
      }
    }

    if (modules.core) {
      add('core_housing', 'Carcaça do núcleo', 'modulos', [0, 19.4, 3 + t], [4.6, 4.6, 1], 'dark', 'core');
      add('core_crystal', 'Núcleo de energia', 'modulos', [0, 19.4, 3.7 + t], [2.7, 2.7, 1], 'accent', 'core');
      add('core_crystal_inner', 'Centro do núcleo', 'modulos', [0, 19.4, 4.1 + t], [1.3, 1.3, 0.8], 'accentLight', 'core');
      add('core_conduit_top', 'Condutor superior do núcleo', 'modulos', [0, 22.4, 2.7 + t], [1, 2, 0.7], 'accent', 'core');
      add('core_conduit_bottom', 'Condutor inferior do núcleo', 'modulos', [0, 16.4, 2.7 + t], [1, 2, 0.7], 'accent', 'core');
    }

    if (modules.antennae) {
      for (const s of sides) {
        const h = 2.8 + Math.max(0, jitter()) + (s.sign > 0 ? 0.6 : 0);
        add('antenna_' + s.key.toLowerCase(), 'Antena ' + s.label, 'modulos',
          [s.sign * (4.4 + t * 0.4), 32 + t + h / 2 - 0.4, -1.5], [0.55, h, 0.55], 'dark', 'antennae');
        add('antenna_tip_' + s.key.toLowerCase(), 'Sensor da antena ' + s.label, 'modulos',
          [s.sign * (4.4 + t * 0.4), 32 + t + h - 0.1, -1.5], [1.15, 0.9, 1.15], 'accent', 'antennae');
        add('ear_sensor_' + s.key.toLowerCase(), 'Sensor lateral ' + s.label, 'modulos',
          [s.sign * (4.4 + t), 28.8, 0], [0.9, 3.2, 3.4], 'secondary', 'antennae');
      }
    }

    if (modules.visor) {
      add('visor_brow', 'Viseira reforçada', 'modulos', [0, 29.6, 4.1 + t], [8.4, 1.7, 1.1], 'dark', 'visor');
      add('visor_glass', 'Vidro da viseira', 'modulos', [0, 28.2, 4.05 + t], [7.2, 1.5, 0.8], 'accent', 'visor');
      for (const s of sides) {
        add('visor_guard_' + s.key.toLowerCase(), 'Guarda da viseira ' + s.label, 'modulos',
          [s.sign * (4.3 + t), 28.6, 2.6], [0.9, 3.6, 3.6], 'secondary', 'visor');
      }
    }

    if (modules.gauntlets) {
      for (const s of sides) {
        add('gauntlet_' + s.key.toLowerCase(), 'Manopla ' + s.label, 'modulos',
          [s.sign * 6, 11.4, 0.3], [5 + t, 4.8, 5 + t], 'secondary', 'gauntlets');
        add('gauntlet_knuckles_' + s.key.toLowerCase(), 'Nós da manopla ' + s.label, 'modulos',
          [s.sign * 6, 10.2, 2.9 + t * 0.4], [5, 1.6, 1.1], 'primary', 'gauntlets');
        add('gauntlet_light_' + s.key.toLowerCase(), 'Luz da manopla ' + s.label, 'modulos',
          [s.sign * (8.2 + t * 0.4), 12.2, 0], [0.6, 1.4, 2.2], 'accent', 'gauntlets');
        if (opts.preset === 'simbionteParasita') {
          for (let claw = -1; claw <= 1; claw++) {
            add('gauntlet_claw_' + s.key.toLowerCase() + '_' + (claw + 1),
              'Garra da manopla ' + s.label, 'modulos',
              [s.sign * 6 + claw * 1.7, 8.8, 1.8], [0.75, 2.6, 0.75], 'bone', 'gauntlets');
          }
        }
      }
    }

    if (modules.kneePads) {
      for (const s of sides) {
        add('knee_pad_' + s.key.toLowerCase(), 'Joelheira ' + s.label, 'modulos',
          [s.sign * 2, 6.1, 2.8 + t], [4.8, 3.6, 1.4], 'secondary', 'kneePads');
        add('knee_core_' + s.key.toLowerCase(), 'Centro da joelheira ' + s.label, 'modulos',
          [s.sign * 2, 6.1, 3.6 + t], [1.7, 1.7, 0.8], 'accent', 'kneePads');
      }
    }

    if (modules.waistSkirts) {
      for (const s of sides) {
        for (let i = 0; i < 3; i++) {
          add('waist_skirt_' + s.key.toLowerCase() + '_' + i,
            'Saia lateral ' + s.label + ' placa ' + (i + 1), 'modulos',
            [s.sign * (5 + i * 0.6), 9.4 - i * 2.05, 0],
            [1.15, 3.4, 6.4 - i * 0.55], i === 1 ? 'primary' : 'secondary', 'waistSkirts');
        }
      }
      add('waist_skirt_front', 'Placa frontal da cintura', 'modulos', [0, 8.8, 2.9 + t * 0.4], [5.4, 4.4, 1], 'primary', 'waistSkirts');
      add('waist_skirt_back', 'Placa traseira da cintura', 'modulos', [0, 8.8, -2.9 - t * 0.4], [5.4, 4.4, 1], 'secondary', 'waistSkirts');
    }

    if (modules.reinforcedBoots) {
      for (const s of sides) {
        add('boot_toe_' + s.key.toLowerCase(), 'Biqueira reforçada ' + s.label, 'modulos',
          [s.sign * 2, 1.25, 3.9 + t * 0.3], [5.2, 2.5, 2.2], 'primary', 'reinforcedBoots');
        add('boot_heel_' + s.key.toLowerCase(), 'Calcanhar reforçado ' + s.label, 'modulos',
          [s.sign * 2, 1.1, -3], [5, 2.2, 1.6], 'dark', 'reinforcedBoots');
        add('boot_fin_' + s.key.toLowerCase(), 'Aleta da bota ' + s.label, 'modulos',
          [s.sign * (4.45 + t * 0.3), 3.2, -1.6], [0.7, 4.2, 3.2], 'secondary', 'reinforcedBoots');
        add('boot_light_' + s.key.toLowerCase(), 'Luz da bota ' + s.label, 'modulos',
          [s.sign * 2, 2.15, 5.05 + t * 0.3], [2.4, 0.8, 0.5], 'accent', 'reinforcedBoots');
      }
    }

    if (modules.backFins) {
      for (const s of sides) {
        const h = 8.5 + Math.max(0, jitter());
        add('back_fin_' + s.key.toLowerCase(), 'Aleta das costas ' + s.label, 'modulos',
          [s.sign * (5.1 + t * 0.3), 22.8, -4.1 - t * 0.3], [0.8, h, 4.2], 'primary', 'backFins');
        add('back_fin_edge_' + s.key.toLowerCase(), 'Borda luminosa da aleta ' + s.label, 'modulos',
          [s.sign * (5.1 + t * 0.3), 22.8 + h / 2 - 0.6, -6.1 - t * 0.3], [0.9, 1.2, 0.7], 'accent', 'backFins');
      }
    }

    if (modules.maw) {
      add('maw_dark', 'Boca escura do capacete', 'simbionte', [0, 25.4, 4.1 + t], [5.6, 3.4, 0.9], 'maw', 'maw');
      add('maw_eye_right', 'Olho de alma direito', 'simbionte', [-2.1, 29.2, 4.2 + t], [1.5, 1.1, 0.65], 'soul', 'maw');
      add('maw_eye_left', 'Olho de alma esquerdo', 'simbionte', [2.1, 29.2, 4.2 + t], [1.5, 1.1, 0.65], 'soul', 'maw');
      for (let i = -2; i <= 2; i++) {
        add('maw_tooth_top_' + (i + 2), 'Dente superior da maw', 'simbionte',
          [i * 1.25, 27.35, 4.5 + t], [0.72, 1.5 - Math.abs(i) * 0.18, 0.65], 'bone', 'maw');
        add('maw_tooth_bottom_' + (i + 2), 'Dente inferior da maw', 'simbionte',
          [i * 1.25, 23.65, 4.5 + t], [0.72, 1.35 - Math.abs(i) * 0.15, 0.65], 'bone', 'maw');
      }
      for (const s of sides) {
        add('maw_fang_' + s.key.toLowerCase(), 'Presa lateral da maw ' + s.label, 'simbionte',
          [s.sign * 3.25, 25.5, 4.45 + t], [0.85, 3.4, 0.7], 'bone', 'maw');
        add('helmet_horn_' + s.key.toLowerCase(), 'Chifre de casca ' + s.label, 'simbionte',
          [s.sign * (4.2 + t * 0.35), 32.7 + t, -1.2], [0.85, 3.4 + (s.sign > 0 ? 0.6 : 0), 0.85], 'bone', 'maw');
      }
    }

    if (modules.ribcage) {
      for (let i = 0; i < 5; i++) {
        const y = 22.2 - i * 1.85;
        const w = 3.7 - Math.abs(i - 2) * 0.32;
        for (const s of sides) {
          add('rib_' + s.key.toLowerCase() + '_' + i, 'Costela ' + s.label + ' ' + (i + 1), 'simbionte',
            [s.sign * (1.35 + w / 2), y, 2.95 + t], [w, 0.78, 0.72], 'bone', 'ribcage');
          add('rib_tip_' + s.key.toLowerCase() + '_' + i, 'Ponta da costela ' + s.label, 'simbionte',
            [s.sign * (4.25 - i * 0.12), y - 0.55, 2.7 + t], [0.72, 1.35, 0.68], 'bone', 'ribcage');
        }
      }
      add('soul_core_outer', 'Núcleo de alma do peito', 'simbionte', [0, 19.35, 3.7 + t], [3.1, 4.1, 1], 'soul', 'ribcage');
      add('soul_core_inner', 'Centro pulsante da alma', 'simbionte', [0, 19.35, 4.35 + t], [1.55, 2.35, 0.8], 'soulLight', 'ribcage');
      for (let i = 0; i < 5; i++) {
        add('spine_bone_' + i, 'Vértebra das costas ' + (i + 1), 'simbionte',
          [0, 22.4 - i * 2.15, -2.9 - t], [1.65, 1.25, 0.75], 'bone', 'ribcage');
      }
      add('soul_spine_light', 'Veia de alma da coluna', 'simbionte', [0, 18.2, -3.35 - t], [0.72, 8.6, 0.55], 'soul', 'ribcage');
    }

    if (modules.tentacles) {
      for (const s of sides) {
        const longer = s.sign > 0 ? 2 : 0; // assimetria controlada
        for (let chain = 0; chain < 2; chain++) {
          const segments = 5 + longer - chain;
          for (let i = 0; i < segments; i++) {
            const bend = Math.sin(i * 0.85 + chain) * 1.15;
            add('tentacle_' + s.key.toLowerCase() + '_' + chain + '_' + i,
              'Tentáculo ' + s.label + ' segmento ' + (i + 1), 'simbionte',
              [s.sign * (5.9 + chain * 1.4 + i * 0.5), 24.6 - i * 1.55 + bend * 0.22,
               -3.1 - chain - i * 0.22],
              [1.12 - i * 0.09, 1.9, 1.12 - i * 0.09],
              i % 2 ? 'secondary' : 'primary', 'tentacles');
          }
          add('tentacle_tip_' + s.key.toLowerCase() + '_' + chain,
            'Ponta luminosa do tentáculo ' + s.label, 'simbionte',
            [s.sign * (5.9 + chain * 1.4 + segments * 0.5), 24.6 - segments * 1.55,
             -3.1 - chain - segments * 0.22],
            [0.82, 1.25, 0.82], 'soul', 'tentacles');
        }
      }
    }

    if (modules.soulVeins) {
      for (const s of sides) {
        add('soul_vein_arm_' + s.key.toLowerCase(), 'Veia de alma do braço ' + s.label, 'simbionte',
          [s.sign * 6, 17.4, 2.05 + t], [0.72, 9.6, 0.55], 'soul', 'soulVeins');
        add('soul_vein_arm_branch_' + s.key.toLowerCase(), 'Ramo da veia do braço ' + s.label, 'simbionte',
          [s.sign * 7.25, 15.2, 2 + t], [0.55, 4.8, 0.5], 'soul', 'soulVeins');
        add('soul_vein_leg_' + s.key.toLowerCase(), 'Veia de alma da perna ' + s.label, 'simbionte',
          [s.sign * 2, 6.2, 2.75 + t * 0.85], [0.68, 9.8, 0.55], 'soul', 'soulVeins');
        add('soul_vein_chest_' + s.key.toLowerCase(), 'Veia de alma do peito ' + s.label, 'simbionte',
          [s.sign * 3.15, 17.1, 3.15 + t], [0.58, 6.4, 0.5], 'soul', 'soulVeins');
      }
    }

    if (modules.clawBoots) {
      for (const s of sides) {
        for (let claw = -1; claw <= 1; claw++) {
          add('boot_claw_' + s.key.toLowerCase() + '_' + (claw + 1),
            'Garra da bota ' + s.label, 'simbionte',
            [s.sign * 2 + claw * 1.65, 0.85, 5 + t * 0.3], [0.78, 1.35, 2.2], 'bone', 'clawBoots');
        }
        add('boot_soul_light_' + s.key.toLowerCase(), 'Alma da bota ' + s.label, 'simbionte',
          [s.sign * 2, 2.55, 4.5 + t * 0.3], [1.35, 0.72, 0.55], 'soul', 'clawBoots');
      }
    }

    if (modules.tornSkirts) {
      for (let i = -3; i <= 3; i++) {
        const len = 2.1 + ((i + 5) % 3) * 0.75 + (i === 2 ? 0.8 : 0);
        add('torn_skirt_front_' + (i + 3), 'Tira rasgada frontal da cintura', 'simbionte',
          [i * 1.45, 9.2 - len / 2, 2.95 + t * 0.5], [1.05, len, 0.62],
          i % 2 ? 'secondary' : 'primary', 'tornSkirts');
        add('torn_skirt_back_' + (i + 3), 'Tira rasgada traseira da cintura', 'simbionte',
          [i * 1.45, 9.0 - len / 2, -3.15 - t * 0.5], [1.05, len * 0.92, 0.62],
          i % 2 ? 'primary' : 'secondary', 'tornSkirts');
      }
      for (const s of sides) {
        add('torn_skirt_side_' + s.key.toLowerCase(), 'Tira rasgada lateral ' + s.label, 'simbionte',
          [s.sign * (5.2 + t * 0.3), 6.9, 0], [0.72, 6.2 + (s.sign > 0 ? 1 : 0), 2.4],
          'primary', 'tornSkirts');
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
      bone: '#d7ded2',
      maw: '#010405',
      soul: pal.accent,
      soulLight: pal.accentLight,
      capeOuter: pal.secondary,
      capeInner: pal.primary,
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

  function paintAtlas(cuboids, pal, seed, style, visualInput) {
    const visual = C.normalizeVisualDesign(visualInput);
    const detail = 100 - visual.cleanliness;
    const data = new Uint8ClampedArray(ATLAS_SIZE * ATLAS_SIZE * 4);
    const glowMask = new Uint8Array(ATLAS_SIZE * ATLAS_SIZE);
    cuboids.forEach((cuboid, cuboidIndex) => {
      const base = cuboid.color || roleColor(cuboid.role, pal);
      const rects = faceRects(cuboid);
      for (const [face, rect] of Object.entries(rects)) {
        for (let ly = 0; ly < rect.h; ly++) {
          for (let lx = 0; lx < rect.w; lx++) {
            const edgeX = lx === 0 || lx === rect.w - 1;
            const edgeY = ly === 0 || ly === rect.h - 1;
            const organic = style === 'simbionte';
            let color = base;
            if (face === 'top') color = C.shade(base, 0.14);
            else if (face === 'bottom') color = C.shade(base, -0.34);
            else if (face === 'back') color = C.shade(base, -0.12);
            else if (face === 'right' || face === 'left') color = C.shade(base, -0.07);
            else if (ly < Math.max(1, Math.floor(rect.h / 4))) color = C.mix(base, C.shade(base, 0.24), 0.45);
            else if (ly >= rect.h - Math.max(1, Math.floor(rect.h / 4))) color = C.mix(base, C.shade(base, -0.3), 0.45);

            if (visual.legacy) {
              const seam = (lx % 4 === 3 && rect.w > 5) || (ly % 4 === 3 && rect.h > 5);
              const rivet = rect.w > 3 && rect.h > 3 &&
                ((lx === 1 && ly === 1) || (lx === rect.w - 2 && ly === 1) ||
                 (lx === 1 && ly === rect.h - 2) || (lx === rect.w - 2 && ly === rect.h - 2));
              if (noise(seed, rect.x + lx, rect.y + ly, cuboidIndex + 3) < 0.10) color = C.shade(color, -0.13);
              if (seam) color = C.shade(base, -0.34);
              if (edgeY && ly === 0) color = C.shade(base, 0.34);
              else if (edgeY) color = C.shade(base, -0.42);
              else if (edgeX && lx === 0) color = C.shade(base, 0.20);
              else if (edgeX) color = C.shade(base, -0.28);
              if (!organic && rivet) color = pal.accentLight;
              if (!organic && face === 'front' && rect.w >= 5 && rect.h >= 5 &&
                  ly === Math.floor(rect.h / 2) && lx > 1 && lx < rect.w - 2 &&
                  noise(seed, cuboidIndex, lx, 91) < 0.42) color = pal.accent;
            } else {
              // Limpo: uma costura larga só em placas grandes e quando o
              // usuário baixa a limpeza; rebites só com detalhe alto.
              if (detail > 35 && rect.h >= 7 && ly === Math.floor(rect.h * 0.62) &&
                  face !== 'top' && face !== 'bottom') {
                color = C.mix(color, C.shade(base, -0.34), 0.5);
              }
              if (detail > 55 && rect.w > 5 && rect.h > 5 &&
                  ((lx === 1 && ly === 1) || (lx === rect.w - 2 && ly === rect.h - 2))) {
                color = pal.accentLight;
              }
              if (noise(seed, rect.x + lx, rect.y + ly, cuboidIndex + 3) < detail / 100 * 0.08) {
                color = C.shade(color, -0.07);
              }
              if ((edgeX || edgeY) && visual.outline > 0) {
                const bevel = edgeY && ly === 0 ? 0.22 : edgeX && lx === 0 ? 0.12 : -0.24;
                const outlined = C.mix(C.shade(base, bevel), C.shade(pal.secondary, -0.55),
                  visual.outline / 100 * 0.62);
                color = C.mix(color, outlined, Math.min(1, 0.25 + visual.outline / 100));
              }
              if (organic && cuboid.role === 'bone') color = '#d7ded2';
              if (organic && cuboid.role === 'maw') color = '#010405';
            }
            setAtlasPixel(data, rect.x + lx, rect.y + ly, color);
            // Emissivo só dos cuboides focais já modelados: núcleo, viseira,
            // olhos/veias e luzes pontuais. Nada de listra aleatória brilhando.
            const glowRole = ['accent', 'accentLight', 'soul', 'soulLight'].includes(cuboid.role);
            if (glowRole) {
              const strong = /core|eye|soul_core|visor_glass|cape_emblem|class_orb|class_heart|class_crystal/.test(cuboid.id) || cuboid.role === 'soulLight';
              glowMask[(rect.y + ly) * ATLAS_SIZE + rect.x + lx] = strong ? 2 : 1;
            }
          }
        }
      }
    });
    return { width: ATLAS_SIZE, height: ATLAS_SIZE, data, glowMask };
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

  function normalizeEffects(effects, preset) {
    const base = Object.assign(
      { theme: 'tecnologico', pulseSpeed: 1, pulseIntensity: 1, auraIntensity: 0, soulIntensity: 0 },
      preset && preset.effects ? preset.effects : {},
      effects || {});
    const clamp = (v, min, max, fallback) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
    };
    return {
      theme: ['tecnologico', 'flamejante', 'magico', 'nenhum'].includes(base.theme)
        ? base.theme : 'tecnologico',
      pulseSpeed: clamp(base.speed == null ? base.pulseSpeed : base.speed, 0.1, 3, 1),
      pulseIntensity: clamp(base.intensity == null ? base.pulseIntensity : base.intensity, 0, 2, 1),
      auraIntensity: clamp(base.auraIntensity, 0, 2, 0),
      soulIntensity: clamp(base.soulIntensity, 0, 2, 0),
      phase: ((Number(base.phase) || 0) % 1 + 1) % 1
    };
  }

  function recipeModulesCount(built) {
    return Object.keys(MODULES).filter(key => built.modules[key]).length;
  }

  function generateAdvancedArmor(options) {
    const opts = options || {};
    const presetKey = ADVANCED_PRESETS[opts.preset] ? opts.preset : 'evangelineMeka';
    const preset = ADVANCED_PRESETS[presetKey];
    const primary = opts.primary || preset.primary;
    const secondary = opts.secondary || preset.secondary;
    const accent = opts.accent || preset.accent;
    const style = C.STYLES[opts.style] ? opts.style : preset.style;
    // Classe/arquétipo + capa + variantes por parte (design original).
    const classDesign = opts.classDesign ||
      (opts.classState ? CL.resolveDesign(opts.classState,
        { primary, secondary, accent }) : null);
    // Dependências por classe: com personagem ativo, o relevo vem SÓ
    // da biblioteca dele. Módulos globais/preset estrangeiros pedidos
    // na chamada são rejeitados e relatados, nunca aplicados.
    const ownerLine = classDesign ? classDesign.line
      : (opts.line || PRESET_OWNERS[presetKey]);
    const requested = Array.isArray(opts.modules) ? opts.modules
      : (classDesign ? classDesign.modules : preset.modules);
    const filtered = classDesign
      ? { kept: classDesign.modules.slice(),
          rejected: requested.filter(key => !classDesign.modules.includes(key)) }
      : filterModulesForLine(ownerLine, requested);
    const built = buildCuboids(Object.assign({}, opts, {
      preset: presetKey, line: ownerLine, modules: filtered.kept
    }));
    if (classDesign) {
      built.cuboids.push(...CL.buildClassCuboids(classDesign, built.thickness));
    }
    const atlasInfo = packAtlas(built.cuboids);
    const pal = C.paletteFor(primary, secondary, accent);
    const effects = normalizeEffects(Object.assign({}, opts.effects, opts.visual), preset);
    const visual = C.normalizeVisualDesign(Object.assign({}, opts.visual, opts.effects, {
      theme: effects.theme, intensity: effects.pulseIntensity, speed: effects.pulseSpeed
    }));
    const atlas = paintAtlas(built.cuboids, pal, built.seed, style, visual);
    const bounds = designBounds(built.cuboids);
    const recipe = {
      format: 'vexanium-advanced-armor',
      version: 1,
      name: opts.name || preset.label,
      preset: presetKey,
      thickness: built.thickness,
      modules: Object.keys(MODULES).filter(key => built.modules[key]),
      bibliotecaClasse: classDesign ? classDesign.library : undefined,
      bibliotecaSelecionada: classDesign ? classDesign.librarySelected : undefined,
      modulosRejeitados: filtered.rejected,
      colors: { primary, secondary, accent },
      style,
      seed: built.seed,
      atlas: { width: atlas.width, height: atlas.height },
      cuboidCount: built.cuboids.length,
      effects,
      visual,
      animation: presetKey === 'simbionteParasita'
        ? 'Pulso/aura garantidos no preview e como base para mod/add-on/emissive; resource pack Java vanilla não garante animar a layer da armadura.'
        : undefined,
      bounds,
      classe: classDesign ? CL.recipe(
        opts.classState || {
          classId: classDesign.classId, baseSeed: classDesign.baseSeed,
          taxonomy: classDesign.taxonomy,
          parts: Object.fromEntries(Object.entries(classDesign.parts).map(
            ([part, p]) => [part, {
              seed: p.seed, counter: p.counter, locked: p.locked,
              variant: p.variant, theme: p.theme
            }])),
          cape: classDesign.cape
        }, { primary, secondary, accent }) : undefined,
      scale: SC.scaleReport(bounds, presetKey, recipeModulesCount(built), built.thickness,
        classDesign ? {
          size: classDesign.scaleLimit,
          label: classDesign.scaleLimitLabel
        } : null),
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
      effects,
      visual,
      classDesign,
      libraryOwner: ownerLine,
      rejectedModules: filtered.rejected,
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

  function blendDisc(data, width, height, cx, cy, radius, rgb, alpha) {
    const r = Math.max(1, radius);
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(width - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(height - 1, Math.ceil(cy + r));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dist = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
      if (dist > 1) continue;
      const a = alpha * (1 - dist) * (1 - dist);
      const i = (y * width + x) * 4;
      data[i] = data[i] * (1 - a) + rgb[0] * a;
      data[i + 1] = data[i + 1] * (1 - a) + rgb[1] * a;
      data[i + 2] = data[i + 2] * (1 - a) + rgb[2] * a;
      data[i + 3] = 255;
    }
  }

  function particleRandom(index, salt) {
    let h = Math.imul(index + 1, 374761393) ^ Math.imul(salt + 1, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function drawEffects(data, width, height, project, scale, effects, layer) {
    if (!effects || effects.theme === 'nenhum') return;
    const time = Number(effects.time) || 0;
    const intensity = Math.max(0, Math.min(2,
      Number(effects.intensity == null ? (effects.pulseIntensity == null ? 1 : effects.pulseIntensity) : effects.intensity) || 0));
    if (intensity <= 0) return;
    const theme = effects.theme || 'tecnologico';
    const aura = Math.max(0, Math.min(2,
      Number(effects.auraIntensity == null ? intensity * 0.45 : effects.auraIntensity) || 0));
    const souls = Math.max(0, Math.min(2,
      Number(effects.soulIntensity == null ? intensity : effects.soulIntensity) || 0));
    const auraColor = theme === 'flamejante' ? [69, 10, 10]
      : theme === 'magico' ? [30, 27, 75] : [8, 47, 73];
    const particleColor = theme === 'flamejante' ? [251, 146, 60]
      : theme === 'magico' ? [103, 232, 249] : [34, 211, 238];
    const coreColor = theme === 'flamejante' ? [254, 243, 199]
      : theme === 'magico' ? [245, 208, 254] : [236, 254, 255];
    if (layer === 'aura' && aura > 0) {
      const count = Math.round((theme === 'magico' ? 30 : 18) * aura);
      const origins = [[-6, 25, -5], [6, 25, -5], [0, 19, -6], [-4, 3, -3], [4, 3, -3], [0, 30, -4]];
      for (let i = 0; i < count; i++) {
        const cycle = (time * (0.10 + particleRandom(i, 7) * 0.08) + particleRandom(i, 11)) % 1;
        const origin = origins[i % origins.length];
        const sway = Math.sin(time * 1.7 + i * 2.39) * (1 + cycle * 2.4);
        const p = project([
          origin[0] + sway + (particleRandom(i, 13) - 0.5) * 5,
          origin[1] + cycle * 13,
          origin[2] - cycle * 3
        ]);
        blendDisc(data, width, height, p[0], p[1], scale * (1.5 + cycle * 4.2),
          auraColor, (theme === 'magico' ? 0.42 : 0.22) * aura * (1 - cycle));
      }
    }
    if (layer === 'souls' && souls > 0) {
      const count = Math.round((theme === 'flamejante' ? 34 : 24) * souls);
      const origins = theme === 'flamejante'
        ? [[-7, 12, 3], [7, 12, 3], [-3, 2, 4], [3, 2, 4], [0, 17, 5], [-8, 24, 2], [8, 24, 2]]
        : [[0, 19.4, 5], [-6, 24, 2], [6, 24, 2], [-2, 2, 4], [2, 2, 4], [0, 28, 5]];
      for (let i = 0; i < count; i++) {
        const cycle = (time * (0.16 + particleRandom(i, 17) * 0.13) + particleRandom(i, 19)) % 1;
        const origin = origins[i % origins.length];
        const sway = Math.sin(time * 2.6 + i * 1.71) * (0.5 + cycle * 1.8);
        const p = project([
          origin[0] + sway + (particleRandom(i, 23) - 0.5) * 3,
          origin[1] + cycle * 11,
          origin[2]
        ]);
        const alpha = 0.75 * souls * Math.sin(Math.PI * cycle);
        blendDisc(data, width, height, p[0], p[1], scale * (0.8 + cycle * 0.65),
          particleColor, alpha);
        blendDisc(data, width, height, p[0], p[1], scale * 0.4,
          coreColor, alpha);
      }
    }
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
    // Mesma câmera do modelo clássico (gabarito): o corpo tem o mesmo
    // tamanho de tela dos dois lados; só os módulos passam da silhueta.
    const scale = SC.frameScale(width, height, zoom);
    const cx = width / 2;
    const cy = height / 2 + SC.FRAME.centerY * scale;
    const project = p => {
      const [x, y, z] = M.rotatePoint(p, yaw, pitch);
      return [cx + x * scale, cy - y * scale, z];
    };

    drawEffects(data, width, height, project, scale, opts.effects, 'aura');
    const capePhase = opts.capePhase == null ? null : Number(opts.capePhase);
    const capeAngle = capePhase == null ? 0 : Math.sin(capePhase * Math.PI * 2) * 0.14;
    const capePivot = [0, 24.5, -3.4];
    const swayVertex = (cuboid, vertex) => {
      if (!capeAngle || cuboid.group !== 'capa') return vertex;
      const dy = vertex[1] - capePivot[1];
      const dz = vertex[2] - capePivot[2];
      const cos = Math.cos(capeAngle), sin = Math.sin(capeAngle);
      return [vertex[0], capePivot[1] + dy * cos - dz * sin,
        capePivot[2] + dy * sin + dz * cos];
    };
    for (const cuboid of design.cuboids) {
      const rects = faceRects(cuboid);
      for (const face of Object.keys(M.FACE_NORMALS)) {
        const normal = M.rotatePoint(M.FACE_NORMALS[face], yaw, pitch);
        if (normal[2] <= 0.001) continue;
        const pts = faceVertices(cuboid, face).map(v => project(swayVertex(cuboid, v)));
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
          const invArea = 1 / area;
          const e0x = (b[1] - c[1]) * invArea, e1x = (c[1] - a[1]) * invArea;
          const atlas = opts.atlas || design.atlas;
          const rect = rects[face];
          const sA = st[tri[0]][0], sB = st[tri[1]][0], sC = st[tri[2]][0];
          const tA = st[tri[0]][1], tB = st[tri[1]][1], tC = st[tri[2]][1];
          for (let py = minY; py <= maxY; py++) {
            const y = py + 0.5;
            let w0 = ((b[0] - (minX + 0.5)) * (c[1] - y) - (b[1] - y) * (c[0] - (minX + 0.5))) * invArea;
            let w1 = ((c[0] - (minX + 0.5)) * (a[1] - y) - (c[1] - y) * (a[0] - (minX + 0.5))) * invArea;
            for (let px = minX; px <= maxX; px++, w0 += e0x, w1 += e1x) {
              const w2 = 1 - w0 - w1;
              if (w0 < -0.001 || w1 < -0.001 || w2 < -0.001) continue;
              const idx = py * width + px;
              const z = w0 * a[2] + w1 * b[2] + w2 * c[2];
              if (z <= depth[idx]) continue;
              const sv = w0 * sA + w1 * sB + w2 * sC;
              const tv = w0 * tA + w1 * tB + w2 * tC;
              const tx = rect.x + Math.min(rect.w - 1, Math.max(0, Math.floor(sv * rect.w)));
              const ty = rect.y + Math.min(rect.h - 1, Math.max(0, Math.floor(tv * rect.h)));
              const i = (ty * atlas.width + tx) * 4;
              const alpha = atlas.data[i + 3];
              if (alpha < 128) continue;
              depth[idx] = z;
              const o = idx * 4;
              data[o] = Math.min(255, atlas.data[i] * factor);
              data[o + 1] = Math.min(255, atlas.data[i + 1] * factor);
              data[o + 2] = Math.min(255, atlas.data[i + 2] * factor);
              data[o + 3] = 255;
            }
          }
        }
      }
    }
    drawEffects(data, width, height, project, scale, opts.effects, 'souls');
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
      seed: design.seed,
      visual: design.visual
    });
    const pal = design.palette;
    const simulate = (source, layer) => {
      const out = source.slice();
      const mask = C.usedMask(layer);
      const visual = C.normalizeVisualDesign(design.visual);
      for (let y = 0; y < C.HEIGHT; y++) {
        for (let x = 0; x < C.WIDTH; x++) {
          const i = y * C.WIDTH + x;
          if (!mask[i] || source[i * 4 + 3] < 24) continue;
          const face = C.faceAt(x, y);
          if (!face) continue;
          const lx = x - face.x, ly = y - face.y;
          const current = C.rgbToHex(source[i * 4], source[i * 4 + 1], source[i * 4 + 2]);
          let color = current;
          const bevel = visual.outline / 100;
          if (ly === 0) color = C.shade(current, 0.22 * bevel + 0.06);
          else if (ly === face.h - 1) color = C.shade(current, -0.28 * bevel - 0.05);
          else if (lx === 0) color = C.shade(current, 0.12 * bevel);
          else if (lx === face.w - 1) color = C.shade(current, -0.18 * bevel);
          else if (visual.cleanliness < 65 && ly === Math.floor(face.h * 0.62)) {
            color = C.shade(current, -0.16);
          }
          if (face.box === 'body' && face.face === 'front' && design.modules.core &&
              lx >= 3 && lx <= 4 && ly >= 4 && ly <= 5) color = pal.accent;
          if (face.box === 'head' && face.face === 'front' && design.modules.visor &&
              ly === 3 && lx >= 1 && lx <= 6) color = pal.accent;
          if (face.box === 'arm' && ly === 0 && design.modules.pauldrons) color = pal.light;
          const [r, g, b] = C.hexToRgb(color);
          out[i * 4] = r; out[i * 4 + 1] = g; out[i * 4 + 2] = b; out[i * 4 + 3] = 255;
        }
      }
      return out;
    };
    const simulado = {
      layer1: simulate(classic.layer1, 1),
      layer2: simulate(classic.layer2, 2),
      icons: classic.icons,
      palette: pal,
      meta: classic.meta
    };
    const comClasse = design.classDesign
      ? CL.paintClassLayers(simulado, design.classDesign)
      : simulado;
    return {
      width: C.WIDTH,
      height: C.HEIGHT,
      layer1: comClasse.layer1,
      layer2: comClasse.layer2,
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
    clampThickness, normalizeModules, normalizeEffects, cuboidBounds, uvFootprint, faceRects,
    PRESET_OWNERS, reliefAllowedForLine, filterModulesForLine,
    packAtlas, buildCuboids, paintAtlas, designBounds, generateAdvancedArmor,
    faceVertices, renderAdvanced, generateVanillaSimulation,
    exportBlockbench, exportBedrockGeometry, exportGeckoLibGeometry
  };
  global.ArmorAdvanced = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
