'use strict';
/*
 * Auditoria completa pedida pelo Sergio (2026-12-26): "sempre tem
 * algo quebrado nesse site". Aciona TODOS os controles no DOM e
 * exige efeito visível/download, exceto idempotentes conhecidos
 * (já selecionado/ativo). Foi assim que apareceu o bug real:
 * rolar por parte e travas eram ligados antes de existirem.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { auditar } = require('../tools/auditoria-dom.js');

// Primeira ação sem efeito só é aceita nestes: já estão ativos/
// selecionados quando a auditoria chega neles, ou explicam no status.
const IDEMPOTENTES = [
  'button[areaBtn=guiado]',
  'button[tool=pencil]',
  'btn-selecao-apagar',
  'button[abaPersonalizar=partes]'
];

test('todos os controles respondem no DOM (auditoria completa)',
  { timeout: 600000 }, async () => {
    const resultados = await auditar();
    assert.ok(resultados.length >= 300,
      'ações auditadas: ' + resultados.length);
    const erros = resultados.filter(r => r.erro);
    assert.deepEqual(erros.map(r => r.controle + ': ' + r.erro), []);
    const quebrados = resultados.filter(r =>
      !r.mudou && !r.download && !r.acao.includes('2º') &&
      !IDEMPOTENTES.includes(r.controle) &&
      !r.controle.startsWith('button[miniaturaParte='));
    assert.deepEqual(
      quebrados.map(r => r.controle + ' | ' + r.acao), [],
      'controles sem efeito na primeira ação');
    // Rolar por parte e trava: o bug que o Sergio via na tela.
    for (const parte of ['capacete', 'visor', 'peitoral', 'bracos',
                         'calca', 'botas', 'capa', 'nucleo', 'acessorio']) {
      const rolar = resultados.find(r =>
        r.controle === 'button[rolar=' + parte + ']' && r.acao === 'clique');
      assert.ok(rolar && rolar.mudou, 'rolar ' + parte + ' muda na hora');
      const trava = resultados.find(r =>
        r.controle === 'input[trava=' + parte + ']');
      assert.ok(trava && trava.mudou, 'trava ' + parte + ' responde');
    }
    const downloads = resultados.filter(r => r.download);
    assert.ok(downloads.length >= 15,
      'exportações gerando download: ' + downloads.length);
  });
