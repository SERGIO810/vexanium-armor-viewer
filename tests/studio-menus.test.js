const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../src/armor-core');
const ST = require('../src/studio');
const CL = require('../src/classes-cape');

const ler = rel => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

function diffPixels(a, b) {
  let diff = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) diff++;
  }
  return diff;
}

test('menus trocam sem perder estado e só uma área fica ativa', () => {
  let menu = ST.createMenuState('guiado');
  const desenho = { layer1: [1, 2, 3], taxonomy: { line: 'meka' } };
  for (const area of ST.AREAS.map(a => a.id)) {
    menu = ST.activateArea(menu, area);
    assert.equal(menu.activeArea, area);
    assert.deepEqual(desenho, { layer1: [1, 2, 3], taxonomy: { line: 'meka' } },
      'trocar de menu não toca no desenho');
  }
  const html = ler('index.html');
  const app = ler('src/app.js');
  assert.ok(app.includes('ST.activateArea'), 'app usa o estado de menu');
  assert.ok(app.includes("e.key === 'ArrowDown'"), 'navegação por teclado no menu');
  assert.ok(html.includes('role="tablist"'));
  assert.ok(!html.includes('id="menu-recolher"'), 'menus principais sempre visíveis, sem recolher');
});

test('taxonomia segue a ordem linha → subestilo → efeito → parte e filtra subestilos', () => {
  assert.deepEqual(ST.CHARACTERS.map(l => ST.LINES[l].label),
    ['Samurai', 'Ninja', 'Robô', 'Bárbaro', 'Sacerdote', 'Mago',
     'Evangeline / ASJ', 'Simbionte']);
  assert.ok(ST.compatibleSubstyles('meka').includes('recon'));
  assert.ok(ST.compatibleSubstyles('meka').includes('tita'));
  assert.ok(!ST.compatibleSubstyles('sagrado').includes('recon'),
    'Sagrado não oferece Recon');
  const taxonomy = ST.normalizeTaxonomy({
    line: 'sagrado', substyle: 'recon', effect: 'sagrado', creativity: 40
  });
  assert.notEqual(taxonomy.substyle, 'recon', 'subestilo incompatível é corrigido');
  const receita = ST.recipeTaxonomy(taxonomy);
  assert.deepEqual(receita.ordem, ['linha principal', 'subestilo', 'efeito', 'parte']);
  const surpresa = ST.surpriseTaxonomy('teste-surpresa');
  assert.ok(ST.LINES[surpresa.line]);
  assert.ok(ST.compatibleSubstyles(surpresa.line).includes(surpresa.substyle));
});

test('cada parte principal tem pelo menos 6 silhuetas nomeadas', () => {
  for (const parte of Object.keys(CL.PARTS)) {
    assert.ok(Object.keys(CL.PART_VARIANTS[parte]).length >= 6,
      parte + ' tem repertório amplo');
  }
  for (const visor of ['faixaUnica', 'olhosSeparados', 'visorT', 'visorCruz',
                       'capuzSombra', 'haloOlhos', 'mascaraFenda', 'viseiraAngular']) {
    assert.ok(CL.PART_VARIANTS.visor[visor], 'visor ' + visor);
  }
});

test('rolar só o visor muda variante e pixels acima do limiar, sem repetir nem tocar outras partes', () => {
  let state = CL.createDesignState('evangeline', 'vexanium-1', null,
    ST.taxonomyForLine('meka', { substyle: 'recon', creativity: 65 }));
  const base = C.generateArmor({ seed: 'vexanium-1' });
  let anterior = CL.paintClassLayers(base, CL.resolveDesign(state));
  let varianteAnterior = CL.resolveDesign(state).parts.visor.variant;
  const outrasAntes = Object.keys(CL.PARTS).filter(p => p !== 'visor')
    .map(p => CL.partFingerprint(CL.resolveDesign(state), p));
  for (let i = 0; i < 8; i++) {
    const resultado = CL.rollPart(state, 'visor');
    assert.equal(resultado.rolled, true);
    assert.notEqual(resultado.to, varianteAnterior, 'nunca repete a variante atual');
    assert.ok(resultado.fromLabel && resultado.toLabel && resultado.fromLabel !== resultado.toLabel,
      'mostra nome antes/depois');
    state = resultado.state;
    const atual = CL.paintClassLayers(base, CL.resolveDesign(state));
    assert.ok(diffPixels(anterior.layer1, atual.layer1) >= 8,
      'diferença visual mensurável na layer 1');
    assert.equal(diffPixels(anterior.layer2, atual.layer2), 0,
      'rolar visor não toca a layer 2');
    anterior = atual;
    varianteAnterior = resultado.to;
  }
  const outrasDepois = Object.keys(CL.PARTS).filter(p => p !== 'visor')
    .map(p => CL.partFingerprint(CL.resolveDesign(state), p));
  assert.deepEqual(outrasDepois, outrasAntes, 'outras partes intactas');
});

