'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/armor-core.js');
const A = require('../src/advanced-armor.js');
const S = require('../src/symbiont-armor.js');

function hashBytes(data) {
  let h = 2166136261;
  for (const b of data) { h ^= b; h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}
function diffPixels(a, b, width) {
  const diff = [];
  for (let i = 0; i < width * (a.length / 4 / width); i++) {
    if (a[i * 4] !== b[i * 4] || a[i * 4 + 1] !== b[i * 4 + 1] ||
        a[i * 4 + 2] !== b[i * 4 + 2] || a[i * 4 + 3] !== b[i * 4 + 3]) {
      diff.push(i);
    }
  }
  return diff;
}

test('preset Simbionte Parasita em destaque no clássico e no volumétrico', () => {
  assert.equal(Object.keys(A.ADVANCED_PRESETS)[0], 'simbionteParasita');
  assert.match(A.ADVANCED_PRESETS.simbionteParasita.label, /Simbionte Parasita/);
  assert.match(C.PRESETS.simbionte.label, /Alma do Warden/);
  const design = A.generateAdvancedArmor({ preset: 'simbionteParasita', seed: 'simbionte-1' });
  assert.ok(design.cuboids.length > 120);
  assert.ok(design.bounds.size[0] > 20, 'tentáculos/ombreiras fora da silhueta');
  assert.ok(design.bounds.size[1] > 34, 'chifres acima do capacete');
  for (const modulo of ['maw', 'ribcage', 'tentacles', 'soulVeins', 'clawBoots', 'tornSkirts']) {
    assert.ok(design.cuboids.some(c => c.module === modulo), modulo);
    assert.ok(design.recipe.modules.includes(modulo), modulo);
  }
  assert.equal(design.recipe.effects.auraIntensity, 0.85);
  assert.match(design.recipe.animation, /não garante animar/);
});

test('layers clássicas do simbionte são 64×32, determinísticas e respeitam máscaras', () => {
  const a = S.generateSymbiontLayers({ seed: 'parasita-7', phase: 0.1 });
  const b = S.generateSymbiontLayers({ seed: 'parasita-7', phase: 0.1 });
  const c = S.generateSymbiontLayers({ seed: 'parasita-8', phase: 0.1 });
  assert.equal(hashBytes(a.layer1), hashBytes(b.layer1));
  assert.equal(hashBytes(a.layer2), hashBytes(b.layer2));
  assert.notEqual(hashBytes(a.layer1), hashBytes(c.layer1));
  assert.ok(a.glowPixels.length >= 50, 'núcleo, veias e olhos registrados');
  assert.ok(a.glowPixels.some(p => p.role === 'core'));
  assert.ok(a.glowPixels.some(p => p.role === 'eye'));
  assert.ok(a.glowPixels.some(p => p.role === 'vein'));
  for (const [layer, dados] of [[1, a.layer1], [2, a.layer2]]) {
    assert.equal(dados.length, 64 * 32 * 4);
    const mask = C.usedMask(layer);
    for (let i = 0; i < 64 * 32; i++) {
      if (!mask[i]) assert.equal(dados[i * 4 + 3], 0);
    }
  }
});

test('fases do pulso mudam só núcleo, veias e olhos — nunca a base inteira', () => {
  const ciano = S.generateSymbiontLayers({ seed: 'pulso', phase: 0.02 });
  const azul = S.generateSymbiontLayers({ seed: 'pulso', phase: 0.40 });
  const turquesa = S.generateSymbiontLayers({ seed: 'pulso', phase: 0.72 });
  assert.notEqual(S.pulseColor(0.02), S.pulseColor(0.40));
  assert.notEqual(S.pulseColor(0.40), S.pulseColor(0.72));
  for (const layer of [1, 2]) {
    const glow = new Set(ciano.glowPixels.filter(p => p.layer === layer)
      .map(p => p.y * 64 + p.x));
    const diff = diffPixels(
      layer === 1 ? ciano.layer1 : ciano.layer2,
      layer === 1 ? azul.layer1 : azul.layer2, 64);
    assert.ok(diff.length > 0, 'fase precisa mudar o brilho');
    for (const i of diff) assert.ok(glow.has(i), 'pixel fora do brilho mudou: ' + i);
  }
  // Emissivo clássico: só pixels de brilho, resto transparente.
  const emissivo = S.emissiveLayers(ciano);
  for (const [layer, dados] of [[1, emissivo.layer1], [2, emissivo.layer2]]) {
    const glow = new Set(ciano.glowPixels.filter(p => p.layer === layer)
      .map(p => p.y * 64 + p.x));
    for (let i = 0; i < 64 * 32; i++) {
      if (dados[i * 4 + 3] > 0) assert.ok(glow.has(i));
    }
  }
});

test('atlas do simbionte: UV válido, pulso só no glowMask e emissivo só com brilhos', () => {
  const design = A.generateAdvancedArmor({ preset: 'simbionteParasita', seed: 'atlas' });
  for (const cuboid of design.cuboids) {
    const fp = A.uvFootprint(cuboid.size);
    assert.ok(cuboid.uv[0] + fp.width <= 256, cuboid.id);
    assert.ok(cuboid.uv[1] + fp.height <= 256, cuboid.id);
  }
  const glowCount = design.atlas.glowMask.reduce((n, v) => n + (v > 0 ? 1 : 0), 0);
  assert.ok(glowCount > 500, 'núcleo/veias/olhos no atlas');
  const faseA = S.applyPulseToAtlas(design, 0.02, 1);
  const faseB = S.applyPulseToAtlas(design, 0.40, 1);
  const diff = diffPixels(faseA.data, faseB.data, 256);
  assert.ok(diff.length > 100);
  for (const i of diff) assert.ok(design.atlas.glowMask[i] > 0, 'pulso vazou para a base');
  const emissivo = S.emissiveAtlas(design, 0.1, 1);
  for (let i = 0; i < 256 * 256; i++) {
    if (emissivo.data[i * 4 + 3] > 0) assert.ok(design.atlas.glowMask[i] > 0);
  }
});

test('módulos simbiontes ligam e desligam', () => {
  const sem = A.generateAdvancedArmor({ preset: 'simbionteParasita', modules: [] });
  assert.equal(sem.cuboids.some(c => c.module), false);
  for (const modulo of ['maw', 'ribcage', 'tentacles', 'soulVeins', 'clawBoots', 'tornSkirts']) {
    const com = A.generateAdvancedArmor({ preset: 'simbionteParasita', modules: [modulo] });
    assert.ok(com.cuboids.some(c => c.module === modulo), modulo);
    assert.ok(com.cuboids.length > sem.cuboids.length, modulo);
  }
});

test('frames de pulso, mcmeta, flipbook e partículas parseiam com limites honestos', () => {
  const full = S.generateSymbiontArmor({ seed: 'frames' });
  const stripAtlas = S.pulseFramesAtlas(full.design, { frames: 8 });
  assert.equal(stripAtlas.width, 256);
  assert.equal(stripAtlas.height, 256 * 8);
  assert.equal(stripAtlas.data.length, 256 * 256 * 8 * 4);
  const stripLayers = S.pulseFramesLayers({ seed: 'frames', frames: 8 });
  assert.equal(stripLayers.layer1.height, 32 * 8);
  assert.equal(stripLayers.layer2.width, 64);
  const mcmeta = JSON.parse(JSON.stringify(S.animationMcmeta({ frames: 8, frametime: 4 })));
  assert.deepEqual(mcmeta.animation.frames, [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.equal(mcmeta.animation.interpolate, true);
  const flipbook = JSON.parse(JSON.stringify(S.flipbookMetadata({ frames: 8 })));
  assert.match(flipbook.note, /não garante animar/);
  const particulas = JSON.parse(JSON.stringify(full.particles));
  assert.ok(particulas.soulWisps.ratePerSecond > 0);
  assert.ok(particulas.blackAura.ratePerSecond > 0);
  assert.match(particulas.note, /não funcionam sozinhas/);
  assert.match(full.recipe.symbiont.reference, /nenhum pixel/);
});

test('exportações do simbionte e render com aura/almas funcionam', () => {
  const full = S.generateSymbiontArmor({ seed: 'exportar-simbionte' });
  const design = full.design;
  const bbmodel = JSON.parse(JSON.stringify(A.exportBlockbench(design, 'atlas.png')));
  assert.equal(bbmodel.elements.length, design.cuboids.length);
  assert.ok(bbmodel.elements.some(e => e.name.startsWith('tentacle_')));
  assert.ok(bbmodel.elements.some(e => e.name === 'soul_core_outer'));
  for (const geo of [A.exportBedrockGeometry(design), A.exportGeckoLibGeometry(design)]) {
    const cubes = geo['minecraft:geometry'][0].bones.flatMap(b => b.cubes || []);
    assert.equal(cubes.length, design.cuboids.length);
  }
  const semEfeitos = A.renderAdvanced(design, { width: 180, height: 210, yaw: 0 });
  const comEfeitos = A.renderAdvanced(design, {
    width: 180, height: 210, yaw: 0,
    effects: { time: 1.35, auraIntensity: 1, soulIntensity: 1 }
  });
  assert.notEqual(hashBytes(semEfeitos.data), hashBytes(comEfeitos.data),
    'aura negra e almas precisam aparecer no render');
  const faseCiano = A.renderAdvanced(
    Object.assign({}, design, { atlas: S.applyPulseToAtlas(design, 0.02, 1) }),
    { width: 180, height: 210, yaw: 0 });
  const faseAzul = A.renderAdvanced(
    Object.assign({}, design, { atlas: S.applyPulseToAtlas(design, 0.40, 1) }),
    { width: 180, height: 210, yaw: 0 });
  assert.notEqual(hashBytes(faseCiano.data), hashBytes(faseAzul.data),
    'fases do pulso precisam mudar o modelo');
});
