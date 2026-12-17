# NutriBalance v12.2: pruebas caseras, «Necesito un empujón» y sugerencias de comida

Todo funciona sin conexión, sin telemetría y de forma determinista (mismos datos, mismas sugerencias ese día).
Código: `coach.js`. Almacenamiento: `S.cap` (aditivo; `migrate` añade `[]`) y `S.capSnooze`.

## 1. Pruebas caseras semanales
- Silla: nº de levantadas completas en 30 s (silla firme sin reposabrazos, brazos cruzados). Opción «con manos»: solo se compara con resultados del mismo modo.
- Equilibrio: segundos sobre una pierna (manos en la cintura), máximo 30 s, por pierna. Resultado comparable = la mejor pierna medida.
- Se propone una tarjeta «Esta semana» en Inicio si pasaron ≥7 días desde la última prueba y la persona lleva ≥3 días usando la app (o ya hizo una). Alterna silla/equilibrio. «Ahora no» la oculta 3 días. Sin notificaciones push.
- Mensaje: solo compara con el resultado propio anterior. Si los 3 últimos bajan de forma continuada y el último ≤80 % del primero, sugiere comentarlo con el médico. Nunca clasifica riesgo.
- Deliberadamente NO se muestran las tablas de «por debajo de la media» por edad y sexo del CDC.
- Se pueden quitar resultados (con Deshacer). Se incluyen en el PDF del módulo de hábitos.

## 2. Necesito un empujón
Botón en Inicio, junto al de sugerencias (también en Actividad y Mis hábitos). Cuatro rutinas de 4 ejercicios (piernas, equilibrio, cuerpo entero, pasos) con mensaje de ánimo rotativo, niveles «más suave»/«normal», guía de un ejercicio por pantalla y registro opcional en Actividad (fuerza → «Con el propio peso» (MET 3,0), equilibrio → actividad personalizada «Equilibrio en casa»), con Deshacer.
Los ejercicios proceden del programa NIA/NIH «Go4Life» (Workout to Go). Las repeticiones y segundos «suave/normal» son una elección prudente propia, por debajo de las 10-15 repeticiones de las guías. Conviene que las revise un fisioterapeuta.

## 3. ¿Qué me sugieres para seguir hoy?
Botón en Inicio, justo debajo de los discos de comida y ejercicio. Franja = la de la hora, o la siguiente vacía. Necesidades = categorías sin cubrir hoy (verdura, fruta, proteína) y huecos de la semana (legumbres, pescado, frutos secos) solo si hay datos suficientes. Los platos se puntúan por las categorías que cubren; se penalizan ultraprocesados, bollería y embutidos; se excluyen los ya apuntados hoy. Muestra 3 platos y hasta 2 alimentos, sin calorías ni nutrientes. «Elegir/Añadir» abre la pantalla habitual de añadir (no guarda solo).
