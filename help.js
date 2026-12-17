'use strict';
/* NutriBalance — guía paso a paso y ayuda por pantalla.
   Texto fijo, sin conexión. Los nombres de los botones son los mismos que se ven en la app. */
const HELP_T = {
  circulos:{i:'target', t:'Qué significan los círculos', s:[
    'En «Inicio» ves dos círculos: uno para la comida y otro para el ejercicio.',
    'El de comida muestra cuántas calorías llevas hoy frente a tu objetivo. El de ejercicio, lo mismo con el ejercicio.',
    'Son dos cosas distintas: el ejercicio no se resta de la comida.',
    'Para añadir algo, toca el círculo correspondiente.',
    'Los objetivos son una referencia para ti, no una obligación.']},
  comida:{i:'utensils', t:'Apuntar una comida', go:['Probar: añadir una comida','qAdd'], s:[
    'En «Inicio», toca «Añadir comida».',
    'Elige cuál es: desayuno, almuerzo, cena…',
    'Escribe el nombre del plato en el buscador, o elígelo de la lista. Si ya lo has apuntado otras veces, lo verás en «Favoritos» o en «Mis habituales».',
    'Si el plato hace preguntas (por ejemplo cuánto pan o qué guarnición), contéstalas.',
    'Ajusta la cantidad si has tomado más o menos de una ración.',
    'Toca «Añadir». Aparece un aviso con las calorías y el botón «Deshacer» por si te has equivocado.']},
  alimento:{i:'apple', t:'Apuntar un alimento suelto', s:[
    'Empieza igual que con una comida: «Añadir comida» y elige cuál es.',
    'Arriba, toca la pestaña «Buscar alimento».',
    'Escribe el nombre (por ejemplo «manzana») y elígela de la lista.',
    'Elige la cantidad con medidas de casa (una pieza, una cucharada, un vaso…). Si prefieres, cámbiala a gramos o mililitros.',
    'Toca «Añadir».',
    'Si no encuentras algo, abajo hay un botón para buscarlo en Internet o crear uno propio.']},
  plato:{i:'cooking-pot', t:'Crear un plato propio', s:[
    'Ve a la pestaña «Comidas».',
    'Toca «+ Añadir plato nuevo».',
    'Ponle nombre y añade sus ingredientes con la cantidad de cada uno.',
    'Toca «Guardar». Desde entonces podrás elegirlo como cualquier otro plato.']},
  actividad:{i:'activity', t:'Apuntar ejercicio', go:['Probar: registrar ejercicio','qAct'], s:[
    'En «Inicio», toca «Registrar ejercicio» (o abre la pestaña «Actividad»).',
    'Elige lo que has hecho: caminar, nadar, gimnasio…',
    'Elige el esfuerzo: suave, moderado o intenso. Cada opción trae ejemplos de la vida diaria.',
    'Escribe cuántos minutos has estado.',
    'Toca «Guardar actividad». Tu peso es opcional: solo sirve para calcular calorías.']},
  pasos:{i:'footprints', t:'Anotar tus pasos', go:['Probar: añadir pasos','qSteps'], s:[
    'Mira el número de pasos en tu móvil (la aplicación «Salud» en iPhone, o la de actividad en Android).',
    'En «Inicio», toca «Añadir pasos» y escribe el total de hoy.',
    'Toca «Guardar pasos». Si lo cambias más tarde, escribe el nuevo total de hoy: no se suma al anterior.',
    'Los pasos son un dato aparte: no se convierten en calorías ni se suman al ejercicio.']},
  habituales:{i:'star', t:'Mis habituales', go:['Ver mis habituales','habOpen'], s:[
    'Si comes o haces a menudo lo mismo, después de guardarlo toca «★ Guardar como habitual» en el aviso que aparece.',
    'La próxima vez, en «Inicio» toca «Mis habituales».',
    'Elige el habitual y toca «Repetir» o «Añadir». Así no tienes que buscarlo otra vez.']},
  deshacer:{i:'refresh-cw', t:'Corregir un error', s:[
    'Justo después de guardar, aparece un aviso abajo con el botón «Deshacer». Tócalo y se quita lo que acabas de apuntar.',
    'Más tarde, en «Inicio», cada cosa apuntada está en «Lo que has comido hoy» o «Tu actividad de hoy». Al lado de cada una hay un lápiz (✎) para cambiarla y una cruz (✕) para quitarla.',
    'Nada se pierde sin que lo pidas: si dudas, puedes volver a apuntarlo.']},
  habitos:{i:'sparkles', t:'Mis hábitos saludables', go:['Probar: ver mis hábitos','mhOpen'], s:[
    'Es una tarjeta verde oscuro en «Inicio». Toca «Ver mis hábitos».',
    'Elige el periodo: 7 días, 30 días, 90 días o desde el inicio.',
    'Verás qué estás haciendo bien y, como mucho, tres pequeños cambios que puedes probar.',
    'Toca cada apartado (alimentación, proteína, actividad…) para ver el detalle y «Ver los datos» para saber de dónde sale cada cosa.',
    'Si pone «Pocos datos», significa que hace falta apuntar más días. Lo que no apuntas no se puede contar.',
    'Es información general, no una evaluación médica.']},
  sugerencias:{i:'sparkles', t:'¿Qué me sugieres para seguir hoy?', go:['Probar: pedir una sugerencia','sgOpen'], s:[
    'En «Inicio», dentro de «Lo que has comido hoy», toca «¿Qué me sugieres para seguir hoy?».',
    'La app mira lo que has apuntado hoy y esta semana, y te propone platos y alimentos sencillos para la comida que toca. No habla de calorías ni nutrientes.',
    'Toca «Elegir» o «Añadir» en la idea que te guste. Se abre la pantalla de comida para que ajustes la cantidad y la guardes.',
    'Si no te convence ninguna, toca «Ver otras ideas». No tienes que seguirlas: son solo ideas.']},
  empujon:{i:'activity', t:'Necesito un empujón (ejercicios en casa)', go:['Probar: pedir un empujón','coachOpen'], s:[
    'Toca «Necesito un empujón» en la pestaña «Actividad» (o en «Tu actividad de hoy», en Inicio).',
    'Te propone una rutina de unos 8 minutos de fuerza y equilibrio. Necesitas una silla firme.',
    'Elige «Más suave» o «Normal» y toca «Empezar». Verás un ejercicio por pantalla, con los pasos.',
    'Al terminar, apunta los minutos para que cuente en tu actividad. Si no te cuadra la rutina, toca «Otra rutina distinta».',
    'Si notas mareo, dolor o falta de aire, para.']},
  capacidad:{i:'person-standing', t:'Pruebas caseras de capacidad', go:['Ver mis pruebas','capOpen'], s:[
    'Son dos pruebas cortas: la silla (cuántas veces te levantas en 30 segundos) y el equilibrio (cuánto aguantas sobre una pierna).',
    'Cada semana, en «Inicio», puede aparecer una tarjeta «Esta semana» que te propone una. Si no te va bien, toca «Ahora no».',
    'Toca «Hacerla ahora», lee los pasos y toca «Estoy listo». La app cuenta el tiempo por ti.',
    'Tu resultado se compara solo con el tuyo anterior. No es un examen ni un diagnóstico.',
    'Puedes ver todas tus pruebas en «Mi capacidad» (en Actividad o en Mis hábitos).']},
  evolucion:{i:'trending-up', t:'Ver tu evolución', s:[
    'Abre la pestaña «Evolución».',
    'Arriba ves la semana comparada con la anterior. Más o menos no significa mejor o peor.',
    'En «Peso y cintura» escribe tus medidas y toca «Guardar hoy». Es opcional.',
    'Abajo tienes «Compartir» para enviar un resumen o guardar una copia de tus datos.']},
  ajustes:{i:'settings', t:'Ajustes y objetivos', s:[
    'Toca «Ajustes» (abajo a la derecha, o el engranaje de arriba).',
    'Pon las calorías de comida y de ejercicio que quieres como referencia, y tus pasos al día.',
    'Si quieres, escribe tu peso (opcional).',
    'Toca «Guardar». Puedes cambiarlo cuando quieras.']},
  copia:{i:'download', t:'Guardar una copia de tus datos', s:[
    'Tus datos están solo en este móvil. No hay cuenta ni nube.',
    'Para guardar una copia: Ajustes → «Exportar datos». Se crea un archivo que puedes guardar o enviarte.',
    'Para recuperarla (por ejemplo en un móvil nuevo): Ajustes → «Importar datos» y elige ese archivo.',
    'Haz una copia de vez en cuando, y siempre antes de borrar los datos del navegador.']}
};
const HELP_TAB = {
  hoy:['Inicio','Aquí ves tu día de un vistazo.',['circulos','comida','sugerencias','actividad','empujon','pasos','habituales','deshacer','habitos','capacidad']],
  platos:['Comidas','Aquí están los platos y alimentos para apuntar lo que comes.',['comida','alimento','plato']],
  act:['Actividad','Aquí apuntas el ejercicio que haces.',['actividad','empujon','capacidad','pasos']],
  sem:['Evolución','Aquí ves cómo vas con el tiempo.',['evolucion','habitos']],
  ajustes:['Ajustes','Aquí cambias tus objetivos y guardas copias.',['ajustes','copia']]
};
let HLP = {from:null};
function helpListHtml(ids,from){
  return `<div class="hlist">${ids.map(k=>`<button class="hitem" data-act="helpTopic" data-id="${k}" data-from="${from}"><span class="hic">${ic(HELP_T[k].i,24)}</span><span>${HELP_T[k].t}</span>${ic('chevron-right',20)}</button>`).join('')}</div>`;
}
function helpTab(tab){
  const [nm,txt,ids]=HELP_TAB[tab]||HELP_TAB.hoy; HLP.from=tab;
  setSheet(`<h2>Ayuda · ${nm}</h2><p class="hp">${txt} Toca lo que quieras aprender:</p>${helpListHtml(ids,tab)}
    <button class="btn ghost" data-act="guideOpen" style="width:100%;margin-top:12px">Ver toda la guía</button>
    <button class="btn ghost" data-act="closeSheet" style="width:100%;margin-top:10px">Cerrar</button>`);
}
function helpAll(){
  HLP.from='all';
  setSheet(`<h2>Guía paso a paso</h2><p class="hp">Explicaciones cortas de cada parte de NutriBalance. Toca la que quieras:</p>${helpListHtml(Object.keys(HELP_T),'all')}
    <button class="btn ghost" data-act="introOpen" style="width:100%;margin-top:12px">Ver la ayuda inicial</button>
    <button class="btn ghost" data-act="closeSheet" style="width:100%;margin-top:10px">Cerrar</button>`);
}
function helpTopic(id,from){
  const T=HELP_T[id]; if(!T) return; HLP.from=from||HLP.from||'all';
  setSheet(`<button class="bk" data-act="helpBack" data-from="${HLP.from}">${ic('chevron-left',20)} Atrás</button>
    <h2>${T.t}</h2>
    <ol class="hsteps">${T.s.map(x=>`<li>${x}</li>`).join('')}</ol>
    ${T.go?`<button class="btn big" data-act="helpGo" data-a="${T.go[1]}">${T.go[0]}</button>`:''}
    <button class="btn ghost" data-act="helpBack" data-from="${HLP.from}" style="width:100%;margin-top:10px">Volver a la ayuda</button>`);
}
function helpAct(a,ds){
  switch(a){
    case 'helpHere': helpTab(TAB); return true;
    case 'guideOpen': helpAll(); return true;
    case 'helpTopic': helpTopic(ds.id,ds.from); return true;
    case 'helpBack': (ds.from&&ds.from!=='all'&&HELP_TAB[ds.from]) ? helpTab(ds.from) : helpAll(); return true;
    case 'helpGo': closeSheet(); act(ds.a,{}); return true;
  }
  return false;
}
