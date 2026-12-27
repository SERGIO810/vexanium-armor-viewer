'use strict';
/*
 * Gera um HTML autocontido da fábrica (CSS e JS embutidos),
 * para testar sem servidor e sem esperar o merge.
 * Uso: node tools/build-standalone.js [saida.html]
 */
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '..');
const ler = rel => fs.readFileSync(path.join(raiz, rel), 'utf8');
const seguro = js => js.replace(/<\/script/gi, '<\\/script');

function main() {
  const saida = process.argv[2] || 'fabrica-de-armaduras.html';
  let html = ler('index.html');
  html = html.replace(
    '<link rel="stylesheet" href="styles.css">',
    () => '<style>\n' + ler('styles.css') + '\n</style>');
  for (const script of ['src/armor-core.js', 'src/minecraft-scale.js', 'src/reference-models.js', 'src/model3d.js', 'src/studio.js',
  'src/clean-effects.js', 'src/classes-cape.js', 'src/advanced-armor.js', 'src/symbiont-armor.js', 'src/render-modes.js', 'src/design-system.js', 'src/freehand.js', 'src/app.js']) {
    html = html.replace(
      '<script src="' + script + '"></script>',
      () => '<script>\n' + seguro(ler(script)) + '\n</script>');
  }
  if (/<link rel="stylesheet"|<script src=/.test(html)) {
    throw new Error('Ainda restou referência externa no HTML autocontido.');
  }
  fs.writeFileSync(saida, html);
  console.log('HTML autocontido escrito em ' + saida + ' (' + html.length + ' bytes)');
}

if (require.main === module) main();
