'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const CL = require('../src/classes-cape.js');
const ST = require('../src/studio.js');
const C = require('../src/armor-core.js');

const raiz = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(raiz, 'src/app.js'), 'utf8');

function estadoArquetipo(line, archetypeId) {
  return CL.setArchetype(
    CL.createDesignState(ST.LINES[line].classId, 'teste-arquetipo', null,
      ST.taxonomyForLine(line), archetypeId), archetypeId);
}

test('3 arquétipos nomeados por personagem, distintos entre si', () => {
  for (const line of ST.CHARACTERS) {
    const lista = CL.archetypesForLine(line);
    assert.equal(lista.length, 3, line + ' tem 3 arquétipos');
    assert.equal(new Set(lista.map(a => a.id)).size, 3);
    assert.equal(new Set(lista.map(a => a.label)).size, 3);
    // Conjuntos de variantes distintos (não é o mesmo modelo renomeado).
    const assinaturas = lista.map(a =>
      Object.keys(CL.PARTS).map(p => a.variants[p]).join('|'));
    assert.equal(new Set(assinaturas).size, 3, line + ' arquétipos distintos');
    for (const a of lista) {
      const design = CL.resolveDesign(estadoArquetipo(line, a.id));
      assert.equal(design.archetype, a.id);
      assert.equal(design.archetypeLabel, a.label);
      for (const parte of Object.keys(CL.PARTS)) {
        assert.equal(design.parts[parte].variant, a.variants[parte],
          [line, a.id, parte].join('/'));
        assert.ok(CL.isVariantCompatible(parte, a.variants[parte], design.taxonomy),
          [line, a.id, parte, 'dentro do escopo'].join('/'));
      }
    }
  }
  assert.deepEqual(CL.archetypesForLine('samurai').map(a => a.label),
    ['Ronin Carmesim', 'Shogun Dourado', 'Oni Vermelho']);
  assert.deepEqual(CL.archetypesForLine('ninja').map(a => a.label),
    ['Furtivo Petróleo', 'Sombra Roxa', 'Vulto Negro']);
  assert.deepEqual(CL.archetypesForLine('ciborgue').map(a => a.label),
    ['Combate Carmesim', 'Médico Branco', 'Glitch RGB']);
  assert.deepEqual(CL.archetypesForLine('darkMedieval').map(a => a.label),
    ['Guerreiro Barbudo', 'Fera Selvagem', 'Mercenário de Couro']);
  assert.deepEqual(CL.archetypesForLine('sagrado').map(a => a.label),
    ['Ancião da Cruz', 'Estola Roxa', 'Manto Branco']);
  assert.deepEqual(CL.archetypesForLine('arcanoAlmas').map(a => a.label),
    ['Manto Carmesim', 'Arcano de Capa Vermelha', 'Sombra Prateada']);
});

