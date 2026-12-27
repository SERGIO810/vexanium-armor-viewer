/* Interface da Fábrica de Armaduras. Toda a lógica de pixels vive em armor-core.js. */
(function () {
  'use strict';
  const C = window.ArmorCore;
  const M = window.ArmorModel3D;
  const R = window.ArmorReferences;
  const A = window.ArmorAdvanced;
  const S = window.ArmorSymbiont;
  const FX = window.ArmorCleanEffects;
  const SC = window.ArmorScale;
  const RM = window.ArmorRenderModes;
  const CL = window.ArmorClasses;
  const ST = window.ArmorStudio;
  const FH = window.ArmorFreehand;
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
    modoAvancado: true,
    // Modo de renderização/exportação: 'vanilla' | 'geckolib' (mesmo design).
    modoRender: 'geckolib',
    animacaoPausada: window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    animacaoRaf: null,
    animacaoUltimo: 0,
    cacheAnimacao: null,
    // Classe/arquétipo + capa + sementes/travas por parte.
    classeState: CL.createDesignState('evangeline', 'vexanium-1', null,
      ST.taxonomyForLine('evangeline')),
    menu: ST.createMenuState('guiado'),
    capaLayer: C.blankLayer(),
    espelhar: false,
    formaInicio: null,
    baseManual: null,
    vistaModelo: 'ladoALado',
    selecao: null,
    selecaoInicio: null,
    selecaoArrastando: null,
    clipboardSelecao: null,
    editorView: { zoom: 14, panX: 64, panY: 32 },
    panInicio: null,
    // Fluxo de jogo: escolher personagem -> personalizar por parte.
    fluxo: ST.createGameFlow('evangeline'),
    personagensSalvos: ST.createCharacterSlots(),
    categoriaAtual: 'visor',
    conjuntosSalvos: {}
  };

  preencherSelects();
  const editor = $('editor');
  const ectx = editor.getContext('2d');
  ectx.imageSmoothingEnabled = false;

  function status(msg) { $('status').textContent = msg; }
  function dadosLayer(n) { return n === 1 ? estado.layer1 : n === 2 ? estado.layer2 : estado.capaLayer; }

  function preencherSelects() {
    $('preset').innerHTML = Object.entries(C.PRESETS)
      .map(([k, p]) => `<option value="${k}">${p.label}</option>`).join('');
    $('estilo').innerHTML = Object.entries(C.STYLES)
      .map(([k, label]) => `<option value="${k}">${label}</option>`).join('');
    $('preset-avancado').innerHTML = Object.entries(A.ADVANCED_PRESETS)
      .map(([k, p]) => `<option value="${k}">${p.label}</option>`).join('');
    // Biblioteca de dependências: preenchida por classe em
    // atualizarBibliotecaUI() — nunca a lista global de módulos.
    $('classe').innerHTML = ST.CHARACTERS.map(line => {
      const k = ST.LINES[line].classId;
      return `<option value="${k}">${CL.CLASSES[k].label}</option>`;
    }).join('');
    $('capa-emblema').innerHTML = Object.entries(CL.EMBLEMS)
      .map(([k, label]) => `<option value="${k}">${label}</option>`).join('');
    $('linha-principal').innerHTML = ST.CHARACTERS
      .map(k => `<button type="button" data-line="${k}" aria-pressed="false">${ST.LINES[k].label}</button>`).join('');
    $('efeito-taxonomia').innerHTML = Object.entries(ST.EFFECTS)
      .map(([k, def]) => `<button type="button" data-effect-tax="${k}" aria-pressed="false">${def.label}</button>`).join('');
    $('parte-guiada').innerHTML = Object.entries(CL.PARTS)
      .map(([k, label]) => `<option value="${k}">${label}</option>`).join('');
    $('parte-guiada').value = 'visor';
    $('personagens-grade').innerHTML = ST.CHARACTERS.map(line => {
      const card = ST.characterCard(line);
      return `<button type="button" class="personagem-carta" role="option"
        data-personagem="${line}" aria-selected="false"
        aria-label="Escolher personagem ${card.label}">
        <canvas width="144" height="200" data-personagem-canvas="${line}"
          aria-hidden="true"></canvas>
        <strong>${card.label}</strong>
        <span class="personagem-tags">${card.tags.join(' · ')}</span>
        <span class="personagem-acessorios">${card.accessories.join(' · ')}</span>
        <span class="personagem-paleta">${card.palette.map(cor =>
          `<i style="background:${cor}"></i>`).join('')}</span>
      </button>`;
    }).join('');
    $('partes-rolagem').innerHTML = Object.entries(CL.PARTS)
      .map(([k, label]) => `<div class="parte-item" data-parte-item="${k}">
        <strong>${label}</strong>
        <span class="variante-nav">
          <button type="button" data-anterior="${k}"
            aria-label="Variante anterior de ${label}">◀</button>
          <span class="variante" data-variante="${k}"></span>
          <button type="button" data-proxima="${k}"
            aria-label="Próxima variante de ${label}">▶</button>
        </span>
        <span class="origem-variante" data-origem="${k}"></span>
        <div class="miniaturas" data-miniaturas="${k}"
          aria-label="Miniaturas das variantes de ${label} dentro do tema"></div>
        <span class="nota">Tema: só este personagem (escopo fechado)</span>
        <span class="acoes-parte">
          <button type="button" data-rolar="${k}">🎲 Rolar</button>
          <label><input type="checkbox" data-trava="${k}"> Travar</label>
        </span>
        <span class="semente-parte" data-semente-parte="${k}"></span>
      </div>`).join('');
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
    estado.undo.push({ layer1: estado.layer1.slice(), layer2: estado.layer2.slice(), capa: estado.capaLayer.slice() });
    if (estado.undo.length > 60) estado.undo.shift();
    estado.redo = [];
  }

  function gerar(opcoes) {
    if (!opcoes || opcoes.historico !== false) snapshotHistorico();
    const resultado = $('preset').value === 'simbionte'
      ? S.generateSymbiontLayers({
          seed: $('semente').value, phase: 0.12,
          pulseIntensity: Number($('pulso-intensidade').value),
          visual: visualAtual()
        })
      : C.generateArmor({
          preset: $('preset').value,
          primary: $('cor-primaria').value,
          secondary: $('cor-secundaria').value,
          accent: $('cor-acento').value,
          style: $('estilo').value,
          seed: $('semente').value,
          visual: visualAtual()
        });
    sincronizarSementeBase();
    const comClasse = $('preset').value === 'simbionte'
      ? resultado
      : CL.paintClassLayers(resultado, designClasseAtual());
    // Efeito visível no clássico: pontos focais na cor de acento assumem
    // a cor do tema (antes trocar o efeito não mudava nenhum pixel).
    const efeitoL1 = FX.applyEffectToLayer(comClasse.layer1, $('cor-acento').value, visualAtual());
    const efeitoL2 = FX.applyEffectToLayer(comClasse.layer2, $('cor-acento').value, visualAtual());
    estado.layer1 = efeitoL1.data;
    estado.layer2 = efeitoL2.data;
    estado.icons = comClasse.icons;
    estado.capaLayer = CL.capeTexture(designClasseAtual()).data.slice();
    atualizarAvancado();
    atualizarPartesUI();
    desenharTudo();
    status(`Conjunto gerado: layer 1 e 2 em 64×32, ícones 16×16 (semente “${resultado.meta.seed}”).`);
  }

  function desenharEditor() {
    const view = estado.editorView;
    const w = editor.width, h = editor.height;
    ectx.clearRect(0, 0, w, h);
    const desenharLayer = (dados, alpha) => {
      ectx.globalAlpha = alpha;
      for (let y = 0; y < C.HEIGHT; y++) for (let x = 0; x < C.WIDTH; x++) {
        const [r, g, b, a] = C.getPixel(dados, x, y);
        if (a === 0) continue;
        const pos = FH.pixelToScreen(view, x, y);
        ectx.fillStyle = `rgba(${r},${g},${b},${a / 255})`;
        ectx.fillRect(pos.x, pos.y, pos.size, pos.size);
      }
      ectx.globalAlpha = 1;
    };
    // Ghost da outra layer por baixo, layer atual por cima.
    const ghostAlpha = Number($('ghost-opacidade').value) / 100;
    if (ghostAlpha > 0 && estado.layer !== 'capa') {
      desenharLayer(dadosLayer(estado.layer === 1 ? 2 : 1), ghostAlpha);
    }
    desenharLayer(dadosLayer(estado.layer),
      Number($('layer-opacidade').value) / 100);
    // Grade de 1 pixel.
    if ($('mostrar-grade').checked && view.zoom >= 6) {
      ectx.strokeStyle = 'rgba(148,197,255,.22)';
      ectx.lineWidth = 1;
      ectx.beginPath();
      for (let x = 0; x <= C.WIDTH; x++) {
        const px = view.panX + x * view.zoom;
        ectx.moveTo(px + .5, view.panY); ectx.lineTo(px + .5, view.panY + C.HEIGHT * view.zoom);
      }
      for (let y = 0; y <= C.HEIGHT; y++) {
        const py = view.panY + y * view.zoom;
        ectx.moveTo(view.panX, py + .5); ectx.lineTo(view.panX + C.WIDTH * view.zoom, py + .5);
      }
      ectx.stroke();
    }
    // Guias UV nomeadas por peça/face.
    if ($('mostrar-guias').checked && estado.layer !== 'capa') {
      const cores = { head: '#22d3ee', headOverlay: '#67e8f9', body: '#facc15', arm: '#4ade80', leg: '#fb923c' };
      ectx.font = '600 11px system-ui, sans-serif';
      for (const f of C.ALL_FACES) {
        const x = view.panX + f.x * view.zoom, y = view.panY + f.y * view.zoom;
        ectx.strokeStyle = cores[f.box];
        ectx.lineWidth = 1.5;
        ectx.strokeRect(x + .75, y + .75, f.w * view.zoom - 1.5, f.h * view.zoom - 1.5);
        if (view.zoom >= 9 && f.w * view.zoom >= 44) {
          const rotulo = f.label;
          const tw = ectx.measureText(rotulo).width + 6;
          ectx.fillStyle = 'rgba(2,8,20,.82)';
          ectx.fillRect(x + 2, y + 2, Math.min(tw, f.w * view.zoom - 4), 15);
          ectx.fillStyle = cores[f.box];
          ectx.fillText(rotulo, x + 5, y + 13, f.w * view.zoom - 8);
        }
      }
    }
    // Seleção retangular.
    if (estado.selecao) {
      const r = estado.selecao;
      ectx.strokeStyle = '#f472b6';
      ectx.lineWidth = 2;
      ectx.setLineDash([6, 4]);
      ectx.strokeRect(view.panX + r.x * view.zoom, view.panY + r.y * view.zoom,
        r.w * view.zoom, r.h * view.zoom);
      ectx.setLineDash([]);
    }
  }
  function posicionarGuias() { desenharEditor(); }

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
    return render;
  }

  function renderVolumetricoCentro(fase) {
    const canvas = $('modelo-volumetrico');
    if (!canvas || !estado.avancado) return;
    const atlasFase = FX.applyEffectToAtlas(
      estado.avancado, fase == null ? 0.12 : fase, visualAtual());
    const render = A.renderAdvanced(estado.avancado, {
      width: canvas.width, height: canvas.height,
      yaw: estado.vista.yaw, pitch: estado.vista.pitch, zoom: estado.vista.zoom,
      background: [10, 19, 34, 255], atlas: atlasFase, capePhase: 0.18,
      effects: estado.animacaoPausada || estado.modoRender === 'vanilla'
        ? Object.assign({}, efeitosAtuais(), { time: 1.35 }) : null
    });
    canvas.getContext('2d').putImageData(
      new ImageData(render.data, render.width, render.height), 0, 0);
    $('legenda-volumetrico-centro').textContent =
      'Volumétrico do ' + (estado.avancado.classDesign
        ? estado.avancado.classDesign.lineLabel : 'personagem') +
      ' · ' + SC.formatSize(estado.avancado.bounds.size) +
      ' · ' + estado.avancado.recipe.modules.length + ' módulos · mesma escala do clássico';
  }
  function definirVistaModelo(modo) {
    estado.vistaModelo = ST.normalizeViewMode(modo);
    const perfil = ST.VIEW_MODES[estado.vistaModelo];
    $('modelos-centro').dataset.vistaModeloAtual = estado.vistaModelo;
    $('figura-classico').hidden = !perfil.showsClassic;
    $('figura-volumetrico').hidden = !perfil.showsVolumetric;
    document.querySelectorAll('[data-vista-modelo]').forEach(botao =>
      botao.setAttribute('aria-pressed',
        String(botao.dataset.vistaModelo === estado.vistaModelo)));
    desenharModelo();
  }
  function desenharModelo() {
    // Só redesenha o que está visível: comparação e avançado vivem em
    // áreas ocultas e custavam vários renders por clique.
    renderizarEm($('modelo-3d'), estado.layer1, estado.layer2);
    renderVolumetricoCentro();
    if (estado.menu.activeArea === 'comparar') desenharComparacao();
    if (['partes', 'efeitos', 'itens'].includes(estado.menu.activeArea)) {
      desenharAvancado();
    }
  }

  function modulosSelecionados() {
    // Relevo ativo = só o que a biblioteca da classe selecionou.
    return designClasseAtual().modules.slice();
  }
  const EMBLEMAS_CLASSE = {
    samurai: ['lua', 'chama', 'nenhum'], ninja: ['lua', 'nenhum'],
    ciborgue: ['engrenagem', 'nenhum'], meka: ['engrenagem', 'nenhum'],
    darkMedieval: ['chama', 'olho', 'nenhum'],
    sagrado: ['chama', 'nenhum'], arcanoAlmas: ['runa', 'lua', 'nenhum'],
    evangeline: ['sinal', 'nenhum'], simbionte: ['olho', 'nenhum'],
    morte: ['lua', 'olho', 'nenhum']
  };
  // Ícones de seleção = biblioteca da classe ativa, e só dela.
  // Trocar de classe troca a biblioteca inteira (capa incluída).
  function atualizarBibliotecaUI() {
    const design = designClasseAtual();
    const caixa = $('modulos-avancados');
    if (!caixa) return;
    $('biblioteca-titulo').textContent =
      'Biblioteca do ' + design.lineLabel + ' — dependências da classe';
    caixa.innerHTML = design.library.map(item =>
      `<label><input type="checkbox" data-biblioteca="${item.id}"` +
      (item.selected ? ' checked' : '') +
      `> <span aria-hidden="true">${item.icon}</span> ${item.label}</label>`).join('');
    $('biblioteca-nota').textContent =
      'Só dependências do ' + design.lineLabel + ': nenhum ícone de outra ' +
      'classe aparece aqui, e rolar sorteia só dentro desta biblioteca.';
    const capaItem = design.library.find(item => item.kind === 'capa');
    $('capa-titulo').textContent = capaItem
      ? capaItem.label + ' (biblioteca do ' + design.lineLabel + ')'
      : 'Capa do ' + design.lineLabel;
    const emblemas = EMBLEMAS_CLASSE[design.line] || ['nenhum'];
    const atual = $('capa-emblema').value;
    $('capa-emblema').innerHTML = emblemas
      .map(k => `<option value="${k}">${CL.EMBLEMS[k]}</option>`).join('');
    $('capa-emblema').value = emblemas.includes(atual)
      ? atual : emblemas[0];
  }

  function visualAtual() {
    return FX.normalizeDesign({
      theme: $('tema-efeito').value,
      outline: Number($('contorno').value),
      cleanliness: Number($('limpeza-visual').value),
      intensity: Number($('pulso-intensidade').value),
      speed: Number($('pulso-velocidade').value)
    });
  }
  function efeitosAtuais() {
    const visual = visualAtual();
    return {
      theme: visual.theme,
      intensity: visual.intensity,
      speed: visual.speed,
      pulseSpeed: visual.speed,
      pulseIntensity: visual.intensity,
      auraIntensity: Number($('aura-intensidade').value),
      soulIntensity: Number($('almas-intensidade').value)
    };
  }
  function atualizarOutputsEfeitos() {
    const e = efeitosAtuais();
    const visual = visualAtual();
    $('pulso-velocidade-valor').textContent =
      e.pulseSpeed.toLocaleString('pt-BR', { minimumFractionDigits: 1 }) + '×';
    $('pulso-intensidade-valor').textContent = Math.round(e.pulseIntensity * 100) + '%';
    $('aura-intensidade-valor').textContent = Math.round(e.auraIntensity * 100) + '%';
    $('almas-intensidade-valor').textContent = Math.round(e.soulIntensity * 100) + '%';
    $('contorno-valor').textContent = visual.outline + '% · ' +
      (visual.outline === 0 ? 'sem contorno' : visual.outline <= 30 ? 'borda fina e suave' : 'borda marcada');
    $('limpeza-valor').textContent = visual.cleanliness + '% limpo · ' +
      (visual.cleanliness >= 70 ? 'detalhe só nos pontos focais' : 'mais detalhe nas placas');
  }
  function ehSimbionte() {
    return !!(estado.avancado && estado.avancado.preset === 'simbionteParasita');
  }

  function designClasseAtual() {
    return CL.resolveDesign(estado.classeState, {
      primary: $('cor-primaria').value,
      secondary: $('cor-secundaria').value,
      accent: $('cor-acento').value
    });
  }
  function sincronizarSementeBase() {
    const base = $('semente').value || 'vexanium-1';
    if (estado.classeState.baseSeed === base) return;
    const anterior = estado.classeState;
    const novo = CL.createDesignState(anterior.classId, base, anterior.cape,
      anterior.taxonomy, anterior.archetype);
    novo.variety = anterior.variety;
    novo.extras = anterior.extras;
    for (const parte of Object.keys(CL.PARTS)) {
      novo.parts[parte].locked = anterior.parts[parte].locked;
      novo.parts[parte].counter = anterior.parts[parte].counter;
      novo.parts[parte].variant = anterior.parts[parte].variant;
      novo.parts[parte].origin = anterior.parts[parte].origin;
      novo.parts[parte].recent = anterior.parts[parte].recent || [];
      novo.parts[parte].seed = base + ':' + parte + ':' + novo.parts[parte].counter;
    }
    estado.classeState = CL.normalizeState(novo);
  }
  function sincronizarCapaUI() {
    const capa = estado.classeState.cape;
    $('capa-ativada').checked = capa.enabled;
    $('capa-comprimento').value = capa.length;
    $('capa-largura').value = capa.width;
    $('capa-rasgo').value = Math.round(capa.tear * 100);
    $('capa-ondulacao').value = Math.round(capa.wave * 100);
    $('capa-cor-externa').value = capa.outer;
    $('capa-cor-interna').value = capa.inner;
    $('capa-emblema').value = capa.emblem;
    atualizarOutputsCapa();
  }
  function atualizarOutputsCapa() {
    $('capa-comprimento-valor').textContent = $('capa-comprimento').value + ' px';
    $('capa-largura-valor').textContent = $('capa-largura').value + ' px';
    $('capa-rasgo-valor').textContent = $('capa-rasgo').value + '%';
    $('capa-ondulacao-valor').textContent = $('capa-ondulacao').value + '%';
  }
  function lerCapaUI() {
    estado.classeState = CL.setCape(estado.classeState, {
      enabled: $('capa-ativada').checked,
      length: Number($('capa-comprimento').value),
      width: Number($('capa-largura').value),
      tear: Number($('capa-rasgo').value) / 100,
      wave: Number($('capa-ondulacao').value) / 100,
      outer: $('capa-cor-externa').value,
      inner: $('capa-cor-interna').value,
      emblem: $('capa-emblema').value
    });
    atualizarOutputsCapa();
  }
  function atualizarTaxonomiaUI() {
    const taxonomy = estado.classeState.taxonomy;
    document.querySelectorAll('[data-line]').forEach(botao =>
      botao.setAttribute('aria-pressed', String(botao.dataset.line === taxonomy.line)));
    $('subestilo').innerHTML = ST.compatibleSubstyles(taxonomy.line)
      .map(k => `<button type="button" data-substyle="${k}" aria-pressed="${k === taxonomy.substyle}">${ST.SUBSTYLES[k].label}</button>`).join('');
    $('subestilo-descricao').textContent = ST.SUBSTYLES[taxonomy.substyle].description;
    const efeitosPermitidos = ST.LINES[taxonomy.line].effects || Object.keys(ST.EFFECTS);
    $('efeito-taxonomia').innerHTML = efeitosPermitidos
      .map(k => `<button type="button" data-effect-tax="${k}" aria-pressed="${k === taxonomy.effect}">${ST.EFFECTS[k].label}</button>`).join('');
    document.querySelectorAll('#tema-efeito option').forEach(opcao => {
      const efeito = Object.keys(ST.EFFECTS).find(k => ST.EFFECTS[k].theme === opcao.value);
      opcao.disabled = !efeito || !efeitosPermitidos.includes(efeito);
    });
    $('efeito-descricao').textContent = ST.EFFECTS[taxonomy.effect].description;
    $('criatividade').value = taxonomy.creativity;
    $('criatividade-valor').textContent = taxonomy.creativity + '%';
    const parte = $('parte-guiada').value || 'visor';
    const parteAtual = designClasseAtual().parts[parte];
    $('parte-guiada-atual').textContent = CL.PARTS[parte] + ' atual: “' +
      parteAtual.label + '” (' + parteAtual.originLabel +
      '). Rolar troca para outra silhueta do mesmo tema.';
  }
  function atualizarClasseUI() {
    const design = designClasseAtual();
    $('classe-descricao').textContent = design.lineLabel + ' → ' + design.substyleLabel +
      ' → ' + ST.EFFECTS[design.effect].label + '. ' + design.descricao +
      ' Materiais: ' + design.materiais + '. Peso: ' + design.peso + '.';
    $('classe-tags').innerHTML = design.tags.map(tag => `<span>${tag}</span>`).join('');
    const paleta = [design.colors.primary, design.colors.secondary, design.colors.accent,
      $('capa-cor-externa').value, $('capa-cor-interna').value, '#f8fafc', '#020617'];
    $('paleta-tema').innerHTML = [...new Set(paleta)].map(cor =>
      `<button type="button" data-cor-tema="${cor}" style="background:${cor}" aria-label="Usar cor ${cor}"></button>`).join('');
    atualizarTaxonomiaUI();
  }
  function atualizarArquetiposUI(design) {
    const caixa = $('arquetipos');
    if (!caixa) return;
    caixa.innerHTML = design.archetypes.map(a =>
      `<button type="button" class="arquetipo-carta${a.atual ? ' selecionada' : ''}"
        data-arquetipo="${a.id}" aria-pressed="${a.atual}"
        aria-label="Usar arquétipo ${a.label}">
        <strong>${a.label}</strong>
        <span>${a.description}</span>
        <span class="personagem-paleta">${[a.colors.primary, a.colors.secondary, a.colors.accent]
          .map(cor => `<i style="background:${cor}"></i>`).join('')}</span>
      </button>`).join('');
    const extrasCaixa = $('extras-sacerdote');
    if (extrasCaixa) {
      extrasCaixa.hidden = design.line !== 'sagrado';
      $('extra-aureola').checked = !!design.extras.halo;
      $('extra-asas').checked = !!design.extras.asas;
    }
    $('variedade-status').textContent = design.variety.rotulo +
      ' · ' + design.variety.rolls + ' rolagens nesta sessão do personagem.';
    const cobertura = CL.coverageMatrix({ lines: [design.line] })[design.line];
    const minimos = Object.values(cobertura).flatMap(a =>
      Object.values(a.partes).map(info => info.total));
    $('cobertura-status').textContent = 'Verificação profunda: 3 arquétipos × ' +
      Object.keys(CL.PARTS).length + ' partes, de ' + Math.min(...minimos) +
      ' a ' + Math.max(...minimos) + ' variantes distintas por parte — nenhuma parte com variante única.';
  }
  function aplicarArquetipoUI(archetypeId) {
    estado.classeState = CL.setArchetype(estado.classeState, archetypeId);
    const design = designClasseAtual();
    const archetype = CL.archetypeDef(design.line, design.archetype);
    $('cor-primaria').value = archetype.colors.primary;
    $('cor-secundaria').value = archetype.colors.secondary;
    $('cor-acento').value = archetype.colors.accent;
    $('cor-pincel').value = archetype.colors.accent;
    $('tema-efeito').value = ST.EFFECTS[design.effect].theme;
    sincronizarCapaUI();
    gerar({ historico: false });
    const mensagem = 'Arquétipo: ' + design.archetypeLabel + ' — ' +
      design.archetypeDescription;
    $('rolagem-status').textContent = mensagem;
    status(mensagem);
  }
  function atualizarPartesUI() {
    const design = designClasseAtual();
    for (const parte of Object.keys(CL.PARTS)) {
      const variante = document.querySelector(`[data-variante="${parte}"]`);
      const semente = document.querySelector(`[data-semente-parte="${parte}"]`);
      const trava = document.querySelector(`[data-trava="${parte}"]`);
      const botao = document.querySelector(`[data-rolar="${parte}"]`);
      if (variante) variante.textContent = design.parts[parte].label;
      const origem = document.querySelector(`[data-origem="${parte}"]`);
      if (origem) origem.textContent = 'Tema: ' + design.parts[parte].originLabel;
      const item = document.querySelector(`[data-parte-item="${parte}"]`);
      if (item) item.classList.toggle('selecionada', parte === estado.categoriaAtual);
      for (const sel of ['data-anterior', 'data-proxima']) {
        const seta = document.querySelector(`[${sel}="${parte}"]`);
        if (seta) seta.disabled = design.parts[parte].locked;
      }
      desenharMiniaturas(parte, design);
      if (semente) semente.textContent = 'semente: ' + design.parts[parte].seed;
      if (trava) trava.checked = design.parts[parte].locked;
      if (botao) botao.disabled = design.parts[parte].locked;
    }
    atualizarArquetiposUI(design);
    atualizarClasseUI();
  }
  function aplicarClasse(classId, taxonomyPatch) {
    const taxonomy = taxonomyPatch
      ? ST.normalizeTaxonomy(taxonomyPatch)
      : ST.taxonomyForLine(Object.keys(ST.LINES).find(k => ST.LINES[k].classId === classId) || 'evangeline');
    const def = CL.classDef(taxonomy.classId);
    estado.classeState = CL.createDesignState(taxonomy.classId,
      $('semente').value || 'vexanium-1', null, taxonomy);
    const archetype = CL.archetypeDef(taxonomy.line, estado.classeState.archetype);
    $('classe').value = estado.classeState.classId;
    $('cor-primaria').value = archetype.colors.primary;
    $('cor-secundaria').value = archetype.colors.secondary;
    $('cor-acento').value = archetype.colors.accent;
    $('cor-pincel').value = archetype.colors.accent;
    $('estilo').value = def.style;
    $('tema-efeito').value = ST.EFFECTS[taxonomy.effect].theme;
    $('espessura').value = designClasseAtual().thickness;
    sincronizarCapaUI();
    atualizarBibliotecaUI();
    atualizarPartesUI();
  }
  function rolarParteUI(parte) {
    estado.categoriaAtual = parte;
    const antes = designClasseAtual().parts[parte].label;
    const resultado = CL.rollPart(estado.classeState, parte);
    if (!resultado.rolled) {
      $('rolagem-status').textContent =
        CL.PARTS[parte] + ' está travada: destrave para rolar.';
      return;
    }
    estado.classeState = resultado.state;
    gerar();
    const depois = designClasseAtual().parts[parte].label;
    const mensagem = CL.PARTS[parte] + ': “' + antes + '” → “' + depois +
      '” (' + resultado.originLabel + '). As outras partes não mudaram.';
    $('rolagem-status').textContent = mensagem;
    $('parte-guiada-atual').textContent = mensagem;
    status(mensagem);
  }


  // ---- Miniaturas das variantes da categoria (dentro do tema) ----
  function desenharMiniaturas(parte, design) {
    const caixa = document.querySelector(`[data-miniaturas="${parte}"]`);
    if (!caixa) return;
    const entries = CL.uniqueEligibleEntries(estado.classeState, parte);
    const chave = [design.line, design.substyle, design.effect,
      design.taxonomy.secondaryLine, design.taxonomy.secondaryWeight,
      design.parts[parte].theme, $('cor-primaria').value,
      $('cor-secundaria').value, $('cor-acento').value,
      $('semente').value, $('preset').value].join('|');
    if (caixa.dataset.chave !== chave) {
      caixa.dataset.chave = chave;
      caixa.innerHTML = entries.map(entry =>
        `<button type="button" class="miniatura"
          data-miniatura-parte="${parte}" data-miniatura-variante="${entry.variant}"
          title="${entry.label} — ${CL.originLabel(entry.origin)}"
          aria-label="Usar ${entry.label} em ${CL.PARTS[parte]}">
          <canvas width="24" height="32"></canvas><span>${entry.label}</span>
        </button>`).join('');
      caixa.querySelectorAll('.miniatura').forEach(botao => {
        const variante = botao.dataset.miniaturaVariante;
        const temp = JSON.parse(JSON.stringify(estado.classeState));
        temp.parts[parte].variant = variante;
        temp.parts[parte].locked = false;
        const designTemp = CL.resolveDesign(temp, {
          primary: $('cor-primaria').value,
          secondary: $('cor-secundaria').value,
          accent: $('cor-acento').value
        });
        const pintado = CL.paintClassLayers(
          { layer1: estado.layer1.slice(), layer2: estado.layer2.slice() },
          designTemp);
        const canvas = botao.querySelector('canvas');
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = '#2b3a52';
        ctx.fillRect(8, 0, 8, 8); ctx.fillRect(8, 8, 8, 12);
        ctx.fillRect(4, 8, 4, 12); ctx.fillRect(16, 8, 4, 12);
        ctx.fillRect(8, 20, 4, 12); ctx.fillRect(12, 20, 4, 12);
        const lado = parte === 'capa' ? 'back' : 'front';
        copiarFace(ctx, pintado.layer2, 'body', lado, 8, 8, false);
        copiarFace(ctx, pintado.layer2, 'leg', lado, 8, 20, false);
        copiarFace(ctx, pintado.layer2, 'leg', lado, 12, 20, true);
        copiarFace(ctx, pintado.layer1, 'body', lado, 8, 8, false);
        copiarFace(ctx, pintado.layer1, 'arm', lado, 4, 8, false);
        copiarFace(ctx, pintado.layer1, 'arm', lado, 16, 8, true);
        copiarFace(ctx, pintado.layer1, 'leg', lado, 8, 20, false);
        copiarFace(ctx, pintado.layer1, 'leg', lado, 12, 20, true);
        copiarFace(ctx, pintado.layer1, 'head', lado, 8, 0, false);
        copiarFace(ctx, pintado.layer1, 'headOverlay', lado, 8, 0, false);
      });
    }
    caixa.querySelectorAll('.miniatura').forEach(botao => {
      const atual = botao.dataset.miniaturaVariante === design.parts[parte].variant;
      botao.classList.toggle('atual', atual);
      botao.setAttribute('aria-pressed', String(atual));
      botao.disabled = design.parts[parte].locked;
    });
  }

  function passoParteUI(parte, direcao) {
    estado.categoriaAtual = parte;
    const resultado = CL.stepPart(estado.classeState, parte, direcao);
    if (!resultado.stepped) {
      $('rolagem-status').textContent = CL.PARTS[parte] +
        ' está travada: destrave (L) para trocar a variante.';
      atualizarPartesUI();
      return;
    }
    estado.classeState = resultado.state;
    gerar();
    const mensagem = CL.PARTS[parte] + ' ' + (resultado.index + 1) + '/' +
      resultado.total + ': “' + resultado.toLabel + '” (' +
      resultado.originLabel + ').';
    $('rolagem-status').textContent = mensagem;
    status(mensagem);
  }
  function escolherVarianteUI(parte, variante) {
    estado.categoriaAtual = parte;
    const resultado = CL.setVariant(estado.classeState, parte, variante);
    if (!resultado.changed) {
      atualizarPartesUI();
      $('rolagem-status').textContent = resultado.toLabel
        ? CL.PARTS[parte] + ': “' + resultado.toLabel + '” já está selecionada.'
        : CL.PARTS[parte] + ' está travada ou a variante não é deste personagem.';
      return;
    }
    estado.classeState = resultado.state;
    gerar();
    $('rolagem-status').textContent = CL.PARTS[parte] + ': “' +
      resultado.toLabel + '” (' + resultado.originLabel + ').';
  }

  // ---- Fluxo de jogo: personagem -> personalizar ----
  function snapshotAtual() {
    return {
      classeState: JSON.parse(JSON.stringify(estado.classeState)),
      preset: $('preset').value, estilo: $('estilo').value,
      presetAvancado: $('preset-avancado').value,
      semente: $('semente').value,
      cores: { primaria: $('cor-primaria').value,
        secundaria: $('cor-secundaria').value, acento: $('cor-acento').value },
      espessura: $('espessura').value, modulos: modulosSelecionados(),
      biblioteca: estado.classeState.library.selected.slice(),
      temaEfeito: $('tema-efeito').value,
      contorno: $('contorno').value, limpeza: $('limpeza-visual').value,
      nomeConjunto: $('nome-conjunto').value
    };
  }
  function restaurarSnapshot(snap) {
    if (!snap) return false;
    // Snapshot antigo/localStorage: arma ou viseira estrangeira
    // guardada não volta — normaliza antes de aplicar.
    estado.classeState = CL.normalizeState(
      JSON.parse(JSON.stringify(snap.classeState)));
    $('preset').value = snap.preset || 'asj';
    $('estilo').value = snap.estilo || $('estilo').value;
    $('preset-avancado').value = snap.presetAvancado || 'evangelineMeka';
    $('semente').value = snap.semente || 'vexanium-1';
    if (snap.cores) {
      $('cor-primaria').value = snap.cores.primaria;
      $('cor-secundaria').value = snap.cores.secundaria;
      $('cor-acento').value = snap.cores.acento;
      $('cor-pincel').value = snap.cores.acento;
    }
    if (snap.espessura) $('espessura').value = snap.espessura;
    if (Array.isArray(snap.biblioteca)) {
      // Snapshot antigo/estrangeiro: só itens da biblioteca atual entram.
      const norm = CL.normalizeLibrary(estado.classeState.taxonomy.line,
        snap.biblioteca);
      estado.classeState.library.selected = norm.selected;
    }
    if (snap.temaEfeito) $('tema-efeito').value = snap.temaEfeito;
    if (snap.contorno != null) $('contorno').value = snap.contorno;
    if (snap.limpeza != null) $('limpeza-visual').value = snap.limpeza;
    if (snap.nomeConjunto) $('nome-conjunto').value = snap.nomeConjunto;
    $('classe').value = estado.classeState.classId;
    sincronizarCapaUI();
    atualizarBibliotecaUI();
    atualizarPartesUI();
    gerar({ historico: false });
    return true;
  }
  function guardarPersonagemAtual() {
    const line = estado.classeState.taxonomy.line;
    estado.personagensSalvos = ST.storeCharacterSlot(
      estado.personagensSalvos, line, snapshotAtual());
  }
  function atualizarPersonagemUI() {
    const line = estado.fluxo.selectedLine;
    const card = ST.characterCard(line);
    document.querySelectorAll('[data-personagem]').forEach(botao => {
      const selecionado = botao.dataset.personagem === line;
      botao.classList.toggle('selecionada', selecionado);
      botao.setAttribute('aria-selected', String(selecionado));
    });
    $('personagem-nome').textContent = card.label;
    $('personagem-descricao').textContent = card.description +
      ' Acessórios do escopo: ' + card.accessories.join(', ') +
      '. Efeito padrão: ' + card.effectLabel + '.';
    $('personagem-tags').innerHTML =
      card.tags.map(tag => `<span>${tag}</span>`).join('');
    $('personagem-paleta').innerHTML = card.palette.map(cor =>
      `<i style="background:${cor}" title="${cor}"></i>`).join('');
    $('personalizar-nome').textContent = card.label;
  }
  function selecionarPersonagem(line) {
    if (!ST.LINES[line]) return;
    const atual = estado.classeState.taxonomy.line;
    if (line !== atual) guardarPersonagemAtual();
    estado.fluxo = ST.selectCharacter(estado.fluxo, line);
    if (line !== atual) {
      const salvo = ST.readCharacterSlot(estado.personagensSalvos, line);
      if (salvo) {
        restaurarSnapshot(salvo);
      } else {
        aplicarClasse(ST.LINES[line].classId, ST.taxonomyForLine(line));
        if (line === 'simbionte') {
          $('preset').value = 'simbionte';
          $('preset-avancado').value = 'simbionteParasita';
          $('nome-conjunto').value = 'simbionte_parasita';
        } else {
          if ($('preset').value === 'simbionte') $('preset').value = 'asj';
          if ($('preset-avancado').value === 'simbionteParasita') {
            $('preset-avancado').value = 'evangelineMeka';
          }
        }
        gerar({ historico: false });
      }
    }
    atualizarPersonagemUI();
    status('Personagem: ' + ST.LINES[line].label +
      '. O modelo grande está no centro; personalize quando quiser.');
  }
  function desenharPersonagens() {
    for (const line of ST.CHARACTERS) {
      const canvas = document.querySelector(
        `[data-personagem-canvas="${line}"]`);
      if (!canvas) continue;
      const taxonomy = ST.taxonomyForLine(line);
      const def = CL.classDef(taxonomy.classId);
      const archetype = CL.archetypeDef(line);
      const cores = archetype.colors;
      const visual = { theme: ST.EFFECTS[taxonomy.effect].theme,
        outline: 18, cleanliness: 85, intensity: 1, speed: 1 };
      const base = line === 'simbionte'
        ? S.generateSymbiontLayers({ seed: 'personagem-simbionte', phase: 0.12,
            pulseIntensity: 1, visual })
        : C.generateArmor(Object.assign(
            { preset: 'asj', style: def.style, seed: 'personagem-' + line, visual }, cores));
      const design = CL.resolveDesign(
        CL.setArchetype(CL.createDesignState(taxonomy.classId,
          'personagem-' + line, null, taxonomy), archetype.id), cores);
      const pintado = line === 'simbionte' ? base : CL.paintClassLayers(base, design);
      const render = M.renderModel({
        layer1: pintado.layer1, layer2: pintado.layer2,
        width: canvas.width, height: canvas.height,
        yaw: M.VIEWS.tresQuartos.yaw, pitch: M.VIEWS.tresQuartos.pitch,
        zoom: 1, background: [10, 19, 34, 255]
      });
      canvas.getContext('2d').putImageData(
        new ImageData(render.data, render.width, render.height), 0, 0);
    }
  }
  // Conjuntos nomeados neste navegador.
  function carregarConjuntosSalvos() {
    try {
      estado.conjuntosSalvos =
        JSON.parse(window.localStorage.getItem('vexanium-conjuntos') || '{}');
    } catch (e) { estado.conjuntosSalvos = {}; }
    atualizarConjuntosUI();
  }
  function persistirConjuntos() {
    try {
      window.localStorage.setItem('vexanium-conjuntos',
        JSON.stringify(estado.conjuntosSalvos));
    } catch (e) { /* sem armazenamento: continua na sessão */ }
  }
  function atualizarConjuntosUI() {
    const nomes = Object.keys(estado.conjuntosSalvos).sort();
    $('conjuntos-salvos').innerHTML = nomes.length
      ? nomes.map(nome => `<span class="conjunto-salvo">
          <button type="button" data-carregar-conjunto="${nome}">${nome}</button>
          <button type="button" data-excluir-conjunto="${nome}"
            aria-label="Excluir conjunto ${nome}">✕</button>
        </span>`).join('')
      : '<p class="nota">Nenhum conjunto salvo ainda.</p>';
  }

  function atualizarAvancado() {
    atualizarOutputsEfeitos();
    estado.avancado = A.generateAdvancedArmor({
      preset: $('preset-avancado').value,
      thickness: Number($('espessura').value),
      modules: modulosSelecionados(),
      primary: $('cor-primaria').value,
      secondary: $('cor-secundaria').value,
      accent: $('cor-acento').value,
      style: $('estilo').value,
      seed: $('semente').value,
      name: $('nome-conjunto').value,
      effects: efeitosAtuais(),
      visual: visualAtual(),
      classState: estado.classeState
    });
    const d = estado.avancado;
    $('espessura-valor').textContent =
      d.thickness.toLocaleString('pt-BR') + ' px de espessura';
    $('avancado-resumo').textContent =
      `${d.presetLabel}: ${d.cuboids.length} cuboides, atlas 256×256, ` +
      `medindo ${SC.formatSize(d.bounds.size)} ` +
      `(armadura clássica/gabarito: ${SC.formatSize(SC.VANILLA_ARMOR.size)}). ` +
      `Biblioteca do ${d.classDesign ? d.classDesign.lineLabel : ''}: ${d.classDesign ? d.classDesign.librarySelected.length : 0} dependências ativas.  Design ${d.visual.cleanliness}% limpo, contorno ${d.visual.outline}%, efeito ${FX.THEMES[d.visual.theme].label}. Semente “${d.seed}”.` +
      (d.classDesign
        ? ` Classe ${d.classDesign.classLabel} (${d.classDesign.tags.join(', ')}); ` +
          `capa ${d.classDesign.cape.enabled ? 'ativada (' + d.classDesign.parts.capa.label + ')' : 'desativada'}.`
        : '');
    atualizarLeituraEscala(d);
    const presetClassico = C.PRESETS[$('preset').value];
    $('estado-modelo').textContent =
      `Modelo atual: clássico “${presetClassico ? presetClassico.label : $('preset').value}” · ` +
      `volumétrico “${d.presetLabel}” (${SC.formatSize(d.bounds.size)}) · ${d.classDesign ? d.classDesign.lineLabel + ' → ' + d.classDesign.substyleLabel + ' → ' + ST.EFFECTS[d.classDesign.effect].label : 'sem taxonomia'} · semente “${d.seed}” · modo ${RM.modeProfile(estado.modoRender).label}.`;
    return d;
  }

  // Medidor de escala: vista frontal ortográfica na mesma câmera dos
  // previews, com gabarito do Steve, grade de 1 bloco e régua em px.
  function desenharMedidorEscala() {
    const canvas = $('medidor-escala');
    if (!canvas || !estado.avancado) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const escala = SC.frameScale(w, h, 1);
    const px = x => w / 2 + x * escala;
    const py = y => h / 2 + (SC.FRAME.centerY - y) * escala;
    ctx.fillStyle = '#0a1322';
    ctx.fillRect(0, 0, w, h);
    // Grade de 1 bloco (16 px) e régua de altura.
    ctx.strokeStyle = 'rgb(125 211 252 / .28)';
    ctx.fillStyle = '#9db4d4';
    ctx.font = '12px system-ui, sans-serif';
    ctx.lineWidth = 1;
    for (let gx = -16; gx <= 16; gx += 16) {
      ctx.beginPath(); ctx.moveTo(px(gx), py(-4)); ctx.lineTo(px(gx), py(40)); ctx.stroke();
    }
    for (let gy = 0; gy <= 32; gy += 16) {
      ctx.beginPath(); ctx.moveTo(px(-15), py(gy)); ctx.lineTo(px(15), py(gy)); ctx.stroke();
      ctx.fillText(gy + ' px', 8, py(gy) - 4);
    }
    ctx.fillText('1 bloco = 16 px', 8, py(38));
    ctx.fillText('chão (pés em 0)', px(8.5), py(0) - 4);
    if ($('mostrar-gabarito').checked) {
      // Silhueta do Steve (corpo base vanilla), sem armadura.
      ctx.fillStyle = 'rgb(34 211 238 / .16)';
      ctx.strokeStyle = '#22d3ee';
      const partes = [
        [-4, 24, 8, 8], [-4, 12, 8, 12],
        [-8, 12, 4, 12], [4, 12, 4, 12],
        [-4, 0, 4, 12], [0, 0, 4, 12]
      ];
      for (const [x, y, pw, ph] of partes) {
        ctx.fillRect(px(x), py(y + ph), pw * escala, ph * escala);
        ctx.strokeRect(px(x), py(y + ph), pw * escala, ph * escala);
      }
      // Contorno da armadura clássica (gabarito com inflate vanilla).
      ctx.strokeStyle = '#facc15';
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(px(SC.VANILLA_ARMOR.min[0]), py(SC.VANILLA_ARMOR.max[1]),
        SC.VANILLA_ARMOR.size[0] * escala,
        (SC.VANILLA_ARMOR.max[1] - 0) * escala);
      ctx.setLineDash([]);
      ctx.fillStyle = '#facc15';
      ctx.fillText('clássica 18×33,5 px', px(9.4), py(33.5) + 4);
      ctx.fillStyle = '#22d3ee';
      ctx.fillText('Steve 16×32 px', px(-14.8), py(32) - 6);
    }
    // Projeção frontal dos cuboides volumétricos + contorno total.
    const d = estado.avancado;
    ctx.strokeStyle = 'rgb(244 114 182 / .35)';
    for (const cuboid of d.cuboids) {
      const b = A.cuboidBounds(cuboid);
      ctx.strokeRect(px(b.min[0]), py(b.max[1]),
        (b.max[0] - b.min[0]) * escala, (b.max[1] - b.min[1]) * escala);
    }
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 2;
    ctx.strokeRect(px(d.bounds.min[0]), py(d.bounds.max[1]),
      d.bounds.size[0] * escala, d.bounds.size[1] * escala);
    ctx.lineWidth = 1;
    ctx.fillStyle = '#f9a8d4';
    ctx.fillText('volumétrico ' + SC.formatSize(d.bounds.size).split(' (')[0],
      Math.max(8, px(d.bounds.min[0])), Math.max(14, py(d.bounds.max[1]) - 6));
  }

  function atualizarLeituraEscala(d) {
    const over = SC.overflowVsVanilla(d.bounds);
    const fmt = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
    $('escala-leitura').textContent =
      `Volumétrico: ${SC.formatSize(d.bounds.size)} (largura×altura×profundidade). ` +
      `Steve base: ${SC.formatSize(SC.VANILLA_BODY.size)}; ` +
      `armadura clássica: ${SC.formatSize(SC.VANILLA_ARMOR.size)} ` +
      `(topo do capacete em 33,5 px; jogador em jogo ≈ 1,8 bloco de altura). ` +
      `Limite declarado: ${d.recipe.scale.limit}.`;
    const partes = [];
    if (over.width > 0.01) partes.push(`+${fmt(over.width)} px de largura total`);
    if (over.top > 0.01) partes.push(`+${fmt(over.top)} px acima do capacete clássico`);
    if (over.front > 0.01) partes.push(`+${fmt(over.front)} px para a frente`);
    if (over.back > 0.01) partes.push(`+${fmt(over.back)} px para trás`);
    $('escala-aviso').textContent = !d.recipe.scale.withinDeclaredLimit
      ? '⚠ Acima do limite declarado deste preset: reduza a espessura ou desligue módulos.'
      : partes.length
        ? 'Módulos passam da silhueta vanilla: ' + partes.join(', ') +
          '. É o extra medido do design — o corpo continua o mesmo Steve.'
        : 'Dentro da silhueta da armadura clássica.';
    desenharMedidorEscala();
  }

  function desenharAvancado() {
    if (!estado.avancado) atualizarAvancado();
    const renderClassica = renderizarEm($('avancado-classica'), estado.layer1, estado.layer2);
    if (estado.modoRender === 'vanilla') {
      // Vanilla normal: o preview principal é a clássica 64×32 no
      // gabarito — sem geometria extra, sem partículas, sem pulso.
      // O design (preset/cores/semente/módulos/tema) não é regenerado.
      pararAnimacaoSimbionte();
      renderVolumetricoCentro();
      renderizarEm($('avancado-modelo'), estado.layer1, estado.layer2);
      desenharMedidorEscala();
      const atlasVanilla = $('avancado-atlas');
      atlasVanilla.getContext('2d').putImageData(new ImageData(
        new Uint8ClampedArray(estado.avancado.atlas.data), 256, 256), 0, 0);
      estado.cacheAnimacao = null;
      desenharItens(0.12, 1.35);
      return;
    }
    const canvas = $('avancado-modelo');
    const efeitos = efeitosAtuais();
    const atlasFase = FX.applyEffectToAtlas(estado.avancado, 0.12, visualAtual());
    const render = A.renderAdvanced(estado.avancado, {
      width: canvas.width, height: canvas.height,
      yaw: estado.vista.yaw, pitch: estado.vista.pitch, zoom: estado.vista.zoom,
      background: [10, 19, 34, 255],
      atlas: atlasFase,
      capePhase: 0.18,
      effects: estado.animacaoPausada
        ? Object.assign({}, efeitos, { time: 1.35 }) : null
    });
    canvas.getContext('2d').putImageData(
      new ImageData(render.data, render.width, render.height), 0, 0);
    renderVolumetricoCentro();
    desenharMedidorEscala();
    const atlas = $('avancado-atlas');
    atlas.getContext('2d').putImageData(new ImageData(
      new Uint8ClampedArray(atlasFase.data), 256, 256), 0, 0);
    // Máscara de tela dos pontos focais: renderiza só o glowMask para a
    // animação recolorir exatamente núcleo/viseira/veias, sem tocar o resto.
    const mascaraAtlas = {
      width: 256, height: 256,
      data: (() => {
        const dados = new Uint8ClampedArray(256 * 256 * 4);
        estado.avancado.atlas.glowMask.forEach((valor, i) => {
          if (!valor) return;
          dados[i * 4] = 255; dados[i * 4 + 1] = 255;
          dados[i * 4 + 2] = 255; dados[i * 4 + 3] = 255;
        });
        return dados;
      })()
    };
    const renderMascara = A.renderAdvanced(estado.avancado, {
      width: canvas.width, height: canvas.height,
      yaw: estado.vista.yaw, pitch: estado.vista.pitch, zoom: estado.vista.zoom,
      background: [0, 0, 0, 255], atlas: mascaraAtlas, shade: false
    });
    estado.cacheAnimacao = {
      classica: new ImageData(new Uint8ClampedArray(renderClassica.data),
        renderClassica.width, renderClassica.height),
      modelo: new ImageData(new Uint8ClampedArray(render.data), render.width, render.height),
      mascara: renderMascara.data
    };
    desenharItens(0.12, 1.35);
    if (!estado.animacaoPausada) iniciarAnimacaoSimbionte();
    else pararAnimacaoSimbionte();
  }

  function desenharItens(fase, tempo) {
    const visual = visualAtual();
    const itens = [
      ['item-espada', FX.generateItem('sword', { seed: $('semente').value, visual })],
      ['item-cajado', FX.generateItem('staff', { seed: $('semente').value, visual })]
    ];
    estado.itensAnimados = itens.map(([, item]) => item);
    for (const [id, item] of itens) {
      const canvas = $(id);
      if (!canvas) continue;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      const fundo = ctx.createRadialGradient(96, 70, 8, 96, 96, 110);
      fundo.addColorStop(0, '#17345f');
      fundo.addColorStop(1, '#0a1322');
      ctx.fillStyle = fundo;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const animado = FX.applyEffectToItem(item, fase, visual);
      const tmp = document.createElement('canvas');
      tmp.width = item.width; tmp.height = item.height;
      tmp.getContext('2d').putImageData(
        new ImageData(new Uint8ClampedArray(animado.data), item.width, item.height), 0, 0);
      ctx.drawImage(tmp, 16, 16, 160, 160);
      if (estado.modoRender === 'vanilla') return; // vanilla: item estático, sem partículas
      // Partículas do tema do item, ao redor da forma limpa.
      const tema = FX.THEMES[item.theme];
      const total = Math.round(18 * visual.intensity);
      for (let i = 0; i < total; i++) {
        const ciclo = (tempo * (0.18 + pseudoAleatorio(i, item.kind.length) * 0.12) +
          pseudoAleatorio(i, 31)) % 1;
        const x = 96 + Math.sin(tempo * 2.2 + i * 2.1) * (34 + ciclo * 28);
        const y = 150 - ciclo * 118;
        ctx.globalAlpha = 0.75 * Math.sin(Math.PI * ciclo);
        ctx.fillStyle = i % 4 === 0 ? tema.particleCore : tema.particle;
        ctx.beginPath(); ctx.arc(x, y, 2 + ciclo * 2.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  // Animação do simbionte: pulso recolorindo só pixels ciano/de alma do
  // render em cache + partículas desenhadas por cima. Barato o bastante
  // para requestAnimationFrame sem re-renderizar a geometria a cada quadro.
  function pseudoAleatorio(i, salt) {
    let h = Math.imul(i + 1, 374761393) ^ Math.imul(salt + 1, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function desenharParticulas(ctx, width, height, tempo, efeitos, escala) {
    const origensAura = [[0.30, 0.30], [0.70, 0.30], [0.50, 0.48], [0.38, 0.92], [0.62, 0.92]];
    const totalAura = Math.round((efeitos.theme === 'magico' ? 30 : 16) * efeitos.auraIntensity * escala);
    for (let i = 0; i < totalAura; i++) {
      const ciclo = (tempo * (0.10 + pseudoAleatorio(i, 7) * 0.08) + pseudoAleatorio(i, 11)) % 1;
      const origem = origensAura[i % origensAura.length];
      const x = (origem[0] + Math.sin(tempo * 1.7 + i * 2.39) * 0.035 * (1 + ciclo)) * width;
      const y = (origem[1] - ciclo * 0.30) * height;
      const raio = (10 + ciclo * 34) * escala;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, raio);
      grad.addColorStop(0, efeitos.theme === 'flamejante' ? `rgba(69,10,10,${0.24 * efeitos.auraIntensity * (1 - ciclo)})` : efeitos.theme === 'magico' ? `rgba(30,27,75,${0.34 * efeitos.auraIntensity * (1 - ciclo)})` : `rgba(8,47,73,${0.20 * efeitos.auraIntensity * (1 - ciclo)})`);
      grad.addColorStop(1, 'rgba(2,5,8,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, y, raio, 0, Math.PI * 2); ctx.fill();
    }
    const origensAlmas = [[0.50, 0.46], [0.30, 0.34], [0.70, 0.34], [0.42, 0.94], [0.58, 0.94], [0.50, 0.22]];
    const totalAlmas = Math.round((efeitos.theme === 'flamejante' ? 34 : 24) * efeitos.soulIntensity * escala);
    for (let i = 0; i < totalAlmas; i++) {
      const ciclo = (tempo * (0.16 + pseudoAleatorio(i, 17) * 0.13) + pseudoAleatorio(i, 19)) % 1;
      const origem = origensAlmas[i % origensAlmas.length];
      const x = (origem[0] + Math.sin(tempo * 2.6 + i * 1.71) * 0.028 * (1 + ciclo)) * width;
      const y = (origem[1] - ciclo * 0.28) * height;
      const alpha = 0.8 * Math.min(1, efeitos.soulIntensity) * Math.sin(Math.PI * ciclo);
      ctx.fillStyle = efeitos.theme === 'flamejante' ? `rgba(251,146,60,${alpha})` : efeitos.theme === 'magico' ? `rgba(103,232,249,${alpha})` : `rgba(34,211,238,${alpha})`;
      ctx.beginPath(); ctx.arc(x, y, (2.2 + ciclo * 2.4) * escala, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = efeitos.theme === 'flamejante' ? `rgba(254,243,199,${alpha})` : `rgba(236,254,255,${alpha})`;
      ctx.beginPath(); ctx.arc(x, y, 1.2 * escala, 0, Math.PI * 2); ctx.fill();
    }
  }
  function desenharQuadroSimbionte(fase, tempo) {
    if (estado.modoRender === 'vanilla' || !estado.cacheAnimacao) return;
    const efeitos = efeitosAtuais();
    const visual = visualAtual();
    const alvo = C.hexToRgb(FX.effectColor(
      visual.theme, fase, visual.intensity, true, estado.avancado.colors.accent));
    // Clássica: só o simbionte recolori os pixels de alma; nos outros
    // presets ela permanece o gabarito estável ao lado do volumétrico.
    const canvasClassica = $('avancado-classica');
    const ctxClassica = canvasClassica.getContext('2d');
    if (ehSimbionte()) {
      const img = new ImageData(new Uint8ClampedArray(estado.cacheAnimacao.classica.data),
        estado.cacheAnimacao.classica.width, estado.cacheAnimacao.classica.height);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        if (b > 90 && g > 90 && r < 120 && g > r + 35) {
          const luz = Math.max(g, b) / 255;
          d[i] = alvo[0] * luz; d[i + 1] = alvo[1] * luz; d[i + 2] = alvo[2] * luz;
        }
      }
      ctxClassica.putImageData(img, 0, 0);
      desenharParticulas(ctxClassica, canvasClassica.width, canvasClassica.height, tempo, efeitos, 0.8);
    } else {
      ctxClassica.putImageData(estado.cacheAnimacao.classica, 0, 0);
    }
    // Volumétrico: máscara exata dos pontos focais. Com capa ativada,
    // re-renderiza o modelo para a capa balançar de verdade no preview.
    const canvas = $('avancado-modelo');
    if (estado.avancado.classDesign && estado.avancado.classDesign.cape.enabled) {
      const renderCapa = A.renderAdvanced(estado.avancado, {
        width: canvas.width, height: canvas.height,
        yaw: estado.vista.yaw, pitch: estado.vista.pitch, zoom: estado.vista.zoom,
        background: [10, 19, 34, 255],
        atlas: FX.applyEffectToAtlas(estado.avancado, fase, visual),
        capePhase: fase
      });
      const ctxCapa = canvas.getContext('2d');
      ctxCapa.putImageData(new ImageData(renderCapa.data, renderCapa.width, renderCapa.height), 0, 0);
      if (visual.theme !== 'nenhum') {
        desenharParticulas(ctxCapa, canvas.width, canvas.height, tempo, efeitos, 1);
      }
      renderVolumetricoCentro(fase);
      desenharItens(fase, tempo);
      return;
    }
    const img = new ImageData(new Uint8ClampedArray(estado.cacheAnimacao.modelo.data),
      estado.cacheAnimacao.modelo.width, estado.cacheAnimacao.modelo.height);
    const mascara = estado.cacheAnimacao.mascara;
    if (visual.theme !== 'nenhum') {
      for (let i = 0; i < img.data.length; i += 4) {
        if (mascara[i] < 200) continue;
        const luz = Math.max(img.data[i], img.data[i + 1], img.data[i + 2]) / 255;
        img.data[i] = alvo[0] * Math.max(0.35, luz);
        img.data[i + 1] = alvo[1] * Math.max(0.35, luz);
        img.data[i + 2] = alvo[2] * Math.max(0.35, luz);
      }
    }
    const ctx = canvas.getContext('2d');
    ctx.putImageData(img, 0, 0);
    if (visual.theme !== 'nenhum') {
      desenharParticulas(ctx, canvas.width, canvas.height, tempo, efeitos, 1);
    }
    renderVolumetricoCentro(fase);
    desenharItens(fase, tempo);
  }
  function pararAnimacaoSimbionte() {
    if (estado.animacaoRaf) cancelAnimationFrame(estado.animacaoRaf);
    estado.animacaoRaf = null;
  }
  function iniciarAnimacaoSimbionte() {
    if (estado.modoRender === 'vanilla' || estado.animacaoRaf || estado.animacaoPausada) return;
    const tick = timestamp => {
      estado.animacaoRaf = null;
      if (estado.animacaoPausada) return;
      if (timestamp - estado.animacaoUltimo >= 66) {
        estado.animacaoUltimo = timestamp;
        const tempo = timestamp / 1000;
        const fase = (tempo * 0.22 * efeitosAtuais().pulseSpeed) % 1;
        desenharQuadroSimbionte(fase, tempo);
      }
      estado.animacaoRaf = requestAnimationFrame(tick);
    };
    estado.animacaoRaf = requestAnimationFrame(tick);
  }
  function atualizarBotaoPausa() {
    const botao = $('btn-pausar-animacao');
    botao.textContent = estado.animacaoPausada ? 'Retomar animação' : 'Pausar animação';
    botao.setAttribute('aria-pressed', String(estado.animacaoPausada));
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
    const efeitos = Object.assign(
      { pulseSpeed: 1, pulseIntensity: 1, auraIntensity: 0, soulIntensity: 0 },
      preset.effects || {});
    $('pulso-velocidade').value = efeitos.pulseSpeed;
    $('pulso-intensidade').value = efeitos.pulseIntensity;
    $('aura-intensidade').value = efeitos.auraIntensity;
    $('almas-intensidade').value = efeitos.soulIntensity;
    $('tema-efeito').value = {
      simbionteParasita: 'magico', evangelineMeka: 'tecnologico',
      titan: 'flamejante', recon: 'tecnologico', paladinTech: 'magico'
    }[$('preset-avancado').value] || 'tecnologico';
    if ($('preset-avancado').value === 'simbionteParasita') $('preset').value = 'simbionte';
    if ($('preset-avancado').value === 'evangelineMeka') $('preset').value = 'asj';
    // Preset volumétrico não injeta módulo: a biblioteca da classe
    // ativa continua mandando no relevo.
    atualizarBibliotecaUI();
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
    // Editor 1024×512 só redesenha quando a mão livre está visível.
    if (estado.menu.activeArea === 'mao-livre') desenharEditor();
    desenharModelo();
    desenharPreview($('preview-frente'), 'front');
    desenharPreview($('preview-costas'), 'back');
    desenharIcones();
  }

  function trocarLayer(n) {
    estado.layer = n;
    $('layer-1').setAttribute('aria-pressed', String(n === 1));
    $('layer-2').setAttribute('aria-pressed', String(n === 2));
    $('layer-capa').setAttribute('aria-pressed', String(n === 'capa'));
    desenharEditor();
  }

  function posicaoPixel(evento) {
    const rect = editor.getBoundingClientRect();
    const sx = (evento.clientX - rect.left) / rect.width * editor.width;
    const sy = (evento.clientY - rect.top) / rect.height * editor.height;
    return Object.assign(FH.screenToPixel(estado.editorView, sx, sy), { sx, sy });
  }
  function atualizarSelecaoStatus() {
    $('selecao-status').textContent = estado.selecao
      ? `Seleção ${estado.selecao.w}×${estado.selecao.h} em (${estado.selecao.x}, ${estado.selecao.y}). ` +
        'Arraste dentro dela para mover, ou use Copiar/Apagar.'
      : 'Use “Selecionar área” e arraste no canvas central.';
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
  let ultimoPixel = null;
  function aplicarFerramenta(evento, inicio) {
    const { x, y, dentro } = posicaoPixel(evento);
    if (!dentro) return;
    const face = estado.layer === 'capa' ? null : C.faceAt(x, y);
    $('posicao').textContent = estado.layer === 'capa'
      ? `Pixel (${x}, ${y}) · textura da capa 64×32`
      : `Pixel (${x}, ${y}) · ${face ? face.label : 'fora das faces UV'}`;
    if (!pintando && !inicio) return;
    if (estado.tool === 'pan') {
      if (inicio) estado.panInicio = { sx: posicaoPixel(evento).sx, sy: posicaoPixel(evento).sy,
        panX: estado.editorView.panX, panY: estado.editorView.panY };
      else if (estado.panInicio) {
        const atual = posicaoPixel(evento);
        estado.editorView.panX = Math.round(estado.panInicio.panX + atual.sx - estado.panInicio.sx);
        estado.editorView.panY = Math.round(estado.panInicio.panY + atual.sy - estado.panInicio.sy);
        desenharEditor();
      }
      return;
    }
    if (estado.tool === 'select') {
      if (inicio) {
        const dentroSelecao = estado.selecao &&
          x >= estado.selecao.x && x < estado.selecao.x + estado.selecao.w &&
          y >= estado.selecao.y && y < estado.selecao.y + estado.selecao.h;
        if (dentroSelecao) {
          estado.selecaoArrastando = { dx: x - estado.selecao.x, dy: y - estado.selecao.y,
            origem: Object.assign({}, estado.selecao), snapshotFeito: false };
        } else {
          estado.selecaoInicio = { x, y };
          estado.selecao = { x, y, w: 1, h: 1 };
        }
      } else if (estado.selecaoArrastando) {
        const arrasto = estado.selecaoArrastando;
        if (!arrasto.snapshotFeito) { snapshotHistorico(); arrasto.snapshotFeito = true; }
        // Move a partir da origem guardada: desfaz o passo anterior
        // restaurando do histórico seria caro; em vez disso move por delta.
        const destinoX = x - arrasto.dx, destinoY = y - arrasto.dy;
        if (destinoX !== estado.selecao.x || destinoY !== estado.selecao.y) {
          const resultado = FH.moveSelection(dadosLayer(estado.layer),
            estado.selecao, destinoX, destinoY, false);
          estado.selecao = resultado.rect;
          desenharTudo();
        }
      } else if (estado.selecaoInicio) {
        estado.selecao = FH.normalizeRect(estado.selecaoInicio, { x, y });
        desenharEditor();
      }
      atualizarSelecaoStatus();
      return;
    }
    const dados = dadosLayer(estado.layer);
    const cor = $('cor-pincel').value;
    if (estado.tool === 'picker') {
      const r = FH.applyTool(dados, 'picker', x, y, cor, estado.espelhar);
      if (r.picked) {
        $('cor-pincel').value = r.picked;
        $('mao-livre-status').textContent = 'Cor capturada: ' + r.picked;
      }
      return;
    }
    if (estado.tool === 'line' || estado.tool === 'rect') {
      if (inicio) estado.formaInicio = { x, y };
      return;
    }
    if (inicio) snapshotHistorico();
    // Arrasto rápido interpola os pontos: nenhum buraco na linha pintada.
    const pontos = (!inicio && ultimoPixel)
      ? FH.pointsBetween(ultimoPixel, { x, y }) : [{ x, y }];
    let mudados = 0;
    for (const ponto of pontos) {
      mudados += FH.applyTool(dados, estado.tool, ponto.x, ponto.y, cor, estado.espelhar).changed;
    }
    ultimoPixel = { x, y };
    if (mudados > 0) {
      $('mao-livre-status').textContent =
        'Pintado em (' + x + ', ' + y + ') na ' +
        (estado.layer === 'capa' ? 'capa' : 'layer ' + estado.layer) +
        '. O modelo no centro já atualizou.';
    }
    desenharTudo();
  }
  function comecarPintura(e) {
    e.preventDefault();
    pintando = true;
    ultimoPixel = null;
    // setPointerCapture pode lançar em alguns webviews; isso nunca pode
    // impedir a pintura (era um caminho de falha silenciosa do clique).
    try { editor.setPointerCapture(e.pointerId); } catch (_) { /* segue sem captura */ }
    aplicarFerramenta(e, true);
  }
  function terminarPintura(e) {
    if (estado.tool === 'select') {
      estado.selecaoInicio = null;
      estado.selecaoArrastando = null;
      atualizarSelecaoStatus();
      desenharEditor();
    }
    estado.panInicio = null;
    if ((estado.tool === 'line' || estado.tool === 'rect') && estado.formaInicio) {
      const fim = posicaoPixel(e);
      if (fim.dentro) {
        snapshotHistorico();
        const dados = dadosLayer(estado.layer);
        const mudados = FH.drawShape(dados, estado.tool, estado.formaInicio, fim,
          $('cor-pincel').value, estado.espelhar);
        $('mao-livre-status').textContent =
          (estado.tool === 'line' ? 'Linha' : 'Retângulo') + ' desenhado: ' +
          mudados + ' pixels. O modelo no centro já atualizou.';
        desenharTudo();
      }
      estado.formaInicio = null;
    }
    pintando = false;
    ultimoPixel = null;
  }
  editor.addEventListener('pointerdown', comecarPintura);
  editor.addEventListener('pointermove', e => aplicarFerramenta(e, false));
  editor.addEventListener('pointerup', terminarPintura);
  editor.addEventListener('pointercancel', () => { pintando = false; ultimoPixel = null; });
  // Fallback de mouse para ambientes sem Pointer Events completos.
  editor.addEventListener('mousedown', e => { if (!window.PointerEvent) comecarPintura(e); });
  editor.addEventListener('mousemove', e => { if (!window.PointerEvent) aplicarFerramenta(e, false); });
  editor.addEventListener('mouseup', e => { if (!window.PointerEvent) terminarPintura(e); });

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
    estado.redo.push({ layer1: estado.layer1.slice(), layer2: estado.layer2.slice(), capa: estado.capaLayer.slice() });
    estado.layer1 = anterior.layer1; estado.layer2 = anterior.layer2; estado.capaLayer = anterior.capa || estado.capaLayer;
    desenharTudo();
  });
  $('btn-refazer').addEventListener('click', () => {
    const proximo = estado.redo.pop();
    if (!proximo) return;
    estado.undo.push({ layer1: estado.layer1.slice(), layer2: estado.layer2.slice(), capa: estado.capaLayer.slice() });
    estado.layer1 = proximo.layer1; estado.layer2 = proximo.layer2; estado.capaLayer = proximo.capa || estado.capaLayer;
    desenharTudo();
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      (e.shiftKey ? $('btn-refazer') : $('btn-desfazer')).click();
    }
  });

  function aplicarZoomEditor(novoZoom) {
    estado.editorView.zoom = Math.max(4, Math.min(32, Math.round(novoZoom)));
    estado.editorView.panX = Math.round((editor.width - C.WIDTH * estado.editorView.zoom) / 2);
    estado.editorView.panY = Math.round((editor.height - C.HEIGHT * estado.editorView.zoom) / 2);
    $('zoom').value = estado.editorView.zoom;
    desenharEditor();
  }
  $('zoom').addEventListener('input', e => aplicarZoomEditor(Number(e.target.value)));
  $('zoom-mais').addEventListener('click', () => aplicarZoomEditor(estado.editorView.zoom + 2));
  $('zoom-menos').addEventListener('click', () => aplicarZoomEditor(estado.editorView.zoom - 2));
  $('zoom-ajustar').addEventListener('click', () => aplicarZoomEditor(16));
  editor.addEventListener('wheel', e => {
    e.preventDefault();
    const pos = posicaoPixel(e);
    estado.editorView = FH.zoomAt(estado.editorView, pos.sx, pos.sy, e.deltaY < 0 ? 1.15 : 0.87);
    $('zoom').value = Math.min(32, estado.editorView.zoom);
    desenharEditor();
  }, { passive: false });
  $('mostrar-guias').addEventListener('change', desenharEditor);
  $('mostrar-grade').addEventListener('change', desenharEditor);
  $('ghost-opacidade').addEventListener('input', e => {
    $('ghost-valor').textContent = e.target.value + '%';
    desenharEditor();
  });
  $('layer-opacidade').addEventListener('input', e => {
    $('layer-opacidade-valor').textContent = e.target.value + '%';
    desenharEditor();
  });
  // Seleção: copiar / apagar / limpar / mover pelo botão.
  $('btn-selecao-copiar').addEventListener('click', () => {
    if (!estado.selecao) { $('selecao-status').textContent = 'Selecione uma área primeiro.'; return; }
    estado.clipboardSelecao = FH.extractSelection(dadosLayer(estado.layer), estado.selecao);
    snapshotHistorico();
    const destino = { x: Math.min(C.WIDTH - estado.selecao.w, estado.selecao.x + 4),
                      y: Math.min(C.HEIGHT - estado.selecao.h, estado.selecao.y + 2) };
    FH.pasteSelection(dadosLayer(estado.layer), estado.clipboardSelecao, destino.x, destino.y);
    estado.selecao = { x: destino.x, y: destino.y, w: estado.selecao.w, h: estado.selecao.h };
    atualizarSelecaoStatus();
    $('mao-livre-status').textContent = 'Seleção copiada para (' + destino.x + ', ' + destino.y + '). Original preservado.';
    desenharTudo();
  });
  $('btn-selecao-apagar').addEventListener('click', () => {
    if (!estado.selecao) { $('selecao-status').textContent = 'Selecione uma área primeiro.'; return; }
    snapshotHistorico();
    const apagados = FH.deleteSelection(dadosLayer(estado.layer), estado.selecao);
    $('mao-livre-status').textContent = 'Seleção apagada: ' + apagados + ' pixels. Desfazer restaura.';
    desenharTudo();
  });
  $('btn-selecao-limpar').addEventListener('click', () => {
    estado.selecao = null;
    atualizarSelecaoStatus();
    desenharEditor();
  });
  $('btn-selecao-mover').addEventListener('click', () => {
    estado.tool = 'select';
    document.querySelectorAll('[data-tool]').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.tool === 'select')));
    $('selecao-status').textContent = estado.selecao
      ? 'Arraste dentro da seleção no canvas para mover.'
      : 'Selecione uma área e depois arraste dentro dela para mover.';
  });
  // Limpeza de sujeira visual.
  $('limpeza-limiar').addEventListener('input', e => {
    $('limpeza-limiar-valor').textContent = 'ilhas até ' + e.target.value + ' px';
  });
  $('limpeza-cores').addEventListener('input', e => {
    $('limpeza-cores-valor').textContent = e.target.value + ' cores';
  });
  function limparSujeira(rotulo, executar) {
    snapshotHistorico();
    const antes = FH.countColors(dadosLayer(estado.layer));
    const resultado = executar(dadosLayer(estado.layer));
    const mudados = typeof resultado === 'number' ? resultado : resultado.changed;
    const depois = FH.countColors(dadosLayer(estado.layer));
    $('limpeza-status').textContent = rotulo + ': ' + mudados +
      ' pixels alterados · cores ' + antes + ' → ' + depois +
      ' na ' + (estado.layer === 'capa' ? 'capa' : 'layer ' + estado.layer) +
      '. Desfazer restaura.';
    desenharTudo();
  }
  $('btn-limpar-cor').addEventListener('click', () =>
    limparSujeira('Apagar cor do pincel', dados => FH.eraseColor(dados, $('cor-pincel').value, 12)));
  $('btn-limpar-ilhas').addEventListener('click', () =>
    limparSujeira('Ilhas isoladas apagadas', dados =>
      FH.eraseIslands(dados, Number($('limpeza-limiar').value))));
  $('btn-limpar-ruido').addEventListener('click', () =>
    limparSujeira('Ruído removido', dados =>
      FH.removeNoise(dados, 180 + Number($('limpeza-limiar').value) * 30)));
  $('btn-limpar-contorno').addEventListener('click', () =>
    limparSujeira('Contorno suavizado', dados => FH.smoothOutline(dados)));
  $('btn-limpar-paleta').addEventListener('click', () =>
    limparSujeira('Paleta reduzida', dados =>
      FH.reduceColors(dados, Number($('limpeza-cores').value))));
  $('btn-limpar-mascara').addEventListener('click', () =>
    limparSujeira('Fora da máscara UV apagado', dados => estado.layer === 'capa'
      ? 0 : FH.clearOutsideMask(dados, C.usedMask(estado.layer))));

  // Todo controle guiado precisa mudar algo visível no centro na hora:
  // regenera clássico + volumétrico (sem poluir o histórico a cada passo).
  let timerGuiado = null;
  function regenerarGuiado(motivo) {
    clearTimeout(timerGuiado);
    timerGuiado = setTimeout(() => {
      gerar({ historico: false });
      status('Atualizado: ' + motivo + ' — clássico e volumétrico no centro já mostram.');
    }, 60);
  }
  $('preset').addEventListener('change', () => {
    if ($('preset').value === 'simbionte' &&
        estado.classeState.taxonomy.line !== 'simbionte') {
    
  $('preset').value = 'asj';
      status('Preset Simbionte é do personagem Simbionte (escopo fechado).');
    }
    aplicarPreset();
    if ($('preset').value === 'simbionte') {
      $('preset-avancado').value = 'simbionteParasita';
      aplicarPresetAvancado();
    }
    gerar({ historico: false });
    status('Material/preset aplicado e regenerado no centro.');
  });
  $('estilo').addEventListener('change', () => regenerarGuiado('estilo/padrão'));
  for (const id of ['cor-primaria', 'cor-secundaria', 'cor-acento']) {
    $(id).addEventListener('input', () => regenerarGuiado('cores'));
  }
  $('semente').addEventListener('input', () => regenerarGuiado('semente'));
  $('btn-gerar').addEventListener('click', gerar);
  $('btn-semente').addEventListener('click', () => {
    $('semente').value = 'vexanium-' + Math.floor(Math.random() * 100000);
    gerar({ historico: false });
    status('Nova semente sorteada e conjunto regenerado no centro.');
  });
  $('btn-variacao').addEventListener('click', () => $('btn-semente').click());
  $('layer-1').addEventListener('click', () => trocarLayer(1));
  $('layer-2').addEventListener('click', () => trocarLayer(2));
  $('layer-capa').addEventListener('click', () => trocarLayer('capa'));
  $('btn-espelhar').addEventListener('click', () => {
    estado.espelhar = !estado.espelhar;
    $('btn-espelhar').setAttribute('aria-pressed', String(estado.espelhar));
    $('mao-livre-status').textContent = estado.espelhar
      ? 'Espelhar ligado: pintar de um lado repete do outro.'
      : 'Espelhar desligado.';
  });
  $('paleta-tema').addEventListener('click', e => {
    const botao = e.target.closest('[data-cor-tema]');
    if (!botao) return;
    $('cor-pincel').value = botao.dataset.corTema;
    estado.tool = 'pencil';
    document.querySelectorAll('[data-tool]').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.tool === 'pencil')));
  });
  $('btn-aplicar-base').addEventListener('click', () => {
    estado.baseManual = {
      id: 'manual', label: 'Desenho manual (mão livre)',
      layer1: estado.layer1.slice(), layer2: estado.layer2.slice()
    };
    estado.customRef = {
      layer1: estado.baseManual.layer1.slice(),
      layer2: estado.baseManual.layer2.slice(), tem1: true, tem2: true
    };
    estado.modeloRef = estado.baseManual;
    $('modelo-referencia').value = 'customizado';
    desenharComparacao();
    $('mao-livre-status').textContent =
      'Desenho manual guardado como base do guiado. O original continua intacto; ' +
      'no menu Comparar, “Gerar novo a partir deste modelo” cria variações a partir dele.';
    status('Base manual aplicada sem apagar o desenho original.');
  });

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
    const quantizada = estado.layer === 'capa'
      ? { data: estado.reference.slice(), palette: [] }
      : C.quantizeReference(estado.reference, estado.layer, Number($('max-cores').value));
    const { data, palette } = quantizada;
    if (estado.layer === 1) estado.layer1 = data;
    else if (estado.layer === 2) estado.layer2 = data;
    else estado.capaLayer = data;
    desenharTudo();
    status(estado.layer === 'capa' ? 'Referência aplicada na capa 64×32.' : `Referência quantizada na layer ${estado.layer}: ${palette.length} cores, máscara UV aplicada.`);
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

  // Modelo pronto 3D: arrastar gira, roda dá zoom, botões fixam a vista.
  const canvasesModelo = [$('modelo-3d'), $('modelo-volumetrico'), $('comparacao-atual'), $('comparacao-referencia'), $('avancado-classica'), $('avancado-modelo')];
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
  document.querySelectorAll('[data-vista-modelo]').forEach(botao => {
    botao.addEventListener('click', () => definirVistaModelo(botao.dataset.vistaModelo));
  });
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
  // Ajustes que definem o design: trocar de modo não pode mexer neles.
  function ajustesDesignAtual() {
    return {
      preset: $('preset').value,
      presetAvancado: $('preset-avancado').value,
      primary: $('cor-primaria').value,
      secondary: $('cor-secundaria').value,
      accent: $('cor-acento').value,
      style: $('estilo').value,
      seed: $('semente').value,
      thickness: Number($('espessura').value),
      modules: modulosSelecionados(),
      visual: visualAtual(),
      effects: efeitosAtuais(),
      name: $('nome-conjunto').value,
      classe: estado.classeState.classId,
      taxonomia: estado.classeState.taxonomy,
      capa: estado.classeState.cape,
      partes: estado.classeState.parts
    };
  }
  function aplicarModoRenderUI() {
    const perfil = RM.modeProfile(estado.modoRender);
    $('modo-vanilla').setAttribute('aria-pressed', String(estado.modoRender === 'vanilla'));
    $('modo-geckolib').setAttribute('aria-pressed', String(estado.modoRender === 'geckolib'));
    $('modo-vanilla-rapido').setAttribute('aria-pressed', String(estado.modoRender === 'vanilla'));
    $('modo-geckolib-rapido').setAttribute('aria-pressed', String(estado.modoRender === 'geckolib'));
    $('modo-nota').textContent = perfil.note + ' ' + perfil.gameNote;
    $('legenda-modo-atual').textContent = estado.modoRender === 'vanilla'
      ? 'Vanilla normal · mesmo design em 64×32, sem partículas nem pulso'
      : 'GeckoLib animado · mesmo Steve, mesma câmera, efeito nos pontos focais';
    $('modo-exportacao-nota').textContent =
      'Modo atual: ' + perfil.label + '. Exportações destacadas abaixo são as deste modo; ' +
      'as outras continuam disponíveis. ' + RM.GAME_SWITCH_NOTE;
    document.querySelectorAll('[data-modo-export]').forEach(cartao => {
      cartao.classList.toggle('destaque-modo',
        cartao.dataset.modoExport === estado.modoRender);
    });
    document.body.dataset.modoRender = estado.modoRender;
    const estadoModelo = $('estado-modelo');
    if (estadoModelo && estadoModelo.textContent.includes('Modelo atual:')) {
      estadoModelo.textContent =
        estadoModelo.textContent.replace(/ · modo .*\.$/, '') +
        ' · modo ' + perfil.label + '.';
    }
  }
  function definirModoRender(modo) {
    const antes = ajustesDesignAtual();
    const troca = RM.switchMode(antes, modo);
    estado.modoRender = troca.mode;
    estado.modoAvancado = troca.mode === 'geckolib';
    aplicarModoRenderUI();
    // Só redesenha: nada é regenerado e nenhum ajuste é tocado.
    desenharAvancado();
    const preservado = RM.designFingerprint(ajustesDesignAtual()) === troca.fingerprint;
    avancadoStatus(troca.profile.label + ' ativo. ' +
      (preservado
        ? 'Mesmo design preservado: preset, cores, semente, módulos, contorno, limpeza e tema não mudaram.'
        : 'Atenção: algum ajuste mudou durante a troca de modo.'));
  }
  $('modo-vanilla').addEventListener('click', () => definirModoRender('vanilla'));
  $('modo-geckolib').addEventListener('click', () => definirModoRender('geckolib'));
  $('modo-vanilla-rapido').addEventListener('click', () => definirModoRender('vanilla'));
  $('modo-geckolib-rapido').addEventListener('click', () => definirModoRender('geckolib'));
  // Barra de ações encostada no preview central: gerar/rolar/desfazer sem procurar menu.
  $('btn-gerar-rapido').addEventListener('click', gerar);
  $('btn-rolar-tudo-rapido').addEventListener('click', () => $('btn-rolar-tudo').click());
  $('btn-desfazer-rapido').addEventListener('click', () => $('btn-desfazer').click());
  $('classe').addEventListener('change', () => {
    const line = ST.CHARACTERS.find(k => ST.LINES[k].classId === $('classe').value);
    if (line) selecionarPersonagem(line);
    avancadoStatus('Classe aplicada: ' + designClasseAtual().classLabel +
      ' (' + designClasseAtual().tags.join(', ') + '). ' +
      'Design original inspirado em arquétipo, sem copiar assets de outro mod.');
  });
  for (const id of ['capa-ativada', 'capa-comprimento', 'capa-largura', 'capa-rasgo',
                    'capa-ondulacao', 'capa-cor-externa', 'capa-cor-interna', 'capa-emblema']) {
    $(id).addEventListener('input', () => { lerCapaUI(); atualizarBibliotecaUI(); regenerarGuiado('capa'); });
    $(id).addEventListener('change', () => { lerCapaUI(); gerar({ historico: false }); });
  }
  document.querySelectorAll('[data-rolar]').forEach(botao => {
    botao.addEventListener('click', () => rolarParteUI(botao.dataset.rolar));
  });
  document.querySelectorAll('[data-trava]').forEach(caixa => {
    caixa.addEventListener('change', () => {
      estado.classeState = CL.setLock(estado.classeState, caixa.dataset.trava, caixa.checked);
      atualizarPartesUI();
      $('rolagem-status').textContent = CL.PARTS[caixa.dataset.trava] +
        (caixa.checked ? ' travada: “Rolar tudo” não mexe nela.' : ' destravada.');
    });
  });
  $('btn-rolar-tudo').addEventListener('click', () => {
    const resultado = CL.rollAll(estado.classeState);
    estado.classeState = CL.rollLibrary(resultado.state).state;
    sincronizarCapaUI(); atualizarBibliotecaUI();
    gerar();
    $('rolagem-status').textContent = resultado.rolled.length
      ? 'Roladas: ' + resultado.rolled.map(p => CL.PARTS[p]).join(', ') +
        '. Partes travadas foram preservadas.'
      : 'Nada rolado: todas as partes estão travadas.';
  });
  $('btn-desfazer-rolagem').addEventListener('click', () => {
    const resultado = CL.undoRoll(estado.classeState);
    if (!resultado.undone) {
      $('rolagem-status').textContent = 'Nenhuma rolagem para desfazer.';
      return;
    }
    estado.classeState = resultado.state;
    sincronizarCapaUI();
    gerar();
    $('rolagem-status').textContent = 'Última rolagem desfeita: sementes e capa voltaram.';
  });
  $('btn-simbionte').addEventListener('click', () => {
    selecionarPersonagem('simbionte');
    avancadoStatus('Simbionte Parasita aplicado: maw, costelas, tentáculos, núcleo pulsante, almas e aura negra no preview.');
  });
  for (const id of ['pulso-velocidade', 'pulso-intensidade', 'aura-intensidade', 'almas-intensidade']) {
    $(id).addEventListener('input', () => {
      atualizarAvancado(); desenharAvancado(); renderVolumetricoCentro();
    });
  }
  $('tema-efeito').addEventListener('change', () => {
    const efeito = Object.keys(ST.EFFECTS).find(k =>
      ST.EFFECTS[k].theme === $('tema-efeito').value);
    if (efeito) {
      estado.classeState = CL.setTaxonomy(estado.classeState, { effect: efeito });
      $('tema-efeito').value =
        ST.EFFECTS[estado.classeState.taxonomy.effect].theme;
      atualizarTaxonomiaUI();
    }
    gerar({ historico: false });
    status('Efeito aplicado nos pontos focais do clássico e do volumétrico.');
  });
  for (const id of ['contorno', 'limpeza-visual']) {
    $(id).addEventListener('input', () => {
      atualizarOutputsEfeitos();
      regenerarGuiado(id === 'contorno' ? 'contorno' : 'limpeza visual');
    });
  }
  $('btn-pausar-animacao').addEventListener('click', () => {
    estado.animacaoPausada = !estado.animacaoPausada;
    atualizarBotaoPausa();
    if (estado.animacaoPausada) {
      pararAnimacaoSimbionte();
      desenharAvancado();
      avancadoStatus('Animação pausada. O efeito continua exportável em frames/emissivo.');
    } else {
      desenharAvancado();
      iniciarAnimacaoSimbionte();
      avancadoStatus('Animação retomada: só pontos focais e partículas do tema se movem.');
    }
  });
  $('preset-avancado').addEventListener('change', () => {
    if ($('preset-avancado').value === 'simbionteParasita' &&
        estado.classeState.taxonomy.line !== 'simbionte') {
      $('preset-avancado').value = 'evangelineMeka';
      avancadoStatus('Preset Simbionte é do personagem Simbionte (escopo fechado).');
    }
    aplicarPresetAvancado();
    gerar();
    avancadoStatus('Preset volumétrico aplicado: ' + estado.avancado.presetLabel + '.');
  });
  $('espessura').addEventListener('input', () => {
    atualizarAvancado(); desenharModelo();
    avancadoStatus('Espessura ' + $('espessura-valor').textContent +
      ' — veja o volumétrico no centro, ao lado do clássico.');
  });
  $('mostrar-gabarito').addEventListener('change', desenharMedidorEscala);
  $('modulos-avancados').addEventListener('change', e => {
    const id = e.target.dataset.biblioteca;
    if (!id) return;
    const resultado = CL.setLibraryItem(estado.classeState, id, e.target.checked);
    estado.classeState = resultado.state;
    if (!resultado.changed) {
      atualizarBibliotecaUI();
      avancadoStatus('Recusado: ' + resultado.motivo + '.');
      return;
    }
    sincronizarCapaUI();
    atualizarBibliotecaUI();
    gerar({ historico: false });
    avancadoStatus(resultado.item.label +
      (e.target.checked ? ' ligado' : ' desligado') +
      ' — biblioteca do ' + designClasseAtual().lineLabel +
      '; volumétrico no centro: ' + estado.avancado.cuboids.length +
      ' cuboides, ' + SC.formatSize(estado.avancado.bounds.size) + '.');
  });
  $('btn-rolar-biblioteca').addEventListener('click', () => {
    const resultado = CL.rollLibrary(estado.classeState);
    estado.classeState = resultado.state;
    sincronizarCapaUI();
    atualizarBibliotecaUI();
    gerar({ historico: false });
    avancadoStatus('Biblioteca do ' + designClasseAtual().lineLabel +
      ' rolada: ' + (resultado.labels.join(', ') || 'nenhuma dependência') +
      '. Só itens desta classe entraram no sorteio.');
  });
  $('btn-variacao-avancada').addEventListener('click', () => {
    estado.classeState = CL.rollLibrary(estado.classeState).state;
    sincronizarCapaUI(); atualizarBibliotecaUI();
    $('btn-semente').click();
    avancadoStatus('Nova variação volumétrica gerada com a semente “' + estado.avancado.seed + '”.');
  });
  $('btn-aplicar-vanilla').addEventListener('click', () => {
    snapshotHistorico();
    const resultado = ehSimbionte()
      ? S.generateSymbiontLayers({
          seed: estado.avancado.seed, phase: 0.12,
          pulseIntensity: efeitosAtuais().pulseIntensity,
          visual: visualAtual()
        })
      : A.generateVanillaSimulation({
          design: estado.avancado,
          classicPreset: $('preset').value
        });
    estado.layer1 = resultado.layer1;
    estado.layer2 = resultado.layer2;
    estado.icons = resultado.icons;
    desenharTudo();
    avancadoStatus(ehSimbionte()
      ? 'Layers clássicas do Simbionte aplicadas em 64×32: maw, costelas, núcleo e veias. O pulso animado fica no preview/frames; resource pack Java vanilla não garante animar a layer.'
      : 'Espessura simulada aplicada nas layers vanilla 64×32: placas, bevel, costuras e sombra. Isso não cria geometria nova no resource pack Java.');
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
  $('exp-geckolib-animacao').addEventListener('click', () => {
    baixarTexto(
      JSON.stringify(RM.exportGeckoLibAnimation(estado.avancado, visualAtual()), null, 2),
      nomeAvancado('geckolib.animation.json'));
    avancadoStatus('Animação GeckoLib exportada (idle/pulso/walk + partículas do tema). ' +
      'Ela entra no mod com GeckoLib/MCreator junto da geometria, do atlas e do glowmask.');
  });
  $('exp-receita').addEventListener('click', () => {
    const receita = ehSimbionte()
      ? Object.assign({}, estado.avancado.recipe, {
          symbiont: {
            label: 'Simbionte Parasita — Alma do Warden',
            reference: 'Inspiração temática apenas; nenhum pixel da imagem de referência foi copiado ou embutido.',
            particles: S.particleConfig({ effects: efeitosAtuais() })
          }
        })
      : estado.avancado.recipe;
    baixarTexto(JSON.stringify(
      RM.recipeWithMode(receita, estado.modoRender, ajustesDesignAtual()), null, 2),
      nomeAvancado('receita.json'));
  });
  $('exp-emissivo').addEventListener('click', () => {
    const emissivo = FX.emissiveAtlas(estado.avancado, 0.12, visualAtual());
    baixarPng(emissivo.data, emissivo.width, emissivo.height, nomeAvancado('atlas_emissivo.png'));
    avancadoStatus('Atlas emissivo exportado: só os pontos focais do tema brilham; o resto fica transparente.');
  });
  $('exp-frames-atlas').addEventListener('click', () => {
    const strip = FX.effectFramesAtlas(estado.avancado,
      Object.assign({}, visualAtual(), { frames: 8 }));
    baixarPng(strip.data, strip.width, strip.height, nomeAvancado('frames_pulso_atlas.png'));
    avancadoStatus('Frames do efeito no atlas exportados (8 fases). Base para mod/add-on/emissive.');
  });
  $('exp-frames-layers').addEventListener('click', async () => {
    let frames;
    if (ehSimbionte()) {
      frames = S.pulseFramesLayers({
        seed: estado.avancado.seed, frames: 8,
        pulseIntensity: efeitosAtuais().pulseIntensity,
        visual: visualAtual()
      });
    } else {
      const visual = visualAtual();
      const layer1 = [], layer2 = [];
      for (let i = 0; i < 8; i++) {
        const fase = i / 8;
        const resultado = C.generateArmor({
          preset: $('preset').value,
          primary: $('cor-primaria').value,
          secondary: $('cor-secundaria').value,
          accent: FX.effectColor(visual.theme, fase, visual.intensity, true, $('cor-acento').value),
          style: $('estilo').value,
          seed: $('semente').value,
          visual
        });
        layer1.push(resultado.layer1);
        layer2.push(resultado.layer2);
      }
      frames = {
        layer1: FX.frameStrip(layer1, C.WIDTH, C.HEIGHT),
        layer2: FX.frameStrip(layer2, C.WIDTH, C.HEIGHT)
      };
    }
    await baixarPng(frames.layer1.data, frames.layer1.width, frames.layer1.height,
      nomeAvancado('frames_efeito_layer_1.png'));
    await baixarPng(frames.layer2.data, frames.layer2.width, frames.layer2.height,
      nomeAvancado('frames_efeito_layer_2.png'));
    avancadoStatus('Frames do efeito nas layers 64×32 exportados (8 fases cada).');
  });
  $('exp-mcmeta').addEventListener('click', () => {
    baixarTexto(JSON.stringify(FX.animationMetadata(Object.assign({}, visualAtual(), { frames: 8 })).mcmeta, null, 2),
      nomeAvancado('frames_efeito.png.mcmeta'));
    baixarTexto(JSON.stringify(FX.animationMetadata(Object.assign({}, visualAtual(), { frames: 8 })), null, 2),
      nomeAvancado('flipbook_efeito.json'));
    avancadoStatus('.mcmeta e flipbook JSON exportados, com tema, velocidade e limite vanilla registrados.');
  });
  $('exp-particulas').addEventListener('click', () => baixarTexto(
    JSON.stringify(FX.particleConfig(visualAtual(), 'armor'), null, 2),
    nomeAvancado('particulas_efeito.json')));

  $('exp-capa-png').addEventListener('click', () => {
    baixarPng(estado.capaLayer, 64, 32, plano().slug + '_capa_64x32.png');
    avancadoStatus('Capa PNG 64×32 exportada. ' + CL.CAPE_NOTE);
  });
  $('exp-capa-glowmask').addEventListener('click', () => {
    const textura = CL.capeTexture(designClasseAtual());
    baixarPng(textura.glowMask, textura.width, textura.height, plano().slug + '_capa_glowmask.png');
    avancadoStatus('Glowmask da capa exportado: só o emblema brilha.');
  });
  $('exp-capa-geo').addEventListener('click', () => {
    baixarTexto(JSON.stringify(CL.capeGeometry(designClasseAtual()), null, 2),
      plano().slug + '_capa.geo.json');
    avancadoStatus('Geometria da capa exportada (bone “capa”). ' + CL.CAPE_NOTE);
  });
  $('exp-capa-animacao').addEventListener('click', () => {
    baixarTexto(JSON.stringify(
      CL.capeAnimation(designClasseAtual(), efeitosAtuais().pulseSpeed), null, 2),
      plano().slug + '_capa.animation.json');
    avancadoStatus('Animação de balanço da capa exportada (idle/walk, bone “capa”).');
  });

  function itemAtual(kind) {
    return FX.generateItem(kind, { seed: $('semente').value, visual: visualAtual() });
  }
  $('exp-espada').addEventListener('click', () => {
    const item = FX.applyEffectToItem(itemAtual('sword'), 0.12, visualAtual());
    baixarPng(item.data, item.width, item.height, plano().slug + '_espada_flamejante.png');
  });
  $('exp-cajado').addEventListener('click', () => {
    const item = FX.applyEffectToItem(itemAtual('staff'), 0.12, visualAtual());
    baixarPng(item.data, item.width, item.height, plano().slug + '_cajado_magico.png');
  });
  for (const [id, kind, nome] of [
    ['exp-espada-frames', 'sword', 'espada_flamejante'],
    ['exp-cajado-frames', 'staff', 'cajado_magico']
  ]) {
    $(id).addEventListener('click', async () => {
      const item = itemAtual(kind);
      const frames = FX.effectFramesItem(item, Object.assign({}, visualAtual(), { frames: 8 }));
      const emissivo = FX.emissiveItem(item, 0.12, visualAtual());
      await baixarPng(frames.data, frames.width, frames.height,
        plano().slug + '_' + nome + '_frames.png');
      await baixarPng(emissivo.data, emissivo.width, emissivo.height,
        plano().slug + '_' + nome + '_emissivo.png');
      avancadoStatus(item.label + ': frames e emissivo exportados. Efeito funcional completo pode exigir mod/add-on.');
    });
  }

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
      fidelity: Number($('fidelidade-base').value) / 100,
      visual: visualAtual()
    });
    estado.layer1 = resultado.layer1;
    estado.layer2 = resultado.layer2;
    estado.icons = resultado.icons;
    desenharTudo();
    refStatus(`Novo conjunto gerado a partir de “${base.label}”, mantendo estrutura UV, silhueta e distribuição das peças. A referência continua intacta ao lado para comparar.`);
    status('Conjunto derivado da base pronto para editar/exportar (layer 1 e 2 em 64×32).');
  });


  // ---- Estúdio com menus: uma área por vez, estado preservado ----
  function ativarArea(areaId, focar) {
    estado.menu = ST.activateArea(estado.menu, areaId);
    document.querySelectorAll('[data-area]').forEach(secao => {
      const ativa = secao.dataset.area === estado.menu.activeArea;
      secao.hidden = !ativa;
      secao.classList.toggle('ativa', ativa);
    });
    document.querySelectorAll('[data-area-btn]').forEach(botao => {
      const ativa = botao.dataset.areaBtn === estado.menu.activeArea;
      botao.setAttribute('aria-selected', String(ativa));
      botao.tabIndex = ativa ? 0 : -1;
      if (ativa && focar) botao.focus();
    });
    document.body.dataset.area = estado.menu.activeArea;
    if (estado.menu.activeArea === 'partes') {
      estado.fluxo = ST.enterCustomization(estado.fluxo);
    } else if (estado.menu.activeArea === 'guiado') {
      guardarPersonagemAtual();
      estado.fluxo = ST.backToCharacterSelect(estado.fluxo);
      atualizarPersonagemUI();
    }
    $('menu-areas').classList.remove('aberto');
    $('centro-mao-livre').hidden = estado.menu.activeArea !== 'mao-livre';
    requestAnimationFrame(() => { desenharEditor(); desenharModelo(); });
  }
  document.querySelectorAll('[data-area-btn]').forEach(botao => {
    botao.addEventListener('click', () => ativarArea(botao.dataset.areaBtn, false));
    botao.addEventListener('keydown', e => {
      const botoes = [...document.querySelectorAll('[data-area-btn]')];
      const indice = botoes.indexOf(botao);
      let proximo = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') proximo = botoes[(indice + 1) % botoes.length];
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') proximo = botoes[(indice - 1 + botoes.length) % botoes.length];
      if (e.key === 'Home') proximo = botoes[0];
      if (e.key === 'End') proximo = botoes[botoes.length - 1];
      if (proximo) {
        e.preventDefault();
        ativarArea(proximo.dataset.areaBtn, true);
      }
    });
  });

  // ---- Taxonomia: linha → subestilo → efeito → parte ----
  function aplicarTaxonomia(patch, sincronizarClasse) {
    const taxonomy = ST.normalizeTaxonomy(Object.assign({}, estado.classeState.taxonomy, patch));
    if (sincronizarClasse) {
      aplicarClasse(taxonomy.classId, taxonomy);
    } else {
      estado.classeState = CL.setTaxonomy(estado.classeState, taxonomy);
      $('classe').value = estado.classeState.classId;
      $('tema-efeito').value = ST.EFFECTS[taxonomy.effect].theme;
      $('espessura').value = designClasseAtual().thickness;
      atualizarPartesUI();
    }
    gerar();
  }
  document.addEventListener('click', e => {
    const linha = e.target.closest('[data-line]');
    if (linha) {
      selecionarPersonagem(linha.dataset.line);
      return;
    }
    const subestilo = e.target.closest('[data-substyle]');
    if (subestilo) {
      aplicarTaxonomia({ substyle: subestilo.dataset.substyle }, false);
      status('Subestilo: ' + ST.SUBSTYLES[subestilo.dataset.substyle].label + '.');
      return;
    }
    const efeito = e.target.closest('[data-effect-tax]');
    if (efeito) {
      aplicarTaxonomia({ effect: efeito.dataset.effectTax }, false);
      status('Efeito: ' + ST.EFFECTS[efeito.dataset.effectTax].label + '.');
    }
  });
  $('parte-guiada').addEventListener('change', atualizarTaxonomiaUI);
  $('btn-rolar-parte-guiada').addEventListener('click', () =>
    rolarParteUI($('parte-guiada').value));
  $('btn-surpreenda').addEventListener('click', () => {
    const taxonomy = ST.surpriseTaxonomy('surpresa-' + Date.now() + '-' + Math.random());
    aplicarTaxonomia(taxonomy, true);
    status('Surpreenda-me: ' + taxonomy.lineLabel + ' → ' + taxonomy.substyleLabel +
      ' → ' + ST.EFFECTS[taxonomy.effect].label + ', criatividade ' + taxonomy.creativity + '%.');
  });
  $('criatividade').addEventListener('input', () => {
    estado.classeState = CL.setTaxonomy(estado.classeState, {
      creativity: Number($('criatividade').value),
      secondaryWeight: 0, secondaryLine: null
    });
    atualizarTaxonomiaUI();
    regenerarGuiado('criatividade');
  });


  // ---- Fluxo de jogo: eventos ----
  document.querySelectorAll('[data-personagem]').forEach(botao => {
    botao.addEventListener('click', () =>
      selecionarPersonagem(botao.dataset.personagem));
    botao.addEventListener('dblclick', () => {
      selecionarPersonagem(botao.dataset.personagem);
      ativarArea('partes', false);
    });
  });
  $('btn-personalizar').addEventListener('click', () => {
    estado.fluxo = ST.enterCustomization(estado.fluxo);
    ativarArea('partes', false);
    status('Personalizando ' + ST.LINES[estado.fluxo.selectedLine].label +
      ': ◀ ▶ trocam a variante, R rola, L trava.');
  });
  $('btn-voltar-personagem').addEventListener('click', () => {
    guardarPersonagemAtual();
    estado.fluxo = ST.backToCharacterSelect(estado.fluxo);
    ativarArea('guiado', false);
  });
  document.querySelectorAll('[data-aba-personalizar]').forEach(botao => {
    botao.addEventListener('click', () => {
      const aba = botao.dataset.abaPersonalizar;
      $('personalizar-partes').hidden = aba !== 'partes';
      $('personalizar-estilo').hidden = aba !== 'estilo';
      document.querySelectorAll('[data-aba-personalizar]').forEach(b =>
        b.setAttribute('aria-selected', String(b === botao)));
    });
  });
  document.querySelectorAll('[data-aba-area]').forEach(botao => {
    botao.addEventListener('click', () => ativarArea(botao.dataset.abaArea, false));
  });
  document.querySelectorAll('[data-anterior]').forEach(botao => {
    botao.addEventListener('click', () => passoParteUI(botao.dataset.anterior, -1));
  });
  document.querySelectorAll('[data-proxima]').forEach(botao => {
    botao.addEventListener('click', () => passoParteUI(botao.dataset.proxima, 1));
  });
  for (const [id, chave] of [['extra-aureola', 'halo'], ['extra-asas', 'asas']]) {
    $(id).addEventListener('change', () => {
      estado.classeState = CL.setExtras(estado.classeState,
        { [chave]: $(id).checked });
      atualizarBibliotecaUI();
      gerar({ historico: false });
      status((chave === 'halo' ? 'Auréola de anjo ' : 'Asas de luz ') +
        ($(id).checked ? 'adicionada.' : 'removida.'));
    });
  }
  $('arquetipos').addEventListener('click', e => {
    const botao = e.target.closest('[data-arquetipo]');
    if (botao) aplicarArquetipoUI(botao.dataset.arquetipo);
  });
  $('partes-rolagem').addEventListener('click', e => {
    const miniatura = e.target.closest('[data-miniatura-variante]');
    if (miniatura) {
      escolherVarianteUI(miniatura.dataset.miniaturaParte,
        miniatura.dataset.miniaturaVariante);
      return;
    }
    const item = e.target.closest('[data-parte-item]');
    if (item && !e.target.closest('button, select, input, label')) {
      estado.categoriaAtual = item.dataset.parteItem;
      atualizarPartesUI();
      $('rolagem-status').textContent = 'Categoria selecionada: ' +
        CL.PARTS[estado.categoriaAtual] + ' — setas trocam, R rola, L trava.';
    }
  });
  // Atalhos de jogo na personalização: setas, R rola, L trava.
  document.addEventListener('keydown', e => {
    if (estado.menu.activeArea !== 'partes') return;
    const alvo = e.target;
    if (alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'SELECT' ||
        alvo.tagName === 'TEXTAREA' || alvo.isContentEditable)) return;
    const parte = estado.categoriaAtual;
    if (e.key === 'ArrowRight') { e.preventDefault(); passoParteUI(parte, 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); passoParteUI(parte, -1); }
    else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); rolarParteUI(parte); }
    else if (e.key === 'l' || e.key === 'L') {
      e.preventDefault();
      const travada = !designClasseAtual().parts[parte].locked;
      estado.classeState = CL.setLock(estado.classeState, parte, travada);
      atualizarPartesUI();
      $('rolagem-status').textContent = CL.PARTS[parte] +
        (travada ? ' travada.' : ' destravada.');
    }
  });
  $('btn-salvar-conjunto').addEventListener('click', () => {
    const nome = $('nome-conjunto-salvo').value.trim() ||
      ST.LINES[estado.classeState.taxonomy.line].label + ' ' +
        new Date().toLocaleTimeString('pt-BR');
    estado.conjuntosSalvos = ST.saveNamedSet(
      estado.conjuntosSalvos, nome, snapshotAtual());
    persistirConjuntos();
    atualizarConjuntosUI();
    $('conjuntos-status').textContent = 'Conjunto “' + nome + '” salvo neste navegador.';
  });
  $('conjuntos-salvos').addEventListener('click', e => {
    const carregar = e.target.closest('[data-carregar-conjunto]');
    const excluir = e.target.closest('[data-excluir-conjunto]');
    if (carregar) {
      const snap = estado.conjuntosSalvos[carregar.dataset.carregarConjunto];
      if (snap && restaurarSnapshot(snap)) {
        estado.fluxo = ST.selectCharacter(estado.fluxo,
          estado.classeState.taxonomy.line);
        atualizarPersonagemUI();
        $('conjuntos-status').textContent = 'Conjunto “' +
          carregar.dataset.carregarConjunto + '” carregado.';
      }
    } else if (excluir) {
      estado.conjuntosSalvos = ST.removeNamedSet(
        estado.conjuntosSalvos, excluir.dataset.excluirConjunto);
      persistirConjuntos();
      atualizarConjuntosUI();
      $('conjuntos-status').textContent = 'Conjunto excluído.';
    }
  });

  // Aba Erros e melhorias: dados da camada de design system.
  (function montarQualidade() {
    const DS = window.ArmorDesignSystem;
    if (!DS || !$('lista-erros')) return;
    const esc = t => String(t).replace(/[&<>"]/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    $('lista-erros').innerHTML = DS.ERROR_TAXONOMY.map(e =>
      '<article class="cartao item-qualidade"><h3>' + esc(e.categoria) +
      ' <span class="selo-status">' + esc(e.status) + '</span></h3><p>' +
      esc(e.exemplos) + '</p><p class="nota">Verificação: ' +
      esc(e.verificacao) + '</p></article>').join('');
    $('lista-backlog').innerHTML = DS.IMPROVEMENT_BACKLOG.map(b =>
      '<article class="cartao item-qualidade"><h3>' + esc(b.camada) +
      ' · ' + esc(b.item) + '</h3><p class="nota">Impacto ' + esc(b.impacto) +
      ' · esforço ' + esc(b.esforco) + ' · status ' + esc(b.status) +
      '</p></article>').join('');
    $('lista-camadas').innerHTML = DS.LAYERS.map(l =>
      '<article class="cartao item-qualidade"><h3>' + esc(l.nome) +
      '</h3><p class="nota">' + esc(l.arquivos) + '</p><p>' +
      esc(l.regra) + '</p></article>').join('');
    const abas = [['aba-erros', 'lista-erros', 'Erros por categoria'],
      ['aba-backlog', 'lista-backlog', 'Backlog de melhorias'],
      ['aba-camadas', 'lista-camadas', 'Arquitetura em camadas']];
    for (const [btn, lista, rotulo] of abas) {
      $(btn).addEventListener('click', () => {
        for (const [b2, l2] of abas) {
          $(b2).setAttribute('aria-pressed', String(b2 === btn));
          $(l2).hidden = l2 !== lista;
        }
        $('melhorias-status').textContent = rotulo + ' exibido.';
      });
    }
  })();

  $('preset').value = 'asj';
  $('preset-avancado').value = 'evangelineMeka';
  aplicarPreset();
  aplicarPresetAvancado();
  aplicarClasse('evangeline', ST.taxonomyForLine('evangeline'));
  ativarArea('guiado', false);
  atualizarBotaoPausa();
  aplicarZoomEditor(Number($('zoom').value));
  selecionarReferencia();
  aplicarModoRenderUI();
  gerar();
  desenharPersonagens();
  atualizarPersonagemUI();
  carregarConjuntosSalvos();
  estado.undo = []; // o conjunto inicial não é uma edição do usuário
})();
