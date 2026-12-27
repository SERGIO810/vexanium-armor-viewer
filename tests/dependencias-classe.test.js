'use strict';
/*
 * Biblioteca de dependências por classe: cada ícone/opção pertence a
 * uma classe. Rolar o Samurai nunca adiciona viseira/antena/núcleo de
 * robô; a capa de cada classe vem da biblioteca dela.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const CL = require('../src/classes-cape.js');
const ST = require('../src/studio.js');
const A = require('../src/advanced-armor.js');

function estado(line, seed) {
  return CL.createDesignState(ST.LINES[line].classId, seed || 'dep-1',
    null, ST.taxonomyForLine(line));
}

test('catálogo particionado: nenhum item sem dono, ids únicos por classe', () => {
  const vistos = new Map();
  for (const line of ST.CHARACTERS) {
    const items = CL.libraryForLine(line);
    assert.ok(items.length >= 4, line + ' precisa de biblioteca própria');
    for (const item of items) {
      assert.ok(item.id.includes(':'), item.id + ' sem dono no id');
      assert.equal(CL.validateModuleForClass(line, item.id).ok, true, item.id);
      if (vistos.has(item.id)) {
        assert.equal(vistos.get(item.id), line,
          item.id + ' aparece em duas classes');
      }
      vistos.set(item.id, line);
    }
    // Capa é dependência da própria classe.
    assert.ok(items.some(item => item.kind === 'capa'),
      line + ' sem capa na própria biblioteca');
  }
  // Samurai não tem viseira/antena/núcleo; Robô tem.
  const samurai = CL.libraryForLine('samurai').map(i => i.id);
  assert.ok(!samurai.some(id => /viseira|antena|nucleo|jetpack/.test(id)));
  assert.ok(CL.libraryForLine('ciborgue').some(i => i.id === 'robo:viseira'));
  assert.ok(CL.libraryForLine('ciborgue').some(i => i.id === 'robo:antenas'));
});

test('100 rolagens por classe sem módulo de outra classe', () => {
  for (const line of ST.CHARACTERS) {
    let state = estado(line, 'dep-' + line);
    const biblioteca = new Set(CL.libraryForLine(line).map(i => i.id));
    const relevoPermitido = A.reliefAllowedForLine(line);
    const assinaturas = new Set();
    for (let i = 0; i < 100; i++) {
      const resultado = CL.rollLibrary(state);
      state = resultado.state;
      assinaturas.add(resultado.selected.join(','));
      for (const id of resultado.selected) {
        assert.ok(biblioteca.has(id), line + ' rolou estrangeiro ' + id);
      }
      const design = CL.resolveDesign(state);
      for (const relief of design.modules) {
        assert.ok(relevoPermitido.has(relief),
          line + ' relevo estrangeiro ' + relief);
      }
      assert.deepEqual(design.librarySelected, resultado.selected);
    }
    assert.ok(assinaturas.size > 10,
      line + ' rolagem sem variedade: ' + assinaturas.size);
  }
});

test('rolar partes do Samurai nunca traz viseira/antena/núcleo no volumétrico', () => {
  let state = estado('samurai', 'dep-samurai-rolar');
  for (let i = 0; i < 12; i++) {
    state = CL.rollLibrary(CL.rollAll(state).state).state;
    const design = A.generateAdvancedArmor({
      preset: 'evangelineMeka',
      // Pedido estrangeiro explícito (preset/UI antiga): deve cair fora.
      modules: ['visor', 'antennae', 'core', 'jetpack', 'pauldrons'],
      classState: state
    });
    for (const estrangeiro of ['visor', 'antennae', 'core', 'jetpack']) {
      assert.ok(design.rejectedModules.includes(estrangeiro),
        estrangeiro + ' não foi rejeitado');
      assert.equal(design.cuboids.some(c => c.module === estrangeiro), false,
        estrangeiro + ' vazou para o Samurai');
    }
    assert.ok(design.recipe.bibliotecaSelecionada
      .every(id => id.startsWith('samurai:')));
  }
});

test('validação rejeita módulo estrangeiro com motivo e não aplica', () => {
  const state = estado('samurai');
  const resultado = CL.setLibraryItem(state, 'robo:viseira', true);
  assert.equal(resultado.changed, false);
  assert.match(resultado.motivo, /biblioteca de ciborgue/);
  assert.ok(!resultado.state.library.selected.includes('robo:viseira'));
  const ok = CL.setLibraryItem(state, 'samurai:estandarte', true);
  assert.equal(ok.changed, true);
  assert.ok(ok.state.library.selected.includes('samurai:estandarte'));
  // Seleção estrangeira vinda de snapshot antigo é descartada e relatada.
  const norm = CL.normalizeLibrary('samurai',
    ['samurai:sode', 'robo:antenas', 'mago:capa-longa']);
  assert.deepEqual(norm.selected, ['samurai:sode']);
  assert.deepEqual(norm.rejected, ['robo:antenas', 'mago:capa-longa']);
});

test('capa e extras obedecem à biblioteca da classe', () => {
  let samurai = estado('samurai');
  assert.equal(CL.resolveDesign(samurai).cape.enabled, true);
  samurai = CL.setLibraryItem(samurai, 'samurai:capa-campanha', false).state;
  assert.equal(CL.resolveDesign(samurai).cape.enabled, false);
  samurai = CL.setCape(samurai, { enabled: true });
  assert.ok(samurai.library.selected.includes('samurai:capa-campanha'));

  let sacerdote = estado('sagrado');
  assert.equal(CL.resolveDesign(sacerdote).extras.halo, true);
  sacerdote = CL.setLibraryItem(sacerdote, 'sacerdote:aureola', false).state;
  assert.equal(CL.resolveDesign(sacerdote).extras.halo, false);
  assert.equal(CL.resolveDesign(sacerdote).extras.asas, true);
});

test('UI só lista a biblioteca ativa (sem lista global de módulos)', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(!app.includes('data-modulo'), 'UI ainda lista módulo global');
  assert.ok(app.includes('data-biblioteca'), 'UI sem ícones da biblioteca');
  assert.ok(app.includes('atualizarBibliotecaUI'));
  assert.ok(app.includes('design.library.map'));
  assert.ok(html.includes('id="biblioteca-titulo"'));
  assert.ok(html.includes('id="btn-rolar-biblioteca"'));
  assert.ok(html.includes('id="capa-titulo"'));
});
