'use strict';
/*
 * Auditoria DOM da fábrica: carrega index.html + src/*.js num mini-DOM
 * (sem navegador), aciona TODOS os controles como usuário e compara
 * estado/pixels (hash das operações de canvas) antes/depois.
 * Uso: node tools/auditoria-dom.js [--json]
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const raiz = path.join(__dirname, '..');
const hash = s => crypto.createHash('sha1').update(String(s)).digest('hex').slice(0, 10);

class Ctx {
  constructor(canvas) { this.canvas = canvas; this.ops = []; }
  _o(n, a) { if (this.ops.length > 4000) this.ops.splice(0, 2000); this.ops.push(n + ':' + [...a].map(x =>
    (x && x._id) ? 'cv' + x._id : String(x)).join(',')); }
  fillRect(...a) { this._o('fr' + this.fillStyle, a); }
  clearRect(...a) { this._o('cr', a); }
  strokeRect(...a) { this._o('sr' + this.strokeStyle, a); }
  drawImage(...a) { this._o('di', a); }
  putImageData(img, x, y) {
    this._o('pid', [x, y, hash(Buffer.from(img.data).toString('latin1'))]);
    this.canvas._pixels = img;
  }
  getImageData(x, y, w, h) {
    const data = new Uint8ClampedArray(w * h * 4);
    if (this.canvas._pixels && this.canvas._pixels.width === w) data.set(this.canvas._pixels.data);
    return { data, width: w, height: h };
  }
  createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; }
  beginPath() {} closePath() {} moveTo() {} lineTo() {} arc() {}
  fill() { this._o('fill' + this.fillStyle, []); }
  stroke() { this._o('stroke' + this.strokeStyle, []); }
  save() {} restore() {} translate() {} scale() {} rotate() {}
  fillText(t, x, y) { this._o('ft' + this.fillStyle, [t, x, y]); }
  strokeText(t, x, y) { this._o('st', [t, x, y]); }
  measureText(t) { return { width: String(t).length * 6 }; }
  createLinearGradient() { return { addColorStop() {} }; }
  createRadialGradient() { return { addColorStop() {} }; }
  createPattern() { return {}; }
  ellipse() {} quadraticCurveTo() {} bezierCurveTo() {}
  setLineDash() {}
}
let seqCanvas = 0;
class El {
  constructor(tag, attrs, doc) {
    this.tagName = tag.toUpperCase(); this.doc = doc;
    this.attrs = {}; this.children = []; this.parent = null;
    this.listeners = {}; this.style = {}; this.dataset = {};
    this._text = ''; this._html = ''; this.value = ''; this.checked = false;
    this.disabled = false; this.hidden = false; this.files = [];
    this.classList = {
      _s: new Set(),
      add: (...c) => c.forEach(x => this.classList._s.add(x)),
      remove: (...c) => c.forEach(x => this.classList._s.delete(x)),
      toggle: (c, f) => { const on = f == null ? !this.classList._s.has(c) : f;
        on ? this.classList._s.add(c) : this.classList._s.delete(c); return on; },
      contains: c => this.classList._s.has(c)
    };
    for (const [k, v] of Object.entries(attrs || {})) this.setAttribute(k, v);
    if (this.tagName === 'CANVAS') {
      this._id = ++seqCanvas;
      this.width = Number(this.attrs.width) || 300;
      this.height = Number(this.attrs.height) || 150;
      this._ctx = new Ctx(this);
    }
    if (this.attrs.value != null) this.value = this.attrs.value;
    if ('checked' in this.attrs) this.checked = true;
    if ('disabled' in this.attrs) this.disabled = true;
    if ('hidden' in this.attrs) this.hidden = true;
  }
  get id() { return this.attrs.id || ''; }
  get className() { return [...this.classList._s].join(' '); }
  set className(v) { this.classList._s = new Set(String(v).split(/\s+/).filter(Boolean)); }
  setAttribute(k, v) {
    this.attrs[k] = String(v);
    if (k === 'class') this.className = v;
    if (k.startsWith('data-')) {
      const camel = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      this.dataset[camel] = String(v);
    }
    if (k === 'hidden') this.hidden = true;
  }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; if (k === 'hidden') this.hidden = false; }
  hasAttribute(k) { return k in this.attrs; }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  set textContent(v) { this._text = String(v); this.children = []; }
  get innerHTML() { return this._html; }
  set innerHTML(v) {
    this._html = String(v); this.children = []; this._text = ''; this.doc._dirty = true;
    parseFragment(this._html, this.doc, this);
    if (this.tagName === 'SELECT') {
      const opts = this.children.filter(c => c.tagName === 'OPTION');
      const sel = opts.find(o => 'selected' in o.attrs) || opts[0];
      this.value = sel ? (sel.attrs.value != null ? sel.attrs.value : sel.textContent) : '';
    }
  }
  get options() { return this.children.filter(c => c.tagName === 'OPTION'); }
  appendChild(c) { c.parent = this; this.children.push(c); this.doc._register(c); return c; }
  remove() { if (this.parent) this.parent.children =
    this.parent.children.filter(c => c !== this); }
  addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); }
  removeEventListener() {}
  dispatch(t, ev) {
    const e = Object.assign({ type: t, target: this, currentTarget: this,
      preventDefault() {}, stopPropagation() {}, button: 0,
      clientX: 0, clientY: 0, offsetX: 0, offsetY: 0, deltaY: 0,
      key: '', pointerId: 1 }, ev || {});
    if (!e.target) e.target = this;
    let node = e.target;
    while (node) {
      e.currentTarget = node;
      for (const fn of (node.listeners && node.listeners[t]) || []) fn(e);
      node = node.parent;
    }
    for (const fn of this.doc.listeners[t] || []) fn(e);
    return e;
  }
  click() {
    if (this.tagName === 'A' && this.download) {
      this.doc.downloads.push({ nome: this.download, href: String(this.href).slice(0, 60) });
    }
    this.dispatch('click');
  }
  focus() {} blur() {} scrollIntoView() {}
  closest(sel) { let n = this;
    while (n && n.tagName) { if (matches(n, sel)) return n; n = n.parent; }
    return null; }
  setPointerCapture() {} releasePointerCapture() {}
  getBoundingClientRect() {
    return { left: 0, top: 0, width: this.width || 200, height: this.height || 100,
      right: this.width || 200, bottom: this.height || 100 };
  }
  getContext() { return this._ctx; }
  toDataURL() { return 'data:image/png;base64,' + hash(this._ctx.ops.join('|')); }
  toBlob(cb) { cb(new Blob([this.toDataURL()], { type: 'image/png' })); }
  querySelector(sel) { return queryAll(this, sel)[0] || null; }
  querySelectorAll(sel) { return queryAll(this, sel); }
}
function matches(el, sel) {
  if (sel.includes(',')) return sel.split(',').some(p => matches(el, p));
  sel = sel.trim();
  const parts = sel.split(/\s+/);
  if (parts.length > 1) {
    if (!matches(el, parts[parts.length - 1])) return false;
    let p = el.parent;
    while (p) { if (matches(p, parts.slice(0, -1).join(' '))) return true; p = p.parent; }
    return false;
  }
  let m;
  if ((m = sel.match(/^#([\w-]+)$/))) return el.id === m[1];
  if ((m = sel.match(/^\.([\w-]+)$/))) return el.classList.contains(m[1]);
  if ((m = sel.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/)))
    return m[2] == null ? el.hasAttribute(m[1]) : el.getAttribute(m[1]) === m[2];
  if ((m = sel.match(/^([a-z0-9]+)$/i))) return el.tagName === m[1].toUpperCase();
  if ((m = sel.match(/^([a-z0-9]+)\.([\w-]+)$/i)))
    return el.tagName === m[1].toUpperCase() && el.classList.contains(m[2]);
  if ((m = sel.match(/^#([\w-]+)\s+([a-z]+)$/))) return false;
  return false;
}
function queryAll(root, sel) {
  const out = [];
  (function walk(el) {
    for (const c of el.children || []) { if (matches(c, sel)) out.push(c); walk(c); }
  })(root);
  return out;
}
function parseAttrs(s) {
  const attrs = {};
  const re = /([\w-]+)(?:="([^"]*)")?/g; let m;
  while ((m = re.exec(s))) attrs[m[1]] = m[2] == null ? '' : m[2];
  return attrs;
}
const VOID = new Set(['INPUT', 'BR', 'HR', 'IMG', 'LINK', 'META']);
function parseFragment(html, doc, parent) {
  const stack = [parent];
  const re = /<(\/?)([a-zA-Z][\w-]*)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[5] != null) {
      if (m[5].trim()) stack[stack.length - 1]._text += m[5].trim();
      continue;
    }
    const tag = m[2].toUpperCase();
    if (m[1] === '/') {
      for (let i = stack.length - 1; i > 0; i--)
        if (stack[i].tagName === tag) { stack.length = i; break; }
      continue;
    }
    const el = new El(tag, parseAttrs(m[3] || ''), doc);
    stack[stack.length - 1].appendChild(el);
    if (!VOID.has(tag) && m[4] !== '/') stack.push(el);
  }
}
class Doc {
  constructor(html) {
    this.listeners = {}; this.downloads = []; this.erros = [];
    this.body = new El('body', {}, this);
    parseFragment(html.replace(/<script[\s\S]*?<\/script>/g, '')
      .replace(/<style[\s\S]*?<\/style>/g, ''), this, this.body);
  }
  _register() { this._dirty = true; }
  getElementById(id) {
    if (this._dirty || !this._ids) {
      this._ids = new Map();
      const walk = el => { if (el.id && !this._ids.has(el.id)) this._ids.set(el.id, el);
        el.children.forEach(walk); };
      walk(this.body); this._dirty = false;
    }
    return this._ids.get(id) || null;
  }
  querySelector(sel) { return queryAll(this.body, sel)[0] || null; }
  querySelectorAll(sel) { return queryAll(this.body, sel); }
  createElement(tag) { return new El(tag, {}, this); }
  addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); }
}
function carregar() {
  const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
  const doc = new Doc(html);
  const store = {};
  const sandbox = {
    console, setTimeout, TextEncoder, TextDecoder, clearTimeout, setInterval: () => 0, clearInterval() {},
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    document: doc, navigator: { userAgent: 'auditoria' },
    localStorage: {
      getItem: k => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: k => { delete store[k]; }
    },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    PointerEvent: function () {},
    Blob, URL: { createObjectURL: b => 'blob:auditoria/' + hash(b.size + ''),
      revokeObjectURL() {} },
    Image: class { set src(v) { this.width = 64; this.height = 32;
      if (this.onload) setTimeout(() => this.onload(), 0); } },
    FileReader: class { readAsDataURL() { this.result = 'data:,x';
      if (this.onload) setTimeout(() => this.onload(), 0); } },
    alert() {}, confirm: () => true, prompt: () => 'conjunto-auditoria',
    ImageData: class { constructor(data, width, height) {
      this.data = data; this.width = width; this.height = height; } }
  };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  const scripts = ['armor-core', 'minecraft-scale', 'reference-models', 'model3d',
    'studio', 'clean-effects', 'classes-cape', 'advanced-armor', 'symbiont-armor',
    'render-modes', 'design-system', 'freehand', 'app'];
  for (const s of scripts) {
    vm.runInContext(fs.readFileSync(path.join(raiz, 'src', s + '.js'), 'utf8'),
      sandbox, { filename: s + '.js' });
  }
  return { doc, sandbox, store };
}
function snapshot(doc) {
  const partes = [];
  (function walk(el) {
    if (el.tagName === 'CANVAS') partes.push('cv' + chave(el) + ':' + el._ctx.ops.length + ':' + hash(el._ctx.ops.slice(-60).join('|')));
    if (el.id || Object.keys(el.dataset).length) {
      partes.push(chave(el) + '=' + (el.value || '') + (el.checked ? ':on' : '') +
        (el.hidden ? ':hidden' : '') + (el.disabled ? ':dis' : '') + ':' +
        el.className + ':' + (el.attrs['aria-pressed'] || '') +
        (el.attrs['aria-selected'] || '') + '~' + (el._text || '').slice(0, 60));
    }
    el.children.forEach(walk);
  })(doc.body);
  partes.push('downloads:' + doc.downloads.length);
  return hash(partes.join('|'));
}
function rotulo(el) {
  const t = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 48);
  return t || el.attrs['aria-label'] || el.id || el.tagName;
}
function chave(el) {
  const d = Object.entries(el.dataset).map(([k, v]) => k + '=' + v).join(',');
  return (el.id || el.tagName.toLowerCase()) + (d ? '[' + d + ']' : '');
}
async function auditar() {
  const { doc } = carregar();
  await new Promise(r => setTimeout(r, 30));
  const resultados = [];
  const vistos = new Set();
  async function acionar(el, acao, fn) {
    const antes = snapshot(doc); const dlAntes = doc.downloads.length;
    let erro = null;
    try { fn(); } catch (e) { erro = e.message; }
    await new Promise(r => setTimeout(r, acao === 'clique' || acao === 'clique (2º)' ? 5 : 90));
    const depois = snapshot(doc);
    if (process.env.AUDITORIA_PROGRESSO) console.error(resultados.length, chave(el), acao);
    resultados.push({ controle: chave(el), rotulo: rotulo(el), acao,
      mudou: antes !== depois, download: doc.downloads.length > dlAntes
        ? doc.downloads[doc.downloads.length - 1].nome : null,
      erro, disabled: !!el.disabled, hidden: !!el.hidden });
  }
  // Fases de contexto: padrão, personalizar Samurai, Sacerdote.
  const fases = [
    () => {},
    () => { const b = doc.querySelector('[data-personagem="samurai"]');
      if (b) b.click(); const p = doc.getElementById('btn-personalizar');
      if (p) p.click(); },
    () => { const b = doc.querySelector('[data-personagem="sacerdote"]');
      if (b) b.click(); }
  ];
  for (let f = 0; f < fases.length; f++) {
    try { fases[f](); } catch (e) { /* registrado nos controles */ }
    await new Promise(r => setTimeout(r, 10));
    const controles = [];
    (function walk(el) {
      if (['BUTTON', 'INPUT', 'SELECT'].includes(el.tagName)) controles.push(el);
      el.children.forEach(walk);
    })(doc.body);
    for (let el of controles) {
      const k = chave(el) + '|' + el.tagName + '|' + (el.attrs.type || '');
      if (vistos.has(k)) continue;
      // Só audita na fase em que aparece visível; senão tenta na última.
      if (el.hidden && f < fases.length - 1) continue;
      vistos.add(k);
      // Elemento pode ter sido reconstruído por cliques anteriores:
      // reencontra o vivo equivalente; se sumiu, não é controle atual.
      const vivo = [];
      (function walk2(e2) {
        if (chave(e2) + '|' + e2.tagName + '|' + (e2.attrs.type || '') === k) vivo.push(e2);
        e2.children.forEach(walk2);
      })(doc.body);
      if (!vivo.length) continue;
      el = vivo[0];
      if (el.tagName === 'BUTTON') {
        await acionar(el, 'clique', () => el.click());
        // Segundo clique só onde repetir é o uso: rolar, setas, toggles.
        if (/rolar|anterior|proxima|trava|modo|vista|area|personagem|arquetipo|miniatura|tool|layer|gerar|variacao|surpreenda|semente|desfazer|refazer|zoom|biblioteca/i
          .test(chave(el))) {
          await acionar(el, 'clique (2º)', () => el.click());
        }
      } else if (el.tagName === 'SELECT') {
        const opts = el.options.map(o => o.attrs.value != null ? o.attrs.value : o.textContent);
        const outra = opts.find(o => o !== el.value);
        if (outra == null) { resultados.push({ controle: chave(el), rotulo: rotulo(el),
          acao: 'trocar opção', mudou: false, erro: 'sem outra opção' }); continue; }
        await acionar(el, 'trocar para "' + outra + '"', () => {
          el.value = outra; el.dispatch('change'); el.dispatch('input'); });
      } else {
        const tipo = el.attrs.type || 'text';
        if (tipo === 'checkbox') {
          await acionar(el, 'alternar', () => {
            el.checked = !el.checked; el.dispatch('change'); el.dispatch('input'); });
        } else if (tipo === 'range') {
          const min = Number(el.attrs.min || 0), max = Number(el.attrs.max || 100);
          const novo = String(Number(el.value || min) === max ? min : max);
          await acionar(el, 'slider para ' + novo, () => {
            el.value = novo; el.dispatch('input'); el.dispatch('change'); });
        } else if (tipo === 'color') {
          await acionar(el, 'cor #ff0000', () => {
            el.value = '#ff0000'; el.dispatch('input'); el.dispatch('change'); });
        } else if (tipo === 'file') {
          await acionar(el, 'upload sintético', () => {
            el.files = [new Blob(['x'], { type: 'image/png' })];
            el.dispatch('change'); });
        } else {
          await acionar(el, 'digitar', () => {
            el.value = (el.value || '') + '-auditoria';
            el.dispatch('input'); el.dispatch('change'); });
        }
      }
    }
  }
  return resultados;
}
if (require.main === module) {
  auditar().then(r => {
    if (process.argv.includes('--json')) { console.log(JSON.stringify(r, null, 1)); return; }
    const quebrados = r.filter(x => x.erro || (!x.mudou && !x.download));
    console.log('ações auditadas:', r.length, '| sem efeito/erro:', quebrados.length);
    for (const q of quebrados)
      console.log('-', q.controle, '|', q.rotulo, '|', q.acao,
        q.erro ? '| ERRO: ' + q.erro : '| não mudou nada',
        q.disabled ? '(disabled)' : '', q.hidden ? '(hidden)' : '');
  }).catch(e => { console.error('FALHA NA AUDITORIA:', e); process.exit(1); });
}
module.exports = { carregar, auditar, snapshot };
