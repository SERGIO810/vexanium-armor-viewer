'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/armor-core.js');
const M = require('../src/model3d.js');

function corHex(rgba) {
  return '#' + rgba.slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join('');
}
function contarCor(render, hex) {
  const [r, g, b] = C.hexToRgb(hex);
  let total = 0;
  for (let i = 0; i < render.data.length; i += 4) {
    if (render.data[i] === r && render.data[i + 1] === g && render.data[i + 2] === b) total++;
  }
  return total;
}
function renderDiagnostico(view, extra) {
  const d = M.diagnosticTextures();
  return M.renderModel({
    layer1: d.layer1, layer2: d.layer2, width: 240, height: 280,
    yaw: view.yaw, pitch: view.pitch, shade: false, ...(extra || {})
  });
}

test('geometria do modelo pronto: caixas, posições e inflate das layers', () => {
  const porId = Object.fromEntries(M.MODEL_PARTS.map(p => [p.id, p]));
  // Corpo base nas proporções do humanoid: pernas 12, tronco 12, cabeça 8.
  assert.deepEqual(porId.baseHead.center, [0, 28, 0]);
  assert.deepEqual(porId.baseBody.size, [8, 12, 4]);
  assert.deepEqual(porId.baseRightArm.center, [-6, 18, 0]);
  assert.deepEqual(porId.baseLeftArm.center, [6, 18, 0]);
  assert.deepEqual(porId.baseRightLeg.center, [-2, 6, 0]);
  assert.deepEqual(porId.baseLeftLeg.center, [2, 6, 0]);
  // Inflate da armadura: layer 1 = 1, externo do capacete = 1,5, layer 2 = 0,5.
  assert.equal(porId.helmet.inflate, 1);
  assert.equal(porId.helmetOverlay.inflate, 1.5);
  assert.equal(porId.chestplateBody.inflate, 1);
  assert.equal(porId.rightArm.inflate, 1);
  assert.equal(porId.rightBoot.inflate, 1);
  assert.equal(porId.leggingsBody.inflate, 0.5);
  assert.equal(porId.leggingsRightLeg.inflate, 0.5);
  // Caixa renderizada cresce o inflate para cada lado.
  assert.deepEqual(M.partBounds(porId.helmet).size, [10, 10, 10]);
  assert.deepEqual(M.partBounds(porId.leggingsBody).size, [9, 13, 5]);
  assert.deepEqual(M.partBounds(porId.chestplateBody).size, [10, 14, 6]);
  // Layer 2 fica estritamente dentro da layer 1 onde as duas existem.
  const dentro = (a, b) => {
    const A = M.partBounds(a), B = M.partBounds(b);
    return A.min.every((v, i) => v > B.min[i]) && A.max.every((v, i) => v < B.max[i]);
  };
  assert.ok(dentro(porId.leggingsBody, porId.chestplateBody));
  assert.ok(dentro(porId.leggingsRightLeg, porId.rightBoot));
  assert.ok(dentro(porId.helmet, porId.helmetOverlay));
});

test('correspondência face geométrica → retângulo UV, com mirror nos membros esquerdos', () => {
  const faces = M.buildFaces();
  const achar = (part, face) => faces.find(f => f.part === part && f.face === face);
  // Peças sem mirror: face geométrica lê a face UV de mesmo nome.
  for (const part of ['helmet', 'chestplateBody', 'rightArm', 'rightBoot', 'leggingsBody']) {
    for (const face of ['front', 'back', 'right', 'left', 'top', 'bottom']) {
      const f = achar(part, face);
      assert.equal(f.uvFace, face, part + ' ' + face);
      assert.equal(f.flipU, false, part + ' ' + face);
    }
  }
  // Membros esquerdos reutilizam a UV do direito com mirror:
  // laterais trocam de retângulo e todas as faces invertem o u.
  for (const part of ['leftArm', 'leftBoot', 'leggingsLeftLeg']) {
    assert.equal(achar(part, 'left').uvFace, 'right', part + ' left');
    assert.equal(achar(part, 'right').uvFace, 'left', part + ' right');
    for (const face of ['front', 'back', 'right', 'left', 'top', 'bottom']) {
      assert.equal(achar(part, face).flipU, true, part + ' ' + face);
    }
  }
  // Todos os retângulos UV dentro da textura 64×32 e na layer certa.
  for (const f of faces) {
    if (f.layer === 0) { assert.equal(f.rect, null); continue; }
    assert.ok(f.rect.x >= 0 && f.rect.y >= 0, f.part + ' ' + f.face);
    assert.ok(f.rect.x + f.rect.w <= 64 && f.rect.y + f.rect.h <= 32, f.part + ' ' + f.face);
  }
  assert.equal(achar('leggingsBody', 'front').layer, 2);
  assert.equal(achar('chestplateBody', 'front').layer, 1);
  assert.deepEqual(
    (({ x, y, w, h }) => [x, y, w, h])(achar('helmet', 'front').rect), [8, 8, 8, 8]);
  assert.deepEqual(
    (({ x, y, w, h }) => [x, y, w, h])(achar('helmetOverlay', 'front').rect), [40, 8, 8, 8]);
});

