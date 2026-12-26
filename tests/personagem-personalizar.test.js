'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const CL = require('../src/classes-cape.js');
const ST = require('../src/studio.js');

const raiz = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(raiz, 'src/app.js'), 'utf8');

function estadoPersonagem(line, patch) {
  return CL.createDesignState(ST.LINES[line].classId, 'teste-personagem', null,
    ST.taxonomyForLine(line, patch || {}));
}

test('elenco principal + extras, cada um com acessórios coerentes', () => {
  assert.deepEqual(ST.CHARACTERS.map(l => ST.LINES[l].label),
    ['Samurai', 'Ninja', 'Robô', 'Bárbaro', 'Sacerdote', 'Mago',
     'Evangeline / ASJ', 'Simbionte']);
  const esperado = {
    samurai: ['Katana nas costas', 'Kabuto'],
    ninja: ['Kunai/shuriken', 'Cachecol', 'Máscara'],
    ciborgue: ['Mochila jetpack', 'Antenas', 'Núcleo'],
    darkMedieval: ['Machado nas costas', 'Pele no ombro', 'Chifres'],
    sagrado: ['Cajado sagrado', 'Halo'],
    arcanoAlmas: ['Cajado arcano', 'Chapéu de mago', 'Runas']
  };
  for (const [line, acessorios] of Object.entries(esperado)) {
    const card = ST.characterCard(line);
    for (const item of acessorios) {
      assert.ok(card.accessories.includes(item), line + ' tem ' + item);
    }
    assert.ok(card.palette.length >= 3 && card.tags.length >= 3);
    assert.ok(!card.substyles.includes('livre'), line + ' sem Livre/Misturar');
  }
});

test('selecionar abre o modelo padrão próprio de cada personagem', () => {
  const padrao = {
    samurai: ['kabuto', 'katanaCostas'],
    ninja: ['mascara', 'kunaiShuriken'],
    ciborgue: ['viseira', 'mochilaJetpack'],
    darkMedieval: ['cabeloLongo', 'machadoCostas'],
    sagrado: ['cabeloGrisalho', 'cajadoSagrado'],
    arcanoAlmas: ['capuz', 'cajadoArcano'],
    evangeline: ['viseira', 'sensor'],
    simbionte: ['chifres', 'lanterna']
  };
  for (const line of ST.CHARACTERS) {
    const design = CL.resolveDesign(estadoPersonagem(line));
    assert.equal(design.parts.capacete.variant, padrao[line][0], line + ' capacete padrão');
    assert.equal(design.parts.acessorio.variant, padrao[line][1], line + ' acessório padrão');
    for (const parte of Object.keys(CL.PARTS)) {
      assert.ok(CL.isVariantCompatible(parte, design.parts[parte].variant, design.taxonomy),
        line + '/' + parte + ' padrão dentro do escopo');
      assert.equal(design.parts[parte].origin.line, line);
    }
  }
});

test('100 rolagens por personagem nunca trazem variante de outro', () => {
  const assinaturas = {
    katanaCostas: 'samurai', kunaiShuriken: 'ninja', cachecol: 'ninja',
    mochilaJetpack: 'ciborgue', machadoCostas: 'darkMedieval',
    peleOmbro: 'darkMedieval', cajadoSagrado: 'sagrado',
    cajadoArcano: 'arcanoAlmas', kabuto: 'samurai', chapeuMago: 'arcanoAlmas'
  };
  for (const line of ST.CHARACTERS) {
    // Mesmo pedindo mistura: Livre, secundário e efeito de fora são ignorados.
    let state = estadoPersonagem(line, {
      substyle: 'livre', creativity: 100,
      secondaryLine: 'sagrado', secondaryWeight: 80
    });
    assert.equal(state.taxonomy.secondaryLine, null, line + ' sem secundário');
    assert.notEqual(state.taxonomy.substyle, 'livre');
    const partes = Object.keys(CL.PARTS);
    for (let i = 0; i < 100; i++) {
      const parte = partes[i % partes.length];
      state = CL.setPartTheme(state, parte, 'sagrado');
      const resultado = CL.rollPart(state, parte);
      assert.ok(resultado.rolled, line + '/' + parte);
      state = resultado.state;
      const tags = CL.variantTags(parte, resultado.to);
      assert.ok(tags.lines.includes(line),
        line + '/' + parte + ' rolou ' + resultado.to + ' de ' + tags.lines.join(','));
      assert.equal(resultado.origin.line, line);
      if (assinaturas[resultado.to]) {
        assert.equal(assinaturas[resultado.to], line,
          'assinatura ' + resultado.to + ' só no dono');
      }
      assert.notEqual(resultado.to, resultado.from, 'nunca repete a atual');
    }
  }
});

