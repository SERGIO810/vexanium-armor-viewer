'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../src/armor-core.js');
const A = require('../src/advanced-armor.js');
const CL = require('../src/classes-cape.js');

function designDaClasse(classId, seed) {
  const def = CL.CLASSES[classId];
  const state = CL.createDesignState(classId, seed || 'classes-1');
  const design = A.generateAdvancedArmor({
    preset: 'evangelineMeka', classState: state, seed: seed || 'classes-1',
    modules: def.modules, thickness: def.thickness,
    primary: def.primary, secondary: def.secondary, accent: def.accent,
    style: def.style
  });
  return { def, state, design };
}

test('classes existem, são distintas, têm tags e são determinísticas', () => {
  const ids = Object.keys(CL.CLASSES);
  for (const esperado of ['magoArcano', 'chefeAbissal', 'ninja', 'morte',
    'ciborgue', 'paladino', 'evangeline']) {
    assert.ok(ids.includes(esperado), 'classe presente: ' + esperado);
  }
  const assinaturas = new Set();
  for (const id of ids) {
    const def = CL.CLASSES[id];
    assert.ok(def.tags.length >= 3, id + ' tem tags de classificação');
    assert.ok(def.materiais && def.peso && def.descricao, id + ' classifica material/peso');
    assert.ok(def.scaleLimit.length === 3, id + ' declara limite de escala');
    for (const parte of Object.keys(CL.PARTS)) {
      assert.ok(def.pool[parte].length >= 2, id + '/' + parte + ' tem repertório p/ rolar');
      for (const variante of def.pool[parte]) {
        assert.ok(CL.PART_VARIANTS[parte][variante], 'variante conhecida: ' + variante);
      }
    }
    const a = CL.resolveDesign(CL.createDesignState(id, 'classes-1'));
    const b = CL.resolveDesign(CL.createDesignState(id, 'classes-1'));
    assert.deepEqual(a.parts, b.parts, id + ' determinística por semente');
    assinaturas.add([def.primary, def.thickness, def.theme,
      Object.values(a.parts).map(p => p.variant).join(',')].join('|'));
  }
  assert.equal(assinaturas.size, ids.length, 'cada classe gera design distinto');
  assert.match(CL.INSPIRATION_NOTE, /nenhum modelo, textura ou asset de outro mod é copiado/);
  assert.match(CL.INSPIRATION_NOTE, /não há promessa de compatibilidade/);
});

test('cada classe padrão cabe no limite de escala declarado (com capa)', () => {
  for (const id of Object.keys(CL.CLASSES)) {
    const { design } = designDaClasse(id);
    assert.ok(design.classDesign, id + ' carrega o design da classe');
    assert.ok(design.recipe.scale.withinDeclaredLimit,
      id + ' dentro do limite: ' + design.bounds.size.join('×') +
      ' vs ' + design.classDesign.scaleLimit.join('×'));
    assert.ok(design.recipe.classe, id + ' receita registra a classe');
    assert.equal(design.recipe.classe.classe, id);
  }
});

