'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/armor-core.js');

test('dimensões nativas: layers 64×32 e ícones 16×16', () => {
  const a = C.generateArmor({ preset: 'asj', seed: 'dimensoes' });
  assert.equal(a.width, 64);
  assert.equal(a.height, 32);
  assert.equal(a.layer1.length, 64 * 32 * 4);
  assert.equal(a.layer2.length, 64 * 32 * 4);
  for (const icon of Object.values(a.icons)) {
    assert.equal(icon.width, 16);
    assert.equal(icon.height, 16);
    assert.equal(icon.data.length, 16 * 16 * 4);
  }
});

test('determinismo por semente e variação com outra semente', () => {
  const a = C.generateArmor({ preset: 'diamante', seed: 'mesma' });
  const b = C.generateArmor({ preset: 'diamante', seed: 'mesma' });
  const c = C.generateArmor({ preset: 'diamante', seed: 'outra' });
  assert.deepEqual([...a.layer1], [...b.layer1]);
  assert.deepEqual([...a.layer2], [...b.layer2]);
  assert.notDeepEqual([...a.layer1], [...c.layer1]);
});

test('todas as faces UV dentro dos limites 64×32 e sem sobreposição', () => {
  const ocupados = new Set();
  for (const f of C.ALL_FACES) {
    assert.ok(f.x >= 0 && f.y >= 0, f.label);
    assert.ok(f.x + f.w <= 64 && f.y + f.h <= 32, f.label);
    for (let y = f.y; y < f.y + f.h; y++) {
      for (let x = f.x; x < f.x + f.w; x++) {
        const chave = x + ',' + y;
        assert.ok(!ocupados.has(chave), 'sobreposição em ' + chave + ' (' + f.label + ')');
        ocupados.add(chave);
      }
    }
  }
  // 5 caixas × 6 faces, incluindo topo/base/lados/frente/trás.
  assert.equal(C.ALL_FACES.length, 30);
  for (const box of Object.keys(C.BOXES)) {
    assert.deepEqual(
      C.facesFor(box).map(f => f.face).sort(),
      ['back', 'bottom', 'front', 'left', 'right', 'top']);
  }
});

test('máscaras: layer 1 sem calça, layer 2 sem capacete/peitoral', () => {
  const a = C.generateArmor({ preset: 'ferro', seed: 'mascaras' });
  const alpha = (dados, x, y) => dados[(y * 64 + x) * 4 + 3];
  // Frente do capacete (8,8) só existe na layer 1.
  assert.equal(alpha(a.layer1, 8, 8), 255);
  assert.equal(alpha(a.layer2, 8, 8), 0);
  // Frente da perna, linha da calça (4,20): layer 2 sim, layer 1 não.
  assert.equal(alpha(a.layer2, 4, 20), 255);
  assert.equal(alpha(a.layer1, 4, 20), 0);
  // Frente da perna, linha da bota (4,28): layer 1 sim.
  assert.equal(alpha(a.layer1, 4, 28), 255);
  // Nenhum pixel fora da máscara da própria layer.
  for (const [dados, layer] of [[a.layer1, 1], [a.layer2, 2]]) {
    const mask = C.usedMask(layer);
    for (let i = 0; i < 64 * 32; i++) {
      if (!mask[i]) assert.equal(dados[i * 4 + 3], 0, 'pixel fora da máscara na layer ' + layer);
    }
  }
});

test('quantização limita paleta e respeita a máscara UV', () => {
  const referencia = new Uint8ClampedArray(64 * 32 * 4);
  for (let i = 0; i < 64 * 32; i++) {
    referencia[i * 4] = (i * 37) % 256;
    referencia[i * 4 + 1] = (i * 91) % 256;
    referencia[i * 4 + 2] = (i * 53) % 256;
    referencia[i * 4 + 3] = 255;
  }
  const { data, palette } = C.quantizeReference(referencia, 1, 8);
  assert.ok(palette.length <= 8);
  assert.ok(C.countColors(data) <= 8);
  const mask = C.usedMask(1);
  for (let i = 0; i < 64 * 32; i++) {
    if (!mask[i]) assert.equal(data[i * 4 + 3], 0);
  }
  assert.throws(() => C.quantizeReference(new Uint8ClampedArray(10), 1, 8), /64×32/);
});

test('ícones têm desenho (não são transparentes nem chapados)', () => {
  const a = C.generateArmor({ preset: 'asj', seed: 'icones' });
  for (const [nome, icon] of Object.entries(a.icons)) {
    const opacos = [...icon.data].filter((_, i) => i % 4 === 3 && icon.data[i] > 0).length;
    assert.ok(opacos > 40, nome + ' com poucos pixels: ' + opacos);
    assert.ok(C.countColors(icon.data) >= 3, nome + ' chapado demais');
  }
});

test('plano de exportação: nomes e caminhos do pacote Java', () => {
  const p = C.exportPlan('Armadura Evangeline!');
  assert.equal(p.slug, 'armadura_evangeline');
  assert.match(p.layer1, /_layer_1_64x32\.png$/);
  assert.match(p.layer2, /_layer_2_64x32\.png$/);
  for (const nome of Object.values(p.icons)) assert.match(nome, /_16x16\.png$/);
  assert.ok(p.packEntries.includes('pack.mcmeta'));
  assert.ok(p.packEntries.some(e => e.includes('entity/equipment/humanoid/')));
  assert.ok(p.packEntries.some(e => e.includes('models/armor/')));
});

test('ZIP store: assinatura, entradas e CRC conferem', () => {
  const zip = C.createZipStore([
    { name: 'pack.mcmeta', data: '{"pack":{}}' },
    { name: 'a/b.png', data: new Uint8Array([137, 80, 78, 71]) }
  ]);
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  assert.equal(view.getUint32(0, true), 0x04034b50); // local file header
  // End of central directory é o último registro (22 bytes).
  const end = zip.length - 22;
  assert.equal(view.getUint32(end, true), 0x06054b50);
  assert.equal(view.getUint16(end + 10, true), 2); // total de entradas
  assert.equal(C.crc32(new TextEncoder().encode('123456789')), 0xCBF43926);
});

test('presets clássicos e ASJ NET existem com cores válidas', () => {
  for (const chave of ['asj', 'diamante', 'ferro', 'ouro', 'netherita', 'couro']) {
    const p = C.PRESETS[chave];
    assert.ok(p, chave);
    for (const cor of [p.primary, p.secondary, p.accent]) assert.doesNotThrow(() => C.hexToRgb(cor));
    const a = C.generateArmor({ preset: chave, seed: 'preset-' + chave });
    assert.ok(C.countColors(a.layer1) >= 4, chave);
  }
});
