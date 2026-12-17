/* Medida — catálogo de actividades con valores MET.
   Fuente: 2024 Adult Compendium of Physical Activities (Herrmann et al., J Sport Health Sci 2024; https://pacompendium.com).
   Cada actividad: {id, n, e(moji), c(ategoría), v:[[etiqueta, MET, kmh_min, kmh_max, código]], d:1 si admite distancia}.
   - Los MET se copiaron de las páginas del Compendio consultadas en diciembre de 2026; no se han modificado ni combinado.
   - Las velocidades en km/h son conversiones aproximadas de las mph del Compendio (1 mph = 1,609 km/h).
   - Marcado "est." = el propio Compendio lo señala como valor estimado (no respaldado directamente por literatura).
   - Lo que NO está en el Compendio (p. ej. pádel, entrenamiento funcional, montañismo) no se ha inventado:
     se usa la actividad personalizada, donde el usuario pone su propio MET (no verificado). */
const ACT_CATS = [['aer','Aeróbicas'],['dep','Deportes'],['nat','Naturaleza'],['ent','Entrenamiento'],['dia','Vida diaria'],['per','Personalizada']];
const ACT = [
 /* Aeróbicas */
 {id:'cam',n:'Caminar',e:'🚶',c:'aer',d:1,v:[['<3,2 km/h',2.3,0,3.2,'17151'],['3,2–3,9 km/h',2.8,3.2,4,'17152'],['4 km/h',3.0,4,4.5,'17170'],['4,5–5,5 km/h',3.8,4.5,5.6,'17190'],['5,6–6,3 km/h',4.8,5.6,6.4,'17200'],['6,4–7,1 km/h',5.5,6.4,7.2,'17220'],['7,2–7,9 km/h',7.0,7.2,8,'17230'],['8,0–8,9 km/h',8.5,8,9,'17231']]},
 {id:'cor',n:'Correr / footing',e:'🏃',c:'aer',d:1,v:[['Footing general',7.5,0,0,'12020'],['6,4–6,8 km/h',6.5,6.4,6.9,'12028'],['6,9–7,7 km/h',7.8,6.9,7.8,'12029'],['8,0–8,4 km/h',8.5,8,8.5,'12030'],['8,9–9,3 km/h',9.0,8.9,9.4,'12045'],['9,7–10,1 km/h',9.3,9.6,10.2,'12050'],['≈10,8 km/h',10.5,10.6,11,'12060'],['≈11,3 km/h',11.0,11,12,'12070'],['≈12,9 km/h',12.0,12.5,14,'12090'],['≈14,5 km/h',13.0,14,15.5,'12110'],['≈16,1 km/h',14.8,15.5,100,'12120']]},
 {id:'bic',n:'Bicicleta (exterior)',e:'🚴',c:'aer',d:1,v:[['Paseo (<16 km/h)',4.0,0,16,'01010'],['16–19 km/h',6.8,16,19.3,'01020'],['19–22 km/h',8.0,19.3,22.5,'01030'],['22–25 km/h',10.0,22.5,25.7,'01040'],['26–30 km/h',12.0,25.7,31,'01050']]},
 {id:'cin',n:'Caminar en cinta (0 % pendiente)',e:'🏃‍♂️',c:'aer',d:1,v:[['1,9–3,1 km/h',2.8,1.9,3.2,'17346'],['3,2–3,9 km/h',3.0,3.2,4,'17349'],['4,0–4,7 km/h',3.5,4,4.8,'17352'],['4,8–5,5 km/h',3.8,4.8,5.6,'17355'],['5,6–6,3 km/h',4.8,5.6,6.4,'17358'],['6,4–7,1 km/h',5.8,6.4,7.2,'17361'],['7,2–7,9 km/h',6.8,7.2,8,'17364'],['8,0–8,9 km/h',8.3,8,9,'17367']]},
 {id:'bie',n:'Bicicleta estática',e:'🚲',c:'aer',v:[['General',6.8,0,0,'01200'],['50 W',4.0,0,0,'01214'],['70–80 W',5.8,0,0,'01218'],['90–100 W',6.0,0,0,'01220'],['101–125 W',6.8,0,0,'01224'],['126–150 W',8.0,0,0,'01228'],['151–199 W',10.3,0,0,'01232'],['Clase de spinning',9.0,0,0,'01270']]},
 {id:'nat',n:'Natación',e:'🏊',c:'aer',v:[['Crol lento (30–45 yardas/min)',5.8,0,0,'18292'],['Recreativa / suave',6.0,0,0,'18310'],['Largos de crol rápidos, vigoroso',9.8,0,0,'18230'],['Crol rápido (~75 yardas/min)',10.5,0,0,'18280'],['Espalda recreativa',4.8,0,0,'18255'],['Espalda entreno/competición',9.5,0,0,'18250'],['Braza recreativa',5.3,0,0,'18265'],['Braza entreno/competición',10.3,0,0,'18260']]},
 {id:'acu',n:'Aquagym',e:'🌊',c:'aer',v:[['Gimnasia en el agua',5.5,0,0,'18355']]},
 {id:'ael',n:'Elíptica',e:'🏋️',c:'aer',v:[['Esfuerzo moderado',5.0,0,0,'02048'],['Esfuerzo vigoroso',9.0,0,0,'02049']]},
 {id:'rem',n:'Máquina de remo',e:'🚣',c:'aer',v:[['<100 W',5.0,0,0,'02071'],['100–149 W',7.5,0,0,'02072'],['150–199 W',11.0,0,0,'02073'],['General vigoroso',7.3,0,0,'02070']]},
 {id:'esc',n:'Máquina de escaleras',e:'🪜',c:'aer',v:[['General',9.3,0,0,'02065']]},
 {id:'aer',n:'Aeróbic / clase dirigida',e:'🤸',c:'aer',v:[['Bajo impacto',4.8,0,0,'02005'],['General',7.3,0,0,'02000']]},
 {id:'dan',n:'Baile',e:'💃',c:'aer',v:[['De salón, lento',3.0,0,0,'03040'],['Contemporáneo',3.8,0,0,'03070'],['De salón, rápido',5.5,0,0,'03030'],['De salón recreativo',6.0,0,0,'03042']]},
 /* Deportes */
 {id:'ten',n:'Tenis',e:'🎾',c:'dep',v:[['Dobles',4.5,0,0,'15685'],['Dobles (otra referencia del Compendio)',6.0,0,0,'15680'],['Peloteo sin partido, moderado (est.)',5.0,0,0,'15695'],['General, moderado',6.8,0,0,'15675'],['General, competitivo',8.0,0,0,'15676'],['Individual',8.0,0,0,'15690']]},
 {id:'sqs',n:'Squash',e:'🎾',c:'dep',v:[['General',7.3,0,0,'15652'],['Squash (referencia Taylor)',12.0,0,0,'15650']]},
 {id:'rqb',n:'Raquetbol',e:'🎾',c:'dep',v:[['General',7.0,0,0,'15530'],['Competitivo',10.0,0,0,'15520']]},
 {id:'pal',n:'Palas (paddleball)',e:'🏓',c:'dep',v:[['Informal',6.0,0,0,'15500'],['Competitivo (est.)',10.0,0,0,'15490']]},
 {id:'pad',n:'Pádel',e:'🎾',c:'dep',u:1,ref:'El Compendio 2024 no incluye pádel. Lo más cercano son «tenis, dobles» (4,5 · cód. 15685; 6,0 · cód. 15680), pero NO es equivalente: si usas un valor, será tuyo y no verificado.'},
 {id:'fut',n:'Fútbol',e:'⚽',c:'dep',v:[['Informal',7.0,0,0,'15610'],['Competitivo',9.5,0,0,'15605']]},
 {id:'bal',n:'Baloncesto',e:'🏀',c:'dep',v:[['Sin partido',6.0,0,0,'15050'],['General',7.5,0,0,'15055'],['Partido',8.0,0,0,'15040']]},
 {id:'vol',n:'Voleibol',e:'🏐',c:'dep',v:[['No competitivo',3.0,0,0,'15720'],['General',4.0,0,0,'15710'],['Competitivo',6.0,0,0,'15711']]},
 {id:'bad',n:'Bádminton',e:'🏸',c:'dep',v:[['Social',5.5,0,0,'15030'],['Competitivo',7.0,0,0,'15020'],['Competitivo, partido',9.0,0,0,'15025']]},
 {id:'tmesa',n:'Tenis de mesa',e:'🏓',c:'dep',v:[['General',4.0,0,0,'15660']]},
 {id:'gol',n:'Golf',e:'⛳',c:'dep',v:[['Caminando con palos',4.3,0,0,'15265'],['General',4.5,0,0,'15255']]},
 /* Naturaleza */
 {id:'sen',n:'Senderismo',e:'🥾',c:'nat',d:1,v:[['Paseando por campo, sin carga, lento',3.8,0,0,'17081'],['Por campo, sin carga, ritmo normal',5.3,0,0,'17082'],['A campo traviesa',6.0,0,0,'17080'],['Con mochila',7.0,0,0,'17010'],['Con mochila pequeña (excursión de día)',7.8,0,0,'17012']]},
 {id:'tre',n:'Trekking / subida de montaña',e:'⛰️',c:'nat',d:1,note:'El Compendio no usa la palabra «trekking»: se usan sus filas de subida de cuestas y mochila.',v:[['Subida sin carga, pendiente 1–5 %, ritmo moderado-rápido',5.3,0,0,'17034'],['Subida sin carga, pendiente 6–10 %, ritmo moderado-rápido',7.0,0,0,'17035'],['Subida sin carga, pendiente 11–20 %, ritmo lento-moderado',8.8,0,0,'17036'],['Subida con 4,5–9 kg, pendiente 5–10 %, moderado',6.5,0,0,'17045'],['Subida con 9,5–18 kg, pendiente 3–10 %, moderado-rápido',7.5,0,0,'17050'],['Subida con más de 9 kg, pendiente 5–20 %, moderado-rápido',10.0,0,0,'17060'],['Excursión de varios días con mochila',7.0,0,0,'17010']]},
 {id:'mon',n:'Montañismo',e:'🏔️',c:'nat',u:1,ref:'El Compendio 2024 no incluye «montañismo». Referencias próximas, no equivalentes: escalada o montaña 8,0 (15533); mochila 7,0 (17010); subida con carga 7,5–10,0 (17050, 17060). Mira también «Trekking» y «Escalada».'},
 {id:'nor',n:'Marcha nórdica',e:'🥢',c:'nat',d:1,v:[['4,0–5,6 km/h',4.3,4,5.7,'17302'],['5,8–7,1 km/h',5.3,5.7,7.1,'17304'],['7,2–8,0 km/h',8.5,7.1,100,'17305']]},
 {id:'per',n:'Pasear al perro',e:'🐕',c:'nat',d:1,v:[['General (est.)',3.0,0,0,'17165']]},
 {id:'esl',n:'Subir escaleras (edificio)',e:'🪜',c:'nat',v:[['Lento (MET sin contrastar)',4.5],['General (MET sin contrastar)',6.8],['Rápido (MET sin contrastar)',9.3]]},
 {id:'esq',n:'Escalada',e:'🧗',c:'nat',v:[['Dificultad baja-moderada',5.8,0,0,'15537'],['General (roca / montaña)',8.0,0,0,'15533'],['Dificultad alta',7.3,0,0,'15535']]},
 {id:'ori',n:'Orientación (carrera)',e:'🧭',c:'nat',v:[['General (est.)',9.0,0,0,'15480']]},
 /* Entrenamiento (gimnasio) */
 {id:'pes',n:'Pesas / máquinas',e:'🏋️',c:'ent',v:[['Varios ejercicios, 8–15 repeticiones',3.5,0,0,'02054'],['Con sentadillas o peso muerto',5.0,0,0,'02052'],['Esfuerzo vigoroso',6.0,0,0,'02050'],['Circuito de pesas',5.8,0,0,'02055']]},
 {id:'pcu',n:'Con el propio peso',e:'💪',c:'ent',v:[['General',3.0,0,0,'02056'],['Alta intensidad',6.5,0,0,'02057']]},
 {id:'cal',n:'Calistenia',e:'🤸‍♂️',c:'ent',v:[['Ligera',2.8,0,0,'02024'],['Moderada',3.8,0,0,'02022'],['Vigorosa',7.5,0,0,'02020']]},
 {id:'cir',n:'Entrenamiento en circuito',e:'🔁',c:'ent',v:[['Ligero',3.5,0,0,'02034'],['Moderado',5.0,0,0,'02035'],['Con peso corporal',6.0,0,0,'02032'],['Kettlebell vigoroso',7.5,0,0,'02040'],['Kettlebell swings',9.8,0,0,'02058'],['Campo de entrenamiento / circuito militar',5.0,0,0,'02008']]},
 {id:'fun',n:'Entrenamiento funcional',e:'🤸',c:'ent',u:1,ref:'El Compendio 2024 no incluye «entrenamiento funcional». Referencias próximas, no equivalentes: circuito con peso corporal 6,0 (02032); circuito moderado 5,0 (02035); ejercicios con peso corporal 3,0 general / 6,5 alta intensidad (02056, 02057). Elige la que mejor describa tu sesión en «Circuito» o «Con el propio peso», o pon tu MET.'},
 {id:'hii',n:'HIIT',e:'⚡',c:'ent',v:[['Moderado',7.0,0,0,'02210'],['Vigoroso',11.0,0,0,'02214']]},
 {id:'pil',n:'Pilates',e:'🧘‍♀️',c:'ent',v:[['En esterilla',1.8,0,0,'02103'],['General',2.8,0,0,'02105']]},
 {id:'yog',n:'Yoga',e:'🧘',c:'ent',v:[['Hatha / general',2.3,0,0,'02150'],['Power yoga (est.)',4.0,0,0,'02160']]},
 /* Vida diaria */
 {id:'bar',n:'Barrer',e:'🧹',c:'dia',v:[['Lento, ligero',2.3,0,0,'05011'],['General',3.3,0,0,'05010'],['Rápido, moderado',3.8,0,0,'05012'],['Garaje / acera / exterior (MET sin contrastar)',3.0]]},
 {id:'asp',n:'Aspirar',e:'🧹',c:'dia',v:[['General, moderado',3.0,0,0,'05043']]},
 {id:'fre',n:'Fregar el suelo',e:'🧽',c:'dia',v:[['Esfuerzo ligero',2.5,0,0,'05023'],['Esfuerzo moderado',3.5,0,0,'05021']]},
 {id:'lim',n:'Limpieza de la casa',e:'🏠',c:'dia',v:[['Ligera (ordenar, cambiar ropa de cama)',2.5,0,0,'05040'],['General, moderada',3.3,0,0,'05030'],['Pesada (coche, garaje) (est.)',3.5,0,0,'05020'],['Varias tareas, ligero',2.8,0,0,'05025'],['Varias tareas, moderado',3.3,0,0,'05026'],['Varias tareas, vigoroso',4.3,0,0,'05027']]},
 {id:'coc',n:'Cocinar y recoger la cocina',e:'🍳',c:'dia',v:[['Moderado',3.5,0,0,'05049'],['Fregar los platos',2.0,0,0,'05041']]},
 {id:'rop',n:'Ropa y plancha',e:'👕',c:'dia',v:[['Colada, ligero',2.3,0,0,'05090'],['Colada, moderado',4.0,0,0,'05092'],['Planchar',1.8,0,0,'05070']]},
 {id:'cmp',n:'Compra',e:'🛒',c:'dia',v:[['Alimentación, con o sin carro',3.3,0,0,'05060'],['Otras compras (est.)',2.3,0,0,'05065'],['Cargar la compra andando',3.5,0,0,'05054']]},
 {id:'jar',n:'Jardín y huerto',e:'🌱',c:'dia',v:[['Jardinería general (MET sin contrastar)',2.0],['Regar jardín o césped (MET sin contrastar)',4.0],['Plantar / trasplantar, ligero (MET sin contrastar)',2.6],['Plantar agachado, moderado (MET sin contrastar)',4.3],['Escardar, ligero-moderado (MET sin contrastar)',3.8],['Escardar, moderado (MET sin contrastar)',4.5],['Cavar / abonar, ligero-moderado (MET sin contrastar)',3.5],['Cavar / abonar (MET sin contrastar)',5.0],['Cavar / abonar, vigoroso (MET sin contrastar)',7.3],['Rastrillar (MET sin contrastar)',4.0]]},
 {id:'ces',n:'Cortar el césped',e:'🌿',c:'dia',v:[['Con tractor / sentado (MET sin contrastar)',2.5],['Andando, moderado (MET sin contrastar)',5.5],['Cortacésped eléctrico, moderado-vigoroso (MET sin contrastar)',5.0],['Cortacésped manual, vigoroso (MET sin contrastar)',6.0]]}
];

/* kcal/min = MET · 3,5 · kg / 200  (ml O2/kg/min → kcal con 5 kcal por litro de O2). Bruto: incluye el gasto en reposo (1 MET). Neto: (MET−1). */
function actKcal(met, kg, min){
  met=+met; kg=+kg; min=+min;
  if(!(met>0)||!(kg>0)||!(min>0)) return {g:0,n:0};
  const k=3.5*kg/200*min;
  return {g:met*k, n:Math.max(0,met-1)*k};
}
