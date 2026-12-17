# Motor de evaluación de «Mis hábitos saludables» (NutriBalance v12.0)

Archivo: `habits.js`. Determinista, local, sin IA ni red. No guarda nada derivado: todo se recalcula al abrir el módulo.

## Capas
1. **Registros originales** (los escribe el usuario): `S.log`, `S.body`, `S.hyd` (vasos), `S.prof` (edad por tramo, peso opcional, objetivo, preferencias), `S.seg` (seguimiento subjetivo).
2. **Datos de referencia**: `HB_CLS` (id de alimento → categoría), `HB_UPSET` (estimación de ultraprocesado por tipo de producto), `HB_STR`/`HB_BAL` (actividades de fuerza/equilibrio), `HB_REFS` (bibliografía).
3. **Variables calculadas**: `hbDay(fecha)`, `hbEval(rango)`.
4. **Evaluación**: `hbEval().food / prot / act / str / bal / hyd / body`.
5. **Tendencias**: `hbTrend()` (contra el periodo equivalente anterior).
6. **Recomendaciones**: `hbRecs()` (máx. 3), `hbGood()`.

## Clasificación de alimentos
- 15 categorías: Frutas, Verduras y hortalizas, Legumbres, Frutos secos, Pescados y mariscos, Carnes, Huevos, Lácteos, Cereales integrales, Cereales refinados, Aceites y grasas, Dulces y bollería, Bebidas azucaradas, Ultraprocesados, Otros.
- Se clasifica por **id de alimento** (los registros nuevos guardan `i`; los antiguos se enlazan por nombre exacto). Nunca por palabras sueltas del nombre.
- Sin clasificar (platos manuales, ingredientes propios, nombres que no coinciden): se excluyen de las conclusiones de alimentación y **se muestra siempre** el porcentaje (por kcal) en la dimensión de alimentación y en el PDF. Si es >30 %, no se emiten recomendaciones de alimentación.
- «Otros» = conocido pero que no se cuenta como verdura/cereal integral (patata, arroz y pasta sin especificar integral o refinado, panes sin garantía de integral, alcohol, café…).
- Ultraprocesado: estimación por tipo de producto (bollería y dulces comerciales, snacks, pizzas y bocadillos preparados, refrescos, edulcorantes, cereales de desayuno procesados). Se rotula siempre «estimado».
- Fuente de los nutrientes: la de cada ingrediente en `data.js`/`foods_extra.js` (sin cambios en v12).
- No se modifica ningún registro guardado.

## Reglas de datos suficientes
- **Día con comidas útil**: ≥2 comidas apuntadas.
- **Mínimo de días útiles** para valorar: 4 (7 días), 10 (30 días), 25 (90 días); desde el inicio: máx(10, N/4).
- **Proteína apuntada** (v12.0.1): solo cuentan los días útiles (≥2 comidas) en los que todos los alimentos tienen dato de proteína. Mismo mínimo de días. **Que los alimentos apuntados tengan proteína conocida no garantiza que se haya apuntado toda la comida del día**: la cifra es «proteína apuntada», puede quedar por debajo de la ingesta real, y así se dice en la interfaz y en el PDF. No hay cuestionario para confirmar que se apuntó todo.
- **Ejercicio estructurado** (v12.0.1): suficiente si hay un mínimo de **días con ejercicio apuntado** (actividades que no sean «Vida diaria»): 2 (7 días), 4 (30), 8 (90); desde el inicio: máx(4, N/10). Los días con comidas o con pasos **no cuentan**. Los minutos por semana = minutos apuntados / días del periodo × 7. Regla propia: no se puede distinguir «no hizo» de «no apuntó», así que con menos días no se valora y no se infiere ausencia de actividad.
- **Pasos** (v12.0.1): indicador independiente; suficiente con ≥ el mínimo general de días con pasos (4 / 10 / 25). Se compara solo con el objetivo personal de pasos. Nunca se convierten en calorías ni en minutos, no se suman al ejercicio y por sí solos no permiten concluir si se cumplen las recomendaciones de ejercicio.
- Fuerza y equilibrio dependen de la suficiencia de **ejercicio**, no de los pasos.
- **Frecuencias** («veces por semana») = comidas con ese grupo / días útiles × 7. «Comida con X» no equivale exactamente a «ración».
- **Evolución de peso/cintura**: ≥2 medidas separadas ≥3 días (7 días) o ≥14 días (resto). Se muestran las cifras, sin valorarlas.

## Umbrales de recomendación (reglas propias, conservadoras)
Se avisa solo cuando lo registrado queda claramente por debajo de la referencia (en general, por debajo de la mitad), porque lo apuntado es una aproximación.

