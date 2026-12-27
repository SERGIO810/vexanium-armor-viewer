'use strict';
/*
 * Mão livre: lógica pura de pintura pixel a pixel.
 *
 * Separada da interface para poder ser testada com eventos simulados
 * (coordenadas de clique/arrasto -> pixels alterados), sem navegador.
 * A interface (app.js) só traduz PointerEvent para estas funções.
 */
(function (global) {
  const WIDTH = 64;
  const HEIGHT = 32;

  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return [34, 211, 238];
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(v =>
      Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }
  function getPixel(data, x, y) {
    const i = (y * WIDTH + x) * 4;
    return [data[i], data[i + 1], data[i + 2], data[i + 3]];
  }
  function setPixel(data, x, y, hex) {
    if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return false;
    const [r, g, b] = hexToRgb(hex);
    const i = (y * WIDTH + x) * 4;
    data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
    return true;
  }
  function erasePixel(data, x, y) {
    if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return false;
    data[(y * WIDTH + x) * 4 + 3] = 0;
    return true;
  }

  // Coordenada do evento (clientX/clientY) -> pixel da textura 64×32.
  function pixelFromPoint(rect, clientX, clientY) {
    if (!rect || !rect.width || !rect.height) return { x: -1, y: -1, dentro: false };
    const x = Math.floor((clientX - rect.left) / rect.width * WIDTH);
    const y = Math.floor((clientY - rect.top) / rect.height * HEIGHT);
    return { x, y, dentro: x >= 0 && y >= 0 && x < WIDTH && y < HEIGHT };
  }

  // Pontos entre dois pixels (arrasto rápido não deixa buracos).
  function pointsBetween(a, b) {
    const passos = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1);
    const pontos = [];
    for (let i = 0; i <= passos; i++) {
      pontos.push({
        x: Math.round(a.x + (b.x - a.x) * i / passos),
        y: Math.round(a.y + (b.y - a.y) * i / passos)
      });
    }
    return pontos;
  }

  function mirrored(x, mirror) {
    return mirror ? [x, WIDTH - 1 - x] : [x];
  }

  function paintPoint(data, tool, x, y, color, mirror) {
    let changed = 0;
    for (const px of mirrored(x, mirror)) {
      const before = getPixel(data, px, y).join(',');
      if (tool === 'eraser') erasePixel(data, px, y);
      else setPixel(data, px, y, color);
      if (getPixel(data, px, y).join(',') !== before) changed++;
    }
    return changed;
  }

  function fill(data, x, y, color) {
    if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return 0;
    const alvo = getPixel(data, x, y).join(',');
    const [r, g, b] = hexToRgb(color);
    if (alvo === [r, g, b, 255].join(',')) return 0;
    let changed = 0;
    const pilha = [[x, y]];
    const vistos = new Set();
    while (pilha.length) {
      const [cx, cy] = pilha.pop();
      const chave = cx + ',' + cy;
      if (vistos.has(chave) || cx < 0 || cy < 0 || cx >= WIDTH || cy >= HEIGHT) continue;
      vistos.add(chave);
      if (getPixel(data, cx, cy).join(',') !== alvo) continue;
      setPixel(data, cx, cy, color);
      changed++;
      pilha.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
    }
    return changed;
  }

  function drawShape(data, tool, a, b, color, mirror) {
    let changed = 0;
    if (tool === 'line') {
      for (const p of pointsBetween(a, b)) {
        changed += paintPoint(data, 'pencil', p.x, p.y, color, mirror);
      }
    } else if (tool === 'rect') {
      for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) {
        changed += paintPoint(data, 'pencil', x, a.y, color, mirror);
        changed += paintPoint(data, 'pencil', x, b.y, color, mirror);
      }
      for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) {
        changed += paintPoint(data, 'pencil', a.x, y, color, mirror);
        changed += paintPoint(data, 'pencil', b.x, y, color, mirror);
      }
    }
    return changed;
  }

  /*
   * Aplica uma ferramenta num ponto. Retorna quantos pixels mudaram
   * (0 = nada aconteceu; a interface usa isso para dar retorno visível).
   * picker não pinta: devolve a cor capturada em `picked`.
   */
  function applyTool(data, tool, x, y, color, mirror) {
    if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return { changed: 0 };
    if (tool === 'picker') {
      const [r, g, b, a] = getPixel(data, x, y);
      return { changed: 0, picked: a > 0 ? rgbToHex(r, g, b) : null };
    }
    if (tool === 'fill') return { changed: fill(data, x, y, color) };
    if (tool === 'pencil' || tool === 'eraser') {
      return { changed: paintPoint(data, tool, x, y, color, mirror) };
    }
    return { changed: 0 };
  }

  // ---- Canvas de estúdio: seleção, zoom/pan e limpeza de sujeira ----
  function normalizeRect(a, b) {
    const x0 = Math.max(0, Math.min(WIDTH - 1, Math.min(a.x, b.x)));
    const x1 = Math.max(0, Math.min(WIDTH - 1, Math.max(a.x, b.x)));
    const y0 = Math.max(0, Math.min(HEIGHT - 1, Math.min(a.y, b.y)));
    const y1 = Math.max(0, Math.min(HEIGHT - 1, Math.max(a.y, b.y)));
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
  function extractSelection(data, rect) {
    const r = normalizeRect(rect, { x: rect.x + rect.w - 1, y: rect.y + rect.h - 1 });
    const pixels = new Uint8ClampedArray(r.w * r.h * 4);
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
      const si = ((r.y + y) * WIDTH + r.x + x) * 4;
      pixels.set(data.subarray(si, si + 4), (y * r.w + x) * 4);
    }
    return { rect: r, width: r.w, height: r.h, pixels };
  }
  function deleteSelection(data, rect) {
    const r = normalizeRect(rect, { x: rect.x + rect.w - 1, y: rect.y + rect.h - 1 });
    let changed = 0;
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
      if (getPixel(data, x, y)[3] > 0) changed++;
      erasePixel(data, x, y);
    }
    return changed;
  }
  function pasteSelection(data, selection, dx, dy) {
    let changed = 0;
    for (let y = 0; y < selection.height; y++) for (let x = 0; x < selection.width; x++) {
      const tx = dx + x, ty = dy + y;
      if (tx < 0 || ty < 0 || tx >= WIDTH || ty >= HEIGHT) continue;
      const si = (y * selection.width + x) * 4;
      if (selection.pixels[si + 3] === 0) continue;
      const before = getPixel(data, tx, ty).join(',');
      const ti = (ty * WIDTH + tx) * 4;
      data.set(selection.pixels.subarray(si, si + 4), ti);
      if (getPixel(data, tx, ty).join(',') !== before) changed++;
    }
    return changed;
  }
  function moveSelection(data, rect, dx, dy, copy) {
    const selection = extractSelection(data, rect);
    if (!copy) deleteSelection(data, selection.rect);
    const changed = pasteSelection(data, selection, dx, dy);
    return { changed, selection, rect: { x: dx, y: dy, w: selection.width, h: selection.height } };
  }
  // Zoom/pan: view = {zoom: px de tela por pixel, panX, panY em px de tela}
  function screenToPixel(view, sx, sy) {
    const zoom = Math.max(1, view.zoom || 12);
    const x = Math.floor((sx - (view.panX || 0)) / zoom);
    const y = Math.floor((sy - (view.panY || 0)) / zoom);
    return { x, y, dentro: x >= 0 && y >= 0 && x < WIDTH && y < HEIGHT };
  }
  function pixelToScreen(view, x, y) {
    const zoom = Math.max(1, view.zoom || 12);
    return { x: (view.panX || 0) + x * zoom, y: (view.panY || 0) + y * zoom, size: zoom };
  }
  function zoomAt(view, sx, sy, factor) {
    const before = screenToPixel(view, sx, sy);
    const zoom = Math.max(4, Math.min(48, Math.round((view.zoom || 12) * factor)));
    // Mantém o pixel sob o cursor no mesmo lugar da tela.
    return { zoom, panX: Math.round(sx - (before.x + 0.5) * zoom),
             panY: Math.round(sy - (before.y + 0.5) * zoom) };
  }
  function colorDistance(a, b) {
    return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
  }
  function eraseColor(data, hex, tolerance) {
    const target = [...hexToRgb(hex), 255];
    const tol = tolerance == null ? 0 : tolerance;
    let changed = 0;
    for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
      const px = getPixel(data, x, y);
      if (px[3] > 0 && colorDistance(px, target) <= tol) { erasePixel(data, x, y); changed++; }
    }
    return changed;
  }
  // Apaga ilhas isoladas: componentes pequenos (4-vizinhos, mesma cor
  // aproximada) SOLTOS no vazio, sem tocar outra forma opaca. Detalhe
  // focal dentro da forma (olhos, núcleo) não é ilha — para isso há
  // remover ruído / apagar cor, com limiar escolhido pelo designer.
  function eraseIslands(data, maxSize) {
    const limit = maxSize == null ? 3 : maxSize;
    const seen = new Uint8Array(WIDTH * HEIGHT);
    let changed = 0;
    for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
      if (seen[y * WIDTH + x] || getPixel(data, x, y)[3] === 0) continue;
      const color = getPixel(data, x, y);
      const component = [], stack = [[x, y]];
      seen[y * WIDTH + x] = 1;
      while (stack.length) {
        const [cx, cy] = stack.pop();
        component.push([cx, cy]);
        for (const [nx, ny] of [[cx+1,cy],[cx-1,cy],[cx,cy+1],[cx,cy-1]]) {
          if (nx < 0 || ny < 0 || nx >= WIDTH || ny >= HEIGHT || seen[ny * WIDTH + nx]) continue;
          const px = getPixel(data, nx, ny);
          if (px[3] === 0 || colorDistance(px, color) > 24) continue;
          seen[ny * WIDTH + nx] = 1; stack.push([nx, ny]);
        }
      }
      const touchesForm = component.some(([cx, cy]) =>
        [[cx+1,cy],[cx-1,cy],[cx,cy+1],[cx,cy-1]].some(([nx, ny]) => {
          if (nx < 0 || ny < 0 || nx >= WIDTH || ny >= HEIGHT) return false;
          const px = getPixel(data, nx, ny);
          return px[3] > 0 && colorDistance(px, color) > 24;
        }));
      if (component.length <= limit && !touchesForm) {
        for (const [cx, cy] of component) { erasePixel(data, cx, cy); changed++; }
      }
    }
    return changed;
  }
  // Ruído: pixel de cor RARA na layer (até 3 pixels dessa cor) que
  // difere de TODOS os vizinhos opacos além do limiar vira a cor média
  // dos vizinhos. Cor focal repetida (olhos, núcleo) não é ruído.
  function removeNoise(data, threshold) {
    const tol = threshold == null ? 120 : threshold;
    const source = data.slice();
    const frequency = new Map();
    for (let i = 0; i < source.length; i += 4) {
      if (source[i + 3] === 0) continue;
      const key = source[i] + ',' + source[i + 1] + ',' + source[i + 2];
      frequency.set(key, (frequency.get(key) || 0) + 1);
    }
    let changed = 0;
    for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
      const px = getPixel(source, x, y);
      if (px[3] === 0) continue;
      if ((frequency.get(px[0] + ',' + px[1] + ',' + px[2]) || 0) > 3) continue;
      const neighbors = [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]
        .filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < WIDTH && ny < HEIGHT)
        .map(([nx, ny]) => getPixel(source, nx, ny)).filter(n => n[3] > 0);
      if (!neighbors.length) { erasePixel(data, x, y); changed++; continue; }
      if (neighbors.every(n => colorDistance(px, n) > tol)) {
        const avg = [0, 1, 2].map(i =>
          Math.round(neighbors.reduce((sum, n) => sum + n[i], 0) / neighbors.length));
        const i = (y * WIDTH + x) * 4;
        data[i] = avg[0]; data[i + 1] = avg[1]; data[i + 2] = avg[2]; data[i + 3] = 255;
        changed++;
      }
    }
    return changed;
  }
  // Suaviza contorno: pixel de borda muito diferente da maioria dos
  // vizinhos assume a cor majoritária — tira serrilhado/sujeira de borda.
  function smoothOutline(data) {
    const source = data.slice();
    let changed = 0;
    for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
      const px = getPixel(source, x, y);
      if (px[3] === 0) continue;
      const neighbors = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= WIDTH || ny >= HEIGHT) continue;
        const n = getPixel(source, nx, ny);
        if (n[3] > 0) neighbors.push(n);
      }
      if (neighbors.length < 3) continue;
      const counts = new Map();
      for (const n of neighbors) {
        const key = n.slice(0, 3).join(',');
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const [majorKey, majorCount] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
      if (majorCount >= 5 && colorDistance(px, majorKey.split(',').map(Number)) > 60) {
        const [r, g, b] = majorKey.split(',').map(Number);
        const i = (y * WIDTH + x) * 4;
        data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
        changed++;
      }
    }
    return changed;
  }
  // Reduz para no máximo N cores (agrupa por proximidade, média do grupo).
  function reduceColors(data, maxColors) {
    const limit = Math.max(2, Math.min(64, maxColors || 12));
    const groups = [];
    for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
      const px = getPixel(data, x, y);
      if (px[3] === 0) continue;
      let group = groups.find(g => colorDistance(px, g.center) <= 36);
      if (!group) { group = { center: px.slice(0, 3), sum: [0,0,0], count: 0 }; groups.push(group); }
      group.sum[0] += px[0]; group.sum[1] += px[1]; group.sum[2] += px[2]; group.count++;
      group.center = group.sum.map(v => Math.round(v / group.count));
    }
    groups.sort((a, b) => b.count - a.count);
    const kept = groups.slice(0, limit);
    let changed = 0;
    for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
      const px = getPixel(data, x, y);
      if (px[3] === 0) continue;
      const nearest = kept.slice().sort((a, b) =>
        colorDistance(px, a.center) - colorDistance(px, b.center))[0];
      const i = (y * WIDTH + x) * 4;
      if (data[i] !== nearest.center[0] || data[i+1] !== nearest.center[1] || data[i+2] !== nearest.center[2]) changed++;
      data[i] = nearest.center[0]; data[i + 1] = nearest.center[1];
      data[i + 2] = nearest.center[2]; data[i + 3] = 255;
    }
    return { changed, colors: kept.length };
  }
  // Limpa pixels fora da máscara UV (mask: Uint8Array 64*32 ou função x,y).
  function clearOutsideMask(data, mask) {
    let changed = 0;
    for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) {
      const inside = typeof mask === 'function' ? mask(x, y) : mask[y * WIDTH + x];
      if (!inside && getPixel(data, x, y)[3] > 0) { erasePixel(data, x, y); changed++; }
    }
    return changed;
  }
  function countColors(data) {
    const colors = new Set();
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] > 0) colors.add(data[i] + ',' + data[i+1] + ',' + data[i+2]);
    }
    return colors.size;
  }

  const api = {
    WIDTH, HEIGHT, hexToRgb, rgbToHex, getPixel, setPixel, erasePixel,
    pixelFromPoint, pointsBetween, paintPoint, fill, drawShape, applyTool,
    normalizeRect, extractSelection, deleteSelection, pasteSelection,
    moveSelection, screenToPixel, pixelToScreen, zoomAt,
    eraseColor, eraseIslands, removeNoise, smoothOutline, reduceColors,
    clearOutsideMask, countColors
  };
  global.ArmorFreehand = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
