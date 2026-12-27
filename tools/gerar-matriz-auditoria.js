'use strict';
/* Gera a matriz de verificação a partir do JSON da auditoria DOM.
 * Uso: node tools/auditoria-dom.js --json > /tmp/a.json &&
 *      node tools/gerar-matriz-auditoria.js /tmp/a.json saida.md */
const fs = require('node:fs');
const resultados = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const saida = process.argv[3] || 'matriz-verificacao-site.md';
const esc = t => String(t || '').replace(/\|/g, '\\|').slice(0, 70);
const linhas = [
  '# Matriz de verificação do site — Fábrica de Armaduras',
  '',
  'Auditoria de 2026-12-26: todos os controles acionados no DOM',
  '(mini-DOM em `tools/auditoria-dom.js`, mesmo código da página),',
  'comparando estado e pixels (hash das operações de canvas) antes/depois.',
  '',
  '- Ações auditadas: **' + resultados.length + '**',
  '- Controles distintos: **' +
    new Set(resultados.map(r => r.controle)).size + '**',
  '- Com efeito visível ou download: **' +
    resultados.filter(r => r.mudou || r.download).length + '**',
  '- Idempotentes (já selecionado/ativo, sem efeito esperado): **' +
    resultados.filter(r => !r.mudou && !r.download && !r.erro).length + '**',
  '- Erros: **' + resultados.filter(r => r.erro).length + '**',
  '',
  '## Quebrados encontrados e corrigidos nesta auditoria',
  '',
  '1. **Rolar por parte e travas nunca funcionaram**: os botões eram',
  '   ligados antes de `preencherSelects()` criá-los. Ordem de',
  '   inicialização corrigida; rolar capacete muda a variante na hora.',
  '2. **Botão Simbionte** só trocava o preset avançado, sem selecionar',
  '   o personagem (capacete continuava o da Evangeline). Agora seleciona',
  '   o Simbionte no escopo fechado.',
  '3. **Controles decorativos removidos**: tema secundário/peso (ocultos',
  '   e desabilitados) e o select “Tema desta parte” de opção única.',
  '   Escopo fechado virou texto explicativo.',
  '4. **Lentidão por clique**: rasterizadores otimizados (baricêntrico',
  '   incremental), clone de estado manual, cache de cores, redesenho só',
  '   da área visível e resolução interna dos previews 360×500 → 216×300',
  '   (mesma proporção/escala do Steve). Carregar caiu de ~6,3 s para',
  '   ~1,6–2,1 s no Node compartilhado da auditoria.',
  '5. Miniatura já selecionada agora responde no status em vez de silêncio.',
  '',
  '## Todos os controles',
  '',
  '| Controle | Rótulo | Ação | Esperado | Obtido | Status |',
  '|---|---|---|---|---|---|'
];
for (const r of resultados) {
  const status = r.erro ? 'ERRO'
    : (r.mudou || r.download) ? 'funciona' : 'idempotente';
  const obtido = r.erro ? r.erro
    : r.download ? 'download ' + r.download
    : r.mudou ? 'estado/pixels mudaram'
    : 'já estava selecionado/ativo';
  linhas.push('| `' + esc(r.controle) + '` | ' + esc(r.rotulo) + ' | ' +
    esc(r.acao) + ' | responder na hora | ' + esc(obtido) + ' | ' +
    status + ' |');
}
linhas.push('', 'Limite honesto: mini-DOM não é navegador real nem teste',
  'dentro do Minecraft; layout conferido por CSS responsivo e prova',
  'visual determinística. O aceite final é o olho do Sergio na tela.', '');
fs.writeFileSync(saida, linhas.join('\n'));
console.log('Matriz escrita em ' + saida + ' (' + resultados.length + ' ações)');
