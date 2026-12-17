'use strict';
/* NutriBalance v12.2 — pruebas caseras de capacidad, «Necesito un empujón» y «¿Qué me sugieres para seguir hoy?».
   Todo determinista y local. Las pruebas NO son un diagnóstico ni un instrumento de riesgo de caídas:
   solo sirven para comparar a la persona consigo misma a lo largo del tiempo. */
const dBetween = (a,b) => Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);
const dFmt = d => new Date(d+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short'});

/* =============== A. PRUEBAS CASERAS =============== */
const CAP_T = {
  silla:{n:'Prueba de la silla', ic:'person-standing', what:'Mide la fuerza de tus piernas.', unit:'levantadas'},
  equi:{n:'Prueba de equilibrio', ic:'activity', what:'Mide cuánto aguantas de pie sobre una pierna.', unit:'segundos'}
};
const capList = k => (S.cap||[]).filter(x=>x.k===k).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:(a.id<b.id?-1:1));
const capLast = k => capList(k).slice(-1)[0]||null;
/* valor comparable: silla = nº de levantadas; equilibrio = la mejor de las dos piernas medidas */
const capVal = e => e.k==='silla' ? e.v : Math.max(+e.v||0, +e.v2||0);
function capDue(){
  const t=ymd(), first=(typeof hbFirstDate==='function')?hbFirstDate():null, has=(S.cap||[]).length>0;
  if(S.capSnooze && S.capSnooze>t) return null;
  if(!has && !(first && dBetween(first,t)>=3)) return null;       // no se propone a quien acaba de empezar
  const last=(S.cap||[]).map(x=>x.d).sort().pop();
  if(last && dBetween(last,t)<7) return null;                       // como mucho una prueba por semana
  const ls=capLast('silla'), le=capLast('equi');
  return (!ls || (le && ls.d<=le.d)) ? 'silla' : (!le ? 'equi' : 'equi');
}
function capCard(){
  const k=capDue(); if(!k) return '';
  const T=CAP_T[k];
  return `<div class="card capcard"><h2>${ic(T.ic,16)} Esta semana</h2><p class="capp"><b>${T.n}</b> · 1 minuto</p>
    <p class="mut" style="margin:0 0 10px">${T.what} Sirve para ver tu evolución. No es un examen.</p>
    <div class="row"><button class="btn" data-act="capStart" data-k="${k}">Hacerla ahora</button><button class="btn ghost" data-act="capSnooze">Ahora no</button></div></div>`;
}
function coachCard(){
  return `<div class="card coachcard"><h2>${ic('sparkles',16)} En casa</h2>
    <button class="btn big" data-act="coachOpen" style="width:100%">Necesito un empujón</button>
    <p class="mut" style="margin:6px 0 10px">Te propongo unos minutos de fuerza y equilibrio, con una silla.</p>
    <button class="btn ghost" data-act="capOpen" style="width:100%">Mi capacidad: pruebas caseras</button></div>`;
}
function capBars(k){
  const L=capList(k).slice(-6); if(!L.length) return '<p class="mut">Todavía no has hecho esta prueba.</p>';
  const mx=Math.max(...L.map(capVal),1);
  return L.map(e=>`<div class="mhbar"><div class="mhbl"><span>${dFmt(e.d)}${e.m?' (con manos)':''}</span><b>${k==='silla'?e.v+' levantadas':`izq. ${e.v==null?'—':e.v} s · der. ${e.v2==null?'—':e.v2} s`}</b></div><div class="pbar" role="img" aria-label="${dFmt(e.d)}"><i style="width:${Math.max(3,capVal(e)/mx*100)}%"></i></div><button class="lnk capdel" data-act="capDel" data-id="${e.id}" aria-label="Quitar resultado del ${dFmt(e.d)}">Quitar</button></div>`).join('');
}
function capHome(){
  const due=capDue();
  return `<button class="bk" data-act="closeSheet">${ic('chevron-left',20)} Cerrar</button><h2>Mi capacidad</h2>
    <p class="hp">Dos pruebas cortas para compararte <b>contigo mismo</b> con el tiempo. Cada semana te propongo una. No son un diagnóstico.</p>
    ${Object.keys(CAP_T).map(k=>`<div class="card"><h2>${ic(CAP_T[k].ic,16)} ${CAP_T[k].n}</h2><p class="mut" style="margin:0 0 8px">${CAP_T[k].what}</p>${capBars(k)}
      <button class="btn ${due===k?'':'ghost'}" data-act="capStart" data-k="${k}" style="width:100%">Hacerla ahora</button></div>`).join('')}
    <p class="note">Basadas en las pruebas «30-Second Chair Stand» y de equilibrio sobre una pierna que usan los profesionales sanitarios. Aquí solo se comparan tus propios resultados. Si te mareas o notas dolor, para y consúltalo con tu médico o fisioterapeuta.</p>`;
}
let CAPST=null, CAPT=null;
function capTick(sec,onTick,onEnd){
  clearInterval(CAPT); const t0=Date.now();
  CAPT=setInterval(()=>{ if(!document.getElementById('capBig')){ clearInterval(CAPT); return; }
    const left=Math.max(0,sec-Math.floor((Date.now()-t0)/1000)); onTick(left); if(left<=0){ clearInterval(CAPT); onEnd(); } },200);
  onTick(sec);
}
function capIntro(k){
  CAPST={k,l:null,r:null};
  const safe=`<div class="hint">Hazla con una silla firme cerca. Si te mareas, notas dolor o no te sientes seguro, para. Si tienes dudas por alguna enfermedad o has tenido caídas, consúltalo antes con tu médico o fisioterapeuta.</div>`;
  if(k==='silla') setSheet(`<button class="bk" data-act="capOpen">${ic('chevron-left',20)} Atrás</button><h2>Prueba de la silla</h2>
    <ol class="hsteps"><li>Usa una silla firme, sin reposabrazos y apoyada en la pared.</li><li>Siéntate en el centro, con los pies planos en el suelo.</li><li>Cruza los brazos sobre el pecho.</li><li>Al decir «¡Ya!», levántate del todo y vuelve a sentarte, todas las veces que puedas durante 30 segundos.</li></ol>${safe}
    <div class="row"><button class="btn big" data-act="capGo">Estoy listo</button></div>`);
  else setSheet(`<button class="bk" data-act="capOpen">${ic('chevron-left',20)} Atrás</button><h2>Prueba de equilibrio</h2>
    <ol class="hsteps"><li>Ponte de pie junto a una silla firme o una encimera, con las manos en la cintura.</li><li>Levanta un pie unos centímetros del suelo y aguanta todo lo que puedas, hasta 30 segundos.</li><li>Se acaba si apoyas el pie levantado o te agarras.</li><li>Después haz lo mismo con la otra pierna.</li></ol>${safe}
    <div class="row"><button class="btn big" data-act="capGo">Estoy listo</button></div>`);
}
function capSilla(phase,n){
  if(phase==='ready'){ setSheet(`<h2>Prueba de la silla</h2><p class="hp">Siéntate y cruza los brazos. Cuando toques «Empezar» habrá una cuenta atrás de 3 segundos.</p><div class="row"><button class="btn big" data-act="capGo" data-p="run">Empezar</button></div>`); return; }
  setSheet(`<div class="capbig" id="capBig" role="timer" aria-live="off">3</div><p class="hp" id="capMsg" style="text-align:center">Prepárate…</p>`);
  const big=()=>document.getElementById('capBig'), msg=()=>document.getElementById('capMsg');
  capTick(3,left=>{ if(big()) big().textContent=left>0?left:'¡Ya!'; },()=>{
    capTick(30,left=>{ if(big()){ big().textContent=left; msg().textContent='Levántate y siéntate sin parar'; } },()=>{
      try{ if(navigator.vibrate) navigator.vibrate([300,100,300]); }catch(e){}
      setSheet(`<h2>¡Tiempo!</h2><label>¿Cuántas veces te has levantado del todo?<input id="capN" type="number" inputmode="numeric" min="0" max="60" aria-label="Número de levantadas"></label>
        <p class="mut">Si a los 30 segundos estabas más allá de la mitad del movimiento, cuéntala.</p>
        <label class="capchk"><input id="capM" type="checkbox"> Me he ayudado con las manos</label>
        <div class="row"><button class="btn big" data-act="capSave">Guardar</button></div>`); focusSel('#capN'); });
  });
}
function capEqui(){
  const row=(side,label)=>{ const v=CAPST[side]; return `<div class="card"><h2>${label}</h2><div class="capbig sm" id="capT_${side}">${v==null?'—':v+' s'}</div>
    <button class="btn big" data-act="capLeg" data-s="${side}" id="capB_${side}">${v==null?'Empezar':'Repetir'}</button></div>`; };
  setSheet(`<h2>Prueba de equilibrio</h2><p class="hp">Toca «Empezar», levanta el pie y toca «Parar» cuando lo apoyes. Máximo 30 segundos.</p>
    ${row('l','Pierna izquierda (apoyado en la izquierda)')}${row('r','Pierna derecha (apoyado en la derecha)')}
    <div class="row"><button class="btn big" data-act="capSave" ${(CAPST.l==null&&CAPST.r==null)?'disabled':''}>Guardar</button></div>
    <button class="btn ghost" data-act="capOpen" style="width:100%;margin-top:10px">Cancelar</button>`);
}
function capLeg(side){
  const btn=document.getElementById('capB_'+side), disp=document.getElementById('capT_'+side);
  if(CAPST.run===side){ clearInterval(CAPT); CAPST.run=null; CAPST[side]=Math.min(30,Math.floor((Date.now()-CAPST.t0)/1000)); capEqui(); return; }
  if(CAPST.run) return;
  CAPST.run=side; CAPST.t0=Date.now(); btn.textContent='Parar'; disp.id='capBig';
  clearInterval(CAPT); CAPT=setInterval(()=>{ const el=document.getElementById('capBig'); if(!el){ clearInterval(CAPT); CAPST.run=null; return; }
    const s=Math.floor((Date.now()-CAPST.t0)/1000); el.textContent=Math.min(30,s)+' s';
    if(s>=30){ clearInterval(CAPT); CAPST.run=null; CAPST[side]=30; try{ if(navigator.vibrate) navigator.vibrate(300); }catch(e){} capEqui(); } },200);
}
function capSave(){
  const k=CAPST.k; let e;
  if(k==='silla'){ const n=Math.round(+(document.getElementById('capN')||{}).value); if(!(n>=0&&n<=60)||String((document.getElementById('capN')||{}).value||'')===''){ toast('Escribe cuántas veces te has levantado (de 0 a 60)'); return; }
    e={id:uid(),d:ymd(),k,v:n,m:!!(document.getElementById('capM')||{}).checked}; }
  else { if(CAPST.l==null&&CAPST.r==null){ toast('Mide al menos una pierna'); return; } e={id:uid(),d:ymd(),k,v:CAPST.l,v2:CAPST.r}; }
  const prev=capList(k).filter(x=>k!=='silla'||!!x.m===!!e.m).slice(-1)[0];
  S.cap=S.cap||[]; S.cap.push(e); delete S.capSnooze; save(); render();
  const all=capList(k).filter(x=>k!=='silla'||!!x.m===!!e.m), v=capVal(e);
  let cmp='Es tu primer resultado: a partir de ahora podrás ver cómo evoluciona.';
  if(prev){ const pv=capVal(prev), df=v-pv, u=k==='silla'?'':' s';
    cmp = df>0 ? `Hoy has hecho ${df}${u?u:''} más que la última vez (${dFmt(prev.d)}). ¡Buen trabajo!` : df<0 ? `Hoy ha salido un poco por debajo de la última vez (${dFmt(prev.d)}). Es normal que varíe según el día y el cansancio. Lo importante es repetirla.` : `Igual que la última vez (${dFmt(prev.d)}). Mantenerse también es un buen resultado.`; }
  let warn=''; const l3=all.slice(-3).map(capVal);
  if(l3.length===3 && l3[0]>l3[1] && l3[1]>l3[2] && l3[2]<=l3[0]*0.8) warn=`<div class="card mhwarn"><p>Tus tres últimos resultados han ido bajando. Puede deberse a muchas cosas, como el cansancio o un mal día. Si además notas que te cuestan más las tareas de cada día, coméntalo con tu médico o tu enfermera. Esto no es un diagnóstico.</p></div>`;
  setSheet(`<h2>Guardado</h2><div class="capbig sm">${k==='silla'?v+' levantadas':'Mejor pierna: '+v+' s'}</div><p class="hp">${cmp}</p>${warn}
    <p class="mut">Repetirla cada semana es lo que te muestra tu evolución. Gracias por hacerla.</p>
    <div class="row"><button class="btn big" data-act="capOpen">Ver mis pruebas</button></div><button class="btn ghost" data-act="closeSheet" style="width:100%;margin-top:10px">Cerrar</button>`);
}

