# Diretrizes por classe — o que vai em cada classe

Documento normativo da fábrica de armaduras. Serve para **não misturar**
o que pertence a cada classe e para **adicionar mais variações** de
modelos/partes sem quebrar o escopo. A validação em código
(`CLASS_GUIDELINES`, `validateVariantForClass` e `registerVariant` em
`src/classes-cape.js`) aplica estas regras; os testes em
`tests/samurai-arquetipos.test.js` provam a rejeição de mistura.

## Regra-mestra: só armadura vestível, sem arma no modelo

A fábrica modela **armadura vestível**: capacete, peitoral, calça,
botas, capa e relevos vestíveis da classe. **Armas, ferramentas e
itens de mão ou costas (katana, kunai, shuriken, machado, cajado,
espada) NÃO entram no modelo da armadura nem nas bibliotecas de
dependência** — no Minecraft existe o item propriamente dito; se o
personagem usar katana, é o item do jogo, não parte da armadura. No
máximo, item aparece como ícone separado na vitrine de itens, nunca
preso ao corpo. Em código: `WEAPONS_NOT_ARMOR` +
`validateVariantForClass`/`registerVariant` rejeitam arma em qualquer
classe, e estado salvo antigo com arma/viseira estrangeira é
sanitizado ao resolver (não volta pelo snapshot/localStorage).

Capacete/visor fechado por classe: **Samurai só kabuto/menpo/maedate**
(visor: olhos separados, menpo dourado, máscara oni); **viseira
luminosa/tecnológica só Robô e Evangeline/ASJ**. Rolar capacete muda
visivelmente e redesenha na hora.

## Regra geral de capacete / visor / capuz (`faceMode`)

Toda variante de **capacete** e de **visor** declara um `faceMode`:

| faceMode | Significado |
|---|---|
| `aberto` | Rosto/olhos do personagem visíveis. Capuz aberto mostra os olhos: no clássico 64×32 a área dos olhos fica transparente/sem pintura sobre a skin (com os olhos desenhados); no preview os olhos aparecem. |
| `máscara` | Máscara/menpo/elmo cobre parte do rosto. |
| `sombrio` | Estilo negro/sombrio: esconde o rosto (sombra total, sem olhos ou só brilho focal). Deve ser rotulado como sombrio (ex.: "Capuz sombrio (rosto escondido)"). |
| `visor` | Visor da armadura (luminoso/tecnológico). |

Exemplos: `capuzAberto` = aberto; `capuz`, `capuzPontudo`,
`capuzRasgado`, `capuzSombra` = sombrio; `mascaraOni`, `menpoDourado` =
máscara; `viseira`, `visorT`, `viseiraAngular` = visor.

## Por classe

### Samurai
- **Vai:** lamelas em faixas, sode (ombreiras em placas), kusazuri
  (saia de placas), kabuto com maedate/chifres, menpo/máscara oni,
  cordões dourados.
- **Não vai:** arma (katana é item do jogo), capuz de tecido solto, elmo genérico, faixa luminosa/viseira, núcleo tecnológico, visor/antena,
  barba, mangas de manto.

### Ninja
- **Vai:** estilo parecido com o Mago (capuz/máscara/tecido leve),
  **mas** partes de armadura parecidas com as do Samurai em versão
  leve: lamelas pequenas (`lamelasLeves`), protetores de braço/perna
  (braçadeiras/faixas), correias e cachecol. Kunai é item do jogo.
- **Não vai:** kabuto/sode/kusazuri pesados do Samurai, núcleo
  tecnológico, visor, chapéu de mago, barba.

### Robô
- **Vai:** lógica de acessórios tecnológicos e visor da armadura:
  visor luminoso, núcleo/reator, antenas, jetpack, sensor, linhas de
  energia só nos pontos focais.
- **Não vai:** tecido/couro/barba/cabelo, capuz, manto/túnica e
  qualquer arma/item preso ao corpo.

### Bárbaro
- **Vai:** o que muda é barba, cintos, calças, estilos de couro e
  cintos/correias cruzadas; pele, ombreira única e peito nu
  desenhado na layer clássica. Machado é item do jogo.