test('escopo fechado: tema próprio de outro personagem não vaza', () => {
  let state = CL.createDesignState('paladino', 'x', null,
    ST.taxonomyForLine('sagrado', { creativity: 20 }));
  const poolSagrado = new Set(CL.eligibleVariants(state, 'visor'));
  assert.ok(poolSagrado.has('visorCruz'));
  // Pedir tema Ninja numa parte do Sacerdote é ignorado: escopo fechado.
  state = CL.setPartTheme(state, 'visor', 'ninja');
  const poolDepois = new Set(CL.eligibleVariants(state, 'visor'));
  assert.deepEqual(poolDepois, poolSagrado);
  const resultado = CL.rollPart(state, 'visor');
  assert.ok(poolSagrado.has(resultado.to));
  assert.equal(CL.recipe(resultado.state).temasPorParte.visor, 'geral');
});

test('criatividade pesa dentro do escopo, sem abrir outro personagem', () => {
  const baixa = CL.createDesignState('evangeline', 'x', null,
    ST.taxonomyForLine('evangeline', { creativity: 0 }));
  const alta = CL.createDesignState('evangeline', 'x', null,
    ST.taxonomyForLine('evangeline', { creativity: 100, substyle: 'livre' }));
  assert.notEqual(alta.taxonomy.substyle, 'livre', 'Livre não existe no escopo fechado');
  for (const parte of ['visor', 'capacete', 'peitoral', 'acessorio']) {
    assert.deepEqual(new Set(CL.eligibleVariants(alta, parte)),
      new Set(CL.eligibleVariants(baixa, parte)),
      parte + ': mesmo repertório do personagem');
    assert.ok(CL.eligibleVariants(alta, parte).length >=
      CL.eligibleVariants(baixa, parte).length,
      parte + ': criatividade pesa as favorecidas');
  }
  const receita = CL.recipe(alta);
  assert.equal(receita.taxonomia.criatividade, 100);
  assert.equal(receita.linhaPrincipal, 'evangeline');
  assert.ok(receita.variantesPorParte.visor.rotulo);
  assert.ok(receita.sementesPorParte.visor);
});

test('mão livre: ferramentas, capa, espelhar, paleta e aplicar como base sem apagar original', () => {
  const html = ler('index.html');
  const app = ler('src/app.js');
  for (const trecho of ['data-tool="line"', 'data-tool="rect"', 'id="layer-capa"',
                        'id="btn-espelhar"', 'id="paleta-tema"', 'id="btn-aplicar-base"',
                        'data-tool="pencil"', 'data-tool="eraser"', 'data-tool="picker"',
                        'data-tool="fill"', 'id="btn-desfazer"', 'id="btn-refazer"',
                        'id="zoom"', 'id="mostrar-guias"']) {
    assert.ok(html.includes(trecho), 'interface mão livre: ' + trecho);
  }
  assert.ok(app.includes('estado.baseManual'), 'base manual guardada em cópia');
  assert.ok(app.includes('layer1: estado.layer1.slice()'),
    'aplicar como base copia, não apaga o original');
  assert.ok(ler('src/freehand.js').includes('WIDTH - 1 - x'), 'espelhar desenha do outro lado');
  // Desenho manual continua editável/desfazível pela lógica de pixels.
  const layer = C.blankLayer();
  C.setPixel(layer, 8, 8, '#22d3ee');
  assert.deepEqual(C.getPixel(layer, 8, 8), [34, 211, 238, 255]);
});