test('samurai lamelar, ninja das referências e robô focal', () => {
  const ronin = CL.resolveDesign(estadoArquetipo('samurai', 'roninCarmesim'));
  assert.equal(ronin.parts.peitoral.variant, 'lamelas');
  assert.equal(ronin.parts.bracos.variant, 'sode');
  assert.equal(ronin.parts.calca.variant, 'kusazuri');
  assert.equal(ronin.colors.primary, '#b91c1c'); // lamelas vermelhas, olhos ciano fixos
  const oni = CL.resolveDesign(estadoArquetipo('samurai', 'oniVermelho'));
  assert.equal(oni.parts.capacete.variant, 'kabutoOni');
  assert.equal(oni.parts.visor.variant, 'mascaraOni');
  const shogun = CL.resolveDesign(estadoArquetipo('samurai', 'shogunDourado'));
  assert.equal(shogun.parts.capacete.variant, 'kabutoMaedate');
  assert.equal(shogun.parts.visor.variant, 'menpoDourado');
  // Cuboides do samurai: sode, kusazuri e dentes do oni. Sem arma.
  const cubos = CL.buildClassCuboids(oni, oni.thickness).map(c => c.id);
  assert.ok(!cubos.some(id => /katana|kunai|axe|staff/.test(id)),
    'nenhuma arma no modelo do samurai');
  for (const prefixo of ['class_sode_', 'class_kusazuri_',
      'visor_oni_dente_', 'class_kabuto_oni_horn_', 'class_lamella_']) {
    assert.ok(cubos.some(id => id.startsWith(prefixo)), prefixo);
  }
  // Ninja: petróleo/máscara, roxo/cachecol, vulto sem rosto.
  const petroleo = CL.resolveDesign(estadoArquetipo('ninja', 'furtivoPetroleo'));
  assert.equal(petroleo.colors.primary, '#164e63');
  assert.equal(petroleo.parts.capacete.variant, 'capuzAberto');
  const roxa = CL.resolveDesign(estadoArquetipo('ninja', 'sombraRoxa'));
  assert.equal(roxa.parts.acessorio.variant, 'cachecol');
  assert.equal(roxa.colors.accent, '#a855f7');
  const vulto = CL.resolveDesign(estadoArquetipo('ninja', 'vultoNegro'));
  assert.equal(vulto.parts.visor.variant, 'capuzSombra');
  // Robô: carmesim/ciano, médico branco/cruz, glitch focal.
  const combate = CL.resolveDesign(estadoArquetipo('ciborgue', 'combateCarmesim'));
  assert.equal(combate.colors.primary, '#b91c1c');
  assert.equal(combate.parts.nucleo.variant, 'reator');
  const medico = CL.resolveDesign(estadoArquetipo('ciborgue', 'medicoBranco'));
  assert.equal(medico.colors.primary, '#f8fafc');
  assert.equal(medico.parts.visor.variant, 'visorCruz');
  const glitch = CL.resolveDesign(estadoArquetipo('ciborgue', 'glitchRGB'));
  assert.equal(glitch.archetype, 'glitchRGB');
});

test('anti-repetição: rolar não mostra sempre os mesmos', () => {
  for (const line of ['samurai', 'ninja', 'ciborgue', 'darkMedieval']) {
    let state = estadoArquetipo(line, CL.archetypesForLine(line)[0].id);
    for (const parte of Object.keys(CL.PARTS)) {
      const sequencia = [CL.resolveDesign(state).parts[parte].variant];
      for (let i = 0; i < 12; i++) {
        const resultado = CL.rollPart(state, parte);
        assert.ok(resultado.rolled);
        state = resultado.state;
        sequencia.push(resultado.to);
        assert.ok(CL.variantTags(parte, resultado.to).lines.includes(line),
          'escopo fechado mantido');
      }
      // Nunca repete a anterior nem volta em janela curta quando há pool.
      const pool = CL.uniqueEligibleEntries(state, parte).length;
      for (let i = 1; i < sequencia.length; i++) {
        assert.notEqual(sequencia[i], sequencia[i - 1]);
        if (pool >= 4 && i >= 2) {
          assert.notEqual(sequencia[i], sequencia[i - 2],
            [line, parte, sequencia.join(',')].join('/'));
        }
      }
      assert.ok(new Set(sequencia).size >= Math.min(4, pool),
        [line, parte, 'variedade', sequencia.join(',')].join('/'));
    }
    const relatorio = CL.varietyReport(state);
    assert.ok(relatorio.rolls >= 100);
    assert.ok(relatorio.vistas >= 30, line + ' variantes vistas: ' + relatorio.vistas);
    assert.match(relatorio.rotulo, /anti-repetição ativa/);
  }
});

test('verificação profunda: matriz classe × arquétipo × parte', () => {
  const matriz = CL.coverageMatrix({ pixelDiff: true });
  for (const line of ST.CHARACTERS) {
    assert.equal(Object.keys(matriz[line]).length, 3, line);
    for (const [archetypeId, info] of Object.entries(matriz[line])) {
      for (const parte of Object.keys(CL.PARTS)) {
        const celula = info.partes[parte];
        assert.ok(celula.total >= 2,
          [line, archetypeId, parte, 'sem variante única'].join('/'));
        assert.ok(celula.diferencaMinimaPx > 0,
          [line, archetypeId, parte, 'variantes diferem em pixels'].join('/'));
      }
    }
  }
});