test('todo subestilo/efeito do personagem tem repertório só dele; setas obedecem', () => {
  for (const line of ST.CHARACTERS) {
    for (const substyle of ST.compatibleSubstyles(line)) {
      for (const effect of ST.LINES[line].effects) {
        const tax = ST.normalizeTaxonomy({ line, substyle, effect, creativity: 100 });
        assert.equal(tax.substyle, substyle);
        assert.equal(tax.effect, effect);
        for (const parte of Object.keys(CL.PARTS)) {
          const entries = CL.uniqueEligibleEntries(
            estadoPersonagem(line, { substyle, effect, creativity: 100 }), parte);
          assert.ok(entries.length >= 2, [line, substyle, effect, parte].join('/'));
          for (const entry of entries) {
            assert.ok(CL.isVariantCompatible(parte, entry.variant, tax),
              [line, substyle, effect, parte, entry.variant].join('/'));
            assert.equal(entry.origin.line, line);
          }
        }
      }
    }
    // Setas ciclam só dentro do escopo e respeitam trava.
    let state = estadoPersonagem(line);
    for (let i = 0; i < 12; i++) {
      const passo = CL.stepPart(state, 'acessorio', 1);
      assert.ok(passo.stepped);
      assert.ok(CL.variantTags('acessorio', passo.to).lines.includes(line));
      state = passo.state;
    }
    const travado = CL.setLock(state, 'acessorio', true);
    assert.equal(CL.stepPart(travado, 'acessorio', 1).stepped, false);
    assert.equal(CL.rollPart(travado, 'acessorio').rolled, false);
  }
  // Miniatura de outro personagem é recusada.
  const ninja = estadoPersonagem('ninja');
  assert.equal(CL.setVariant(ninja, 'acessorio', 'katanaCostas').changed, false);
  assert.equal(CL.setVariant(ninja, 'acessorio', 'cajadoSagrado').changed, false);
  assert.equal(CL.setVariant(ninja, 'acessorio', 'cachecol').changed, true);
  // Efeito fora do escopo volta ao padrão do personagem.
  assert.equal(ST.normalizeTaxonomy({ line: 'ninja', effect: 'sagrado' }).effect, 'nenhum');
  assert.equal(ST.normalizeTaxonomy({ line: 'ciborgue', effect: 'alma' }).effect, 'tecnologico');
});

test('fluxo escolha → personalizar → voltar, slots e conjuntos nomeados', () => {
  let flow = ST.createGameFlow('ninja');
  assert.equal(flow.screen, 'personagem');
  flow = ST.enterCustomization(flow);
  assert.deepEqual(flow, { screen: 'personalizar', selectedLine: 'ninja' });
  flow = ST.backToCharacterSelect(flow);
  assert.equal(flow.screen, 'personagem');
  flow = ST.selectCharacter(flow, 'samurai');
  assert.equal(flow.selectedLine, 'samurai');
  // Trocar de personagem preserva o salvo de cada um.
  let slots = ST.createCharacterSlots();
  slots = ST.storeCharacterSlot(slots, 'ninja', { acessorio: 'cachecol' });
  slots = ST.storeCharacterSlot(slots, 'samurai', { acessorio: 'katanaCostas' });
  assert.equal(ST.readCharacterSlot(slots, 'ninja').acessorio, 'cachecol');
  assert.equal(ST.readCharacterSlot(slots, 'samurai').acessorio, 'katanaCostas');
  let sets = ST.saveNamedSet({}, 'Ninja furtivo', { line: 'ninja' });
  assert.equal(sets['Ninja furtivo'].line, 'ninja');
  sets = ST.removeNamedSet(sets, 'Ninja furtivo');
  assert.deepEqual(sets, {});
});

test('interface: cartas, personalizar, categorias com setas/miniaturas e atalhos', () => {
  for (const trecho of ['id="personagens-grade"', 'id="btn-personalizar"',
      'id="btn-voltar-personagem"', 'data-aba-personalizar="partes"',
      'data-aba-personalizar="estilo"', 'data-aba-area="efeitos"',
      'data-aba-area="mao-livre"', 'data-aba-area="exportar"',
      'id="conjuntos-salvos"', 'Escopo fechado']) {
    assert.ok(html.includes(trecho), trecho);
  }
  for (const trecho of ['data-personagem=', 'data-anterior=', 'data-proxima=',
      'data-miniaturas=', 'desenharPersonagens', 'selecionarPersonagem',
      'passoParteUI', 'escolherVarianteUI', "e.key === 'ArrowRight'",
      "e.key === 'r'", "e.key === 'l'", 'vexanium-conjuntos',
      'guardarPersonagemAtual', 'ST.CHARACTERS']) {
    assert.ok(app.includes(trecho), trecho);
  }
});
