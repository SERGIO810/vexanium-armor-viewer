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
    { id: 'guiado', label: 'Criar guiado', icon: '✦',
      description: 'Linha, subestilo, efeito e geração passo a passo.' },
    { id: 'mao-livre', label: 'Mão livre', icon: '✎',
      description: 'Desenhe pixel a pixel nas layers e na capa.' },
    { id: 'partes', label: 'Partes e capa', icon: '⬢',
      description: 'Role, trave e ajuste cada parte, módulos e capa.' },
    { id: 'efeitos', label: 'Efeitos', icon: '◉',
      description: 'Tema animado, intensidade e Vanilla × GeckoLib.' },
    { id: 'comparar', label: 'Comparar', icon: '◐',
      description: 'Referência, diferença pixel a pixel e escala.' },
    { id: 'itens', label: 'Itens', icon: '⚔',
      description: 'Espada, cajado e vitrine na mesma linguagem.' },
    { id: 'exportar', label: 'Exportar', icon: '⇩',
      description: 'Arquivos agrupados por destino.' }
  ]);

  const LINES = Object.freeze({
    meka: {
      label: 'MEKA', classId: 'ciborgue', effect: 'tecnologico',
      description: 'Armadura modular de placas, núcleo e energia limpa.',
      tags: ['modular', 'placas', 'energia'],
      substyles: ['recon', 'tita', 'obsidian', 'eclipse', 'livre']
    },
    darkMedieval: {
      label: 'Dark Medieval', classId: 'chefeAbissal', effect: 'eclipse',
      description: 'Metal escuro, manto pesado, presença de chefe e sombra.',
      tags: ['dark', 'medieval', 'pesado'],
      substyles: ['obsidian', 'eclipse', 'ceifador', 'tita', 'livre']
    },
    sagrado: {
      label: 'Sagrado', classId: 'paladino', effect: 'sagrado',
      description: 'Metal claro, halo, estandarte e luz dourada focal.',
      tags: ['luz', 'nobre', 'estandarte'],
      substyles: ['paladino', 'eclipse', 'soul', 'livre']
    },
    arcanoAlmas: {
      label: 'Arcano / Almas', classId: 'magoArcano', effect: 'alma',
      description: 'Capuz, manto, runas, cristal e wisps de alma.',
      tags: ['arcano', 'almas', 'tecido'],
      substyles: ['soul', 'eclipse', 'obsidian', 'livre']
    },
    ninja: {
      label: 'Ninja', classId: 'ninja', effect: 'nenhum',
      description: 'Máscara, faixas e silhueta enxuta para movimento.',
      tags: ['leve', 'furtivo', 'tecido'],
      substyles: ['recon', 'eclipse', 'obsidian', 'livre']
    },
    ciborgue: {
      label: 'Ciborgue', classId: 'ciborgue', effect: 'tecnologico',
      description: 'Exoesqueleto, viseira, sensores e reator.',
      tags: ['exoesqueleto', 'sensor', 'energia'],
      substyles: ['recon', 'tita', 'eclipse', 'livre']
    },
    morte: {
      label: 'Morte', classId: 'morte', effect: 'alma',
      description: 'Capuz rasgado, manto longo e lanterna de alma.',
      tags: ['ceifador', 'manto', 'alma'],
      substyles: ['ceifador', 'soul', 'eclipse', 'obsidian', 'livre']
    },
    evangeline: {
      label: 'Evangeline / ASJ', classId: 'evangeline', effect: 'tecnologico',
      description: 'Preto e azul ASJ NET, sinal, viseira e núcleo ciano.',
      tags: ['ASJ NET', 'sinal', 'energia'],
      substyles: ['recon', 'tita', 'eclipse', 'livre']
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
    livre: {
      label: 'Livre / Misturar', description: 'Repertório aberto: mistura formas de todas as linhas.',
      thicknessDelta: 0, creativityBonus: 30,
      favored: {}
    }
  });

  const EFFECTS = Object.freeze({
    tecnologico: { label: 'Tecnológico', theme: 'tecnologico' },
    flamejante: { label: 'Flamejante', theme: 'flamejante' },
    alma: { label: 'Alma / Mágico', theme: 'alma' },
    sagrado: { label: 'Sagrado', theme: 'sagrado' },
    eclipse: { label: 'Eclipse / Sombra', theme: 'eclipse' },
    nenhum: { label: 'Nenhum', theme: 'nenhum' }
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
    const substyle = SUBSTYLES[src.substyle] &&
      (compatible.includes(src.substyle) || src.substyle === 'livre')
      ? src.substyle : compatible[0];
    const secondaryLine = LINES[src.secondaryLine] && src.secondaryLine !== line
      ? src.secondaryLine : null;
    return {
      line,
      lineLabel: LINES[line].label,
      classId: LINES[line].classId,
      substyle,
      substyleLabel: SUBSTYLES[substyle].label,
      effect: EFFECTS[src.effect] ? src.effect : LINES[line].effect,
      creativity: Math.round(clamp(src.creativity, 0, 100, 65)),
      secondaryLine,
      secondaryLineLabel: secondaryLine ? LINES[secondaryLine].label : null,
      secondaryWeight: Math.round(clamp(src.secondaryWeight, 0, 80, secondaryLine ? 25 : 0))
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
    const lines = Object.keys(LINES);
    const line = lines[Math.floor(rng() * lines.length) % lines.length];
    const subs = compatibleSubstyles(line);
    const substyle = subs[Math.floor(rng() * subs.length) % subs.length];
    const effects = Object.keys(EFFECTS);
    const effect = rng() < 0.72
      ? LINES[line].effect
      : effects[Math.floor(rng() * effects.length) % effects.length];
    const others = lines.filter(item => item !== line);
    const secondaryLine = rng() < 0.45
      ? others[Math.floor(rng() * others.length) % others.length] : null;
    return normalizeTaxonomy({
      line, substyle, effect,
      creativity: 45 + Math.floor(rng() * 56),
      secondaryLine,
      secondaryWeight: secondaryLine ? 10 + Math.floor(rng() * 46) : 0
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
    volumetrico: { label: 'Volumétrico / Robótico (Meka)', showsClassic: false, showsVolumetric: true },
    ladoALado: { label: 'Lado a lado', showsClassic: true, showsVolumetric: true }
  });
  function normalizeViewMode(mode) {
    return VIEW_MODES[mode] ? mode : 'ladoALado';
  }

  const api = {
    AREAS, LINES, SUBSTYLES, EFFECTS, VIEW_MODES, normalizeViewMode,
    compatibleSubstyles, normalizeTaxonomy, taxonomyForLine,
    surpriseTaxonomy, createMenuState, activateArea, recipeTaxonomy
  };
  global.ArmorStudio = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