test('trocar arquétipo respeita trava e receita registra arquétipo/variedade', () => {
  let state = estadoArquetipo('samurai', 'roninCarmesim');
  state = CL.setLock(state, 'capacete', true);
  state = CL.setArchetype(state, 'oniVermelho');
  const design = CL.resolveDesign(state);
  assert.equal(design.parts.capacete.variant, 'kabuto'); // travado
  assert.equal(design.parts.visor.variant, 'mascaraOni');
  const receita = CL.recipe(state);
  assert.equal(receita.arquetipo, 'oniVermelho');
  assert.equal(receita.arquetipoRotulo, 'Oni Vermelho');
  assert.ok(receita.variedade.total > 0);
  // Layers clássicas do samurai continuam 64×32 com lamelas vermelhas.
  const base = C.generateArmor({ preset: 'asj', style: design.style,
    seed: 'teste-arquetipo', primary: design.colors.primary,
    secondary: design.colors.secondary, accent: design.colors.accent,
    visual: { theme: design.theme, outline: 18, cleanliness: 85 } });
  const pintado = CL.paintClassLayers(base, design);
  assert.equal(pintado.layer1.length, 64 * 32 * 4);
  assert.equal(pintado.layer2.length, 64 * 32 * 4);
});

test('sacerdote: auréola e asas de luz com toggles independentes', () => {
  let state = estadoArquetipo('sagrado', 'anciaoCruz');
  let design = CL.resolveDesign(state);
  assert.equal(design.parts.peitoral.variant, 'tunicaCruz');
  assert.deepEqual(design.extras, { halo: true, asas: true });
  let ids = CL.buildClassCuboids(design, design.thickness).map(c => c.id);
  assert.ok(ids.some(id => id.startsWith('extra_halo_')));
  assert.ok(ids.some(id => id.startsWith('extra_wing_')));
  // Remover só as asas mantém a auréola, e vice-versa.
  state = CL.setExtras(state, { asas: false });
  design = CL.resolveDesign(state);
  ids = CL.buildClassCuboids(design, design.thickness).map(c => c.id);
  assert.ok(ids.some(id => id.startsWith('extra_halo_')));
  assert.ok(!ids.some(id => id.startsWith('extra_wing_')));
  state = CL.setExtras(state, { halo: false, asas: true });
  design = CL.resolveDesign(state);
  ids = CL.buildClassCuboids(design, design.thickness).map(c => c.id);
  assert.ok(!ids.some(id => id.startsWith('extra_halo_')));
  assert.ok(ids.some(id => id.startsWith('extra_wing_')));
  assert.deepEqual(CL.recipe(state).extras, { halo: false, asas: true });
  const estola = CL.resolveDesign(estadoArquetipo('sagrado', 'estolaRoxa'));
  assert.equal(estola.parts.peitoral.variant, 'tunicaEstola');
  const manto = CL.resolveDesign(estadoArquetipo('sagrado', 'mantoBranco'));
  assert.equal(manto.parts.peitoral.variant, 'mantoBranco');
  assert.equal(manto.parts.capacete.variant, 'capuz');
});

