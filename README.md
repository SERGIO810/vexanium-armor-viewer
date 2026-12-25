# ⟁ Vexanium — Fábrica de Armaduras Automática

Gerador e editor de armaduras Minecraft **em escala real**, direto no navegador.
O núcleo é nativo **64×32**: cada pixel da tela é um pixel Minecraft — sem canvas
1024×512 como fonte da verdade, sem imagem de IA esticada virando textura.

**Acesse:** https://sergio810.github.io/vexanium-armor-viewer/

## O que a fábrica faz

- **Gerador automático parametrizado** — material/preset (incluindo o tema
  ASJ NET / Evangeline preto-azul-ciano e materiais clássicos), cores primária,
  secundária e de acento, padrão/estilo (placas, runas, cristal, orgânico,
  listras) e **semente determinística**: mesma semente, mesmo conjunto.
  O botão “Gerar variação” sorteia uma nova semente.
- **Layer 1 e layer 2 em 64×32** no layout UV humanoid do Minecraft:
  layer 1 = capacete (+ camada externa), peitoral, braços e botas;
  layer 2 = cinto e calça. Regiões não usadas ficam transparentes.
- **Ícones 16×16** das quatro peças, desenhados por mapa de pixels a partir
  da mesma paleta (sem copiar assets do jogo).
- **Editor pixel a pixel** na grade nativa, com zoom inteiro e
  `image-rendering: pixelated`, pincel de 1 pixel Minecraft, borracha,
  conta-gotas, preencher, desfazer/refazer e guias UV rotuladas de todas as
  faces (topo, base, direita, frente, esquerda, trás de cada caixa).
- **Modelo pronto 3D girável** montado direto das layers 64×32:
  arrastar gira, roda do mouse dá zoom, botões fixam frente/costas/
  direita/esquerda/3/4 e há giro automático opcional. As caixas usam
  o inflate da armadura (layer 1 = 1, camada externa do capacete = 1,5,
  layer 2 = 0,5) e atualizam ao gerar, editar ou importar referência.
  É o reaproveitamento da visualização do site anterior (que usava
  skinview3d com uma skin 64×64 composta e upscale), agora sem CDN,
  sem WebGL e sem sair da textura nativa.
- **Preview frente/costas (2D)** montado das faces UV reais, sem borrão.
  Braço e perna esquerdos reutilizam o direito espelhado, como no jogo.
- **Comparação com modelo de referência** — a fábrica já traz o modelo
  **Evangeline ASJ NET (modelo gerado)** embutido (pixels exatos das layers
  64×32, em paleta + RLE textual) para comparar lado a lado. Também dá para
  enviar layer 1 e layer 2 próprias em PNG **exatamente 64×32**, só para
  visualização: carregar/trocar/remover a referência **não sobrescreve** a
  armadura em edição. Os dois modelos 3D giram sincronizados (mesmo ângulo e
  zoom) e as layers aparecem lado a lado com a diferença em magenta.
- **Gerar novo a partir do modelo selecionado** — deriva uma armadura nova
  mantendo as bases iguais: mesma estrutura UV, silhueta/máscara e
  distribuição das peças do modelo de referência. Mudam a paleta
  (cores/material), detalhes do estilo e a variação determinística da
  semente, com controle de fidelidade à base. O modelo de referência
  permanece intacto para comparar. É derivação procedural dos pixels da
  base, não IA generativa.
- **Referência externa/IA com quantização** — a imagem é reduzida para 64×32,
  quantizada para uma paleta limitada e recortada pela máscara UV da layer.
  Referência é referência: nunca é esticada como textura final.
- **★ Simbionte Parasita — Alma do Warden** — preset em destaque, clássico
  64×32 e volumétrico, refeito como design original a partir de uma referência
  temática enviada pelo Sergio (casca quase preta/azul-petróleo, maw com dentes
  de osso, costelas claras, tentáculos, garras e veias de alma). **Nenhum pixel
  da imagem de referência é copiado ou embutido.** O núcleo do peito, as veias
  e os olhos **pulsam de cor como o peito do Warden** (ciano → azul profundo →
  turquesa claro), com controles de velocidade/intensidade do pulso, intensidade
  da **aura negra** e das **almas** ciano subindo no preview animado
  (`requestAnimationFrame`, com botão de pausar e respeito a
  `prefers-reduced-motion`).