test('fixture diagnóstica: cores únicas por caixa/face e marcadores de canto', () => {
  const cores = Object.values(M.DIAGNOSTIC_COLORS).flatMap(f => Object.values(f));
  assert.equal(new Set(cores).size, cores.length, 'cor diagnóstica repetida');
  const d = M.diagnosticTextures();
  // Frente do peitoral (body/front) é azul; marcadores nos cantos.
  const frente = C.facesFor('body').find(f => f.face === 'front');
  assert.equal(corHex(C.getPixel(d.layer1, frente.x + 2, frente.y + 2)), '#0000ff');
  assert.equal(corHex(C.getPixel(d.layer1, frente.x, frente.y)), '#123456');
  assert.equal(corHex(C.getPixel(d.layer1, frente.x + frente.w - 1, frente.y)), '#fedcba');
  assert.equal(corHex(C.getPixel(d.layer1, frente.x, frente.y + frente.h - 1)), '#abcdef');
  assert.equal(corHex(C.getPixel(d.layer1, frente.x + frente.w - 1, frente.y + frente.h - 1)), '#654321');
  // A mesma caixa existe nas duas layers sem se confundir.
  assert.equal(corHex(C.getPixel(d.layer2, frente.x + 2, frente.y + 2)), '#0000ff');
});

test('batimento frente/costas: cada face UV cai na face 3D certa', () => {
  const frente = renderDiagnostico(M.VIEWS.frente);
  // Frente: externo do capacete (verde), peitoral (azul), braços (magenta), botas (branco).
  assert.ok(contarCor(frente, M.DIAGNOSTIC_COLORS.headOverlay.front) > 1000);
  assert.ok(contarCor(frente, M.DIAGNOSTIC_COLORS.body.front) > 1000);
  assert.ok(contarCor(frente, M.DIAGNOSTIC_COLORS.arm.front) > 1000);
  assert.ok(contarCor(frente, M.DIAGNOSTIC_COLORS.leg.front) > 1000);
  // Nenhuma cor de costas vaza para a vista de frente.
  assert.equal(contarCor(frente, M.DIAGNOSTIC_COLORS.body.back), 0);
  assert.equal(contarCor(frente, M.DIAGNOSTIC_COLORS.arm.back), 0);
  assert.equal(contarCor(frente, M.DIAGNOSTIC_COLORS.headOverlay.back), 0);

  const costas = renderDiagnostico(M.VIEWS.costas);
  assert.ok(contarCor(costas, M.DIAGNOSTIC_COLORS.headOverlay.back) > 1000);
  assert.ok(contarCor(costas, M.DIAGNOSTIC_COLORS.body.back) > 1000);
  assert.ok(contarCor(costas, M.DIAGNOSTIC_COLORS.arm.back) > 1000);
  assert.ok(contarCor(costas, M.DIAGNOSTIC_COLORS.leg.back) > 1000);
  assert.equal(contarCor(costas, M.DIAGNOSTIC_COLORS.body.front), 0);
  assert.equal(contarCor(costas, M.DIAGNOSTIC_COLORS.arm.front), 0);
});