/* =============== B. «NECESITO UN EMPUJÓN»: rutinas en casa =============== */
/* Ejercicios basados en el NIA/NIH (Go4Life «Workout to Go»: flexiones en la pared, ponerse de puntillas, pierna hacia atrás y al lado,
   equilibrio sobre un pie, caminar talón con punta, apretar una pelota) y en el «sit-to-stand». Repeticiones: reglas prudentes propias,
   por debajo de las 10-15 repeticiones de las guías, para empezar con poca carga. */
const EJ = {
  silla:{n:'Levantarse de la silla', how:['Siéntate al borde de una silla firme, apoyada en la pared.','Con los pies planos, levántate despacio, sin ayudarte con las manos si puedes.','Vuelve a sentarte despacio.'], u:'veces', a:8, s:5},
  talones:{n:'Ponerse de puntillas', how:['De pie, detrás de una silla firme: agárrate al respaldo.','Sube despacio sobre las puntas de los pies.','Baja despacio.'], u:'veces', a:8, s:5},
  atras:{n:'Pierna hacia atrás', how:['De pie, detrás de una silla firme: agárrate.','Levanta una pierna hacia atrás, sin doblar la rodilla ni inclinarte hacia delante.','Baja despacio. Repite y cambia de pierna.'], u:'veces con cada pierna', a:8, s:5},
  lado:{n:'Pierna hacia un lado', how:['De pie, detrás de una silla firme: agárrate.','Levanta una pierna hacia el lado, con la punta del pie mirando al frente.','Baja despacio. Repite y cambia de pierna.'], u:'veces con cada pierna', a:8, s:5},
  pared:{n:'Flexiones en la pared', how:['De pie frente a una pared, un poco más lejos que la longitud del brazo.','Apoya las palmas en la pared a la altura de los hombros y dobla los codos despacio, acercándote.','Empuja despacio hasta estirar los brazos.'], u:'veces', a:8, s:5},
  unpie:{n:'De pie sobre un pie', how:['De pie, detrás de una silla firme: agárrate.','Apoya el peso en una pierna y levanta el otro pie un poco del suelo.','Aguanta y cambia de pierna.'], u:'segundos con cada pierna, 3 veces', a:10, s:5},
  tandem:{n:'Caminar talón con punta', how:['Cerca de una pared o un mueble por si necesitas apoyarte, abre un poco los brazos y mira un punto fijo.','Da un paso poniendo el talón justo delante de los dedos del otro pie.','Sigue así, paso a paso.'], u:'pasos', a:20, s:10},
  pelota:{n:'Apretar una pelota', how:['Sentado, sujeta una pelota blanda (por ejemplo, de tenis) en una mano.','Apriétala fuerte unos 3 segundos y suelta despacio.','Repite y cambia de mano.'], u:'veces con cada mano', a:10, s:5}
};
const RUT = [
  {id:'piernas', n:'Piernas fuertes', f:'f', ex:['silla','talones','atras','pared']},
  {id:'equil', n:'Equilibrio seguro', f:'b', ex:['unpie','tandem','lado','silla']},
  {id:'cuerpo', n:'Cuerpo entero, con calma', f:'f', ex:['pelota','pared','talones','unpie']},
  {id:'pasos', n:'Pasos con equilibrio', f:'b', ex:['tandem','talones','lado','unpie']}
];
const COACH_MSG = ['Un poco cada día cuenta. Hoy bastan unos minutos.','No hace falta que salga perfecto. Empezar ya es lo más difícil.','Tus piernas te llevan a donde quieres ir. Hoy te toca cuidarlas.','Despacio y con calma. Tú marcas el ritmo.','Si hoy cuesta, hazlo en versión suave. Vale igual.','Unos minutos de movimiento también despejan la cabeza.','Lo importante es la constancia, no la intensidad.','Tu cuerpo agradece que lo muevas. Con una silla cerca, venga.'];
let CO = {i:null, lvl:'s', step:0, off:0};
const dayNum = () => Math.floor(new Date(ymd()+'T12:00:00')/864e5);
function coachRut(){ return RUT[((CO.i==null?dayNum():CO.i)+CO.off)%RUT.length]; }
function coachOpen(reset){
  if(reset){ CO.off=0; CO.step=0; }
  const r=coachRut(), lv=CO.lvl, msg=COACH_MSG[(dayNum()+CO.off)%COACH_MSG.length];
  const rep=e=>`${e[lv==='s'?'s':'a']} ${e.u}`;
  setSheet(`<button class="bk" data-act="closeSheet">${ic('chevron-left',20)} Cerrar</button><h2>Un empujón</h2>
    <p class="hp coachmsg">${msg}</p>
    <div class="card"><h2>${esc(r.n)} · unos 8 minutos</h2>${r.ex.map(k=>`<div class="mhr"><span>${EJ[k].n}</span><b>${rep(EJ[k])}</b></div>`).join('')}</div>
    <div class="pills sm" role="group" aria-label="Nivel"><button class="${lv==='s'?'on':''}" data-act="coachLvl" data-v="s" aria-pressed="${lv==='s'}">Más suave</button><button class="${lv==='a'?'on':''}" data-act="coachLvl" data-v="a" aria-pressed="${lv==='a'}">Normal</button></div>
    <div class="row"><button class="btn big" data-act="coachStart">Empezar</button></div>
    <button class="btn ghost" data-act="coachNext" style="width:100%;margin-top:10px">Otra rutina distinta</button>
    <p class="note">Respira con normalidad y hazlo con una silla firme cerca. Si notas mareo, dolor o falta de aire, para. Si tienes una enfermedad o has tenido caídas, consúltalo antes con tu médico o fisioterapeuta. La OMS recomienda fuerza al menos 2 días por semana.</p>`);
}
function coachStep(){
  const r=coachRut(), lv=CO.lvl, n=r.ex.length, i=CO.step;
  if(i>=n){ coachEnd(); return; }
  const e=EJ[r.ex[i]];
  setSheet(`<p class="mut">Ejercicio ${i+1} de ${n}</p><h2>${e.n}</h2><div class="capbig sm">${e[lv==='s'?'s':'a']} <small>${e.u}</small></div>
    <ol class="hsteps">${e.how.map(x=>`<li>${x}</li>`).join('')}</ol>
    <div class="row"><button class="btn big" data-act="coachNextEx">${i===n-1?'Terminar':'Siguiente'}</button></div>
    <button class="btn ghost" data-act="coachOpen" style="width:100%;margin-top:10px">Salir</button>`);
}
function coachEnd(){
  const r=coachRut();
  setSheet(`<h2>¡Muy bien!</h2><p class="hp">Has completado «${esc(r.n)}». Moverse así, aunque sean pocos minutos, suma.</p>
    <label>¿Cuántos minutos le has dedicado?<input id="coMin" type="number" inputmode="numeric" value="8" min="1" max="120" aria-label="Minutos"></label>
    <div class="row"><button class="btn big" data-act="coachSave">Apuntar en mi actividad</button></div>
    <button class="btn ghost" data-act="closeSheet" style="width:100%;margin-top:10px">No apuntar</button>`);
}
function coachSave(){
  const r=coachRut(), min=Math.round(+(document.getElementById('coMin')||{}).value);
  if(!(min>0&&min<=120)){ toast('Escribe cuántos minutos (por ejemplo, 8)'); return; }
  let act, newCust=null, v, met=null;
  if(r.f==='f'){ act=ACT.find(a=>a.id==='pcu'); v=act.v[0]; met=+v[1]>0?+v[1]:null; }
  else { const nm='Equilibrio en casa'; act=(S.actCust||[]).find(x=>norm(x.n)===norm(nm));
    if(!act){ act={id:'u_'+uid(),n:nm,e:'⭐',c:'per',v:[['Personalizada',0]],custom:1}; S.actCust=S.actCust||[]; S.actCust.push(act); newCust=act; } v=act.v[0]; }
  const d=ymd(), fresh=!S.log[d], kg=+S.set.kg>0?+S.set.kg:null;
  const ent={id:uid(), aid:act.id, n:act.n, e:act.e, vl:act.v.length>1?v[0]:'', met, cod:v[4]||'', min, kg, dist:0, ts:d+'T'+new Date().toTimeString().slice(0,5), nota:'Rutina en casa: '+r.n, sk:''};
  ensureDay(d).a.push(ent); save(); closeSheet(); render();
  UNDO={ fn(){ const D=S.log[d]; if(D) D.a=(D.a||[]).filter(x=>x.id!==ent.id); if(fresh) dropEmptyDay(d); if(newCust) S.actCust=S.actCust.filter(x=>x!==newCust); }, hab:null };
  snack('Rutina apuntada en tu actividad',[['undo','Deshacer']]);
}

