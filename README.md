# ⟁ Vexanium — Estúdio de Armaduras

Estúdio de design de armaduras Minecraft **em escala real**, direto no navegador,
organizado **como jogo**: escolha um personagem e personalize o estilo dele —
nada de página infinita empilhada.
O núcleo é nativo **64×32**: cada pixel da tela é um pixel Minecraft — sem canvas
1024×512 como fonte da verdade, sem imagem de IA esticada virando textura.

**Acesse:** https://sergio810.github.io/vexanium-armor-viewer/

## Arquitetura em camadas

Núcleo de formato/escala (gabarito) · domínio de classes · design system
por classe · render · canvas · UI/abas · exportação. Detalhes em
`docs/ARQUITETURA.md`; pesquisa de design em
`docs/PESQUISA-DESIGN-ARMADURAS.md`; erros classificados e backlog na
aba **Erros e melhorias** do site (`docs/ERROS.md`, `docs/MELHORIAS.md`).
Tecnologia tipo MekaSuit fica restrita a Robô/Evangeline.

## O que o estúdio faz

- **Menus laterais em tela única, sem scroll da página** — **esquerda**:
  funções principais sempre visíveis (**Personagem**, **Mão livre**, **Personalizar**,
  **Efeitos**, **Comparar**, **Itens**, **Exportar**, **Erros e melhorias**); **centro**: preview do
  modelo sempre visível, com Gerar, Rolar tudo, Desfazer e Vanilla × GeckoLib
  encostados nele; **direita**: opções secundárias só da função selecionada
  (único painel que rola internamente). Gerar não exige procurar menu longe.
  No celular, principais em barra fixa, preview fixo no topo e secundários
  abaixo. Trocar de função **não perde** desenho nem ajustes.
- **Fluxo de jogo em duas telas** — **1. Escolha seu personagem**: grade de
  cartas com miniatura renderizada, nome, tags, acessórios e paleta do elenco
  **Samurai, Ninja, Robô, Bárbaro, Sacerdote, Mago** e os extras
  **Evangeline/ASJ** e **Simbionte**. Selecionar mostra o personagem grande no
  centro; **Personalizar** entra na tela 2. Cada personagem tem **modelo
  padrão próprio** (Ninja abre capuz + máscara + cachecol; Samurai
  kabuto + lamelas + sode; Robô viseira + jetpack; Bárbaro barba + pele +
  correias; Sacerdote túnica + auréola/asas; Mago capuz + manto)
  e **guarda o próprio conjunto**: trocar de personagem e voltar não
  perde o que foi personalizado. **Conjuntos nomeados** salvam/carregam no
  navegador (localStorage).
- **Personalizar com escopo fechado** — categorias por parte como em jogo
  (Visor, Capacete, Peitoral, Ombreiras/Braços, Calça, Botas, Capa,
  Núcleo/Efeito, Acessório), cada uma com **setas anterior/próxima**, **Rolar**,
  **trava**, nome da variante, etiqueta **“Tema: Personagem · Subestilo ·
  Efeito”** e **miniaturas clicáveis** só das variantes daquele personagem.
  Abas secundárias: **Estilo** (subestilo/efeito/cores dentro do escopo),
  **Efeitos**, **Mão livre**, **Exportar**. Atalhos na personalização:
  **←/→** trocam variante, **R** rola, **L** trava/destrava.
- **Tema obedecido de verdade** — cada variante tem tags de
  personagem/subestilo/efeito; rolar, setas e miniaturas só alcançam variantes
  compatíveis com o personagem + subestilo + efeito escolhidos. Não existe
  Livre/Misturar nem tema secundário vazando: criatividade varia **dentro** do
  personagem. Variante de outro personagem (kabuto no Ninja, viseira no
  Samurai) é recusada. **Só armadura vestível**: arma/item (katana, kunai,
  machado, cajado) é item do jogo e nunca entra no modelo nem nas
  bibliotecas — no máximo ícone separado na vitrine de itens. A receita exportada registra a origem de cada variante.
