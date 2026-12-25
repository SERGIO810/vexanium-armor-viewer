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
- **Preview frente/costas** montado das faces UV reais, sem borrão.
  Braço e perna esquerdos reutilizam o direito espelhado, como no jogo.
- **Referência externa/IA com quantização** — a imagem é reduzida para 64×32,
  quantizada para uma paleta limitada e recortada pela máscara UV da layer.
  Referência é referência: nunca é esticada como textura final.
- **Exportação** — PNG layer 1 e layer 2 exatamente 64×32, PNGs dos ícones
  16×16 e **pacote de recursos Java (.zip)** gerado no navegador, sem
  dependência externa (ZIP “store” implementado no próprio código).

## Pacote de recursos Java

O `.zip` substitui o visual do conjunto de **diamante** e inclui os caminhos
atuais (1.21.2+, `entity/equipment/humanoid[_leggings]/`) e os legados
(`models/armor/<material>_layer_1/2.png`), além dos ícones em `textures/item/`.
Para usar: coloque o arquivo em `.minecraft/resourcepacks` e ative no jogo.

Compatibilidade **Bedrock não é prometida**. As texturas 64×32 também abrem
no Blockbench (formato Minecraft Skin, presets Armor Main/Leggings).

## Estrutura

| Arquivo | Papel |
|---|---|
| `index.html` | Entrada principal: a fábrica |
| `styles.css` | Interface (responsiva, acessível, em português) |
| `src/armor-core.js` | Núcleo puro: UV, gerador, ícones, quantização, ZIP — testável em Node |
| `src/app.js` | Interface: editor, preview, importação e exportação |
| `tests/armor-core.test.js` | Testes automatizados da lógica pura |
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
ícones, plano de exportação e o ZIP gerado.

Para rodar localmente, sirva a pasta com qualquer servidor estático, por
exemplo `python3 -m http.server 8000`, e abra `http://localhost:8000`.
