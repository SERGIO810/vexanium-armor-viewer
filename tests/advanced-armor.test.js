'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/armor-core.js');
const A = require('../src/advanced-armor.js');

function hashBytes(data) {
  let h = 2166136261;
  for (const b of data) { h ^= b; h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}

test('presets volumétricos existem e geram modelo fora da silhueta vanilla', () => {
  assert.deepEqual(Object.keys(A.ADVANCED_PRESETS),
    ['simbionteParasita', 'evangelineMeka', 'titan', 'recon', 'paladinTech']);
  for (const preset of Object.keys(A.ADVANCED_PRESETS)) {
    const design = A.generateAdvancedArmor({ preset, seed: 'teste-' + preset });
    assert.ok(design.cuboids.length > 50, preset);
    assert.ok(design.bounds.size[0] > 16, preset + ' precisa passar da largura vanilla');
    assert.ok(design.bounds.size[1] > 32, preset + ' precisa passar da altura vanilla');
    assert.equal(design.atlas.width, 256);
    assert.equal(design.atlas.height, 256);
  }
});

test('design avançado é determinístico por semente e muda com outra semente', () => {
  const a = A.generateAdvancedArmor({ preset: 'evangelineMeka', seed: 'meka-1' });
  const b = A.generateAdvancedArmor({ preset: 'evangelineMeka', seed: 'meka-1' });
  const c = A.generateAdvancedArmor({ preset: 'evangelineMeka', seed: 'meka-2' });
  assert.deepEqual(a.cuboids, b.cuboids);
  assert.equal(hashBytes(a.atlas.data), hashBytes(b.atlas.data));
  assert.notEqual(hashBytes(a.atlas.data), hashBytes(c.atlas.data));
});

test('espessura altera dimensões reais das placas e dos limites', () => {
  const fina = A.generateAdvancedArmor({ thickness: 0.5, modules: [] });
  const grossa = A.generateAdvancedArmor({ thickness: 2.5, modules: [] });
  const peitoFino = fina.cuboids.find(c => c.id === 'chest_shell');
  const peitoGrosso = grossa.cuboids.find(c => c.id === 'chest_shell');
  assert.ok(peitoGrosso.size[0] > peitoFino.size[0]);
  assert.ok(peitoGrosso.size[2] > peitoFino.size[2]);
  assert.ok(grossa.bounds.size[0] > fina.bounds.size[0]);
  assert.equal(A.clampThickness(99), 2.5, 'teto de espessura calibrado');
  assert.equal(A.clampThickness(-2), 0.5);
});

test('módulos ligam e desligam cuboides fora do escopo vanilla', () => {
  const sem = A.generateAdvancedArmor({ line: 'ciborgue', modules: [] });
  const robo = ['pauldrons', 'jetpack', 'core', 'antennae', 'visor',
    'gauntlets', 'kneePads', 'reinforcedBoots', 'backFins'];
  const com = A.generateAdvancedArmor({ line: 'ciborgue', modules: robo });
  assert.equal(sem.cuboids.some(c => c.module), false);
  for (const modulo of robo) {
    assert.ok(com.cuboids.some(c => c.module === modulo), modulo);
  }
  // Módulo de outra classe é rejeitado, não aplicado.
  const estrangeiro = A.generateAdvancedArmor({
    line: 'samurai', modules: ['visor', 'antennae', 'core', 'jetpack'] });
  assert.deepEqual(estrangeiro.rejectedModules,
    ['visor', 'antennae', 'core', 'jetpack']);
  assert.equal(estrangeiro.cuboids.some(c => c.module), false);
  assert.ok(com.cuboids.length > sem.cuboids.length + 30);
  assert.ok(com.bounds.min[2] < -8, 'jetpack precisa sair para trás da silhueta');
  assert.ok(com.bounds.max[1] > 36, 'antenas precisam sair acima da cabeça');
});

test('UV de todos os cuboides fica dentro do atlas 256×256', () => {
  const design = A.generateAdvancedArmor({ preset: 'titan', thickness: 2.5 });
  for (const cuboid of design.cuboids) {
    const fp = A.uvFootprint(cuboid.size);
    assert.ok(cuboid.uv[0] >= 0 && cuboid.uv[1] >= 0, cuboid.id);
    assert.ok(cuboid.uv[0] + fp.width <= 256, cuboid.id);
    assert.ok(cuboid.uv[1] + fp.height <= 256, cuboid.id);
    for (const rect of Object.values(A.faceRects(cuboid))) {
      assert.ok(rect.x >= 0 && rect.y >= 0, cuboid.id);
      assert.ok(rect.x + rect.w <= 256 && rect.y + rect.h <= 256, cuboid.id);
    }
  }
});

test('render volumétrico muda entre frente, costas e 3/4', () => {
  const design = A.generateAdvancedArmor({ preset: 'evangelineMeka', seed: 'render' });
  const frente = A.renderAdvanced(design, { width: 180, height: 210, yaw: 0, pitch: 0.12 });
  const costas = A.renderAdvanced(design, { width: 180, height: 210, yaw: Math.PI, pitch: 0.12 });
  const tresQuartos = A.renderAdvanced(design, { width: 180, height: 210, yaw: -0.65, pitch: 0.18 });
  assert.notEqual(hashBytes(frente.data), hashBytes(costas.data));
  assert.notEqual(hashBytes(frente.data), hashBytes(tresQuartos.data));
  const cores = new Set();
  for (let i = 0; i < frente.data.length; i += 4) {
    cores.add(frente.data[i] + ',' + frente.data[i + 1] + ',' + frente.data[i + 2]);
  }
  assert.ok(cores.size > 20, 'render precisa ter placas, sombras e acentos');
});

test('simulação vanilla continua 64×32 e respeita máscaras', () => {
  const design = A.generateAdvancedArmor({ preset: 'evangelineMeka', seed: 'vanilla' });
  const vanilla = A.generateVanillaSimulation({ design });
  assert.equal(vanilla.width, 64);
  assert.equal(vanilla.height, 32);
  assert.equal(vanilla.layer1.length, 64 * 32 * 4);
  assert.equal(vanilla.layer2.length, 64 * 32 * 4);
  for (const [layer, dados] of [[1, vanilla.layer1], [2, vanilla.layer2]]) {
    const mask = C.usedMask(layer);
    for (let i = 0; i < 64 * 32; i++) {
      if (!mask[i]) assert.equal(dados[i * 4 + 3], 0, 'fora da máscara precisa ficar transparente');
    }
  }
  assert.match(vanilla.meta.simulation, /geometria real exige modelo customizado/);
});

test('exportações Blockbench, Bedrock, GeckoLib e receita parseiam e são coerentes', () => {
  const design = A.generateAdvancedArmor({ preset: 'paladinTech', seed: 'exportar' });

  const bbmodel = JSON.parse(JSON.stringify(A.exportBlockbench(design, 'atlas.png')));
  assert.equal(bbmodel.meta.model_format, 'generic');
  assert.equal(bbmodel.elements.length, design.cuboids.length);
  assert.equal(bbmodel.resolution.width, 256);
  assert.equal(bbmodel.textures[0].name, 'atlas.png');
  assert.ok(bbmodel.outliner.length >= 5);
  for (const element of bbmodel.elements) {
    assert.equal(element.type, 'cube');
    assert.ok(element.to[0] > element.from[0]);
    for (const face of Object.values(element.faces)) {
      assert.ok(face.uv[0] >= 0 && face.uv[1] >= 0);
      assert.ok(face.uv[2] <= 256 && face.uv[3] <= 256);
    }
  }

  for (const geo of [A.exportBedrockGeometry(design), A.exportGeckoLibGeometry(design)]) {
    const parsed = JSON.parse(JSON.stringify(geo));
    const geometry = parsed['minecraft:geometry'][0];
    assert.equal(parsed.format_version, '1.12.0');
    assert.equal(geometry.description.texture_width, 256);
    const cubes = geometry.bones.flatMap(bone => bone.cubes || []);
    assert.equal(cubes.length, design.cuboids.length);
    for (const cube of cubes) {
      assert.equal(cube.origin.length, 3);
      assert.equal(cube.size.length, 3);
      assert.ok(cube.uv[0] >= 0 && cube.uv[1] >= 0);
    }
  }
  assert.match(A.exportGeckoLibGeometry(design)['minecraft:geometry'][0].description.identifier,
    /geckolib/);

  const receita = JSON.parse(JSON.stringify(design.recipe));
  assert.equal(receita.preset, 'paladinTech');
  assert.equal(receita.seed, 'exportar');
  assert.ok(receita.modules.includes('pauldrons'));
  assert.match(receita.note, /não cria esta geometria/);
});
