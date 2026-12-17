'use strict';
/* Medida — historial (día/semana/mes), módulo «¿Qué puedo mejorar?» y biblioteca educativa.
   Todo se calcula en el móvil a partir de lo apuntado. Es material educativo, no consejo médico. */
const dm = d => new Date(d+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'short'});
let HR = {r:'sem', d:null};
function dayStats(d){
  const D=getDay(d), m=D.m||[], a=D.a||[];
  return {d, n:m.length, k:sum(m.map(eK)), p:sum(m.map(eP)), h:sum(m.map(eH)), f:sum(m.map(eF)), inc:m.some(eInc),
          min:sum(a.map(x=>x.min)), kn:sum(a.map(x=>actOf(x).n)), steps:D.p||0, ns:a.length};
}
function lastDays(n){ const out=[]; for(let i=n-1;i>=0;i--) out.push(ymd(addDays(new Date(),-i))); return out; }
/* Barras con el objetivo DE CADA FECHA (marca por columna), no el objetivo actual aplicado a todo el periodo.
   mode 'kcal': ámbar si supera su objetivo · 'plain': solo marca · cols con datos parciales: rayadas. */
function barsHtml(vals,labels,goals,color,mode,partial){
  const sc=Math.max(...vals,...goals.map(g=>g*1.1),1);
  return `<div class="mb">${vals.map((v,i)=>{
    const g=goals[i]||0, over=mode==='kcal'&&g>0&&v>g, part=partial&&partial[i];
    return `<div class="mc"><div class="bw"><div class="mbb ${v===0?'no':''} ${over?'hi':''} ${part?'part':''}" style="height:${v===0?3:v/sc*100}%;${v&&!over?'background:'+color:''}"></div>${g>0?`<div class="gm" style="bottom:${(g/sc*100).toFixed(1)}%"></div>`:''}</div><small>${labels[i]}</small></div>`;}).join('')}</div>`;
}
function avgLine(S_){
  const L=S_.filter(x=>x.n>0); if(!L.length) return 'Aún no hay comidas apuntadas en este periodo.';
  const av=k=>fmt(sum(L.map(x=>x[k]))/L.length);
  return `Media de los ${L.length} ${L.length===1?'día apuntado':'días apuntados'}: <b>${av('k')}</b> kcal · P ${av('p')} g · HC ${av('h')} g · G ${av('f')} g${L.some(x=>x.inc)?' <i>(proteína/grasa pueden estar infravaloradas por registros incompletos)</i>':''}.`;
}
const MET_ = [
  {k:'k', t:'Comida (kcal por día)', color:'#183D32', g:'kcal', mode:'kcal', unit:'kcal'},
  {k:'p', t:'Proteínas (g por día)', color:'#5E86A8', g:'p', unit:'g', part:true},
  {k:'h', t:'Hidratos (g por día)', color:'#D9A441', g:'hc', unit:'g'},
  {k:'f', t:'Grasas (g por día)', color:'#C58B68', g:'f', unit:'g', part:true},
  {k:'min', t:'Ejercicio: minutos por día', color:'#668575', g:null, unit:'min', act:true},
  {k:'kn', t:'Calorías del ejercicio (por día)', color:'#668575', g:'act', unit:'kcal', act:true},
  {k:'steps', t:'Pasos (por día)', color:'#668575', g:null, gs:true, unit:'pasos', act:true}
];
function complianceHtml(days,st){
  const today=ymd(), rows=[];
  const defs=[['k','Ingesta','kcal',x=>x.n>0],['p','Proteínas','p',x=>x.n>0&&!x.inc],['h','Hidratos','hc',x=>x.n>0],['f','Grasas','f',x=>x.n>0&&!x.inc],['kn','Gasto neto','act',x=>x.n>0||x.ns>0||x.steps>0]];
  defs.forEach(([k,label,gk,ok])=>{
    let N=0,reached=0,over=0,skippedInc=0,anyGoal=false;
    st.forEach((x,i)=>{ if(days[i]>today) return; const g=goalFor(days[i])[gk]; if(!(g>0)) return; anyGoal=true;
      if(!ok(x)){ if((k==='p'||k==='f')&&x.n>0&&x.inc) skippedInc++; return; }
      N++; if(x[k]>=g) reached++; if(x[k]>g) over++; });
    if(!anyGoal) return;
    rows.push(`<div class="cat"><b style="width:auto;flex:1;font-weight:500">${label}</b><em style="width:auto;text-align:right">${N?`alcanzado o superado en ${reached} de ${N} días${over?` (superado ${over})`:''}`:'sin días con datos'}${skippedInc?` · ${skippedInc} ${skippedInc===1?'día excluido':'días excluidos'} por datos incompletos`:''}</em></div>`);
  });
  if(!rows.length) return '<div class="mut">Aún no tienes objetivos: ponlos en Ajustes para ver cómo vas.</div>';
  return rows.join('')+'<div class="mut">Cada día se compara con el objetivo que tenías en esa fecha. Los días sin comidas apuntadas no cuentan.</div>';
}
function histCard(){
  if(!HR.d) HR.d=ymd();
  const pills=[['dia','Día'],['sem','Semana'],['30d','Últimos 30 días']].map(([k,l])=>`<button class="${HR.r===k?'on':''}" data-act="hrange" data-v="${k}">${l}</button>`).join('');
  let body='';
  if(HR.r==='dia'){
    const st=dayStats(HR.d), D=getDay(HR.d), g=goalFor(HR.d);
    const foods=(D.m||[]).map(e=>`<div class="cat"><b style="width:auto;flex:1;font-weight:500">${esc(e.emoji||'')} ${esc(e.name)}${e.mult!==1?' ×'+e.mult:''}</b><em style="width:auto">${fmt(eK(e))} kcal</em></div>`).join('');
    const acts=(D.a||[]).map(x=>`<div class="cat"><b style="width:auto;flex:1;font-weight:500">${esc(x.e||'')} ${esc(x.n)} · ${x.min} min</b><em style="width:auto">${x.met>0?'≈'+fmt(actOf(x).n)+' kcal':'sin estimar'}</em></div>`).join('');
    const pc=(v,go)=>go>0?` <small>(${Math.round(v/go*100)} %)</small>`:'';
    body=`<label>Fecha<input id="hd" type="date" value="${HR.d}" max="${ymd()}"></label>
      <div class="sum" style="margin-top:10px"><div><b>${fmt(st.k)}</b><small>kcal${g.kcal>0?' de '+fmt(g.kcal):''}</small></div><div><b>${fR(st.p)}</b><small>g prot.${st.inc?' *':''}</small></div><div><b>${fR(st.h)}</b><small>g HC</small></div><div><b>${fR(st.f)}</b><small>g grasa${st.inc?' *':''}</small></div></div>
      ${st.inc?'<div class="mut">* Datos parciales: algún registro no tiene proteína o grasa.</div>':''}
      <div class="mut">Objetivo de ese día: ${g.kcal>0?fmt(g.kcal)+' kcal':'«Sin objetivo configurado»'}${g.p>0?' · P '+fmt(g.p)+' g':''}${g.hc>0?' · HC '+fmt(g.hc)+' g':''}${g.f>0?' · G '+fmt(g.f)+' g':''}. Actividad: ${fmt(st.min)} min · ≈ ${fmt(st.kn)} kcal netas${st.steps?' · '+fmt(st.steps)+' pasos':''}. Para editar o borrar registros, hazlo desde Hoy (solo el día actual).</div>
      <div style="margin-top:8px">${foods||'<div class="empty">Sin comidas ese día.</div>'}${acts}</div>`;
  } else {
    const n=HR.r==='sem'?7:30, days=HR.r==='sem'?weekDays().map(x=>ymd(x)):lastDays(30), st=days.map(dayStats);
    const lab=days.map((d,i)=>HR.r==='sem'?'LMXJVSD'[i]:((i%5===0||i===days.length-1)?d.slice(8):''));
    const mins=sum(st.map(x=>x.min)), actD=st.filter(x=>x.min>0||x.steps>=S.set.pasos).length;
    const G=curGoal(), wm=G.wmin>0&&HR.r==='sem'?`<div class="mut">Minutos de actividad esta semana: <b>${fmt(mins)}</b> de ${fmt(G.wmin)} (${Math.round(mins/G.wmin*100)} %).</div>`:'';
    const charts=MET_.map(m=>{
      const vals=st.map(x=>x[m.k]), goals=m.g?days.map(d=>+goalFor(d)[m.g]||0):(m.gs?days.map(()=>+S.set.pasos||0):days.map(()=>0)), part=m.part?st.map(x=>x.n>0&&x.inc):null;
      const L=st.filter(x=>x.n>0&&!(m.part&&x.inc)), anyPart=m.part&&st.some(x=>x.n>0&&x.inc);
      const avg = m.gs ? (vals.filter(v=>v>0).length?`Media de los días con pasos: <b>${stepsNum(sum(vals)/vals.filter(v=>v>0).length)}</b>.`:'Aún no hay pasos registrados.') : m.act ? `Total: ${fmt(sum(vals))} ${m.unit}.` : (L.length?`Media de ${L.length} ${L.length===1?'día':'días'} con datos completos: <b>${fmt(sum(L.map(x=>x[m.k]))/L.length)}</b> ${m.unit}.`:'Sin días con datos completos.');
      return `<h2 style="margin-top:14px">${m.t}</h2>${barsHtml(vals,lab,goals,m.color,m.mode||'plain',part)}<div class="mut">${goals.some(g=>g>0)?'La línea marca el objetivo de ese día. ':'Aún sin objetivo. '}${anyPart?'Rayado = datos parciales (faltan proteína o grasa en algún registro). ':''}${avg}</div>`;
    }).join('');
    const rng=`<div class="mut">${HR.r==='sem'?'Semana (lunes a domingo)':'Últimos 30 días'}: del ${dm(days[0])} al ${dm(days[days.length-1])}. Totales, medias y gráficas usan este mismo intervalo.</div>`;
    body=rng+`<h2 style="margin-top:6px">Cumplimiento de objetivos</h2>${complianceHtml(days,st)}${wm}
      <div class="mut" style="margin-top:6px">${actD} de ${n} días con actividad en el periodo.</div>${charts}`;
  }
  return `<div class="card"><h2>Historial</h2><div class="pills sm">${pills}</div>${body}</div>`;
}
/* ¿Qué puedo mejorar? — solo con datos suficientes; lenguaje descriptivo, sin culpa */
function mejorasCard(){
  const days=lastDays(14), st=days.map(dayStats), L=st.filter(x=>x.n>0), C=L.filter(x=>!x.inc), Pp=L.filter(x=>x.inc);
  const lvl = L.length<5 ? ['insuficientes','Datos insuficientes'] : (C.length>=5 ? ['completos','Datos completos'] : ['parciales','Datos parciales']);
  const head=`<h2>¿Qué puedo mejorar? <span class="lvl ${lvl[0]}">${lvl[1]}</span></h2>`;
  if(L.length<5) return `<div class="card">${head}<p class="mut" style="margin:0">Hacen falta al menos 5 días con comidas apuntadas en las últimas 2 semanas para decir algo útil: un día aislado no basta. Llevas ${L.length}. Cuantos más días apuntes, más fiable será.</p></div>`;
  const ct={}, sl={}; let tot=0;
  days.forEach(d=>(getDay(d).m||[]).forEach(e=>{ e.parts.forEach(p=>{const v=p.k*e.mult; ct[p.c||'resto']=(ct[p.c||'resto']||0)+v; tot+=v;}); sl[e.slot]=(sl[e.slot]||0)+eK(e); }));
  const items=[];
  const sh=k=>tot>0?Math.round((ct[k]||0)/tot*100):0;
  const cand=['aceite','azucar','beb'].map(k=>[k,sh(k)]).sort((a,b)=>b[1]-a[1]);
  if(cand[0][1]>0) items.push(`De las kcal que has apuntado, ${cand[0][0]==='aceite'?'las grasas y aceites':cand[0][0]==='azucar'?'el azúcar y los dulces':'las bebidas'} suponen el <b>${cand[0][1]} %</b> (grasas y aceites ${sh('aceite')} %, azúcar y dulces ${sh('azucar')} %, bebidas ${sh('beb')} %). ${TIPS[cand[0][0]]}`);
  const sk=Object.entries(sl).sort((a,b)=>b[1]-a[1])[0];
  if(sk) items.push(`El momento del día que más suma es <b>${slotOf(sk[0]).n.toLowerCase()}</b> (${Math.round(sk[1]/sum(Object.values(sl))*100)} % de las kcal apuntadas). Si quieres cambiar algo, un cambio pequeño y repetido pesa más que uno grande y puntual.`);
  const withG=L.filter(x=>goalFor(x.d).kcal>0), over=withG.filter(x=>x.k>goalFor(x.d).kcal).length;
  if(withG.length>=5) items.push(`En ${over} de ${withG.length} días con comidas quedaste por encima de tu objetivo de ingesta de ese día. ${over?'Mira en esos días qué comida concreta sumó más; suele ser una o dos.':'Lo importante es que sea sostenible.'}`);
  if(C.length>=5){ const av=k=>sum(C.map(x=>x[k]))/C.length;
    items.push(`Media de ${C.length} días con datos completos: ${fmt(av('p'))} g de proteína, ${fmt(av('h'))} g de hidratos y ${fmt(av('f'))} g de grasa al día.`); }
  else items.push(`Proteína y grasa no se pueden valorar todavía: ${Pp.length} de ${L.length} días tienen algún registro sin esos datos (registros antiguos, medidas manuales o alimentos propios sin macros). Con 5 días completos podré decirte algo.`);
  const act=st.filter(x=>x.min>0||x.steps>=S.set.pasos).length;
  items.push(`Has tenido actividad registrada (o pasos suficientes) en ${act} de los últimos 14 días. La constancia importa más que la intensidad de un día suelto.`);
  return `<div class="card">${head}${items.map(t=>`<div class="hint">💡 ${t}</div>`).join('')}
    <p class="note" style="margin:8px 0 0"><b>Qué no puedo valorar:</b> fibra, grasas saturadas y azúcares. NutriBalance no tiene esos datos para la mayoría de alimentos, así que no digo si tu consumo es alto o bajo. Resumen basado en ${L.length} días con comidas (${C.length} completos, ${Pp.length} parciales). Es educativo, no un diagnóstico: coméntalo con tu médico o dietista.</p></div>`;
}
const LIB = [
 ['El aceite: medirlo cambia mucho','Una cucharada sopera son unos 14 g y unas 124 kcal; el aceite de oliva tiene unos 884 kcal/100 g (USDA). Echarlo “a ojo” suele ser el exceso escondido más habitual.'],
 ['Qué es una ración de hidratos (HC)','En España, 1 ración de HC equivale a 10 g de hidratos de carbono (p. ej. unos 20 g de pan o 10 g de azúcar). Es el sistema que usan las personas con diabetes para medir; aquí te sirve para comparar alimentos. Puedes cambiar los gramos en Ajustes.'],
 ['Qué es un MET','Un MET es lo que gasta el cuerpo en reposo. Una actividad de 5 MET gasta unas 5 veces eso. NutriBalance usa los valores del Compendio de Actividad Física 2024 y la fórmula kcal/min = MET × 3,5 × peso / 200.'],
 ['kcal netas y brutas','Bruto incluye lo que gastarías igualmente en reposo durante la actividad; neto lo resta. NutriBalance muestra el neto como cifra principal para no contar dos veces el gasto de reposo. Siempre es una estimación.'],
 ['% del objetivo y % de la energía no son lo mismo','“Proteína al 80 %” significa que llevas el 80 % de tu objetivo en gramos. “Proteína 20 % de la energía” es qué parte de las kcal comidas viene de la proteína (4 kcal/g; HC 4; grasa 9).'],
 ['Qué no hace esta app','No sustituye a un médico o dietista, no calcula dietas y sus valores de alimentos son típicos y redondeados. Los pasos cuentan para la constancia pero no se convierten en kcal. Úsala para aprender qué suma cada cosa, sin culpa.']
];
function libCard(){ return `<div class="card"><h2>Aprender</h2>${LIB.map(([t,x])=>`<details class="lib"><summary>${t}</summary><p>${x}</p></details>`).join('')}</div>`; }
function insightsAct(a,ds){
  if(a==='hrange'){ HR.r=ds.v; render(); }
  else if(a==='wipe'){
    if(!confirm('Se borrarán TODOS los datos de NutriBalance de este móvil (comidas, platos, actividad, objetivos, caché). Esto no se puede deshacer. ¿Seguro? Puedes exportar antes una copia.')) return;
    try{ Object.keys(localStorage).filter(k=>k.indexOf(KEY)===0).forEach(k=>localStorage.removeItem(k)); }catch(e){}
    try{ indexedDB.deleteDatabase('medida_cache'); indexedDB.deleteDatabase('medida_data'); }catch(e){}
    S=load(); save(); closeSheet(); render(); toast('Datos borrados');
  }
}
document.addEventListener('change',e=>{ const t=e.target; if(t.id==='hd'&&t.value&&t.value<=ymd()){ HR.d=t.value; render(); } });
