'use strict';
/*
 * Classes/arquétipos, capa e rolagem de design por parte.
 *
 * Inspiração apenas conceitual (arquétipos de fantasia: mago arcano de
 * manto e capuz, chefe colossal/abissal de placas pesadas, ninja, morte,
 * ciborgue, paladino). Nenhum modelo, textura, pixel, nome de item ou
 * asset de Iron's Spells, Cataclysm ou qualquer outro mod é copiado, e
 * nada aqui promete compatibilidade com esses mods. Todo o design é
 * original e gerado proceduralmente na escala do Steve.
 *
 * Cada parte (capacete, peitoral, braços, calça, botas, capa, núcleo e
 * acessório) tem semente própria: rolar uma parte muda só ela, travar
 * preserva, "rolar tudo" respeita as travas e dá para desfazer.
 */
(function (global) {
  const C = typeof module !== 'undefined' && module.exports
    ? require('./armor-core.js')
    : global.ArmorCore;
  const STUDIO = typeof module !== 'undefined' && module.exports
    ? require('./studio.js')
    : global.ArmorStudio;

  const INSPIRATION_NOTE =
    'Estilos inspirados em arquétipos de fantasia (mago arcano, chefe ' +
    'abissal, ninja, morte, ciborgue, paladino). Design original gerado ' +
    'pela fábrica: nenhum modelo, textura ou asset de outro mod é ' +
    'copiado, e não há promessa de compatibilidade com esses mods.';

  const CAPE_NOTE =
    'Capa vestível de verdade exige mod/add-on/attachable, ou substituir ' +
    'a elytra/capa do perfil conforme a plataforma. No Vanilla, a capa ' +
    'vai desenhada nas costas da textura e como PNG de capa separado; ' +
    'no GeckoLib, como geometria + animação de balanço + glowmask.';

  // REGRA-MESTRA: a fábrica modela ARMADURA vestível (capacete,
  // peitoral, calça, botas, capa e relevos vestíveis da classe).
  // Armas/ferramentas/itens de mão ou costas NÃO entram no modelo
  // da armadura nem nas bibliotecas: no Minecraft existe o item
  // propriamente dito. Item só aparece como ícone separado na
  // vitrine de itens, nunca preso ao corpo.
  const WEAPONS_NOT_ARMOR = Object.freeze([
    'katanaCostas', 'kunaiShuriken', 'machadoCostas',
    'cajadoSagrado', 'cajadoArcano', 'katana', 'kunai', 'shuriken',
    'machado', 'cajado', 'espada', 'arco', 'foice'
  ]);
  const PARTS = Object.freeze({
    capacete: 'Capacete / capuz',
    visor: 'Visor / olhos',
    peitoral: 'Peitoral',
    bracos: 'Braços / ombreiras',
    calca: 'Calça',
    botas: 'Botas',
    capa: 'Capa',
    nucleo: 'Núcleo / efeito',
    acessorio: 'Acessório'
  });

  // Variantes originais por parte. A classe escolhe o repertório; a
  // semente da parte escolhe a variante dentro dele.
  const PART_VARIANTS = Object.freeze({
    capacete: Object.freeze({
      capuz: 'Capuz sombrio (rosto escondido)', capuzAberto: 'Capuz aberto (olhos visíveis)', elmo: 'Elmo fechado', viseira: 'Viseira tecnológica',
      mascara: 'Máscara', coroa: 'Coroa de pontas', chifres: 'Chifres curvos',
      antena: 'Antena sensor', halo: 'Halo luminoso', capuzRasgado: 'Capuz rasgado',
      crista: 'Crista central', capuzPontudo: 'Capuz pontudo', elmoAlado: 'Elmo com aletas',
      cabeloLongo: 'Cabelo longo escuro', cabeloGrisalho: 'Cabelo grisalho', cabeloBranco: 'Cabelo branco de mago', kabuto: 'Kabuto de samurai', kabutoOni: 'Kabuto oni com chifres',
      kabutoMaedate: 'Kabuto com maedate dourado', chapeuMago: 'Chapéu de mago', faixaCabeca: 'Faixa na cabeça'
    }),
    visor: Object.freeze({
      faixaUnica: 'Faixa única luminosa',
      olhosSeparados: 'Olhos separados',
      visorT: 'Visor em T',
      visorCruz: 'Visor em cruz',
      capuzSombra: 'Olhos sob a sombra do capuz',
      haloOlhos: 'Halo com olhos de luz',
      mascaraFenda: 'Máscara com fenda diagonal',
      mascaraOni: 'Máscara oni com dentes', menpoDourado: 'Menpo dourado',
      barba: 'Olhos e barba de bárbaro', barbaGrisalha: 'Barba grisalha de ancião',
      viseiraAngular: 'Viseira angular', mascaraBaixa: 'Máscara baixa (olhos visíveis)'
    }),
    peitoral: Object.freeze({
      manto: 'Manto sobre o peito', placas: 'Placas em degraus',
      couraca: 'Couraça lisa', tunica: 'Túnica com faixa',
      exoesqueleto: 'Exoesqueleto segmentado', peitoralPesado: 'Peitoral pesado de chefe',
      peitoralAssimetrico: 'Peitoral assimétrico', mantoCruzado: 'Manto cruzado',
      lamelas: 'Lamelas de samurai', lamelasLeves: 'Lamelas leves de ninja', peleFera: 'Pele de fera',
      peitoCorreias: 'Peito nu com correias de couro',
      tunicaCruz: 'Túnica preta com cruz dourada', tunicaEstola: 'Túnica com estola roxa',
      mantoBranco: 'Manto branco e dourado', mantoCarmesim: 'Manto vermelho com bordas douradas',
      tunicaAzul: 'Túnica azul-marinho com detalhes dourados',
      mantoSombra: 'Manto preto com detalhes prateados'
    }),
    bracos: Object.freeze({
      ombreiras: 'Ombreiras em camadas', mangas: 'Mangas largas',
      manoplas: 'Manoplas grandes', bracadeiras: 'Braçadeiras leves',
      garras: 'Garras', bracoMecanico: 'Braço mecânico',
      ombreirasPontudas: 'Ombreiras pontudas', mangasRasgadas: 'Mangas rasgadas',
      sode: 'Sode em placas lamelares'
    }),
    calca: Object.freeze({
      calca: 'Calça reforçada', saiaLonga: 'Saia longa de manto',
      faixas: 'Faixas enroladas', perneiras: 'Perneiras de placa',
      saiaRasgada: 'Saia rasgada', calcaAssimetrica: 'Calça assimétrica',
      joelheiras: 'Joelheiras grandes', kusazuri: 'Kusazuri em placas'
    }),
    botas: Object.freeze({
      botas: 'Botas reforçadas', botasLeves: 'Botas leves',
      botasPesadas: 'Botas pesadas', garras: 'Botas com garras',
      propulsores: 'Botas com propulsores', botasPontudas: 'Botas pontudas',
      botasAltas: 'Botas altas'
    }),
    capa: Object.freeze({
      capaLonga: 'Capa longa', capaCurta: 'Capa curta',
      mantoRasgado: 'Manto rasgado', capaDupla: 'Capa dupla em camadas',
      capaEstreita: 'Capa estreita', capaAssimetrica: 'Capa assimétrica',
      capaEstandarte: 'Capa estandarte'
    }),
    nucleo: Object.freeze({
      cristal: 'Cristal arcano', orbe: 'Orbe flutuante', reator: 'Reator circular',
      runa: 'Runa central', olho: 'Olho abissal', coracao: 'Coração pulsante',
      eclipse: 'Eclipse em anel', chama: 'Chama contida', cruzLuz: 'Cruz de luz'
    }),
    acessorio: Object.freeze({
      cristalOmbro: 'Cristal no ombro', ombreiraUnica: 'Ombreira única',
      corrente: 'Corrente com pingente', frasco: 'Frasco na cintura',
      sensor: 'Sensor lateral', lanterna: 'Lanterna de alma',
      estandarte: 'Mini estandarte nas costas', asasCurtas: 'Aletas curtas nas costas',
      livroCintura: 'Livro preso na cintura', cachecol: 'Cachecol',
      mochilaJetpack: 'Mochila jetpack',
      peleOmbro: 'Pele no ombro', cordaoDourado: 'Cordões dourados do samurai'
    })
  });

  /*
   * Tags de tema de cada variante: linha(s), subestilo(s) e efeito(s)
   * em que ela pode aparecer. É isto que faz a temática ser obedecida:
   * rolar/setas só sorteiam variante cujas tags batem com a linha +
   * subestilo + efeito escolhidos. Antes, criatividade >= 48 abria
   * metade do catálogo inteiro (e >= 82, tudo), o subestilo favorecia
   * variantes de outras linhas e o efeito não filtrava nada — por isso
   * vazava tema. Vazamento agora só em Livre/Misturar, tema secundário
   * com peso explícito ou tema próprio da parte, sempre rotulado.
   */
  const TODOS_EFEITOS = Object.freeze(Object.keys(STUDIO.EFFECTS));
  const tag = (lines, substyles, effects) => Object.freeze({
    lines: Object.freeze(lines.slice()),
    substyles: Object.freeze(substyles.slice()),
    effects: Object.freeze((effects || TODOS_EFEITOS).slice())
  });
  const VARIANT_TAGS = Object.freeze({
    capacete: Object.freeze({
      capuz: tag(['darkMedieval','arcanoAlmas','ninja','morte','simbionte','sagrado'], ['soul','ceifador','eclipse','obsidian','paladino']),
      capuzAberto: tag(['ninja','arcanoAlmas','sagrado'], ['recon','eclipse','soul','obsidian','paladino']),
      elmo: tag(['darkMedieval','sagrado','ciborgue','evangeline','arcanoAlmas'], ['tita','obsidian','paladino','recon','eclipse']),
      viseira: tag(['meka','ciborgue','evangeline'], ['recon','tita','eclipse','obsidian']),
      mascara: tag(['darkMedieval','ninja','morte','arcanoAlmas','simbionte'], ['obsidian','ceifador','soul','eclipse','recon']),
      coroa: tag(['darkMedieval','sagrado','arcanoAlmas'], ['tita','eclipse','paladino','obsidian','soul']),
      chifres: tag(['darkMedieval','morte','simbionte','arcanoAlmas'], ['tita','obsidian','ceifador','soul','eclipse']),
      antena: tag(['meka','ciborgue','evangeline'], ['recon','eclipse','tita']),
      halo: tag(['sagrado','arcanoAlmas'], ['eclipse','paladino','soul']),
      capuzRasgado: tag(['darkMedieval','morte','arcanoAlmas','simbionte'], ['ceifador','soul','obsidian','eclipse']),
      crista: tag(['darkMedieval','sagrado','ciborgue','evangeline','ninja'], ['tita','recon','paladino','obsidian','eclipse']),
      capuzPontudo: tag(['arcanoAlmas','morte','ninja','darkMedieval'], ['soul','ceifador','eclipse','recon']),
      elmoAlado: tag(['sagrado','darkMedieval','evangeline'], ['paladino','tita','eclipse','recon','obsidian','soul']),
      cabeloLongo: tag(['darkMedieval'], ['obsidian','tita','ceifador']),
      cabeloGrisalho: tag(['sagrado'], ['paladino','eclipse','soul']),
      cabeloBranco: tag(['arcanoAlmas'], ['soul','eclipse','obsidian']),
      kabuto: tag(['samurai'], ['ronin','shogun','obsidian']),
      kabutoOni: tag(['samurai'], ['obsidian','shogun','ronin']),
      kabutoMaedate: tag(['samurai'], ['shogun','ronin','obsidian']),
      chapeuMago: tag(['arcanoAlmas'], ['soul','eclipse','obsidian']),
      faixaCabeca: tag(['ninja'], ['recon','eclipse','obsidian'])
    }),
    visor: Object.freeze({
      faixaUnica: tag(['meka','ciborgue','evangeline'], ['recon','tita','eclipse','obsidian']),
      olhosSeparados: tag(['darkMedieval','sagrado','arcanoAlmas','ninja','morte','ciborgue','evangeline','simbionte','samurai'], ['recon','tita','obsidian','eclipse','soul','paladino','ceifador','ronin','shogun']),
      visorT: tag(['meka','ciborgue','evangeline'], ['tita','recon','obsidian','paladino','eclipse'], ['tecnologico','sagrado','eclipse','nenhum','flamejante']),
      visorCruz: tag(['sagrado','evangeline','ciborgue'], ['paladino','eclipse','soul','tita','obsidian','recon'], ['sagrado','alma','eclipse','tecnologico']),
      capuzSombra: tag(['arcanoAlmas','morte','darkMedieval','ninja','simbionte','sagrado'], ['soul','ceifador','eclipse','obsidian','paladino'], ['alma','eclipse','nenhum','flamejante','sagrado']),
      haloOlhos: tag(['sagrado','arcanoAlmas'], ['eclipse','soul','paladino'], ['sagrado','alma']),
      mascaraFenda: tag(['darkMedieval','ninja','morte','simbionte','arcanoAlmas'], ['obsidian','ceifador','recon','eclipse','soul'], ['eclipse','alma','nenhum','flamejante']),
      mascaraBaixa: tag(['ninja'], ['recon','eclipse','obsidian'], ['nenhum','eclipse','alma','flamejante']),
      viseiraAngular: tag(['meka','ciborgue','evangeline'], ['recon','eclipse','tita','obsidian'], ['tecnologico','eclipse','nenhum','flamejante','sagrado','alma']),
      mascaraOni: tag(['samurai'], ['obsidian','shogun','ronin'], ['eclipse','flamejante','nenhum']),
      menpoDourado: tag(['samurai'], ['shogun','ronin','obsidian'], ['flamejante','nenhum','eclipse']),
      barba: tag(['darkMedieval'], ['obsidian','tita','ceifador'], ['nenhum','flamejante','eclipse','alma']),
      barbaGrisalha: tag(['sagrado'], ['paladino','eclipse','soul'], ['sagrado','alma','nenhum','eclipse'])
    }),
    peitoral: Object.freeze({
      manto: tag(['darkMedieval','arcanoAlmas','morte','sagrado','simbionte'], ['soul','ceifador','eclipse','obsidian','paladino']),
      placas: tag(['darkMedieval','sagrado','ciborgue','evangeline','simbionte','samurai'], ['tita','obsidian','paladino','recon','eclipse','soul','ronin','shogun']),
      couraca: tag(['sagrado','ninja','ciborgue','evangeline','darkMedieval','samurai'], ['recon','paladino','obsidian','eclipse','ronin','shogun']),
      tunica: tag(['arcanoAlmas','ninja','morte','darkMedieval','sagrado'], ['soul','ceifador','recon','eclipse','obsidian']),
      exoesqueleto: tag(['meka','ciborgue','evangeline','simbionte'], ['recon','tita','eclipse','obsidian','soul']),
      peitoralPesado: tag(['darkMedieval','sagrado','simbionte'], ['tita','obsidian','paladino','eclipse']),
      peitoralAssimetrico: tag(['darkMedieval','ninja','arcanoAlmas','morte','simbionte','ciborgue'], ['eclipse','obsidian','soul','ceifador','recon']),
      mantoCruzado: tag(['arcanoAlmas','ninja','morte','darkMedieval','sagrado'], ['soul','ceifador','eclipse','recon','paladino']),
      lamelas: tag(['samurai'], ['ronin','shogun','obsidian']),
      lamelasLeves: tag(['ninja'], ['recon','eclipse','obsidian']),
      peleFera: tag(['darkMedieval'], ['obsidian','tita','ceifador']),
      peitoCorreias: tag(['darkMedieval'], ['obsidian','tita','ceifador']),
      tunicaCruz: tag(['sagrado'], ['paladino','eclipse','soul']),
      tunicaEstola: tag(['sagrado'], ['eclipse','paladino','soul']),
      mantoBranco: tag(['sagrado'], ['soul','paladino','eclipse']),
      mantoCarmesim: tag(['arcanoAlmas'], ['obsidian','soul','eclipse']),
      tunicaAzul: tag(['arcanoAlmas'], ['soul','eclipse','obsidian']),
      mantoSombra: tag(['arcanoAlmas'], ['eclipse','obsidian','soul'])
    }),
    bracos: Object.freeze({
      ombreiras: tag(['darkMedieval','sagrado','ciborgue','evangeline','simbionte','samurai'], ['tita','obsidian','paladino','eclipse','recon','soul','ronin','shogun']),
      mangas: tag(['arcanoAlmas','ninja','morte','darkMedieval','sagrado'], ['soul','ceifador','eclipse','recon','obsidian','paladino']),
      manoplas: tag(['darkMedieval','sagrado','ciborgue','evangeline','samurai'], ['tita','paladino','obsidian','recon','eclipse','ronin','shogun','ceifador']),
      bracadeiras: tag(['ninja','ciborgue','evangeline','arcanoAlmas','morte','sagrado','samurai','darkMedieval'], ['recon','eclipse','soul','ceifador','obsidian','ronin','shogun','tita']),
      garras: tag(['darkMedieval','ninja','morte','simbionte','arcanoAlmas'], ['obsidian','ceifador','soul','eclipse','recon','tita']),
      bracoMecanico: tag(['meka','ciborgue','evangeline','simbionte'], ['recon','tita','eclipse','obsidian']),
      ombreirasPontudas: tag(['darkMedieval','simbionte','morte'], ['tita','obsidian','ceifador','eclipse']),
      mangasRasgadas: tag(['morte','darkMedieval','arcanoAlmas','simbionte','ninja'], ['ceifador','soul','obsidian','eclipse']),
      sode: tag(['samurai'], ['ronin','shogun','obsidian'])
    }),
    calca: Object.freeze({
      calca: tag(['ninja','ciborgue','evangeline','arcanoAlmas','sagrado','morte','samurai','darkMedieval'], ['recon','tita','paladino','eclipse','soul','ceifador','ronin','shogun','obsidian','ceifador']),
      saiaLonga: tag(['darkMedieval','arcanoAlmas','morte','sagrado'], ['soul','ceifador','eclipse','tita','paladino','obsidian']),
      faixas: tag(['ninja','arcanoAlmas','morte','ciborgue','samurai','darkMedieval'], ['recon','eclipse','soul','ceifador','obsidian','ronin','shogun','tita']),
      perneiras: tag(['darkMedieval','sagrado','ciborgue','evangeline','simbionte','samurai'], ['tita','obsidian','paladino','recon','eclipse','soul','ronin','shogun']),
      saiaRasgada: tag(['darkMedieval','morte','arcanoAlmas','simbionte'], ['ceifador','soul','obsidian','eclipse']),
      calcaAssimetrica: tag(['ninja','darkMedieval','ciborgue','simbionte','morte'], ['recon','eclipse','obsidian','ceifador','soul']),
      joelheiras: tag(['ciborgue','evangeline','ninja','darkMedieval','sagrado'], ['recon','tita','paladino','obsidian','eclipse']),
      kusazuri: tag(['samurai'], ['ronin','shogun','obsidian'])
    }),
    botas: Object.freeze({
      botas: tag(['darkMedieval','sagrado','arcanoAlmas','ninja','ciborgue','evangeline','morte','simbionte','samurai'], ['recon','tita','obsidian','eclipse','soul','paladino','ceifador','ronin','shogun']),
      botasLeves: tag(['ninja','arcanoAlmas','morte','ciborgue','evangeline','sagrado','samurai'], ['recon','soul','ceifador','eclipse','ronin','shogun','obsidian']),
      botasPesadas: tag(['darkMedieval','sagrado','ciborgue','evangeline','simbionte','samurai'], ['tita','obsidian','paladino','eclipse','ceifador','ronin','shogun']),
      garras: tag(['darkMedieval','ninja','morte','simbionte','arcanoAlmas'], ['obsidian','ceifador','soul','eclipse','recon','tita']),
      propulsores: tag(['meka','ciborgue','evangeline'], ['recon','tita','eclipse','obsidian']),
      botasPontudas: tag(['darkMedieval','ninja','sagrado','morte','simbionte'], ['obsidian','eclipse','paladino','ceifador','soul']),
      botasAltas: tag(['sagrado','arcanoAlmas','darkMedieval','ninja','evangeline','morte'], ['paladino','eclipse','soul','recon','ceifador','obsidian'])
    }),
    capa: Object.freeze({
      capaLonga: tag(['darkMedieval','sagrado','arcanoAlmas','morte','evangeline','simbionte','ciborgue','samurai'], ['tita','eclipse','soul','paladino','ceifador','obsidian','ronin','shogun']),
      capaCurta: tag(['ninja','ciborgue','evangeline','samurai'], ['recon','eclipse','obsidian','tita','ronin','shogun']),
      mantoRasgado: tag(['darkMedieval','morte','arcanoAlmas','simbionte'], ['ceifador','soul','obsidian','eclipse','tita']),
      capaDupla: tag(['sagrado','arcanoAlmas','evangeline','darkMedieval'], ['eclipse','paladino','soul','tita','obsidian']),
      capaEstreita: tag(['ninja','ciborgue','evangeline','morte','samurai'], ['recon','eclipse','ceifador','obsidian','ronin','shogun','tita']),
      capaAssimetrica: tag(['darkMedieval','ninja','arcanoAlmas','simbionte','ciborgue','samurai'], ['eclipse','obsidian','soul','recon','ceifador','ronin','shogun']),
      capaEstandarte: tag(['sagrado','darkMedieval','evangeline','samurai'], ['paladino','tita','eclipse','obsidian','ronin','shogun'])
    }),
    nucleo: Object.freeze({
      cristal: tag(['arcanoAlmas','sagrado','evangeline','ciborgue','ninja','darkMedieval','morte','simbionte','samurai'], ['soul','paladino','eclipse','recon','tita','obsidian','ceifador','ronin','shogun'], ['alma','sagrado','tecnologico','nenhum','flamejante','eclipse']),
      orbe: tag(['arcanoAlmas','sagrado','morte','darkMedieval'], ['soul','eclipse','paladino','ceifador'], ['alma','sagrado','eclipse','nenhum']),
      reator: tag(['meka','ciborgue','evangeline'], ['recon','tita','eclipse','obsidian'], ['tecnologico','flamejante']),
      runa: tag(['arcanoAlmas','sagrado','ninja','morte','evangeline','darkMedieval','ciborgue','simbionte','samurai'], ['soul','paladino','recon','ceifador','eclipse','tita','obsidian','ronin','shogun'], ['alma','sagrado','tecnologico','nenhum','eclipse','flamejante']),
      olho: tag(['darkMedieval','morte','simbionte','arcanoAlmas'], ['obsidian','eclipse','ceifador','soul','tita'], ['eclipse','alma','flamejante']),
      coracao: tag(['morte','simbionte','darkMedieval','arcanoAlmas'], ['soul','ceifador','eclipse','tita','obsidian'], ['alma','flamejante','eclipse']),
      eclipse: tag(['darkMedieval','arcanoAlmas','sagrado','morte','simbionte'], ['eclipse','obsidian','soul','ceifador'], ['eclipse','alma','sagrado']),
      chama: tag(['darkMedieval','sagrado','ninja','arcanoAlmas','morte','samurai'], ['eclipse','paladino','soul','ceifador','tita','obsidian','recon','ronin','shogun'], ['flamejante','sagrado','alma','eclipse']),
      cruzLuz: tag(['sagrado'], ['paladino','eclipse','soul'], ['sagrado','alma','nenhum','eclipse'])
    }),
    acessorio: Object.freeze({
      cristalOmbro: tag(['arcanoAlmas','sagrado','evangeline','simbionte'], ['soul','eclipse','recon','paladino','obsidian','tita','ceifador']),
      ombreiraUnica: tag(['darkMedieval','sagrado','simbionte','ciborgue','evangeline'], ['tita','obsidian','paladino','eclipse','recon','soul','ceifador']),
      corrente: tag(['darkMedieval','arcanoAlmas','ninja','morte','sagrado','evangeline','simbionte','ciborgue','samurai'], ['obsidian','soul','ceifador','eclipse','paladino','recon','tita','ronin','shogun']),
      frasco: tag(['arcanoAlmas','ninja','morte'], ['soul','recon','ceifador','eclipse'], ['alma','nenhum','flamejante','eclipse','sagrado']),
      sensor: tag(['meka','ciborgue','evangeline'], ['recon','eclipse','tita','obsidian'], ['tecnologico','eclipse','nenhum','flamejante','sagrado','alma']),
      lanterna: tag(['morte','arcanoAlmas','darkMedieval','simbionte'], ['soul','ceifador','eclipse','obsidian'], ['alma','flamejante','eclipse','nenhum']),
      estandarte: tag(['sagrado','darkMedieval','evangeline','samurai'], ['paladino','tita','eclipse','obsidian','ronin','shogun'], ['sagrado','nenhum','tecnologico','flamejante','eclipse','alma']),
      asasCurtas: tag(['darkMedieval','sagrado','simbionte','evangeline','arcanoAlmas'], ['eclipse','tita','obsidian','paladino','soul','ceifador'], ['eclipse','alma','sagrado','tecnologico','flamejante','nenhum']),
      livroCintura: tag(['arcanoAlmas','sagrado','morte'], ['soul','paladino','ceifador','eclipse'], ['alma','sagrado','nenhum','eclipse']),
      cachecol: tag(['ninja'], ['recon','eclipse','obsidian']),
      mochilaJetpack: tag(['ciborgue'], ['recon','tita','eclipse']),
      peleOmbro: tag(['darkMedieval'], ['obsidian','tita','ceifador']),
      cordaoDourado: tag(['samurai'], ['ronin','shogun','obsidian'])
    })
  });

  // Diretrizes por classe (docs/DIRETRIZES-CLASSES.md): o que vai em
  // cada classe, para não misturar. faceMode declara como o rosto
  // aparece: aberto (olhos do personagem visíveis), máscara,
  // sombrio (rosto escondido, só brilho focal) ou visor.
  const FACE_MODES = Object.freeze({
    capacete: Object.freeze({
      capuz: 'sombrio', capuzAberto: 'aberto', elmo: 'máscara',
      viseira: 'visor', mascara: 'máscara', coroa: 'aberto',
      chifres: 'aberto', antena: 'visor', halo: 'aberto',
      capuzRasgado: 'sombrio', crista: 'aberto', capuzPontudo: 'sombrio',
      elmoAlado: 'máscara', cabeloLongo: 'aberto',
      cabeloGrisalho: 'aberto', cabeloBranco: 'aberto',
      kabuto: 'máscara', kabutoOni: 'máscara', kabutoMaedate: 'máscara',
      chapeuMago: 'sombrio', faixaCabeca: 'aberto'
    }),
    visor: Object.freeze({
      faixaUnica: 'visor', olhosSeparados: 'aberto', visorT: 'visor',
      visorCruz: 'visor', capuzSombra: 'sombrio', haloOlhos: 'visor',
      mascaraFenda: 'máscara', mascaraBaixa: 'máscara', mascaraOni: 'máscara',
      menpoDourado: 'máscara', barba: 'aberto', barbaGrisalha: 'aberto',
      viseiraAngular: 'visor'
    })
  });
  const CLASS_GUIDELINES = Object.freeze({
    samurai: { resumo: 'Lamelas, sode, kusazuri, kabuto/maedate e menpo. Capacete só kabuto; visor só olhos/menpo/oni.',
      proibidas: ['capuz', 'capuzAberto', 'capuzPontudo', 'capuzRasgado',
        'chapeuMago', 'reator', 'viseira', 'viseiraAngular', 'antena',
        'mochilaJetpack', 'sensor', 'barba', 'mangas', 'elmo',
        'faixaCabeca', 'faixaUnica', 'visorT', 'visorCruz',
        'mascaraFenda', 'katanaCostas'] },
    ninja: { resumo: 'Capuz/máscara/tecido leve como o Mago, armadura leve ' +
        'parecida com a do Samurai (lamelas pequenas, protetores, correias), ' +
        'cachecol e correias.',
      proibidas: ['kabuto', 'kabutoOni', 'kabutoMaedate', 'sode', 'kusazuri',
        'reator', 'viseira', 'viseiraAngular', 'faixaUnica', 'visorT',
        'chapeuMago', 'barba',
        'barbaGrisalha', 'mochilaJetpack'] },
    ciborgue: { resumo: 'Acessórios tecnológicos e visor da armadura: visor ' +
        'luminoso, núcleo, antenas, jetpack, energia só nos focais.',
      proibidas: ['capuz', 'capuzAberto', 'capuzPontudo', 'capuzRasgado',
        'chapeuMago', 'barba', 'barbaGrisalha', 'cabeloLongo',
        'cabeloGrisalho', 'cabeloBranco', 'mangas', 'manto', 'mantoBranco',
        'mantoCarmesim', 'mantoSombra', 'tunica', 'tunicaCruz',
        'tunicaEstola', 'tunicaAzul', 'peleFera', 'peitoCorreias',
        'cachecol', 'katanaCostas', 'cajadoSagrado', 'cajadoArcano',
        'kunaiShuriken', 'machadoCostas'] },
    darkMedieval: { resumo: 'Barba, cintos, calças, couro, correias cruzadas, ' +
        'pele e ombreira única.',
      proibidas: ['viseira', 'viseiraAngular', 'visorT', 'visorCruz', 'faixaUnica',
        'reator', 'antena', 'manto', 'mantoBranco', 'mantoCarmesim',
        'mantoSombra', 'chapeuMago', 'capuzPontudo', 'mochilaJetpack',
        'sensor', 'halo'] },
    sagrado: { resumo: 'Túnica/estola/cruz, auréola e asas de luz com ' +
        'adicionar/remover; sem armadura pesada.',
      proibidas: ['manoplas', 'ombreirasPontudas', 'exoesqueleto', 'reator',
        'viseira', 'viseiraAngular', 'katanaCostas', 'machadoCostas',
        'peitoCorreias', 'kabuto', 'sode', 'kusazuri'] },
    arcanoAlmas: { resumo: 'Manto/capuz/capa e runas focais; capuz ' +
        'aberto mostra os olhos, sombrio esconde.',
      proibidas: ['reator', 'viseira', 'viseiraAngular', 'antena',
        'mochilaJetpack', 'kabuto', 'kabutoOni', 'kabutoMaedate', 'sode',
        'kusazuri', 'peitoCorreias', 'barba', 'sensor'] },
    evangeline: { resumo: 'Identidade ASJ NET tecnológica limpa.',
      proibidas: ['barba', 'chapeuMago', 'peitoCorreias', 'katanaCostas'] },
    simbionte: { resumo: 'Casca orgânica, almas e aura; sem tecnologia.',
      proibidas: ['reator', 'viseira', 'antena', 'mochilaJetpack', 'sensor'] }
  });

  /*
   * Biblioteca de dependências POR CLASSE (pedido do Sergio): cada
   * ícone/opção de seleção (ombreira, antenas, capa etc.) pertence a
   * UMA classe. Não existe módulo global sem dono: a UI só lista a
   * biblioteca da classe ativa, rolar só sorteia dentro dela e o
   * relevo volumétrico é filtrado por ela — Samurai nunca ganha
   * viseira/antena/núcleo de robô. `relief` é a forma de relevo que o
   * item liga no volumétrico; capa/extra ligam capa/auréola/asas.
   */
  const lib = (id, label, icon, relief, padrao, kind) => Object.freeze({
    id, label, icon, relief: relief || null,
    padrao: !!padrao, kind: kind || (relief ? 'relevo' : 'extra')
  });
  const CLASS_LIBRARIES = Object.freeze({
    samurai: Object.freeze([
      lib('samurai:sode', 'Sode (ombreiras em placas)', '⬢', 'pauldrons', true),
      lib('samurai:kusazuri', 'Kusazuri (saia de placas)', '▤', 'waistSkirts', true),
      lib('samurai:kote', 'Kote (proteção dos braços)', '⬣', 'gauntlets', true),
      lib('samurai:suneate', 'Suneate (proteção das canelas)', '▥', 'kneePads', true),
      lib('samurai:capa-campanha', 'Capa curta de campanha', '⚑', null, true, 'capa'),
      lib('samurai:estandarte', 'Estandarte nas costas', '⚐', 'backFins', false)
    ]),
    ninja: Object.freeze([
      lib('ninja:lamelas-leves', 'Lamelas leves nos ombros', '⬢', 'pauldrons', false),
      lib('ninja:protetores-braco', 'Protetores de braço e correias', '⬣', 'gauntlets', true),
      lib('ninja:protetores-perna', 'Protetores de perna', '▥', 'kneePads', true),
      lib('ninja:cachecol', 'Cachecol', '≈', 'backFins', false),
      lib('ninja:capa-curta', 'Capa curta do ninja', '⚑', null, true, 'capa')
    ]),
    ciborgue: Object.freeze([
      lib('robo:viseira', 'Viseira do robô', '◉', 'visor', true),
      lib('robo:antenas', 'Antenas e sensores', '⌁', 'antennae', false),
      lib('robo:nucleo', 'Núcleo de energia', '⬣', 'core', true),
      lib('robo:jetpack', 'Mochila jetpack', '⬢', 'jetpack', false),
      lib('robo:aletas', 'Aletas nas costas', '≋', 'backFins', false),
      lib('robo:manoplas', 'Manoplas mecânicas', '⬣', 'gauntlets', true),
      lib('robo:joelheiras', 'Joelheiras mecânicas', '▥', 'kneePads', true),
      lib('robo:botas-propulsoras', 'Botas propulsoras', '▤', 'reinforcedBoots', true),
      lib('robo:ombreiras', 'Ombreiras mecânicas', '⬢', 'pauldrons', true),
      lib('robo:placas-cintura', 'Placas da cintura', '▤', 'waistSkirts', false),
      lib('robo:capa-tecnica', 'Capa técnica do robô', '⚑', null, false, 'capa')
    ]),
    meka: Object.freeze([
      lib('robo:viseira', 'Viseira do robô', '◉', 'visor', true),
      lib('robo:antenas', 'Antenas e sensores', '⌁', 'antennae', false),
      lib('robo:nucleo', 'Núcleo de energia', '⬣', 'core', true),
      lib('robo:jetpack', 'Mochila jetpack', '⬢', 'jetpack', true),
      lib('robo:aletas', 'Aletas nas costas', '≋', 'backFins', false),
      lib('robo:ombreiras', 'Ombreiras mecânicas', '⬢', 'pauldrons', true),
      lib('robo:manoplas', 'Manoplas mecânicas', '⬣', 'gauntlets', true),
      lib('robo:joelheiras', 'Joelheiras mecânicas', '▥', 'kneePads', true),
      lib('robo:botas-propulsoras', 'Botas propulsoras', '▤', 'reinforcedBoots', true)
    ]),
    darkMedieval: Object.freeze([
      lib('barbaro:ombreira-unica', 'Ombreira única de metal', '⬢', 'pauldrons', true),
      lib('barbaro:correias-cruzadas', 'Correias cruzadas de couro', '✕', 'gauntlets', true),
      lib('barbaro:cinto-faixas', 'Cinto largo e faixas', '▤', 'waistSkirts', true),
      lib('barbaro:joelheiras-couro', 'Joelheiras de couro', '▥', 'kneePads', false),
      lib('barbaro:botas-couro', 'Botas pesadas de couro', '▤', 'reinforcedBoots', true),
      lib('barbaro:pele-ombro', 'Pele no ombro', '≋', 'backFins', false),
      lib('barbaro:capa-pele', 'Capa de pele', '⚑', null, false, 'capa')
    ]),
    sagrado: Object.freeze([
      lib('sacerdote:aureola', 'Auréola de anjo', '○', null, true, 'extra'),
      lib('sacerdote:asas-luz', 'Asas de luz', '≋', null, true, 'extra'),
      lib('sacerdote:cruz-luz', 'Cruz de luz em relevo', '✚', 'core', true),
      lib('sacerdote:ombreiras-cerimoniais', 'Ombreiras cerimoniais', '⬢', 'pauldrons', false),
      lib('sacerdote:capa-sagrada', 'Capa sagrada', '⚑', null, true, 'capa')
    ]),
    arcanoAlmas: Object.freeze([
      lib('mago:capa-longa', 'Capa longa do mago', '⚑', null, true, 'capa'),
      lib('mago:runa-relevo', 'Runa em relevo', '✦', 'core', true),
      lib('mago:saia-manto', 'Saia do manto', '▤', 'waistSkirts', true),
      lib('mago:ombreiras-arcanas', 'Ombreiras arcanas', '⬢', 'pauldrons', false)
    ]),
    evangeline: Object.freeze([
      lib('evangeline:viseira', 'Viseira ASJ', '◉', 'visor', true),
      lib('evangeline:antena-sinal', 'Antena de sinal', '⌁', 'antennae', false),
      lib('evangeline:nucleo', 'Núcleo ASJ', '⬣', 'core', true),
      lib('evangeline:ombreiras', 'Ombreiras ASJ', '⬢', 'pauldrons', true),
      lib('evangeline:manoplas', 'Manoplas ASJ', '⬣', 'gauntlets', true),
      lib('evangeline:joelheiras', 'Joelheiras ASJ', '▥', 'kneePads', true),
      lib('evangeline:saia-placas', 'Placas da cintura', '▤', 'waistSkirts', true),
      lib('evangeline:botas', 'Botas reforçadas ASJ', '▤', 'reinforcedBoots', true),
      lib('evangeline:capa-sinal', 'Capa do sinal ASJ', '⚑', null, true, 'capa')
    ]),
    simbionte: Object.freeze([
      lib('simbionte:maw', 'Maw com dentes de osso', '◉', 'maw', true),
      lib('simbionte:costelas', 'Costelas e núcleo de alma', '✚', 'ribcage', true),
      lib('simbionte:tentaculos', 'Tentáculos', '≋', 'tentacles', true),
      lib('simbionte:veias-alma', 'Veias de alma', '⌁', 'soulVeins', true),
      lib('simbionte:ombreiras-casca', 'Ombreiras de casca', '⬢', 'pauldrons', true),
      lib('simbionte:saia-rasgada', 'Saia rasgada de casca', '▤', 'tornSkirts', true),
      lib('simbionte:botas-garras', 'Botas com garras', '▤', 'clawBoots', true),
      lib('simbionte:capa-casca', 'Manto de casca', '⚑', null, true, 'capa')
    ]),
    morte: Object.freeze([
      lib('morte:saia-rasgada', 'Saia rasgada', '▤', 'tornSkirts', true),
      lib('morte:capa-rasgada', 'Capa rasgada', '⚑', null, true, 'capa'),
      lib('morte:ombreiras-osso', 'Ombreiras de osso', '⬢', 'pauldrons', false)
    ])
  });
  function libraryForLine(line) {
    return (CLASS_LIBRARIES[line] || CLASS_LIBRARIES.evangeline).slice();
  }
  function libraryOwner(moduleId) {
    for (const [line, items] of Object.entries(CLASS_LIBRARIES)) {
      if (items.some(item => item.id === moduleId)) return line;
    }
    return null;
  }
  function validateModuleForClass(line, moduleId) {
    const items = CLASS_LIBRARIES[line];
    if (!items) return { ok: false, motivo: 'classe desconhecida: ' + line };
    const item = items.find(entry => entry.id === moduleId);
    if (item) return { ok: true, motivo: moduleId + ' pertence à biblioteca de ' + line, item };
    const owner = libraryOwner(moduleId);
    return { ok: false, motivo: owner
      ? moduleId + ' pertence à biblioteca de ' + owner + ', não à de ' + line
      : moduleId + ' não está em nenhuma biblioteca de classe' };
  }
  function defaultLibrarySelection(line) {
    return libraryForLine(line).filter(item => item.padrao).map(item => item.id);
  }
  // Seleção válida = só itens da biblioteca da classe; estrangeiros
  // são descartados e relatados, nunca aplicados em silêncio.
  function normalizeLibrary(line, selected) {
    const items = libraryForLine(line);
    const valid = new Set(items.map(item => item.id));
    const source = Array.isArray(selected) ? selected : defaultLibrarySelection(line);
    const kept = [...new Set(source.filter(id => valid.has(id)))];
    const rejected = [...new Set(source.filter(id => !valid.has(id)))];
    return { selected: kept, rejected };
  }
  function reliefModulesForSelection(line, selected) {
    const chosen = new Set(normalizeLibrary(line, selected).selected);
    return [...new Set(libraryForLine(line)
      .filter(item => chosen.has(item.id) && item.relief)
      .map(item => item.relief))];
  }

  const CUSTOM_VARIANTS = { capacete: {}, visor: {}, peitoral: {}, bracos: {},
    calca: {}, botas: {}, capa: {}, nucleo: {}, acessorio: {} };
  function faceMode(part, variant) {
    const custom = CUSTOM_VARIANTS[part] && CUSTOM_VARIANTS[part][variant];
    if (custom && custom.faceMode) return custom.faceMode;
    return (FACE_MODES[part] && FACE_MODES[part][variant]) || null;
  }
  // Validação da diretriz: variante fora da classe é rejeitada com motivo.
  function validateVariantForClass(line, part, variant) {
    if (WEAPONS_NOT_ARMOR.includes(variant)) {
      return { ok: false, motivo: variant + ' é arma/item do jogo, ' +
        'não armadura vestível: fora do modelo e das bibliotecas' };
    }
    const guideline = CLASS_GUIDELINES[line];
    if (!guideline) return { ok: false, motivo: 'classe desconhecida: ' + line };
    if (guideline.proibidas.includes(variant)) {
      return { ok: false, motivo: variant + ' é proibida na diretriz de ' +
        line + ' (' + guideline.resumo + ')' };
    }
    const tags = variantTags(part, variant);
    if (!tags) return { ok: false, motivo: 'variante não registrada: ' + part + '/' + variant };
    if (!tags.lines.includes(line)) {
      return { ok: false, motivo: variant + ' não pertence à classe ' + line +
        ' (linhas: ' + tags.lines.join(', ') + ')' };
    }
    if ((part === 'capacete' || part === 'visor') && !faceMode(part, variant)) {
      return { ok: false, motivo: variant + ' sem faceMode declarado' };
    }
    return { ok: true, motivo: 'dentro da diretriz de ' + line };
  }
  // Estrutura extensível: registrar nova variação declarando classe,
  // parte, faceMode e tags. Rejeita mistura fora da diretriz.
  function registerVariant(part, id, def) {
    if (!PARTS[part]) throw new Error('parte desconhecida: ' + part);
    if (!def || !def.label || !Array.isArray(def.lines) || !def.lines.length) {
      throw new Error('registrar variação exige label e lines (classes)');
    }
    if ((part === 'capacete' || part === 'visor') &&
        !['aberto', 'máscara', 'sombrio', 'visor'].includes(def.faceMode)) {
      throw new Error('capacete/visor exige faceMode aberto|máscara|sombrio|visor');
    }
    if (WEAPONS_NOT_ARMOR.includes(id)) {
      throw new Error(id + ' é arma/item do jogo, não armadura vestível');
    }
    for (const line of def.lines) {
      const guideline = CLASS_GUIDELINES[line];
      if (!guideline) throw new Error('classe desconhecida: ' + line);
      if (guideline.proibidas.includes(id)) {
        throw new Error(id + ' é proibida na diretriz de ' + line);
      }
    }
    CUSTOM_VARIANTS[part][id] = {
      label: def.label, faceMode: def.faceMode || null,
      tags: tag(def.lines, def.substyles || [], def.effects || undefined)
    };
    return CUSTOM_VARIANTS[part][id];
  }
  function variantTags(part, variant) {
    const custom = CUSTOM_VARIANTS[part] && CUSTOM_VARIANTS[part][variant];
    if (custom) return custom.tags;
    return (VARIANT_TAGS[part] && VARIANT_TAGS[part][variant]) || null;
  }
  // Compatível = tags batem com linha + subestilo + efeito pedidos.
  // Escopo fechado: nem 'livre' mistura outro personagem.
  function isVariantCompatible(part, variant, taxonomy) {
    const tags = variantTags(part, variant);
    if (!tags || !taxonomy) return false;
    return tags.lines.includes(taxonomy.line) &&
      tags.substyles.includes(taxonomy.substyle) &&
      tags.effects.includes(taxonomy.effect);
  }
  function originLabel(origin) {
    if (!origin) return '';
    const linha = STUDIO.LINES[origin.line] ? STUDIO.LINES[origin.line].label : origin.line;
    const sub = STUDIO.SUBSTYLES[origin.substyle]
      ? STUDIO.SUBSTYLES[origin.substyle].label : origin.substyle;
    const efeito = STUDIO.EFFECTS[origin.effect]
      ? STUDIO.EFFECTS[origin.effect].label : origin.effect;
    const fonte = origin.source === 'secundario' ? ' · tema secundário'
      : origin.source === 'proprio' ? ' · tema próprio da parte'
      : origin.source === 'livre' ? ' · Livre/Misturar' : '';
    return linha + ' · ' + sub + ' · ' + efeito + fonte;
  }

  const EMBLEMS = Object.freeze({
    sinal: 'Sinal / ondas', runa: 'Runa', lua: 'Lua', olho: 'Olho',
    engrenagem: 'Engrenagem', chama: 'Chama', nenhum: 'Sem emblema'
  });

  function capeDefaults(enabled, length, width, tear, wave, outer, inner, emblem) {
    return { enabled, length, width, tear, wave, outer, inner, emblem };
  }

  const CLASSES = Object.freeze({
    magoArcano: {
      label: 'Mago',
      descricao: 'Manto e capuz de tecido, runas simples e cristal focal. ' +
        'Silhueta leve e vertical, detalhe concentrado no cristal e na capa.',
      tags: ['tecido', 'cristal', 'leve', 'efeito mágico'],
      materiais: 'tecido, couro e cristal',
      peso: 'leve',
      primary: '#4c1d95', secondary: '#1e1b4b', accent: '#a78bfa',
      style: 'runas', theme: 'magico', thickness: 0.75,
      modules: ['core', 'waistSkirts'], // relevo da biblioteca do Mago
      cape: capeDefaults(true, 20, 12, 0.25, 0.6, '#312e81', '#7c3aed', 'runa'),
      scaleLimit: [22, 36, 17],
      pool: {
        capacete: ['chapeuMago', 'capuz', 'chapeuMago', 'coroa'],
        visor: ['capuzSombra', 'haloOlhos', 'olhosSeparados', 'visorCruz'],
        peitoral: ['manto', 'tunica', 'manto'],
        bracos: ['mangas', 'bracadeiras', 'mangas'],
        calca: ['saiaLonga', 'calca', 'saiaLonga'],
        botas: ['botasLeves', 'botas'],
        capa: ['capaLonga', 'capaDupla', 'capaLonga'],
        nucleo: ['cristal', 'orbe', 'runa'],
        acessorio: ['cristalOmbro', 'frasco', 'livroCintura', 'corrente']
      }
    },
    chefeAbissal: {
      label: 'Bárbaro',
      descricao: 'Placas pesadas em degraus, chifres/aletas contidos e núcleo ' +
        'grande no peito. Presença de chefe sem virar outro personagem: o ' +
        'medidor de escala avisa se passar do limite declarado.',
      tags: ['metal pesado', 'placas', 'pesado', 'efeito mágico'],
      materiais: 'metal escuro, osso e cristal',
      peso: 'pesado',
      primary: '#1f2937', secondary: '#030712', accent: '#2dd4bf',
      style: 'placas', theme: 'magico', thickness: 2,
      modules: ['pauldrons', 'core', 'gauntlets', 'kneePads', 'waistSkirts', 'reinforcedBoots', 'backFins'],
      cape: capeDefaults(true, 18, 14, 0.55, 0.4, '#111827', '#134e4a', 'olho'),
      scaleLimit: [25, 37, 18],
      pool: {
        capacete: ['cabeloLongo', 'chifres', 'elmo', 'coroa'],
        visor: ['barba', 'mascaraFenda', 'olhosSeparados'],
        peitoral: ['peitoCorreias', 'peleFera', 'peitoralPesado', 'placas'],
        bracos: ['ombreiras', 'manoplas', 'garras'],
        calca: ['perneiras', 'saiaRasgada', 'perneiras'],
        botas: ['botasPesadas', 'garras', 'botasPesadas'],
        capa: ['mantoRasgado', 'capaLonga', 'mantoRasgado'],
        nucleo: ['olho', 'coracao', 'cristal'],
        acessorio: ['peleOmbro', 'ombreiraUnica', 'corrente', 'peleOmbro']
      }
    },
    ninja: {
      label: 'Ninja',
      descricao: 'Tecido escuro, máscara e faixas. Silhueta enxuta, quase ' +
        'sem módulo fora do corpo; capa curta e estreita.',
      tags: ['tecido', 'leve', 'furtivo', 'sem efeito ou chama'],
      materiais: 'tecido e couro',
      peso: 'leve',
      primary: '#1f2937', secondary: '#0b0f14', accent: '#dc2626',
      style: 'listras', theme: 'nenhum', thickness: 0.5,
      modules: ['kneePads'],
      cape: capeDefaults(true, 12, 9, 0.35, 0.8, '#111827', '#7f1d1d', 'lua'),
      scaleLimit: [20, 35, 16],
      pool: {
        capacete: ['mascara', 'faixaCabeca', 'mascara', 'capuz'],
        visor: ['mascaraFenda', 'olhosSeparados', 'mascaraBaixa'],
        peitoral: ['tunica', 'couraca', 'tunica'],
        bracos: ['bracadeiras', 'mangas', 'garras'],
        calca: ['faixas', 'calca', 'faixas'],
        botas: ['botasLeves', 'botasLeves', 'garras'],
        capa: ['capaCurta', 'capaEstreita', 'capaCurta'],
        nucleo: ['runa', 'cristal'],
        acessorio: ['cachecol', 'frasco', 'corrente', 'cachecol']
      }
    },
    morte: {
      label: 'Morte / Ceifador',
      descricao: 'Capuz rasgado, manto escuro e lanterna de alma. ' +
        'Formas longas e simples, brilho só nos olhos, núcleo e lanterna.',
      tags: ['tecido rasgado', 'osso', 'médio', 'efeito alma'],
      materiais: 'tecido escuro, osso e metal fosco',
      peso: 'médio',
      primary: '#27272a', secondary: '#09090b', accent: '#67e8f9',
      style: 'organico', theme: 'magico', thickness: 0.75,
      modules: ['core', 'waistSkirts', 'tornSkirts'],
      cape: capeDefaults(true, 21, 12, 0.8, 0.7, '#18181b', '#164e63', 'lua'),
      scaleLimit: [22, 36.5, 17],
      pool: {
        capacete: ['capuzRasgado', 'mascara', 'capuzRasgado'],
        visor: ['capuzSombra', 'olhosSeparados', 'mascaraFenda'],
        peitoral: ['manto', 'tunica', 'manto'],
        bracos: ['mangas', 'garras', 'bracadeiras'],
        calca: ['saiaRasgada', 'saiaLonga', 'saiaRasgada'],
        botas: ['botasLeves', 'garras', 'botas'],
        capa: ['mantoRasgado', 'capaLonga', 'mantoRasgado'],
        nucleo: ['coracao', 'orbe', 'olho'],
        acessorio: ['lanterna', 'corrente', 'lanterna']
      }
    },
    ciborgue: {
      label: 'Robô',
      descricao: 'Exoesqueleto segmentado, viseira, antena e reator. ' +
        'Tecnologia em linhas limpas: energia só na viseira, reator e juntas.',
      tags: ['metal', 'tecnológico', 'médio', 'efeito energia'],
      materiais: 'metal, polímero e energia',
      peso: 'médio',
      primary: '#475569', secondary: '#111827', accent: '#38bdf8',
      style: 'placas', theme: 'tecnologico', thickness: 1.25,
      modules: ['core', 'visor', 'antennae', 'gauntlets', 'kneePads', 'reinforcedBoots'],
      cape: capeDefaults(false, 14, 10, 0.1, 0.3, '#1e293b', '#0369a1', 'engrenagem'),
      scaleLimit: [23, 37.5, 17],
      pool: {
        capacete: ['viseira', 'antena', 'elmo', 'viseira'],
        visor: ['viseiraAngular', 'faixaUnica', 'visorT', 'olhosSeparados'],
        peitoral: ['exoesqueleto', 'placas', 'exoesqueleto'],
        bracos: ['bracoMecanico', 'manoplas', 'ombreiras'],
        calca: ['perneiras', 'calca', 'perneiras'],
        botas: ['propulsores', 'botasPesadas', 'propulsores'],
        capa: ['capaEstreita', 'capaCurta'],
        nucleo: ['reator', 'cristal', 'reator'],
        acessorio: ['mochilaJetpack', 'sensor', 'mochilaJetpack']
      }
    },
    paladino: {
      label: 'Sacerdote',
      descricao: 'Túnicas clericais, cruz dourada, estola e manto branco; ' +
        'auréola e asas de luz opcionais nos pontos focais.',
      tags: ['metal claro', 'tecido', 'pesado', 'efeito mágico'],
      materiais: 'metal claro, tecido e ouro',
      peso: 'pesado',
      primary: '#111827', secondary: '#6b7280', accent: '#f59e0b',
      style: 'placas', theme: 'magico', thickness: 1.5,
      modules: ['core'], // Sacerdote: sem viseira/ombreira pesada por padrão
      cape: capeDefaults(true, 19, 12, 0.15, 0.5, '#f8fafc', '#b45309', 'chama'),
      scaleLimit: [27, 37, 17], // com auréola/asas de luz
      pool: {
        capacete: ['cabeloGrisalho', 'capuz', 'coroa', 'halo'],
        visor: ['barbaGrisalha', 'visorCruz', 'haloOlhos', 'capuzSombra'],
        peitoral: ['tunicaCruz', 'tunicaEstola', 'mantoBranco'],
        bracos: ['mangas', 'ombreiras', 'manoplas'],
        calca: ['saiaLonga', 'perneiras', 'calca'],
        botas: ['botasPesadas', 'botas', 'botasPesadas'],
        capa: ['capaLonga', 'capaDupla', 'capaLonga'],
        nucleo: ['cristal', 'runa', 'orbe'],
        acessorio: ['estandarte', 'corrente', 'livroCintura', 'cristalOmbro']
      }
    },
    evangeline: {
      label: 'Evangeline / ASJ NET',
      descricao: 'Identidade ASJ NET: preto e azul, viseira ciano, núcleo ' +
        'de energia e símbolo de sinal. A classe da casa.',
      tags: ['metal', 'tecnológico', 'médio', 'efeito energia'],
      materiais: 'metal preto/azul e energia ciano',
      peso: 'médio',
      primary: '#1e40af', secondary: '#0f172a', accent: '#22d3ee',
      style: 'runas', theme: 'tecnologico', thickness: 1.25,
      modules: ['pauldrons', 'core', 'visor', 'gauntlets', 'kneePads', 'waistSkirts', 'reinforcedBoots'],
      cape: capeDefaults(true, 17, 11, 0.2, 0.6, '#0f172a', '#1d4ed8', 'sinal'),
      scaleLimit: [23, 36.5, 17],
      pool: {
        capacete: ['viseira', 'antena', 'elmo', 'viseira'],
        visor: ['faixaUnica', 'viseiraAngular', 'visorT', 'olhosSeparados'],
        peitoral: ['placas', 'exoesqueleto', 'placas'],
        bracos: ['ombreiras', 'manoplas', 'bracoMecanico'],
        calca: ['perneiras', 'calca', 'perneiras'],
        botas: ['botas', 'propulsores', 'botasPesadas'],
        capa: ['capaLonga', 'capaEstreita', 'capaDupla'],
        nucleo: ['reator', 'cristal', 'runa'],
        acessorio: ['sensor', 'cristalOmbro', 'corrente']
      }
    },
    samurai: {
      label: 'Samurai',
      descricao: 'Armadura lamelar vermelha e preta em faixas horizontais, ' +
        'sode em placas nos ombros, kusazuri em placas na cintura, kabuto ' +
        'com maedate/chifres, menpo ou máscara oni e cordões dourados. ' +
        'Sem arma no modelo: katana é item do jogo. Linguagem das referências enviadas pelo Sergio, ' +
        'redesenhada do zero: nenhum pixel é copiado.',
      tags: ['lamelas vermelhas', 'sode', 'kusazuri', 'kabuto', 'menpo'],
      materiais: 'aço lacado vermelho/preto, couro e cordão dourado',
      peso: 'médio',
      primary: '#b91c1c', secondary: '#171717', accent: '#f59e0b',
      style: 'placas', theme: 'nenhum', thickness: 1,
      modules: ['pauldrons', 'gauntlets', 'kneePads', 'waistSkirts'], // Samurai: sem núcleo de robô
      cape: capeDefaults(true, 15, 10, 0.15, 0.5, '#292524', '#991b1b', 'lua'),
      scaleLimit: [23, 36, 17],
      pool: {
        capacete: ['kabuto', 'kabutoMaedate', 'kabutoOni'],
        visor: ['olhosSeparados', 'menpoDourado', 'mascaraOni'],
        peitoral: ['lamelas', 'lamelas', 'placas', 'couraca'],
        bracos: ['sode', 'sode', 'ombreiras', 'bracadeiras'],
        calca: ['kusazuri', 'kusazuri', 'calca', 'faixas'],
        botas: ['botas', 'botasLeves', 'botas'],
        capa: ['capaLonga', 'capaEstreita', 'capaAssimetrica'],
        nucleo: ['runa', 'cristal', 'chama'],
        acessorio: ['estandarte', 'corrente', 'cordaoDourado']
      }
    },
    simbionte: {
      label: 'Simbionte Parasita',
      descricao: 'Casca orgânica quase preta/azul-petróleo, maw, tentáculos, ' +
        'garras e veias de alma. Núcleo pulsante como o peito do Warden.',
      tags: ['orgânico', 'simbionte', 'pesado', 'efeito alma'],
      materiais: 'casca orgânica, osso e alma',
      peso: 'pesado',
      primary: '#052a33', secondary: '#020a0e', accent: '#25e6cf',
      style: 'organico', theme: 'magico', thickness: 1.25,
      modules: ['pauldrons', 'core', 'gauntlets', 'waistSkirts', 'maw',
        'ribcage', 'tentacles', 'soulVeins', 'clawBoots', 'tornSkirts'],
      cape: capeDefaults(true, 18, 12, 0.65, 0.6, '#02141a', '#0f766e', 'olho'),
      scaleLimit: [24, 37, 18],
      pool: {
        capacete: ['chifres', 'mascara', 'capuzRasgado', 'chifres'],
        visor: ['olhosSeparados', 'mascaraFenda'],
        peitoral: ['placas', 'exoesqueleto', 'manto', 'peitoralAssimetrico'],
        bracos: ['garras', 'ombreiras', 'mangasRasgadas', 'bracoMecanico'],
        calca: ['perneiras', 'saiaRasgada', 'calcaAssimetrica'],
        botas: ['garras', 'botasPesadas', 'botasPontudas'],
        capa: ['mantoRasgado', 'capaLonga', 'capaAssimetrica'],
        nucleo: ['coracao', 'olho', 'cristal'],
        acessorio: ['lanterna', 'corrente', 'ombreiraUnica']
      }
    }
  });


  /*
   * Três arquétipos (modelos-base nomeados) por personagem.
   * Samurai e Ninja nascem das referências enviadas pelo Sergio —
   * só conceito/linguagem visual, nenhum pixel copiado e nenhuma
   * imagem embutida. As outras classes já têm 3 arquétipos coerentes
   * e a estrutura pronta para receber as 3 referências de cada uma.
   * Cada arquétipo define subestilo, efeito, paleta e a variante
   * padrão de cada parte; rolar sorteia dentro do escopo da classe
   * com peso para as variantes dos 3 arquétipos e anti-repetição.
   */
  const ARCHETYPES = Object.freeze({
    samurai: Object.freeze([
      { id: 'roninCarmesim', label: 'Ronin Carmesim',
        description: 'Lamelas vermelhas e pretas, olhos ciano, menpo dourado e cordões dourados.',
        substyle: 'ronin', effect: 'nenhum',
        colors: { primary: '#b91c1c', secondary: '#171717', accent: '#d97706' },
        cape: { outer: '#7f1d1d', inner: '#171717', emblem: 'lua' },
        variants: { capacete: 'kabuto', visor: 'olhosSeparados', peitoral: 'lamelas',
          bracos: 'sode', calca: 'kusazuri', botas: 'botas', capa: 'capaEstreita',
          nucleo: 'runa', acessorio: 'estandarte' } },
      { id: 'shogunDourado', label: 'Shogun Dourado',
        description: 'Vinho e dourado, maedate e chifres dourados, olhos brancos, faixas douradas.',
        substyle: 'shogun', effect: 'flamejante',
        colors: { primary: '#7f1d1d', secondary: '#450a0a', accent: '#f59e0b' },
        cape: { outer: '#450a0a', inner: '#991b1b', emblem: 'chama' },
        variants: { capacete: 'kabutoMaedate', visor: 'menpoDourado', peitoral: 'lamelas',
          bracos: 'sode', calca: 'kusazuri', botas: 'botas', capa: 'capaEstandarte',
          nucleo: 'chama', acessorio: 'estandarte' } },
      { id: 'oniVermelho', label: 'Oni Vermelho',
        description: 'Máscara oni vermelha com dentes brancos e chifres brancos, sode e kusazuri grandes.',
        substyle: 'obsidian', effect: 'eclipse',
        colors: { primary: '#dc2626', secondary: '#111827', accent: '#d97706' },
        cape: { outer: '#111827', inner: '#991b1b', emblem: 'olho' },
        variants: { capacete: 'kabutoOni', visor: 'mascaraOni', peitoral: 'lamelas',
          bracos: 'sode', calca: 'kusazuri', botas: 'botas', capa: 'capaAssimetrica',
          nucleo: 'chama', acessorio: 'estandarte' } }
    ]),
    ninja: Object.freeze([
      { id: 'furtivoPetroleo', label: 'Furtivo Petróleo',
        description: 'Azul-petróleo e preto, capuz, máscara preta na boca/nariz, faixa marrom e roupa leve limpa.',
        substyle: 'recon', effect: 'nenhum',
        colors: { primary: '#164e63', secondary: '#0b1220', accent: '#b45309' },
        cape: { outer: '#0b1220', inner: '#155e75', emblem: 'lua' },
        variants: { capacete: 'capuzAberto', visor: 'mascaraBaixa', peitoral: 'lamelasLeves',
          bracos: 'bracadeiras', calca: 'faixas', botas: 'botasLeves', capa: 'capaCurta',
          nucleo: 'runa', acessorio: 'cachecol' } },
      { id: 'sombraRoxa', label: 'Sombra Roxa',
        description: 'Preto com detalhes roxos, olhos brancos grandes, cachecol diagonal roxo e faixas roxas.',
        substyle: 'eclipse', effect: 'eclipse',
        colors: { primary: '#1e1b2e', secondary: '#09090f', accent: '#a855f7' },
        cape: { outer: '#09090f', inner: '#581c87', emblem: 'lua' },
        variants: { capacete: 'capuzAberto', visor: 'olhosSeparados', peitoral: 'lamelasLeves',
          bracos: 'mangas', calca: 'faixas', botas: 'botasLeves', capa: 'capaEstreita',
          nucleo: 'cristal', acessorio: 'cachecol' } },
      { id: 'vultoNegro', label: 'Vulto Negro',
        description: 'Sombra toda preta, capuz fundo sem rosto visível, tiras cinza-escuras e silhueta leve.',
        substyle: 'obsidian', effect: 'nenhum',
        colors: { primary: '#18181b', secondary: '#050507', accent: '#52525b' },
        cape: { outer: '#050507', inner: '#27272a', emblem: 'nenhum' },
        variants: { capacete: 'capuz', visor: 'capuzSombra', peitoral: 'tunica',
          bracos: 'bracadeiras', calca: 'calca', botas: 'botasLeves', capa: 'capaEstreita',
          nucleo: 'runa', acessorio: 'cachecol' } }
    ]),
    ciborgue: Object.freeze([
      { id: 'combateCarmesim', label: 'Combate Carmesim',
        description: 'Robô preto e vermelho, olhos e linhas de energia ciano, núcleo ciano no peito, placas limpas.',
        substyle: 'tita', effect: 'tecnologico',
        colors: { primary: '#b91c1c', secondary: '#0a0a0a', accent: '#22d3ee' },
        cape: { enabled: true, outer: '#0a0a0a', inner: '#7f1d1d', emblem: 'engrenagem' },
        variants: { capacete: 'viseira', visor: 'olhosSeparados', peitoral: 'placas',
          bracos: 'ombreiras', calca: 'perneiras', botas: 'botasPesadas', capa: 'capaEstreita',
          nucleo: 'reator', acessorio: 'mochilaJetpack' } },
      { id: 'medicoBranco', label: 'Médico Branco',
        description: 'Robô branco e preto, visor e cruz/núcleo ciano, visual médico limpo e juntas pretas.',
        substyle: 'recon', effect: 'tecnologico',
        colors: { primary: '#f8fafc', secondary: '#111827', accent: '#06b6d4' },
        cape: { enabled: true, outer: '#e2e8f0', inner: '#164e63', emblem: 'sinal' },
        variants: { capacete: 'viseira', visor: 'visorCruz', peitoral: 'couraca',
          bracos: 'bracadeiras', calca: 'calca', botas: 'botasLeves', capa: 'capaCurta',
          nucleo: 'cristal', acessorio: 'sensor' } },
      { id: 'glitchRGB', label: 'Glitch RGB',
        description: 'Robô preto glitch/RGB, rosto branco pixelado e núcleo multicolorido — neon só nos pontos focais.',
        substyle: 'eclipse', effect: 'eclipse',
        colors: { primary: '#09090b', secondary: '#18181b', accent: '#e879f9' },
        cape: { enabled: true, outer: '#09090b', inner: '#701a75', emblem: 'engrenagem' },
        variants: { capacete: 'antena', visor: 'viseiraAngular', peitoral: 'exoesqueleto',
          bracos: 'bracoMecanico', calca: 'calcaAssimetrica', botas: 'propulsores',
          capa: 'capaAssimetrica', nucleo: 'cristal', acessorio: 'sensor' } }
    ]),
    darkMedieval: Object.freeze([
      { id: 'guerreiroBarbudo', label: 'Guerreiro Barbudo',
        description: 'Barbudo, peito nu com correias de couro, cinto de fivela dourada, braçadeiras e calça escura com faixas.',
        substyle: 'obsidian', effect: 'nenhum',
        colors: { primary: '#78350f', secondary: '#292524', accent: '#f59e0b' },
        cape: { enabled: false, outer: '#292524', inner: '#78350f', emblem: 'nenhum' },
        variants: { capacete: 'cabeloLongo', visor: 'barba', peitoral: 'peitoCorreias',
          bracos: 'bracadeiras', calca: 'faixas', botas: 'botas', capa: 'mantoRasgado',
          nucleo: 'runa', acessorio: 'peleOmbro' } },
      { id: 'feraSelvagem', label: 'Fera Selvagem',
        description: 'Cabelo longo escuro, olhos amarelos, ombro de pele clara, peito nu e cinto de caveira/osso.',
        substyle: 'tita', effect: 'flamejante',
        colors: { primary: '#7c2d12', secondary: '#1c1917', accent: '#facc15' },
        cape: { enabled: false, outer: '#1c1917', inner: '#7c2d12', emblem: 'olho' },
        variants: { capacete: 'cabeloLongo', visor: 'barba', peitoral: 'peitoCorreias',
          bracos: 'garras', calca: 'faixas', botas: 'garras', capa: 'mantoRasgado',
          nucleo: 'coracao', acessorio: 'peleOmbro' } },
      { id: 'mercenarioCouro', label: 'Mercenário de Couro',
        description: 'Barbudo de couro marrom, ombreira de metal num ombro só e correia diagonal no peito.',
        substyle: 'ceifador', effect: 'nenhum',
        colors: { primary: '#92400e', secondary: '#44403c', accent: '#d6d3d1' },
        cape: { enabled: false, outer: '#44403c', inner: '#92400e', emblem: 'nenhum' },
        variants: { capacete: 'cabeloLongo', visor: 'barba', peitoral: 'peitoCorreias',
          bracos: 'manoplas', calca: 'calca', botas: 'botasPesadas', capa: 'capaLonga',
          nucleo: 'runa', acessorio: 'ombreiraUnica' } }
    ]),
    sagrado: Object.freeze([
      { id: 'anciaoCruz', label: 'Ancião da Cruz',
        description: 'Idoso de barba/cabelo grisalhos, túnica preta com cruz dourada grande e barra dourada.',
        substyle: 'paladino', effect: 'sagrado',
        colors: { primary: '#111827', secondary: '#6b7280', accent: '#f59e0b' },
        cape: { enabled: false, outer: '#111827', inner: '#f59e0b', emblem: 'chama' },
        extras: { halo: true, asas: true },
        variants: { capacete: 'cabeloGrisalho', visor: 'barbaGrisalha', peitoral: 'tunicaCruz',
          bracos: 'mangas', calca: 'saiaLonga', botas: 'botas', capa: 'capaLonga',
          nucleo: 'cruzLuz', acessorio: 'estandarte' } },
      { id: 'estolaRoxa', label: 'Estola Roxa',
        description: 'Túnica preta, estola roxa com cruzes douradas e gola clerical branca.',
        substyle: 'eclipse', effect: 'eclipse',
        colors: { primary: '#111827', secondary: '#7c3aed', accent: '#f59e0b' },
        cape: { enabled: false, outer: '#111827', inner: '#7c3aed', emblem: 'lua' },
        extras: { halo: true, asas: false },
        variants: { capacete: 'cabeloGrisalho', visor: 'olhosSeparados', peitoral: 'tunicaEstola',
          bracos: 'mangas', calca: 'saiaLonga', botas: 'botasLeves', capa: 'capaDupla',
          nucleo: 'cruzLuz', acessorio: 'livroCintura' } },
      { id: 'mantoBranco', label: 'Manto Branco',
        description: 'Manto branco/dourado com capuz, rosto em sombra, bordas douradas e cinto.',
        substyle: 'soul', effect: 'alma',
        colors: { primary: '#f8fafc', secondary: '#d97706', accent: '#fde68a' },
        cape: { enabled: true, outer: '#f8fafc', inner: '#d97706', emblem: 'chama' },
        extras: { halo: true, asas: true },
        variants: { capacete: 'capuz', visor: 'capuzSombra', peitoral: 'mantoBranco',
          bracos: 'mangas', calca: 'saiaLonga', botas: 'botasLeves', capa: 'capaLonga',
          nucleo: 'orbe', acessorio: 'livroCintura' } }
    ]),
    arcanoAlmas: Object.freeze([
      { id: 'mantoCarmesim', label: 'Manto Carmesim',
        description: 'Manto vermelho com bordas douradas, capuz fundo e rosto em sombra total.',
        substyle: 'obsidian', effect: 'flamejante',
        colors: { primary: '#991b1b', secondary: '#450a0a', accent: '#f59e0b' },
        cape: { enabled: true, outer: '#991b1b', inner: '#f59e0b', emblem: 'chama' },
        variants: { capacete: 'capuz', visor: 'capuzSombra', peitoral: 'mantoCarmesim',
          bracos: 'mangas', calca: 'saiaLonga', botas: 'botasLeves', capa: 'capaLonga',
          nucleo: 'chama', acessorio: 'cristalOmbro' } },
      { id: 'arcanoCapaVermelha', label: 'Arcano de Capa Vermelha',
        description: 'Cabelo branco, olhos vermelhos, túnica azul-marinho com detalhes dourados e capa vermelha longa.',
        substyle: 'soul', effect: 'alma',
        colors: { primary: '#1e3a8a', secondary: '#dc2626', accent: '#ef4444' },
        cape: { enabled: true, outer: '#dc2626', inner: '#991b1b', emblem: 'runa' },
        variants: { capacete: 'cabeloBranco', visor: 'olhosSeparados', peitoral: 'tunicaAzul',
          bracos: 'mangas', calca: 'saiaLonga', botas: 'botasLeves', capa: 'capaLonga',
          nucleo: 'cristal', acessorio: 'livroCintura' } },
      { id: 'sombraPrateada', label: 'Sombra Prateada',
        description: 'Manto preto com capuz, rosto em sombra e detalhes prateados no peito e na barra.',
        substyle: 'eclipse', effect: 'eclipse',
        colors: { primary: '#111827', secondary: '#374151', accent: '#d1d5db' },
        cape: { enabled: true, outer: '#111827', inner: '#4b5563', emblem: 'lua' },
        variants: { capacete: 'capuz', visor: 'capuzSombra', peitoral: 'mantoSombra',
          bracos: 'mangas', calca: 'saiaLonga', botas: 'botasLeves', capa: 'capaDupla',
          nucleo: 'eclipse', acessorio: 'lanterna' } }
    ]),
    evangeline: Object.freeze([
      { id: 'sinalPrime', label: 'Sinal Prime',
        description: 'Preto e azul ASJ NET, viseira e sensor de sinal.',
        substyle: 'recon', effect: 'tecnologico',
        colors: { primary: '#1e40af', secondary: '#0f172a', accent: '#22d3ee' },
        cape: { outer: '#0f172a', inner: '#1d4ed8', emblem: 'sinal' },
        variants: { capacete: 'viseira', visor: 'faixaUnica', peitoral: 'placas',
          bracos: 'ombreiras', calca: 'perneiras', botas: 'botas', capa: 'capaEstreita',
          nucleo: 'reator', acessorio: 'sensor' } },
      { id: 'titaASJ', label: 'Titã ASJ',
        description: 'Placas reforçadas, visor em T e cristal de rede.',
        substyle: 'tita', effect: 'tecnologico',
        colors: { primary: '#1d4ed8', secondary: '#0b1220', accent: '#38bdf8' },
        cape: { outer: '#0b1220', inner: '#1e40af', emblem: 'sinal' },
        variants: { capacete: 'elmo', visor: 'visorT', peitoral: 'placas',
          bracos: 'manoplas', calca: 'perneiras', botas: 'botasPesadas', capa: 'capaLonga',
          nucleo: 'cristal', acessorio: 'corrente' } },
      { id: 'eclipseASJ', label: 'Eclipse ASJ',
        description: 'Antena, viseira angular e runa de sinal em sombra.',
        substyle: 'eclipse', effect: 'eclipse',
        colors: { primary: '#172554', secondary: '#020617', accent: '#67e8f9' },
        cape: { outer: '#020617', inner: '#155e75', emblem: 'sinal' },
        variants: { capacete: 'antena', visor: 'viseiraAngular', peitoral: 'exoesqueleto',
          bracos: 'bracoMecanico', calca: 'calca', botas: 'propulsores', capa: 'capaDupla',
          nucleo: 'runa', acessorio: 'cristalOmbro' } }
    ]),
    simbionte: Object.freeze([
      { id: 'almaWarden', label: 'Alma do Warden',
        description: 'Chifres, coração pulsante, garras e lanterna de alma.',
        substyle: 'soul', effect: 'alma',
        colors: { primary: '#052a33', secondary: '#020a0e', accent: '#25e6cf' },
        cape: { outer: '#02141a', inner: '#0f766e', emblem: 'olho' },
        variants: { capacete: 'chifres', visor: 'olhosSeparados', peitoral: 'placas',
          bracos: 'garras', calca: 'perneiras', botas: 'garras', capa: 'mantoRasgado',
          nucleo: 'coracao', acessorio: 'lanterna' } },
      { id: 'cascaObsidiana', label: 'Casca Obsidiana',
        description: 'Máscara, exoesqueleto orgânico e olho abissal.',
        substyle: 'obsidian', effect: 'eclipse',
        colors: { primary: '#0f2e2a', secondary: '#010409', accent: '#2dd4bf' },
        cape: { outer: '#010409', inner: '#115e59', emblem: 'olho' },
        variants: { capacete: 'mascara', visor: 'mascaraFenda', peitoral: 'exoesqueleto',
          bracos: 'ombreiras', calca: 'calcaAssimetrica', botas: 'botasPesadas',
          capa: 'capaAssimetrica', nucleo: 'olho', acessorio: 'corrente' } },
      { id: 'ceifadorSimbionte', label: 'Ceifador Simbionte',
        description: 'Capuz rasgado, peitoral assimétrico e veias de alma.',
        substyle: 'ceifador', effect: 'alma',
        colors: { primary: '#04202b', secondary: '#01070a', accent: '#5eead4' },
        cape: { outer: '#01070a', inner: '#0f766e', emblem: 'lua' },
        variants: { capacete: 'capuzRasgado', visor: 'olhosSeparados',
          peitoral: 'peitoralAssimetrico', bracos: 'mangasRasgadas',
          calca: 'saiaRasgada', botas: 'garras', capa: 'mantoRasgado',
          nucleo: 'coracao', acessorio: 'corrente' } }
    ])
  });

  function archetypesForLine(line) {
    return (ARCHETYPES[line] || ARCHETYPES.evangeline).slice();
  }
  function archetypeDef(line, archetypeId) {
    const list = ARCHETYPES[line] || ARCHETYPES.evangeline;
    return list.find(a => a.id === archetypeId) || list[0];
  }
  // Arquétipos da classe que usam esta variante como padrão na parte.
  function archetypesUsingVariant(line, part, variant) {
    return archetypesForLine(line)
      .filter(a => a.variants[part] === variant)
      .map(a => a.id);
  }

  function classDef(classId) {
    return CLASSES[classId] || CLASSES.evangeline;
  }
  function normalizeClassId(classId) {
    return CLASSES[classId] ? classId : 'evangeline';
  }

  function clampNum(v, min, max, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  }
  function validHex(v, fallback) {
    return /^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v).toLowerCase() : fallback;
  }

  function normalizeCape(input, classId) {
    const def = classDef(classId).cape;
    const src = Object.assign({}, def, input || {});
    return {
      enabled: src.enabled !== false,
      length: Math.round(clampNum(src.length, 6, 22, def.length)),
      width: Math.round(clampNum(src.width, 7, 15, def.width)),
      tear: clampNum(src.tear, 0, 1, def.tear),
      wave: clampNum(src.wave, 0, 1, def.wave),
      outer: validHex(src.outer, def.outer),
      inner: validHex(src.inner, def.inner),
      emblem: EMBLEMS[src.emblem] ? src.emblem : def.emblem
    };
  }

  function partSeed(baseSeed, part, counter) {
    return String(baseSeed || 'vexanium-1') + ':' + part + ':' + counter;
  }

  function taxonomyOf(state) {
    if (state && state.taxonomy) return STUDIO.normalizeTaxonomy(state.taxonomy);
    const line = Object.keys(STUDIO.LINES).find(key =>
      STUDIO.LINES[key].classId === normalizeClassId(state && state.classId)) || 'evangeline';
    return STUDIO.taxonomyForLine(line);
  }

  function createDesignState(classId, baseSeed, capeOverrides, taxonomyOverrides, archetypeId) {
    const taxonomy = taxonomyOverrides
      ? STUDIO.normalizeTaxonomy(taxonomyOverrides)
      : null;
    const id = normalizeClassId(taxonomy ? taxonomy.classId : classId);
    const tax = taxonomy || taxonomyOf({ classId: id });
    const archetype = archetypeDef(tax.line, archetypeId);
    const base = baseSeed == null || baseSeed === '' ? 'vexanium-1' : String(baseSeed);
    const parts = {};
    for (const part of Object.keys(PARTS)) {
      parts[part] = {
        seed: partSeed(base, part, 0), counter: 0, locked: false,
        variant: null, theme: 'geral', origin: null, recent: []
      };
    }
    return {
      classId: id,
      baseSeed: base,
      taxonomy: tax,
      archetype: archetype.id,
      extras: Object.assign({ halo: false, asas: false }, archetype.extras),
      library: { selected: defaultLibrarySelection(tax.line), counter: 0, recent: [] },
      parts,
      cape: normalizeCape(capeOverrides, id),
      variety: { rolls: 0, seen: {} },
      history: []
    };
  }

  // Troca o modelo-base: subestilo/efeito e variantes padrão do
  // arquétipo (respeitando travas). Paleta volta em design.colors
  // quando a interface não impõe cores próprias.
  function setArchetype(state, archetypeId) {
    const next = cloneState(state);
    const archetype = archetypeDef(next.taxonomy.line, archetypeId);
    next.history = (next.history || []).concat([snapshotOf(state)]).slice(-30);
    next.archetype = archetype.id;
    next.taxonomy = STUDIO.normalizeTaxonomy(Object.assign({}, next.taxonomy, {
      substyle: archetype.substyle, effect: archetype.effect
    }));
    next.cape = normalizeCape(Object.assign({}, next.cape, archetype.cape), next.classId);
    { // capa do arquétipo entra/sai da biblioteca da classe
      const capeItem = libraryForLine(next.taxonomy.line)
        .find(item => item.kind === 'capa');
      if (capeItem) {
        const selected = new Set(next.library.selected);
        if (next.cape.enabled) selected.add(capeItem.id);
        else selected.delete(capeItem.id);
        next.library.selected = libraryForLine(next.taxonomy.line)
          .map(item => item.id).filter(id => selected.has(id));
      }
    }
    if (archetype.extras) {
      next.extras = Object.assign({}, next.extras, archetype.extras);
      if (next.taxonomy.line === 'sagrado') {
        const selected = new Set(next.library.selected);
        if (next.extras.halo) selected.add('sacerdote:aureola');
        else selected.delete('sacerdote:aureola');
        if (next.extras.asas) selected.add('sacerdote:asas-luz');
        else selected.delete('sacerdote:asas-luz');
        next.library.selected = libraryForLine('sagrado')
          .map(item => item.id).filter(id => selected.has(id));
      }
    }
    for (const part of Object.keys(PARTS)) {
      if (next.parts[part].locked) continue;
      const variant = archetype.variants[part];
      next.parts[part].variant = variant;
      next.parts[part].origin = { line: next.taxonomy.line,
        substyle: archetype.substyle, effect: archetype.effect, source: 'principal' };
      registrarVariedade(next, part, variant);
    }
    return next;
  }

  // Auréola/asas de luz (Sacerdote): toggles independentes.
  function setExtras(state, patch) {
    const next = cloneState(state);
    next.history = (next.history || []).concat([snapshotOf(state)]).slice(-30);
    next.extras = Object.assign({}, next.extras, patch || {});
    next.extras.halo = !!next.extras.halo;
    next.extras.asas = !!next.extras.asas;
    if (next.taxonomy.line === 'sagrado') {
      const selected = new Set(next.library.selected);
      if (next.extras.halo) selected.add('sacerdote:aureola');
      else selected.delete('sacerdote:aureola');
      if (next.extras.asas) selected.add('sacerdote:asas-luz');
      else selected.delete('sacerdote:asas-luz');
      next.library.selected = libraryForLine('sagrado')
        .map(item => item.id).filter(id => selected.has(id));
    }
    return next;
  }

  // Anti-repetição + contador de variedade: últimas variantes por
  // parte ficam fora do próximo sorteio e o que já foi visto conta.
  function registrarVariedade(state, part, variant) {
    if (!variant) return;
    const entry = state.parts[part];
    entry.recent = (entry.recent || []).filter(v => v !== variant)
      .concat(variant).slice(-4);
    state.variety = state.variety || { rolls: 0, seen: {} };
    state.variety.seen = state.variety.seen || {};
    const seen = new Set(state.variety.seen[part] || []);
    seen.add(variant);
    state.variety.seen[part] = [...seen];
  }
  function varietyReport(state) {
    const normalized = cloneState(state);
    const porParte = {};
    let vistas = 0, total = 0;
    for (const part of Object.keys(PARTS)) {
      const pool = uniqueEligibleEntries(normalized, part).map(e => e.variant);
      const seen = ((normalized.variety || {}).seen || {})[part] || [];
      const vistasParte = pool.filter(v => seen.includes(v)).length;
      porParte[part] = { vistas: vistasParte, total: pool.length,
        recentes: (normalized.parts[part].recent || []).slice() };
      vistas += vistasParte; total += pool.length;
    }
    return { rolls: (normalized.variety || {}).rolls || 0,
      vistas, total, porParte,
      rotulo: 'Variedade: ' + vistas + '/' + total +
        ' variantes vistas · anti-repetição ativa' };
  }


  // Capa/auréola/asas são itens da biblioteca: a seleção manda.
  function syncLibraryEffects(state) {
    const selected = new Set((state.library && state.library.selected) || []);
    const capeItem = libraryForLine(state.taxonomy.line)
      .find(item => item.kind === 'capa');
    if (capeItem) state.cape.enabled = selected.has(capeItem.id);
    if (state.taxonomy.line === 'sagrado') {
      state.extras.halo = selected.has('sacerdote:aureola');
      state.extras.asas = selected.has('sacerdote:asas-luz');
    }
    return state;
  }
  function setLibraryItem(state, moduleId, enabled) {
    const next = cloneState(state);
    const check = validateModuleForClass(next.taxonomy.line, moduleId);
    if (!check.ok) return { state: next, changed: false, motivo: check.motivo };
    next.history = (next.history || []).concat([snapshotOf(state)]).slice(-30);
    const selected = new Set(next.library.selected);
    if (enabled) selected.add(moduleId); else selected.delete(moduleId);
    next.library.selected = libraryForLine(next.taxonomy.line)
      .map(item => item.id).filter(id => selected.has(id));
    syncLibraryEffects(next);
    return { state: next, changed: true, motivo: check.motivo, item: check.item };
  }
  // Rolar dependências: sorteia só dentro da biblioteca da classe,
  // com anti-repetição da assinatura anterior.
  function rollLibrary(state) {
    const next = cloneState(state);
    next.history = (next.history || []).concat([snapshotOf(state)]).slice(-30);
    const items = libraryForLine(next.taxonomy.line);
    const counter = (next.library.counter || 0) + 1;
    const rng = C.rngFromSeed(next.baseSeed + ':biblioteca:' +
      next.taxonomy.line + ':' + counter);
    let selected = null;
    for (let attempt = 0; attempt < 12; attempt++) {
      selected = items.filter(item => rng() < (item.padrao ? 0.78 : 0.45))
        .map(item => item.id);
      const signature = selected.join(',');
      if (signature !== next.library.selected.join(',') &&
          !next.library.recent.includes(signature)) break;
    }
    next.library = {
      selected, rejected: [], counter,
      recent: next.library.recent.concat(selected.join(',')).slice(-6)
    };
    syncLibraryEffects(next);
    return { state: next, rolled: true, selected: selected.slice(),
      labels: items.filter(item => selected.includes(item.id))
        .map(item => item.label) };
  }

  function cloneState(state) {
    // Clone manual: JSON.stringify/parse aqui custava ~metade do tempo
    // de cada clique (resolveDesign chama cloneState em massa).
    const src = state || {};
    const next = Object.assign({}, src, {
      taxonomy: src.taxonomy ? Object.assign({}, src.taxonomy) : src.taxonomy,
      parts: src.parts ? Object.assign({}, src.parts) : src.parts,
      cape: src.cape ? Object.assign({}, src.cape) : src.cape,
      extras: src.extras ? Object.assign({}, src.extras) : src.extras,
      library: src.library ? Object.assign({}, src.library, {
        selected: Array.isArray(src.library.selected)
          ? src.library.selected.slice() : src.library.selected,
        recent: Array.isArray(src.library.recent)
          ? src.library.recent.slice() : src.library.recent
      }) : src.library,
      variety: src.variety ? Object.assign({}, src.variety, {
        seen: src.variety.seen ? Object.assign({}, src.variety.seen) : src.variety.seen
      }) : src.variety,
      history: Array.isArray(src.history) ? src.history.slice() : src.history
    });
    next.classId = normalizeClassId(next.classId);
    next.baseSeed = next.baseSeed || 'vexanium-1';
    next.taxonomy = taxonomyOf(next);
    next.archetype = archetypeDef(next.taxonomy.line, next.archetype).id;
    next.variety = next.variety && typeof next.variety === 'object'
      ? { rolls: next.variety.rolls || 0, seen: next.variety.seen || {} }
      : { rolls: 0, seen: {} };
    next.parts = next.parts || {};
    for (const part of Object.keys(PARTS)) {
      const entry = next.parts[part] || {};
      next.parts[part] = {
        seed: entry.seed || partSeed(next.baseSeed, part, entry.counter || 0),
        counter: entry.counter || 0,
        locked: !!entry.locked,
        variant: PART_VARIANTS[part][entry.variant] ? entry.variant : null,
        recent: Array.isArray(entry.recent)
          ? entry.recent.filter(v => PART_VARIANTS[part][v]).slice(-4) : [],
        theme: 'geral',
        origin: entry.origin && STUDIO.LINES[entry.origin.line]
          ? entry.origin : null
      };
    }
    next.cape = normalizeCape(next.cape, next.classId);
    next.extras = { halo: !!(next.extras && next.extras.halo),
      asas: !!(next.extras && next.extras.asas) };
    const hadLibrary = !!(next.library &&
      Array.isArray(next.library.selected));
    const libNorm = normalizeLibrary(next.taxonomy.line,
      next.library && next.library.selected);
    if (!hadLibrary) {
      // Estado novo/legado: capa e extras já definidos entram na
      // biblioteca (ex.: arquétipo do robô com capa ligada).
      const selected = new Set(libNorm.selected);
      const capeItem = libraryForLine(next.taxonomy.line)
        .find(item => item.kind === 'capa');
      if (capeItem) {
        if (next.cape.enabled) selected.add(capeItem.id);
        else selected.delete(capeItem.id);
      }
      if (next.taxonomy.line === 'sagrado') {
        if (next.extras.halo) selected.add('sacerdote:aureola');
        else selected.delete('sacerdote:aureola');
        if (next.extras.asas) selected.add('sacerdote:asas-luz');
        else selected.delete('sacerdote:asas-luz');
      }
      libNorm.selected = libraryForLine(next.taxonomy.line)
        .map(item => item.id).filter(id => selected.has(id));
    }
    next.library = {
      selected: libNorm.selected,
      rejected: libNorm.rejected,
      counter: (next.library && next.library.counter) || 0,
      recent: Array.isArray(next.library && next.library.recent)
        ? next.library.recent.slice(-6) : []
    };
    syncLibraryEffects(next);
    next.history = Array.isArray(next.history) ? next.history : [];
    return next;
  }

  function unique(list) {
    return [...new Set((list || []).filter(Boolean))];
  }

/*
   * Repertório elegível de uma parte, com origem rotulada.
   * Regra dura: variante só entra se as tags dela batem com
   * linha + subestilo + efeito. Criatividade NÃO abre o catálogo:
   * ela só pesa as favorecidas do subestilo dentro do tema e aumenta
   * a assimetria dos parâmetros. Mistura só acontece onde o usuário
   * pediu: subestilo Livre/Misturar, tema secundário com peso > 0 ou
   * tema próprio da parte — e a origem diz de onde veio.
   */
  function compatibleEntries(part, taxonomy, source) {
    return Object.keys(PART_VARIANTS[part])
      .filter(variant => isVariantCompatible(part, variant, taxonomy))
      .map(variant => ({
        variant,
        label: PART_VARIANTS[part][variant],
        tags: variantTags(part, variant),
        archetypes: archetypesUsingVariant(taxonomy.line, part, variant),
        origin: {
          line: taxonomy.line, substyle: taxonomy.substyle,
          effect: taxonomy.effect, source: source || 'principal'
        }
      }));
  }
  function eligibleVariantEntries(state, part) {
    const normalized = cloneState(state);
    const taxonomy = normalized.taxonomy;
    // Escopo fechado do personagem: tema próprio de outra classe,
    // tema secundário e Livre/Misturar são ignorados aqui — só entra
    // variante cujas tags incluem esta linha + subestilo + efeito.
    let pool = compatibleEntries(part, taxonomy, 'principal');
    if (pool.length < 2) {
      const semEfeito = Object.keys(PART_VARIANTS[part])
        .filter(variant => {
          const t = variantTags(part, variant);
          return t.lines.includes(taxonomy.line) &&
            t.substyles.includes(taxonomy.substyle);
        })
        .map(variant => ({ variant, label: PART_VARIANTS[part][variant],
          tags: variantTags(part, variant),
          archetypes: archetypesUsingVariant(taxonomy.line, part, variant),
          origin: { line: taxonomy.line, substyle: taxonomy.substyle,
            effect: taxonomy.effect, source: 'principal' } }));
      if (semEfeito.length > pool.length) pool = semEfeito;
    }
    if (pool.length < 2) {
      const soLinha = Object.keys(PART_VARIANTS[part])
        .filter(variant => variantTags(part, variant).lines.includes(taxonomy.line))
        .map(variant => ({ variant, label: PART_VARIANTS[part][variant],
          tags: variantTags(part, variant),
          archetypes: archetypesUsingVariant(taxonomy.line, part, variant),
          origin: { line: taxonomy.line, substyle: taxonomy.substyle,
            effect: taxonomy.effect, source: 'principal' } }));
      if (soLinha.length > pool.length) pool = soLinha;
    }
    const favored = (STUDIO.SUBSTYLES[taxonomy.substyle] || {}).favored || {};
    const favoredSet = new Set(favored[part] || []);
    const repeats = Math.floor(taxonomy.creativity / 34);
    let weighted = pool.slice();
    for (let i = 0; i < repeats; i++) {
      weighted = weighted.concat(pool.filter(e => favoredSet.has(e.variant)));
    }
    // Variantes padrão dos 3 arquétipos pesam mais: a rolagem visita
    // os três modelos-base em vez de mostrar sempre os mesmos.
    weighted = weighted.concat(pool.filter(e => (e.archetypes || []).length));
    weighted = weighted.concat(pool.filter(e => (e.archetypes || []).length));
    return weighted;
  }
  function eligibleVariants(state, part) {
    return eligibleVariantEntries(state, part).map(e => e.variant);
  }
  // Variantes únicas elegíveis, na ordem do catálogo (para as setas).
  function uniqueEligibleEntries(state, part) {
    const seen = new Map();
    for (const entry of eligibleVariantEntries(state, part)) {
      if (!seen.has(entry.variant)) seen.set(entry.variant, entry);
    }
    return Object.keys(PART_VARIANTS[part])
      .filter(variant => seen.has(variant))
      .map(variant => seen.get(variant));
  }

  function variantFor(classId, part, seed, state) {
    const entries = state
      ? eligibleVariantEntries(state, part)
      : unique(classDef(classId).pool[part] || []).map(variant => ({
          variant, label: PART_VARIANTS[part][variant],
          tags: variantTags(part, variant), origin: null
        }));
    const pool = entries.length ? entries
      : Object.keys(PART_VARIANTS[part]).map(variant => ({
          variant, label: PART_VARIANTS[part][variant],
          tags: variantTags(part, variant), origin: null
        }));
    const rng = C.rngFromSeed(seed);
    const chosen = pool[Math.floor(rng() * pool.length) % pool.length];
    const creativity = state ? taxonomyOf(state).creativity : 50;
    const amplitude = 0.35 + creativity / 100 * 0.65;
    return {
      variant: chosen.variant,
      label: PART_VARIANTS[part][chosen.variant],
      tags: chosen.tags,
      origin: chosen.origin,
      originLabel: originLabel(chosen.origin),
      // Parâmetros determinísticos; criatividade alta aumenta assimetria.
      param: Math.round((0.5 + (rng() - 0.5) * amplitude) * 100) / 100,
      param2: Math.round((0.5 + (rng() - 0.5) * amplitude) * 100) / 100
    };
  }

  // Resolve o estado em design concreto: variante + parâmetros por parte.
  function resolveDesign(state, colors) {
    const normalized = cloneState(state || {});
    const taxonomy = normalized.taxonomy;
    const id = normalized.classId;
    const def = classDef(id);
    const parts = {};
    for (const part of Object.keys(PARTS)) {
      const entry = normalized.parts[part];
      // Variante guardada de outro tema não vaza: se as tags não batem
      // com linha+subestilo+efeito atuais (e não é mistura explícita
      // elegível), resolve para uma variante do tema. A guardada volta
      // se o usuário retornar ao tema dela.
      const elegivel = entry.variant &&
        uniqueEligibleEntries(normalized, part)
          .some(e => e.variant === entry.variant);
      // Modelo padrão do personagem: primeira variante do repertório
      // da classe que cabe no escopo (kabuto+menpo, máscara+cachecol...).
      const archetypePadrao = archetypeDef(taxonomy.line, normalized.archetype)
        .variants[part];
      const padrao = !entry.variant && !entry.counter
        ? [archetypePadrao, ...unique(def.pool[part] || [])].find(variant =>
            uniqueEligibleEntries(normalized, part)
              .some(e => e.variant === variant))
        : null;
      const resolved = elegivel
        ? Object.assign(variantFor(id, part, entry.seed, normalized), {
            variant: entry.variant,
            label: PART_VARIANTS[part][entry.variant],
            tags: variantTags(part, entry.variant),
            origin: entry.origin ||
              uniqueEligibleEntries(normalized, part)
                .find(e => e.variant === entry.variant).origin
          })
        : padrao
          ? Object.assign(variantFor(id, part, entry.seed, normalized), {
              variant: padrao, label: PART_VARIANTS[part][padrao],
              tags: variantTags(part, padrao),
              origin: { line: taxonomy.line, substyle: taxonomy.substyle,
                effect: taxonomy.effect, source: 'principal' }
            })
          : variantFor(id, part, entry.seed, normalized);
      resolved.originLabel = originLabel(resolved.origin);
      parts[part] = Object.assign({}, resolved, {
        seed: entry.seed, counter: entry.counter || 0,
        locked: !!entry.locked, theme: entry.theme || 'geral'
      });
    }
    const substyle = STUDIO.SUBSTYLES[taxonomy.substyle];
    const archetype = archetypeDef(taxonomy.line, normalized.archetype);
    return {
      classId: id,
      classLabel: def.label,
      archetype: archetype.id,
      archetypeLabel: archetype.label,
      archetypeDescription: archetype.description,
      archetypes: archetypesForLine(taxonomy.line).map(a => ({
        id: a.id, label: a.label, description: a.description,
        colors: a.colors, substyle: a.substyle, effect: a.effect,
        atual: a.id === archetype.id
      })),
      variety: varietyReport(normalized),
      extras: Object.assign({}, normalized.extras),
      taxonomy,
      line: taxonomy.line,
      lineLabel: taxonomy.lineLabel,
      substyle: taxonomy.substyle,
      substyleLabel: taxonomy.substyleLabel,
      effect: taxonomy.effect,
      creativity: taxonomy.creativity,
      descricao: def.descricao,
      tags: unique([...(STUDIO.LINES[taxonomy.line].tags || []), ...def.tags]),
      materiais: def.materiais,
      peso: def.peso,
      baseSeed: normalized.baseSeed,
      parts,
      cape: normalized.cape,
      colors: {
        primary: validHex(colors && colors.primary, archetype.colors.primary),
        secondary: validHex(colors && colors.secondary, archetype.colors.secondary),
        accent: validHex(colors && colors.accent, archetype.colors.accent)
      },
      style: def.style,
      theme: STUDIO.EFFECTS[taxonomy.effect].theme,
      thickness: Math.max(0.5, Math.min(2.5,
        def.thickness + (substyle ? substyle.thicknessDelta : 0))),
      modules: reliefModulesForSelection(taxonomy.line, normalized.library.selected),
      library: libraryForLine(taxonomy.line).map(item => Object.assign({}, item, {
        selected: normalized.library.selected.includes(item.id)
      })),
      librarySelected: normalized.library.selected.slice(),
      libraryRejected: (normalized.library.rejected || []).slice(),
      scaleLimit: def.scaleLimit.slice(),
      scaleLimitLabel: def.label + ': até ' + def.scaleLimit.join('×') +
        ' px (com capa e módulos da classe)',
      inspirationNote: INSPIRATION_NOTE,
      capeNote: CAPE_NOTE
    };
  }

  function snapshotOf(state) {
    const normalized = cloneState(state);
    return JSON.parse(JSON.stringify({
      classId: normalized.classId,
      taxonomy: normalized.taxonomy,
      archetype: normalized.archetype,
      extras: normalized.extras,
      library: normalized.library,
      variety: normalized.variety,
      parts: normalized.parts,
      cape: normalized.cape
    }));
  }

  /*
   * Rola uma parte de verdade: escolhe explicitamente outra silhueta
   * nomeada do repertório temático e grava a variante no estado.
   * Nunca repete a atual; as outras partes não são tocadas.
   */
  function rollPart(state, part) {
    if (!PARTS[part]) throw new Error('Parte desconhecida: ' + part);
    const next = cloneState(state);
    if (next.parts[part].locked) return { state: next, rolled: false, part };
    next.history = (next.history || []).concat([snapshotOf(state)]).slice(-30);
    const atual = resolveDesign(next).parts[part].variant;
    // Anti-repetição: fora a atual e as últimas vistas nesta parte
    // (janela adaptativa para sempre sobrar candidato).
    const unicas = uniqueEligibleEntries(next, part)
      .filter(e => e.variant !== atual);
    const janela = Math.max(0, Math.min(3, unicas.length - 1));
    const recentes = new Set((next.parts[part].recent || [])
      .filter(v => v !== atual).slice(-janela));
    let weighted = eligibleVariantEntries(next, part)
      .filter(e => e.variant !== atual && !recentes.has(e.variant));
    if (!weighted.length) {
      weighted = eligibleVariantEntries(next, part)
        .filter(e => e.variant !== atual);
    }
    const candidates = weighted.length ? weighted : unicas;
    const counter = (next.parts[part].counter || 0) + 1;
    const seed = partSeed(next.baseSeed, part, counter);
    const rng = C.rngFromSeed(seed + ':' + next.taxonomy.line + ':' +
      next.taxonomy.substyle + ':' + next.taxonomy.effect);
    const chosen = candidates[Math.floor(rng() * candidates.length) % candidates.length];
    next.parts[part] = Object.assign({}, next.parts[part], {
      seed, counter, locked: false, variant: chosen.variant,
      origin: chosen.origin
    });
    registrarVariedade(next, part, atual);
    registrarVariedade(next, part, chosen.variant);
    next.variety.rolls = (next.variety.rolls || 0) + 1;
    return {
      state: next, rolled: true, part,
      archetypes: chosen.archetypes || [],
      variety: varietyReport(next),
      from: atual, to: chosen.variant,
      fromLabel: PART_VARIANTS[part][atual],
      toLabel: PART_VARIANTS[part][chosen.variant],
      origin: chosen.origin, originLabel: originLabel(chosen.origin)
    };
  }

  // Setas de jogo: anterior/próxima variante compatível com o tema.
  function stepPart(state, part, direction) {
    if (!PARTS[part]) throw new Error('Parte desconhecida: ' + part);
    const next = cloneState(state);
    if (next.parts[part].locked) return { state: next, stepped: false, part };
    const entries = uniqueEligibleEntries(next, part);
    if (entries.length < 2) return { state: next, stepped: false, part };
    const atual = resolveDesign(next).parts[part].variant;
    let index = entries.findIndex(e => e.variant === atual);
    if (index < 0) index = 0;
    const dir = direction < 0 ? -1 : 1;
    const chosen = entries[(index + dir + entries.length) % entries.length];
    next.history = (next.history || []).concat([snapshotOf(state)]).slice(-30);
    const counter = (next.parts[part].counter || 0) + 1;
    next.parts[part] = Object.assign({}, next.parts[part], {
      seed: partSeed(next.baseSeed, part, counter), counter,
      locked: false, variant: chosen.variant, origin: chosen.origin
    });
    registrarVariedade(next, part, atual);
    registrarVariedade(next, part, chosen.variant);
    return {
      state: next, stepped: true, part, from: atual, to: chosen.variant,
      fromLabel: PART_VARIANTS[part][atual],
      toLabel: PART_VARIANTS[part][chosen.variant],
      origin: chosen.origin, originLabel: originLabel(chosen.origin),
      index: entries.indexOf(chosen), total: entries.length
    };
  }

  // Miniatura clicada: só aceita variante elegível no tema atual.
  function setVariant(state, part, variant) {
    if (!PARTS[part]) throw new Error('Parte desconhecida: ' + part);
    const next = cloneState(state);
    if (next.parts[part].locked) return { state: next, changed: false, part };
    const chosen = uniqueEligibleEntries(next, part)
      .find(e => e.variant === variant);
    if (!chosen) return { state: next, changed: false, part };
    const atual = resolveDesign(next).parts[part].variant;
    next.history = (next.history || []).concat([snapshotOf(state)]).slice(-30);
    const counter = (next.parts[part].counter || 0) + 1;
    next.parts[part] = Object.assign({}, next.parts[part], {
      seed: partSeed(next.baseSeed, part, counter), counter,
      locked: false, variant: chosen.variant, origin: chosen.origin
    });
    registrarVariedade(next, part, atual);
    registrarVariedade(next, part, chosen.variant);
    return {
      state: next, changed: atual !== chosen.variant, part,
      from: atual, to: chosen.variant,
      toLabel: PART_VARIANTS[part][chosen.variant],
      origin: chosen.origin, originLabel: originLabel(chosen.origin)
    };
  }

  function rollAll(state) {
    let next = cloneState(state);
    const roladas = [];
    const snapshot = snapshotOf(state);
    for (const part of Object.keys(PARTS)) {
      if (next.parts[part].locked) continue;
      const resultado = rollPart(next, part);
      next = resultado.state;
      if (resultado.rolled) roladas.push(part);
    }
    next.history = (state.history || []).concat([snapshot]).slice(-30);
    return { state: next, rolled: roladas };
  }

  function undoRoll(state) {
    const next = cloneState(state);
    const anterior = (next.history || []).pop();
    if (!anterior) return { state: next, undone: false };
    next.classId = anterior.classId || next.classId;
    next.taxonomy = anterior.taxonomy || next.taxonomy;
    next.archetype = anterior.archetype || next.archetype;
    next.variety = anterior.variety || next.variety;
    next.extras = anterior.extras || next.extras;
    next.library = anterior.library || next.library;
    next.parts = anterior.parts;
    next.cape = anterior.cape;
    return { state: cloneState(next), undone: true };
  }

  function setLock(state, part, locked) {
    if (!PARTS[part]) throw new Error('Parte desconhecida: ' + part);
    const next = cloneState(state);
    next.parts[part].locked = !!locked;
    return next;
  }

  function setPartTheme(state, part, theme) {
    if (!PARTS[part]) throw new Error('Parte desconhecida: ' + part);
    const next = cloneState(state);
    next.parts[part].theme = 'geral'; // escopo fechado: parte segue o personagem
    return next;
  }

  function setTaxonomy(state, patch) {
    const next = cloneState(state);
    const taxonomy = STUDIO.normalizeTaxonomy(Object.assign({}, next.taxonomy, patch || {}));
    const lineChanged = taxonomy.line !== next.taxonomy.line;
    next.taxonomy = taxonomy;
    next.classId = taxonomy.classId;
    next.cape = normalizeCape(next.cape, next.classId);
    if (lineChanged) {
      next.library = { selected: defaultLibrarySelection(taxonomy.line),
        rejected: [], counter: 0, recent: [] };
      syncLibraryEffects(next);
    }
    return next;
  }

  function setCape(state, patch) {
    const next = cloneState(state);
    next.cape = normalizeCape(Object.assign({}, next.cape, patch || {}), next.classId);
    const capeItem = libraryForLine(next.taxonomy.line)
      .find(item => item.kind === 'capa');
    if (capeItem) {
      const selected = new Set(next.library.selected);
      if (next.cape.enabled) selected.add(capeItem.id);
      else selected.delete(capeItem.id);
      next.library.selected = libraryForLine(next.taxonomy.line)
        .map(item => item.id).filter(id => selected.has(id));
    }
    return next;
  }

  // Impressão digital de uma parte resolvida (para provar isolamento).
  function partFingerprint(design, part) {
    const p = design.parts[part];
    return [design.classId, design.line, design.substyle, part,
      p.variant, p.seed, p.param, p.param2, p.theme].join('|');
  }

  function recipe(state, colors) {
    const design = resolveDesign(state, colors);
    const sementes = {}, travas = {}, variantes = {}, temasPorParte = {};
    for (const part of Object.keys(PARTS)) {
      sementes[part] = design.parts[part].seed;
      travas[part] = design.parts[part].locked;
      temasPorParte[part] = design.parts[part].theme;
      variantes[part] = {
        variante: design.parts[part].variant,
        rotulo: design.parts[part].label,
        origem: design.parts[part].origin,
        origemRotulo: design.parts[part].originLabel,
        tags: design.parts[part].tags
      };
    }
    return {
      taxonomia: STUDIO.recipeTaxonomy(design.taxonomy),
      linhaPrincipal: design.line,
      subestilo: design.substyle,
      efeito: design.effect,
      criatividade: design.creativity,
      classe: design.classId,
      classeRotulo: design.classLabel,
      arquetipo: design.archetype,
      arquetipoRotulo: design.archetypeLabel,
      variedade: design.variety,
      extras: design.extras,
      bibliotecaClasse: design.library,
      bibliotecaSelecionada: design.librarySelected,
      modulosRelevo: design.modules,
      tags: design.tags,
      materiais: design.materiais,
      peso: design.peso,
      sementeBase: design.baseSeed,
      sementesPorParte: sementes,
      travas,
      temasPorParte,
      variantesPorParte: variantes,
      capa: design.cape,
      capaNota: CAPE_NOTE,
      inspiracao: INSPIRATION_NOTE,
      limiteEscalaPx: design.scaleLimit
    };
  }

  // ---- Geometria original por classe/parte (cuboides) ----
  function buildClassCuboids(design, thickness) {
    const t = Number(thickness) || design.thickness || 1.25;
    const pal = C.paletteFor(design.colors.primary, design.colors.secondary, design.colors.accent);
    const cuboids = [];
    const add = (id, label, group, center, size, role, part, color) => {
      cuboids.push({
        id, label, group, center, size, role: role || 'primary',
        module: null, part: part || null, color: color || null, uv: [0, 0]
      });
    };
    const sides = [{ key: 'right', sign: -1 }, { key: 'left', sign: 1 }];
    const P = design.parts;

    // Capacete / capuz
    const cap = P.capacete;
    if (cap.variant === 'capuzAberto') {
      add('class_open_hood_top', 'Capuz aberto (topo)', 'capacete',
        [0, 32.6 + t * 0.4, -0.9], [9.4, 1.6, 8.4], 'primary', 'capacete');
      for (const s of sides) {
        add('class_open_hood_side_' + s.key, 'Capuz aberto (lateral)', 'capacete',
          [s.sign * (4.6 + t * 0.4), 28.8, -0.9], [1.1, 7.2, 7.6], 'primary', 'capacete');
        add('class_open_hood_eye_' + s.key, 'Olho visível no capuz aberto', 'capacete',
          [s.sign * 2, 28.6, 4.3 + t * 0.4], [1.7, 0.9, 0.4], 'dark', 'capacete');
      }
      add('class_open_hood_back', 'Capuz aberto (costas)', 'capacete',
        [0, 28.4, -4.5 - t * 0.4], [9.4, 8, 1], 'primary', 'capacete');
    } else if (cap.variant === 'capuz' || cap.variant === 'capuzRasgado') {
      add('class_hood_top', 'Capuz (topo)', 'capacete', [0, 32.6 + t * 0.4, -0.4],
        [9.4, 1.6, 9.4], 'secondary', 'capacete');
      for (const s of sides) {
        add('class_hood_side_' + s.key, 'Capuz (lateral)', 'capacete',
          [s.sign * (4.6 + t * 0.4), 28.6, -0.4], [1.1, 7.6, 8.6], 'secondary', 'capacete');
      }
      add('class_hood_back', 'Capuz (costas)', 'capacete', [0, 28.4, -4.5 - t * 0.4],
        [9.4, 8, 1], 'secondary', 'capacete');
      add('class_hood_face', 'Sombra do rosto no capuz', 'capacete', [0, 27.7, 4.15 + t * 0.4],
        [5.8, 5.2, 0.5], 'dark', 'capacete');
      for (const s of sides) {
        add('class_hood_eye_' + s.key, 'Olho sob o capuz', 'capacete',
          [s.sign * 1.7, 28.5, 4.5 + t * 0.4], [1.4, 0.8, 0.4], 'accent', 'capacete');
      }
      if (cap.variant === 'capuzRasgado') {
        for (let i = -2; i <= 2; i++) {
          add('class_hood_tear_' + (i + 2), 'Ponta rasgada do capuz', 'capacete',
            [i * 1.9, 23.6 - ((i + 3) % 2) * 0.9, -4.5 - t * 0.4],
            [1.2, 2.2, 0.8], 'secondary', 'capacete');
        }
      }
    } else if (cap.variant === 'mascara') {
      add('class_mask', 'Máscara', 'capacete', [0, 27.6, 4.2 + t], [7.4, 4.6, 0.8], 'dark', 'capacete');
      for (const s of sides) {
        add('class_mask_eye_' + s.key, 'Olho da máscara', 'capacete',
          [s.sign * 1.9, 28.6, 4.7 + t], [1.7, 0.9, 0.5], 'accent', 'capacete');
      }
      add('class_mask_band', 'Faixa da máscara', 'capacete', [0, 30.6, 0],
        [8.6 + t, 1.4, 8.6 + t], 'secondary', 'capacete');
    } else if (cap.variant === 'coroa') {
      add('class_crown_band', 'Coroa (faixa)', 'capacete', [0, 32.4 + t * 0.5, 0],
        [8.8, 1.6, 8.8], 'accent', 'capacete');
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2 + cap.param;
        add('class_crown_spike_' + i, 'Ponta da coroa', 'capacete',
          [Math.sin(ang) * 3.9, 34 + t * 0.5, Math.cos(ang) * 3.9],
          [0.9, 2 + (i % 2) * 0.7, 0.9], 'accent', 'capacete');
      }
    } else if (cap.variant === 'chifres') {
      for (const s of sides) {
        add('class_horn_base_' + s.key, 'Chifre (base)', 'capacete',
          [s.sign * (4.4 + t * 0.3), 31.8, -0.6], [1.2, 3.2, 1.2], 'bone', 'capacete');
        add('class_horn_tip_' + s.key, 'Chifre (ponta)', 'capacete',
          [s.sign * (5.1 + t * 0.3), 33.6, -1.4], [0.85, 2.4, 0.85], 'bone', 'capacete');
      }
    } else if (cap.variant === 'halo') {
      add('class_halo', 'Halo luminoso', 'capacete', [0, 34.6 + t * 0.4, 0],
        [6.4, 0.55, 6.4], 'accentLight', 'capacete');
    } else if (cap.variant === 'antena') {
      add('class_antenna', 'Antena sensor', 'capacete', [3.8, 33.6 + t * 0.4, -1.6],
        [0.55, 2.8, 0.55], 'dark', 'capacete');
      add('class_antenna_tip', 'Ponta da antena', 'capacete', [3.8, 35.2 + t * 0.4, -1.6],
        [1.2, 0.9, 1.2], 'accent', 'capacete');
    } else if (cap.variant === 'viseira') {
      add('class_visor', 'Viseira da classe', 'capacete', [0, 28.4, 4.25 + t],
        [7.6, 1.5, 0.7], 'accent', 'capacete');
    } else if (cap.variant === 'crista') {
      add('class_helm_crest', 'Crista central alta', 'capacete', [0, 33.2 + t * 0.4, 0],
        [1.2, 2.6, 8.8], 'accent', 'capacete');
    } else if (cap.variant === 'capuzPontudo') {
      add('class_pointed_hood', 'Capuz pontudo', 'capacete', [0, 33.1 + t * 0.3, -1.2],
        [7.6, 2.6, 7.6], 'secondary', 'capacete');
      add('class_pointed_hood_tip', 'Ponta do capuz', 'capacete', [0, 34.1, -2.6],
        [2.2, 1.6, 3.4], 'secondary', 'capacete');
    } else if (cap.variant === 'kabuto' || cap.variant === 'kabutoOni' ||
        cap.variant === 'kabutoMaedate') {
      add('class_kabuto', 'Kabuto lamelar', 'capacete', [0, 32.4 + t * 0.4, 0],
        [9.6, 2.2, 9.6], 'primary', 'capacete');
      add('class_kabuto_band', 'Faixa preta do kabuto', 'capacete', [0, 31.2, 0],
        [9.8, 0.9, 9.8], 'secondary', 'capacete');
      for (const side of sides) {
        // Shikoro: abas laterais em lamelas vermelhas/pretas.
        for (let i = 0; i < 3; i++) {
          add('class_kabuto_flap_' + side.key + '_' + i, 'Shikoro do kabuto', 'capacete',
            [side.sign * (4.9 + i * 0.35), 30 - i * 1.7, -0.6],
            [1.1, 1.5, 7.6], i % 2 ? 'secondary' : 'primary', 'capacete');
        }
      }
      if (cap.variant === 'kabutoOni') {
        for (const side of sides) {
          add('class_kabuto_oni_horn_' + side.key, 'Chifre branco do oni', 'capacete',
            [side.sign * 3.6, 34.3, 2.6], [1.1, 2.6, 1.1], 'bone', 'capacete');
        }
      } else if (cap.variant === 'kabutoMaedate') {
        add('class_kabuto_maedate', 'Maedate dourado', 'capacete', [0, 34.2, 4.4],
          [3.2, 3, 0.7], 'accent', 'capacete');
        for (const side of sides) {
          add('class_kabuto_gold_horn_' + side.key, 'Chifre dourado do kabuto', 'capacete',
            [side.sign * 4.2, 34, 1.8], [0.9, 3.2, 0.9], 'accent', 'capacete');
        }
      } else {
        add('class_kabuto_crest', 'Crista do kabuto', 'capacete', [0, 34, 3.4],
          [1.2, 2.2, 0.7], 'accent', 'capacete');
      }
    } else if (cap.variant === 'chapeuMago') {
      add('class_mage_hat_brim', 'Aba do chapéu de mago', 'capacete', [0, 32.8, 0],
        [11.5, 0.8, 11.5], 'secondary', 'capacete');
      add('class_mage_hat_cone', 'Cone do chapéu de mago', 'capacete', [0, 34.2, -0.6],
        [5.6, 2.6, 5.6], 'primary', 'capacete');
      add('class_mage_hat_tip', 'Ponta do chapéu', 'capacete', [1.4, 35.2, -1.4],
        [2.2, 1.4, 2.2], 'primary', 'capacete');
    } else if (cap.variant === 'cabeloBranco') {
      add('class_white_hair_top', 'Cabelo branco (topo)', 'capacete', [0, 32.5, -0.4],
        [9.2, 1.6, 9.2], 'secondary', 'capacete', '#f8fafc');
      for (const side of sides) {
        add('class_white_hair_side_' + side.key, 'Cabelo branco (lateral)', 'capacete',
          [side.sign * 4.7, 27.9, -1.4], [1, 9, 6.4], 'secondary', 'capacete', '#f8fafc');
      }
      add('class_white_hair_back', 'Cabelo branco (costas)', 'capacete', [0, 27.2, -4.7],
        [9.2, 10.4, 1], 'secondary', 'capacete', '#e2e8f0');
    } else if (cap.variant === 'cabeloGrisalho') {
      add('class_grey_hair_top', 'Cabelo grisalho (topo)', 'capacete', [0, 32.5, -0.4],
        [9.2, 1.6, 9.2], 'secondary', 'capacete', '#d1d5db');
      for (const side of sides) {
        add('class_grey_hair_side_' + side.key, 'Cabelo grisalho (lateral)', 'capacete',
          [side.sign * 4.7, 28.6, -1.4], [1, 7.6, 6.4], 'secondary', 'capacete', '#d1d5db');
      }
      add('class_grey_hair_back', 'Cabelo grisalho (costas)', 'capacete', [0, 27.8, -4.7],
        [9.2, 9.2, 1], 'secondary', 'capacete', '#d1d5db');
    } else if (cap.variant === 'cabeloLongo') {
      add('class_hair_top', 'Cabelo longo (topo)', 'capacete', [0, 32.5, -0.4],
        [9.2, 1.8, 9.2], 'secondary', 'capacete');
      for (const side of sides) {
        add('class_hair_side_' + side.key, 'Cabelo longo (lateral)', 'capacete',
          [side.sign * 4.7, 27.5, -1.2], [1.1, 9.5, 6.8], 'secondary', 'capacete');
      }
      add('class_hair_back', 'Cabelo longo (costas)', 'capacete', [0, 26.8, -4.7],
        [9.2, 11, 1], 'secondary', 'capacete');
    } else if (cap.variant === 'faixaCabeca') {
      add('class_headband', 'Faixa na cabeça', 'capacete', [0, 30.6, 0],
        [8.8, 1.6, 8.8], 'accent', 'capacete');
      add('class_headband_tail', 'Ponta da faixa', 'capacete', [4.6, 28.6, -2.8],
        [1.1, 4.2, 0.7], 'accent', 'capacete');
    } else if (cap.variant === 'elmoAlado') {
      for (const side of sides) {
        add('class_helm_fin_' + side.key, 'Aleta do elmo', 'capacete',
          [side.sign * (5 + t * 0.3), 31.4, -0.8], [0.8, 3.4, 5.8],
          'accent', 'capacete');
      }
    } else { // elmo
      add('class_helm_ridge', 'Crista do elmo', 'capacete', [0, 32.7 + t * 0.5, 0],
        [1.1, 1.7, 8.6], 'secondary', 'capacete');
    }

    // Visor / olhos: parte própria, sempre com silhueta legível.
    const vis = P.visor;
    const visorZ = 4.35 + t;
    if (vis.variant === 'faixaUnica') {
      add('visor_faixa', 'Visor faixa única', 'capacete', [0, 28.5, visorZ],
        [7.8, 1.35, 0.65], 'accent', 'visor');
    } else if (vis.variant === 'olhosSeparados') {
      for (const side of sides) {
        add('visor_olho_' + side.key, 'Olho separado', 'capacete',
          [side.sign * 2, 28.5, visorZ], [2.1, 1.15, 0.65], 'accentLight', 'visor');
      }
    } else if (vis.variant === 'visorT') {
      add('visor_t_horizontal', 'Visor em T (horizontal)', 'capacete', [0, 28.8, visorZ],
        [7.8, 1.25, 0.65], 'accent', 'visor');
      add('visor_t_vertical', 'Visor em T (vertical)', 'capacete', [0, 26.8, visorZ],
        [1.35, 3.6, 0.65], 'accent', 'visor');
    } else if (vis.variant === 'visorCruz') {
      add('visor_cruz_horizontal', 'Visor em cruz (horizontal)', 'capacete', [0, 28.5, visorZ],
        [7.2, 1.1, 0.65], 'accentLight', 'visor');
      add('visor_cruz_vertical', 'Visor em cruz (vertical)', 'capacete', [0, 28.5, visorZ],
        [1.25, 5.2, 0.65], 'accentLight', 'visor');
    } else if (vis.variant === 'capuzSombra') {
      add('visor_sombra', 'Sombra do capuz sobre os olhos', 'capacete', [0, 28.4, visorZ - 0.15],
        [7.4, 2.8, 0.55], 'dark', 'visor');
      for (const side of sides) {
        add('visor_sombra_olho_' + side.key, 'Olho sob a sombra', 'capacete',
          [side.sign * 1.8, 28.3, visorZ + 0.25], [1.25, 0.75, 0.45],
          'accentLight', 'visor');
      }
    } else if (vis.variant === 'haloOlhos') {
      add('visor_halo', 'Halo do visor', 'capacete', [0, 31.3, visorZ - 0.4],
        [6.8, 0.65, 0.65], 'accentLight', 'visor');
      for (const side of sides) {
        add('visor_halo_olho_' + side.key, 'Olho de luz do halo', 'capacete',
          [side.sign * 2, 28.4, visorZ], [1.7, 1.5, 0.65], 'accentLight', 'visor');
      }
      add('visor_halo_gema', 'Gema central do halo', 'capacete', [0, 29.8, visorZ],
        [1.3, 1.3, 0.65], 'accent', 'visor');
    } else if (vis.variant === 'mascaraFenda') {
      add('visor_mascara', 'Máscara do visor', 'capacete', [0, 27.8, visorZ - 0.1],
        [7.6, 4.8, 0.6], 'dark', 'visor');
      add('visor_fenda_1', 'Fenda diagonal (alta)', 'capacete', [-1.7, 29, visorZ + 0.3],
        [3.2, 0.8, 0.45], 'accent', 'visor');
      add('visor_fenda_2', 'Fenda diagonal (baixa)', 'capacete', [1.7, 27.9, visorZ + 0.3],
        [3.2, 0.8, 0.45], 'accent', 'visor');
    } else if (vis.variant === 'mascaraBaixa') {
      add('visor_mascara_baixa', 'Máscara baixa do ninja', 'capacete',
        [0, 25.8, visorZ - 0.1], [7.8, 3.2, 0.7], 'dark', 'visor');
      for (const side of sides) {
        add('visor_mascara_baixa_olho_' + side.key, 'Olho visível sobre a máscara',
          'capacete', [side.sign * 2, 28.6, visorZ], [1.8, 0.9, 0.5], 'dark', 'visor');
      }
    } else if (vis.variant === 'barbaGrisalha') {
      for (const side of sides) {
        add('visor_anciao_olho_' + side.key, 'Olho do ancião', 'capacete',
          [side.sign * 2, 28.6, visorZ], [1.7, 0.9, 0.6], 'dark', 'visor');
      }
      add('visor_barba_grisalha', 'Barba grisalha', 'capacete', [0, 25.7, visorZ - 0.1],
        [7.4, 3.8, 0.8], 'secondary', 'visor', '#e5e7eb');
      add('visor_barba_grisalha_ponta', 'Ponta da barba grisalha', 'capacete',
        [0, 23.4, visorZ - 0.25], [4.2, 1.8, 0.7], 'secondary', 'visor', '#d1d5db');
    } else if (vis.variant === 'barba') {
      for (const side of sides) {
        add('visor_barba_olho_' + side.key, 'Olho do bárbaro', 'capacete',
          [side.sign * 2, 28.6, visorZ], [1.9, 1, 0.6], 'accent', 'visor');
      }
      add('visor_barba', 'Barba', 'capacete', [0, 25.9, visorZ - 0.15],
        [7.6, 3.4, 0.7], 'secondary', 'visor');
      add('visor_barba_ponta', 'Ponta da barba', 'capacete', [0, 23.9, visorZ - 0.3],
        [4.6, 1.6, 0.6], 'secondary', 'visor');
    } else if (vis.variant === 'mascaraOni') {
      add('visor_oni', 'Máscara oni vermelha', 'capacete', [0, 27.6, visorZ - 0.1],
        [7.8, 5.6, 0.65], 'primary', 'visor');
      for (const side of sides) {
        add('visor_oni_olho_' + side.key, 'Olho da máscara oni', 'capacete',
          [side.sign * 2, 28.8, visorZ + 0.3], [1.8, 1, 0.45], 'dark', 'visor');
      }
      for (let i = -2; i <= 2; i++) {
        add('visor_oni_dente_' + (i + 2), 'Dente branco do oni', 'capacete',
          [i * 1.35, 25.6, visorZ + 0.3], [0.95, 1.5, 0.45], 'bone', 'visor');
      }
    } else if (vis.variant === 'menpoDourado') {
      for (const side of sides) {
        add('visor_menpo_olho_' + side.key, 'Olho sobre o menpo', 'capacete',
          [side.sign * 2, 28.7, visorZ], [2, 1.1, 0.65], 'accentLight', 'visor');
      }
      add('visor_menpo', 'Menpo dourado', 'capacete', [0, 26.2, visorZ - 0.05],
        [7.4, 2.8, 0.65], 'accent', 'visor');
      add('visor_menpo_boca', 'Boca do menpo', 'capacete', [0, 25.9, visorZ + 0.3],
        [4.4, 0.7, 0.45], 'dark', 'visor');
    } else { // viseiraAngular
      add('visor_angular_centro', 'Viseira angular (centro)', 'capacete', [0, 28.9, visorZ],
        [3.4, 1.5, 0.65], 'accent', 'visor');
      for (const side of sides) {
        add('visor_angular_' + side.key, 'Viseira angular (lateral)', 'capacete',
          [side.sign * 3, 28.15, visorZ], [2.5, 1.15, 0.65], 'accent', 'visor');
      }
    }

    // Peitoral
    const pei = P.peitoral;
    if (pei.variant === 'manto' || pei.variant === 'tunica') {
      add('class_robe_chest', 'Manto sobre o peito', 'peitoral', [0, 19.6, 2.6 + t * 0.8],
        [8.6, 8.6, 0.8], 'secondary', 'peitoral');
      add('class_robe_sash', 'Faixa do manto', 'peitoral', [0, 21.6, 3.1 + t * 0.8],
        [8.6, 1.5, 0.6], 'accent', 'peitoral');
    } else if (pei.variant === 'peitoralPesado') {
      add('class_boss_chest', 'Peitoral pesado de chefe', 'peitoral', [0, 19.2, 2.4 + t],
        [9.6, 10.4, 1.6], 'primary', 'peitoral');
      add('class_boss_rim', 'Borda do peitoral pesado', 'peitoral', [0, 24.2, 2.6 + t],
        [10, 1.6, 1.8], 'secondary', 'peitoral');
    } else if (pei.variant === 'exoesqueleto') {
      for (let i = 0; i < 3; i++) {
        add('class_exo_rib_' + i, 'Segmento do exoesqueleto', 'peitoral',
          [0, 21.6 - i * 3, 2.7 + t * 0.8], [7.8 - i * 0.5, 1.5, 0.8],
          i === 1 ? 'accent' : 'secondary', 'peitoral');
      }
    } else if (pei.variant === 'couraca') {
      add('class_cuirass', 'Couraça lisa', 'peitoral', [0, 19.4, 2.5 + t * 0.8],
        [8.4, 9.6, 0.9], 'light', 'peitoral');
    } else if (pei.variant === 'peitoralAssimetrico') {
      add('class_asym_chest_left', 'Peitoral assimétrico (placa maior)', 'peitoral',
        [-2.2, 19.4, 2.6 + t], [5.2, 10, 1.3], 'primary', 'peitoral');
      add('class_asym_chest_right', 'Peitoral assimétrico (placa menor)', 'peitoral',
        [3, 20.4, 2.5 + t * 0.8], [3.2, 7.6, 0.9], 'secondary', 'peitoral');
    } else if (pei.variant === 'mantoCruzado') {
      add('class_crossed_robe_a', 'Manto cruzado (faixa A)', 'peitoral',
        [-1.6, 19.6, 2.8 + t * 0.8], [4.8, 9.4, 0.75], 'secondary', 'peitoral');
      add('class_crossed_robe_b', 'Manto cruzado (faixa B)', 'peitoral',
        [1.8, 19.2, 3 + t * 0.8], [4.2, 8.6, 0.75], 'primary', 'peitoral');
    } else if (pei.variant === 'lamelasLeves') {
      for (let i = 0; i < 3; i++) {
        add('class_light_lamella_' + i, 'Lamela leve de ninja', 'peitoral',
          [0, 21.6 - i * 2.4, 2.7 + t * 0.8], [7.6, 1.7, 0.7],
          i % 2 ? 'secondary' : 'primary', 'peitoral');
      }
      for (let i = 0; i < 4; i++) {
        add('class_light_strap_' + i, 'Correia do ninja', 'peitoral',
          [-2.7 + i * 1.8, 22.2 - i * 1.9, 3.1 + t * 0.8], [2.2, 1.4, 0.6],
          'dark', 'peitoral');
      }
    } else if (pei.variant === 'lamelas') {
      // Faixas horizontais vermelhas/pretas na frente e nas costas,
      // com cordões dourados verticais — linguagem das referências.
      for (let i = 0; i < 5; i++) {
        const role = i % 2 ? 'secondary' : 'primary';
        add('class_lamella_' + i, 'Lamela do samurai (frente)', 'peitoral',
          [0, 23.2 - i * 2.1, 2.6 + t * 0.8], [8.8 - i * 0.25, 1.9, 0.9], role, 'peitoral');
        add('class_lamella_back_' + i, 'Lamela do samurai (costas)', 'peitoral',
          [0, 23.2 - i * 2.1, -2.6 - t * 0.8], [8.8 - i * 0.25, 1.9, 0.9], role, 'peitoral');
      }
      for (const side of sides) {
        add('class_lamella_cord_' + side.key, 'Cordão dourado das lamelas', 'peitoral',
          [side.sign * 2.4, 19.2, 3.2 + t * 0.8], [0.8, 9.4, 0.6], 'accent', 'peitoral');
      }
      add('class_lamella_belt', 'Cinto do samurai', 'peitoral',
        [0, 13.6, 2.7 + t * 0.8], [8.6, 1.4, 0.9], 'accent', 'peitoral');
    } else if (pei.variant === 'mantoCarmesim' || pei.variant === 'tunicaAzul' ||
        pei.variant === 'mantoSombra') {
      const frenteZ = 2.7 + t * 0.8;
      const trim = pei.variant === 'mantoSombra' ? '#d1d5db' : '#f59e0b';
      for (const side of sides) {
        add('class_mage_trim_' + side.key, 'Borda do manto de mago', 'peitoral',
          [side.sign * 3.9, 18.2, frenteZ], [1, 11.6, 0.8], 'accent', 'peitoral', trim);
      }
      add('class_mage_hem', 'Barra do manto de mago', 'peitoral',
        [0, 12.6, frenteZ], [8.8, 1.3, 0.8], 'accent', 'peitoral', trim);
      add('class_mage_chest', 'Detalhe central do peito', 'peitoral',
        [0, 20.6, frenteZ], [2.4, 3.4, 0.8], 'accent', 'peitoral', trim);
    } else if (pei.variant === 'tunicaCruz' || pei.variant === 'tunicaEstola' ||
        pei.variant === 'mantoBranco') {
      const frenteZ = 2.7 + t * 0.8;
      if (pei.variant === 'tunicaCruz') {
        add('class_tunic_cross_v', 'Cruz dourada grande (vertical)', 'peitoral',
          [0, 18.6, frenteZ], [2, 9.6, 0.8], 'accent', 'peitoral', '#f59e0b');
        add('class_tunic_cross_h', 'Cruz dourada grande (horizontal)', 'peitoral',
          [0, 20.8, frenteZ], [5.6, 2, 0.8], 'accent', 'peitoral', '#f59e0b');
        add('class_tunic_hem', 'Barra dourada da túnica', 'peitoral',
          [0, 12.6, frenteZ], [8.8, 1.4, 0.8], 'accent', 'peitoral', '#f59e0b');
      } else if (pei.variant === 'tunicaEstola') {
        add('class_clerical_collar', 'Gola clerical branca', 'peitoral',
          [0, 23.9, frenteZ], [4.6, 1.2, 0.8], 'primary', 'peitoral', '#f8fafc');
        for (const side of sides) {
          add('class_stole_' + side.key, 'Estola roxa', 'peitoral',
            [side.sign * 2.2, 17.8, frenteZ], [2.2, 11.4, 0.8],
            'secondary', 'peitoral', '#7c3aed');
          add('class_stole_cross_' + side.key, 'Cruz dourada da estola', 'peitoral',
            [side.sign * 2.2, 14.6, frenteZ + 0.5], [1.4, 2.2, 0.5],
            'accent', 'peitoral', '#f59e0b');
        }
      } else {
        for (const side of sides) {
          add('class_white_mantle_trim_' + side.key, 'Borda dourada do manto', 'peitoral',
            [side.sign * 3.9, 18.2, frenteZ], [1, 11.6, 0.8],
            'accent', 'peitoral', '#d97706');
        }
        add('class_white_mantle_belt', 'Cinto do manto branco', 'peitoral',
          [0, 13.6, frenteZ], [8.8, 1.5, 0.8], 'secondary', 'peitoral', '#92400e');
        add('class_white_mantle_buckle', 'Fivela do cinto', 'peitoral',
          [0, 13.6, frenteZ + 0.5], [1.8, 1.8, 0.5], 'accent', 'peitoral', '#f59e0b');
      }
    } else if (pei.variant === 'peitoCorreias') {
      // Peito nu (desenho) com correias diagonais em degraus e cinto.
      for (let i = 0; i < 5; i++) {
        add('class_strap_diag_' + i, 'Correia diagonal de couro', 'peitoral',
          [-3.2 + i * 1.6, 22.4 - i * 1.7, 2.7 + t * 0.8],
          [2.6, 1.7, 0.8], 'secondary', 'peitoral');
        add('class_strap_diag2_' + i, 'Correia diagonal (cruzada)', 'peitoral',
          [3.2 - i * 1.6, 22.4 - i * 1.7, 2.55 + t * 0.8],
          [2.6, 1.7, 0.7], 'primary', 'peitoral');
      }
      add('class_belt', 'Cinto de couro', 'peitoral', [0, 13.4, 2.7 + t * 0.8],
        [8.8, 1.8, 0.9], 'secondary', 'peitoral');
      add('class_belt_buckle', 'Fivela/caveira do cinto', 'peitoral',
        [0, 13.4, 3.3 + t * 0.8], [2.2, 2, 0.7], 'accent', 'peitoral');
    } else if (pei.variant === 'peleFera') {
      add('class_fur_chest', 'Pele de fera no peito', 'peitoral',
        [-1.4, 20.4, 2.6 + t * 0.8], [6.4, 8.8, 1], 'secondary', 'peitoral');
      add('class_fur_claw', 'Garra presa na pele', 'peitoral',
        [2.8, 22.6, 3.2 + t * 0.8], [1.1, 2.6, 0.7], 'accentLight', 'peitoral');
    } else if (pei.variant === 'placas') {
      for (let i = 0; i < 3; i++) {
        add('class_chest_plate_' + i, 'Placa do peitoral', 'peitoral',
          [0, 22.2 - i * 3.1, 2.6 + t * (0.8 + i * 0.12)],
          [8.8 - i * 0.5, 2.2, 0.9], i === 1 ? 'secondary' : 'primary', 'peitoral');
      }
    }

    // Braços / ombreiras
    const bra = P.bracos;
    for (const s of sides) {
      if (bra.variant === 'mangas') {
        add('class_sleeve_' + s.key, 'Manga larga', 'bracos',
          [s.sign * 6.2, 16.4, 0], [5.6, 9.6, 5.6], 'secondary', 'bracos');
      } else if (bra.variant === 'garras') {
        for (let claw = -1; claw <= 1; claw++) {
          add('class_claw_' + s.key + '_' + (claw + 1), 'Garra', 'bracos',
            [s.sign * 6 + claw * 1.6, 10.4, 1.6], [0.7, 2.8, 0.7], 'bone', 'bracos');
        }
      } else if (bra.variant === 'bracoMecanico') {
        add('class_mech_arm_' + s.key, 'Braço mecânico', 'bracos',
          [s.sign * 6.4, 15.6, 0], [4.6, 10.4, 4.6], 'dark', 'bracos');
        add('class_mech_joint_' + s.key, 'Junta luminosa', 'bracos',
          [s.sign * 6.4, 16.8, 2.5], [2.2, 1.2, 0.6], 'accent', 'bracos');
      } else if (bra.variant === 'bracadeiras') {
        add('class_bracer_' + s.key, 'Braçadeira leve', 'bracos',
          [s.sign * 6, 13.4, 0], [4.9, 4.2, 4.9], 'secondary', 'bracos');
      } else if (bra.variant === 'ombreiras') {
        add('class_pauldron_' + s.key, 'Ombreira em camadas', 'bracos',
          [s.sign * 6.3, 23.2, 0], [6.2, 2.4, 6.6], 'primary', 'bracos');
        add('class_pauldron_rim_' + s.key, 'Borda da ombreira', 'bracos',
          [s.sign * 6.5, 21.7, 0], [5.8, 1.3, 6.2], 'accent', 'bracos');
      } else if (bra.variant === 'manoplas') {
        add('class_gauntlet_' + s.key, 'Manopla grande', 'bracos',
          [s.sign * 6, 11.4, 0.4], [5.5, 4.8, 5.5], 'secondary', 'bracos');
      } else if (bra.variant === 'ombreirasPontudas') {
        add('class_spiked_pauldron_' + s.key, 'Ombreira pontuda', 'bracos',
          [s.sign * 6.4, 23.4, 0], [6, 2.2, 6.4], 'dark', 'bracos');
        add('class_pauldron_spike_' + s.key, 'Espinho da ombreira', 'bracos',
          [s.sign * 8.2, 25.2, 0], [1.1, 2.8, 1.1], 'accent', 'bracos');
      } else if (bra.variant === 'sode') {
        // Sode: ombreira grande em placas lamelares sobrepostas.
        for (let i = 0; i < 4; i++) {
          add('class_sode_' + s.key + '_' + i, 'Sode em placas', 'bracos',
            [s.sign * (6.4 + i * 0.3), 23.4 - i * 2, 0],
            [6.6 - i * 0.3, 1.9, 7 - i * 0.3],
            i % 2 ? 'secondary' : 'primary', 'bracos');
        }
        add('class_sode_cord_' + s.key, 'Cordão do sode', 'bracos',
          [s.sign * 7.6, 20.4, 3.4], [0.7, 7.6, 0.6], 'accent', 'bracos');
      } else if (bra.variant === 'mangasRasgadas') {
        add('class_torn_sleeve_' + s.key, 'Manga rasgada', 'bracos',
          [s.sign * 6.1, 17.8, 0], [5.4, 7.2, 5.4], 'secondary', 'bracos');
        add('class_torn_sleeve_tip_' + s.key, 'Ponta da manga rasgada', 'bracos',
          [s.sign * 6.8, 13.2, 1.6], [1.4, 2.6, 1], 'secondary', 'bracos');
      }
    }

    // Calça / saia
    const cal = P.calca;
    if (cal.variant === 'saiaLonga' || cal.variant === 'saiaRasgada') {
      const len = cal.variant === 'saiaLonga' ? 9.5 : 7.5;
      add('class_skirt_front', 'Saia do manto (frente)', 'pernas', [0, 12 - len / 2, 2.9],
        [8.8, len, 0.8], 'secondary', 'calca');
      add('class_skirt_back', 'Saia do manto (costas)', 'pernas', [0, 12 - len / 2, -2.9],
        [8.8, len, 0.8], 'secondary', 'calca');
      for (const s of sides) {
        add('class_skirt_side_' + s.key, 'Saia do manto (lateral)', 'pernas',
          [s.sign * 4.6, 12 - len / 2, 0], [0.8, len, 5.4], 'secondary', 'calca');
      }
      if (cal.variant === 'saiaRasgada') {
        for (let i = -2; i <= 2; i++) {
          add('class_skirt_tear_' + (i + 2), 'Ponta rasgada da saia', 'pernas',
            [i * 1.8, 3.6 - ((i + 3) % 2) * 0.8, 2.9], [1.1, 2.4, 0.7], 'secondary', 'calca');
        }
      }
    } else if (cal.variant === 'faixas') {
      for (const s of sides) {
        for (let i = 0; i < 3; i++) {
          add('class_wrap_' + s.key + '_' + i, 'Faixa da perna', 'pernas',
            [s.sign * 2, 9.6 - i * 3.1, 0], [4.7, 1.5, 4.7],
            i === 1 ? 'accent' : 'secondary', 'calca');
        }
      }
    } else if (cal.variant === 'perneiras') {
      for (const s of sides) {
        add('class_greave_' + s.key, 'Perneira de placa', 'pernas',
          [s.sign * 2, 6.4, 2.15 + t * 0.5], [4.5, 10.6, 0.9], 'primary', 'calca');
      }
    } else if (cal.variant === 'joelheiras') {
      for (const s of sides) {
        add('class_knee_' + s.key, 'Joelheira grande', 'pernas',
          [s.sign * 2, 6.6, 2.45 + t * 0.5], [4.8, 3.4, 1.1], 'accent', 'calca');
      }
    } else if (cal.variant === 'calcaAssimetrica') {
      add('class_asym_leg_left', 'Calça assimétrica (perna coberta)', 'pernas',
        [-2, 6.2, 0], [5, 11.6, 5], 'secondary', 'calca');
      add('class_asym_leg_band', 'Calça assimétrica (faixa)', 'pernas',
        [2, 9.2, 0], [4.8, 1.7, 4.8], 'accent', 'calca');
    } else if (cal.variant === 'kusazuri') {
      // Kusazuri: saia de placas lamelares em volta da cintura.
      for (let i = 0; i < 4; i++) {
        const role = i % 2 ? 'secondary' : 'primary';
        const y = 11.8 - i * 2;
        add('class_kusazuri_front_' + i, 'Kusazuri (frente)', 'pernas',
          [0, y, 3 + i * 0.28], [9.2 + i * 0.5, 1.9, 0.85], role, 'calca');
        add('class_kusazuri_back_' + i, 'Kusazuri (costas)', 'pernas',
          [0, y, -3 - i * 0.28], [9.2 + i * 0.5, 1.9, 0.85], role, 'calca');
        for (const s of sides) {
          add('class_kusazuri_side_' + s.key + '_' + i, 'Kusazuri (lateral)', 'pernas',
            [s.sign * (4.7 + i * 0.28), y, 0], [0.85, 1.9, 5.8 + i * 0.4], role, 'calca');
        }
      }
    } else if (cal.variant === 'calca') {
      for (const s of sides) {
        add('class_trouser_cuff_' + s.key, 'Barra da calça reforçada', 'pernas',
          [s.sign * 2, 2.2, 0], [4.8, 1.8, 4.8], 'secondary', 'calca');
      }
    }

    // Botas
    const bot = P.botas;
    for (const s of sides) {
      if (bot.variant === 'propulsores') {
        add('class_thruster_' + s.key, 'Propulsor da bota', 'botas',
          [s.sign * 2, 0.7, -3.4], [3, 1.6, 1.8], 'dark', 'botas');
        add('class_thruster_glow_' + s.key, 'Brilho do propulsor', 'botas',
          [s.sign * 2, 0.7, -4.4], [2.2, 1, 0.5], 'accent', 'botas');
      } else if (bot.variant === 'garras') {
        for (let claw = -1; claw <= 1; claw++) {
          add('class_boot_claw_' + s.key + '_' + (claw + 1), 'Garra da bota', 'botas',
            [s.sign * 2 + claw * 1.55, 0.8, 4.9], [0.7, 1.3, 2], 'bone', 'botas');
        }
      } else if (bot.variant === 'botasPesadas') {
        add('class_heavy_boot_' + s.key, 'Bota pesada', 'botas',
          [s.sign * 2, 1.5, 0.9], [5.6, 3, 6.8], 'secondary', 'botas');
      } else if (bot.variant === 'botasPontudas') {
        add('class_pointed_boot_' + s.key, 'Bota pontuda', 'botas',
          [s.sign * 2, 0.9, 3.8], [3.6, 1.7, 4.6], 'dark', 'botas');
      } else if (bot.variant === 'botasAltas') {
        add('class_tall_boot_' + s.key, 'Bota alta', 'botas',
          [s.sign * 2, 3.2, 0.4], [5, 6.4, 5.4], 'secondary', 'botas');
      } else if (bot.variant === 'botasLeves') {
        add('class_light_boot_strap_' + s.key, 'Tira da bota leve', 'botas',
          [s.sign * 2, 1.5, 2.4], [4.7, 1, 0.8], 'accent', 'botas');
      } else if (bot.variant === 'botas') {
        add('class_boot_cuff_' + s.key, 'Cano da bota reforçada', 'botas',
          [s.sign * 2, 2.8, 0.3], [5.2, 2.6, 5.6], 'primary', 'botas');
      }
    }

    // Núcleo / efeito
    const nuc = P.nucleo;
    const coreZ = 3.6 + t;
    if (nuc.variant === 'cruzLuz') {
      add('class_light_cross_v', 'Cruz de luz (vertical)', 'modulos', [0, 19.8, coreZ],
        [1.6, 5.4, 0.7], 'accent', 'nucleo', '#fde68a');
      add('class_light_cross_h', 'Cruz de luz (horizontal)', 'modulos', [0, 20.8, coreZ],
        [3.8, 1.6, 0.7], 'accent', 'nucleo', '#fde68a');
    } else if (nuc.variant === 'orbe') {
      add('class_orb', 'Orbe flutuante', 'modulos', [0, 20.6, coreZ + 1.6],
        [2.2, 2.2, 2.2], 'accentLight', 'nucleo');
      add('class_orb_ring', 'Anel do orbe', 'modulos', [0, 20.6, coreZ + 1.6],
        [3.4, 0.55, 3.4], 'accent', 'nucleo');
    } else if (nuc.variant === 'reator') {
      add('class_reactor_ring', 'Anel do reator', 'modulos', [0, 19.4, coreZ],
        [4.4, 4.4, 0.8], 'dark', 'nucleo');
      add('class_reactor_core', 'Centro do reator', 'modulos', [0, 19.4, coreZ + 0.5],
        [2.6, 2.6, 0.8], 'accent', 'nucleo');
    } else if (nuc.variant === 'olho') {
      add('class_eye_white', 'Olho abissal', 'modulos', [0, 19.6, coreZ],
        [4.6, 2.6, 0.8], 'bone', 'nucleo');
      add('class_eye_iris', 'Íris do olho abissal', 'modulos', [0, 19.6, coreZ + 0.5],
        [1.8, 1.8, 0.7], 'accent', 'nucleo');
    } else if (nuc.variant === 'coracao') {
      add('class_heart', 'Coração pulsante', 'modulos', [0, 19.2, coreZ],
        [3, 3.6, 1], 'accent', 'nucleo');
      add('class_heart_top', 'Topo do coração', 'modulos', [0, 21.2, coreZ],
        [2, 1.2, 0.9], 'accentLight', 'nucleo');
    } else if (nuc.variant === 'runa') {
      add('class_rune_v', 'Runa central (vertical)', 'modulos', [0, 19.4, coreZ],
        [0.9, 4.6, 0.6], 'accent', 'nucleo');
      add('class_rune_h', 'Runa central (horizontal)', 'modulos', [0, 20.4, coreZ],
        [3.2, 0.9, 0.6], 'accent', 'nucleo');
    } else if (nuc.variant === 'eclipse') {
      add('class_eclipse_dark', 'Disco escuro do eclipse', 'modulos', [0, 19.6, coreZ],
        [3.8, 3.8, 0.8], 'dark', 'nucleo');
      add('class_eclipse_corona', 'Coroa de luz do eclipse', 'modulos', [0, 21.8, coreZ + 0.2],
        [4.8, 0.8, 0.7], 'accentLight', 'nucleo');
    } else if (nuc.variant === 'chama') {
      add('class_flame_core', 'Chama contida', 'modulos', [0, 19.2, coreZ],
        [2.6, 4.2, 1], 'accent', 'nucleo');
      add('class_flame_tip', 'Ponta da chama', 'modulos', [0.7, 22, coreZ],
        [1.2, 1.8, 0.8], 'accentLight', 'nucleo');
    } else { // cristal
      add('class_crystal', 'Cristal arcano', 'modulos', [0, 19.6, coreZ],
        [2.2, 4.4, 1.4], 'accent', 'nucleo');
      add('class_crystal_tip', 'Ponta do cristal', 'modulos', [0, 22.2, coreZ],
        [1.2, 1.4, 1], 'accentLight', 'nucleo');
    }

    // Acessório
    const ace = P.acessorio;
    if (ace.variant === 'cristalOmbro') {
      add('class_shoulder_crystal', 'Cristal no ombro', 'acessorio', [7.6, 25.8, 0.6],
        [1.6, 3.2, 1.6], 'accent', 'acessorio');
    } else if (ace.variant === 'ombreiraUnica') {
      add('class_single_pauldron', 'Ombreira única', 'acessorio', [-7.2, 24.2, 0],
        [6.4, 2.6, 7], 'primary', 'acessorio');
      add('class_single_pauldron_rim', 'Borda da ombreira única', 'acessorio', [-7.6, 22.6, 0],
        [6, 1.4, 6.6], 'secondary', 'acessorio');
    } else if (ace.variant === 'corrente') {
      add('class_chain', 'Corrente', 'acessorio', [0, 22.8, 3.2 + t * 0.8],
        [5.6, 0.7, 0.6], 'accent', 'acessorio');
      add('class_pendant', 'Pingente', 'acessorio', [0, 21.2, 3.3 + t * 0.8],
        [1.4, 1.8, 0.6], 'accentLight', 'acessorio');
    } else if (ace.variant === 'frasco') {
      add('class_flask', 'Frasco na cintura', 'acessorio', [5.2, 11.4, 2.2],
        [1.7, 2.6, 1.7], 'accent', 'acessorio');
      add('class_flask_neck', 'Gargalo do frasco', 'acessorio', [5.2, 13.2, 2.2],
        [0.8, 1, 0.8], 'dark', 'acessorio');
    } else if (ace.variant === 'sensor') {
      add('class_sensor', 'Sensor lateral', 'acessorio', [-5.2 - t * 0.4, 28.8, 0],
        [0.9, 3.4, 3.6], 'dark', 'acessorio');
      add('class_sensor_eye', 'Olho do sensor', 'acessorio', [-5.8 - t * 0.4, 29.2, 1.2],
        [0.6, 1.1, 1.1], 'accent', 'acessorio');
    } else if (ace.variant === 'lanterna') {
      add('class_lantern_frame', 'Lanterna de alma', 'acessorio', [7.4, 11.8, 1.8],
        [2.4, 3.4, 2.4], 'dark', 'acessorio');
      add('class_lantern_glow', 'Brilho da lanterna', 'acessorio', [7.4, 11.8, 1.8],
        [1.5, 2.2, 1.5], 'accentLight', 'acessorio');
    } else if (ace.variant === 'estandarte') {
      add('class_banner_pole', 'Mastro do estandarte', 'acessorio', [0, 27, -5.2],
        [0.6, 13, 0.6], 'dark', 'acessorio');
      add('class_banner_cloth', 'Tecido do estandarte', 'acessorio', [2.4, 30.4, -5.2],
        [4.4, 5.6, 0.5], 'secondary', 'acessorio');
      add('class_banner_mark', 'Marca do estandarte', 'acessorio', [2.4, 30.4, -5.55],
        [1.6, 1.6, 0.4], 'accent', 'acessorio');
    } else if (ace.variant === 'asasCurtas') {
      for (const side of sides) {
        add('class_back_fin_' + side.key, 'Aleta curta nas costas', 'acessorio',
          [side.sign * 5.8, 21.5, -4.2], [4.8, 1.1, 2.8], 'secondary', 'acessorio');
      }
    } else if (ace.variant === 'cachecol') {
      add('class_scarf_neck', 'Cachecol no pescoço', 'acessorio',
        [0, 24.6, 0.6], [8.8, 1.8, 7.2], 'accent', 'acessorio');
      add('class_scarf_tail', 'Ponta do cachecol', 'acessorio',
        [3.8, 20.5, -3.6], [2.2, 7.5, 0.7], 'accent', 'acessorio');
    } else if (ace.variant === 'mochilaJetpack') {
      add('class_jetpack_body', 'Mochila jetpack', 'acessorio',
        [0, 20.5, -5.4], [7.2, 9, 2.6], 'secondary', 'acessorio');
      for (const side of sides) {
        add('class_jetpack_tank_' + side.key, 'Tanque do jetpack', 'acessorio',
          [side.sign * 2.2, 21, -6.6], [2.4, 8, 1.8], 'primary', 'acessorio');
        add('class_jetpack_nozzle_' + side.key, 'Bocal do jetpack', 'acessorio',
          [side.sign * 2.2, 15.8, -6.6], [1.8, 1.8, 1.8], 'accent', 'acessorio');
      }
    } else if (ace.variant === 'peleOmbro') {
      add('class_fur_shoulder', 'Pele no ombro', 'acessorio',
        [-6.4, 24.8, 0], [5.6, 2.4, 7.4], 'secondary', 'acessorio');
      add('class_fur_shoulder_claw', 'Garra na pele do ombro', 'acessorio',
        [-8.2, 23.2, 2.4], [1, 2.4, 1], 'accentLight', 'acessorio');
    } else if (ace.variant === 'cordaoDourado') {
      add('class_gold_cord_front', 'Cordões dourados do samurai', 'acessorio',
        [0, 20.5, 4.6], [6.4, 1, 0.7], 'accent', 'acessorio');
      add('class_gold_cord_knot', 'Nó dos cordões dourados', 'acessorio',
        [0, 17.5, 4.6], [2, 3.4, 0.7], 'accent', 'acessorio');
    } else if (ace.variant === 'livroCintura') {
      add('class_belt_book', 'Livro preso na cintura', 'acessorio', [-5.4, 11.6, 1.8],
        [2.2, 3.4, 1.2], 'secondary', 'acessorio');
      add('class_belt_book_mark', 'Marca do livro', 'acessorio', [-5.4, 11.8, 2.55],
        [1.1, 1.5, 0.4], 'accent', 'acessorio');
    }

    // Auréola e asas de luz do Sacerdote (toggles independentes;
    // geometria exportável no volumétrico/GeckoLib).
    if (design.extras && design.extras.halo) {
      for (let i = 0; i < 8; i++) {
        const ang = i / 8 * Math.PI * 2;
        add('extra_halo_' + i, 'Auréola de anjo', 'capacete',
          [Math.cos(ang) * 3.4, 35.6, Math.sin(ang) * 3.4],
          [2.2, 0.7, 1.1], 'accent', 'capacete', '#fde68a');
      }
    }
    if (design.extras && design.extras.asas) {
      for (const side of sides) {
        for (let i = 0; i < 4; i++) {
          add('extra_wing_' + side.key + '_' + i, 'Asa de luz (pena)', 'acessorio',
            [side.sign * (6.4 + i * 1.7), 26.5 - i * 2.6, -4.6 - i * 0.5],
            [4.6 - i * 0.5, 2.2, 0.8], 'accent', 'acessorio',
            i % 2 ? '#fef3c7' : '#f8fafc');
        }
        add('extra_wing_root_' + side.key, 'Raiz da asa de luz', 'acessorio',
          [side.sign * 4.6, 25.4, -4.4], [2.4, 5.4, 0.9], 'accent', 'acessorio', '#fde68a');
      }
    }

    // Capa (geometria própria; balanço no preview/exportação GeckoLib)
    if (design.cape.enabled) {
      cuboids.push(...buildCapeCuboids(design));
      // Fechos da capa no peito.
      for (const s of sides) {
        add('class_cape_clasp_' + s.key, 'Fecho da capa', 'peitoral',
          [s.sign * 3.4, 23.4, 2.9 + t * 0.8], [1.3, 1.3, 0.7], 'accent', 'capa');
      }
    }
    return cuboids;
  }

  /*
   * Capa como tiras verticais atrás das costas: comprimento, largura,
   * rasgo (pontas irregulares embaixo) e ondulação (z varia por trecho).
   * Ombros em y≈24,5; a capa nunca passa dos pés (y mínimo 1,5).
   */
  function buildCapeCuboids(design) {
    const cape = design.cape;
    const variant = design.parts.capa.variant;
    let length = cape.length;
    let width = cape.width;
    let tear = cape.tear;
    if (variant === 'capaCurta') length = Math.min(length, 12);
    if (variant === 'capaEstreita') width = Math.min(width, 9);
    if (variant === 'capaEstandarte') width = Math.max(width, 14);
    if (variant === 'mantoRasgado') tear = Math.max(tear, 0.65);
    const rng = C.rngFromSeed(design.parts.capa.seed + ':cape');
    const columns = 5;
    const colW = width / columns;
    const cuboids = [];
    const layers = variant === 'capaDupla' ? [0, -1.1] : [0];
    layers.forEach((zOff, layerIndex) => {
      for (let col = 0; col < columns; col++) {
        const x = -width / 2 + colW * (col + 0.5);
        const edge = Math.abs(col - (columns - 1) / 2) / ((columns - 1) / 2);
        const asym = variant === 'capaAssimetrica' ? (col - 2) * 1.35 : 0;
        const colLength = Math.max(5, length * (1 - edge * 0.14) + asym -
          tear * rng() * 4.5 - layerIndex * 2.5);
        const segments = 4;
        const segH = colLength / segments;
        for (let seg = 0; seg < segments; seg++) {
          const frac = (seg + 0.5) / segments;
          const waveZ = Math.sin(frac * Math.PI * 1.6 + col * 0.7) * cape.wave * 1.5;
          const y = 24.5 - segH * (seg + 0.5);
          cuboids.push({
            id: 'cape_' + layerIndex + '_' + col + '_' + seg,
            label: 'Capa (tira ' + (col + 1) + ', trecho ' + (seg + 1) + ')',
            group: 'capa',
            center: [x, Math.max(1.5 + segH / 2, y), -3.4 - frac * 2.2 + waveZ + zOff],
            size: [colW - 0.12, segH + 0.15, 0.5],
            role: layerIndex === 0 ? 'capeOuter' : 'capeInner',
            module: null, part: 'capa',
            color: C.shade(layerIndex === 0 ? cape.outer : cape.inner, 0.10),
            uv: [0, 0]
          });
        }
      }
    });
    if (cape.emblem !== 'nenhum') {
      cuboids.push({
        id: 'cape_emblem', label: 'Emblema da capa (vertical)', group: 'capa',
        center: [0, 20.5, -5.1], size: [1.1, 3.6, 0.45],
        role: 'accent', module: null, part: 'capa', color: null, uv: [0, 0]
      }, {
        id: 'cape_emblem_h', label: 'Emblema da capa (horizontal)', group: 'capa',
        center: [0, 20.5, -5.1], size: [3.4, 1.1, 0.45],
        role: 'accent', module: null, part: 'capa', color: null, uv: [0, 0]
      });
    }
    return cuboids;
  }

  // ---- Capa desenhada nas costas (Vanilla) + detalhes por parte ----
  function paintRect(data, boxName, faceName, x0, y0, w, h, hex) {
    const face = C.facesFor(boxName).find(f => f.face === faceName);
    if (!face) return;
    const [r, g, b] = C.hexToRgb(hex);
    for (let y = Math.max(0, y0); y < Math.min(face.h, y0 + h); y++) {
      for (let x = Math.max(0, x0); x < Math.min(face.w, x0 + w); x++) {
        const i = ((face.y + y) * C.WIDTH + face.x + x) * 4;
        data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
      }
    }
  }

  // Apaga para transparente: capuz aberto não pinta sobre a skin
  // na área dos olhos; o preview mostra os olhos do personagem.
  function clearRect(data, boxName, faceName, x0, y0, w, h) {
    const face = C.facesFor(boxName).find(f => f.face === faceName);
    if (!face) return;
    for (let y = Math.max(0, y0); y < Math.min(face.h, y0 + h); y++) {
      for (let x = Math.max(0, x0); x < Math.min(face.w, x0 + w); x++) {
        const i = ((face.y + y) * C.WIDTH + face.x + x) * 4;
        data[i] = 0; data[i + 1] = 0; data[i + 2] = 0; data[i + 3] = 0;
      }
    }
  }

  const EMBLEM_MAPS = {
    sinal: ['..A...A.', '.A.A.A..', '..A.A...', '...A....', '..A.A...', '.A.A.A..', '..A...A.', '........'],
    runa: ['...A....', '..AA....', '.A.A....', '..AA....', '.A.A....', 'A..A....', '...A....', '........'],
    lua: ['...AAA..', '..AA....', '.AA.....', '.AA.....', '.AA.....', '..AA....', '...AAA..', '........'],
    olho: ['........', '..AAAA..', '.A....A.', 'A..AA..A', 'A..AA..A', '.A....A.', '..AAAA..', '........'],
    engrenagem: ['.A.A.A..', '..AAA...', 'A.AAA.A.', '..AAA...', '.A.A.A..', '........', '........', '........'],
    chama: ['...A....', '..AA....', '..AAA...', '.AAAA...', '.AAAAA..', '..AAA...', '...A....', '........'],
    nenhum: []
  };

  function paintEmblem(data, boxName, faceName, ox, oy, emblem, hex) {
    const rows = EMBLEM_MAPS[emblem] || [];
    rows.forEach((row, ly) => {
      [...row].forEach((ch, lx) => {
        if (ch === 'A') paintRect(data, boxName, faceName, ox + lx, oy + ly, 1, 1, hex);
      });
    });
  }

  /*
   * Aplica a classe nas layers clássicas: detalhes por parte e, no
   * Vanilla, a capa desenhada nas costas (corpo + parte alta das pernas,
   * com emblema e rasgo). Não altera a máscara UV nem o gabarito.
   */
  function paintClassLayers(result, design) {
    const layer1 = result.layer1.slice();
    const layer2 = result.layer2.slice();
    const pal = C.paletteFor(design.colors.primary, design.colors.secondary, design.colors.accent);
    const P = design.parts;
    const cape = design.cape;

    // Capacete
    if (P.capacete.variant === 'capuzAberto') {
      paintRect(layer1, 'head', 'top', 0, 0, 8, 8, pal.primary);
      paintRect(layer1, 'head', 'right', 0, 0, 8, 8, pal.primary);
      paintRect(layer1, 'head', 'left', 0, 0, 8, 8, pal.primary);
      paintRect(layer1, 'head', 'back', 0, 0, 8, 8, pal.primary);
      paintRect(layer1, 'head', 'front', 0, 0, 8, 2, pal.primary);
      paintRect(layer1, 'head', 'front', 0, 2, 1, 6, pal.primary);
      paintRect(layer1, 'head', 'front', 7, 2, 1, 6, pal.primary);
      clearRect(layer1, 'head', 'front', 1, 2, 6, 4);
      paintRect(layer1, 'head', 'front', 1, 3, 2, 1, '#f8fafc');
      paintRect(layer1, 'head', 'front', 5, 3, 2, 1, '#f8fafc');
      paintRect(layer1, 'head', 'front', 2, 3, 1, 1, '#111827');
      paintRect(layer1, 'head', 'front', 5, 3, 1, 1, '#111827');
    } else if (P.capacete.variant === 'capuz' || P.capacete.variant === 'capuzRasgado') {
      paintRect(layer1, 'head', 'top', 0, 0, 8, 8, pal.secondary);
      paintRect(layer1, 'head', 'right', 0, 0, 8, 8, pal.secondary);
      paintRect(layer1, 'head', 'left', 0, 0, 8, 8, pal.secondary);
      paintRect(layer1, 'head', 'back', 0, 0, 8, 8, pal.secondary);
      paintRect(layer1, 'head', 'front', 0, 0, 8, 2, pal.secondary);
      paintRect(layer1, 'head', 'front', 0, 2, 1, 6, pal.secondary);
      paintRect(layer1, 'head', 'front', 7, 2, 1, 6, pal.secondary);
      if (P.capacete.variant === 'capuzRasgado') {
        paintRect(layer1, 'head', 'back', 1, 6, 1, 2, pal.accent);
        paintRect(layer1, 'head', 'back', 4, 5, 1, 3, pal.accent);
        paintRect(layer1, 'head', 'back', 6, 6, 1, 2, pal.accent);
        paintRect(layer1, 'head', 'front', 0, 6, 1, 2, pal.dark);
      }
    } else if (P.capacete.variant === 'mascara') {
      paintRect(layer1, 'head', 'front', 0, 2, 8, 6, pal.dark);
      paintRect(layer1, 'head', 'front', 1, 3, 2, 1, pal.accent);
      paintRect(layer1, 'head', 'front', 5, 3, 2, 1, pal.accent);
    } else if (P.capacete.variant === 'coroa') {
      paintRect(layer1, 'headOverlay', 'front', 0, 0, 8, 1, pal.accent);
      paintRect(layer1, 'headOverlay', 'back', 0, 0, 8, 1, pal.accent);
      for (const x of [0, 2, 4, 6]) {
        paintRect(layer1, 'head', 'front', x, 0, 1, 2, pal.accent);
      }
    } else if (P.capacete.variant === 'halo') {
      paintRect(layer1, 'headOverlay', 'top', 1, 1, 6, 1, pal.accentLight);
      paintRect(layer1, 'headOverlay', 'top', 1, 6, 6, 1, pal.accentLight);
      paintRect(layer1, 'headOverlay', 'top', 1, 2, 1, 4, pal.accentLight);
      paintRect(layer1, 'headOverlay', 'top', 6, 2, 1, 4, pal.accentLight);
    } else if (P.capacete.variant === 'chifres') {
      paintRect(layer1, 'headOverlay', 'right', 2, 0, 2, 3, '#d7ded2');
      paintRect(layer1, 'headOverlay', 'left', 4, 0, 2, 3, '#d7ded2');
    } else if (P.capacete.variant === 'viseira' || P.capacete.variant === 'antena') {
      paintRect(layer1, 'head', 'top', 0, 0, 8, 8, pal.secondary);
      paintRect(layer1, 'head', 'front', 0, 0, 8, 2, pal.secondary);
      if (P.capacete.variant === 'antena') {
        paintRect(layer1, 'headOverlay', 'top', 6, 1, 1, 3, pal.accent);
      }
    } else if (P.capacete.variant === 'crista') {
      paintRect(layer1, 'headOverlay', 'top', 3, 0, 2, 8, pal.accent);
      paintRect(layer1, 'head', 'front', 3, 0, 2, 2, pal.accent);
    } else if (P.capacete.variant === 'capuzPontudo') {
      paintRect(layer1, 'head', 'top', 1, 1, 6, 6, pal.secondary);
      paintRect(layer1, 'head', 'front', 0, 0, 8, 2, pal.secondary);
      paintRect(layer1, 'headOverlay', 'back', 3, 0, 2, 4, pal.secondary);
    } else if (P.capacete.variant === 'kabuto' ||
        P.capacete.variant === 'kabutoOni' ||
        P.capacete.variant === 'kabutoMaedate') {
      // Kabuto lamelar: topo em faixas, shikoro lateral em placas.
      for (let y = 0; y < 8; y += 2) {
        paintRect(layer1, 'head', 'top', 0, y, 8, 1, pal.primary);
        paintRect(layer1, 'head', 'top', 0, y + 1, 8, 1, pal.secondary);
      }
      paintRect(layer1, 'head', 'front', 0, 0, 8, 2, pal.primary);
      paintRect(layer1, 'head', 'front', 0, 1, 8, 1, pal.secondary);
      for (const face of ['right', 'left', 'back']) {
        for (let y = 2; y < 8; y += 2) {
          paintRect(layer1, 'head', face, 0, y, 8, 1, pal.primary);
          paintRect(layer1, 'head', face, 0, y + 1, 8, 1, pal.secondary);
        }
      }
      if (P.capacete.variant === 'kabutoOni') {
        // Oni: chifres brancos grandes + faixa vermelha + shikoro escuro.
        paintRect(layer1, 'headOverlay', 'front', 0, 0, 2, 4, '#f8fafc');
        paintRect(layer1, 'headOverlay', 'front', 6, 0, 2, 4, '#f8fafc');
        paintRect(layer1, 'headOverlay', 'top', 0, 5, 2, 3, '#f8fafc');
        paintRect(layer1, 'headOverlay', 'top', 6, 5, 2, 3, '#f8fafc');
        paintRect(layer1, 'head', 'front', 2, 0, 4, 2, '#dc2626');
        for (const face of ['right', 'left', 'back']) {
          paintRect(layer1, 'head', face, 0, 4, 8, 4, pal.secondary);
          paintRect(layer1, 'head', face, 0, 7, 8, 1, '#f8fafc');
        }
      } else if (P.capacete.variant === 'kabutoMaedate') {
        // Maedate: disco dourado grande na frente + chifres dourados.
        paintRect(layer1, 'headOverlay', 'front', 2, 0, 4, 3, '#f59e0b');
        paintRect(layer1, 'headOverlay', 'front', 3, 0, 2, 3, '#fde68a');
        paintRect(layer1, 'headOverlay', 'front', 0, 0, 2, 4, '#d97706');
        paintRect(layer1, 'headOverlay', 'front', 6, 0, 2, 4, '#d97706');
        paintRect(layer1, 'head', 'front', 0, 1, 8, 1, '#f59e0b');
        for (const face of ['right', 'left', 'back']) {
          paintRect(layer1, 'head', face, 0, 6, 8, 2, '#d97706');
        }
      } else {
        // Kabuto base: crista curta e cordão dourado no shikoro.
        paintRect(layer1, 'headOverlay', 'front', 3, 0, 2, 2, pal.accent);
        paintRect(layer1, 'headOverlay', 'top', 3, 2, 2, 4, pal.accent);
        for (const face of ['right', 'left', 'back']) {
          paintRect(layer1, 'head', face, 0, 5, 8, 1, pal.accent);
        }
      }
    } else if (P.capacete.variant === 'chapeuMago') {
      paintRect(layer1, 'headOverlay', 'top', 0, 0, 8, 8, pal.secondary);
      paintRect(layer1, 'head', 'top', 2, 2, 4, 4, pal.primary);
      paintRect(layer1, 'head', 'front', 0, 0, 8, 2, pal.secondary);
      paintRect(layer1, 'head', 'front', 3, 0, 2, 1, pal.accent);
    } else if (P.capacete.variant === 'cabeloBranco') {
      paintRect(layer1, 'head', 'top', 0, 0, 8, 8, '#f8fafc');
      paintRect(layer1, 'head', 'front', 0, 0, 8, 2, '#f8fafc');
      paintRect(layer1, 'head', 'right', 0, 0, 8, 8, '#f8fafc');
      paintRect(layer1, 'head', 'left', 0, 0, 8, 8, '#f8fafc');
      paintRect(layer1, 'head', 'back', 0, 0, 8, 8, '#e2e8f0');
      paintRect(layer1, 'head', 'front', 0, 2, 1, 6, '#f8fafc');
      paintRect(layer1, 'head', 'front', 7, 2, 1, 6, '#f8fafc');
    } else if (P.capacete.variant === 'cabeloGrisalho') {
      paintRect(layer1, 'head', 'top', 0, 0, 8, 8, '#d1d5db');
      paintRect(layer1, 'head', 'front', 0, 0, 8, 2, '#d1d5db');
      paintRect(layer1, 'head', 'right', 0, 0, 8, 7, '#d1d5db');
      paintRect(layer1, 'head', 'left', 0, 0, 8, 7, '#d1d5db');
      paintRect(layer1, 'head', 'back', 0, 0, 8, 8, '#d1d5db');
      paintRect(layer1, 'head', 'front', 0, 2, 1, 5, '#d1d5db');
      paintRect(layer1, 'head', 'front', 7, 2, 1, 5, '#d1d5db');
    } else if (P.capacete.variant === 'cabeloLongo') {
      paintRect(layer1, 'head', 'top', 0, 0, 8, 8, pal.secondary);
      paintRect(layer1, 'head', 'front', 0, 0, 8, 2, pal.secondary);
      paintRect(layer1, 'head', 'right', 0, 0, 8, 8, pal.secondary);
      paintRect(layer1, 'head', 'left', 0, 0, 8, 8, pal.secondary);
      paintRect(layer1, 'head', 'back', 0, 0, 8, 8, pal.secondary);
      paintRect(layer1, 'body', 'back', 0, 0, 8, 5, pal.secondary);
      // Mechas e franja irregular: cabelo, não capuz.
      for (const face of ['right', 'left', 'back']) {
        paintRect(layer1, 'head', face, 1, 0, 1, 8, pal.primary);
        paintRect(layer1, 'head', face, 5, 0, 1, 8, pal.primary);
      }
      paintRect(layer1, 'head', 'front', 2, 2, 1, 2, pal.secondary);
      paintRect(layer1, 'head', 'front', 5, 2, 1, 1, pal.secondary);
    } else if (P.capacete.variant === 'faixaCabeca') {
      paintRect(layer1, 'head', 'front', 0, 1, 8, 2, pal.accent);
      paintRect(layer1, 'head', 'back', 0, 1, 8, 2, pal.accent);
      paintRect(layer1, 'head', 'right', 0, 1, 8, 2, pal.accent);
      paintRect(layer1, 'head', 'left', 0, 1, 8, 2, pal.accent);
    } else if (P.capacete.variant === 'elmoAlado') {
      paintRect(layer1, 'headOverlay', 'right', 0, 0, 8, 2, pal.accent);
      paintRect(layer1, 'headOverlay', 'left', 0, 0, 8, 2, pal.accent);
    } else { // elmo
      paintRect(layer1, 'head', 'top', 0, 0, 8, 8, pal.primary);
      paintRect(layer1, 'head', 'front', 3, 0, 2, 2, pal.secondary);
    }

    // Visor / olhos: limpa a faixa dos olhos e desenha a silhueta escolhida.
    // Capuz aberto (faceMode aberto) preserva a área transparente/olhos.
    const visor = P.visor.variant;
    if (P.capacete.variant !== 'capuzAberto') {
      paintRect(layer1, 'head', 'front', 0, 2, 8, 4, pal.dark);
    }
    if (visor === 'faixaUnica') {
      paintRect(layer1, 'head', 'front', 0, 3, 8, 1, pal.accent);
      paintRect(layer1, 'head', 'front', 0, 4, 8, 1, pal.accentLight);
    } else if (visor === 'olhosSeparados') {
      paintRect(layer1, 'head', 'front', 1, 3, 2, 2, pal.accentLight);
      paintRect(layer1, 'head', 'front', 5, 3, 2, 2, pal.accentLight);
    } else if (visor === 'visorT') {
      paintRect(layer1, 'head', 'front', 0, 3, 8, 1, pal.accent);
      paintRect(layer1, 'head', 'front', 3, 3, 2, 4, pal.accent);
    } else if (visor === 'visorCruz') {
      paintRect(layer1, 'head', 'front', 0, 3, 8, 1, pal.accentLight);
      paintRect(layer1, 'head', 'front', 3, 1, 2, 6, pal.accentLight);
    } else if (visor === 'capuzSombra') {
      paintRect(layer1, 'head', 'front', 0, 2, 8, 4, '#020617');
      paintRect(layer1, 'head', 'front', 1, 4, 2, 1, pal.accentLight);
      paintRect(layer1, 'head', 'front', 5, 4, 2, 1, pal.accentLight);
    } else if (visor === 'haloOlhos') {
      paintRect(layer1, 'headOverlay', 'front', 0, 0, 8, 1, pal.accentLight);
      paintRect(layer1, 'head', 'front', 1, 3, 2, 2, pal.accentLight);
      paintRect(layer1, 'head', 'front', 5, 3, 2, 2, pal.accentLight);
      paintRect(layer1, 'head', 'front', 3, 2, 2, 1, pal.accent);
    } else if (visor === 'mascaraFenda') {
      paintRect(layer1, 'head', 'front', 0, 2, 8, 5, '#09090b');
      paintRect(layer1, 'head', 'front', 0, 3, 3, 1, pal.accent);
      paintRect(layer1, 'head', 'front', 3, 4, 2, 1, pal.accent);
      paintRect(layer1, 'head', 'front', 5, 5, 3, 1, pal.accent);
    } else if (visor === 'mascaraBaixa') {
      paintRect(layer1, 'head', 'front', 0, 5, 8, 3, pal.dark);
      paintRect(layer1, 'head', 'front', 0, 5, 8, 1, pal.secondary);
    } else if (visor === 'barbaGrisalha') {
      paintRect(layer1, 'head', 'front', 1, 2, 6, 3, '#c68863');
      paintRect(layer1, 'head', 'front', 1, 3, 2, 1, '#111827');
      paintRect(layer1, 'head', 'front', 5, 3, 2, 1, '#111827');
      paintRect(layer1, 'head', 'front', 0, 5, 8, 3, '#e5e7eb');
      paintRect(layer1, 'head', 'front', 2, 5, 4, 1, '#c68863');
      paintRect(layer1, 'body', 'front', 3, 0, 2, 2, '#e5e7eb');
    } else if (visor === 'barba') {
      paintRect(layer1, 'head', 'front', 0, 2, 8, 3, '#c68863');
      paintRect(layer1, 'head', 'front', 1, 3, 2, 1, pal.accent);
      paintRect(layer1, 'head', 'front', 5, 3, 2, 1, pal.accent);
      paintRect(layer1, 'head', 'front', 0, 5, 8, 3, pal.secondary);
      paintRect(layer1, 'head', 'front', 2, 5, 4, 1, '#c68863');
    } else if (visor === 'mascaraOni') {
      paintRect(layer1, 'head', 'front', 0, 2, 8, 6, pal.primary);
      paintRect(layer1, 'head', 'front', 1, 3, 2, 1, pal.dark);
      paintRect(layer1, 'head', 'front', 5, 3, 2, 1, pal.dark);
      paintRect(layer1, 'head', 'front', 1, 6, 6, 1, '#f8fafc');
      paintRect(layer1, 'head', 'front', 2, 7, 1, 1, '#f8fafc');
      paintRect(layer1, 'head', 'front', 5, 7, 1, 1, '#f8fafc');
    } else if (visor === 'menpoDourado') {
      paintRect(layer1, 'head', 'front', 1, 3, 2, 1, pal.accentLight);
      paintRect(layer1, 'head', 'front', 5, 3, 2, 1, pal.accentLight);
      paintRect(layer1, 'head', 'front', 0, 5, 8, 3, '#d97706');
      paintRect(layer1, 'head', 'front', 2, 6, 4, 1, pal.dark);
    } else { // viseiraAngular
      paintRect(layer1, 'head', 'front', 2, 2, 4, 2, pal.accent);
      paintRect(layer1, 'head', 'front', 0, 3, 2, 2, pal.accent);
      paintRect(layer1, 'head', 'front', 6, 3, 2, 2, pal.accent);
      paintRect(layer1, 'head', 'front', 3, 4, 2, 1, pal.accentLight);
    }

    // Menpo do samurai e máscara do ninja na parte baixa do rosto.
    if (design.classId === 'samurai' &&
        visor === 'olhosSeparados') {
      paintRect(layer1, 'head', 'front', 0, 6, 8, 2, '#d97706');
      paintRect(layer1, 'head', 'front', 2, 7, 4, 1, pal.dark);
    }
    if (design.archetype === 'roninCarmesim' && visor === 'olhosSeparados') {
      paintRect(layer1, 'head', 'front', 1, 3, 2, 2, '#22d3ee');
      paintRect(layer1, 'head', 'front', 5, 3, 2, 2, '#22d3ee');
    }
    if (design.archetype === 'shogunDourado' && visor === 'menpoDourado') {
      paintRect(layer1, 'head', 'front', 1, 3, 2, 1, '#f8fafc');
      paintRect(layer1, 'head', 'front', 5, 3, 2, 1, '#f8fafc');
    }
    if (design.classId === 'ninja' && visor !== 'capuzSombra') {
      paintRect(layer1, 'head', 'front', 0, 5, 8, 3, pal.secondary);
      paintRect(layer1, 'head', 'front', 0, 5, 8, 1, pal.dark);
    }

    // Peitoral + núcleo
    if (P.peitoral.variant === 'manto') {
      paintRect(layer1, 'body', 'front', 0, 0, 8, 3, pal.secondary);
      paintRect(layer1, 'body', 'front', 3, 0, 2, 12, pal.accent);
      paintRect(layer1, 'body', 'front', 0, 10, 8, 2, pal.secondary);
    } else if (P.peitoral.variant === 'tunica') {
      paintRect(layer1, 'body', 'front', 0, 0, 8, 2, pal.primary);
      paintRect(layer1, 'body', 'front', 0, 8, 8, 2, pal.accent);
      paintRect(layer1, 'body', 'front', 3, 2, 2, 6, pal.secondary);
    } else if (P.peitoral.variant === 'peitoralPesado') {
      paintRect(layer1, 'body', 'front', 0, 0, 8, 10, pal.primary);
      paintRect(layer1, 'body', 'front', 0, 0, 8, 2, pal.secondary);
      paintRect(layer1, 'body', 'front', 0, 9, 8, 1, pal.accent);
    } else if (P.peitoral.variant === 'exoesqueleto') {
      for (const y of [1, 4, 7, 10]) {
        paintRect(layer1, 'body', 'front', 0, y, 8, 1, y === 4 ? pal.accent : pal.secondary);
      }
    } else if (P.peitoral.variant === 'couraca') {
      paintRect(layer1, 'body', 'front', 1, 0, 6, 11, pal.light);
      paintRect(layer1, 'body', 'front', 3, 0, 2, 11, pal.primary);
    } else if (P.peitoral.variant === 'peitoralAssimetrico') {
      paintRect(layer1, 'body', 'front', 0, 0, 5, 12, pal.primary);
      paintRect(layer1, 'body', 'front', 5, 0, 3, 8, pal.secondary);
      paintRect(layer1, 'body', 'front', 5, 8, 3, 1, pal.accent);
    } else if (P.peitoral.variant === 'mantoCruzado') {
      paintRect(layer1, 'body', 'front', 0, 0, 5, 12, pal.secondary);
      paintRect(layer1, 'body', 'front', 3, 0, 5, 12, pal.primary);
      paintRect(layer1, 'body', 'front', 3, 5, 2, 2, pal.accent);
    } else if (P.peitoral.variant === 'lamelasLeves') {
      for (let i = 0; i < 3; i++) {
        paintRect(layer1, 'body', 'front', 0, 1 + i * 3, 8, 2,
          i % 2 ? pal.secondary : pal.primary);
        paintRect(layer1, 'body', 'back', 0, 1 + i * 3, 8, 2,
          i % 2 ? pal.primary : pal.secondary);
      }
      for (let i = 0; i < 5; i++) {
        paintRect(layer1, 'body', 'front', i, i + 1, 2, 2, pal.dark);
      }
      paintRect(layer1, 'body', 'front', 0, 10, 8, 2, pal.dark);
    } else if (P.peitoral.variant === 'lamelas') {
      for (const face of ['front', 'back', 'right', 'left']) {
        for (let y = 0; y < 12; y += 2) {
          paintRect(layer1, 'body', face, 0, y, 8, 1, pal.primary);
          paintRect(layer1, 'body', face, 0, y + 1, 8, 1, pal.secondary);
        }
      }
      // Cordões dourados verticais e cinto.
      paintRect(layer1, 'body', 'front', 1, 0, 1, 10, '#d97706');
      paintRect(layer1, 'body', 'front', 6, 0, 1, 10, '#d97706');
      paintRect(layer1, 'body', 'front', 0, 10, 8, 2, '#d97706');
      paintRect(layer1, 'body', 'front', 3, 10, 2, 2, pal.dark);
    } else if (P.peitoral.variant === 'mantoCarmesim' ||
        P.peitoral.variant === 'tunicaAzul' || P.peitoral.variant === 'mantoSombra') {
      const baseCor = P.peitoral.variant === 'mantoCarmesim' ? '#991b1b'
        : P.peitoral.variant === 'tunicaAzul' ? '#1e3a8a' : '#111827';
      const trim = P.peitoral.variant === 'mantoSombra' ? '#d1d5db' : '#f59e0b';
      paintRect(layer1, 'body', 'front', 0, 0, 8, 12, baseCor);
      paintRect(layer1, 'body', 'back', 0, 0, 8, 12, baseCor);
      paintRect(layer1, 'body', 'front', 0, 0, 1, 12, trim);
      paintRect(layer1, 'body', 'front', 7, 0, 1, 12, trim);
      paintRect(layer1, 'body', 'front', 0, 11, 8, 1, trim);
      paintRect(layer1, 'body', 'front', 3, 2, 2, 3, trim);
    } else if (P.peitoral.variant === 'tunicaCruz') {
      paintRect(layer1, 'body', 'front', 0, 0, 8, 12, '#111827');
      paintRect(layer1, 'body', 'back', 0, 0, 8, 12, '#111827');
      paintRect(layer1, 'body', 'front', 3, 2, 2, 8, '#f59e0b');
      paintRect(layer1, 'body', 'front', 1, 4, 6, 2, '#f59e0b');
      paintRect(layer1, 'body', 'front', 0, 11, 8, 1, '#f59e0b');
    } else if (P.peitoral.variant === 'tunicaEstola') {
      paintRect(layer1, 'body', 'front', 0, 0, 8, 12, '#111827');
      paintRect(layer1, 'body', 'back', 0, 0, 8, 12, '#111827');
      paintRect(layer1, 'body', 'front', 2, 0, 4, 1, '#f8fafc');
      paintRect(layer1, 'body', 'front', 1, 1, 2, 11, '#7c3aed');
      paintRect(layer1, 'body', 'front', 5, 1, 2, 11, '#7c3aed');
      paintRect(layer1, 'body', 'front', 1, 9, 2, 2, '#f59e0b');
      paintRect(layer1, 'body', 'front', 5, 9, 2, 2, '#f59e0b');
    } else if (P.peitoral.variant === 'mantoBranco') {
      paintRect(layer1, 'body', 'front', 0, 0, 8, 12, '#f8fafc');
      paintRect(layer1, 'body', 'back', 0, 0, 8, 12, '#f8fafc');
      paintRect(layer1, 'body', 'front', 0, 0, 1, 12, '#d97706');
      paintRect(layer1, 'body', 'front', 7, 0, 1, 12, '#d97706');
      paintRect(layer1, 'body', 'front', 0, 9, 8, 2, '#92400e');
      paintRect(layer1, 'body', 'front', 3, 9, 2, 2, '#f59e0b');
    } else if (P.peitoral.variant === 'peitoCorreias') {
      // Peito nu desenhado na layer + correias diagonais + cinto.
      paintRect(layer1, 'body', 'front', 0, 0, 8, 12, '#c68863');
      paintRect(layer1, 'body', 'back', 0, 0, 8, 12, '#b57a55');
      for (let i = 0; i < 6; i++) {
        paintRect(layer1, 'body', 'front', i, i + 1, 2, 2, pal.secondary);
        paintRect(layer1, 'body', 'front', 6 - i, i + 1, 2, 2, pal.primary);
        paintRect(layer1, 'body', 'back', i, i + 1, 2, 2, pal.secondary);
      }
      paintRect(layer1, 'body', 'front', 0, 10, 8, 2, pal.secondary);
      paintRect(layer1, 'body', 'front', 3, 10, 2, 2, pal.accent);
    } else if (P.peitoral.variant === 'peleFera') {
      paintRect(layer1, 'body', 'front', 0, 0, 6, 9, pal.secondary);
      paintRect(layer1, 'body', 'front', 0, 9, 3, 3, pal.secondary);
      paintRect(layer1, 'body', 'front', 5, 1, 1, 3, pal.accentLight);
    } else if (P.peitoral.variant === 'placas') {
      for (const y of [0, 3, 6, 9]) {
        paintRect(layer1, 'body', 'front', 0, y, 8, 2, y === 3 ? pal.secondary : pal.primary);
      }
    }
    const nuc = P.nucleo.variant;
    if (nuc === 'cruzLuz') {
      paintRect(layer1, 'body', 'front', 3, 3, 2, 4, '#fde68a');
      paintRect(layer1, 'body', 'front', 2, 4, 4, 1, '#fde68a');
    } else if (nuc === 'olho') {
      paintRect(layer1, 'body', 'front', 2, 4, 4, 3, '#d7ded2');
      paintRect(layer1, 'body', 'front', 3, 5, 2, 1, pal.accent);
    } else if (nuc === 'reator' || nuc === 'orbe') {
      paintRect(layer1, 'body', 'front', 2, 3, 4, 4, pal.dark);
      paintRect(layer1, 'body', 'front', 3, 4, 2, 2, pal.accentLight);
    } else if (nuc === 'runa') {
      paintRect(layer1, 'body', 'front', 3, 2, 2, 7, pal.accent);
      paintRect(layer1, 'body', 'front', 2, 4, 4, 1, pal.accent);
    } else if (nuc === 'eclipse') {
      paintRect(layer1, 'body', 'front', 2, 3, 4, 4, pal.dark);
      paintRect(layer1, 'body', 'front', 1, 2, 6, 1, pal.accentLight);
      paintRect(layer1, 'body', 'front', 1, 7, 6, 1, pal.accent);
    } else if (nuc === 'chama') {
      paintRect(layer1, 'body', 'front', 3, 4, 2, 5, pal.accent);
      paintRect(layer1, 'body', 'front', 4, 2, 1, 3, pal.accentLight);
      paintRect(layer1, 'body', 'front', 2, 7, 4, 2, pal.accent);
    } else if (nuc === 'coracao') {
      paintRect(layer1, 'body', 'front', 2, 3, 4, 4, pal.accent);
      paintRect(layer1, 'body', 'front', 3, 7, 2, 2, pal.accent);
      paintRect(layer1, 'body', 'front', 3, 4, 1, 1, pal.accentLight);
    } else {
      paintRect(layer1, 'body', 'front', 3, 3, 2, 5, pal.accent);
      paintRect(layer1, 'body', 'front', 3, 2, 2, 1, pal.accentLight);
    }

    // Braços
    if (P.bracos.variant === 'mangas') {
      paintRect(layer1, 'arm', 'front', 0, 0, 4, 9, pal.secondary);
      paintRect(layer1, 'arm', 'back', 0, 0, 4, 9, pal.secondary);
    } else if (P.bracos.variant === 'sode') {
      for (const face of ['front', 'back', 'right', 'left']) {
        for (let y = 0; y < 8; y += 2) {
          paintRect(layer1, 'arm', face, 0, y, 4, 1, pal.primary);
          paintRect(layer1, 'arm', face, 0, y + 1, 4, 1, pal.secondary);
        }
      }
      paintRect(layer1, 'arm', 'front', 0, 8, 4, 1, '#d97706');
    } else if (P.bracos.variant === 'bracadeiras') {
      paintRect(layer1, 'arm', 'front', 0, 7, 4, 2, pal.accent);
    } else if (P.bracos.variant === 'bracoMecanico') {
      paintRect(layer1, 'arm', 'front', 0, 0, 4, 12, pal.dark);
      paintRect(layer1, 'arm', 'front', 0, 4, 4, 1, pal.accent);
      paintRect(layer1, 'arm', 'front', 0, 9, 4, 1, pal.accentLight);
    } else if (P.bracos.variant === 'garras') {
      paintRect(layer1, 'arm', 'front', 0, 11, 4, 1, '#d7ded2');
    } else if (P.bracos.variant === 'ombreiras') {
      paintRect(layer1, 'arm', 'front', 0, 0, 4, 3, pal.primary);
      paintRect(layer1, 'arm', 'front', 0, 3, 4, 1, pal.accent);
    } else if (P.bracos.variant === 'manoplas') {
      paintRect(layer1, 'arm', 'front', 0, 8, 4, 4, pal.secondary);
      paintRect(layer1, 'arm', 'front', 0, 8, 4, 1, pal.accent);
    } else if (P.bracos.variant === 'ombreirasPontudas') {
      paintRect(layer1, 'arm', 'front', 0, 0, 4, 2, pal.dark);
      paintRect(layer1, 'arm', 'front', 0, 0, 1, 4, pal.accent);
      paintRect(layer1, 'arm', 'front', 3, 0, 1, 4, pal.accent);
    } else if (P.bracos.variant === 'mangasRasgadas') {
      paintRect(layer1, 'arm', 'front', 0, 0, 4, 7, pal.secondary);
      paintRect(layer1, 'arm', 'front', 0, 7, 1, 3, pal.secondary);
      paintRect(layer1, 'arm', 'front', 3, 7, 1, 2, pal.secondary);
    }

    // Calça / saia (layer 2) e botas (layer 1, parte baixa da perna)
    if (P.calca.variant === 'kusazuri') {
      for (const face of ['front', 'back', 'right', 'left']) {
        for (let y = 0; y < 8; y += 2) {
          paintRect(layer2, 'leg', face, 0, y, 4, 1, pal.primary);
          paintRect(layer2, 'leg', face, 0, y + 1, 4, 1, pal.secondary);
        }
      }
      paintRect(layer2, 'leg', 'front', 0, 8, 4, 1, '#d97706');
    } else if (P.calca.variant === 'saiaLonga' || P.calca.variant === 'saiaRasgada') {
      const rows = P.calca.variant === 'saiaLonga' ? 9 : 7;
      paintRect(layer2, 'leg', 'front', 0, 0, 4, rows, pal.primary);
      paintRect(layer2, 'leg', 'back', 0, 0, 4, rows, pal.primary);
      paintRect(layer2, 'leg', 'right', 0, 0, 4, rows, pal.primary);
      paintRect(layer2, 'leg', 'left', 0, 0, 4, rows, pal.primary);
      if (P.calca.variant === 'saiaRasgada') {
        paintRect(layer2, 'leg', 'front', 0, 7, 1, 3, pal.secondary);
        paintRect(layer2, 'leg', 'front', 3, 7, 1, 2, pal.secondary);
      } else {
        paintRect(layer2, 'leg', 'front', 0, 8, 4, 1, pal.accent);
      }
    } else if (P.calca.variant === 'faixas') {
      paintRect(layer2, 'leg', 'front', 0, 2, 4, 1, pal.accent);
      paintRect(layer2, 'leg', 'front', 0, 5, 4, 1, pal.secondary);
    } else if (P.calca.variant === 'perneiras') {
      paintRect(layer2, 'leg', 'front', 0, 0, 4, 10, pal.primary);
      paintRect(layer2, 'leg', 'front', 1, 0, 2, 10, pal.secondary);
    } else if (P.calca.variant === 'joelheiras') {
      paintRect(layer2, 'leg', 'front', 0, 4, 4, 3, pal.accent);
      paintRect(layer2, 'leg', 'front', 1, 5, 2, 1, pal.dark);
    } else if (P.calca.variant === 'calcaAssimetrica') {
      paintRect(layer2, 'leg', 'front', 0, 0, 2, 12, pal.secondary);
      paintRect(layer2, 'leg', 'front', 2, 3, 2, 1, pal.accent);
    } else if (P.calca.variant === 'calca') {
      paintRect(layer2, 'leg', 'front', 0, 9, 4, 2, pal.secondary);
    }
    if (P.botas.variant === 'garras') {
      paintRect(layer1, 'leg', 'front', 0, 11, 4, 1, '#d7ded2');
    } else if (P.botas.variant === 'propulsores') {
      paintRect(layer1, 'leg', 'back', 1, 10, 2, 2, pal.accent);
    } else if (P.botas.variant === 'botasPesadas') {
      paintRect(layer1, 'leg', 'front', 0, 9, 4, 3, pal.secondary);
    } else if (P.botas.variant === 'botasPontudas') {
      paintRect(layer1, 'leg', 'front', 1, 10, 2, 2, pal.dark);
      paintRect(layer1, 'leg', 'front', 0, 11, 4, 1, pal.accent);
    } else if (P.botas.variant === 'botasAltas') {
      paintRect(layer1, 'leg', 'front', 0, 6, 4, 6, pal.secondary);
      paintRect(layer1, 'leg', 'front', 0, 6, 4, 1, pal.accent);
    } else if (P.botas.variant === 'botasLeves') {
      paintRect(layer1, 'leg', 'front', 0, 10, 4, 1, pal.accent);
    } else if (P.botas.variant === 'botas') {
      paintRect(layer1, 'leg', 'front', 0, 8, 4, 4, pal.primary);
    }

    // Capa desenhada nas costas (simulação Vanilla honesta).
    if (cape.enabled) {
      const rng = C.rngFromSeed(P.capa.seed + ':cape-vanilla');
      // Variante da capa muda a silhueta nas costas do clássico também:
      // curta para no meio, estreita deixa as bordas, dupla tem faixa,
      // rasgada perde a barra, assimétrica desce de um lado só.
      const capaVar = P.capa.variant;
      const capaRows = capaVar === 'capaCurta' ? 7 : 12;
      const capaX0 = capaVar === 'capaEstreita' ? 2 : 0;
      const capaW = capaVar === 'capaEstreita' ? 4 : 8;
      paintRect(layer1, 'body', 'back', capaX0, 0, capaW, capaRows, cape.outer);
      paintRect(layer1, 'body', 'back', capaX0, 0, 1, capaRows, cape.inner);
      paintRect(layer1, 'body', 'back', capaX0 + capaW - 1, 0, 1, capaRows, cape.inner);
      if (capaVar === 'capaDupla') {
        paintRect(layer1, 'body', 'back', 0, 11, 8, 1, cape.inner);
      } else if (capaVar === 'mantoRasgado' || capaVar === 'capaRasgada') {
        const rasgo = pal.secondary.toLowerCase() === String(cape.outer).toLowerCase()
          ? pal.accentLight : pal.secondary;
        paintRect(layer1, 'body', 'back', 1, 10, 2, 2, rasgo);
        paintRect(layer1, 'body', 'back', 5, 9, 2, 3, rasgo);
      } else if (capaVar === 'capaAssimetrica') {
        paintRect(layer1, 'body', 'back', 0, 8, 4, 4, pal.primary);
      } else if (capaVar === 'capaEstandarte') {
        paintRect(layer1, 'body', 'back', 0, 11, 8, 1, pal.accent);
        paintRect(layer1, 'body', 'back', 3, 1, 2, 10, pal.accentLight);
      }
      paintRect(layer1, 'body', 'back', 0, 0, 8, 1, cape.inner);
      paintEmblem(layer1, 'body', 'back', 0, 2, cape.emblem, pal.accent);
      const legRows = Math.max(0, Math.min(9, Math.round((cape.length - 12) * 0.9)));
      if (legRows > 0) {
        paintRect(layer2, 'leg', 'back', 0, 0, 4, legRows, cape.outer);
        // Rasgo: devolve alguns pixels da calça na borda inferior da capa.
        const face = C.facesFor('leg').find(f => f.face === 'back');
        for (let x = 0; x < 4; x++) {
          const cut = Math.floor(rng() * cape.tear * 4);
          for (let y = 0; y < cut && legRows - 1 - y >= 0; y++) {
            const i = ((face.y + legRows - 1 - y) * C.WIDTH + face.x + x) * 4;
            const j = ((face.y + legRows - 1 - y) * C.WIDTH + face.x + x) * 4;
            layer2[i] = result.layer2[j]; layer2[i + 1] = result.layer2[j + 1];
            layer2[i + 2] = result.layer2[j + 2]; layer2[i + 3] = result.layer2[j + 3];
          }
        }
      }
      // Fechos no peito.
      paintRect(layer1, 'body', 'front', 0, 0, 1, 1, pal.accent);
      paintRect(layer1, 'body', 'front', 7, 0, 1, 1, pal.accent);
    }

    // Acessório (marca simples e legível)
    if (P.acessorio.variant === 'corrente') {
      paintRect(layer1, 'body', 'front', 1, 1, 6, 1, pal.accent);
      paintRect(layer1, 'body', 'front', 3, 2, 2, 2, pal.accentLight);
    } else if (P.acessorio.variant === 'cristalOmbro') {
      // Cristal em losango no ombro (distinto do sensor).
      paintRect(layer1, 'arm', 'front', 1, 0, 2, 1, pal.accentLight);
      paintRect(layer1, 'arm', 'front', 0, 1, 4, 2, pal.accent);
      paintRect(layer1, 'arm', 'front', 1, 3, 2, 1, pal.accentLight);
    } else if (P.acessorio.variant === 'sensor') {
      // Sensor: antena fina + olho único (distinto do cristal).
      paintRect(layer1, 'arm', 'front', 3, 0, 1, 4, pal.secondary);
      paintRect(layer1, 'arm', 'front', 3, 0, 1, 1, pal.accentLight);
      paintRect(layer1, 'arm', 'front', 0, 1, 2, 1, pal.accent);
    } else if (P.acessorio.variant === 'frasco') {
      paintRect(layer2, 'body', 'front', 6, 9, 2, 3, pal.accent);
      paintRect(layer2, 'body', 'front', 6, 8, 1, 1, pal.dark);
    } else if (P.acessorio.variant === 'lanterna') {
      paintRect(layer2, 'body', 'front', 6, 8, 2, 4, pal.dark);
      paintRect(layer2, 'body', 'front', 6, 9, 2, 2, pal.accentLight);
    } else if (P.acessorio.variant === 'ombreiraUnica') {
      paintRect(layer1, 'arm', 'front', 0, 0, 4, 4, pal.primary);
      paintRect(layer1, 'arm', 'front', 0, 4, 4, 1, pal.accent);
    } else if (P.acessorio.variant === 'estandarte') {
      paintRect(layer1, 'body', 'back', 3, 0, 2, 8, pal.accent);
    } else if (P.acessorio.variant === 'asasCurtas') {
      paintRect(layer1, 'body', 'back', 0, 2, 2, 5, pal.secondary);
      paintRect(layer1, 'body', 'back', 6, 2, 2, 5, pal.secondary);
    } else if (P.acessorio.variant === 'cachecol') {
      paintRect(layer1, 'body', 'front', 0, 0, 8, 2, pal.accent);
      paintRect(layer1, 'body', 'back', 6, 0, 2, 8, pal.accent);
    } else if (P.acessorio.variant === 'mochilaJetpack') {
      paintRect(layer1, 'body', 'back', 1, 1, 6, 9, pal.secondary);
      paintRect(layer1, 'body', 'back', 2, 2, 1, 7, pal.accent);
      paintRect(layer1, 'body', 'back', 5, 2, 1, 7, pal.accent);
    } else if (P.acessorio.variant === 'peleOmbro') {
      // Só a faixa alta do ombro: não apaga a variante de braços.
      paintRect(layer1, 'arm', 'front', 0, 0, 4, 1, pal.secondary);
      paintRect(layer1, 'arm', 'front', 0, 1, 1, 2, pal.accentLight);
      paintRect(layer1, 'body', 'front', 0, 0, 3, 3, pal.secondary);
    } else if (P.acessorio.variant === 'cordaoDourado') {
      paintRect(layer1, 'body', 'front', 1, 2, 6, 1, '#f59e0b');
      paintRect(layer1, 'body', 'front', 1, 5, 6, 1, '#d97706');
      paintRect(layer1, 'body', 'front', 3, 2, 2, 6, '#f59e0b');
      paintRect(layer1, 'body', 'back', 1, 3, 6, 1, '#d97706');
    } else if (P.acessorio.variant === 'livroCintura') {
      paintRect(layer2, 'body', 'front', 0, 8, 2, 4, pal.secondary);
      paintRect(layer2, 'body', 'front', 0, 9, 1, 2, pal.accent);
    }

    // Arquétipos do Robô: efeito só nos pontos focais.
    if (design.archetype === 'glitchRGB') {
      // Rosto branco pixelado + deslocamento RGB contido no visor/núcleo.
      paintRect(layer1, 'head', 'front', 1, 2, 6, 4, '#f8fafc');
      paintRect(layer1, 'head', 'front', 1, 3, 2, 1, '#22d3ee');
      paintRect(layer1, 'head', 'front', 5, 3, 2, 1, '#e879f9');
      paintRect(layer1, 'head', 'front', 3, 5, 2, 1, '#a3e635');
      paintRect(layer1, 'body', 'front', 2, 4, 1, 3, '#22d3ee');
      paintRect(layer1, 'body', 'front', 5, 4, 1, 3, '#e879f9');
    } else if (design.archetype === 'medicoBranco') {
      paintRect(layer1, 'body', 'front', 3, 2, 2, 6, '#06b6d4');
      paintRect(layer1, 'body', 'front', 2, 4, 4, 2, '#06b6d4');
    } else if (design.archetype === 'combateCarmesim') {
      paintRect(layer1, 'body', 'front', 0, 3, 1, 6, '#22d3ee');
      paintRect(layer1, 'body', 'front', 7, 3, 1, 6, '#22d3ee');
    }

    if (design.archetype === 'mantoBranco' && P.capacete.variant === 'capuz') {
      // Capuz branco com borda dourada (só na variante capuz).
      paintRect(layer1, 'head', 'top', 0, 0, 8, 8, '#f8fafc');
      paintRect(layer1, 'head', 'right', 0, 0, 8, 8, '#f8fafc');
      paintRect(layer1, 'head', 'left', 0, 0, 8, 8, '#f8fafc');
      paintRect(layer1, 'head', 'back', 0, 0, 8, 8, '#f8fafc');
      paintRect(layer1, 'head', 'front', 0, 0, 8, 2, '#f8fafc');
      paintRect(layer1, 'head', 'front', 0, 2, 1, 6, '#d97706');
      paintRect(layer1, 'head', 'front', 7, 2, 1, 6, '#d97706');
      if (visor === 'capuzSombra') {
        paintRect(layer1, 'head', 'front', 1, 2, 6, 6, '#111827');
      }
    }

    // Auréola/asas de luz simuladas no clássico 64×32 (geometria
    // real só no volumétrico/GeckoLib).
    if (design.extras && design.extras.halo) {
      paintRect(layer1, 'head', 'top', 1, 1, 6, 1, '#fde68a');
      paintRect(layer1, 'head', 'top', 1, 6, 6, 1, '#fde68a');
      paintRect(layer1, 'head', 'top', 1, 2, 1, 4, '#f59e0b');
      paintRect(layer1, 'head', 'top', 6, 2, 1, 4, '#f59e0b');
      paintRect(layer1, 'head', 'front', 1, 0, 6, 1, '#fde68a');
    }
    if (design.extras && design.extras.asas) {
      for (let i = 0; i < 4; i++) {
        paintRect(layer1, 'body', 'back', 0, 1 + i * 2, 3, 1,
          i % 2 ? '#fef3c7' : '#f8fafc');
        paintRect(layer1, 'body', 'back', 5, 1 + i * 2, 3, 1,
          i % 2 ? '#f8fafc' : '#fef3c7');
      }
      paintRect(layer1, 'body', 'back', 3, 0, 2, 8, '#fde68a');
    }

    // Criatividade precisa mudar pixel a cada passo dentro do escopo,
    // não só trocar o repertório quando cruza um limiar: marcas focais
    // em quantidade proporcional (0 = nenhuma, 100 = fileira completa).
    const marcasCriatividade = Math.round((design.creativity || 0) / 10);
    for (let i = 0; i < marcasCriatividade; i++) {
      paintRect(layer1, 'arm', 'front', i % 4, 5 + Math.floor(i / 4), 1, 1, pal.accentLight);
      paintRect(layer1, 'leg', 'front', i % 4, 8 + Math.floor(i / 4) % 3, 1, 1, pal.accent);
    }
    return {
      width: C.WIDTH, height: C.HEIGHT, layer1, layer2,
      icons: result.icons, palette: result.palette,
      meta: Object.assign({}, result.meta, {
        classe: design.classId, classeRotulo: design.classLabel,
        capa: cape, variantesPorParte: Object.fromEntries(
          Object.keys(PARTS).map(p => [p, P[p].variant]))
      })
    };
  }

  // ---- Textura de capa separada (PNG 64×32) + glowmask do emblema ----
  function capeTexture(design) {
    const cape = design.cape;
    const width = 64, height = 32;
    const data = new Uint8ClampedArray(width * height * 4);
    const glow = new Uint8ClampedArray(width * height * 4);
    if (!cape.enabled) return { width, height, data, glowMask: glow };
    const rng = C.rngFromSeed(design.parts.capa.seed + ':cape-texture');
    const variant = design.parts.capa.variant;
    let panelW = Math.round(10 + cape.width * 1.1); // 18–26 px
    let panelH = Math.round(12 + cape.length * 0.75); // 16–28 px
    if (variant === 'capaCurta') panelH = Math.min(panelH, 19);
    if (variant === 'capaEstreita') panelW = Math.min(panelW, 18);
    if (variant === 'capaEstandarte') panelW = Math.max(panelW, 27);
    if (variant === 'capaDupla') panelH = Math.min(30, panelH + 2);
    const ox = Math.floor((width - panelW) / 2);
    const oy = 2;
    const set = (target, x, y, hex) => {
      if (x < 0 || y < 0 || x >= width || y >= height) return;
      const [r, g, b] = C.hexToRgb(hex);
      const i = (y * width + x) * 4;
      target[i] = r; target[i + 1] = g; target[i + 2] = b; target[i + 3] = 255;
    };
    for (let x = 0; x < panelW; x++) {
      const tear = variant === 'mantoRasgado' ? Math.max(cape.tear, 0.75) : cape.tear;
      const asym = variant === 'capaAssimetrica' ? Math.round((x / panelW - 0.5) * 8) : 0;
      const cut = Math.floor(rng() * tear * 7);
      const colH = Math.max(6, panelH - cut + asym);
      for (let y = 0; y < colH; y++) {
        const border = x < 2 || x >= panelW - 2 || y < 2;
        const fold = Math.sin((x / panelW) * Math.PI * 4) * cape.wave;
        let color = border || (variant === 'capaDupla' && y > panelH - 5)
          ? cape.inner : cape.outer;
        if (!border) color = C.shade(color, fold * 0.14 - (y / panelH) * 0.12);
        set(data, ox + x, oy + y, color);
      }
    }
    const rows = EMBLEM_MAPS[cape.emblem] || [];
    rows.forEach((row, ly) => {
      [...row].forEach((ch, lx) => {
        if (ch !== 'A') return;
        const x = ox + Math.floor(panelW / 2) - 4 + lx;
        const y = oy + 5 + ly;
        set(data, x, y, design.colors.accent);
        set(glow, x, y, design.colors.accent);
      });
    });
    return { width, height, data, glowMask: glow };
  }

  function capeGeometry(design) {
    const cuboids = design.cape.enabled ? buildCapeCuboids(design) : [];
    return {
      format_version: '1.12.0',
      'minecraft:geometry': [{
        description: {
          identifier: 'geometry.vexanium_cape',
          texture_width: 64,
          texture_height: 32,
          visible_bounds_width: 4,
          visible_bounds_height: 4,
          visible_bounds_offset: [0, 1.5, 0]
        },
        bones: [{
          name: 'capa',
          pivot: [0, 24.5, -3.4],
          cubes: cuboids.map(cuboid => ({
            origin: [
              cuboid.center[0] - cuboid.size[0] / 2,
              cuboid.center[1] - cuboid.size[1] / 2,
              cuboid.center[2] - cuboid.size[2] / 2
            ],
            size: cuboid.size,
            uv: [4, 2]
          }))
        }]
      }],
      vexanium: {
        capa: design.cape,
        variante: design.parts.capa.variant,
        nota: CAPE_NOTE
      }
    };
  }

  function capeAnimation(design, speed) {
    const s = clampNum(speed, 0.1, 3, 1);
    const sway = Math.round((6 + design.cape.wave * 10) * 10) / 10;
    const len = Math.round((2.2 / s) * 1000) / 1000;
    const walkLen = Math.round((0.8 / s) * 1000) / 1000;
    const bone = (amp, length) => ({
      rotation: {
        '0.0': [0, 0, 0],
        [String(Math.round(length * 500) / 1000)]: [amp, 0, Math.round(amp * 0.3 * 10) / 10],
        [String(length)]: [0, 0, 0]
      }
    });
    return {
      format_version: '1.8.0',
      animations: {
        'animation.vexanium_cape.idle': {
          loop: true, animation_length: len,
          bones: design.cape.enabled ? { capa: bone(sway, len) } : {}
        },
        'animation.vexanium_cape.walk': {
          loop: true, animation_length: walkLen,
          bones: design.cape.enabled ? { capa: bone(sway * 1.8, walkLen) } : {}
        }
      },
      vexanium: { capa: design.cape, nota: CAPE_NOTE }
    };
  }

  /*
   * Verificação profunda: matriz classe × arquétipo × parte com a
   * quantidade de variantes distintas elegíveis e, quando pedido, a
   * diferença mínima de pixels entre quaisquer duas variantes da
   * parte (pintando as layers clássicas com o resto fixo).
   */
  function coverageMatrix(options) {
    const opts = options || {};
    const linhas = opts.lines || STUDIO.CHARACTERS;
    const matriz = {};
    for (const line of linhas) {
      matriz[line] = {};
      for (const archetype of archetypesForLine(line)) {
        let state = createDesignState(STUDIO.LINES[line].classId,
          'cobertura-' + line, null,
          STUDIO.normalizeTaxonomy({ line, substyle: archetype.substyle,
            effect: archetype.effect }), archetype.id);
        state = setArchetype(state, archetype.id);
        const design = resolveDesign(state);
        const porParte = {};
        let base = null;
        if (opts.pixelDiff) {
          base = C.generateArmor({ preset: 'asj', style: design.style,
            seed: 'cobertura-' + line, primary: design.colors.primary,
            secondary: design.colors.secondary, accent: design.colors.accent,
            visual: { theme: design.theme, outline: 18, cleanliness: 85 } });
        }
        for (const part of Object.keys(PARTS)) {
          const entries = uniqueEligibleEntries(state, part);
          let minDiff = null;
          let parMinimo = null;
          if (opts.pixelDiff && entries.length > 1) {
            const pinturas = entries.map(entry => {
              const temp = cloneState(state);
              // compara a variante mesmo sem capa vestida: liga o item
              // de capa da biblioteca da classe
              const capeItem = libraryForLine(line)
                .find(item => item.kind === 'capa');
              if (capeItem && !temp.library.selected.includes(capeItem.id)) {
                temp.library.selected = temp.library.selected.concat(capeItem.id);
              }
              temp.cape.enabled = true;
              temp.parts[part].variant = entry.variant;
              temp.parts[part].locked = false;
              const pintado = paintClassLayers(base, resolveDesign(temp, design.colors));
              return { variant: entry.variant, layer1: pintado.layer1, layer2: pintado.layer2 };
            });
            minDiff = Infinity;
            for (let i = 0; i < pinturas.length; i++) {
              for (let j = i + 1; j < pinturas.length; j++) {
                let diff = 0;
                for (const chave of ['layer1', 'layer2']) {
                  const a = pinturas[i][chave], b = pinturas[j][chave];
                  for (let k = 0; k < a.length; k += 4) {
                    if (a[k] !== b[k] || a[k + 1] !== b[k + 1] ||
                        a[k + 2] !== b[k + 2] || a[k + 3] !== b[k + 3]) diff++;
                  }
                }
                if (diff < minDiff) {
                  minDiff = diff;
                  parMinimo = [pinturas[i].variant, pinturas[j].variant];
                }
              }
            }
          }
          porParte[part] = { variantes: entries.map(e => e.variant),
            total: entries.length, diferencaMinimaPx: minDiff, parMinimo };
        }
        matriz[line][archetype.id] = { rotulo: archetype.label, partes: porParte };
      }
    }
    return matriz;
  }

  const api = {
    PARTS, PART_VARIANTS, VARIANT_TAGS, EMBLEMS, CLASSES, ARCHETYPES,
    archetypesForLine, archetypeDef, archetypesUsingVariant,
    setArchetype, setExtras, varietyReport, coverageMatrix,
    FACE_MODES, CLASS_GUIDELINES, WEAPONS_NOT_ARMOR, faceMode, validateVariantForClass, registerVariant,
    CLASS_LIBRARIES, libraryForLine, libraryOwner, validateModuleForClass,
    defaultLibrarySelection, normalizeLibrary, reliefModulesForSelection,
    setLibraryItem, rollLibrary,
    INSPIRATION_NOTE, CAPE_NOTE,
    classDef, normalizeClassId, normalizeCape,
    createDesignState, resolveDesign, normalizeState: cloneState, variantFor, eligibleVariants,
    eligibleVariantEntries, uniqueEligibleEntries, variantTags,
    isVariantCompatible, originLabel,
    rollPart, stepPart, setVariant, rollAll, undoRoll, setLock, setPartTheme, setTaxonomy, setCape,
    partFingerprint, recipe,
    buildClassCuboids, buildCapeCuboids, paintClassLayers,
    capeTexture, capeGeometry, capeAnimation
  };
  global.ArmorClasses = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
