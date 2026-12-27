'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../src/armor-core.js');
const CL = require('../src/classes-cape.js');
const ST = require('../src/studio.js');
const A = require('../src/advanced-armor.js');
const FX = require('../src/clean-effects.js');
const FH = require('../src/freehand.js');

const raiz = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(raiz, 'styles.css'), 'utf8');
const app = fs.readFileSync(path.join(raiz, 'src/app.js'), 'utf8');

function diff(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) d++;
  }
  return d;
}
// Reproduz o caminho da interface: clássico pintado por classe + efeito
// nos focais, e volumétrico com o mesmo estado.
function gerarTudo(state, opts = {}) {
  const cores = {
    primary: opts.primary || '#1e40af',
    secondary: opts.secondary || '#0f172a',
    accent: opts.accent || '#22d3ee'
  };
  const visual = Object.assign(
    { theme: 'tecnologico', outline: 18, cleanliness: 85, intensity: 1, speed: 1 },
    opts.visual);
  const base = C.generateArmor(Object.assign({
    preset: 'asj', style: opts.style || 'placas',
    seed: opts.seed || 'vexanium-1', visual
  }, cores));
  const design = CL.resolveDesign(state, cores);
  const pintado = CL.paintClassLayers(base, design);
  const layer1 = FX.applyEffectToLayer(pintado.layer1, cores.accent, visual).data;
  const layer2 = FX.applyEffectToLayer(pintado.layer2, cores.accent, visual).data;
  const avancado = A.generateAdvancedArmor(Object.assign({
    preset: 'evangelineMeka', thickness: opts.thickness == null ? 1.25 : opts.thickness,
    modules: opts.modules || CL.classDef(state.classId).modules,
    style: opts.style || 'placas', seed: opts.seed || 'vexanium-1',
    visual, effects: { theme: visual.theme }, classState: state
  }, cores));
  return { layer1, layer2, avancado, design, capa: CL.capeTexture(design).data };
}
function mudou(antes, depois) {
  return diff(antes.layer1, depois.layer1) + diff(antes.layer2, depois.layer2) +
    diff(antes.capa, depois.capa) + diff(antes.avancado.atlas.data, depois.avancado.atlas.data) +
    Math.abs(antes.avancado.cuboids.length - depois.avancado.cuboids.length) * 10;
}

test('centro mostra clássico, volumétrico e lado a lado sincronizados', () => {
  assert.deepEqual(Object.keys(ST.VIEW_MODES), ['classico', 'volumetrico', 'ladoALado']);
  assert.equal(ST.normalizeViewMode('x'), 'ladoALado');
  assert.ok(ST.VIEW_MODES.ladoALado.showsClassic && ST.VIEW_MODES.ladoALado.showsVolumetric);
  const centro = html.indexOf('id="preview-centro"');
  for (const id of ['data-vista-modelo="classico"', 'data-vista-modelo="volumetrico"',
                    'data-vista-modelo="ladoALado"', 'id="modelo-3d"', 'id="modelo-volumetrico"']) {
    assert.ok(html.indexOf(id) > centro, id + ' no centro');
  }
  assert.ok(html.indexOf('id="modelo-volumetrico"') < html.indexOf('class="area-trabalho"'),
    'volumétrico no centro, não escondido no painel direito');
  assert.ok(app.includes('renderVolumetricoCentro'), 'centro renderiza o volumétrico');
  assert.ok(app.includes("definirVistaModelo"), 'alternância dos dois modelos');
  // Vanilla não esconde o volumétrico do centro.
  const trechoVanilla = app.slice(app.indexOf("if (estado.modoRender === 'vanilla')"));
  assert.ok(trechoVanilla.slice(0, 600).includes('renderVolumetricoCentro()'));
});

