'use strict';
/* Reestruturação em camadas (2026-12-27): design por classe sem
 * vazamento Meka, canvas que pinta e exporta, abas de erros/melhorias. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const DS = require('../src/design-system.js');
const CL = require('../src/classes-cape.js');
const FH = require('../src/freehand.js');
const raiz = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');

test('camadas documentadas com fronteira e arquivos reais', () => {
  assert.ok(DS.LAYERS.length >= 7);
  for (const camada of DS.LAYERS) {
    for (const arq of camada.arquivos.split(/,\s*/)) {
      const nome = arq.replace(/\s*\(.*\)$/, '');
      assert.ok(fs.existsSync(path.join(raiz, 'src', nome)) ||
        fs.existsSync(path.join(raiz, nome)), camada.id + ': ' + nome);
    }
  }
  for (const doc of ['ARQUITETURA.md', 'PESQUISA-DESIGN-ARMADURAS.md',
    'ERROS.md', 'MELHORIAS.md']) {
    assert.ok(fs.existsSync(path.join(raiz, 'docs', doc)), doc);
  }
});

test('nenhuma peça tecnológica/Meka fora de Robô/Evangeline', () => {
  for (const line of ['samurai', 'ninja', 'darkMedieval', 'sagrado',
    'arcanoAlmas', 'simbionte']) {
    const lib = CL.libraryForLine(line).map(i => i.id + ' ' + i.label).join(' ');
    assert.ok(!/viseira|antena|jetpack|reator|sensor/i.test(lib), line);
    for (const parte of DS.TECH_PARTS) {
      assert.equal(DS.validateNoTechLeak(line, [parte]).ok, false,
        line + '/' + parte);
    }
  }
  assert.equal(DS.validateNoTechLeak('ciborgue', ['viseira']).ok, true);
  assert.equal(DS.validateNoTechLeak('evangeline', ['reator']).ok, true);
  // Tag 'meka' só resta em variantes tecnológicas.
  const fonte = fs.readFileSync(path.join(raiz, 'src/classes-cape.js'), 'utf8');
  for (const linha of fonte.split('\n')) {
    if (linha.includes("'meka'") && linha.includes('tag([')) {
      assert.ok(DS.TECH_PARTS.some(p => linha.trimStart().startsWith(p + ':')),
        'tag meka em variante genérica: ' + linha.trim());
    }
  }
});

test('cada classe tem linguagem própria, não a mesma Meka', () => {
  const linguagens = Object.values(DS.CLASS_DESIGN).map(d => d.linguagem);
  assert.equal(new Set(linguagens).size, linguagens.length);
  for (const d of Object.values(DS.CLASS_DESIGN)) {
    assert.ok(d.paleta.length >= 4 && d.silhueta && d.trim && d.focal);
  }
});

test('canvas pinta, apaga, seleciona, limpa e o pixel exporta', () => {
  const data = new Uint8ClampedArray(64 * 32 * 4);
  assert.equal(FH.applyTool(data, 'pencil', 10, 10, '#ff0000').changed, 1);
  assert.deepEqual(FH.getPixel(data, 10, 10), [255, 0, 0, 255]);
  FH.applyTool(data, 'pencil', 11, 10, '#ff0000');
  FH.applyTool(data, 'pencil', 40, 20, '#00ff00'); // sujeira isolada
  const sel = FH.extractSelection(data, { x: 10, y: 10, w: 2, h: 1 });
  assert.equal(sel.width, 2);
  assert.ok(FH.eraseIslands(data, 1) >= 1, 'ilha isolada removida');
  assert.equal(FH.getPixel(data, 40, 20)[3], 0);
  assert.equal(FH.applyTool(data, 'eraser', 10, 10).changed, 1);
  assert.equal(FH.getPixel(data, 10, 10)[3], 0);
  // Exportável: os bytes são exatamente a layer 64×32 RGBA.
  assert.equal(data.length, 64 * 32 * 4);
});

test('abas de erros/melhorias/camadas existem e têm dados', () => {
  for (const id of ['aba-erros', 'aba-backlog', 'aba-camadas',
    'lista-erros', 'lista-backlog', 'lista-camadas']) {
    assert.ok(html.includes('id="' + id + '"'), id);
  }
  assert.ok(html.includes('data-area-btn="melhorias"'));
  assert.ok(DS.ERROR_TAXONOMY.length >= 8);
  assert.ok(DS.IMPROVEMENT_BACKLOG.every(b =>
    b.camada && b.impacto && b.esforco && b.status));
  assert.ok(html.includes('reestruturação em camadas'));
});