- **Não vai:** visor tecnológico, núcleo/reator, antena, manto de
  mago/sacerdote, chapéu de mago.

### Sacerdote
- **Vai:** túnica/estola/cruz, gola clerical, **auréola de anjo e asas
  de luz com adicionar/remover** (toggles independentes; geometria no
  volumétrico/GeckoLib, desenho simulado no clássico).
- **Não vai:** armadura pesada (manoplas, ombreiras pontudas,
  exoesqueleto), núcleo tecnológico, arma/item, kabuto/sode.

### Mago
- **Vai:** manto/capuz/capa, runas focais e livro. Cajado é item do jogo.
  Capuz aberto mostra os olhos; sombrio esconde o rosto.
- **Não vai:** núcleo tecnológico, visor/antena/jetpack, kabuto/sode/
  kusazuri, peito de correias de bárbaro, barba de bárbaro.

### Extras (Evangeline/ASJ e Simbionte)
- Evangeline: identidade ASJ NET tecnológica limpa.
- Simbionte: casca orgânica, almas e aura; sem tecnologia.

## Como adicionar uma variação nova (estrutura extensível)

Registrar nova variação = declarar **classe, arquétipo, parte,
faceMode e tags**:

```js
CL.registerVariant('capacete', 'capuzAbertoBordado', {
  label: 'Capuz aberto bordado',
  lines: ['ninja', 'arcanoAlmas'],       // classes permitidas
  substyles: ['recon', 'soul'],
  effects: ['nenhum', 'alma'],
  faceMode: 'aberto'                      // obrigatório p/ capacete/visor
});
```

- `registerVariant` **rejeita** (lança erro) variante proibida na
  diretriz de qualquer classe declarada, classe desconhecida ou
  capacete/visor sem `faceMode` válido.
- `validateVariantForClass(linha, parte, variante)` retorna
  `{ ok, motivo }` — a validação rejeita variante fora da diretriz da
  classe (proibida ou pertencente a outra linha).
- Depois de registrar, a variante entra no escopo fechado da classe
  pelas tags e pode ser usada como padrão de um arquétipo ou sorteada
  na rolagem anti-repetição.
- Pintura clássica/cuboides novos seguem o mesmo padrão das variantes
  existentes em `paintClassLayers`/`buildClassCuboids`; sem pintura
  própria, a variante usa a base gerada.

## Biblioteca de dependências por classe

Cada ícone de seleção (ombreira, antenas, capa etc.) pertence a **uma**
biblioteca, a da sua classe (`CLASS_LIBRARIES` em
`src/classes-cape.js`). Não existe módulo global sem dono:

| Classe | Biblioteca (dependências) |
|---|---|
| Samurai | sode, kusazuri, kote, suneate, capa curta de campanha, estandarte |
| Ninja | lamelas leves, protetores de braço/perna, cachecol, capa curta |
| Robô | viseira, antenas, núcleo, jetpack, aletas, manoplas, joelheiras, botas propulsoras |
| Bárbaro | ombreira única, correias cruzadas, cinto/faixas, joelheiras/botas de couro, pele, capa de pele |
| Sacerdote | auréola, asas de luz, cruz de luz, ombreiras cerimoniais, capa sagrada |
| Mago | capa longa, runa em relevo, saia do manto, ombreiras arcanas |
| Evangeline/ASJ | viseira/antena/núcleo/ombreiras ASJ, capa do sinal |
| Simbionte | maw, costelas, tentáculos, veias de alma, casca, garras, manto de casca |

Regras aplicadas em código e UI:

- A tela de seleção só mostra os ícones da biblioteca da classe ativa;
  trocar de classe troca a biblioteca inteira, capa incluída (a capa do
  Samurai vem da biblioteca do Samurai, com emblemas dela).
- Rolar parte, rolar tudo, gerar variação e rolar a biblioteca só
  sorteiam dentro da biblioteca da classe.
- O relevo volumétrico é filtrado pela biblioteca: pedir viseira,
  antena, núcleo ou jetpack para o Samurai é rejeitado e relatado
  (`validateModuleForClass`, `filterModulesForLine`), nunca aplicado.
- Preset volumétrico tem dono e não injeta módulo em outra classe.