| Regla | Condición | Referencia |
|---|---|---|
| Verdura | verdura en <50 % de los días útiles | AESAN 2022; OMS |
| Fruta | fruta en <50 % de los días útiles | AESAN 2022 |
| Legumbres | <2 comidas/semana | AESAN 2022 (≥4 raciones) |
| Pescado | <1,5/semana | AESAN 2022 (≥3 raciones) |
| Frutos secos | <1,5/semana | AESAN 2022 (≥3 raciones) |
| Bebidas azucaradas/zumo | ≥50 % de los días | OMS (azúcares libres) |
| Ultraprocesados | ≥60 % de los días (estimado) | AESAN 2022 |
| Proteína | media por kg <85 % de la referencia | 70-79 y 80+: ≥1,0 g/kg (ESPEN 2022); resto: 0,83 g/kg (EFSA 2012) |
| Actividad | ejercicio suficiente y <75 min/semana apuntados | OMS 2020 (150 min) |
| Pasos | pasos suficientes, objetivo personal fijado y media <50 % del objetivo | Objetivo personal (sin referencia externa) |
| Fuerza | <1 día/semana | OMS 2020 (≥2 días) |
| Equilibrio | <1 día/semana, solo tramos 70-79 y 80+ | OMS 2020 (mayores: ≥3 días multicomponente) |

Máximo 3 recomendaciones a la vez, en este orden de prioridad: calidad, variedad, proteína, actividad, fuerza, equilibrio. Cada una muestra «¿Por qué te lo sugiero?» con los datos y la fuente.
No se emite ninguna regla con: distribución de proteína por comida, variedad, hidratación (sin umbral verificado → solo descriptivo).

## Tarjeta de Inicio
Se muestra a ancho completo tras los accesos rápidos. Frase con datos reales de los últimos 7 días («comidas durante N días» si hay días suficientes; «X minutos de ejercicio» si el ejercicio es suficiente). Sin puntuaciones, porcentajes ni colores de valoración.

## Tendencias
Solo si **ambos** periodos están al menos al 80 % dentro del tiempo de uso de la app (los días anteriores al primer registro no se consideran «sin actividad» ni entran en ningún denominador). Siempre contra el periodo anterior de la misma duración, y solo si ambos periodos tienen datos suficientes en ese indicador. «Más / menos / parecido» (diferencia relativa ≥20 % y absoluta mínima). Sin flechas de color ni porcentajes de mejora. «Desde el inicio» no tiene periodo previo.

## Lo que NO hace
Sin diagnóstico de desnutrición, sarcopenia, fragilidad ni riesgo de caídas. Sin IMC ni estimaciones clínicas. Pasos: dato aparte, nunca a kcal ni al anillo de ejercicio. La actividad doméstica (categoría «Vida diaria») no cuenta como ejercicio. No se evalúan azúcares añadidos, fibra ni grasa saturada (datos incompletos).

## Seguimiento subjetivo
5 preguntas breves, una por pantalla, todas saltables; se guarda solo lo respondido (`S.seg`). Si se indica pérdida de peso involuntaria o más dificultad en tareas diarias: aviso prudente de comentarlo con el médico o la enfermera, sin diagnóstico.

## Bibliografía (verificada en diciembre de 2026)
- Bull FC et al. WHO guidelines on physical activity and sedentary behaviour. Br J Sports Med 2020;54(24):1451-1462. doi:10.1136/bjsports-2020-102955
- OMS. Healthy diet (hoja informativa). Consulta en línea (fecha de actualización no verificada).
- AESAN. Informe del Comité Científico sobre recomendaciones dietéticas sostenibles y recomendaciones de actividad física para la población española. AESAN-2022-007 (27/07/2022).
- Volkert D et al. ESPEN practical guideline: Clinical nutrition and hydration in geriatrics. Clin Nutr 2022;41(4):958-989. doi:10.1016/j.clnu.2022.01.024 (Rec. 2: ≥1 g/kg/día de proteína; Rec. 5: ≥1,6 L mujeres / ≥2,0 L hombres de bebidas).
- EFSA NDA Panel. Dietary Reference Values for protein. EFSA Journal 2012 (PRI 0,83 g/kg/día; número de artículo no verificado).
- EFSA NDA Panel. Dietary Reference Values for water. EFSA Journal 2010;8(3):1459.

## Pendiente de ampliar (con datos fiables)
Cantidades por alimento (los registros antiguos no las guardan), fibra/saturadas/azúcares añadidos, SEGG y Ministerio de Sanidad (no consultados en esta versión).