- **Design avançado — armadura volumétrica** — logo após o gerador principal,
  sem tirar a fábrica clássica do centro. Presets próprios **Simbionte Parasita**,
  **Evangeline Meka** (preto/azul/ciano ASJ NET), **Titã**, **Recon** e
  **Paladino Tech**, controle
  de espessura das placas e módulos ligáveis fora da silhueta vanilla:
  ombreiras grandes em camadas, mochila/jetpack com tanques e bocais, núcleo
  de energia no peito, antenas/sensores, viseira reforçada, manoplas,
  joelheiras, saias laterais da cintura, botas reforçadas, aletas nas costas e,
  no simbionte, maw com dentes, costelas/núcleo de alma, tentáculos nas
  costas/ombros, veias de alma, botas com garras e saias rasgadas.
  A inspiração é só o conceito de armadura modular poderosa; nenhum modelo,
  textura ou asset de outro mod é copiado.
- **Modelo volumétrico exportável** — atlas pixel art próprio 256×256 gerado
  proceduralmente (painéis, costuras, rebites, luzes e bevel por face; no
  simbionte, casca orgânica com veias), preview 3D girável ao lado da clássica
  e exportações: atlas PNG, modelo **Blockbench `.bbmodel`**, geometria
  **Bedrock `.geo.json`**, geometria **GeckoLib `.geo.json`** (base para mod) e
  receita/design JSON com preset, espessura, módulos, cores, semente e efeitos.
- **Pulso/almas/aura exportáveis** — atlas **emissivo** (só núcleo, veias e
  olhos), **frames de pulso** do atlas e das layers 64×32 (8 fases), animação
  **`.mcmeta`** + **flipbook JSON** e **configuração de partículas/aura JSON**
  (cores, origens, velocidade, vida e taxa das almas e da aura negra).
- **Exportação** — PNG layer 1 e layer 2 exatamente 64×32, PNGs dos ícones
  16×16 e **pacote de recursos Java (.zip)** gerado no navegador, sem
  dependência externa (ZIP “store” implementado no próprio código).

## Pacote de recursos Java

O `.zip` substitui o visual do conjunto de **diamante** e inclui os caminhos
atuais (1.21.2+, `entity/equipment/humanoid[_leggings]/`) e os legados
(`models/armor/<material>_layer_1/2.png`), além dos ícones em `textures/item/`.
Para usar: coloque o arquivo em `.minecraft/resourcepacks` e ative no jogo.

Compatibilidade **Bedrock não é prometida** para o pacote Java. As texturas
64×32 também abrem no Blockbench (formato Minecraft Skin, presets Armor
Main/Leggings).

## Espessura real × simulação vanilla

Esta é a parte que precisa ficar clara:

- **Espessura real** — placas grossas, ombreiras fora da silhueta, jetpack,
  antenas e aletas existem na **geometria** do modelo volumétrico. Para usar
  no jogo, essa geometria precisa de um caminho que aceite modelo
  customizado: editar no Blockbench, add-on Bedrock com a geometria
  exportada ou mod Java/GeckoLib ligando a geometria ao item/armadura.
- **Simulação vanilla** — resource pack Java comum só troca a textura
  64×32; ele **não cria geometria nova**. O botão “Aplicar espessura simulada
  na textura vanilla 64×32” desenha placas, bevel, costuras, rebites e sombra
  dentro das layers clássicas para sugerir volume. Fica mais bonito e legível,
  mas ombreira/jetpack continuam não existindo como peças fora do corpo no
  vanilla.
- As exportações Bedrock/GeckoLib são **bases estruturais validadas por
  testes** (JSON parseável, cubos e UV coerentes). Elas não prometem, sozinhas,
  funcionamento em jogo sem o add-on/mod correspondente registrar entidade,
  item, camada de armadura e animações.