- **Rolagem de verdade** — cada parte principal (capacete, **visor/olhos**,
  peitoral, braços, calça, botas, capa, núcleo, acessório) tem **pelo menos 6
  silhuetas nomeadas**. O visor sozinho tem faixa única, olhos separados, T,
  cruz, capuz, halo, máscara e viseira angular. Rolar **nunca repete** a
  variante atual, mostra o nome antes/depois, muda só aquela parte e segue o
  tema escolhido — sempre dentro do escopo do personagem.
- **Dois modelos sempre no centro** — alternância **Clássico 64×32 ×
  Volumétrico/Robótico (Meka) × Lado a lado**, sincronizados na mesma
  câmera e escala do Steve. Vanilla × GeckoLib é só a saída/exportação e
  **não esconde o volumétrico**. Todo controle guiado (personagem, subestilo,
  efeito, criatividade, cores, estilo, semente, capa,
  contorno, limpeza, espessura, módulos) muda algo visível no centro na
  hora — sem precisar caçar o efeito em outro menu.
- **Designer de mão livre como canvas de estúdio** — ao selecionar Mão
  livre, o canvas ocupa a **área central** (não um canvas pequeno no
  painel): zoom grande com **grade de 1 pixel**, **pan** (mover vista),
  pincel 1px, borracha, conta-gotas, preencher, linha, retângulo,
  **seleção retangular com mover/copiar/apagar**, espelhar,
  desfazer/refazer, layer 1/2/capa com **opacidade e ghost da outra
  layer**, paleta do tema + cor livre e **guias UV nomeadas por
  peça/face**. Ferramentas de **limpar sujeira visual**: apagar cor,
  ilhas isoladas no vazio, remover ruído de cor rara com limiar,
  suavizar contorno, reduzir cores/paleta e limpar fora da máscara UV —
  com contagem de pixels alterados e desfazer. Preview 3D/2D atualiza ao
  editar e **Aplicar como base** preserva o original.

- **Classes / arquétipos ao moldar** — classe base do personagem com **Mago**
  (manto/capuz, runas, cristal), **Bárbaro** (placas pesadas,
  chifres/aletas contidos, núcleo grande), **Ninja**, **Samurai** (kabuto, lamelas, katana),
  **Robô**, **Sacerdote**, **Evangeline / ASJ NET** e **Simbionte**. Cada classe define
  silhueta, paleta sugerida, materiais, acessórios, capa padrão, efeito
  animado e limite de escala declarado, com tags de classificação
  (tecido/metal/cristal, leve/pesado, efeito). Personaliza-se dentro da classe trocando
  cores, módulos e rolando partes. **Regra de autoria:** os estilos são
  inspirados em arquétipos de fantasia (o conceito, não a cópia) — nenhum
  modelo, textura, pixel, nome de item ou asset de Iron's Spells,
  Cataclysm ou qualquer outro mod é copiado, e não há promessa de
  compatibilidade com esses mods.
- **Capa do personagem** — ligar/desligar, comprimento, largura, rasgo da
  barra, ondulação/balanço, cor externa/interna e emblema (sinal, runa,
  lua, olho, engrenagem, chama). No **GeckoLib** a capa balança no preview
  e exporta geometria, animação de balanço e glowmask do emblema. No
  **Vanilla** ela vai desenhada nas costas da textura e como PNG de capa
  64×32 separado. Limite honesto: capa vestível de verdade exige
  mod/add-on/attachable, ou substituir a elytra/capa do perfil conforme a
  plataforma.
- **Rolar o design por parte** — capacete/capuz, peitoral, braços/ombreiras,
  calça, botas, capa, núcleo/efeito e acessório, cada um com botão
  **Rolar**, trava e semente própria. Rolar uma parte muda só ela;
  **Rolar tudo** respeita as travas; dá para **desfazer** a última rolagem.
  A receita exportada registra classe, tags, sementes por parte, travas,
  variantes e a capa completa.
