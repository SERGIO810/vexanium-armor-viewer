'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const C = require('../src/armor-core.js');
const R = require('../src/reference-models.js');
const M = require('../src/model3d.js');

const sha256 = dados => crypto.createHash('sha256').update(Buffer.from(dados)).digest('hex');
const mascara = dados => [...dados].filter((_, i) => i % 4 === 3).map(a => (a >= 24 ? 1 : 0));

test('modelo Evangeline embutido reconstrói exatamente os PNGs-fonte 64×32', () => {
  const modelo = R.decodeReferenceModel('evangeline');
  assert.equal(modelo.label, 'Evangeline ASJ NET (modelo gerado)');
  assert.equal(modelo.width, 64);
  assert.equal(modelo.height, 32);
  assert.equal(modelo.layer1.length, 64 * 32 * 4);
  assert.equal(modelo.layer2.length, 64 * 32 * 4);
  // SHA-256 dos bytes RGBA de evangeline_layer_1.png / evangeline_layer_2.png.
  assert.equal(sha256(modelo.layer1),
    '1b719989fd6cc294fabeb06e30c0656ca34aeff47557e6575bbc2f9dbf817d82');
  assert.equal(sha256(modelo.layer2),
    '8d4d2446ef4f860260a3f768c62be18e52fdaea28f2323ad8b239307f8a58292');
  assert.equal(R.REFERENCE_MODELS.evangeline.layers[0].sha256, sha256(modelo.layer1));
  assert.equal(R.REFERENCE_MODELS.evangeline.layers[1].sha256, sha256(modelo.layer2));
  // Decodificar de novo não compartilha buffer com a primeira cópia.
  const outra = R.decodeReferenceModel('evangeline');
  outra.layer1[0] = 99;
  assert.notEqual(modelo.layer1[0], 99);
});

test('upload de layer de referência: só aceita exatamente 64×32', () => {
  assert.deepEqual(C.validateLayerDimensions(64, 32), { ok: true, width: 64, height: 32 });
  for (const [w, h] of [[64, 64], [128, 64], [32, 32], [63, 32], [64, 31]]) {
    const v = C.validateLayerDimensions(w, h);
    assert.equal(v.ok, false, `${w}×${h}`);
    assert.match(v.error, /exatamente 64×32/);
  }
  assert.doesNotThrow(() => C.validateLayerPixels(C.blankLayer()));
  assert.throws(() => C.validateLayerPixels(new Uint8ClampedArray(10)), /64×32/);
});

test('visualizar referência não altera a armadura editável nem a base', () => {
  const atual = C.generateArmor({ preset: 'ferro', seed: 'editavel' });
  const antes1 = [...atual.layer1];
  const antes2 = [...atual.layer2];
  const ref = R.decodeReferenceModel('evangeline');
  const refAntes = sha256(ref.layer1) + sha256(ref.layer2);
  // Renderizar/comparar é leitura pura dos dois lados.
  M.renderModel({ layer1: atual.layer1, layer2: atual.layer2, width: 180, height: 210, yaw: 0.4 });
  M.renderModel({ layer1: ref.layer1, layer2: ref.layer2, width: 180, height: 210, yaw: 0.4 });
  C.diffLayers(atual.layer1, ref.layer1);
  C.diffLayers(atual.layer2, ref.layer2);
  assert.deepEqual([...atual.layer1], antes1);
  assert.deepEqual([...atual.layer2], antes2);
  assert.equal(sha256(ref.layer1) + sha256(ref.layer2), refAntes);
});

