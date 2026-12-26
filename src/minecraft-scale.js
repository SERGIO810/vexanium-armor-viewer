/*
 * Escala Minecraft da Fábrica de Armaduras.
 *
 * Sergio confirmou que o modelo normal/clássico está batendo; ele é o
 * gabarito intocável. Este módulo só mede e compara: nenhuma geometria
 * clássica é alterada aqui. A correção de escala acontece no modelo
 * volumétrico estilo Meka, que precisa vestir o mesmo Steve.
 *
 * Convenção: 16 px de modelo = 1 bloco de textura. O corpo base tem
 * 32 px de altura (pernas 12 + torso 12 + cabeça 8); em jogo o jogador
 * mede cerca de 1,8 bloco de altura. As leituras mostram px e blocos
 * de textura para não confundir altura do modelo com hitbox.
 */
(function (global) {
  'use strict';

  const PX_PER_BLOCK = 16;

  // Corpo base vanilla (sem armadura): cabeça 8×8×8, torso 8×12×4,
  // braços/pernas 4×12×4, ombro a ombro 16 px, altura 32 px.
  const VANILLA_BODY = Object.freeze({
    min: [-8, 0, -4],
    max: [8, 32, 4],
    size: [16, 32, 8],
    head: [8, 8, 8],
    torso: [8, 12, 4],
    limb: [4, 12, 4],
    playerHeightBlocks: 1.8
  });

  // Silhueta da armadura clássica com inflate vanilla:
  // layer 1 = 1, camada externa do capacete = 1,5, layer 2 = 0,5.
  // Largura 18 px (braços com inflate), topo do capacete em 33,5 px,
  // profundidade 11 px (capacete externo). O mínimo y = -1 vem do
  // inflate geométrico da caixa da perna; visualmente os pés ficam em 0.
  const VANILLA_ARMOR = Object.freeze({
    min: [-9, -1, -5.5],
    max: [9, 33.5, 5.5],
    size: [18, 34.5, 11],
    visualHeight: 33.5,
    inflate: { layer1: 1, helmetOverlay: 1.5, layer2: 0.5 }
  });

  // Limites declarados do volumétrico recalibrado, por preset, em px.
  // Módulos podem passar da silhueta vanilla, mas só até aqui no padrão.
  const ADVANCED_LIMITS = Object.freeze({
    simbionteParasita: { size: [23, 36.5, 15.5], label: 'Simbionte: até 23×36,5×15,5 px' },
    evangelineMeka: { size: [21, 34.5, 15], label: 'Evangeline Meka: até 21×34,5×15 px (proporção da referência geométrica)' },
    titan: { size: [24, 36, 17], label: 'Titã: até 24×36×17 px' },
    recon: { size: [20.5, 37.5, 15], label: 'Recon: até 20,5×37,5×15 px (antenas contam na altura)' },
    paladinTech: { size: [23, 35.5, 15.5], label: 'Paladino Tech: até 23×35,5×15,5 px' },
    semModulos: { size: [19.5, 34.75, 12.5], label: 'Sem módulos: até 19,5×34,75×12,5 px' }
  });

  // Enquadramento único dos previews 3D: clássica e volumétrica usam a
  // mesma câmera (mesmos px de tela por px de modelo), para o corpo ter
  // exatamente o mesmo tamanho dos dois lados. Zoom multiplica os dois.
  const FRAME = Object.freeze({
    widthUnits: 30,
    heightUnits: 44,
    centerY: 17
  });

  function frameScale(width, height, zoom) {
    return Math.min(width / FRAME.widthUnits, height / FRAME.heightUnits) * (zoom || 1);
  }

  function boundsOf(items, boundsFn) {
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (const item of items) {
      const b = boundsFn(item);
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], b.min[i]);
        max[i] = Math.max(max[i], b.max[i]);
      }
    }
    return { min, max, size: max.map((v, i) => v - min[i]) };
  }

  // Quanto um conjunto de limites passa da silhueta da armadura vanilla,
  // por direção (0 = dentro). Altura visual compara o topo com 33,5 px.
  function overflowVsVanilla(bounds) {
    const v = VANILLA_ARMOR;
    return {
      left: Math.max(0, v.min[0] - bounds.min[0]),
      right: Math.max(0, bounds.max[0] - v.max[0]),
      top: Math.max(0, bounds.max[1] - v.max[1]),
      front: Math.max(0, bounds.max[2] - v.max[2]),
      back: Math.max(0, v.min[2] - bounds.min[2]),
      width: Math.max(0, bounds.size[0] - v.size[0]),
      depth: Math.max(0, bounds.size[2] - v.size[2])
    };
  }

  function pxToBlocks(px) {
    return px / PX_PER_BLOCK;
  }

  function formatPx(px) {
    return Number(px).toLocaleString('pt-BR', {
      minimumFractionDigits: 0, maximumFractionDigits: 2
    }) + ' px';
  }

  function formatSize(size) {
    const px = size.map(v => Number(v).toLocaleString('pt-BR', {
      minimumFractionDigits: 0, maximumFractionDigits: 2
    })).join('×') + ' px';
    const blocos = size.map(v => pxToBlocks(v).toLocaleString('pt-BR', {
      minimumFractionDigits: 2, maximumFractionDigits: 2
    })).join('×') + ' blocos';
    return px + ' (' + blocos + ')';
  }

  function withinLimits(bounds, presetKey, moduleCount, thickness, limitOverride) {
    const t = Number(thickness) || 1.25;
    const limite = limitOverride && Array.isArray(limitOverride.size)
      ? limitOverride
      : moduleCount === 0
      ? {
          // Sem módulos, só o casco passa da silhueta: a largura cresce
          // com a espessura escolhida, de forma declarada e proporcional.
          size: [16.5 + 2 * t, 32.75 + t, 8.5 + 2 * t],
          label: 'Sem módulos (espessura ' + t + ' px): até ' +
            (16.5 + 2 * t) + '×' + (32.75 + t) + '×' + (8.5 + 2 * t) + ' px'
        }
      : (ADVANCED_LIMITS[presetKey] || ADVANCED_LIMITS.evangelineMeka);
    return {
      ok: bounds.size.every((v, i) => v <= limite.size[i] + 1e-9),
      limite
    };
  }

  function scaleReport(bounds, presetKey, moduleCount, thickness, limitOverride) {
    const over = overflowVsVanilla(bounds);
    const check = withinLimits(bounds, presetKey, moduleCount, thickness, limitOverride);
    return {
      unit: 'px Minecraft (16 px = 1 bloco de textura)',
      vanillaBody: VANILLA_BODY.size.slice(),
      vanillaArmor: VANILLA_ARMOR.size.slice(),
      size: bounds.size.slice(),
      min: bounds.min.slice(),
      max: bounds.max.slice(),
      overflowVsVanillaArmor: over,
      limit: check.limite.label,
      withinDeclaredLimit: check.ok,
      note: 'Modelo clássico preservado como gabarito; só o volumétrico foi recalibrado para vestir o mesmo Steve.'
    };
  }

  const api = {
    PX_PER_BLOCK, VANILLA_BODY, VANILLA_ARMOR, ADVANCED_LIMITS, FRAME,
    frameScale, boundsOf, overflowVsVanilla, pxToBlocks,
    formatPx, formatSize, withinLimits, scaleReport
  };
  global.ArmorScale = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