test('capa liga/desliga, tem geometria, textura, glowmask e animação', () => {
  const { state, design } = designDaClasse('magoArcano');
  const cubosCapa = design.cuboids.filter(c => c.group === 'capa');
  assert.ok(cubosCapa.length >= 10, 'capa volumétrica em tiras');
  assert.ok(cubosCapa.every(c => c.part === 'capa'));

  const semCapa = CL.setCape(state, { enabled: false });
  const designSem = A.generateAdvancedArmor({
    preset: 'evangelineMeka', classState: semCapa, seed: 'classes-1',
    modules: CL.CLASSES.magoArcano.modules, thickness: 0.75,
    primary: '#4c1d95', secondary: '#1e1b4b', accent: '#a78bfa', style: 'runas'
  });
  assert.equal(designSem.cuboids.filter(c => c.group === 'capa').length, 0,
    'desligar a capa remove a geometria');
  assert.ok(designSem.bounds.size[2] < design.bounds.size[2],
    'sem capa a profundidade diminui');

  const resolvido = CL.resolveDesign(state);
  const textura = CL.capeTexture(resolvido);
  assert.equal(textura.width, 64);
  assert.equal(textura.height, 32);
  const opacos = textura.data.filter((v, i) => i % 4 === 3 && v > 0).length;
  assert.ok(opacos > 300, 'textura da capa desenhada');
  const glow = textura.glowMask.filter((v, i) => i % 4 === 3 && v > 0).length;
  assert.ok(glow > 0 && glow < opacos / 4, 'glowmask só do emblema');

  const geo = CL.capeGeometry(resolvido);
  assert.equal(geo['minecraft:geometry'][0].bones[0].name, 'capa');
  assert.ok(geo['minecraft:geometry'][0].bones[0].cubes.length >= 10);
  assert.doesNotThrow(() => JSON.parse(JSON.stringify(geo)));
  const anim = CL.capeAnimation(resolvido, 1);
  assert.ok(anim.animations['animation.vexanium_cape.idle'].bones.capa.rotation);
  assert.ok(anim.animations['animation.vexanium_cape.walk'].bones.capa.rotation);
  assert.match(anim.vexanium.nota, /mod\/add-on\/attachable/);

  // Comprimento/largura/rasgo/ondulação são respeitados e limitados.
  const longa = CL.resolveDesign(CL.setCape(state,
    { length: 99, width: 99, tear: 2, wave: -1 }));
  assert.equal(longa.cape.length, 22);
  assert.equal(longa.cape.width, 15);
  assert.equal(longa.cape.tear, 1);
  assert.equal(longa.cape.wave, 0);
});

test('capa desenhada nas costas no Vanilla e balanço no render GeckoLib', () => {
  const def = CL.CLASSES.paladino;
  const state = CL.createDesignState('paladino', 'capa-1');
  const classico = C.generateArmor({
    primary: def.primary, secondary: def.secondary, accent: def.accent,
    style: def.style, seed: 'capa-1'
  });
  const comClasse = CL.paintClassLayers(classico, CL.resolveDesign(state));
  const costas = C.facesFor('body').find(f => f.face === 'back');
  const pixelCostas = C.getPixel(comClasse.layer1, costas.x + 4, costas.y + 10);
  assert.deepEqual(pixelCostas.slice(0, 3), C.hexToRgb(def.cape.outer),
    'costas do corpo vestem a cor externa da capa');
  assert.notDeepEqual(
    C.getPixel(classico.layer1, costas.x + 4, costas.y + 10).slice(0, 3),
    pixelCostas.slice(0, 3), 'sem classe as costas eram outra cor');
  // Máscara UV preservada: nada fora das faces usadas.
  const mask = C.usedMask(1);
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) assert.equal(comClasse.layer1[i * 4 + 3], 0);
  }

  const { design } = designDaClasse('paladino', 'capa-1');
  const parado = A.renderAdvanced(design,
    { width: 240, height: 340, yaw: Math.PI, pitch: 0.12, capePhase: 0 });
  const balancando = A.renderAdvanced(design,
    { width: 240, height: 340, yaw: Math.PI, pitch: 0.12, capePhase: 0.25 });
  let diferentes = 0;
  for (let i = 0; i < parado.data.length; i += 4) {
    if (parado.data[i] !== balancando.data[i] ||
        parado.data[i + 1] !== balancando.data[i + 1]) diferentes++;
  }
  assert.ok(diferentes > 200, 'capa balança no preview (pixels mudam: ' + diferentes + ')');
});

test('rolar uma parte muda só ela; trava preserva; desfazer volta', () => {
  const state = CL.createDesignState('ninja', 'rolagem-1');
  const antes = CL.resolveDesign(state);
  const resultado = CL.rollPart(state, 'capacete');
  assert.ok(resultado.rolled);
  const depois = CL.resolveDesign(resultado.state);
  assert.notEqual(depois.parts.capacete.variant, antes.parts.capacete.variant,
    'rolar troca a variante do capacete');
  for (const parte of Object.keys(CL.PARTS)) {
    if (parte === 'capacete') continue;
    assert.equal(CL.partFingerprint(depois, parte), CL.partFingerprint(antes, parte),
      parte + ' intacta ao rolar o capacete');
  }
  // O estado original não é mutado.
  assert.equal(CL.resolveDesign(state).parts.capacete.variant, antes.parts.capacete.variant);

  // Trava: parte travada não rola nem no "rolar tudo".
  const travado = CL.setLock(resultado.state, 'capa', true);
  const tentativa = CL.rollPart(travado, 'capa');
  assert.equal(tentativa.rolled, false);
  const tudo = CL.rollAll(travado);
  assert.ok(!tudo.rolled.includes('capa'), 'rolar tudo respeita a trava da capa');
  assert.equal(tudo.rolled.length, Object.keys(CL.PARTS).length - 1);
  assert.equal(CL.resolveDesign(tudo.state).parts.capa.seed,
    CL.resolveDesign(travado).parts.capa.seed, 'semente da capa preservada');

  // Desfazer volta sementes e capa da última rolagem.
  const desfeito = CL.undoRoll(tudo.state);
  assert.ok(desfeito.undone);
  assert.deepEqual(CL.resolveDesign(desfeito.state).parts,
    CL.resolveDesign(travado).parts);
  const semHistorico = CL.undoRoll(CL.createDesignState('ninja', 'x'));
  assert.equal(semHistorico.undone, false);
});

