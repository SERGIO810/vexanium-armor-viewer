'use strict';
/*
 * Camada de design system por classe + taxonomia de erros + backlog.
 * Fronteira: este módulo NÃO conhece render nem DOM. Ele declara a
 * linguagem visual de cada classe (paleta em rampas, silhueta, trim,
 * materiais, ponto focal) e as regras que impedem uma linguagem de
 * vazar para outra — em especial a linguagem tecnológica tipo
 * MekaSuit, que só Robô/Evangeline podem usar.
 * Nova classe = registrar design aqui + diretriz/biblioteca em
 * classes-cape.js, sem tocar o núcleo de formato/escala.
 */
(function (global) {
  const TECH_LINES = Object.freeze(['ciborgue', 'meka', 'evangeline']);
  // Peças/variantes cuja linguagem é tecnológica (exoesqueleto Meka).
  const TECH_PARTS = Object.freeze(['viseira', 'viseiraAngular', 'faixaUnica',
    'visorT', 'antena', 'exoesqueleto', 'bracoMecanico', 'propulsores',
    'reator', 'sensor', 'mochilaJetpack']);

  const CLASS_DESIGN = {
    samurai: { nome: 'Samurai', linguagem: 'lamelar lacado',
      silhueta: 'sode retangulares largos, kusazuri em saia de placas, kabuto com maedate',
      materiais: ['lamelas lacadas', 'cordões de seda (odoshi)', 'couro', 'ferro russet'],
      trim: 'faixas horizontais de lamelas com cordão dourado nas bordas',
      focal: 'maedate/menpo', paleta: ['#7f1d1d', '#b91c1c', '#1c1917', '#d4af37', '#f5f0e6'],
      proibido: 'viseira luminosa, antena, núcleo, exoesqueleto' },
    ninja: { nome: 'Ninja', linguagem: 'tecido leve + lamelas pequenas',
      silhueta: 'capuz/máscara, cachecol, protetores leves, nada volumoso',
      materiais: ['tecido fosco', 'couro fino', 'lamelas pequenas'],
      trim: 'faixa diagonal e correias', focal: 'olhos/faixa',
      paleta: ['#134e4a', '#111827', '#4c1d95', '#e5e7eb'],
      proibido: 'placa pesada, viseira, núcleo, arma presa ao modelo' },
    ciborgue: { nome: 'Robô', linguagem: 'tecnologia limpa',
      silhueta: 'placas lisas, visor único, núcleo focal, linhas de energia mínimas',
      materiais: ['polímero fosco', 'metal escovado', 'vidro do visor'],
      trim: 'linhas de energia só nos focais', focal: 'visor + núcleo',
      paleta: ['#111827', '#dc2626', '#f8fafc', '#22d3ee'],
      proibido: 'couro, barba, manto, lamelas' },
    darkMedieval: { nome: 'Bárbaro', linguagem: 'couro e pele',
      silhueta: 'ombreira única, correias cruzadas, cinto largo, peito parcialmente nu',
      materiais: ['couro gasto', 'pele/pelo', 'bronze', 'osso'],
      trim: 'costura aparente e fivelas', focal: 'ombreira única + barba',
      paleta: ['#78350f', '#92400e', '#292524', '#d6d3d1', '#b45309'],
      proibido: 'visor, manto, núcleo, placa polida' },
    sagrado: { nome: 'Sacerdote', linguagem: 'túnica cerimonial',
      silhueta: 'túnica longa, estola vertical, auréola/asas removíveis',
      materiais: ['tecido pesado', 'bordado dourado', 'luz'],
      trim: 'bordas douradas e cruzes bordadas', focal: 'cruz + auréola',
      paleta: ['#111827', '#4c1d95', '#f8fafc', '#d4af37'],
      proibido: 'armadura pesada, viseira, exoesqueleto' },
    arcanoAlmas: { nome: 'Mago', linguagem: 'manto arcano',
      silhueta: 'capuz, capa longa, saia do manto, ombreiras leves',
      materiais: ['veludo', 'bordado de runas', 'cristal'],
      trim: 'bordas bordadas e runa focal', focal: 'runa/cristal no peito',
      paleta: ['#7f1d1d', '#1e3a8a', '#111827', '#c0c6ce', '#d4af37'],
      proibido: 'núcleo tecnológico, antena, placa de exoesqueleto' },
    evangeline: { nome: 'Evangeline / ASJ', linguagem: 'tecnologia ASJ NET limpa',
      silhueta: 'placas pretas/azuis, visor ciano, símbolo de sinal',
      materiais: ['polímero preto', 'azul ASJ', 'luz ciano'],
      trim: 'sinal ASJ e linhas ciano focais', focal: 'visor + núcleo ASJ',
      paleta: ['#0f172a', '#1e40af', '#22d3ee', '#f8fafc'],
      proibido: 'couro, lamelas, manto medieval' },
    simbionte: { nome: 'Simbionte', linguagem: 'casca orgânica',
      silhueta: 'maw, costelas, tentáculos, saia rasgada',
      materiais: ['casca negra', 'osso', 'alma ciano'],
      trim: 'veias de alma', focal: 'núcleo de alma pulsante',
      paleta: ['#052a33', '#020a0e', '#25e6cf', '#e7e5e4'],
      proibido: 'tecnologia, viseira, antena' }
  };

  function designFor(line) { return CLASS_DESIGN[line] || null; }
  function registerClassDesign(line, design) {
    if (!line || !design || !design.linguagem || !Array.isArray(design.paleta)) {
      throw new Error('design de classe exige linha, linguagem e paleta');
    }
    CLASS_DESIGN[line] = Object.freeze({ ...design });
    return CLASS_DESIGN[line];
  }
  // Desmekaização: peça tecnológica fora de Robô/Evangeline é vazamento.
  function validateNoTechLeak(line, partIds) {
    const tech = (partIds || []).filter(id => TECH_PARTS.includes(id));
    if (!tech.length || TECH_LINES.includes(line)) return { ok: true, vazamentos: [] };
    return { ok: false, vazamentos: tech,
      motivo: 'peça tecnológica (' + tech.join(', ') + ') fora de Robô/Evangeline: ' +
        'linguagem Meka vazando para ' + line };
  }

  const LAYERS = Object.freeze([
    { id: 'nucleo-formato', nome: 'Núcleo de formato/escala', arquivos: 'armor-core.js, minecraft-scale.js',
      regra: 'Gabarito intocado: layer 64×32, escala do Steve, UV. Nada de design aqui.' },
    { id: 'dominio-classes', nome: 'Domínio de classes', arquivos: 'classes-cape.js, studio.js',
      regra: 'Diretrizes, bibliotecas de dependência, arquétipos, rolagens com escopo fechado.' },
    { id: 'design-system', nome: 'Design system por classe', arquivos: 'design-system.js',
      regra: 'Paleta, silhueta, trim, materiais e proibições por classe; anti-vazamento Meka.' },
    { id: 'render', nome: 'Render clássico/volumétrico', arquivos: 'model3d.js, advanced-armor.js, render-modes.js, clean-effects.js, symbiont-armor.js',
      regra: 'Mesma câmera/escala; volumétrico só com módulos da biblioteca da classe.' },
    { id: 'canvas', nome: 'Canvas/editor', arquivos: 'freehand.js',
      regra: 'Pintura pixel a pixel pura e testável; UI só traduz eventos.' },
    { id: 'ui', nome: 'UI/abas', arquivos: 'index.html, styles.css, app.js',
      regra: 'Menus laterais, modelo sempre visível, nenhum controle decorativo.' },
    { id: 'exportacao', nome: 'Exportação', arquivos: 'app.js (exportadores), reference-models.js',
      regra: 'Vanilla 64×32, GeckoLib/Bedrock/Blockbench, capa, itens; limites declarados.' }
  ]);

  const ERROR_TAXONOMY = Object.freeze([
    { categoria: 'formato/escala', exemplos: 'imagem livre esticada, UV errado, volumétrico gigante',
      status: 'corrigido', verificacao: 'medidor de escala + testes de formato 64×32' },
    { categoria: 'vazamento de classe', exemplos: 'viseira de robô no Samurai, módulo global, peça Meka em toda classe, arma presa ao modelo',
      status: 'corrigido', verificacao: 'biblioteca por classe, validateNoTechLeak, 100 rolagens/classe' },
    { categoria: 'controle morto', exemplos: 'rolar por parte e travas nunca ligados, botão Simbionte sem selecionar, controle decorativo',
      status: 'corrigido', verificacao: 'auditoria DOM: 394 ações, 261 controles, matriz' },
    { categoria: 'rolagem invisível', exemplos: 'variante difere 10–14 px, clique sem mudança visível',
      status: 'corrigido', verificacao: 'diff mínimo de pixels por rolagem no harness' },
    { categoria: 'estado salvo', exemplos: 'snapshot antigo restaura viseira/katana proibidas',
      status: 'corrigido', verificacao: 'normalizeState sanitiza ao restaurar' },
    { categoria: 'layout', exemplos: 'scroll procurando menu, sobreposição, mão livre longe do canvas, sem versão visível',
      status: 'corrigido', verificacao: 'tela única esquerda/centro/direita + linha de versão' },
    { categoria: 'design', exemplos: 'poluição visual robótica, mesma linguagem Meka em todas as classes, paleta sem rampa',
      status: 'em melhoria', verificacao: 'design system por classe + prova lado a lado na mesma escala' },
    { categoria: 'canvas', exemplos: 'mão livre não editava sujeira, seleção/ghost ausentes',
      status: 'corrigido', verificacao: 'teste de pintura/seleção/limpeza e exportação do canvas' },
    { categoria: 'exportação', exemplos: 'prometer geometria/animação no vanilla, caminho de textura antigo',
      status: 'corrigido', verificacao: 'limites declarados na UI e na receita JSON' }
  ]);

  const IMPROVEMENT_BACKLOG = Object.freeze([
    { camada: 'design', item: 'Trim por classe estilo armor trims (padrão × material)', impacto: 'alto', esforco: 'médio', status: 'planejado' },
    { camada: 'design', item: 'Rampas de paleta 3–5 tons por material em todas as variantes', impacto: 'alto', esforco: 'médio', status: 'em andamento' },
    { camada: 'design', item: 'Silhueta testada em miniatura (leitura à distância) por arquétipo', impacto: 'médio', esforco: 'baixo', status: 'planejado' },
    { camada: 'canvas', item: 'Espelhamento simétrico opcional e paleta da classe no pincel', impacto: 'médio', esforco: 'baixo', status: 'planejado' },
    { camada: 'classes', item: 'Nova classe só registrando diretriz+biblioteca+design', impacto: 'alto', esforco: 'baixo', status: 'pronto' },
    { camada: 'exportação', item: 'Caminhos de textura 1.21.2+ e legados no pacote Java', impacto: 'médio', esforco: 'baixo', status: 'pronto' },
    { camada: 'performance', item: 'Redesenho só da área visível e cache de cores', impacto: 'médio', esforco: 'médio', status: 'pronto' },
    { camada: 'ui', item: 'Aba de erros e melhorias dentro do site', impacto: 'médio', esforco: 'baixo', status: 'pronto' }
  ]);

  const api = { TECH_LINES, TECH_PARTS, CLASS_DESIGN, designFor,
    registerClassDesign, validateNoTechLeak, LAYERS, ERROR_TAXONOMY,
    IMPROVEMENT_BACKLOG };
  global.ArmorDesignSystem = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
