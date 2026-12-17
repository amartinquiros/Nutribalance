# Bebidas (v12.3.0)

47 bebidas nuevas (26 sin alcohol y 21 alcohólicas o de baja graduación), todas de **USDA FoodData Central, SR Legacy (CSV oficial 2018-04)**. Cada ficha guarda su código FDC y la descripción original.

- Los valores de USDA son por 100 g. Se convierten a **por 100 ml** con la densidad del propio registro (peso de 1 fl oz o 1 taza en la tabla de porciones de USDA; si no hay dato, 1 g/ml). Ejemplo: ron 231 kcal/100 g × 0,94 = 217 kcal/100 ml.
- **Alcohol**: campo `alc` (g de etanol por 100 ml). La pantalla de añadir muestra «alcohol X g (Y UBE)». 1 UBE = 10 g (Ministerio de Sanidad de España).
- Las medidas caseras (vaso, caña, copa, chupito…) son convención de la app, no de USDA. Los cócteles usan la porción de USDA.
- Valores medios de registros genéricos (EE. UU.): graduación y azúcar varían por marca. Sidra, cerveza fuerte y bebida isotónica proceden de registros de marca/genéricos de EE. UU.
- Hábitos: refrescos, zumos, bebida de coco y leche con chocolate → «Bebidas azucaradas»; tónica, ginger ale, refrescos de lima-limón y naranja e isotónica → además «ultraprocesado (estimación)»; agua, infusiones, café, alcohol y bebidas vegetales sin azúcar → «Otros». El motor no valora el alcohol.
- No incluidas por no existir registro verificable en SR Legacy: cava/champán, vermut, sangría, tinto de verano, gin-tonic, mojito, horchata de chufa. Se pueden registrar sumando componentes (p. ej. ginebra + tónica).

## Sección «Bebidas» (v12.4.0)
«Añadir comida» ofrece ahora una sexta sección, **Bebidas**, justo después de Cena. Muestra solo bebidas (agua e infusiones, café y té, leche y bebidas vegetales, zumos y refrescos, alcohol), con buscador y filtros, sin pestañas de platos. Los registros se guardan en la franja «Bebidas» y aparecen así en Inicio. Café, leche y zumo siguen disponibles en Desayuno y en el resto de franjas. Las sugerencias de comida no proponen bebidas.
