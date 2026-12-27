'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../src/armor-core.js');
const A = require('../src/advanced-armor.js');
const FX = require('../src/clean-effects.js');

function hashBytes(data) {
  let h = 2166136261;
  for (const byte of data) { h ^= byte; h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}

test('padrão limpo reduz ruído/transições no clássico e no volumétrico', () => {
  const classicoLimpo = C.generateArmor({ preset: 'asj', seed: 'limpo-1' });
  const classicoAntes = C.generateArmor({
    preset: 'asj', seed: 'limpo-1',
    visual: { outline: 100, cleanliness: 0, legacy: true }
  });
  assert.equal(classicoLimpo.meta.visual.outline, 18);
  assert.equal(classicoLimpo.meta.visual.cleanliness, 85);
  assert.ok(
    FX.visualTransitions(classicoLimpo.layer1, 64, 32).transitions <
    FX.visualTransitions(classicoAntes.layer1, 64, 32).transitions,
    'clássico limpo precisa ter menos transições que o estilo poluído');

  const limpo = A.generateAdvancedArmor({ preset: 'evangelineMeka', seed: 'limpo-1' });
  const antes = A.generateAdvancedArmor({
    preset: 'evangelineMeka', seed: 'limpo-1',
    visual: { outline: 100, cleanliness: 0, legacy: true }
  });
  assert.deepEqual(limpo.bounds.size, antes.bounds.size, 'limpeza não muda a escala');
  assert.ok(
    FX.visualTransitions(limpo.atlas.data, 256, 256).transitions <
    FX.visualTransitions(antes.atlas.data, 256, 256).transitions,
    'atlas limpo precisa ter menos transições que o atlas poluído');
});

test('controle de contorno altera bordas sem redesenhar o miolo', () => {
  const sem = C.generateArmor({
    preset: 'asj', seed: 'contorno-1',
    visual: { outline: 0, cleanliness: 100 }
  });
  const forte = C.generateArmor({
    preset: 'asj', seed: 'contorno-1',
    visual: { outline: 100, cleanliness: 100 }
  });
  assert.notEqual(hashBytes(sem.layer1), hashBytes(forte.layer1));
  // Centro da frente do peitoral (ponto focal) não é borda: permanece.
  const face = C.facesFor('body').find(f => f.face === 'front');
  const centro = (face.y + 4) * 64 + face.x + 3;
  assert.deepEqual(
    [...sem.layer1.slice(centro * 4, centro * 4 + 4)],
    [...forte.layer1.slice(centro * 4, centro * 4 + 4)]);
});

test('temas mudam só emissivo/pontos focais do atlas', () => {
  const design = A.generateAdvancedArmor({ preset: 'evangelineMeka', seed: 'tema-1' });
  const tech = FX.applyEffectToAtlas(design, 0.1, { theme: 'tecnologico', intensity: 1 });
  const flame = FX.applyEffectToAtlas(design, 0.1, { theme: 'flamejante', intensity: 1 });
  const magic = FX.applyEffectToAtlas(design, 0.1, { theme: 'magico', intensity: 1 });
  assert.notEqual(hashBytes(tech.data), hashBytes(flame.data));
  assert.notEqual(hashBytes(flame.data), hashBytes(magic.data));
  for (let i = 0; i < design.atlas.glowMask.length; i++) {
    if (design.atlas.glowMask[i]) continue;
    assert.deepEqual(
      [...tech.data.slice(i * 4, i * 4 + 4)],
      [...design.atlas.data.slice(i * 4, i * 4 + 4)],
      'pixel fora do foco não pode mudar com o tema');
  }
  const emissivo = FX.emissiveAtlas(design, 0.1, { theme: 'flamejante' });
  for (let i = 0; i < emissivo.glowMask.length; i++) {
    if (!emissivo.glowMask[i]) assert.equal(emissivo.data[i * 4 + 3], 0);
  }
});

test('frames, partículas e receita registram tema/limpeza/contorno', () => {
  const design = A.generateAdvancedArmor({
    preset: 'evangelineMeka', seed: 'receita-limpa',
    visual: { theme: 'flamejante', outline: 12, cleanliness: 90, intensity: 1.2, speed: 1.5 }
  });
  const frames = FX.effectFramesAtlas(design, Object.assign({}, design.visual, { frames: 8 }));
  assert.equal(frames.frames, 8);
  assert.equal(frames.height, 256 * 8);
  assert.notEqual(
    hashBytes(frames.data.slice(0, 256 * 256 * 4)),
    hashBytes(frames.data.slice(256 * 256 * 4, 256 * 256 * 8)));
  const particulas = JSON.parse(JSON.stringify(FX.particleConfig(design.visual, 'armor')));
  assert.equal(particulas.theme, 'flamejante');
  assert.ok(particulas.particles.ratePerSecond > 0);
  assert.match(particulas.note, /mod\/add-on/);
  const receita = JSON.parse(JSON.stringify(design.recipe));
  assert.equal(receita.visual.theme, 'flamejante');
  assert.equal(receita.visual.outline, 12);
  assert.equal(receita.visual.cleanliness, 90);
  const meta = FX.animationMetadata(Object.assign({}, design.visual, { frames: 8 }));
  assert.equal(meta.mcmeta.animation.frames.length, 8);
  assert.match(meta.note, /preview/);
});

test('espada flamejante e cajado mágico são limpos, determinísticos e animáveis', () => {
  for (const [kind, theme] of [['sword', 'flamejante'], ['staff', 'magico']]) {
    const a = FX.generateItem(kind, { seed: 'item-1' });
    const b = FX.generateItem(kind, { seed: 'item-1' });
    assert.equal(a.width, 32);
    assert.equal(a.height, 32);
    assert.equal(a.theme, theme);
    assert.equal(hashBytes(a.data), hashBytes(b.data));
    assert.ok(a.glowMask.some(v => v >= 2), 'item precisa de ponto focal forte');
    const fase1 = FX.applyEffectToItem(a, 0.05, { intensity: 1 });
    const fase2 = FX.applyEffectToItem(a, 0.55, { intensity: 1 });
    assert.notEqual(hashBytes(fase1.data), hashBytes(fase2.data));
    for (let i = 0; i < a.glowMask.length; i++) {
      if (a.glowMask[i]) continue;
      assert.deepEqual(
        [...fase1.data.slice(i * 4, i * 4 + 4)],
        [...a.data.slice(i * 4, i * 4 + 4)],
        'animação do item só pode mudar o foco');
    }
    const frames = FX.effectFramesItem(a, { frames: 8, intensity: 1 });
    assert.equal(frames.height, 32 * 8);
    const emissivo = FX.emissiveItem(a, 0.1, { intensity: 1 });
    for (let i = 0; i < emissivo.glowMask.length; i++) {
      if (!emissivo.glowMask[i]) assert.equal(emissivo.data[i * 4 + 3], 0);
    }
  }
});

test('interface expõe controles limpos, vitrine de itens e exportações', () => {
  const raiz = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
  for (const id of [
    'tema-efeito', 'contorno', 'limpeza-visual', 'item-espada', 'item-cajado',
    'exp-espada', 'exp-espada-frames', 'exp-cajado', 'exp-cajado-frames'
  ]) {
    assert.ok(html.includes(`id="${id}"`), 'faltou #' + id);
  }
  assert.match(html, /Design limpo e efeito/);
  assert.match(html, /Itens animados limpos/);
  assert.ok(html.indexOf('src/clean-effects.js') < html.indexOf('src/app.js'));
});