- **Pulso, almas e aura** são garantidos no **preview da fábrica**. No jogo,
  frames/emissivo/partículas são base para **mod/add-on/emissive**: resource
  pack Java vanilla **não garante** animar a layer da armadura nem criar
  partículas sozinho. A receita e o flipbook registram esse limite.

## Estrutura

| Arquivo | Papel |
|---|---|
| `index.html` | Entrada principal: a fábrica |
| `styles.css` | Interface (responsiva, acessível, em português) |
| `src/armor-core.js` | Núcleo puro: UV, gerador, ícones, quantização, ZIP — testável em Node |
| `src/model3d.js` | Modelo pronto 3D: geometria, UV, mirror, rasterizador e fixture diagnóstica |
| `src/reference-models.js` | Biblioteca de modelos de referência (Evangeline ASJ NET embutido, paleta + RLE) |
| `src/advanced-armor.js` | Design volumétrico: cuboides, módulos, atlas, render, simulação vanilla e exportações de modelo |
| `src/symbiont-armor.js` | Simbionte Parasita: layers 64×32 originais, pulso do núcleo/veias/olhos, emissivo, frames, flipbook e partículas/aura |
| `src/app.js` | Interface: editor, modelo 3D, preview, importação e exportação |
| `tests/armor-core.test.js` | Testes automatizados da lógica pura |
| `tests/model3d.test.js` | Testes de batimento do modelo 3D (geometria, UV, fixture) |
| `tests/reference-compare.test.js` | Testes de referência/comparação/derivação a partir da base |
| `tests/advanced-armor.test.js` | Testes do design volumétrico, módulos, UV, render e exportações |
| `tests/symbiont-armor.test.js` | Testes do simbionte: preset, pulso só no brilho, emissivo, frames e partículas |
| `tools/render-model-proof.js` | Gera a imagem de prova do modelo 3D sem navegador |
| `tools/render-compare-proof.js` | Gera a imagem de prova da comparação de modelos |
| `tools/render-advanced-proof.js` | Gera a imagem de prova clássica × volumétrica |
| `tools/render-symbiont-proof.js` | Gera a prova do simbionte: clássica × volumétrica e duas fases do pulso |
| `tools/build-standalone.js` | Gera o HTML autocontido para testar sem servidor |
| `javis_widget.html` | Apenas incorpora `index.html` (embed), sem código divergente |

O antigo laboratório 1024×512 (J.A.V.I.S.) foi substituído por esta fábrica;
o código anterior permanece no histórico do Git. Ele foi aposentado porque a
arquitetura dele — imagem livre esticada em canvas grande, coordenadas de
prompt e exportação 1024×512 sem quantização — impedia a precisão pixel art
da escala real do jogo.

## Testes

Sem dependências; basta Node 18+:

```bash
node --test "tests/*.test.js"
```

Os testes cobrem dimensões, determinismo por semente, coordenadas UV dentro
dos limites e sem sobreposição, máscaras das layers, quantização/paleta,
ícones, plano de exportação, o ZIP gerado e o **batimento do modelo 3D**:
geometria/inflate das caixas, correspondência face geométrica → retângulo
UV (com mirror nos membros esquerdos) e uma fixture diagnóstica com cor
única por caixa/face renderizada de frente, costas, laterais, topo e 3/4,
provando que cada face UV cai na face 3D certa, sem troca de lado/layer.
Os testes do design avançado cobrem determinismo, espessura alterando
dimensões, módulos ligando/desligando cuboides, UV dentro do atlas,
render frente/costas/3/4, simulação vanilla continuando 64×32 e
exportações Blockbench/Bedrock/GeckoLib/receita parseáveis.

Para gerar a imagem de prova do modelo (ASJ NET + fixture diagnóstica):

```bash
node tools/render-model-proof.js preview-modelo-3d.png
node tools/render-advanced-proof.js preview-armadura-volumetrica.png
node tools/render-symbiont-proof.js preview-simbionte-parasita.png
node tools/build-standalone.js fabrica-de-armaduras.html
```

Para rodar localmente, sirva a pasta com qualquer servidor estático, por
exemplo `python3 -m http.server 8000`, e abra `http://localhost:8000`.