- **Alternador Vanilla normal × GeckoLib animado** — botão segmentado no
  menu Efeitos que troca o modo de renderização/exportação **sem mudar
  o design**: preset, cores, semente, módulos, espessura, contorno, limpeza
  e tema continuam exatamente os mesmos, sem regenerar nada. Em **Vanilla
  normal**, o preview é a armadura clássica 64×32 no gabarito, sem geometria
  fora da silhueta, sem partículas e sem pulso (espessura só simulada na
  textura), e o menu Exportar destaca layers 64×32, ícones 16×16 e o pacote Java —
  funciona como resource pack, sem mod. Em **GeckoLib animado**, o mesmo
  design vira o modelo volumétrico limpo com tema animado nos pontos focais,
  glowmask/emissivo e partículas no preview, e o menu Exportar destaca
  `.geo.json`, `.animation.json` (idle/pulso/walk + partículas do tema),
  atlas, emissivo, partículas JSON, receita (com o modo registrado) e
  `.bbmodel` — precisa de mod com GeckoLib/MCreator; a fábrica gera os
  arquivos, não instala o mod. Bedrock/Blockbench continuam como exportação,
  sem confundir o alternador principal.
- **Design limpo como padrão** — forma grande e silhueta primeiro, paleta
  curta e superfícies lisas com poucos degraus de sombra. Nada de circuitos,
  xadrez, listras finas e rebites em toda placa. O detalhe fica nos pontos
  focais: viseira/olhos, núcleo do peito, uma linha de energia por membro e
  bordas de ombreira/bota. Controles no menu Efeitos: **Contorno** 0–100%
  (padrão 18%, borda fina com cor derivada da peça, não preto puro em toda
  face) e **Limpeza visual** 0–100% (padrão 85% limpo).
- **Efeito animado por tema** — **Tecnológico** (energia ciano fluindo nas
  linhas focais, núcleo e viseira), **Flamejante** (brasas subindo e núcleo
  quente), **Mágico/Alma** (runas simples, wisps e aura suave) ou **Nenhum**.
  Intensidade e velocidade ficam no menu Efeitos, com pausa e respeito a
  `prefers-reduced-motion`. A animação mexe só nos pontos focais e nas
  partículas ao redor; não pisca a textura inteira.
- **Itens animados limpos** — vitrine no menu Itens com **espada flamejante**
  (fogo concentrado na canaleta, na gema e nas brasas) e **cajado mágico**
  (magia concentrada no orbe e em duas runas), gerados em pixel art 32×32
  com o mesmo sistema de temas. É a prova da linguagem: forma limpa
  primeiro, efeito como camada separada.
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
- **Design avançado — armadura volumétrica** — na menu Partes e capa do fluxo, vestindo
  o mesmo Steve do modelo clássico (ver “Escala” abaixo), sem tirar a
  fábrica clássica do centro. Presets próprios **Simbionte Parasita**,
  **Evangeline Meka** (preto/azul/ciano ASJ NET), **Titã**, **Recon** e
  **Paladino Tech**, controle
  de espessura das placas e biblioteca de dependências da classe (ícones só dela: sode/kusazuri no Samurai, viseira/antenas no Robô, capa de cada classe na sua biblioteca):
  ombreiras grandes em camadas, mochila/jetpack com tanques e bocais, núcleo
  de energia no peito, antenas/sensores, viseira reforçada, manoplas,
  joelheiras, saias laterais da cintura, botas reforçadas, aletas nas costas e,
  no simbionte, maw com dentes, costelas/núcleo de alma, tentáculos nas
  costas/ombros, veias de alma, botas com garras e saias rasgadas.
  A inspiração é só o conceito de armadura modular poderosa; nenhum modelo,
  textura ou asset de outro mod é copiado.
- **Modelo volumétrico exportável** — atlas pixel art próprio 256×256 gerado
  proceduralmente com superfícies lisas e detalhe só nos focais (no
  simbionte, casca orgânica com veias simples), preview 3D girável ao lado da clássica
  e exportações: atlas PNG, modelo **Blockbench `.bbmodel`**, geometria
  **Bedrock `.geo.json`**, geometria **GeckoLib `.geo.json`** (base para mod) e
  receita/design JSON com preset, espessura, módulos, cores, semente e efeitos.
