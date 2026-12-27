/*
 * Modelo pronto 3D da Fábrica de Armaduras.
 *
 * O site anterior (main e8f2464) usava skinview3d: compunha uma skin
 * 64×64 a partir das layers e deixava a biblioteca girar o modelo.
 * O mapeamento de regiões dele estava certo, mas o modelo era o da
 * skin (overlay fino), não o da armadura, e a textura passava por
 * upscale 1024×512 antes de chegar lá.
 *
 * Aqui as caixas humanoid são montadas diretamente das layers
 * nativas 64×32, com o inflate da armadura (layer 1 = 1, camada
 * externa do capacete = 1,5, layer 2 = 0,5) e rasterização por
 * software determinística: o mesmo código roda no navegador e nos
 * testes em Node, sem CDN e sem depender de WebGL.
 *
 * Convenção de coordenadas (unidades = pixels Minecraft):
 *   x cresce para a esquerda do personagem (lado esquerdo dele),
 *   y cresce para cima (0 = sola dos pés, 32 = topo da cabeça),
 *   z cresce para a frente do personagem.
 * "right"/"left" nas faces são o lado direito/esquerdo DO PERSONAGEM:
 * a face "right" fica no plano x mínimo e a "left" no x máximo.
 * Braço/perna esquerdos reutilizam a UV do direito com mirror,
 * como no jogo: mirror troca as faces laterais e inverte o u.
 */