test('batimento laterais: direita e esquerda do personagem sem troca de lado', () => {
  const direita = renderDiagnostico(M.VIEWS.direita);
  // Vista do lado direito: faces "right" do capacete externo.
  assert.ok(contarCor(direita, M.DIAGNOSTIC_COLORS.headOverlay.right) > 1000);
  assert.equal(contarCor(direita, M.DIAGNOSTIC_COLORS.headOverlay.left), 0);
  // Braço/bota direitos mostram a face right da UV.
  assert.ok(contarCor(direita, M.DIAGNOSTIC_COLORS.arm.right) > 500);
  assert.ok(contarCor(direita, M.DIAGNOSTIC_COLORS.leg.right) > 500);

  const esquerda = renderDiagnostico(M.VIEWS.esquerda);
  assert.ok(contarCor(esquerda, M.DIAGNOSTIC_COLORS.headOverlay.left) > 1000);
  assert.equal(contarCor(esquerda, M.DIAGNOSTIC_COLORS.headOverlay.right), 0);
  // Membro esquerdo com mirror: a face externa lê o retângulo "right"
  // da UV do membro direito — mesma cor diagnóstica, como no jogo.
  assert.ok(contarCor(esquerda, M.DIAGNOSTIC_COLORS.arm.right) > 500);
  assert.ok(contarCor(esquerda, M.DIAGNOSTIC_COLORS.leg.right) > 500);
});

test('batimento topo e 3/4: topo do capacete e mistura frente/lateral', () => {
  const topo = renderDiagnostico(M.VIEWS.topo);
  assert.ok(contarCor(topo, M.DIAGNOSTIC_COLORS.headOverlay.top) > 1000);
  const tres = renderDiagnostico(M.VIEWS.tresQuartos);
  assert.ok(contarCor(tres, M.DIAGNOSTIC_COLORS.body.front) > 500);
  assert.ok(contarCor(tres, M.DIAGNOSTIC_COLORS.headOverlay.left) > 200);
  assert.equal(contarCor(tres, M.DIAGNOSTIC_COLORS.body.back), 0);
});

test('layer trocada não passa: layer 2 sozinha mostra cinto/calça, layer 1 cobre', () => {
  const d = M.diagnosticTextures();
  const vazia = C.blankLayer();
  const soLayer2 = M.renderModel({
    layer1: vazia, layer2: d.layer2, width: 240, height: 280,
    yaw: 0, pitch: 0.12, shade: false
  });
  // Sem layer 1, frente do tronco/perna da layer 2 aparece.
  assert.ok(contarCor(soLayer2, M.DIAGNOSTIC_COLORS.body.front) > 500);
  assert.ok(contarCor(soLayer2, M.DIAGNOSTIC_COLORS.leg.front) > 500);
  // E nada de capacete/braço (só existem na layer 1).
  assert.equal(contarCor(soLayer2, M.DIAGNOSTIC_COLORS.headOverlay.front), 0);
  assert.equal(contarCor(soLayer2, M.DIAGNOSTIC_COLORS.arm.front), 0);
});

test('modelo atualiza quando a textura muda (gerar/editar/importar)', () => {
  const a = C.generateArmor({ preset: 'asj', seed: 'modelo-3d' });
  const antes = M.renderModel({
    layer1: a.layer1, layer2: a.layer2, width: 240, height: 280,
    yaw: 0, pitch: 0.12, shade: false
  });
  // Pinta a frente inteira do peitoral de vermelho puro.
  const frente = C.facesFor('body').find(f => f.face === 'front');
  for (let y = 0; y < frente.h; y++) {
    for (let x = 0; x < frente.w; x++) C.setPixel(a.layer1, frente.x + x, frente.y + y, '#ff0000');
  }
  const depois = M.renderModel({
    layer1: a.layer1, layer2: a.layer2, width: 240, height: 280,
    yaw: 0, pitch: 0.12, shade: false
  });
  assert.equal(contarCor(antes, '#ff0000'), 0);
  assert.ok(contarCor(depois, '#ff0000') > 1000);
  // Zoom e giro mudam o render sem quebrar dimensões.
  const zoom = M.renderModel({
    layer1: a.layer1, layer2: a.layer2, width: 240, height: 280,
    yaw: 0.7, pitch: 0.3, zoom: 1.6, shade: false
  });
  assert.equal(zoom.data.length, 240 * 280 * 4);
  assert.ok(contarCor(zoom, '#ff0000') > 200);
});