test('diretrizes por classe: mistura é rejeitada com motivo', () => {
  const proibidas = [
    ['samurai', 'capacete', 'capuz'], ['samurai', 'nucleo', 'reator'],
    ['ninja', 'capacete', 'kabuto'], ['ninja', 'bracos', 'sode'],
    ['ciborgue', 'visor', 'barba'], ['ciborgue', 'bracos', 'mangas'],
    ['darkMedieval', 'capacete', 'viseira'], ['darkMedieval', 'peitoral', 'manto'],
    ['sagrado', 'bracos', 'manoplas'], ['sagrado', 'acessorio', 'katanaCostas'],
    ['arcanoAlmas', 'nucleo', 'reator'], ['arcanoAlmas', 'capacete', 'kabuto']
  ];
  for (const [line, part, variant] of proibidas) {
    const resultado = CL.validateVariantForClass(line, part, variant);
    assert.equal(resultado.ok, false, [line, part, variant].join('/'));
    assert.match(resultado.motivo, /proibida|não pertence|arma\/item/);
  }
  const permitidas = [
    ['samurai', 'peitoral', 'lamelas'], ['ninja', 'peitoral', 'lamelasLeves'],
    ['ninja', 'capacete', 'capuzAberto'], ['ciborgue', 'nucleo', 'reator'],
    ['darkMedieval', 'visor', 'barba'], ['sagrado', 'peitoral', 'tunicaEstola'],
    ['arcanoAlmas', 'capacete', 'capuzAberto']
  ];
  for (const [line, part, variant] of permitidas) {
    assert.equal(CL.validateVariantForClass(line, part, variant).ok, true,
      [line, part, variant].join('/'));
  }
  // Todos os arquétipos padrão respeitam a diretriz da própria classe.
  for (const line of ST.CHARACTERS) {
    for (const a of CL.archetypesForLine(line)) {
      for (const parte of Object.keys(CL.PARTS)) {
        assert.equal(
          CL.validateVariantForClass(line, parte, a.variants[parte]).ok, true,
          [line, a.id, parte].join('/'));
      }
    }
  }
  // Registrar variação nova: dentro da diretriz entra, mistura é rejeitada.
  CL.registerVariant('capacete', 'capuzAbertoBordadoTeste', {
    label: 'Capuz aberto bordado (teste)', lines: ['ninja'],
    substyles: ['recon'], faceMode: 'aberto' });
  assert.equal(CL.faceMode('capacete', 'capuzAbertoBordadoTeste'), 'aberto');
  assert.throws(() => CL.registerVariant('capacete', 'capuz', {
    label: 'Capuz no samurai', lines: ['samurai'], substyles: ['ronin'],
    faceMode: 'sombrio' }), /proibida/);
  assert.throws(() => CL.registerVariant('visor', 'semFaceModeTeste', {
    label: 'Sem faceMode', lines: ['ninja'], substyles: ['recon'] }), /faceMode/);
  const doc = fs.readFileSync(path.join(raiz, 'docs/DIRETRIZES-CLASSES.md'), 'utf8');
  for (const trecho of ['faceMode', 'Capuz aberto mostra os olhos', 'lamelas pequenas',
      'auréola de anjo e asas', 'registerVariant']) {
    assert.ok(doc.includes(trecho), trecho);
  }
});

test('faceMode declarado e capuz aberto mostra os olhos', () => {
  for (const part of ['capacete', 'visor']) {
    for (const variant of Object.keys(CL.PART_VARIANTS[part])) {
      assert.ok(['aberto', 'máscara', 'sombrio', 'visor']
        .includes(CL.faceMode(part, variant)), part + '/' + variant);
    }
  }
  assert.equal(CL.faceMode('capacete', 'capuzAberto'), 'aberto');
  assert.equal(CL.faceMode('capacete', 'capuz'), 'sombrio');
  assert.equal(CL.faceMode('visor', 'capuzSombra'), 'sombrio');
  assert.equal(CL.faceMode('capacete', 'viseira'), 'visor');
  assert.equal(CL.faceMode('visor', 'menpoDourado'), 'máscara');
  // Clássico: área dos olhos transparente sobre a skin, olhos visíveis.
  const design = CL.resolveDesign(estadoArquetipo('ninja', 'furtivoPetroleo'));
  assert.equal(design.parts.capacete.variant, 'capuzAberto');
  assert.equal(design.parts.peitoral.variant, 'lamelasLeves');
  const base = C.generateArmor({ preset: 'asj', style: design.style,
    seed: 'teste-capuz-aberto', primary: design.colors.primary,
    secondary: design.colors.secondary, accent: design.colors.accent,
    visual: { theme: design.theme, outline: 18, cleanliness: 85 } });
  const pintado = CL.paintClassLayers(base, design);
  const face = C.facesFor('head').find(f => f.face === 'front');
  const alpha = (x, y) => pintado.layer1[((face.y + y) * 64 + face.x + x) * 4 + 3];
  assert.equal(alpha(3, 2), 0); // transparente sobre a skin
  assert.equal(alpha(4, 4), 0);
  assert.equal(alpha(2, 3), 255); // olho desenhado/visível
  assert.equal(alpha(0, 3), 255); // moldura do capuz
});

test('interface: seletor de arquétipos, variedade e cobertura', () => {
  for (const trecho of ['id="arquetipos"', 'id="variedade-status"',
      'id="cobertura-status"', '3 modelos-base', 'anti-repetição',
      '3 referências de cada outra classe']) {
    assert.ok(html.includes(trecho), trecho);
  }
  for (const trecho of ['data-arquetipo=', 'aplicarArquetipoUI',
      'atualizarArquetiposUI', 'CL.setArchetype', 'CL.coverageMatrix', 'extra-aureola', 'CL.setExtras']) {
    assert.ok(app.includes(trecho), trecho);
  }
});