/* =============== C. «¿QUÉ ME SUGIERES PARA SEGUIR HOY?» =============== */
const SG_TYPES = {des:['des'], ent:['pos','tap'], com:['cuch','arr','carn','pes','ver'], mer:['pos','tap'], cen:['cuch','arr','carn','pes','ver']};
const SG_NAMES = {fru:'fruta', ver:'verdura', leg:'legumbres', pes:'pescado', fse:'frutos secos', lac:'lácteo', hue:'huevo', prot:'una fuente de proteína'};
let SG = {off:0};
function sgSlot(){
  const have={}; (getDay(ymd()).m||[]).forEach(m=>{ have[m.slot]=1; });
  const order=['des','ent','com','mer','cen']; let s=autoSlot();
  if(have[s]){ const nx=order.slice(order.indexOf(s)+1).find(x=>!have[x]); if(nx) s=nx; }
  return s;
}
const sgHash = s => { let h=0; for(let i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))>>>0; return h; };
const sgHas = (cats,need) => need==='prot' ? !!(cats.pes||cats.leg||cats.hue||cats.car) : !!cats[need];
function sgNeeds(slot){
  const today=hbDay(ymd()), ev=hbEval(hbRange('7')), wk={}, ok=ev.food.ok;
  ev.info.forEach(x=>Object.keys(x.cats).forEach(c=>{ wk[c]=(wk[c]||0)+x.cats[c]; }));
  const out=[], c=today.cats, plur=n=>n===1?'vez':'veces';
  if(slot==='com'||slot==='cen'){
    if(!c.ver) out.push({k:'ver',why:'Hoy todavía no has apuntado verdura.'});
    if(ok&&(wk.leg||0)<2) out.push({k:'leg',why:`Esta semana has apuntado legumbres ${wk.leg||0} ${plur(wk.leg||0)}.`});
    else if(ok&&(wk.pes||0)<2) out.push({k:'pes',why:`Esta semana has apuntado pescado ${wk.pes||0} ${plur(wk.pes||0)}.`});
    else if(!sgHas(c,'prot')) out.push({k:'prot',why:'Hoy todavía no has apuntado una fuente de proteína.'});
    if(!c.fru) out.push({k:'fru',why:'Hoy todavía no has apuntado fruta.'});
  } else if(slot==='des'){
    if(!c.fru) out.push({k:'fru',why:'Hoy todavía no has apuntado fruta.'});
    if(!c.lac&&!c.hue) out.push({k:'lac',why:'Un lácteo o un huevo es una buena base para empezar el día.'});
  } else {
    if(!c.fru) out.push({k:'fru',why:'Hoy todavía no has apuntado fruta.'});
    else if(ok&&(wk.fse||0)<2) out.push({k:'fse',why:`Esta semana has apuntado frutos secos ${wk.fse||0} ${plur(wk.fse||0)}.`});
    else if(!c.lac) out.push({k:'lac',why:'Hoy todavía no has apuntado ningún lácteo.'});
  }
  return {needs:out, today, weekOK:ok};
}
function sgDishCats(d){ const s={}, up=[]; (d.parts||[]).forEach(p=>{ const c=hbClass({i:p.ing,n:p.n,man:p.man}); if(c.known){ s[c.cat]=1; if(c.up) up.push(1); } }); return {cats:s, up:up.length}; }
function sgRank(slot,needs,today){
  const eaten=(getDay(ymd()).m||[]).map(m=>norm(m.name)), types=SG_TYPES[slot]||[], res=[];
  S.dishes.forEach(d=>{
    if(!types.includes(d.t)) return;
    if(eaten.some(n=>n.indexOf(norm(d.name))===0)) return;
    const dc=sgDishCats(d); let sc=0; const hit=[];
    needs.forEach((n,i)=>{ if(sgHas(dc.cats,n.k)){ sc+=3-Math.min(i,2); hit.push(n.k); } });
    if(sc<=0) return; sc-= dc.up*2; if(dc.cats.bza) sc-=2; if((d.parts||[]).some(p=>/chorizo|salchich|embutid|panceta|bacon|morcilla|jam[oó]n|fiambre|foie/i.test(p.n||'')||/chorizo|embutid/i.test(d.name))) sc-=3; if(slot!=='ent'&&slot!=='mer'&&slot!=='des'&&dc.cats.dul) sc-=1;
    if(sc<=0) return;
    res.push({d,sc,hit,h:sgHash(ymd()+d.id)});
  });
  res.sort((a,b)=>b.sc-a.sc||a.h-b.h);
  return res;
}
function sgIngs(needs){
  const pool={fru:HB_LIST.fru.split(' '), ver:['tom','lechu','pepi','zana'], fse:['alme','nuec'], lac:['yog','leche']}, out=[];
  needs.forEach(n=>{ const p=pool[n.k]; if(!p||out.length>=2) return; const ids=p.filter(i=>ING[i]&&ING[i].u&&ING[i].u.length); if(!ids.length) return;
    out.push({id:ids[sgHash(ymd()+n.k)%ids.length],k:n.k}); });
  return out;
}
function sgOpen(more){
  if(more) SG.off+=3; else SG.off=0;
  const slot=sgSlot(), sn=(SLOTS.find(s=>s.id===slot)||{}).n||'', {needs,today}=sgNeeds(slot);
  const rank=sgRank(slot,needs,today), page=[]; for(let i=0;i<Math.min(3,rank.length);i++) page.push(rank[(SG.off+i)%rank.length]);
  const ings=sgIngs(needs);
  const lbl=h=>h.map(k=>SG_NAMES[k]).join(', ');
  const body = !needs.length
    ? `<p class="hp">Hoy llevas una buena variedad. Si te apetece algo más, un yogur o una pieza de fruta siempre es buena opción.</p>`
    : `<p class="hp">${needs.slice(0,2).map(n=>n.why).join(' ')}</p>
      ${page.length?`<h3 class="sub">Ideas para ${sn.toLowerCase()}</h3>`+page.map(x=>`<div class="sgi"><span class="sge">${esc(x.d.emoji||'🍽️')}</span><div class="sgt"><b>${esc(x.d.name)}</b><small>Lleva: ${lbl(x.hit)}</small></div><button class="btn small" data-act="sgGo" data-t="dish" data-id="${x.d.id}" data-s="${slot}">Elegir</button></div>`).join(''):''}
      ${ings.length?`<h3 class="sub">O algo sencillo para añadir</h3>`+ings.map(x=>`<div class="sgi"><span class="sge">${esc((ING[x.id].e)||'🥣')}</span><div class="sgt"><b>${esc(ING[x.id].n)}</b><small>Para sumar ${SG_NAMES[x.k]}</small></div><button class="btn small" data-act="sgGo" data-t="ing" data-id="${x.id}" data-s="${slot}">Añadir</button></div>`).join(''):''}`;
  setSheet(`<button class="bk" data-act="closeSheet">${ic('chevron-left',20)} Cerrar</button><h2>¿Qué me sugieres para seguir hoy?</h2>${body}
    ${page.length>3||rank.length>3?`<button class="btn ghost" data-act="sgMore" style="width:100%;margin-top:6px">Ver otras ideas</button>`:''}
    <p class="note">Sugerencias basadas en lo que has apuntado hoy y esta semana y en las recomendaciones generales de la AESAN. No tienes que seguirlas: son ideas.</p>`);
}
function sgGo(ds){
  closeSheet(); openAdd(ds.s);
  if(ds.t==='dish') act('pickDish',{id:ds.id});
  else { act('addtab',{v:'food'}); act('faPick',{id:ds.id}); }
}
function sgButton(){ return `<button class="btn ghost sgbtn" data-act="sgOpen">${ic('sparkles',18)} ¿Qué me sugieres para seguir hoy?</button>`; }
function coachBtn(){ return `<button class="btn ghost sgbtn" data-act="coachOpen">${ic('activity',18)} Necesito un empujón: ejercicios en casa</button>`; }

