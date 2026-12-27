# Arquitetura em camadas

| Camada | Arquivos | Regra |
|---|---|---|
| Núcleo de formato/escala | armor-core.js, minecraft-scale.js | Gabarito intocado: 64×32, UV, escala do Steve |
| Domínio de classes | classes-cape.js, studio.js | Diretrizes, bibliotecas, arquétipos, rolagens fechadas |
| Design system | design-system.js | Paleta/silhueta/trim/materiais por classe; anti-vazamento Meka |
| Render | model3d.js, advanced-armor.js, render-modes.js, clean-effects.js, symbiont-armor.js | Mesma câmera/escala; volumétrico só da biblioteca da classe |
| Canvas/editor | freehand.js | Lógica pura testável; UI traduz eventos |
| UI/abas | index.html, styles.css, app.js | Laterais + centro sempre visível; nada decorativo |
| Exportação | app.js, reference-models.js | Vanilla, GeckoLib/Bedrock/Blockbench, capa, itens |

Expandir: nova classe = registrar diretriz + biblioteca
(classes-cape.js) e design (design-system.js). Núcleo não muda.
Nova variante = registerVariant com classe/parte/faceMode.
