'use strict';
/*
 * Auditoria pedida pelo Sergio (2026-12-26): a fábrica modela só
 * ARMADURA vestível. Arma/item (katana, kunai, machado, cajado) é
 * item do jogo e não entra no modelo nem nas bibliotecas. Samurai
 * nunca ganha viseira robótica; rolar capacete muda de verdade.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const CL = require('../src/classes-cape.js');
const ST = require('../src/studio.js');
const C = require('../src/armor-core.js');
const A = require('../src/advanced-armor.js');

const raiz = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(raiz, 'src/app.js'), 'utf8');
const ARMAS = ['katanaCostas', 'kunaiShuriken', 'machadoCostas',
  'cajadoSagrado', 'cajadoArcano'];

function estado(line, patch) {
  return CL.createDesignState(ST.LINES[line].classId, 'auditoria', null,
    ST.taxonomyForLine(line, patch || {}));
}
function pintar(design) {
  const base = C.generateArmor({ preset: 'asj', style: design.style,
    seed: 'auditoria', primary: design.colors.primary,
    secondary: design.colors.secondary, accent: design.colors.accent,
    visual: { theme: design.theme, outline: 18, cleanliness: 85 } });
  return CL.paintClassLayers(base, design);
}
function diffPx(a, b) {
  let diff = 0;
  for (let k = 0; k < a.length; k += 4) {
    if (a[k] !== b[k] || a[k + 1] !== b[k + 1] ||
        a[k + 2] !== b[k + 2] || a[k + 3] !== b[k + 3]) diff++;
  }
  return diff;
}

test('nenhuma arma/item em catálogo, biblioteca, pool ou arquétipo', () => {
  for (const parte of Object.keys(CL.PARTS)) {
    for (const arma of ARMAS) {
      assert.equal(CL.PART_VARIANTS[parte][arma], undefined,
        parte + '/' + arma + ' fora do catálogo');
    }
  }
  for (const [line, items] of Object.entries(CL.CLASS_LIBRARIES)) {
    for (const item of items) {
      assert.ok(!/katana|kunai|shuriken|machado|cajado|espada/i
        .test(item.id + ' ' + item.label), line + '/' + item.id);
    }
  }
  for (const line of ST.CHARACTERS) {
    for (const a of CL.archetypesForLine(line)) {
      for (const parte of Object.keys(CL.PARTS)) {
        assert.ok(!ARMAS.includes(a.variants[parte]),
          [line, a.id, parte].join('/'));
      }
    }
    // Arma é rejeitada em qualquer classe, com motivo.
    for (const arma of ARMAS) {
      const r = CL.validateVariantForClass(line, 'acessorio', arma);
      assert.equal(r.ok, false, line + '/' + arma);
      assert.match(r.motivo, /arma\/item do jogo/);
    }
  }
  assert.throws(() => CL.registerVariant('acessorio', 'katanaCostas', {
    label: 'Katana', lines: ['samurai'], substyles: ['ronin'] }),
    /arma\/item/);
});

test('nenhum modelo (clássico ou volumétrico) carrega arma presa ao corpo', () => {
  for (const line of ST.CHARACTERS) {
    let state = estado(line);
    for (let i = 0; i < 30; i++) {
      state = CL.rollAll(state).state;
      const design = CL.resolveDesign(state);
      for (const parte of Object.keys(CL.PARTS)) {
        assert.ok(!ARMAS.includes(design.parts[parte].variant),
          [line, parte, design.parts[parte].variant].join('/'));
      }
      const adv = A.generateAdvancedArmor({ preset: 'evangelineMeka',
        modules: design.modules, classState: state,
        primary: design.colors.primary, secondary: design.colors.secondary,
        accent: design.colors.accent, seed: 'auditoria' });
      assert.ok(!adv.cuboids.some(c =>
        /katana|wakizashi|kunai|shuriken|axe|staff/.test(c.id)),
        line + ' sem cuboide de arma');
    }
  }
});

test('samurai: capacete só kabuto, visor só olhos/menpo/oni, nunca viseira', () => {
  let state = estado('samurai');
  const capacetes = new Set(['kabuto', 'kabutoOni', 'kabutoMaedate']);
  const visores = new Set(['olhosSeparados', 'menpoDourado', 'mascaraOni']);
  for (let i = 0; i < 60; i++) {
    state = CL.rollPart(state, 'capacete').state;
    state = CL.rollPart(state, 'visor').state;
    state = CL.rollAll(state).state;
    const design = CL.resolveDesign(state);
    assert.ok(capacetes.has(design.parts.capacete.variant),
      'capacete ' + design.parts.capacete.variant);
    assert.ok(visores.has(design.parts.visor.variant),
      'visor ' + design.parts.visor.variant);
    const adv = A.generateAdvancedArmor({ preset: 'evangelineMeka',
      modules: ['visor', 'antennae', 'core', 'jetpack'],
      classState: state, seed: 'auditoria' });
    assert.ok(!adv.cuboids.some(c =>
      /^visor_(brow|glass|guard)/.test(c.id)),
      'sem cuboide de viseira robótica');
    assert.ok(adv.rejectedModules.includes('visor'));
  }
  // Viseira luminosa só Robô/Evangeline.
  for (const line of ST.CHARACTERS) {
    const pool = CL.uniqueEligibleEntries(estado(line), 'visor')
      .map(e => e.variant);
    if (!['ciborgue', 'evangeline'].includes(line)) {
      assert.ok(!pool.includes('faixaUnica'), line + ' sem faixa luminosa');
      assert.ok(!pool.includes('viseiraAngular'), line + ' sem viseira angular');
    }
  }
});

test('rolar capacete do samurai muda estado e pixels de verdade', () => {
  let state = estado('samurai');
  let anterior = pintar(CL.resolveDesign(state));
  let varianteAnterior = CL.resolveDesign(state).parts.capacete.variant;
  for (let i = 0; i < 8; i++) {
    const resultado = CL.rollPart(state, 'capacete');
    assert.ok(resultado.rolled);
    assert.notEqual(resultado.to, varianteAnterior);
    state = resultado.state;
    const pintado = pintar(CL.resolveDesign(state));
    const diff = diffPx(pintado.layer1, anterior.layer1) +
      diffPx(pintado.layer2, anterior.layer2);
    assert.ok(diff >= 40,
      'rolagem ' + i + ' mudou ' + diff + ' px (mínimo visível 40)');
    anterior = pintado;
    varianteAnterior = resultado.to;
  }
  // Fiação da interface: clique em rolar chama rolarParteUI, que
  // grava o estado e redesenha via gerar() na hora.
  assert.match(app, /data-rolar.*addEventListener\('click'/s);
  assert.match(app, /function rolarParteUI[\s\S]*?CL\.rollPart[\s\S]*?gerar\(\)/);
  assert.match(app, /btn-rolar-tudo.*addEventListener\('click'/s);
});

test('snapshot antigo com arma/viseira não volta ao restaurar', () => {
  const antigo = JSON.parse(JSON.stringify(estado('samurai')));
  antigo.parts.capacete.variant = 'viseira';
  antigo.parts.visor.variant = 'faixaUnica';
  antigo.parts.acessorio.variant = 'katanaCostas';
  antigo.parts.acessorio.counter = 3;
  const design = CL.resolveDesign(CL.normalizeState(antigo));
  assert.ok(['kabuto', 'kabutoOni', 'kabutoMaedate']
    .includes(design.parts.capacete.variant));
  assert.ok(['olhosSeparados', 'menpoDourado', 'mascaraOni']
    .includes(design.parts.visor.variant));
  assert.ok(!ARMAS.includes(design.parts.acessorio.variant));
  assert.match(app, /CL\.normalizeState\(\s*JSON\.parse/);
});

test('versão visível na página para confirmar a versão nova', () => {
  assert.match(html, /id="versao-fabrica">versão 2026-12-27/);
  assert.match(html, /sem arma no modelo/);
});