test('rolar capacete muda só a região do capacete nas layers', () => {
  const def = CL.CLASSES.morte;
  const state = CL.createDesignState('morte', 'rolagem-2');
  const base = () => C.generateArmor({
    primary: def.primary, secondary: def.secondary, accent: def.accent,
    style: def.style, seed: 'rolagem-2'
  });
  const a = CL.paintClassLayers(base(), CL.resolveDesign(state));
  const rolado = CL.rollPart(state, 'capacete').state;
  const b = CL.paintClassLayers(base(), CL.resolveDesign(rolado));
  assert.deepEqual([...b.layer2], [...a.layer2], 'layer 2 intacta');
  const caixasCapacete = new Set(['head', 'headOverlay']);
  for (let y = 0; y < C.HEIGHT; y++) for (let x = 0; x < C.WIDTH; x++) {
    const i = (y * C.WIDTH + x) * 4;
    const igual = a.layer1[i] === b.layer1[i] && a.layer1[i + 1] === b.layer1[i + 1] &&
      a.layer1[i + 2] === b.layer1[i + 2] && a.layer1[i + 3] === b.layer1[i + 3];
    if (!igual) {
      const face = C.faceAt(x, y);
      assert.ok(face && caixasCapacete.has(face.box),
        'pixel alterado fora do capacete em ' + x + ',' + y);
    }
  }
});

test('receita completa: classe, sementes, travas, variantes e capa', () => {
  let state = CL.createDesignState('ciborgue', 'receita-1');
  state = CL.setLock(state, 'nucleo', true);
  state = CL.setCape(state, { enabled: true, emblem: 'engrenagem' });
  const receita = CL.recipe(state);
  assert.equal(receita.classe, 'ciborgue');
  assert.ok(receita.tags.includes('tecnológico'));
  for (const parte of Object.keys(CL.PARTS)) {
    assert.ok(receita.sementesPorParte[parte].includes(parte));
    assert.equal(typeof receita.travas[parte], 'boolean');
    assert.ok(receita.variantesPorParte[parte].rotulo);
  }
  assert.equal(receita.travas.nucleo, true);
  assert.equal(receita.capa.enabled, true);
  assert.equal(receita.capa.emblem, 'engrenagem');
  assert.match(receita.inspiracao, /Design original/);
  assert.doesNotThrow(() => JSON.parse(JSON.stringify(receita)));
});

test('interface tem classe, capa, rolagem por parte e exportações da capa', () => {
  const raiz = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(raiz, 'src/app.js'), 'utf8');
  for (const trecho of ['id="classe"', 'id="classe-tags"', 'id="capa-ativada"',
    'id="capa-comprimento"', 'id="capa-emblema"', 'id="partes-rolagem"',
    'id="btn-rolar-tudo"', 'id="btn-desfazer-rolagem"',
    'id="exp-capa-png"', 'id="exp-capa-geo"', 'id="exp-capa-animacao"',
    'src/classes-cape.js', 'Nenhum modelo ou textura de outro mod é copiado']) {
    assert.ok(html.includes(trecho), 'index.html contém: ' + trecho);
  }
  for (const trecho of ['aplicarClasse', 'rolarParteUI', 'CL.rollAll',
    'CL.undoRoll', 'CL.paintClassLayers', 'capePhase', 'classState']) {
    assert.ok(app.includes(trecho), 'app.js contém: ' + trecho);
  }
});