- **Efeito exportável** — atlas **emissivo** (só pontos focais), **frames do
  efeito** do atlas e das layers 64×32 (8 fases), animação **`.mcmeta`** +
  **flipbook JSON**, **configuração de partículas JSON** do tema e receita com
  tema, intensidade, velocidade, contorno e limpeza. Os itens exportam PNG
  32×32, frames e emissivo na menu Exportar.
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

## Vanilla normal × GeckoLib animado (mesmo design, um botão)

Na fábrica, alternar é um botão: o design não muda, só a forma de mostrar
e exportar. **Dentro do Minecraft não é assim**: alternar exige trocar
resource pack/mod ou um item/comando/tecla implementado no mod — o site
sozinho não muda o jogo aberto. Quem quiser o botão dentro do jogo precisa
implementá-lo no mod (por exemplo, uma tecla que troca o renderizador da
armadura entre o modelo vanilla e o modelo GeckoLib); a fábrica entrega os
dois conjuntos de arquivos do mesmo design para isso.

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
- **Efeito animado** é garantido no **preview da fábrica**. No jogo,
  frames/emissivo/partículas são base para **mod/add-on/emissive**: resource
  pack Java vanilla **não garante** animar a layer da armadura nem criar
  partículas sozinho. Textura animada de item depende do destino; item
  funcional completo pode exigir mod/add-on. A receita e o flipbook registram
  esse limite.

## Escala: clássico é o gabarito, volumétrico recalibrado

Sergio confirmou que **o modelo normal/clássico está batendo**; ele foi
preservado sem alteração de geometria e virou o gabarito. O problema era o
segundo modelo, o volumétrico estilo Meka, visualmente fora do normal:
antenas até 41,9 px de altura, ombreiras com ~25 px de largura total,
jetpack com ~17–19 px de profundidade e, ainda por cima, os previews
clássico e volumétrico usavam câmeras diferentes, então o mesmo corpo
aparecia com tamanhos diferentes lado a lado.

Correção, só no volumétrico:

- **Mesma câmera** nos previews clássico e volumétrico (mesmos px de tela
  por px de modelo; zoom multiplica os dois igual, sem achatar/esticar).
- **Mesmo Steve**: pés em y=0, cabeça/ombros na mesma referência do
  clássico (corpo 16×32×8 px; armadura clássica 18×34,5×11 px, topo do
  capacete em 33,5 px; 16 px = 1 bloco de textura, jogador em jogo
  ≈ 1,8 bloco de altura).
- **Espessura proporcional**: padrão 1,25 px (clássico = 1 px), teto de
  2,5 px. Módulos contidos e desligáveis, com limite declarado por preset.
- **Medidor de escala** na menu Partes e capa: gabarito do Steve, grade de 1 bloco,
  régua em px, leitura largura×altura×profundidade em px/blocos e aviso de
  quanto os módulos passam da silhueta vanilla.

Medidas do modelo volumétrico (largura×altura×profundidade, em px):

| Preset | Antes | Depois (recalibrado) |
|---|---|---|
| Evangeline Meka | 24,95×41,90×17,20 | **20,57×33,88×14,27** |
| Simbionte Parasita | 24,27×37,25×15,60 | **20,59×35,95×13,30** |
| Titã | 25,45×35,50×19,15 | **20,80×34,63×15,40** |
| Recon | 19,50×41,40×14,10 | **17,70×36,50×12,20** (altura inclui antenas) |
| Paladino Tech | 25,08×34,75×14,80 | **20,65×34,13×13,05** |
| Sem módulos (Meka) | 20,50×34,50×11,60 | **18,50×33,88×10,80** |

A referência geométrica enviada pelo Sergio guiou as proporções: personagem
em escala normal de Steve, capacete só levemente maior com viseira frontal,
ombreiras moderadas alinhadas ao topo dos braços, torso com placas mas
largura próxima do corpo, braços mais grossos porém retos e paralelos
terminando na altura normal das mãos, cintura/pernas/botas contidas. A
sensação “Meka” vem de placas, degraus e espessura localizada — não de
aumentar o personagem inteiro. A imagem foi usada só como referência de
geometria: nenhuma textura, cor, skin ou pixel dela foi copiado ou embutido.

