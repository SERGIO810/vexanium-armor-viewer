/* Interface da Fábrica de Armaduras. Toda a lógica de pixels vive em armor-core.js. */
(function () {
  'use strict';
  const C = window.ArmorCore;
  const M = window.ArmorModel3D;
  const R = window.ArmorReferences;
  const A = window.ArmorAdvanced;
  const $ = id => document.getElementById(id);

  const estado = {
    layer: 1,
    layer1: C.blankLayer(),
    layer2: C.blankLayer(),
    icons: null,
    tool: 'pencil',
    undo: [],
    redo: [],
    reference: null,
    // Modelo de comparação: somente visualização até gerar a partir dele.
    modeloRef: null,
    customRef: { layer1: C.blankLayer(), layer2: C.blankLayer(), tem1: false, tem2: false },
    vista: { yaw: M.VIEWS.tresQuartos.yaw, pitch: M.VIEWS.tresQuartos.pitch, zoom: 1 },
    avancado: null,
    modoAvancado: true
  };

  const editor = $('editor');
  const guias = $('guias');
  const ectx = editor.getContext('2d');
  const gctx = guias.getContext('2d');
  ectx.imageSmoothingEnabled = false;

  function status(msg) { $('status').textContent = msg; }
  function dadosLayer(n) { return n === 1 ? estado.layer1 : estado.layer2; }

  function preencherSelects() {
    $('preset').innerHTML = Object.entries(C.PRESETS)
      .map(([k, p]) => `<option value="${k}">${p.label}</option>`).join('');
    $('estilo').innerHTML = Object.entries(C.STYLES)
      .map(([k, label]) => `<option value="${k}">${label}</option>`).join('');
    $('preset-avancado').innerHTML = Object.entries(A.ADVANCED_PRESETS)
      .map(([k, p]) => `<option value="${k}">${p.label}</option>`).join('');
    $('modulos-avancados').innerHTML = Object.entries(A.MODULES)
      .map(([k, label]) => `<label><input type="checkbox" data-modulo="${k}"> ${label}</label>`).join('');
    $('lista-faces').innerHTML = C.ALL_FACES
      .map(f => `<li>${f.label}: x ${f.x}–${f.x + f.w - 1}, y ${f.y}–${f.y + f.h - 1} (${f.w}×${f.h})</li>`)
      .join('');
  }

  function aplicarPreset() {
    const p = C.PRESETS[$('preset').value];
    if (!p) return;
    $('cor-primaria').value = p.primary;
    $('cor-secundaria').value = p.secondary;
    $('cor-acento').value = p.accent;
    $('estilo').value = p.style;
    $('cor-pincel').value = p.accent;
  }

  function snapshotHistorico() {
    estado.undo.push({ layer1: estado.layer1.slice(), layer2: estado.layer2.slice() });
    if (estado.undo.length > 60) estado.undo.shift();
    estado.redo = [];
  }

  function gerar() {
    snapshotHistorico();
    const resultado = C.generateArmor({
      preset: $('preset').value,
      primary: $('cor-primaria').value,
      secondary: $('cor-secundaria').value,
      accent: $('cor-acento').value,
      style: $('estilo').value,
      seed: $('semente').value
    });
    estado.layer1 = resultado.layer1;
    estado.layer2 = resultado.layer2;
    estado.icons = resultado.icons;
    atualizarAvancado();
    desenharTudo();
    status(`Conjunto gerado: layer 1 e 2 em 64×32, ícones 16×16 (semente “${resultado.meta.seed}”).`);
  }

  function desenharEditor() {
    const img = new ImageData(new Uint8ClampedArray(dadosLayer(estado.layer)), C.WIDTH, C.HEIGHT);
    ectx.putImageData(img, 0, 0);
    desenharGuias();
    posicionarGuias();
  }

  function desenharGuias() {
    gctx.clearRect(0, 0, C.WIDTH, C.HEIGHT);
    if (!$('mostrar-guias').checked) return;
    const cores = { head: '#22d3ee', headOverlay: '#67e8f9', body: '#facc15', arm: '#4ade80', leg: '#fb923c' };
    for (const f of C.ALL_FACES) {
      gctx.strokeStyle = cores[f.box];
      gctx.lineWidth = 0.12;
      gctx.strokeRect(f.x + 0.06, f.y + 0.06, f.w - 0.12, f.h - 0.12);
    }
  }

  function posicionarGuias() {
    const palco = editor.parentElement.getBoundingClientRect();
    const rect = editor.getBoundingClientRect();
    guias.style.left = (rect.left - palco.left + editor.parentElement.scrollLeft) + 'px';
    guias.style.top = (rect.top - palco.top + editor.parentElement.scrollTop) + 'px';
    guias.style.width = rect.width + 'px';
    guias.style.height = rect.height + 'px';
  }

  // Copia uma face UV para o preview, com espelhamento opcional (lado esquerdo).
  function copiarFace(destino, dados, box, faceNome, dx, dy, espelhar) {
    const f = C.facesFor(box).find(item => item.face === faceNome);
    for (let y = 0; y < f.h; y++) {
      for (let x = 0; x < f.w; x++) {
        const sx = espelhar ? f.x + (f.w - 1 - x) : f.x + x;
        const [r, g, b, a] = C.getPixel(dados, sx, f.y + y);
        if (a === 0) continue;
        destino.fillStyle = `rgba(${r},${g},${b},${a / 255})`;
        destino.fillRect(dx + x, dy + y, 1, 1);
      }
    }
  }

  function desenharPreview(canvas, lado) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Silhueta simples do corpo para leitura do conjunto.
    ctx.fillStyle = '#2b3a52';
    ctx.fillRect(8, 0, 8, 8); ctx.fillRect(8, 8, 8, 12);
    ctx.fillRect(4, 8, 4, 12); ctx.fillRect(16, 8, 4, 12);
    ctx.fillRect(8, 20, 4, 12); ctx.fillRect(12, 20, 4, 12);
    // Calça/cinto (layer 2) por baixo, peitoral/botas/capacete (layer 1) por cima.
    copiarFace(ctx, estado.layer2, 'body', lado, 8, 8, false);
    copiarFace(ctx, estado.layer2, 'leg', lado, 8, 20, false);
    copiarFace(ctx, estado.layer2, 'leg', lado, 12, 20, true);
    copiarFace(ctx, estado.layer1, 'body', lado, 8, 8, false);
    copiarFace(ctx, estado.layer1, 'arm', lado, 4, 8, false);
    copiarFace(ctx, estado.layer1, 'arm', lado, 16, 8, true);
    copiarFace(ctx, estado.layer1, 'leg', lado, 8, 20, false);
    copiarFace(ctx, estado.layer1, 'leg', lado, 12, 20, true);
    copiarFace(ctx, estado.layer1, 'head', lado, 8, 0, false);
    copiarFace(ctx, estado.layer1, 'headOverlay', lado, 8, 0, false);
  }

  const NOMES_ICONES = { helmet: 'Capacete', chestplate: 'Peitoral', leggings: 'Calça', boots: 'Botas' };
  function desenharIcones() {
    if (!estado.icons) return;
    $('icones').innerHTML = Object.keys(NOMES_ICONES).map(k =>
      `<figure><canvas id="icone-${k}" width="16" height="16"></canvas><figcaption>${NOMES_ICONES[k]}</figcaption></figure>`
    ).join('');
    for (const [k, icon] of Object.entries(estado.icons)) {
      const canvas = $('icone-' + k);
      canvas.getContext('2d').putImageData(
        new ImageData(new Uint8ClampedArray(icon.data), 16, 16), 0, 0);
    }
  }

  function renderizarEm(canvas, layer1, layer2) {
    const render = M.renderModel({
      layer1, layer2,
      width: canvas.width, height: canvas.height,
      yaw: estado.vista.yaw, pitch: estado.vista.pitch, zoom: estado.vista.zoom,
      background: [10, 19, 34, 255]
    });
    canvas.getContext('2d').putImageData(
      new ImageData(render.data, render.width, render.height), 0, 0);
  }

  function desenharModelo() {
    renderizarEm($('modelo-3d'), estado.layer1, estado.layer2);
    desenharComparacao();
    desenharAvancado();
  }

  function modulosSelecionados() {
    return [...document.querySelectorAll('[data-modulo]:checked')].map(input => input.dataset.modulo);
  }

  function atualizarAvancado() {
    estado.avancado = A.generateAdvancedArmor({
      preset: $('preset-avancado').value,
      thickness: Number($('espessura').value),
      modules: modulosSelecionados(),
      primary: $('cor-primaria').value,
      secondary: $('cor-secundaria').value,
      accent: $('cor-acento').value,
      style: $('estilo').value,
      seed: $('semente').value,
      name: $('nome-conjunto').value
    });
    const d = estado.avancado;
    $('espessura-valor').textContent =
      d.thickness.toLocaleString('pt-BR') + ' px de espessura';
    $('avancado-resumo').textContent =
      `${d.presetLabel}: ${d.cuboids.length} cuboides, atlas 256×256, ` +
      `largura ${d.bounds.size[0].toFixed(1)} px e altura ${d.bounds.size[1].toFixed(1)} px ` +
      `(a silhueta vanilla tem cerca de 16×32 px). ` +
      `Módulos ativos: ${d.recipe.modules.length}. Semente “${d.seed}”.`;
    return d;
  }

  function desenharAvancado() {
    if (!estado.avancado) atualizarAvancado();
    renderizarEm($('avancado-classica'), estado.layer1, estado.layer2);
    const canvas = $('avancado-modelo');
    const render = A.renderAdvanced(estado.avancado, {
      width: canvas.width, height: canvas.height,
      yaw: estado.vista.yaw, pitch: estado.vista.pitch, zoom: estado.vista.zoom,
      background: [10, 19, 34, 255]
    });
    canvas.getContext('2d').putImageData(
      new ImageData(render.data, render.width, render.height), 0, 0);
    const atlas = $('avancado-atlas');
    atlas.getContext('2d').putImageData(new ImageData(
      new Uint8ClampedArray(estado.avancado.atlas.data), 256, 256), 0, 0);
  }

  function aplicarPresetAvancado() {
    const preset = A.ADVANCED_PRESETS[$('preset-avancado').value];
    if (!preset) return;
    $('cor-primaria').value = preset.primary;
    $('cor-secundaria').value = preset.secondary;
    $('cor-acento').value = preset.accent;
    $('cor-pincel').value = preset.accent;
    $('estilo').value = preset.style;
    $('espessura').value = preset.thickness;
    document.querySelectorAll('[data-modulo]').forEach(input => {
      input.checked = preset.modules.includes(input.dataset.modulo);
    });
    atualizarAvancado();
  }

  function pintarLayerCanvas(id, dados) {
    const canvas = $(id);
    canvas.getContext('2d').putImageData(
      new ImageData(new Uint8ClampedArray(dados), C.WIDTH, C.HEIGHT), 0, 0);
  }

  // Comparação sincronizada: mesmo ângulo/zoom nos dois modelos.
  function desenharComparacao() {
    const ref = estado.modeloRef;
    renderizarEm($('comparacao-atual'), estado.layer1, estado.layer2);
    renderizarEm($('comparacao-referencia'),
      ref ? ref.layer1 : C.blankLayer(), ref ? ref.layer2 : C.blankLayer());
    $('comparacao-ref-rotulo').textContent = ref
      ? ref.label + ' · somente visualização'
      : 'Referência · nenhuma selecionada';
    pintarLayerCanvas('comp-atual-1', estado.layer1);
    pintarLayerCanvas('comp-atual-2', estado.layer2);
    pintarLayerCanvas('comp-ref-1', ref ? ref.layer1 : C.blankLayer());
    pintarLayerCanvas('comp-ref-2', ref ? ref.layer2 : C.blankLayer());
    if (!ref) {
      pintarLayerCanvas('comp-diff-1', C.blankLayer());
      pintarLayerCanvas('comp-diff-2', C.blankLayer());
      $('comparacao-stats').textContent =
        'Selecione um modelo de referência para comparar lado a lado.';
      return;
    }
    const d1 = C.diffLayers(estado.layer1, ref.layer1);
    const d2 = C.diffLayers(estado.layer2, ref.layer2);
    pintarLayerCanvas('comp-diff-1', d1.data);
    pintarLayerCanvas('comp-diff-2', d2.data);
    $('comparacao-stats').textContent =
      `Diferença para a referência: layer 1 ${d1.different} pixels (${d1.percentDifferent}%), ` +
      `layer 2 ${d2.different} pixels (${d2.percentDifferent}%). ` +
      'A referência é somente visualização e não altera a armadura em edição.';
  }

  function desenharTudo() {
    desenharEditor();
    desenharModelo();
    desenharPreview($('preview-frente'), 'front');
    desenharPreview($('preview-costas'), 'back');
    desenharIcones();
  }

  function trocarLayer(n) {
    estado.layer = n;
    $('layer-1').setAttribute('aria-pressed', String(n === 1));
    $('layer-2').setAttribute('aria-pressed', String(n === 2));
    desenharEditor();
  }

  function posicaoPixel(evento) {
    const rect = editor.getBoundingClientRect();
    const x = Math.floor((evento.clientX - rect.left) / rect.width * C.WIDTH);
    const y = Math.floor((evento.clientY - rect.top) / rect.height * C.HEIGHT);
    return { x, y, dentro: x >= 0 && y >= 0 && x < C.WIDTH && y < C.HEIGHT };
  }

  function preencher(dados, x, y, corHex) {
    const alvo = C.getPixel(dados, x, y).join(',');
    const [r, g, b] = C.hexToRgb(corHex);
    if (alvo === [r, g, b, 255].join(',')) return;
    const pilha = [[x, y]];
    const vistos = new Set();
    while (pilha.length) {
      const [cx, cy] = pilha.pop();
      const chave = cx + ',' + cy;
      if (vistos.has(chave) || cx < 0 || cy < 0 || cx >= C.WIDTH || cy >= C.HEIGHT) continue;
      vistos.add(chave);
      if (C.getPixel(dados, cx, cy).join(',') !== alvo) continue;
      C.setPixel(dados, cx, cy, corHex);
      pilha.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
    }
  }

  let pintando = false;
  function aplicarFerramenta(evento, inicio) {
    const { x, y, dentro } = posicaoPixel(evento);
    if (!dentro) return;
    const face = C.faceAt(x, y);
    $('posicao').textContent = `Pixel (${x}, ${y}) · ${face ? face.label : 'fora das faces UV'}`;
    if (!pintando && !inicio) return;
    const dados = dadosLayer(estado.layer);
    if (estado.tool === 'picker') {
      const [r, g, b, a] = C.getPixel(dados, x, y);
      if (a > 0) { $('cor-pincel').value = C.rgbToHex(r, g, b); status('Cor capturada: ' + C.rgbToHex(r, g, b)); }
      return;
    }
    if (inicio) snapshotHistorico();
    if (estado.tool === 'pencil') C.setPixel(dados, x, y, $('cor-pincel').value);
    else if (estado.tool === 'eraser') {
      const i = (y * C.WIDTH + x) * 4;
      dados[i + 3] = 0;
    } else if (estado.tool === 'fill' && inicio) preencher(dados, x, y, $('cor-pincel').value);
    desenharTudo();
  }

  editor.addEventListener('pointerdown', e => { pintando = true; editor.setPointerCapture(e.pointerId); aplicarFerramenta(e, true); });
  editor.addEventListener('pointermove', e => aplicarFerramenta(e, false));
  editor.addEventListener('pointerup', () => { pintando = false; });
  editor.addEventListener('pointerleave', () => { pintando = false; });

  document.querySelectorAll('[data-tool]').forEach(botao => {
    botao.addEventListener('click', () => {
      estado.tool = botao.dataset.tool;
      document.querySelectorAll('[data-tool]').forEach(b =>
        b.setAttribute('aria-pressed', String(b === botao)));
    });
  });

  $('btn-desfazer').addEventListener('click', () => {
    const anterior = estado.undo.pop();
    if (!anterior) return;
    estado.redo.push({ layer1: estado.layer1.slice(), layer2: estado.layer2.slice() });
    estado.layer1 = anterior.layer1; estado.layer2 = anterior.layer2;
    desenharTudo();
  });
  $('btn-refazer').addEventListener('click', () => {
    const proximo = estado.redo.pop();
    if (!proximo) return;
    estado.undo.push({ layer1: estado.layer1.slice(), layer2: estado.layer2.slice() });
    estado.layer1 = proximo.layer1; estado.layer2 = proximo.layer2;
    desenharTudo();
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      (e.shiftKey ? $('btn-refazer') : $('btn-desfazer')).click();
    }
  });

  $('zoom').addEventListener('input', e => {
    document.documentElement.style.setProperty('--zoom', e.target.value + 'px');
    requestAnimationFrame(posicionarGuias);
  });
  $('mostrar-guias').addEventListener('change', desenharGuias);
  window.addEventListener('resize', posicionarGuias);
  editor.parentElement.addEventListener('scroll', posicionarGuias);

  $('preset').addEventListener('change', aplicarPreset);
  $('btn-gerar').addEventListener('click', gerar);
  $('btn-semente').addEventListener('click', () => {
    $('semente').value = 'vexanium-' + Math.floor(Math.random() * 100000);
  });
  $('btn-variacao').addEventListener('click', () => {
    $('btn-semente').click();
    gerar();
  });
  $('layer-1').addEventListener('click', () => trocarLayer(1));
  $('layer-2').addEventListener('click', () => trocarLayer(2));

  $('max-cores').addEventListener('input', e => {
    $('max-cores-valor').textContent = e.target.value + ' cores';
  });
  $('referencia').addEventListener('change', e => {
    const arquivo = e.target.files[0];
    estado.reference = null;
    $('btn-referencia').disabled = true;
    if (!arquivo) return;
    const img = new Image();
    img.onload = () => {
      // Redução assistida: cobre 64×32 com suavização; a quantização vem depois.
      const canvas = document.createElement('canvas');
      canvas.width = C.WIDTH; canvas.height = C.HEIGHT;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const escala = Math.max(C.WIDTH / img.width, C.HEIGHT / img.height);
      const w = img.width * escala, h = img.height * escala;
      ctx.drawImage(img, (C.WIDTH - w) / 2, (C.HEIGHT - h) / 2, w, h);
      estado.reference = ctx.getImageData(0, 0, C.WIDTH, C.HEIGHT).data;
      $('btn-referencia').disabled = false;
      status('Referência reduzida para 64×32. Aplique para quantizar na layer atual.');
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => status('Não consegui ler essa imagem de referência.');
    img.src = URL.createObjectURL(arquivo);
  });
  $('btn-referencia').addEventListener('click', () => {
    if (!estado.reference) return;
    snapshotHistorico();
    const { data, palette } = C.quantizeReference(
      estado.reference, estado.layer, Number($('max-cores').value));
    if (estado.layer === 1) estado.layer1 = data; else estado.layer2 = data;
    desenharTudo();
    status(`Referência quantizada na layer ${estado.layer}: ${palette.length} cores, máscara UV aplicada.`);
  });

  function canvasDe(dados, w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(dados), w, h), 0, 0);
    if (canvas.width !== w || canvas.height !== h) throw new Error('Dimensão de exportação inválida.');
    return canvas;
  }
  function baixarBlob(blob, nome) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nome;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function pngBlob(dados, w, h) {
    return new Promise((resolve, reject) =>
      canvasDe(dados, w, h).toBlob(b => b ? resolve(b) : reject(new Error('Falha ao gerar PNG.')), 'image/png'));
  }
  async function baixarPng(dados, w, h, nome) {
    baixarBlob(await pngBlob(dados, w, h), nome);
    status(`Exportado ${nome} (${w}×${h}).`);
  }

  function plano() { return C.exportPlan($('nome-conjunto').value); }
  $('exp-layer1').addEventListener('click', () => baixarPng(estado.layer1, 64, 32, plano().layer1));
  $('exp-layer2').addEventListener('click', () => baixarPng(estado.layer2, 64, 32, plano().layer2));
  $('exp-icones').addEventListener('click', async () => {
    const p = plano();
    for (const [k, icon] of Object.entries(estado.icons)) {
      await baixarPng(icon.data, 16, 16, p.icons[k]);
    }
  });

  async function baixarPack() {
    const p = plano();
    const [l1, l2, helmet, chestplate, leggings, boots] = await Promise.all([
      pngBlob(estado.layer1, 64, 32), pngBlob(estado.layer2, 64, 32),
      pngBlob(estado.icons.helmet.data, 16, 16), pngBlob(estado.icons.chestplate.data, 16, 16),
      pngBlob(estado.icons.leggings.data, 16, 16), pngBlob(estado.icons.boots.data, 16, 16)
    ]);
    const bytes = async blob => new Uint8Array(await blob.arrayBuffer());
    const [b1, b2, bh, bc, bl, bb] = await Promise.all([l1, l2, helmet, chestplate, leggings, boots].map(bytes));
    const mcmeta = JSON.stringify({
      pack: {
        pack_format: 42,
        supported_formats: [34, 42],
        description: 'Fábrica de Armaduras Vexanium — substitui o visual do conjunto de diamante'
      }
    }, null, 2);
    const zip = C.createZipStore([
      { name: 'pack.mcmeta', data: mcmeta },
      { name: 'assets/minecraft/textures/entity/equipment/humanoid/diamond.png', data: b1 },
      { name: 'assets/minecraft/textures/entity/equipment/humanoid_leggings/diamond.png', data: b2 },
      { name: 'assets/minecraft/textures/models/armor/diamond_layer_1.png', data: b1 },
      { name: 'assets/minecraft/textures/models/armor/diamond_layer_2.png', data: b2 },
      { name: 'assets/minecraft/textures/item/diamond_helmet.png', data: bh },
      { name: 'assets/minecraft/textures/item/diamond_chestplate.png', data: bc },
      { name: 'assets/minecraft/textures/item/diamond_leggings.png', data: bl },
      { name: 'assets/minecraft/textures/item/diamond_boots.png', data: bb }
    ]);
    baixarBlob(new Blob([zip], { type: 'application/zip' }), p.pack);
    status(`Pacote Java exportado: ${p.pack} (layers 64×32 + ícones 16×16).`);
  }
  $('exp-pack').addEventListener('click', baixarPack);
  $('btn-pack').addEventListener('click', baixarPack);

  // Modelo pronto 3D: arrastar gira, roda dá zoom, botões fixam a vista.
  const canvasesModelo = [$('modelo-3d'), $('comparacao-atual'), $('comparacao-referencia'), $('avancado-classica'), $('avancado-modelo')];
  let arrastandoModelo = null;
  for (const canvasModelo of canvasesModelo) {
  canvasModelo.addEventListener('pointerdown', e => {
    arrastandoModelo = { x: e.clientX, y: e.clientY };
    canvasModelo.setPointerCapture(e.pointerId);
  });
  canvasModelo.addEventListener('pointermove', e => {
    if (!arrastandoModelo) return;
    estado.vista.yaw -= (e.clientX - arrastandoModelo.x) * 0.012;
    estado.vista.pitch = Math.max(-1.2, Math.min(1.2,
      estado.vista.pitch + (e.clientY - arrastandoModelo.y) * 0.008));
    arrastandoModelo = { x: e.clientX, y: e.clientY };
    desenharModelo();
  });
  const pararModelo = () => { arrastandoModelo = null; };
  canvasModelo.addEventListener('pointerup', pararModelo);
  canvasModelo.addEventListener('pointercancel', pararModelo);
  canvasModelo.addEventListener('wheel', e => {
    e.preventDefault();
    estado.vista.zoom = Math.max(0.55, Math.min(2.4,
      estado.vista.zoom * (e.deltaY < 0 ? 1.1 : 0.9)));
    desenharModelo();
  }, { passive: false });
  canvasModelo.addEventListener('keydown', e => {
    const passo = 0.18;
    if (e.key === 'ArrowLeft') estado.vista.yaw += passo;
    else if (e.key === 'ArrowRight') estado.vista.yaw -= passo;
    else if (e.key === 'ArrowUp') estado.vista.pitch = Math.min(1.2, estado.vista.pitch + passo / 2);
    else if (e.key === 'ArrowDown') estado.vista.pitch = Math.max(-1.2, estado.vista.pitch - passo / 2);
    else return;
    e.preventDefault();
    desenharModelo();
  });
  }
  document.querySelectorAll('[data-vista]').forEach(botao => {
    botao.addEventListener('click', () => {
      const vista = M.VIEWS[botao.dataset.vista];
      if (!vista) return;
      estado.vista.yaw = vista.yaw;
      estado.vista.pitch = vista.pitch;
      desenharModelo();
      status('Modelo 3D: vista ' + vista.label + '.');
    });
  });
  $('modelo-reset').addEventListener('click', () => {
    estado.vista = { yaw: M.VIEWS.tresQuartos.yaw, pitch: M.VIEWS.tresQuartos.pitch, zoom: 1 };
    desenharModelo();
  });
  let giroAutomatico = null;
  $('modelo-girar').addEventListener('change', e => {
    if (giroAutomatico) { clearInterval(giroAutomatico); giroAutomatico = null; }
    if (e.target.checked) {
      giroAutomatico = setInterval(() => {
        if (arrastandoModelo) return;
        estado.vista.yaw -= 0.03;
        desenharModelo();
      }, 50);
    }
  });


  // ---- Design avançado volumétrico ----
  function avancadoStatus(msg) { $('avancado-status').textContent = msg; }
  function definirModo(avancada) {
    estado.modoAvancado = avancada;
    $('modo-classica').setAttribute('aria-pressed', String(!avancada));
    $('modo-avancada').setAttribute('aria-pressed', String(avancada));
    avancadoStatus(avancada
      ? 'Modo avançado: espessura real no modelo customizado exportável.'
      : 'Modo clássico: a fábrica 64×32 continua principal; o volumétrico segue ao lado para comparar/exportar.');
    desenharAvancado();
  }
  $('modo-classica').addEventListener('click', () => definirModo(false));
  $('modo-avancada').addEventListener('click', () => definirModo(true));
  $('preset-avancado').addEventListener('change', () => {
    aplicarPresetAvancado();
    gerar();
    avancadoStatus('Preset volumétrico aplicado: ' + estado.avancado.presetLabel + '.');
  });
  $('espessura').addEventListener('input', () => { atualizarAvancado(); desenharAvancado(); });
  $('modulos-avancados').addEventListener('change', () => { atualizarAvancado(); desenharAvancado(); });
  for (const id of ['cor-primaria', 'cor-secundaria', 'cor-acento', 'estilo', 'semente']) {
    $(id).addEventListener('input', () => { atualizarAvancado(); desenharAvancado(); });
    $(id).addEventListener('change', () => { atualizarAvancado(); desenharAvancado(); });
  }
  $('btn-variacao-avancada').addEventListener('click', () => {
    $('btn-semente').click();
    gerar();
    avancadoStatus('Nova variação volumétrica gerada com a semente “' + estado.avancado.seed + '”.');
  });
  $('btn-aplicar-vanilla').addEventListener('click', () => {
    snapshotHistorico();
    const resultado = A.generateVanillaSimulation({
      design: estado.avancado,
      classicPreset: $('preset').value
    });
    estado.layer1 = resultado.layer1;
    estado.layer2 = resultado.layer2;
    estado.icons = resultado.icons;
    desenharTudo();
    avancadoStatus('Espessura simulada aplicada nas layers vanilla 64×32: placas, bevel, costuras e sombra. Isso não cria geometria nova no resource pack Java.');
    status('Textura vanilla atualizada com simulação de volume, pronta para editar/exportar.');
  });
  document.querySelectorAll('[data-vista-avancada]').forEach(botao => {
    botao.addEventListener('click', () => {
      const vista = M.VIEWS[botao.dataset.vistaAvancada];
      if (!vista) return;
      estado.vista.yaw = vista.yaw;
      estado.vista.pitch = vista.pitch;
      desenharModelo();
      avancadoStatus('Modelo volumétrico: vista ' + vista.label + '.');
    });
  });
  function baixarTexto(texto, nome, tipo) {
    baixarBlob(new Blob([texto], { type: tipo || 'application/json;charset=utf-8' }), nome);
    avancadoStatus('Exportado ' + nome + '.');
  }
  function nomeAvancado(sufixo) {
    return plano().slug + '_volumetrica_' + sufixo;
  }
  $('exp-atlas').addEventListener('click', () =>
    baixarPng(estado.avancado.atlas.data, 256, 256, nomeAvancado('atlas_256x256.png')));
  $('exp-blockbench').addEventListener('click', () => baixarTexto(
    JSON.stringify(A.exportBlockbench(estado.avancado, nomeAvancado('atlas_256x256.png')), null, 2),
    nomeAvancado('modelo.bbmodel')));
  $('exp-bedrock').addEventListener('click', () => baixarTexto(
    JSON.stringify(A.exportBedrockGeometry(estado.avancado), null, 2),
    nomeAvancado('bedrock.geo.json')));
  $('exp-geckolib').addEventListener('click', () => baixarTexto(
    JSON.stringify(A.exportGeckoLibGeometry(estado.avancado), null, 2),
    nomeAvancado('geckolib.geo.json')));
  $('exp-receita').addEventListener('click', () => baixarTexto(
    JSON.stringify(estado.avancado.recipe, null, 2), nomeAvancado('receita.json')));

  // ---- Modelo de referência / comparação (somente visualização) ----
  function refStatus(msg) { $('ref-status').textContent = msg; }

  function selecionarReferencia() {
    const escolha = $('modelo-referencia').value;
    if (escolha === 'evangeline') {
      estado.modeloRef = R.decodeReferenceModel('evangeline');
      refStatus('Referência carregada: Evangeline ASJ NET (modelo gerado). Somente visualização; a armadura em edição não foi alterada.');
    } else if (escolha === 'customizado') {
      estado.modeloRef = {
        id: 'customizado', label: 'Modelo customizado',
        layer1: estado.customRef.layer1, layer2: estado.customRef.layer2
      };
      refStatus(estado.customRef.tem1 || estado.customRef.tem2
        ? 'Referência customizada ativa, somente visualização.'
        : 'Envie a layer 1 e/ou a layer 2 em PNG 64×32 para visualizar. Nada é sobrescrito.');
    } else {
      estado.modeloRef = null;
      refStatus('Nenhum modelo de referência selecionado.');
    }
    desenharComparacao();
  }
  $('modelo-referencia').addEventListener('change', selecionarReferencia);

  function carregarLayerReferencia(numero, arquivo) {
    if (!arquivo) return;
    if (arquivo.type && arquivo.type !== 'image/png') {
      refStatus(`Layer ${numero} recusada: envie um arquivo PNG de exatamente 64×32.`);
      return;
    }
    const img = new Image();
    img.onload = () => {
      const validacao = C.validateLayerDimensions(img.width, img.height);
      URL.revokeObjectURL(img.src);
      if (!validacao.ok) {
        refStatus(validacao.error + ' A referência anterior foi mantida e a armadura em edição não foi alterada.');
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = C.WIDTH; canvas.height = C.HEIGHT;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0);
      const dados = ctx.getImageData(0, 0, C.WIDTH, C.HEIGHT).data;
      if (numero === 1) { estado.customRef.layer1 = dados; estado.customRef.tem1 = true; }
      else { estado.customRef.layer2 = dados; estado.customRef.tem2 = true; }
      $('modelo-referencia').value = 'customizado';
      selecionarReferencia();
      refStatus(`Layer ${numero} de referência carregada (64×32), somente visualização. A armadura em edição não foi alterada.`);
    };
    img.onerror = () => refStatus(`Não consegui ler a layer ${numero}. Envie um PNG válido de exatamente 64×32.`);
    img.src = URL.createObjectURL(arquivo);
  }
  $('ref-layer1').addEventListener('change', e => carregarLayerReferencia(1, e.target.files[0]));
  $('ref-layer2').addEventListener('change', e => carregarLayerReferencia(2, e.target.files[0]));

  function removerLayerReferencia(numero) {
    if (numero === 1) { estado.customRef.layer1 = C.blankLayer(); estado.customRef.tem1 = false; $('ref-layer1').value = ''; }
    else { estado.customRef.layer2 = C.blankLayer(); estado.customRef.tem2 = false; $('ref-layer2').value = ''; }
    if ($('modelo-referencia').value === 'customizado') selecionarReferencia();
    refStatus(`Layer ${numero} de referência removida. A armadura em edição não foi alterada.`);
  }
  $('ref-remover-1').addEventListener('click', () => removerLayerReferencia(1));
  $('ref-remover-2').addEventListener('click', () => removerLayerReferencia(2));

  $('fidelidade-base').addEventListener('input', e => {
    $('fidelidade-valor').textContent = e.target.value + '% fiel à base';
  });

  $('btn-gerar-base').addEventListener('click', () => {
    if (!estado.modeloRef) {
      refStatus('Selecione ou envie um modelo de referência antes de gerar a partir dele.');
      return;
    }
    // Cópia da base: a referência permanece intacta para comparar.
    const base = {
      id: estado.modeloRef.id, label: estado.modeloRef.label,
      layer1: estado.modeloRef.layer1.slice(), layer2: estado.modeloRef.layer2.slice()
    };
    snapshotHistorico();
    const resultado = C.deriveFromBase(base, {
      preset: $('preset').value,
      primary: $('cor-primaria').value,
      secondary: $('cor-secundaria').value,
      accent: $('cor-acento').value,
      style: $('estilo').value,
      seed: $('semente').value,
      fidelity: Number($('fidelidade-base').value) / 100
    });
    estado.layer1 = resultado.layer1;
    estado.layer2 = resultado.layer2;
    estado.icons = resultado.icons;
    desenharTudo();
    refStatus(`Novo conjunto gerado a partir de “${base.label}”, mantendo estrutura UV, silhueta e distribuição das peças. A referência continua intacta ao lado para comparar.`);
    status('Conjunto derivado da base pronto para editar/exportar (layer 1 e 2 em 64×32).');
  });


  preencherSelects();
  aplicarPreset();
  aplicarPresetAvancado();
  document.documentElement.style.setProperty('--zoom', $('zoom').value + 'px');
  selecionarReferencia();
  gerar();
  estado.undo = []; // o conjunto inicial não é uma edição do usuário
})();