test('gerar a partir da base preserva máscara/estrutura e é determinístico', () => {
  const base = R.decodeReferenceModel('evangeline');
  const baseAntes = sha256(base.layer1) + sha256(base.layer2);
  const opts = {
    preset: 'ametista', primary: '#8b5cf6', secondary: '#4c1d95',
    accent: '#e9d5ff', style: 'runas', seed: 'filha-1', fidelity: 0.72
  };
  const a = C.deriveFromBase(base, opts);
  const b = C.deriveFromBase(base, opts);
  const c = C.deriveFromBase(base, { ...opts, seed: 'filha-2' });
  // Bases iguais: mesma silhueta/máscara nas duas layers.
  assert.deepEqual(mascara(a.layer1), mascara(base.layer1));
  assert.deepEqual(mascara(a.layer2), mascara(base.layer2));
  // Determinismo por semente; outra semente varia sem quebrar a máscara.
  assert.deepEqual([...a.layer1], [...b.layer1]);
  assert.deepEqual([...a.layer2], [...b.layer2]);
  assert.notDeepEqual([...a.layer1], [...c.layer1]);
  assert.deepEqual(mascara(c.layer1), mascara(base.layer1));
  // A base permanece intacta e o derivado é um conjunto novo/exportável.
  assert.equal(sha256(base.layer1) + sha256(base.layer2), baseAntes);
  assert.notDeepEqual([...a.layer1], [...base.layer1]);
  assert.equal(a.meta.derivedFrom, 'Evangeline ASJ NET (modelo gerado)');
  for (const icon of Object.values(a.icons)) assert.equal(icon.data.length, 16 * 16 * 4);
  // Fidelidade maior fica mais perto da base que fidelidade zero.
  const fiel = C.deriveFromBase(base, { ...opts, fidelity: 1 });
  const livre = C.deriveFromBase(base, { ...opts, fidelity: 0 });
  const dist = dados => {
    let soma = 0;
    for (let i = 0; i < dados.length; i++) soma += Math.abs(dados[i] - base.layer1[i]);
    return soma;
  };
  assert.ok(dist(fiel.layer1) < dist(livre.layer1));
  assert.throws(() => C.deriveFromBase(null, opts), /base/);
  assert.throws(() => C.deriveFromBase({ layer1: new Uint8ClampedArray(4), layer2: base.layer2 }, opts), /64×32/);
});

test('diferença entre layers conta pixels e marca magenta', () => {
  const ref = R.decodeReferenceModel('evangeline');
  const igual = C.diffLayers(ref.layer1, ref.layer1.slice());
  assert.equal(igual.different, 0);
  assert.equal(igual.percentDifferent, 0);
  const alterada = ref.layer1.slice();
  alterada[0] = 255; alterada[3] = 255; // pixel fora da silhueta vira diferença
  const diff = C.diffLayers(ref.layer1, alterada);
  assert.equal(diff.different, 1);
  assert.deepEqual([...diff.data.slice(0, 4)], [255, 0, 255, 255]);
  assert.ok(diff.opaqueA > 500 && diff.opaqueB === diff.opaqueA + 1);
});

test('comparação sincronizada: mesmo ângulo/zoom, modelos distintos', () => {
  const atual = C.generateArmor({ preset: 'diamante', seed: 'comparar' });
  const ref = R.decodeReferenceModel('evangeline');
  const vista = { width: 240, height: 280, yaw: -0.65, pitch: 0.18, zoom: 1.2 };
  const renderAtual = M.renderModel({ layer1: atual.layer1, layer2: atual.layer2, ...vista });
  const renderRef = M.renderModel({ layer1: ref.layer1, layer2: ref.layer2, ...vista });
  const renderRef2 = M.renderModel({ layer1: ref.layer1, layer2: ref.layer2, ...vista });
  // Mesma vista + mesmas texturas = mesmo render (sincronia determinística).
  assert.deepEqual([...renderRef.data], [...renderRef2.data]);
  // Modelos diferentes na mesma vista não renderizam igual.
  assert.notDeepEqual([...renderAtual.data], [...renderRef.data]);
  // Girar a vista muda os dois renders (o ângulo é compartilhado).
  const girado = M.renderModel({
    layer1: ref.layer1, layer2: ref.layer2, ...vista, yaw: vista.yaw + Math.PI
  });
  assert.notDeepEqual([...girado.data], [...renderRef.data]);
});