/* =============== acciones =============== */
function coachAct(a,ds){
  switch(a){
    case 'capOpen': setSheet(capHome()); return true;
    case 'capStart': capIntro(ds.k); return true;
    case 'capSnooze': S.capSnooze=ymd(addDays(new Date(),3)); save(); render(); return true;
    case 'capGo': if(!CAPST) return true; if(CAPST.k==='silla') capSilla(ds.p==='run'?'run':'ready'); else capEqui(); return true;
    case 'capLeg': capLeg(ds.s); return true;
    case 'capSave': capSave(); return true;
    case 'capDel': { const e=(S.cap||[]).find(x=>x.id===ds.id); if(!e) return true; S.cap=S.cap.filter(x=>x.id!==ds.id); save(); render(); setSheet(capHome());
      UNDO={fn(){ S.cap.push(e); }, hab:null, after(){ const sh=document.getElementById('sheet'); if(sh&&sh.classList.contains('on')&&sh.querySelector('.capdel')) setSheet(capHome()); }}; snack('Resultado quitado',[['undo','Deshacer']]); return true; }
    case 'coachOpen': coachOpen(false); return true;
    case 'coachLvl': CO.lvl=ds.v; coachOpen(false); return true;
    case 'coachNext': CO.off++; coachOpen(false); return true;
    case 'coachStart': CO.step=0; coachStep(); return true;
    case 'coachNextEx': CO.step++; coachStep(); return true;
    case 'coachSave': coachSave(); return true;
    case 'sgOpen': sgOpen(false); return true;
    case 'sgMore': sgOpen(true); return true;
    case 'sgGo': sgGo(ds); return true;
  }
  return false;
}
