'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const A = require('../src/advanced-armor.js');
const FX = require('../src/clean-effects.js');
const RM = require('../src/render-modes.js');

const AJUSTES = {
  preset: 'asj',
  presetAvancado: 'evangelineMeka',
  primary: '#1e40af',
  secondary: '#0f172a',
  accent: '#22d3ee',
  style: 'runas',
  seed: 'modo-1',
  thickness: 1.25,
  modules: ['pauldrons', 'core', 'visor'],
  visual: { theme: 'tecnologico', outline: 18, cleanliness: 85, intensity: 1, speed: 1 },
  effects: { theme: 'tecnologico', pulseSpeed: 1, pulseIntensity: 1, auraIntensity: 0.85, soulIntensity: 0.9 },
  name: 'vexanium'
};

test('alternar Vanilla × GeckoLib preserva exatamente o mesmo design', () => {
  const original = JSON.parse(JSON.stringify(AJUSTES));
  const paraVanilla = RM.switchMode(AJUSTES, 'vanilla');
  assert.equal(paraVanilla.mode, 'vanilla');
  assert.deepEqual(paraVanilla.settings, original);
  const deVolta = RM.switchMode(paraVanilla.settings, 'geckolib');
  assert.equal(deVolta.mode, 'geckolib');
  assert.deepEqual(deVolta.settings, original);
  assert.equal(deVolta.fingerprint, RM.designFingerprint(original));
  // A troca não muta os ajustes de origem.
  assert.deepEqual(AJUSTES, original);
  assert.equal(RM.normalizeMode('qualquer-coisa'), 'geckolib');
});

test('perfil vanilla: clássica 64×32, sem geometria extra, partículas ou pulso', () => {
  const perfil = RM.modeProfile('vanilla');
  assert.equal(perfil.label, 'Vanilla normal');
  assert.equal(perfil.geometry, 'classica-64x32');
  assert.equal(perfil.volumetric, false);
  assert.equal(perfil.animated, false);
  assert.equal(perfil.particles, false);
  assert.equal(perfil.pulse, false);
  assert.equal(perfil.glowmask, false);
  assert.equal(perfil.thickness, 'simulada-na-textura');
  assert.deepEqual([...perfil.exports],
    ['exp-layer1', 'exp-layer2', 'exp-icones', 'exp-pack']);
  assert.match(perfil.note, /resource pack, sem mod/);
});

test('perfil GeckoLib: volumétrico animado com glowmask e partículas', () => {
  const perfil = RM.modeProfile('geckolib');
  assert.equal(perfil.label, 'GeckoLib animado');
  assert.equal(perfil.volumetric, true);
  assert.equal(perfil.animated, true);
  assert.equal(perfil.particles, true);
  assert.equal(perfil.pulse, true);
  assert.equal(perfil.glowmask, true);
  for (const id of ['exp-geckolib', 'exp-geckolib-animacao', 'exp-atlas',
    'exp-emissivo', 'exp-particulas', 'exp-receita', 'exp-blockbench']) {
    assert.ok(perfil.exports.includes(id), 'exportação destacada: ' + id);
  }
  assert.match(perfil.note, /mod com GeckoLib\/MCreator/);
  assert.match(RM.GAME_SWITCH_NOTE, /site sozinho não muda o jogo aberto/);
});

test('animação GeckoLib exportável e parseável, com bones da geometria', () => {
  const design = A.generateAdvancedArmor({
    preset: 'evangelineMeka', seed: 'modo-1',
    visual: AJUSTES.visual, effects: AJUSTES.effects
  });
  const animacao = RM.exportGeckoLibAnimation(design, AJUSTES.visual);
  const parseada = JSON.parse(JSON.stringify(animacao));
  assert.equal(parseada.format_version, '1.8.0');
  const idle = parseada.animations['animation.vexanium_armor.idle'];
  assert.ok(idle && idle.loop === true && idle.animation_length > 0);
  assert.ok(parseada.animations['animation.vexanium_armor.pulse']);
  assert.ok(parseada.animations['animation.vexanium_armor.walk']);
  const bonesGeo = new Set(
    A.exportGeckoLibGeometry(design)['minecraft:geometry'][0].bones.map(b => b.name));
  for (const nome of Object.keys(idle.bones)) {
    assert.ok(bonesGeo.has(nome), 'bone da animação existe na geometria: ' + nome);
  }
  assert.equal(idle.particle_effects['0.0'][0].effect, 'vexanium:tech_sparks');
  assert.equal(parseada.vexanium.mode, 'geckolib');
  assert.equal(parseada.vexanium.seed, 'modo-1');

  // Tema nenhum: sem partículas, mas a animação continua válida.
  const semTema = RM.exportGeckoLibAnimation(design, { theme: 'nenhum', speed: 1, intensity: 1 });
  assert.equal(semTema.animations['animation.vexanium_armor.idle'].particle_effects, undefined);
  assert.equal(semTema.vexanium.particle, null);

  // Glowmask/partículas do mesmo design continuam exportáveis.
  const emissivo = FX.emissiveAtlas(design, 0.12, AJUSTES.visual);
  assert.ok(emissivo.data.some((v, i) => i % 4 === 3 && v > 0), 'emissivo tem focais');
  const particulas = FX.particleConfig(AJUSTES.visual, 'armor');
  assert.equal(JSON.parse(JSON.stringify(particulas)).theme, 'tecnologico');
});

test('receita carrega o modo sem perder ajustes', () => {
  const design = A.generateAdvancedArmor({ preset: 'evangelineMeka', seed: 'modo-1' });
  const receita = RM.recipeWithMode(design.recipe, 'vanilla', AJUSTES);
  assert.equal(receita.renderMode, 'vanilla');
  assert.deepEqual(receita.designSettings, AJUSTES);
  assert.equal(receita.designFingerprint, RM.designFingerprint(AJUSTES));
  assert.equal(receita.seed, 'modo-1');
  assert.match(receita.gameSwitchNote, /trocar resource pack\/mod/);
});

test('interface tem o alternador e as exportações dos dois modos', () => {
  const raiz = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(raiz, 'src/app.js'), 'utf8');
  for (const trecho of ['id="modo-vanilla"', 'id="modo-geckolib"',
    'Vanilla normal', 'GeckoLib animado', 'id="exp-geckolib-animacao"',
    'data-modo-export="vanilla"', 'data-modo-export="geckolib"',
    'src/render-modes.js', 'o site\n        sozinho não muda o jogo aberto']) {
    assert.ok(html.includes(trecho), 'index.html contém: ' + trecho);
  }
  for (const trecho of ['definirModoRender', 'ajustesDesignAtual',
    "estado.modoRender === 'vanilla'", 'exportGeckoLibAnimation', 'recipeWithMode']) {
    assert.ok(app.includes(trecho), 'app.js contém: ' + trecho);
  }
  // Trocar de modo não regenera: o handler só redesenha.
  const handler = app.slice(app.indexOf('function definirModoRender'),
    app.indexOf("$('modo-vanilla').addEventListener"));
  assert.ok(!/gerar\(\)|atualizarAvancado\(\)/.test(handler),
    'alternar modo não pode regenerar o design');
});
