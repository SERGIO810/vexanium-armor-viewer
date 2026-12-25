/*
 * Biblioteca de modelos de referência para comparação.
 *
 * O modelo "Evangeline ASJ NET" é o mesmo gerado para o Sergio
 * (evangeline_layer_1.png / evangeline_layer_2.png, 64×32), embutido
 * como paleta + RLE textual para o repositório não precisar de binário.
 * A decodificação reconstrói os pixels RGBA exatamente; os testes
 * conferem o SHA-256 dos bytes RGBA de cada layer.
 */
(function (global) {
  'use strict';

  const REFERENCE_MODELS = Object.freeze({
    evangeline: Object.freeze({
      id: 'evangeline',
      label: 'Evangeline ASJ NET (modelo gerado)',
      description: 'Armadura Evangeline/ASJ NET gerada para o Sergio, em escala real 64×32.',
      width: 64,
      height: 32,
      layers: Object.freeze([
        Object.freeze({
          sha256: '1b719989fd6cc294fabeb06e30c0656ca34aeff47557e6575bbc2f9dbf817d82',
          palette: Object.freeze(["00000000", "0b0f14ff", "0284c7ff", "0f172aff", "67e8f9ff", "1f2937ff", "0ea5e9ff", "e2e8f0ff", "22d3eeff", "475569ff", "fbbf24ff"]),
          rle: "8:0,4:1,4:2,8:3,48:0,1:1,2:4,1:1,4:2,8:3,48:0,1:1,1:4,1:5,1:1,4:2,8:3,48:0,4:1,1:6,3:2,8:3,48:0," +
            "4:1,4:2,8:3,48:0,1:1,1:5,2:1,2:2,1:6,1:2,8:3,48:0,4:1,4:2,8:3,48:0,4:1,4:2,8:3,40:0,12:1,16:2,4:" +
            "1,32:0,1:1,1:5,7:1,1:5,1:1,2:7,1:6,3:2,1:6,7:2,1:6,2:2,1:5,3:1,32:0,6:1,1:5,3:1,4:7,8:2,1:6,3:2," +
            "4:4,2:1,32:0,2:1,3:4,4:1,1:7,1:8,2:7,1:8,1:7,3:2,3:4,4:2,1:4,2:2,2:1,1:4,1:1,32:0,1:1,1:4,3:8,1:" +
            "4,4:1,4:7,3:2,1:4,3:8,1:4,4:2,4:4,2:1,32:0,2:1,3:4,4:1,1:5,1:7,2:3,1:7,1:6,3:2,3:4,6:2,2:4,3:1,3" +
            "2:0,10:1,4:7,13:2,1:6,4:1,32:0,8:2,3:1,2:4,3:2,8:1,3:2,2:4,3:1,40:0,4:9,8:0,4:1,4:2,4:1,4:2,8:0," +
            "4:9,4:3,20:0,4:9,8:0,4:1,4:2,4:1,4:2,8:0,4:9,4:3,20:0,4:9,8:0,1:1,1:5,2:1,2:2,1:6,1:2,4:1,4:2,8:" +
            "0,4:9,4:3,20:0,4:9,8:0,4:1,4:2,4:1,4:2,8:0,4:9,4:3,28:0,7:1,2:4,10:2,2:4,3:1,16:9,24:0,1:1,1:5,3" +
            ":1,1:5,2:1,2:2,1:6,2:2,1:6,3:2,1:6,3:2,1:6,7:1,1:5,1:2,1:6,4:2,1:1,1:5,1:2,1:6,24:0,5:1,2:7,1:1," +
            "1:2,2:10,8:2,2:4,9:1,6:2,2:1,2:2,24:0,1:1,1:4,2:1,1:7,2:1,1:7,1:10,4:2,1:4,4:2,4:4,2:1,16:4,24:0" +
            ",4:1,4:7,1:2,2:10,6:2,2:4,1:2,1:1,2:4,2:1,1:5,4:1,3:2,1:6,2:2,2:1,2:2,24:0,2:1,1:4,1:5,1:7,2:1,1" +
            ":7,3:2,1:10,2:2,1:4,1:6,2:2,4:4,7:1,1:5,1:2,1:6,4:2,1:1,1:5,1:2,1:6,24:0,4:1,1:7,2:1,1:7,2:10,9:" +
            "2,2:4,9:1,6:2,2:1,2:2,24:0,1:1,1:4,2:1,1:5,2:1,2:4,2:2,1:6,1:2,1:4,5:2,2:4,4:1,2:8,2:1,2:8,2:2,2" +
            ":8,1:2,1:1,2:8,1:2,8:0,16:4,7:1,2:4,10:2,2:4,9:1,6:2,2:1,2:2,8:0,6:1,8:2,2:1,7:9,2:4,10:9,2:4,3:" +
            "9,2:1,1:5,1:1,1:5,1:1,4:2,1:6,1:2,1:5,1:1,2:2,8:0,1:1,1:5,3:1,1:5,1:2,1:6,1:2,1:6,3:2,1:6,1:1,1:" +
            "5,8:1,12:2,10:1,6:2,2:1,2:2,8:0,16:9,1:1,1:4,5:1,2:4,4:2,1:4,5:2,2:4,3:1,16:4,8:0"
        }),
        Object.freeze({
          sha256: '8d4d2446ef4f860260a3f768c62be18e52fdaea28f2323ad8b239307f8a58292',
          palette: Object.freeze(["00000000", "0b0f14ff", "0284c7ff", "1f2937ff", "0ea5e9ff", "67e8f9ff", "e2e8f0ff", "94a3b8ff", "475569ff"]),
          rle: "1028:0,2:1,2:2,60:0,2:1,2:2,60:0,2:1,2:2,60:0,2:1,2:2,56:0,6:1,6:2,2:1,2:2,48:0,1:1,1:3,3:1,1:3," +
            "1:2,1:4,1:2,1:4,2:2,1:1,1:3,1:2,1:4,48:0,6:1,6:2,2:1,2:2,48:0,16:5,48:0,1:1,2:6,2:1,2:7,2:2,2:6," +
            "2:2,2:7,1:1,48:0,1:1,2:6,2:1,2:7,2:2,2:6,2:2,2:7,1:1,48:0,6:1,6:2,2:1,2:2,48:0,2:1,1:3,1:1,1:3,1" +
            ":1,1:2,1:4,2:2,1:4,1:2,1:3,1:1,1:2,1:4,64:0,7:8,2:5,10:8,2:5,3:8,40:0,8:1,12:2,4:1,40:0,1:1,1:5," +
            "5:1,2:5,4:2,1:5,5:2,2:5,3:1,40:0,8:1,12:2,4:1,24:0"
        })
      ])
    })
  });

  function decodeLayer(spec, width, height) {
    const total = width * height;
    const out = new Uint8ClampedArray(total * 4);
    let pos = 0;
    for (const run of spec.rle.split(',')) {
      const [countText, indexText] = run.split(':');
      const count = Number(countText);
      const hex = spec.palette[Number(indexText)];
      if (!hex || !Number.isInteger(count) || count <= 0) {
        throw new Error('Modelo de referência corrompido (RLE inválido).');
      }
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = parseInt(hex.slice(6, 8), 16);
      for (let i = 0; i < count; i++) {
        if (pos >= total) throw new Error('Modelo de referência corrompido (pixels demais).');
        out[pos * 4] = r; out[pos * 4 + 1] = g; out[pos * 4 + 2] = b; out[pos * 4 + 3] = a;
        pos++;
      }
    }
    if (pos !== total) throw new Error('Modelo de referência corrompido (pixels faltando).');
    return out;
  }

  function decodeReferenceModel(id) {
    const model = REFERENCE_MODELS[id];
    if (!model) throw new Error('Modelo de referência desconhecido: ' + id);
    return {
      id: model.id,
      label: model.label,
      description: model.description,
      width: model.width,
      height: model.height,
      layer1: decodeLayer(model.layers[0], model.width, model.height),
      layer2: decodeLayer(model.layers[1], model.width, model.height)
    };
  }

  const api = { REFERENCE_MODELS, decodeLayer, decodeReferenceModel };
  global.ArmorReferences = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