(function (global) {
  'use strict';

  const C = typeof module !== 'undefined' && module.exports
    ? require('./armor-core.js')
    : global.ArmorCore;
  const SC = typeof module !== 'undefined' && module.exports
    ? require('./minecraft-scale.js')
    : global.ArmorScale;

  // Peças do modelo pronto. center/size são a caixa base (sem inflate);
  // a caixa renderizada cresce `inflate` para cada lado.
  const MODEL_PARTS = Object.freeze([
    // Corpo base (silhueta neutra sob a armadura).
    { id: 'baseHead',     label: 'Cabeça (base)',    layer: 0, center: [0, 28, 0],  size: [8, 8, 8],   inflate: 0,   color: '#c8a07a' },
    { id: 'baseBody',     label: 'Tronco (base)',    layer: 0, center: [0, 18, 0],  size: [8, 12, 4],  inflate: 0,   color: '#31517d' },
    { id: 'baseRightArm', label: 'Braço direito (base)', layer: 0, center: [-6, 18, 0], size: [4, 12, 4], inflate: 0, color: '#c8a07a' },
    { id: 'baseLeftArm',  label: 'Braço esquerdo (base)', layer: 0, center: [6, 18, 0],  size: [4, 12, 4], inflate: 0, color: '#c8a07a' },
    { id: 'baseRightLeg', label: 'Perna direita (base)', layer: 0, center: [-2, 6, 0],  size: [4, 12, 4], inflate: 0, color: '#2c3e5e' },
    { id: 'baseLeftLeg',  label: 'Perna esquerda (base)', layer: 0, center: [2, 6, 0],   size: [4, 12, 4], inflate: 0, color: '#2c3e5e' },
    // Layer 2 — cinto e calça, inflate 0,5 (fica sob a layer 1).
    { id: 'leggingsBody',    label: 'Cinto (layer 2)',        layer: 2, uvBox: 'body', center: [0, 18, 0],  size: [8, 12, 4], inflate: 0.5 },
    { id: 'leggingsRightLeg',label: 'Calça direita (layer 2)',layer: 2, uvBox: 'leg',  center: [-2, 6, 0],  size: [4, 12, 4], inflate: 0.5 },
    { id: 'leggingsLeftLeg', label: 'Calça esquerda (layer 2)',layer: 2, uvBox: 'leg', center: [2, 6, 0],   size: [4, 12, 4], inflate: 0.5, mirror: true },
    // Layer 1 — capacete, peitoral, braços e botas, inflate 1;
    // camada externa do capacete com 1,5 para não brigar em z.
    { id: 'helmet',        label: 'Capacete (layer 1)',        layer: 1, uvBox: 'head',        center: [0, 28, 0],  size: [8, 8, 8],   inflate: 1 },
    { id: 'helmetOverlay', label: 'Capacete externo (layer 1)',layer: 1, uvBox: 'headOverlay', center: [0, 28, 0],  size: [8, 8, 8],   inflate: 1.5 },
    { id: 'chestplateBody',label: 'Peitoral (layer 1)',        layer: 1, uvBox: 'body',        center: [0, 18, 0],  size: [8, 12, 4],  inflate: 1 },
    { id: 'rightArm',      label: 'Braço direito (layer 1)',   layer: 1, uvBox: 'arm',         center: [-6, 18, 0], size: [4, 12, 4],  inflate: 1 },
    { id: 'leftArm',       label: 'Braço esquerdo (layer 1)',  layer: 1, uvBox: 'arm',         center: [6, 18, 0],  size: [4, 12, 4],  inflate: 1, mirror: true },
    { id: 'rightBoot',     label: 'Bota direita (layer 1)',    layer: 1, uvBox: 'leg',         center: [-2, 6, 0],  size: [4, 12, 4],  inflate: 1 },
    { id: 'leftBoot',      label: 'Bota esquerda (layer 1)',   layer: 1, uvBox: 'leg',         center: [2, 6, 0],   size: [4, 12, 4],  inflate: 1, mirror: true }
  ]);

  const FACE_NORMALS = {
    front: [0, 0, 1], back: [0, 0, -1],
    right: [-1, 0, 0], left: [1, 0, 0],
    top: [0, 1, 0], bottom: [0, -1, 0]
  };
  const FACE_SHADE = { front: 1, back: 0.72, right: 0.84, left: 0.92, top: 1.08, bottom: 0.55 };

  function partBounds(part) {
    const [cx, cy, cz] = part.center;
    const [w, h, d] = part.size;
    const i = part.inflate || 0;
    return {
      min: [cx - w / 2 - i, cy - h / 2 - i, cz - d / 2 - i],
      max: [cx + w / 2 + i, cy + h / 2 + i, cz + d / 2 + i],
      size: [w + 2 * i, h + 2 * i, d + 2 * i]
    };
  }

  // Vértices da face na ordem (s,t) = (0,0) (1,0) (1,1) (0,1),
  // com s acompanhando o u da textura e t acompanhando o v (para baixo).
  function faceVertices(part, face) {
    const { min, max } = partBounds(part);
    const [x0, y0, z0] = min;
    const [x1, y1, z1] = max;
    switch (face) {
      case 'front':  return [[x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1]];
      case 'back':   return [[x1, y1, z0], [x0, y1, z0], [x0, y0, z0], [x1, y0, z0]];
      case 'right':  return [[x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [x0, y0, z0]];
      case 'left':   return [[x1, y1, z1], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1]];
      case 'top':    return [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
      case 'bottom': return [[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]];
      default: throw new Error('Face desconhecida: ' + face);
    }
  }

  // Qual retângulo UV alimenta cada face geométrica. Com mirror
  // (membro esquerdo), as faces laterais trocam e o u inverte.
  function uvFaceFor(part, face) {
    if (!part.mirror) return { uvFace: face, flipU: false };
    if (face === 'right') return { uvFace: 'left', flipU: true };
    if (face === 'left') return { uvFace: 'right', flipU: true };
    return { uvFace: face, flipU: true };
  }

  function buildFaces() {
    const faces = [];
    for (const part of MODEL_PARTS) {
      for (const face of Object.keys(FACE_NORMALS)) {
        const { uvFace, flipU } = uvFaceFor(part, face);
        const rect = part.uvBox
          ? C.facesFor(part.uvBox).find(f => f.face === uvFace)
          : null;
        faces.push({
          part: part.id, partLabel: part.label, layer: part.layer,
          face, uvFace, flipU, mirror: !!part.mirror,
          uvBox: part.uvBox || null,
          rect: rect ? { x: rect.x, y: rect.y, w: rect.w, h: rect.h } : null,
          color: part.color || null,
          normal: FACE_NORMALS[face],
          vertices: faceVertices(part, face)
        });
      }
    }
    return faces;
  }

  // Amostra o texel da layer no ponto (s,t) da face, já com mirror.
  function sampleFace(face, layer1, layer2, s, t) {
    if (face.layer === 0) {
      const [r, g, b] = C.hexToRgb(face.color);
      return [r, g, b, 255];
    }
    const dados = face.layer === 1 ? layer1 : layer2;
    const { rect } = face;
    const u = face.flipU ? 1 - s : s;
    const tx = rect.x + Math.min(rect.w - 1, Math.max(0, Math.floor(u * rect.w)));
    const ty = rect.y + Math.min(rect.h - 1, Math.max(0, Math.floor(t * rect.h)));
    return C.getPixel(dados, tx, ty);
  }

  function rotatePoint([x, y, z], yaw, pitch) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;
    return [x1, y2, z2];
  }

  /*
   * Rasteriza o modelo pronto para um buffer RGBA.
   * yaw/pitch em radianos; zoom multiplica a escala base.
   * shade=false devolve as cores exatas da textura (fixture).
   */
  function renderModel(options) {
    const opts = options || {};
    const width = opts.width || 480;
    const height = opts.height || 560;
    const yaw = opts.yaw || 0;
    const pitch = opts.pitch == null ? 0.12 : opts.pitch;
    const zoom = opts.zoom || 1;
    const shade = opts.shade !== false;
    const layer1 = opts.layer1 || C.blankLayer();
    const layer2 = opts.layer2 || C.blankLayer();
    const background = opts.background || [10, 19, 34, 255];

    const data = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i++) {
      data[i * 4] = background[0]; data[i * 4 + 1] = background[1];
      data[i * 4 + 2] = background[2]; data[i * 4 + 3] = background[3];
    }
    const depth = new Float32Array(width * height).fill(-Infinity);

    // Câmera única compartilhada com o volumétrico: o corpo clássico
    // (gabarito confirmado) tem o mesmo tamanho de tela dos dois lados.
    // Só o enquadramento mudou; a geometria clássica não foi alterada.
    const scale = SC.frameScale(width, height, zoom);
    const cx = width / 2;
    const cy = height / 2 + SC.FRAME.centerY * scale;

    const project = p => {
      const [x, y, z] = rotatePoint(p, yaw, pitch);
      return [cx + x * scale, cy - y * scale, z];
    };

    for (const face of buildFaces()) {
      const normal = rotatePoint(face.normal, yaw, pitch);
      if (normal[2] <= 0.001) continue; // face virada para longe da câmera
      const pts = face.vertices.map(project);
      const st = [[0, 0], [1, 0], [1, 1], [0, 1]];
      const tris = [[0, 1, 2], [0, 2, 3]];
      const factor = shade ? FACE_SHADE[face.face] : 1;
      for (const tri of tris) {
        const [a, b, c] = tri.map(i => pts[i]);
        const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        if (Math.abs(area) < 1e-9) continue;
        const minX = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
        const maxX = Math.min(width - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
        const minY = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])));
        const maxY = Math.min(height - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
        const invArea = 1 / area;
        const e0x = (b[1] - c[1]) * invArea;
        const e1x = (c[1] - a[1]) * invArea;
        const dados = face.layer === 1 ? layer1 : layer2;
        const rect = face.rect;
        const corSolida = face.layer === 0 ? C.hexToRgb(face.color) : null;
        const sA = st[tri[0]][0], sB = st[tri[1]][0], sC = st[tri[2]][0];
        const tA = st[tri[0]][1], tB = st[tri[1]][1], tC = st[tri[2]][1];
        for (let py = minY; py <= maxY; py++) {
          const y = py + 0.5;
          let w0 = ((b[0] - (minX + 0.5)) * (c[1] - y) - (b[1] - y) * (c[0] - (minX + 0.5))) * invArea;
          let w1 = ((c[0] - (minX + 0.5)) * (a[1] - y) - (c[1] - y) * (a[0] - (minX + 0.5))) * invArea;
          for (let px = minX; px <= maxX; px++, w0 += e0x, w1 += e1x) {
            const w2 = 1 - w0 - w1;
            if (w0 < -0.001 || w1 < -0.001 || w2 < -0.001) continue;
            const idx = py * width + px;
            const z = w0 * a[2] + w1 * b[2] + w2 * c[2];
            if (z <= depth[idx]) continue;
            let r, g, bl, alpha;
            if (corSolida) { r = corSolida[0]; g = corSolida[1]; bl = corSolida[2]; alpha = 255; }
            else {
              const sv = w0 * sA + w1 * sB + w2 * sC;
              const tv = w0 * tA + w1 * tB + w2 * tC;
              const u = face.flipU ? 1 - sv : sv;
              const tx = rect.x + Math.min(rect.w - 1, Math.max(0, Math.floor(u * rect.w)));
              const ty = rect.y + Math.min(rect.h - 1, Math.max(0, Math.floor(tv * rect.h)));
              const i = (ty * 64 + tx) * 4;
              r = dados[i]; g = dados[i + 1]; bl = dados[i + 2]; alpha = dados[i + 3];
            }
            if (alpha < 128) continue;
            depth[idx] = z;
            const o = idx * 4;
            data[o] = Math.min(255, r * factor);
            data[o + 1] = Math.min(255, g * factor);
            data[o + 2] = Math.min(255, bl * factor);
            data[o + 3] = 255;
          }
        }
      }
    }
    return { width, height, data };
  }

  /*
   * Fixture diagnóstica: cada caixa/face da textura ganha uma cor
   * única e marcadores de canto com cores fora da paleta diagnóstica,
   * para provar no render que cada face UV cai na face 3D certa,
   * sem espelhamento, troca de lado ou layer trocada.
   */
  const DIAGNOSTIC_COLORS = {
    head:        { front: '#ff0000', back: '#800000', right: '#ff8000', left: '#804000', top: '#ffff00', bottom: '#808000' },
    headOverlay: { front: '#00ff00', back: '#008000', right: '#00ff80', left: '#008040', top: '#80ff00', bottom: '#408000' },
    body:        { front: '#0000ff', back: '#000080', right: '#0080ff', left: '#004080', top: '#00ffff', bottom: '#008080' },
    arm:         { front: '#ff00ff', back: '#800080', right: '#ff80c0', left: '#804060', top: '#c000ff', bottom: '#600080' },
    leg:         { front: '#ffffff', back: '#808080', right: '#c0c0c0', left: '#404040', top: '#ffd700', bottom: '#8b4513' }
  };

  function diagnosticTextures() {
    const layer1 = C.blankLayer();
    const layer2 = C.blankLayer();
    const paint = (dados, boxName) => {
      for (const face of C.facesFor(boxName)) {
        const cor = DIAGNOSTIC_COLORS[boxName][face.face];
        for (let y = 0; y < face.h; y++) {
          for (let x = 0; x < face.w; x++) {
            C.setPixel(dados, face.x + x, face.y + y, cor);
          }
        }
        // Marcadores de canto: orientação dentro da face.
        C.setPixel(dados, face.x, face.y, '#123456');
        C.setPixel(dados, face.x + face.w - 1, face.y, '#fedcba');
        C.setPixel(dados, face.x, face.y + face.h - 1, '#abcdef');
        C.setPixel(dados, face.x + face.w - 1, face.y + face.h - 1, '#654321');
      }
    };
    for (const box of ['head', 'headOverlay', 'body', 'arm', 'leg']) paint(layer1, box);
    for (const box of ['body', 'leg']) paint(layer2, box);
    return { layer1, layer2 };
  }

  const VIEWS = Object.freeze({
    frente:   { label: 'Frente',   yaw: 0,            pitch: 0.12 },
    costas:   { label: 'Costas',   yaw: Math.PI,      pitch: 0.12 },
    direita:  { label: 'Direita do personagem',  yaw: Math.PI / 2,  pitch: 0.12 },
    esquerda: { label: 'Esquerda do personagem', yaw: -Math.PI / 2, pitch: 0.12 },
    tresQuartos: { label: '3/4',   yaw: -0.65,        pitch: 0.18 },
    topo:     { label: 'Topo',     yaw: -0.65,        pitch: 0.95 }
  });

  const api = {
    MODEL_PARTS, FACE_NORMALS, FACE_SHADE, DIAGNOSTIC_COLORS, VIEWS,
    FRAME: SC.FRAME, frameScale: SC.frameScale,
    partBounds, faceVertices, uvFaceFor, buildFaces, sampleFace,
    rotatePoint, renderModel, diagnosticTextures
  };
  global.ArmorModel3D = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
