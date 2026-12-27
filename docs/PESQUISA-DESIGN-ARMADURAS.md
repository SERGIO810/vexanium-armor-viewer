# Pesquisa de design de armaduras (conceito, sem copiar assets)

## Formato vanilla e armor trims
- Armadura Java é família de arquivos 64×32: layer 1 (capacete, peitoral,
  botas) e layer 2 (calça); ícone 16×16 separado. Pintar no tamanho nativo,
  sobre o gabarito, é o caminho confiável.
  Fonte: https://mctoolkit.net/blog/the-armor-texture-you-replace-is-not-the-one-you-think
  e https://mcreator.net/wiki/how-make-armor
- Armor trims separam **padrão** (forma do enfeite) de **material** (cor):
  o mesmo padrão veste qualquer material. Lição para a fábrica: trim por
  classe como camada própria, não misturado à forma base.
  Fonte: https://www.minecraftmaps.com/tools/custom-trim-builder
- Caminhos de textura mudaram em 1.21.2+ (entity/equipment/humanoid);
  exportação deve cobrir caminho atual e legado. Fonte: mctoolkit acima.

## Pixel art 64×32
- Silhueta primeiro: preenchida de uma cor, a classe precisa ser
  reconhecível; detalhe interno não salva silhueta fraca.
- Paleta limitada em rampas de 3–5 tons por material; cor compartilhada
  entre peças amarra o conjunto.
- Sombreamento por clusters (formas), uma direção de luz, sem pillow
  shading; pixel isolado é sujeira, salvo detalhe focal (olho, núcleo).
- Contorno seletivo: só onde precisa separar do fundo; contorno total
  achata e rouba 2 px de cada dimensão.
  Fontes: https://toolbrigade.com/guides/pixel-art-basics-grid-palette-shading/
  e https://sourcecodestack.com/article/pixel-art-guide/

## Linguagens por classe (além da MekaSuit)
- **Samurai lamelar**: dō de placas/lamelas lacadas, sode retangulares,
  kusazuri em saia de placas, kote/suneate, kabuto com shikoro e maedate,
  menpō. Cordões (odoshi) são o trim.
  Fontes: https://en.wikipedia.org/wiki/Japanese_armor e
  https://www.mandarinmansion.com/item/edo-bullet-tested-samurai-armor
- **Medieval/placas**: cascas sobrepostas que articulam (pauldron, fauld,
  tasset, greave); a junta é parte do design, não um tubo único.
  Fonte: https://miniaturearmor.com/blogs/library/armour-anatomy-encyclopedia
- **Bárbaro**: couro gasto, pele, correias cruzadas, ombreira única,
  costura aparente; assimetria é a silhueta.
- **Ninja**: tecido fosco, capuz/máscara, lamelas pequenas e correias;
  leve como mago, protegido como samurai em miniatura.
- **Mago/Sacerdote**: manto/túnica com bordas bordadas (trim), estola,
  capa longa; focal único (runa/cruz), resto fosco.
- **Robô/Evangeline**: única linguagem tecnológica — placas lisas, visor,
  núcleo e linhas de energia só nos focais. Exoesqueleto tipo MekaSuit
  fica restrito a estas classes; nas outras é vazamento de design.