test('auditoria guiada: cada controle muda pixel/cuboide visível', () => {
  const state = CL.createDesignState('evangeline', 'vexanium-1', null,
    ST.taxonomyForLine('evangeline'));
  const base = gerarTudo(state);
  const casos = {
    linha: gerarTudo(CL.createDesignState('ciborgue', 'vexanium-1', null, ST.taxonomyForLine('meka'))),
    subestilo: gerarTudo(CL.setTaxonomy(state, { substyle: 'tita' }),
      { thickness: CL.resolveDesign(CL.setTaxonomy(state, { substyle: 'tita' })).thickness }),
    criatividade: gerarTudo(CL.setTaxonomy(state, { creativity: 95 })),
    criatividadePasso: gerarTudo(CL.setTaxonomy(state, { creativity: 75 })),
    cores: gerarTudo(state, { primary: '#dc2626' }),
    estilo: gerarTudo(state, { style: 'runas' }),
    semente: gerarTudo(state, { seed: 'outra-semente' }),
    contorno: gerarTudo(state, { visual: { outline: 90 } }),
    limpeza: gerarTudo(state, { visual: { cleanliness: 20 } }),
    espessura: gerarTudo(state, { thickness: 2.5 }),
    modulos: gerarTudo(CL.setLibraryItem(state, 'evangeline:antena-sinal', true).state),
    capaOff: gerarTudo(CL.setCape(state, { enabled: false })),
    capaMuda: gerarTudo(CL.setCape(state,
      { length: 9, width: 8, tear: 0.9, outer: '#dc2626', emblem: 'chama' }))
  };
  for (const [nome, depois] of Object.entries(casos)) {
    assert.ok(mudou(base, depois) > 0, nome + ' precisa mudar algo visível');
  }
  // Escopo fechado: tema secundário é ignorado, não muda nem vaza.
  const comSecundario = CL.setTaxonomy(state,
    { secondaryLine: 'darkMedieval', secondaryWeight: 80 });
  assert.equal(comSecundario.taxonomy.secondaryLine, null);
  assert.equal(mudou(base, gerarTudo(comSecundario)), 0);
  // Efeito: temas do escopo do personagem mudam os focais do clássico.
  for (const efeito of ST.LINES[state.taxonomy.line].effects) {
    const tema = ST.EFFECTS[efeito].theme;
    assert.ok(FX.THEMES[tema], 'tema existe: ' + tema);
    assert.ok(html.includes(`value="${tema}"`), 'select de efeito tem ' + tema);
    if (tema === 'tecnologico') continue;
    const depois = gerarTudo(CL.setTaxonomy(state, { effect: efeito }),
      { visual: { theme: tema } });
    assert.ok(diff(base.layer1, depois.layer1) > 0,
      'efeito ' + efeito + ' muda o clássico');
  }
  // Rolar cada parte muda clássico, capa ou volumétrico.
  for (const parte of Object.keys(CL.PARTS)) {
    const rolado = CL.rollPart(state, parte);
    assert.ok(rolado.rolled, parte);
    assert.ok(mudou(base, gerarTudo(rolado.state)) > 0, 'rolar ' + parte);
  }
  // Trava impede rolar; Surpreenda-me muda o design.
  const travado = CL.setLock(state, 'visor', true);
  assert.equal(CL.rollPart(travado, 'visor').rolled, false);
  const surpresa = ST.surpriseTaxonomy('teste-surpresa');
  assert.ok(mudou(base, gerarTudo(
    CL.createDesignState(surpresa.classId, 'vexanium-1', null, surpresa))) > 0);
  // Fiação: controles regeneram o centro, dado da semente gera.
  for (const trecho of ['regenerarGuiado', "gerar({ historico: false })",
                        'btn-semente', 'renderVolumetricoCentro']) {
    assert.ok(app.includes(trecho), trecho);
  }
});

test('mão livre é canvas de estúdio no centro, não canvas pequeno à direita', () => {
  const centro = html.indexOf('id="preview-centro"');
  const direita = html.indexOf('class="area-trabalho"');
  const canvas = html.indexOf('id="editor"');
  assert.ok(canvas > centro && canvas < direita, 'editor no centro');
  assert.ok(html.includes('id="centro-mao-livre"'));
  assert.ok(html.includes('width="1024" height="512"'), 'canvas grande');
  for (const id of ['data-tool="select"', 'data-tool="pan"', 'id="ghost-opacidade"',
                    'id="layer-opacidade"', 'id="mostrar-grade"', 'id="btn-limpar-ilhas"',
                    'id="btn-limpar-ruido"', 'id="btn-limpar-contorno"',
                    'id="btn-limpar-paleta"', 'id="btn-limpar-mascara"',
                    'id="btn-limpar-cor"', 'id="btn-selecao-copiar"',
                    'id="btn-selecao-apagar"', 'id="zoom-mais"', 'id="zoom-ajustar"']) {
    assert.ok(html.includes(id), id);
  }
  assert.ok(css.includes('.modelos-centro'), 'grade dos dois modelos');
  assert.ok(css.includes('minmax(0, 1fr)'), 'colunas sem estourar/sobrepor');
  assert.ok(app.includes('centro-mao-livre'), 'área mão livre mostra o canvas central');
});

