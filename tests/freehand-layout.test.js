const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../src/armor-core');
const FH = require('../src/freehand');

const ler = rel => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

// Simula o retângulo do canvas na tela e um clique nas coordenadas do evento.
const rect = { left: 100, top: 50, width: 640, height: 320 };
const clique = (px, py) => FH.pixelFromPoint(rect, 100 + px * 10 + 5, 50 + py * 10 + 5);

test('layout: esquerda principais, centro preview, direita secundários', () => {
  const html = ler('index.html');
  const nav = html.indexOf('id="menu-areas"');
  const preview = html.indexOf('id="preview-centro"');
  const main = html.indexOf('class="area-trabalho"');
  assert.ok(nav > -1 && preview > nav && main > preview,
    'ordem no DOM: menu principal (esquerda) → preview (centro) → secundários (direita)');
  for (const id of ['btn-gerar-rapido', 'btn-rolar-tudo-rapido', 'btn-desfazer-rapido',
                    'modo-vanilla-rapido', 'modo-geckolib-rapido']) {
    assert.ok(html.includes('id="' + id + '"'), 'ação rápida junto ao preview: ' + id);
    assert.ok(html.indexOf('id="' + id + '"') > preview &&
      html.indexOf('id="' + id + '"') < main, id + ' fica no centro, não no painel direito');
  }
  const css = ler('styles.css');
  assert.ok(css.includes('grid-template-columns: 176px minmax(300px, 1fr) minmax(340px, 460px)'),
    'grade esquerda/centro/direita');
  assert.ok(css.includes('body { display: flex; flex-direction: column; overflow: hidden; }'),
    'sem scroll da página no fluxo principal');
  assert.ok(css.includes('.area-trabalho {') && css.includes('overflow-y: auto'),
    'só o painel direito rola internamente');
});

test('mão livre: clique simulado pinta o pixel certo', () => {
  const layer = C.blankLayer();
  const { x, y, dentro } = clique(10, 12);
  assert.deepEqual([x, y, dentro], [10, 12, true]);
  const r = FH.applyTool(layer, 'pencil', x, y, '#ff0000', false);
  assert.equal(r.changed, 1);
  assert.deepEqual(FH.getPixel(layer, 10, 12), [255, 0, 0, 255]);
  assert.deepEqual(FH.getPixel(layer, 11, 12), [0, 0, 0, 0], 'vizinho intacto');
});

test('mão livre: arrasto rápido interpola sem buracos', () => {
  const layer = C.blankLayer();
  const a = clique(2, 4);
  const b = clique(20, 4);
  let mudados = 0;
  for (const p of FH.pointsBetween(a, b)) {
    mudados += FH.applyTool(layer, 'pencil', p.x, p.y, '#00ff00', false).changed;
  }
  assert.equal(mudados, 19);
  for (let x = 2; x <= 20; x++) assert.equal(FH.getPixel(layer, x, 4)[3], 255);
});

test('mão livre: borracha, conta-gotas, preencher, linha, retângulo e espelhar', () => {
  const layer = C.blankLayer();
  FH.applyTool(layer, 'pencil', 5, 5, '#123456', false);
  assert.equal(FH.applyTool(layer, 'picker', 5, 5, '#ffffff', false).picked, '#123456');
  assert.equal(FH.applyTool(layer, 'eraser', 5, 5, '#ffffff', false).changed, 1);
  assert.equal(FH.getPixel(layer, 5, 5)[3], 0);

  const preenchida = C.blankLayer();
  const n = FH.applyTool(preenchida, 'fill', 0, 0, '#0000ff', false).changed;
  assert.equal(n, 64 * 32, 'preencher cobre a área transparente conectada');

  const forma = C.blankLayer();
  assert.ok(FH.drawShape(forma, 'line', { x: 1, y: 1 }, { x: 9, y: 1 }, '#ffffff', false) >= 9);
  assert.ok(FH.drawShape(forma, 'rect', { x: 20, y: 10 }, { x: 26, y: 16 }, '#ffffff', false) > 0);
  assert.equal(FH.getPixel(forma, 23, 13)[3], 0, 'retângulo é contorno, não bloco');

  const espelhada = C.blankLayer();
  const r = FH.applyTool(espelhada, 'pencil', 3, 7, '#ff00ff', true);
  assert.equal(r.changed, 2);
  assert.equal(FH.getPixel(espelhada, 60, 7)[3], 255, 'espelho em 63-3');
});

test('mão livre: interface usa a lógica testada e captura protegida', () => {
  const app = ler('src/app.js');
  assert.ok(app.includes('FH.applyTool'), 'app pinta pela lógica pura testada');
  assert.ok(app.includes('FH.pointsBetween'), 'arrasto interpolado na interface');
  assert.ok(app.includes('try { editor.setPointerCapture(e.pointerId); }'),
    'falha de captura não bloqueia a pintura');
  assert.ok(app.includes("editor.addEventListener('pointerdown', comecarPintura)"));
  assert.ok(app.includes('O modelo no centro já atualizou'),
    'retorno visível ao pintar');
  const html = ler('index.html');
  assert.ok(html.indexOf('src/freehand.js') < html.indexOf('src/app.js'),
    'freehand carrega antes do app');
});
