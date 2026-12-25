'use strict';
/*
 * Escala e layout: o modelo clássico é o gabarito confirmado por Sergio
 * e não pode mudar; só o volumétrico/Meka foi recalibrado para vestir o
 * mesmo Steve. A página segue o fluxo único 1–5.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../src/model3d.js');
const A = require('../src/advanced-armor.js');
const SC = require('../src/minecraft-scale.js');

const raiz = path.join(__dirname, '..');
const ler = rel => fs.readFileSync(path.join(raiz, rel), 'utf8');
const perto = (a, b) => Math.abs(a - b) < 1e-9;

test('clássico preservado: corpo vanilla e inflate da armadura intactos', () => {
  const parte = id => M.MODEL_PARTS.find(p => p.id === id);
  assert.deepEqual(parte('baseHead').size, [8, 8, 8]);
  assert.deepEqual(parte('baseBody').size, [8, 12, 4]);
  assert.deepEqual(parte('baseRightArm').size, [4, 12, 4]);
  assert.deepEqual(parte('baseLeftLeg').size, [4, 12, 4]);
  assert.equal(parte('helmet').inflate, 1);
  assert.equal(parte('helmetOverlay').inflate, 1.5);
  assert.equal(parte('leggingsBody').inflate, 0.5);
  const base = SC.boundsOf(M.MODEL_PARTS.filter(p => p.layer === 0), M.partBounds);
  assert.deepEqual(base.size, [16, 32, 8], 'Steve: 16 px ombro a ombro, 32 px de altura');
  assert.deepEqual(base.min, [-8, 0, -4], 'pés no chão (y=0)');
  const armadura = SC.boundsOf(M.MODEL_PARTS, M.partBounds);
  assert.deepEqual(armadura.size, SC.VANILLA_ARMOR.size);
  assert.equal(armadura.max[1], 33.5, 'topo do capacete clássico');
});

test('volumétrico padrão veste o mesmo Steve, dentro do limite declarado', () => {
  for (const preset of Object.keys(A.ADVANCED_PRESETS)) {
    const design = A.generateAdvancedArmor({ preset, seed: 'escala-' + preset });
    assert.ok(perto(design.bounds.min[1], 0), preset + ': pés no chão, como o clássico');
    assert.equal(design.recipe.scale.withinDeclaredLimit, true,
      preset + ' fora do limite: ' + design.bounds.size.join('×'));
    const limite = SC.ADVANCED_LIMITS[preset].size;
    design.bounds.size.forEach((v, i) =>
      assert.ok(v <= limite[i] + 1e-9, preset + ' eixo ' + i));
    // Nada de personagem gigante: altura total abaixo de 2,5 blocos de textura.
    assert.ok(design.bounds.size[1] < 40, preset + ' alto demais');
    assert.ok(design.bounds.size[0] < 24.5, preset + ' largo demais');
  }
});

test('sem módulos, o casco fica a poucos px da silhueta clássica', () => {
  const design = A.generateAdvancedArmor({ preset: 'evangelineMeka', modules: [] });
  assert.ok(design.bounds.size[0] <= 19, 'largura sem módulos: ' + design.bounds.size[0]);
  assert.ok(design.bounds.max[1] <= 34, 'topo sem módulos: ' + design.bounds.max[1]);
  assert.equal(design.recipe.scale.withinDeclaredLimit, true);
  const over = SC.overflowVsVanilla(design.bounds);
  assert.ok(over.width <= 1 && over.top <= 0.5, 'extra do casco precisa ser pequeno e medido');
});

test('módulos aumentam só onde devem e o excesso é medido', () => {
  const sem = A.generateAdvancedArmor({ modules: [] });
  const antenas = A.generateAdvancedArmor({ modules: ['antennae'] });
  assert.ok(antenas.bounds.max[1] > sem.bounds.max[1], 'antena sobe acima do capacete');
  assert.ok(antenas.bounds.max[1] < 38.5, 'antena não pode virar torre');
  assert.ok(perto(antenas.bounds.size[0], sem.bounds.size[0]), 'antena não alarga o corpo');
  const jetpack = A.generateAdvancedArmor({ modules: ['jetpack'] });
  assert.ok(jetpack.bounds.min[2] < sem.bounds.min[2], 'jetpack sai para trás');
  assert.ok(jetpack.bounds.min[2] > -9, 'jetpack contido atrás das costas');
  const over = SC.overflowVsVanilla(jetpack.bounds);
  assert.ok(over.back > 0, 'excesso para trás precisa ser medido');
  assert.equal(SC.formatSize([16, 32, 8]), '16×32×8 px (1,00×2,00×0,50 blocos)');
});

test('clássica e volumétrica usam a mesma câmera (mesmo tamanho de corpo)', () => {
  assert.equal(M.frameScale(360, 500, 1), SC.frameScale(360, 500, 1));
  assert.deepEqual(M.FRAME, SC.FRAME);
  // Zoom multiplica igual dos dois lados, sem achatar/esticar.
  assert.equal(SC.frameScale(360, 500, 2), SC.frameScale(360, 500, 1) * 2);
  const fonteAvancada = ler('src/advanced-armor.js');
  assert.ok(fonteAvancada.includes('SC.frameScale(width, height, zoom)'),
    'render volumétrico precisa usar a câmera compartilhada');
});

test('exportações usam as mesmas dimensões calibradas do design', () => {
  const design = A.generateAdvancedArmor({ preset: 'simbionteParasita', seed: 'export-escala' });
  const bb = A.exportBlockbench(design);
  const bbBounds = SC.boundsOf(bb.elements, e => ({ min: e.from, max: e.to }));
  bbBounds.size.forEach((v, i) => assert.ok(perto(v, design.bounds.size[i]), 'bbmodel eixo ' + i));
  for (const geo of [A.exportBedrockGeometry(design), A.exportGeckoLibGeometry(design)]) {
    const cubes = geo['minecraft:geometry'][0].bones.flatMap(b => b.cubes || []);
    const geoBounds = SC.boundsOf(cubes, c => ({
      min: c.origin,
      max: c.origin.map((v, i) => v + c.size[i])
    }));
    geoBounds.size.forEach((v, i) => assert.ok(perto(v, design.bounds.size[i]), 'geo eixo ' + i));
  }
  assert.equal(design.recipe.scale.withinDeclaredLimit, true);
  assert.ok(design.recipe.scale.note.includes('clássico preservado'));
});

test('layout em fluxo único 1–5, sem ids duplicados nem botão repetido', () => {
  const html = ler('index.html');
  const ordem = ['secao-gerar', 'secao-modelo', 'secao-avancado', 'secao-editor', 'secao-exportar']
    .map(id => html.indexOf('id="' + id + '"'));
  assert.ok(ordem.every(i => i >= 0), 'todas as seções existem');
  assert.deepEqual(ordem, [...ordem].sort((a, b) => a - b), 'seções na ordem 1–5');
  for (const ancora of ['#secao-gerar', '#secao-modelo', '#secao-avancado', '#secao-editor', '#secao-exportar']) {
    assert.ok(html.includes('href="' + ancora + '"'), 'nav com ' + ancora);
  }
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'ids duplicados: ' +
    ids.filter((id, i) => ids.indexOf(id) !== i));
  assert.ok(!html.includes('id="btn-pack"'), 'botão de pacote duplicado no topo foi removido');
  // Exportações agrupadas na seção 5, depois do editor.
  const secaoExportar = html.indexOf('id="secao-exportar"');
  for (const id of ['exp-layer1', 'exp-pack', 'exp-atlas', 'exp-blockbench', 'exp-bedrock', 'exp-geckolib']) {
    assert.ok(html.indexOf('id="' + id + '"') > secaoExportar, id + ' na seção Exportar');
  }
  // Medidor de escala dentro do design avançado.
  const avancado = html.indexOf('id="secao-avancado"');
  const editor = html.indexOf('id="secao-editor"');
  for (const id of ['medidor-escala', 'escala-leitura', 'escala-aviso', 'mostrar-gabarito']) {
    const pos = html.indexOf('id="' + id + '"');
    assert.ok(pos > avancado && pos < editor, id + ' na seção 3');
  }
  // Canvases de modelo com a mesma proporção (sem distorcer o corpo).
  const canvases = [...html.matchAll(/<canvas id="(modelo-3d|comparacao-atual|comparacao-referencia|avancado-classica|avancado-modelo|medidor-escala)" width="(\d+)" height="(\d+)"/g)];
  assert.equal(canvases.length, 6);
  for (const [, id, w, h] of canvases) assert.equal(w + 'x' + h, '360x500', id);
  // Scripts na ordem de dependência, incluindo a escala antes dos modelos.
  assert.ok(html.indexOf('src/minecraft-scale.js') < html.indexOf('src/model3d.js'));
  assert.ok(html.indexOf('src/minecraft-scale.js') < html.indexOf('src/advanced-armor.js'));
});

test('CSS responsivo: uma coluna no celular e sem rolagem horizontal da página', () => {
  const css = ler('styles.css');
  assert.ok(css.includes('overflow-x: clip'));
  assert.ok(css.includes('@media (max-width: 720px)'));
  assert.ok(css.includes('aspect-ratio: 18 / 25'));
  assert.ok(css.includes(':focus-visible'));
  assert.ok(css.includes('prefers-reduced-motion'));
});