test('seleção retangular: mover, copiar e apagar', () => {
  const dados = C.blankLayer();
  FH.drawShape(dados, 'rect', { x: 2, y: 2 }, { x: 5, y: 5 }, '#ff0000', false);
  FH.setPixel(dados, 3, 3, '#00ff00');
  const selecao = FH.extractSelection(dados, { x: 2, y: 2, w: 4, h: 4 });
  assert.equal(selecao.width, 4);
  const movido = FH.moveSelection(dados, selecao.rect, 10, 8, false);
  assert.equal(FH.getPixel(dados, 3, 3)[3], 0, 'origem limpa ao mover');
  assert.deepEqual(FH.getPixel(dados, 11, 9).slice(0, 3), [0, 255, 0]);
  assert.deepEqual(movido.rect, { x: 10, y: 8, w: 4, h: 4 });
  const copia = FH.extractSelection(dados, movido.rect);
  FH.pasteSelection(dados, copia, 20, 8);
  assert.deepEqual(FH.getPixel(dados, 21, 9).slice(0, 3), [0, 255, 0], 'cópia colada');
  assert.deepEqual(FH.getPixel(dados, 11, 9).slice(0, 3), [0, 255, 0], 'original da cópia intacto');
  assert.ok(FH.deleteSelection(dados, { x: 20, y: 8, w: 4, h: 4 }) > 0);
  assert.equal(FH.getPixel(dados, 21, 9)[3], 0);
});

test('limpeza de sujeira: cor, ilha, ruído, contorno, paleta e máscara', () => {
  const dados = C.blankLayer();
  for (let y = 4; y < 12; y++) for (let x = 4; x < 12; x++) FH.setPixel(dados, x, y, '#1e40af');
  FH.setPixel(dados, 30, 20, '#ff00ff'); // ilha isolada no vazio
  FH.setPixel(dados, 31, 20, '#ff00ff');
  FH.setPixel(dados, 6, 6, '#22d3ee'); // detalhe dentro da forma: não é ilha
  assert.ok(FH.eraseIslands(dados, 3) >= 2);
  assert.equal(FH.getPixel(dados, 30, 20)[3], 0);
  assert.equal(FH.getPixel(dados, 6, 6)[3], 255, 'detalhe focal preservado');
  FH.setPixel(dados, 7, 7, '#ffffff'); // ruído dentro da forma
  assert.ok(FH.removeNoise(dados, 120) >= 1);
  assert.notDeepEqual(FH.getPixel(dados, 7, 7).slice(0, 3), [255, 255, 255]);
  FH.setPixel(dados, 0, 0, '#00ff00');
  assert.ok(FH.eraseColor(dados, '#00ff00', 0) >= 1);
  // Contorno serrilhado: pixel claro cercado de azul vira azul.
  FH.setPixel(dados, 6, 6, '#f8fafc');
  assert.ok(FH.smoothOutline(dados) >= 1);
  // Paleta: muitas cores viram poucas.
  const sujo = C.blankLayer();
  for (let i = 0; i < 64; i++) {
    FH.setPixel(sujo, i, 0, '#' + (i * 4).toString(16).padStart(2, '0') + '4080');
    FH.setPixel(sujo, i, 1, '#8040' + (255 - i * 3).toString(16).padStart(2, '0'));
  }
  const antes = FH.countColors(sujo);
  const reduzido = FH.reduceColors(sujo, 8);
  assert.ok(FH.countColors(sujo) <= 8 && FH.countColors(sujo) < antes);
  assert.ok(reduzido.changed > 0);
  // Máscara UV.
  const fora = C.blankLayer();
  FH.setPixel(fora, 0, 0, '#ff0000');
  const mascara = C.usedMask(1);
  const dentro = [...mascara].findIndex(v => v);
  FH.setPixel(fora, dentro % 64, Math.floor(dentro / 64), '#0000ff');
  assert.ok(FH.clearOutsideMask(fora, mascara) >= 1);
  assert.equal(FH.getPixel(fora, 0, 0)[3], 0);
  assert.equal(FH.getPixel(fora, dentro % 64, Math.floor(dentro / 64))[3], 255);
});

test('zoom e pan do canvas mantêm o pixel sob o cursor', () => {
  const view = { zoom: 14, panX: 64, panY: 32 };
  const tela = FH.pixelToScreen(view, 10, 5);
  assert.deepEqual(FH.screenToPixel(view, tela.x + 3, tela.y + 3),
    { x: 10, y: 5, dentro: true });
  const zoomed = FH.zoomAt(view, tela.x + 7, tela.y + 7, 2);
  assert.equal(zoomed.zoom, 28);
  assert.deepEqual(FH.screenToPixel(zoomed, tela.x + 7, tela.y + 7),
    { x: 10, y: 5, dentro: true });
  assert.equal(FH.screenToPixel(view, -50, -50).dentro, false);
});
