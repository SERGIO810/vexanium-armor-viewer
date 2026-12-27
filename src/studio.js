'use strict';
/*
 * Estúdio da Fábrica: menus por função + taxonomia temática livre.
 *
 * A ordem é a que o designer usa para moldar:
 * linha principal -> subestilo -> efeito -> parte.
 * A taxonomia só organiza repertório, paleta e efeito; todo design
 * continua original e gerado proceduralmente na escala do Steve.
 */
(function (global) {
  const C = typeof module !== 'undefined' && module.exports
    ? require('./armor-core.js')
    : global.ArmorCore;

  const AREAS = Object.freeze([
    { id: 'guiado', label: 'Personagem', icon: '✦',
      description: 'Escolha o personagem, como na tela de seleção de um jogo.' },
    { id: 'mao-livre', label: 'Mão livre', icon: '✎',
      description: 'Desenhe pixel a pixel nas layers e na capa.' },
    { id: 'partes', label: 'Personalizar', icon: '⬢',
      description: 'Personalize o estilo por parte: setas, rolar, travar e miniaturas.' },
    { id: 'efeitos', label: 'Efeitos', icon: '◉',
      description: 'Tema animado, intensidade e Vanilla × GeckoLib.' },
    { id: 'comparar', label: 'Comparar', icon: '◐',
      description: 'Referência, diferença pixel a pixel e escala.' },
    { id: 'itens', label: 'Itens', icon: '⚔',
      description: 'Espada, cajado e vitrine na mesma linguagem.' },
    { id: 'exportar', label: 'Exportar', icon: '⇩',
      description: 'Arquivos agrupados por destino.' },
    { id: 'melhorias', label: 'Erros e melhorias', icon: '⚠',
      description: 'Erros classificados, backlog e arquitetura em camadas.' }
  ]);

  const LINES = Object.freeze({
    meka: {
      label: 'Robô', classId: 'ciborgue', effect: 'tecnologico',
      description: 'Armadura modular de placas, núcleo e energia limpa.',
      tags: ['modular', 'placas', 'energia'],
      palette: ['#475569', '#111827', '#38bdf8'],
      substyles: ['recon', 'tita', 'obsidian', 'eclipse', 'livre']
    },
    samurai: {
      label: 'Samurai', classId: 'samurai', effect: 'nenhum',
      description: 'Lamelas vermelhas/pretas, sode, kusazuri, kabuto e menpo/oni. Só armadura: katana é item do jogo. 3 arquétipos das referências.',
      tags: ['samurai', 'lamelas', 'sode', 'kabuto'],
      palette: ['#b91c1c', '#171717', '#f59e0b'],
      effects: ['nenhum', 'flamejante', 'eclipse'],
      accessories: ['Kabuto', 'Sode', 'Kusazuri'],
      substyles: ['ronin', 'shogun', 'obsidian']
    },
    darkMedieval: {
      label: 'Bárbaro', classId: 'chefeAbissal', effect: 'eclipse',
      description: 'Barbudo de peito nu e correias, fera de pele clara e mercenário de couro. 3 arquétipos das referências.',
      tags: ['bárbaro', 'barba', 'couro', 'correias'],
      palette: ['#78350f', '#292524', '#f59e0b'],
      effects: ['flamejante','eclipse','alma','nenhum'],
      accessories: ['Pele no ombro','Ombreira única','Correias cruzadas'],
      substyles: ['obsidian', 'tita', 'ceifador']
    },
    sagrado: {
      label: 'Sacerdote', classId: 'paladino', effect: 'sagrado',
      description: 'Ancião da cruz, estola roxa e manto branco; auréola/asas de luz opcionais.',
      tags: ['sacerdote', 'luz', 'manto'],
      palette: ['#e5e7eb', '#475569', '#facc15'],
      effects: ['sagrado','alma','nenhum'],
      accessories: ['Auréola','Asas de luz','Estandarte'],
      substyles: ['paladino', 'eclipse', 'soul']
    },
    arcanoAlmas: {
      label: 'Mago', classId: 'magoArcano', effect: 'alma',
      description: 'Manto carmesim, arcano de capa vermelha e sombra prateada.',
      tags: ['mago', 'runas', 'tecido'],
      palette: ['#4c1d95', '#1e1b4b', '#a78bfa'],
      effects: ['alma','eclipse','flamejante','sagrado'],
      accessories: ['Chapéu de mago','Runas','Capa longa'],
      substyles: ['soul', 'eclipse', 'obsidian']
    },
    ninja: {
      label: 'Ninja', classId: 'ninja', effect: 'nenhum',
      description: 'Capuz, máscara, cachecol e lamelas leves. Só armadura: kunai é item do jogo. 3 arquétipos: petróleo, sombra roxa e vulto negro.',
      tags: ['ninja', 'máscara', 'furtivo'],
      palette: ['#164e63', '#0b1220', '#a855f7'],
      effects: ['nenhum','eclipse','flamejante'],
      accessories: ['Cachecol','Máscara','Lamelas leves'],
      substyles: ['recon', 'eclipse', 'obsidian']
    },
    morte: {
      label: 'Morte', classId: 'morte', effect: 'alma',
      description: 'Capuz rasgado, manto longo e lanterna de alma.',
      tags: ['ceifador', 'manto', 'alma'],
      palette: ['#27272a', '#09090b', '#67e8f9'],
      substyles: ['ceifador', 'soul', 'eclipse', 'obsidian', 'livre']
    },
    ciborgue: {
      label: 'Robô', classId: 'ciborgue', effect: 'tecnologico',
      description: 'Combate carmesim, médico branco e glitch RGB — energia só nos focais.',
      tags: ['robô', 'núcleo', 'energia focal'],
      palette: ['#b91c1c', '#0a0a0a', '#22d3ee'],
      effects: ['tecnologico','flamejante','eclipse'],
      accessories: ['Mochila jetpack','Antenas','Núcleo'],
      substyles: ['recon', 'tita', 'eclipse']
    },
    evangeline: {
      label: 'Evangeline / ASJ', classId: 'evangeline', effect: 'tecnologico',
      description: 'Preto e azul ASJ NET, sinal, viseira e núcleo ciano.',
      tags: ['ASJ NET', 'sinal', 'energia'],
      palette: ['#1e40af', '#0f172a', '#22d3ee'],
      effects: ['tecnologico','eclipse'],
      accessories: ['Sensor','Cristal','Sinal ASJ'],
      substyles: ['recon', 'tita', 'eclipse']
    },
    simbionte: {
      label: 'Simbionte', classId: 'simbionte', effect: 'alma',
      description: 'Casca orgânica escura, maw, tentáculos e veias de alma.',
      tags: ['simbionte', 'orgânico', 'almas'],
      palette: ['#052a33', '#020a0e', '#25e6cf'],
      effects: ['alma','eclipse'],
      accessories: ['Tentáculos','Veias de alma','Garras'],
      substyles: ['soul', 'obsidian', 'ceifador', 'eclipse']
    }
  });

  const SUBSTYLES = Object.freeze({
    recon: {
      label: 'Recon', description: 'Leve, sensores, antenas e leitura rápida.',
      thicknessDelta: -0.25, creativityBonus: 8,
      favored: {
        capacete: ['antena', 'viseira'], visor: ['viseiraAngular', 'olhosSeparados'],
        peitoral: ['couraca', 'exoesqueleto'], bracos: ['bracadeiras', 'bracoMecanico'],
        calca: ['calca', 'faixas'], botas: ['botasLeves', 'propulsores'],
        capa: ['capaCurta', 'capaEstreita'], nucleo: ['reator', 'runa'],
        acessorio: ['sensor', 'cristalOmbro']
      }
    },
    tita: {
      label: 'Titã', description: 'Placas grandes, ombros fortes e núcleo dominante.',
      thicknessDelta: 0.45, creativityBonus: 4,
      favored: {
        capacete: ['elmo', 'chifres', 'coroa'], visor: ['faixaUnica', 'visorT'],
        peitoral: ['peitoralPesado', 'placas'], bracos: ['ombreiras', 'manoplas'],
        calca: ['perneiras', 'saiaLonga'], botas: ['botasPesadas', 'botas'],
        capa: ['capaLonga', 'capaDupla'], nucleo: ['reator', 'olho', 'coracao'],
        acessorio: ['ombreiraUnica', 'estandarte']
      }
    },
    obsidian: {
      label: 'Obsidian', description: 'Preto vítreo, arestas duras e brilho contido.',
      thicknessDelta: 0.15, creativityBonus: 12,
      favored: {
        capacete: ['elmo', 'chifres', 'mascara'], visor: ['mascaraFenda', 'faixaUnica'],
        peitoral: ['placas', 'couraca', 'peitoralPesado'], bracos: ['ombreiras', 'garras'],
        calca: ['perneiras', 'saiaRasgada'], botas: ['botasPesadas', 'garras'],
        capa: ['mantoRasgado', 'capaLonga'], nucleo: ['olho', 'cristal'],
        acessorio: ['corrente', 'ombreiraUnica']
      }
    },
    eclipse: {
      label: 'Eclipse', description: 'Contraste de sombra e coroa de luz no contorno.',
      thicknessDelta: 0, creativityBonus: 18,
      favored: {
        capacete: ['halo', 'coroa', 'capuz'], visor: ['haloOlhos', 'visorCruz'],
        peitoral: ['manto', 'placas'], bracos: ['mangas', 'ombreiras'],
        calca: ['saiaLonga', 'saiaRasgada'], botas: ['botas', 'botasLeves'],
        capa: ['capaDupla', 'capaLonga'], nucleo: ['orbe', 'olho', 'runa'],
        acessorio: ['cristalOmbro', 'lanterna']
      }
    },
    soul: {
      label: 'Soul / Almas', description: 'Wisps, coração, lanterna e veias de alma.',
      thicknessDelta: -0.1, creativityBonus: 16,
      favored: {
        capacete: ['capuzRasgado', 'capuz', 'mascara'], visor: ['olhosSeparados', 'haloOlhos'],
        peitoral: ['manto', 'tunica'], bracos: ['mangas', 'garras'],
        calca: ['saiaRasgada', 'saiaLonga'], botas: ['botasLeves', 'garras'],
        capa: ['mantoRasgado', 'capaDupla'], nucleo: ['coracao', 'orbe', 'cristal'],
        acessorio: ['lanterna', 'frasco', 'corrente']
      }
    },
    paladino: {
      label: 'Paladino', description: 'Couraça nobre, capa de estandarte e luz focal.',
      thicknessDelta: 0.25, creativityBonus: 6,
      favored: {
        capacete: ['coroa', 'halo', 'elmo'], visor: ['visorCruz', 'faixaUnica'],
        peitoral: ['placas', 'couraca'], bracos: ['ombreiras', 'manoplas'],
        calca: ['perneiras', 'saiaLonga'], botas: ['botasPesadas', 'botas'],
        capa: ['capaLonga', 'capaDupla'], nucleo: ['cristal', 'runa'],
        acessorio: ['estandarte', 'corrente']
      }
    },
    ceifador: {
      label: 'Ceifador', description: 'Manto longo, máscara, garras e silhueta de morte.',
      thicknessDelta: -0.15, creativityBonus: 14,
      favored: {
        capacete: ['capuzRasgado', 'mascara'], visor: ['mascaraFenda', 'olhosSeparados'],
        peitoral: ['manto', 'tunica'], bracos: ['mangas', 'garras'],
        calca: ['saiaRasgada', 'saiaLonga'], botas: ['botasLeves', 'garras'],
        capa: ['mantoRasgado', 'capaLonga'], nucleo: ['coracao', 'olho'],
        acessorio: ['lanterna', 'corrente']
      }
    },
    ronin: {
      label: 'Ronin', description: 'Leve e errante: kabuto, menpo e lamelas enxutas.',
      thicknessDelta: -0.15, creativityBonus: 8,
      favored: {
        capacete: ['kabuto', 'faixaCabeca'], visor: ['olhosSeparados', 'mascaraFenda'],
        peitoral: ['lamelas', 'couraca'], bracos: ['bracadeiras', 'ombreiras'],
        calca: ['calca', 'faixas'], botas: ['botasLeves', 'botas'],
        capa: ['capaEstreita', 'capaLonga'], nucleo: ['runa', 'cristal'],
        acessorio: ['estandarte', 'corrente']
      }
    },
    shogun: {
      label: 'Shogun', description: 'Lamelas pesadas, kabuto imponente e estandarte.',
      thicknessDelta: 0.35, creativityBonus: 4,
      favored: {
        capacete: ['kabuto', 'elmo'], visor: ['faixaUnica', 'visorT'],
        peitoral: ['lamelas', 'placas'], bracos: ['ombreiras', 'manoplas'],
        calca: ['perneiras', 'calca'], botas: ['botas', 'botasPesadas'],
        capa: ['capaLonga', 'capaEstandarte'], nucleo: ['cristal', 'chama'],
        acessorio: ['estandarte', 'corrente']
      }
    },
    livre: {
      label: 'Livre / Misturar', description: 'Repertório aberto: mistura formas de todas as linhas.',
      thicknessDelta: 0, creativityBonus: 30,
      favored: {}
    }
  });

  const EFFECTS = Object.freeze({
    tecnologico: { label: 'Tecnológico', theme: 'tecnologico', description: 'Energia limpa em viseira, núcleo e juntas.' },
    flamejante: { label: 'Flamejante', theme: 'flamejante', description: 'Chama contida nos pontos focais.' },
    alma: { label: 'Alma / Mágico', theme: 'alma', description: 'Wisps e brilho de alma nos focais.' },
    sagrado: { label: 'Sagrado', theme: 'sagrado', description: 'Luz dourada focal, halo e estandarte.' },
    eclipse: { label: 'Eclipse / Sombra', theme: 'eclipse', description: 'Contraste de sombra com coroa de luz.' },
    nenhum: { label: 'Nenhum', theme: 'nenhum', description: 'Sem efeito animado: só forma e cor.' }
  });

  function clamp(value, min, max, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  }

  function compatibleSubstyles(lineId) {
    const line = LINES[lineId] || LINES.evangeline;
    return line.substyles.slice();
  }

  function normalizeTaxonomy(input) {
    const src = input || {};
    const line = LINES[src.line] ? src.line : 'evangeline';
    const compatible = compatibleSubstyles(line);
    // Escopo fechado do personagem: sem Livre/Misturar e sem tema
    // secundário — estilo só dentro da classe escolhida.
    const substyle = SUBSTYLES[src.substyle] && compatible.includes(src.substyle)
      ? src.substyle : compatible[0];
    const secondaryLine = null;
    return {
      line,
      lineLabel: LINES[line].label,
      classId: LINES[line].classId,
      substyle,
      substyleLabel: SUBSTYLES[substyle].label,
      effect: EFFECTS[src.effect] &&
        (!LINES[line].effects || LINES[line].effects.includes(src.effect))
        ? src.effect : LINES[line].effect,
      creativity: Math.round(clamp(src.creativity, 0, 100, 65)),
      secondaryLine,
      secondaryLineLabel: secondaryLine ? LINES[secondaryLine].label : null,
      secondaryWeight: secondaryLine
        ? Math.round(clamp(src.secondaryWeight, 0, 80, 25)) : 0
    };
  }

  function taxonomyForLine(lineId, patch) {
    const line = LINES[lineId] ? lineId : 'evangeline';
    return normalizeTaxonomy(Object.assign({
      line,
      substyle: compatibleSubstyles(line)[0],
      effect: LINES[line].effect,
      creativity: 65,
      secondaryLine: null,
      secondaryWeight: 0
    }, patch || {}, { line }));
  }

  function surpriseTaxonomy(seed) {
    const rng = C.rngFromSeed('studio-surprise:' + String(seed || 'vexanium'));
    const lines = CHARACTERS;
    const line = lines[Math.floor(rng() * lines.length) % lines.length];
    const subs = compatibleSubstyles(line);
    const substyle = subs[Math.floor(rng() * subs.length) % subs.length];
    const effects = LINES[line].effects || Object.keys(EFFECTS);
    const effect = effects[Math.floor(rng() * effects.length) % effects.length];
    return normalizeTaxonomy({
      line, substyle, effect,
      creativity: 45 + Math.floor(rng() * 56),
      secondaryLine: null, secondaryWeight: 0
    });
  }

  function createMenuState(activeArea) {
    return {
      activeArea: AREAS.some(area => area.id === activeArea) ? activeArea : 'guiado',
      history: []
    };
  }

  function activateArea(state, areaId) {
    const current = state || createMenuState();
    if (!AREAS.some(area => area.id === areaId)) return current;
    if (current.activeArea === areaId) return current;
    return {
      activeArea: areaId,
      history: (current.history || []).concat(current.activeArea).slice(-20)
    };
  }

  // ---- Fluxo de jogo: escolher personagem -> personalizar ----
  // Elenco principal + extras (Evangeline/ASJ e Simbionte).
  const CHARACTERS = Object.freeze([
    'samurai', 'ninja', 'ciborgue', 'darkMedieval', 'sagrado',
    'arcanoAlmas', 'evangeline', 'simbionte'
  ]);
  function characterCard(lineId) {
    const line = LINES[lineId] ? lineId : 'evangeline';
    const def = LINES[line];
    return {
      line, label: def.label, classId: def.classId,
      description: def.description, tags: def.tags.slice(),
      palette: (def.palette || []).slice(), effect: def.effect,
      effectLabel: EFFECTS[def.effect].label,
      effects: (def.effects || Object.keys(EFFECTS)).slice(),
      accessories: (def.accessories || []).slice(),
      substyles: def.substyles.slice()
    };
  }
  function createGameFlow(selectedLine) {
    return {
      screen: 'personagem',
      selectedLine: LINES[selectedLine] ? selectedLine : 'evangeline'
    };
  }
  function selectCharacter(flow, lineId) {
    const current = flow || createGameFlow();
    if (!LINES[lineId]) return current;
    return { screen: current.screen, selectedLine: lineId };
  }
  function enterCustomization(flow) {
    const current = flow || createGameFlow();
    return { screen: 'personalizar', selectedLine: current.selectedLine };
  }
  function backToCharacterSelect(flow) {
    const current = flow || createGameFlow();
    return { screen: 'personagem', selectedLine: current.selectedLine };
  }
  // Conjuntos salvos por personagem e conjuntos nomeados (dados puros;
  // a interface guarda em localStorage e restaura ao trocar).
  function createCharacterSlots() { return {}; }
  function storeCharacterSlot(slots, lineId, data) {
    const next = Object.assign({}, slots || {});
    if (LINES[lineId]) next[lineId] = JSON.parse(JSON.stringify(data || {}));
    return next;
  }
  function readCharacterSlot(slots, lineId) {
    const data = slots && slots[lineId];
    return data ? JSON.parse(JSON.stringify(data)) : null;
  }
  function saveNamedSet(sets, name, data) {
    const next = Object.assign({}, sets || {});
    const nome = String(name || '').trim();
    if (nome) next[nome] = JSON.parse(JSON.stringify(data || {}));
    return next;
  }
  function removeNamedSet(sets, name) {
    const next = Object.assign({}, sets || {});
    delete next[name];
    return next;
  }

  function recipeTaxonomy(taxonomy) {
    const t = normalizeTaxonomy(taxonomy);
    return {
      linhaPrincipal: t.line,
      linhaPrincipalRotulo: t.lineLabel,
      subestilo: t.substyle,
      subestiloRotulo: t.substyleLabel,
      efeito: t.effect,
      criatividade: t.creativity,
      linhaSecundaria: t.secondaryLine,
      pesoLinhaSecundaria: t.secondaryWeight,
      ordem: ['linha principal', 'subestilo', 'efeito', 'parte']
    };
  }

  // Vista central: os dois modelos sempre comparáveis, mesma câmera/escala.
  const VIEW_MODES = Object.freeze({
    classico: { label: 'Clássico 64×32', showsClassic: true, showsVolumetric: false },
    volumetrico: { label: 'Volumétrico da classe ativa', showsClassic: false, showsVolumetric: true },
    ladoALado: { label: 'Lado a lado', showsClassic: true, showsVolumetric: true }
  });
  function normalizeViewMode(mode) {
    return VIEW_MODES[mode] ? mode : 'ladoALado';
  }

  const api = {
    AREAS, LINES, SUBSTYLES, EFFECTS, VIEW_MODES, normalizeViewMode,
    CHARACTERS, characterCard, createGameFlow, selectCharacter,
    enterCustomization, backToCharacterSelect, createCharacterSlots,
    storeCharacterSlot, readCharacterSlot, saveNamedSet, removeNamedSet,
    compatibleSubstyles, normalizeTaxonomy, taxonomyForLine,
    surpriseTaxonomy, createMenuState, activateArea, recipeTaxonomy
  };
  global.ArmorStudio = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