Para conferir: abra a seção **3 · Design avançado**, compare clássica ×
volumétrica lado a lado (mesma câmera), olhe o medidor de escala e desligue
os módulos — o casco volta a ficar a poucos px da silhueta clássica.

## Organização da página

A página virou um fluxo único, com navegação fixa por âncoras no topo e o
estado atual do modelo sempre visível:

1. **Gerar armadura** — classe/arquétipo com tags, preset/material, cores,
   estilo, semente e ações (referência externa/IA fica como opção
   recolhível aqui).
2. **Modelo pronto e comparação** — modelo clássico 3D (gabarito), preview
   frente/costas, ícones e comparação com referência (upload layer 1/2 só
   para visualização, gerar novo a partir da base).
3. **Design avançado** — alternador Vanilla × GeckoLib, volumétrico e
   Simbionte, espessura, módulos, capa do personagem, rolagem do design
   por parte com travas, pulso/aura/almas e o medidor de escala.
4. **Editor pixel a pixel** — layers, ferramentas e guias UV.
5. **Exportar** — agrupado por destino: Java vanilla, textura do modelo
   avançado (atlas/emissivo/frames) e modelo customizado
   (Blockbench/Bedrock/GeckoLib/receita/partículas).

No celular tudo vira uma coluna, sem rolagem horizontal da página, e os
canvases de modelo mantêm a mesma proporção.

## Estrutura

| Arquivo | Papel |
|---|---|
| `index.html` | Entrada principal: a fábrica |
| `styles.css` | Interface (responsiva, acessível, em português) |
| `src/armor-core.js` | Núcleo puro: UV, gerador, ícones, quantização, ZIP — testável em Node |
| `src/minecraft-scale.js` | Escala Minecraft: gabarito vanilla, limites do volumétrico, câmera compartilhada e medidor |
| `src/model3d.js` | Modelo pronto 3D: geometria, UV, mirror, rasterizador e fixture diagnóstica |
| `src/reference-models.js` | Biblioteca de modelos de referência (Evangeline ASJ NET embutido, paleta + RLE) |
| `src/clean-effects.js` | Design limpo e efeito por tema: contorno/limpeza, emissivo/frames/partículas e itens animados 32×32 |
| `src/advanced-armor.js` | Design volumétrico: cuboides, módulos, atlas, render, simulação vanilla e exportações de modelo |
| `src/symbiont-armor.js` | Simbionte Parasita: layers 64×32 originais, pulso do núcleo/veias/olhos, emissivo, frames, flipbook e partículas/aura |
| `src/classes-cape.js` | Classes/arquétipos originais, capa (geometria/textura/animação) e rolagem de design por parte com travas |
| `src/render-modes.js` | Alternador Vanilla × GeckoLib: perfis de modo, preservação do design, animação `.animation.json` e receita com o modo |
| `src/app.js` | Interface: editor, modelo 3D, preview, importação e exportação |
| `tests/armor-core.test.js` | Testes automatizados da lógica pura |
| `tests/model3d.test.js` | Testes de batimento do modelo 3D (geometria, UV, fixture) |
| `tests/reference-compare.test.js` | Testes de referência/comparação/derivação a partir da base |
| `tests/advanced-armor.test.js` | Testes do design volumétrico, módulos, UV, render e exportações |
| `tests/symbiont-armor.test.js` | Testes do simbionte: preset, pulso só no brilho, emissivo, frames e partículas |
| `tests/classes-cape.test.js` | Testes de classes distintas/determinísticas, capa liga/desliga/exporta, rolagem isolada por parte, trava, desfazer e receita |
| `tests/render-modes.test.js` | Testes do alternador: design preservado, perfis vanilla/GeckoLib, animação parseável e UI |
| `tests/clean-effects.test.js` | Testes do design limpo: menos ruído, contorno só nas bordas, temas só nos focais, frames e itens |
| `tests/scale-layout.test.js` | Testes de escala (clássico intacto, volumétrico dentro do limite, mesma câmera, exportações) e do layout 1–5 |
| `tools/render-model-proof.js` | Gera a imagem de prova do modelo 3D sem navegador |
| `tools/render-compare-proof.js` | Gera a imagem de prova da comparação de modelos |
| `tools/render-advanced-proof.js` | Gera a imagem de prova clássica × volumétrica |
| `tools/render-symbiont-proof.js` | Gera a prova do simbionte: clássica × volumétrica e duas fases do pulso |
| `tools/render-scale-layout-proof.js` | Gera a prova de escala/layout: clássica × Meka × Simbionte na mesma câmera + esquema das seções |
| `tools/render-vanilla-geckolib-proof.js` | Gera a prova do mesmo design em Vanilla × GeckoLib, frente e 3/4 na mesma câmera |
| `tools/render-clean-animated-proof.js` | Gera a prova antes poluído × limpo tecnológico + itens em duas fases |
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
exportações Blockbench/Bedrock/GeckoLib/receita parseáveis. Os testes do
design limpo provam menos transições/ruído que o estilo poluído anterior,
contorno alterando só bordas, temas mudando só emissivo/pontos focais,
frames parseáveis e espada/cajado determinísticos. Os testes do alternador
provam que trocar Vanilla × GeckoLib preserva preset/cores/semente/módulos/
contorno/limpeza/tema, que o perfil vanilla não tem geometria extra,
partículas nem pulso, e que a animação GeckoLib exportada parseia com os
bones da geometria.

