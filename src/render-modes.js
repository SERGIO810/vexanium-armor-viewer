'use strict';
/*
 * Alternador de modo de renderização/exportação da fábrica:
 * "Vanilla normal" × "GeckoLib animado", sobre o MESMO design.
 *
 * Trocar de modo não regenera nada: preset, cores, semente, módulos,
 * espessura, contorno, limpeza e tema continuam exatamente os mesmos.
 * O que muda é só como o design é mostrado e quais exportações são
 * destacadas:
 *
 * - Vanilla normal: armadura clássica 64×32 no modelo/gabarito normal,
 *   sem geometria fora da silhueta, sem partículas e sem pulso.
 *   Espessura só simulada na textura. Funciona como resource pack,
 *   sem mod.
 * - GeckoLib animado: o mesmo design vira modelo volumétrico limpo com
 *   tema animado nos pontos focais, glowmask/emissivo e partículas no
 *   preview. Precisa de mod com GeckoLib/MCreator; a fábrica gera os
 *   arquivos, não instala o mod.
 *
 * Na fábrica é um botão. Dentro do Minecraft, alternar exige trocar
 * resource pack/mod ou um item/comando/tecla implementado no mod —
 * o site sozinho não muda o jogo aberto.
 */
(function (global) {
  const MODES = Object.freeze({
    vanilla: Object.freeze({
      id: 'vanilla',
      label: 'Vanilla normal',
      geometry: 'classica-64x32',
      volumetric: false,
      animated: false,
      particles: false,
      pulse: false,
      glowmask: false,
      thickness: 'simulada-na-textura',
      exports: Object.freeze(['exp-layer1', 'exp-layer2', 'exp-icones', 'exp-pack']),
      note: 'Vanilla normal: mesmo design na armadura clássica 64×32, ' +
        'sem geometria fora da silhueta, sem partículas e sem pulso. ' +
        'A espessura é só simulada na textura. Funciona como resource pack, sem mod.',
      gameNote: 'No jogo: ative o pacote de recursos Java exportado. Sem mod.'
    }),
    geckolib: Object.freeze({
      id: 'geckolib',
      label: 'GeckoLib animado',
      geometry: 'volumetrica-geckolib',
      volumetric: true,
      animated: true,
      particles: true,
      pulse: true,
      glowmask: true,
      thickness: 'geometria-real',
      exports: Object.freeze([
        'exp-geckolib', 'exp-geckolib-animacao', 'exp-atlas', 'exp-emissivo',
        'exp-particulas', 'exp-receita', 'exp-blockbench'
      ]),
      note: 'GeckoLib animado: o mesmo design como modelo volumétrico limpo, ' +
        'com tema animado nos pontos focais, glowmask/emissivo e partículas no preview. ' +
        'Precisa de mod com GeckoLib/MCreator; a fábrica gera os arquivos, não instala o mod.',
      gameNote: 'No jogo: os arquivos entram num mod com GeckoLib (ou MCreator + plugin). ' +
        'Alternar lá dentro exige trocar resource pack/mod ou um item/comando/tecla do mod.'
    })
  });

  const GAME_SWITCH_NOTE =
    'Na fábrica, alternar é um botão e o design não muda. Dentro do Minecraft, ' +
    'alternar exige trocar resource pack/mod ou um item/comando/tecla implementado ' +
    'no mod — o site sozinho não muda o jogo aberto.';

  function normalizeMode(mode) {
    return MODES[mode] ? mode : 'geckolib';
  }

  function modeProfile(mode) {
    return MODES[normalizeMode(mode)];
  }

  // Serialização estável (chaves ordenadas) para provar que trocar de
  // modo não alterou nenhum ajuste do design.
  function stableStringify(value) {
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']';
    return '{' + Object.keys(value).sort()
      .map(key => JSON.stringify(key) + ':' + stableStringify(value[key]))
      .join(',') + '}';
  }

  function designFingerprint(settings) {
    return stableStringify(settings || {});
  }

  function cloneSettings(settings) {
    return JSON.parse(JSON.stringify(settings || {}));
  }

  /*
   * Troca só o modo. Os ajustes voltam clonados e idênticos — quem chama
   * não deve regenerar o design por causa da troca.
   */
  function switchMode(settings, mode) {
    const next = normalizeMode(mode);
    const preserved = cloneSettings(settings);
    return {
      mode: next,
      profile: MODES[next],
      settings: preserved,
      fingerprint: designFingerprint(preserved)
    };
  }

  const PARTICLE_BY_THEME = Object.freeze({
    tecnologico: 'vexanium:tech_sparks',
    flamejante: 'vexanium:embers',
    magico: 'vexanium:soul_wisps',
    nenhum: null
  });

  function round3(n) {
    return Math.round(n * 1000) / 1000;
  }

  /*
   * Animação GeckoLib/Bedrock (.animation.json) do modelo volumétrico.
   * Bones usam os mesmos nomes de grupo da geometria exportada
   * (corpo, capacete, peitoral, cintura, bracos, pernas, botas, modulos).
   * idle = respiro/pulso sutil + partículas do tema; pulse = pulso mais
   * marcado dos módulos/peitoral; walk = balanço básico de braços/pernas
   * como base para o mod ligar aos estados do jogador.
   * As partículas são nomes para o mod registrar; sem o mod, nada disso
   * roda no jogo vanilla.
   */
  function exportGeckoLibAnimation(design, input) {
    const opts = input || {};
    const visual = Object.assign({}, design && design.visual, opts.visual, opts);
    const theme = PARTICLE_BY_THEME[visual.theme] !== undefined
      ? visual.theme : 'tecnologico';
    const speed = Math.max(0.1, Math.min(3, Number(visual.speed) || 1));
    const intensity = Math.max(0, Math.min(2,
      visual.intensity == null ? 1 : Number(visual.intensity) || 0));
    const groups = design && design.cuboids
      ? [...new Set(design.cuboids.map(c => c.group))]
      : ['corpo', 'capacete', 'peitoral', 'cintura', 'bracos', 'pernas', 'botas', 'modulos'];
    const has = name => groups.includes(name);
    const particle = PARTICLE_BY_THEME[theme];
    const idleLength = round3(2 / speed);
    const pulseLength = round3(1.2 / speed);
    const bob = round3(0.12 * intensity);
    const swell = round3(1 + 0.012 * intensity);

    const idleBones = {};
    if (has('modulos')) {
      idleBones.modulos = {
        position: {
          '0.0': [0, 0, 0],
          [String(round3(idleLength / 2))]: [0, bob, 0],
          [String(idleLength)]: [0, 0, 0]
        }
      };
    }
    if (has('peitoral')) {
      idleBones.peitoral = {
        scale: {
          '0.0': [1, 1, 1],
          [String(round3(idleLength / 2))]: [swell, 1, swell],
          [String(idleLength)]: [1, 1, 1]
        }
      };
    }
    const particleEffects = particle && intensity > 0 ? {
      '0.0': [{ effect: particle }],
      [String(round3(idleLength / 2))]: [{ effect: particle }]
    } : undefined;

    const walkBones = {};
    if (has('bracos')) {
      walkBones.bracos = {
        rotation: { '0.0': [-14, 0, 0], '0.35': [14, 0, 0], '0.7': [-14, 0, 0] }
      };
    }
    if (has('pernas')) {
      walkBones.pernas = {
        rotation: { '0.0': [16, 0, 0], '0.35': [-16, 0, 0], '0.7': [16, 0, 0] }
      };
    }
    if (has('botas')) {
      walkBones.botas = {
        rotation: { '0.0': [16, 0, 0], '0.35': [-16, 0, 0], '0.7': [16, 0, 0] }
      };
    }

    const animations = {
      'animation.vexanium_armor.idle': {
        loop: true,
        animation_length: idleLength,
        bones: idleBones
      },
      'animation.vexanium_armor.pulse': {
        loop: true,
        animation_length: pulseLength,
        bones: idleBones
      },
      'animation.vexanium_armor.walk': {
        loop: true,
        animation_length: 0.7,
        bones: walkBones
      }
    };
    if (particleEffects) {
      animations['animation.vexanium_armor.idle'].particle_effects = particleEffects;
      animations['animation.vexanium_armor.pulse'].particle_effects = particleEffects;
    }
    return {
      format_version: '1.8.0',
      animations,
      vexanium: {
        mode: 'geckolib',
        theme,
        speed,
        intensity,
        seed: design ? design.seed : undefined,
        preset: design ? design.preset : undefined,
        bones: groups,
        particle: particle || null,
        note: 'Base para mod com GeckoLib/MCreator: registre a geometria, ' +
          'esta animação, a textura/atlas e o glowmask no item de armadura do mod ' +
          'e registre a partícula do tema. Sem o mod, o jogo vanilla não anima o modelo.'
      }
    };
  }

  // Receita exportada carrega o modo atual sem perder nenhum ajuste.
  function recipeWithMode(recipe, mode, settings) {
    const profile = modeProfile(mode);
    return Object.assign({}, recipe, {
      renderMode: profile.id,
      renderModeLabel: profile.label,
      renderModeNote: profile.note,
      gameSwitchNote: GAME_SWITCH_NOTE,
      designSettings: cloneSettings(settings),
      designFingerprint: designFingerprint(settings)
    });
  }

  const api = {
    MODES, GAME_SWITCH_NOTE, PARTICLE_BY_THEME,
    normalizeMode, modeProfile, stableStringify, designFingerprint,
    switchMode, exportGeckoLibAnimation, recipeWithMode
  };
  global.ArmorRenderModes = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