Para gerar a imagem de prova do modelo (ASJ NET + fixture diagnóstica):

```bash
node tools/render-model-proof.js preview-modelo-3d.png
node tools/render-advanced-proof.js preview-armadura-volumetrica.png
node tools/render-symbiont-proof.js preview-simbionte-parasita.png
node tools/render-scale-layout-proof.js preview-escala-layout.png
node tools/build-standalone.js fabrica-de-armaduras.html
```

Para rodar localmente, sirva a pasta com qualquer servidor estático, por
exemplo `python3 -m http.server 8000`, e abra `http://localhost:8000`.


## Arquétipos por personagem (3 modelos-base)

Cada personagem tem **3 arquétipos nomeados** na tela de personalização.
Escolher um aplica o modelo padrão dele (respeitando travas); rolar por
parte sorteia variantes dos três dentro do escopo fechado da classe, com
**anti-repetição** (as últimas variantes vistas ficam fora do sorteio) e
contador de variedade na tela.

- **Samurai** (referências do Sergio, redesenhadas sem copiar pixels):
  Ronin Carmesim, Shogun Dourado e Oni Vermelho — lamelas vermelhas/pretas
  em faixas, sode, kusazuri, kabuto com maedate/chifres, menpo/máscara oni,
  cordões dourados. Sem arma no modelo.
- **Ninja**: Furtivo Petróleo, Sombra Roxa e Vulto Negro.
- **Robô**: Combate Carmesim, Médico Branco e Glitch RGB (neon só nos focais).
- **Bárbaro**: Guerreiro Barbudo, Fera Selvagem e Mercenário de Couro —
  peito nu/correias desenhados na layer clássica; volumétrico com
  ombreira única e correias cruzadas. Sem arma no modelo.
- **Sacerdote**: Ancião da Cruz, Estola Roxa e Manto Branco, com
  **auréola de anjo e asas de luz** em toggles independentes
  (geometria exportável no volumétrico/GeckoLib, desenho simulado
  no clássico 64×32).
- **Mago**: Manto Carmesim, Arcano de Capa Vermelha e Sombra Prateada.
- Evangeline/ASJ e Simbionte já têm 3 arquétipos
  coerentes, prontos para refinamento se Sergio enviar referências deles.
  As 6 classes principais (Samurai, Ninja, Robô, Bárbaro, Sacerdote e
  Mago) já usam as 3 referências enviadas por ele: 18 arquétipos.

Diretrizes do que vai em cada classe (faceMode aberto/máscara/sombrio/
visor, proibições e como registrar variação nova):
[`docs/DIRETRIZES-CLASSES.md`](docs/DIRETRIZES-CLASSES.md).

Verificação profunda (`coverageMatrix`): matriz classe × arquétipo ×
parte com variantes distintas por parte e diferença mínima de pixels
entre variantes — nenhuma parte com variante única.
