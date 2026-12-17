'use strict';
/* Medida — app de aprendizaje de porciones. Todo se guarda en el móvil (localStorage). Depende de data.js */
const KEY = 'medida_v1';
const SLOTS = [
  {id:'des', n:'Desayuno',     c:'#e0a93b'},
  {id:'ent', n:'Media mañana', c:'#8fb996'},
  {id:'com', n:'Comida',       c:'#2f7d6d'},
  {id:'mer', n:'Merienda',     c:'#6e9bc0'},
  {id:'cen', n:'Cena',         c:'#7b6aa6'}
];
const CATS = {
  aceite:['Aceite y grasas','#9aa7a2'],
  azucar:['Azúcar y dulces','#9aa7a2'],
  pan:['Pan, pasta, arroz','#9aa7a2'],
  beb:['Bebidas','#9aa7a2'],
  resto:['Resto','#9aa7a2']
};
const TYPES = [['fav','★ Favoritos'],['des','Desayuno'],['cuch','Cuchara'],['arr','Arroz y pasta'],['carn','Carne'],['pes','Pescado'],['ver','Verdura y huevo'],['tap','Tapas'],['pos','Fruta y postre'],['mios','Mis platos']];
const TIPS = {
  aceite:'Una cucharada sopera de aceite son unos 14 g, casi 125 kcal. Medirla en lugar de echarla a ojo es el cambio más barato de la cocina.',
  azucar:'Un sobre de azúcar son unas 20 kcal: poco, pero se repite varias veces al día.',
  pan:'El pan, el arroz y la pasta suman rápido. Una rebanada de pan son unas 80 kcal.',
  beb:'Las bebidas suman casi sin notarse: caña, refresco o zumo cuentan como comida.',
  resto:'Aquí está el grueso de los platos de verdad. Mira cuáles pesan más a lo largo de la semana.'
};
/* Medidas sueltas: kcal, HC, proteína y grasa son estimaciones propias (no verificadas contra tablas). */
function mk(n,e,k,c,h,p,f){return {id:'m_'+n, name:n, emoji:e, r:1, parts:[{n:n,k:k,c:c,man:1,h:h||0,p:p||0,f:f||0}]};}
const MEASURES = [
  mk('Aceite: cucharadita','🫒',40,'aceite',0,0,4.5),
  mk('Aceite: cucharada sopera','🫒',120,'aceite',0,0,13.5),
  mk('Aceite: chorreón','🫒',180,'aceite',0,0,20),
  mk('Azúcar: sobre','🍬',20,'azucar',5,0,0),
  mk('Azúcar: cucharada','🍬',40,'azucar',12,0,0),
  mk('Pan: rebanada','🍞',70,'pan',15,2.5,0.8),
  mk('Caña de cerveza','🍺',85,'beb',7,1.5,0),
  mk('Copa de vino','🍷',85,'beb',0,0.1,0),
  mk('Refresco (lata)','🥤',140,'beb',35,0,0),
  mk('Vaso de zumo','🧃',90,'beb',21,1.4,0.4),
  mk('Galleta María','🍪',25,'pan',4,0.5,0.8),
  mk('Puñado de frutos secos','🥜',170,'resto',2,5,15)
];

/* ---------- estado ---------- */
function mkParts(list){return list.map(([id,g])=>{const i=ING[id];return {ing:id,n:i.n,q:g,u:i.liq?'ml':'g',c:i.c};});}
function catalog(){return CATALOG.map(([name,emoji,t,list],j)=>({id:'c'+j,name,emoji,t,ej:1,r:1,parts:mkParts(list)}));}
const TODAY0 = '2000-01-01';
function migrate(s){
  if(s.v===1){
    s.dishes=(s.dishes||[]).filter(d=>!d.ej).map(d=>({...d,r:1,t:'',parts:d.parts.map(p=>p.ing?p:{n:p.n,k:p.k,c:p.c,man:1})}));
    s.dishes=catalog().concat(s.dishes); s.v=2;
  }
  if(!s.cust) s.cust=[];
  if(!(+s.set.hc>0)) s.set.hc=10;
  if(s.v===2){
    /* v2 → v3: objetivos con historial, actividades con MET, favoritos. Los registros antiguos de natación/gimnasio
       se conservan como actividad SIN kcal (no se conocía intensidad ni peso). */
    s.goals=[{from:TODAY0,kcal:(+s.set.tope>0?+s.set.tope:null),p:null,hc:null,f:null,act:null,src:'previo'}];
    Object.keys(s.log||{}).forEach(d=>{
      const D=s.log[d]; D.a=D.a||[];
      (D.sw||[]).forEach(x=>D.a.push({id:uid(),n:'Natación (registro antiguo)',e:'🏊',min:x.min,met:null,kg:null,ts:d+'T12:00',legacy:1}));
      (D.gy||[]).forEach(x=>D.a.push({id:uid(),n:'Gimnasio (registro antiguo)',e:'🏋️',min:x.min,met:null,kg:null,ts:d+'T12:00',nota:x.nota||'',legacy:1}));
      delete D.sw; delete D.gy;
    });
    s.favA=[]; s.actCust=[]; s.v=3;
  }
  if(!s.goals) s.goals=[{from:TODAY0,kcal:null,p:null,hc:null,f:null,act:null,src:'previo'}];
  if(!s.favA) s.favA=[]; if(!s.actCust) s.actCust=[];
  return s;
}
let S = load();
function load(){
  try{
    const raw=localStorage.getItem(KEY), s=JSON.parse(raw);
    if(s && s.v>=1 && s.v<=3){
      if(s.v<3){ try{localStorage.setItem(KEY+'_copia_v'+s.v, raw);}catch(e){} }  /* copia de seguridad antes de migrar */
      return migrate(s);
    }
  }catch(e){ try{ const rw=localStorage.getItem(KEY); if(rw) localStorage.setItem(KEY+'_corrupto',rw); }catch(x){} }
  return {v:3, set:{tope:2000, pasos:6000, min:20, hc:10}, goals:[{from:TODAY0,kcal:2000,p:null,hc:null,f:null,act:null,src:'general'}], dishes:catalog(), log:{}, body:[], cust:[], favA:[], actCust:[]};
}
function save(){
  try{localStorage.setItem(KEY, JSON.stringify(S));}
  catch(e){toast('No se pudo guardar: almacenamiento lleno');}
  if(typeof mirrorSave==='function') mirrorSave();
}

/* ---------- utilidades ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sum = a => a.reduce((x,y)=>x+(+y||0),0);
const fmt = n => Math.round(n).toLocaleString('es-ES');
const rr = n => Math.round(n*10)/10;
const norm = s => String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
function ymd(d){d=d||new Date();const p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());}
function addDays(d,n){const x=new Date(d);x.setDate(x.getDate()+n);return x;}
function getDay(d){return S.log[d] || {m:[],p:0,a:[]};}
function ensureDay(d){if(!S.log[d]) S.log[d]={m:[],p:0,a:[]}; if(!S.log[d].a) S.log[d].a=[]; return S.log[d];}
const slotOf = id => SLOTS.find(s=>s.id===id) || SLOTS[0];
const slotIdx = id => Math.max(0, SLOTS.findIndex(s=>s.id===id));
/* kcal de un ingrediente de plato */
function ingOf(p){return ING[p.ing] || S.cust.find(x=>x.id===p.ing) || null;}
function gramsOf(p){
  if(!(p.q>0)) return 0;
  if(p.u===HCU){const i=ingOf(p); return (i&&i.h>0) ? p.q*hcR()*100/i.h : 0;}
  if(!p.u || p.u==='g' || p.u==='ml') return +p.q;
  const i=ingOf(p), u=i&&i.u&&i.u.find(x=>x[0]===p.u);
  return u ? p.q*u[1] : +p.q;
}
function pk(p){if(p.man) return +p.k||0; const i=ingOf(p); return gramsOf(p)*(i?i.k:0)/100;}
const HCU = 'ración HC';
const hcR = () => (+S.set.hc>0 ? +S.set.hc : 10);
const fR = n => (Math.round(n*10)/10).toLocaleString('es-ES');
function ph(p){ if(p.man) return +p.h||0; const i=ingOf(p); return (i&&i.h>0) ? gramsOf(p)*i.h/100 : 0; }
const dH = d => sum(d.parts.map(ph))/Math.max(1,+d.r||1);
const eH = e => sum(e.parts.map(p=>p.h))*e.mult;
const catOf = p => (ingOf(p)&&ingOf(p).c) || p.c || 'resto';
const dK = d => sum(d.parts.map(pk))/Math.max(1,+d.r||1);
const eK = e => sum(e.parts.map(p=>p.k))*e.mult;
function dayTotal(d){return sum(getDay(d).m.map(eK));}
function autoSlot(){const h=new Date().getHours(); return h<11?'des':h<13?'ent':h<17?'com':h<19?'mer':'cen';}
function isActive(d){const D=getDay(d); return D.p>=S.set.pasos || sum((D.a||[]).map(x=>x.min))>=S.set.min;}
function streak(){
  let d=new Date(); if(!isActive(ymd(d))) d=addDays(d,-1);
  let n=0; while(isActive(ymd(d))){n++; d=addDays(d,-1); if(n>3650) break;}
  return n;
}
function weekDays(){
  const t=new Date(); const dow=(t.getDay()+6)%7; const mon=addDays(t,-dow);
  return Array.from({length:7},(_,i)=>addDays(mon,i));
}
let toastT;
function toast(m){const t=$('#toast'); t.textContent=m; t.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('on'),2200);}

/* ---------- rejilla de platos con buscador y filtros ---------- */
const PF = {q:'', t:''};
function filt(list,f){
  const q=norm(f.q).trim();
  return list.filter(d=>(!f.t || (f.t==='mios' ? !d.ej : f.t==='fav' ? d.fav : d.t===f.t)) && (!q || norm(d.name).includes(q)));
}
function gridHtml(list,f,act){
  const L=filt(list,f).sort((a,b)=>a.name.localeCompare(b.name,'es'));
  if(!L.length) return '<div class="empty">Ningún plato coincide. Prueba otra palabra o crea uno nuevo.</div>';
  return '<div class="grid">'+L.map(d=>`<button class="dish" data-act="${act}" data-id="${d.id}">${d.photo?`<img src="${d.photo}" alt="">`:`<div class="em">${esc(d.emoji||'🍽️')}</div>`}<b>${d.fav?'★ ':''}${esc(d.name)}</b><span>${fmt(dK(d))} kcal · ${fR(dH(d)/hcR())} R HC${d.ej?' · orientativo':''}</span></button>`).join('')+'</div>';
}
function chipsHtml(f,act){
  return '<div class="pills sm">'+[['','Todos']].concat(TYPES).map(([k,l])=>`<button class="${f.t===k?'on':''}" data-act="${act}" data-v="${k}">${l}</button>`).join('')+'</div>';
}

/* ---------- vistas ---------- */
let TAB='hoy';
function render(){
  $('#fecha').textContent = new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'});
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on', b.dataset.v===TAB));
  const v = {hoy:vHoy, platos:vPlatos, act:vAct, sem:vSem}[TAB];
  $('#main').innerHTML = v();
  if(TAB==='hoy') animateRings();
  const fab = document.querySelector('.fab'); if(fab) fab.remove();
  if(TAB==='hoy'){document.body.insertAdjacentHTML('beforeend','<button class="fab" data-act="add">+ Añadir</button>');}
}

/* ---------- objetivos (con historial), macros y actividad ---------- */
function goalFor(d){
  let g=null; (S.goals||[]).slice().sort((a,b)=>a.from<b.from?-1:1).forEach(x=>{ if(x.from<=d) g=x; });
  return g||{kcal:null,p:null,hc:null,f:null,act:null,src:'previo'};
}
const curGoal = () => goalFor(ymd());
const SRC = {general:'objetivo general',personal:'objetivo personal',profesional:'indicado por profesional',previo:'anterior (sin origen indicado)'};
const pp = p => { if(p.man) return p.p==null?null:+p.p; const i=ingOf(p); return (i&&i.p!=null)?gramsOf(p)*i.p/100:null; };
const pf = p => { if(p.man) return p.f==null?null:+p.f; const i=ingOf(p); return (i&&i.f!=null)?gramsOf(p)*i.f/100:null; };
const eP = e => sum(e.parts.map(p=>p.p))*e.mult;
const eF = e => sum(e.parts.map(p=>p.f))*e.mult;
const eInc = e => e.parts.some(p=>p.p==null||p.f==null);
const actOf = x => x.met>0 ? actKcal(x.met,x.kg,x.min) : {g:0,n:0};
const allActs = () => ACT.concat(S.actCust||[]);
const dayActs = d => getDay(d).a||[];

/* anillos SVG */
const RC = 2*Math.PI*46;
let RP = {in:0, ac:0};
function ringSvg(key,pct,color,has,label){
  const to = has ? Math.min(1,Math.max(0,pct/100)) : 0, prev = RP[key]||0;
  return `<svg class="ring" viewBox="0 0 120 120" role="img" aria-label="${esc(label)}"><circle class="rg-bg" cx="60" cy="60" r="46"/>
    <circle class="rg-fill" data-key="${key}" data-to="${to}" cx="60" cy="60" r="46" stroke="${color}" stroke-dasharray="${RC.toFixed(2)}" style="stroke-dashoffset:${(RC*(1-prev)).toFixed(2)}" transform="rotate(-90 60 60)"/>
    <text x="60" y="66" text-anchor="middle" class="rg-t">${has?Math.round(pct)+'%':'—'}</text></svg>`;
}
function animateRings(){
  const els=document.querySelectorAll('.rg-fill'); if(!els.length) return;
  requestAnimationFrame(()=>requestAnimationFrame(()=>els.forEach(el=>{
    const to=+el.dataset.to; el.style.strokeDashoffset=(RC*(1-to)).toFixed(2); RP[el.dataset.key]=to;
  })));
}
function macroRow(label,color,g,goal,inc){
  const has=goal>0, pct=has?g/goal*100:0;
  const badge = !has ? '<span class="mf">Sin objetivo configurado</span>'
    : g>=goal ? `<span class="mf ok">✓ Alcanzado${g>goal?' · superado en '+fR(g-goal)+' g':''}</span>`
    : `<span class="mf">Faltan ${fR(goal-g)} g</span>`;
  return `<div class="mac"><div class="mh"><b>${label}</b><span>${fR(g)} g${has?` de ${fR(goal)} g · <b>${Math.round(pct)}%</b>`:''}</span></div>
    <div class="tr"><i style="width:${has?Math.min(100,pct):0}%;background:${color}"></i></div>${badge}</div>`;
}

function vHoy(){
  const d=ymd(), D=getDay(d), G=goalFor(d);
  const ents=D.m.slice().sort((a,b)=>slotIdx(a.slot)-slotIdx(b.slot)||a.t-b.t);
  const tot=sum(ents.map(eK)), hcTot=sum(ents.map(eH)), pTot=sum(ents.map(eP)), fTot=sum(ents.map(eF));
  const inc=ents.some(eInc);
  const acts=dayActs(d).slice().sort((a,b)=>(a.ts||'')<(b.ts||'')?-1:1);
  const kn=sum(acts.map(x=>actOf(x).n)), kg_=sum(acts.map(x=>actOf(x).g)), mins=sum(acts.map(x=>x.min));
  const hasI=G.kcal>0, hasA=G.act>0;
  const pI=hasI?tot/G.kcal*100:0, pA=hasA?kn/G.act*100:0;
  const rem = hasI ? (tot<=G.kcal ? `Quedan <b>${fmt(G.kcal-tot)}</b> kcal` : `Por encima en <b>${fmt(tot-G.kcal)}</b> kcal`) : '';
  const remA = hasA ? (kn<=G.act ? `Faltan <b>${fmt(G.act-kn)}</b> kcal` : `Superado en <b>${fmt(kn-G.act)}</b> kcal`) : '';
  const cfg = '<button class="btn small ghost" data-act="settings">Configurar</button>';
  const ringI = `<div class="rcard">${ringSvg('in',pI,'#3f9d5a',hasI,'Ingesta: '+Math.round(pI)+' por ciento del objetivo')}
    <h3>Ingesta</h3><div class="rn"><b>${fmt(tot)}</b> kcal</div>
    ${hasI?`<div class="rs">Objetivo ${fmt(G.kcal)} kcal</div><div class="rs">${rem}</div>`:`<div class="rs">«Sin objetivo configurado»</div>${cfg}`}</div>`;
  const ringA = `<div class="rcard">${ringSvg('ac',pA,'#2f7fd0',hasA,'Actividad: '+Math.round(pA)+' por ciento del objetivo')}
    <h3>Actividad</h3><div class="rn"><b>${fmt(kn)}</b> kcal netas</div>
    ${hasA?`<div class="rs">Objetivo ${fmt(G.act)} kcal</div><div class="rs">${remA}</div>`:`<div class="rs">«Sin objetivo configurado»</div>${cfg}`}</div>`;
  const E=4*pTot+4*hcTot+9*fTot, sh=x=>E>0?Math.round(x/E*100):0;
  const energy = E>0 ? `<div class="en"><div class="stk"><i style="width:${4*pTot/E*100}%;background:#2f7fd0"></i><i style="width:${4*hcTot/E*100}%;background:#e8912d"></i><i style="width:${9*fTot/E*100}%;background:#3f9d5a"></i></div>
    <div class="mut">${inc?'(parcial: faltan datos de proteína/grasa) ':''}Reparto de la energía de los macros: P ${sh(4*pTot)}% · HC ${sh(4*hcTot)}% · G ${sh(9*fTot)}%. <i>Es la composición de lo comido, no el % del objetivo; no incluye alcohol ni fibra.</i></div></div>` : '';
  const macros = `<div class="card"><h2>Macronutrientes de hoy</h2>
    ${macroRow('Proteínas','#2f7fd0',pTot,G.p,inc)}${macroRow('Hidratos de carbono','#e8912d',hcTot,G.hc,inc)}${macroRow('Grasas','#3f9d5a',fTot,G.f,inc)}
    <div class="mut" style="margin-top:6px">${fR(hcTot/hcR())} raciones de HC</div>${energy}
    ${inc?'<div class="hint warm">Algunos registros (antiguos, medidas manuales o ingredientes propios) no tienen proteína o grasa: esos totales pueden estar por debajo de lo real.</div>':''}
    ${(G.p>0||G.hc>0||G.f>0)?'':'<div class="mut" style="margin-top:6px">Los objetivos de macros no están configurados (⚙︎ Ajustes).</div>'}</div>`;
  /* barra clásica por comidas y categorías, plegada */
  const scale=Math.max(G.kcal||0,tot,1), tp=(G.kcal||0)/scale*100;
  const segs=ents.map(e=>`<i style="width:${eK(e)/scale*100}%;background:${slotOf(e.slot).c}"></i>`).join('');
  const legend=SLOTS.map(s=>{const k=sum(ents.filter(e=>e.slot===s.id).map(eK)); return k?`<span><span class="dot" style="background:${s.c}"></span>${s.n} ${fmt(k)}</span>`:'';}).join('');
  const ct={}; ents.forEach(e=>e.parts.forEach(p=>{ct[p.c||'resto']=(ct[p.c||'resto']||0)+p.k*e.mult;}));
  const cats=Object.entries(ct).sort((a,b)=>b[1]-a[1]);
  const catHtml=cats.map(([k,v])=>`<div class="cat"><b>${CATS[k]?CATS[k][0]:k}</b><div class="tr"><i style="width:${v/tot*100}%;background:${CATS[k]?CATS[k][1]:'#999'}"></i></div><em>${fmt(v)}</em></div>`).join('');
  const tip = cats.length ? `<div class="hint">💡 ${TIPS[cats[0][0]]||''}</div>` : '';
  const detail = tot ? `<details class="card"><summary>Qué ha sumado más hoy y reparto por comidas</summary>
    <div class="bar">${segs}${G.kcal>0?`<div class="tope" style="left:calc(${tp}% - 1.5px)"></div>`:''}</div><div class="legend">${legend}</div>
    <div style="margin-top:10px">${catHtml}</div>${tip}</details>` : '';
  /* registro del día */
  const foodList=SLOTS.map(s=>{
    const es=ents.filter(e=>e.slot===s.id); if(!es.length) return '';
    return `<div class="slot"><span><span class="dot" style="background:${s.c}"></span>${s.n}</span><span>${fmt(sum(es.map(eK)))} kcal · ${fR(sum(es.map(eH))/hcR())} R</span></div>`+
    es.map(e=>`<div class="ent"><div class="em">${esc(e.emoji||'🍽️')}</div><div class="tx">${esc(e.name)}${e.mult!==1?' ×'+e.mult:''}<small>P ${eInc(e)&&!e.parts.some(p=>p.p!=null)?'—':fR(eP(e))} g · HC ${fR(eH(e))} g · G ${eInc(e)&&!e.parts.some(p=>p.f!=null)?'—':fR(eF(e))} g</small></div><div class="k">${fmt(eK(e))}</div><button class="x" data-act="editEntry" data-id="${e.id}" aria-label="Editar">✎</button><button class="x" data-act="delEntry" data-id="${e.id}" aria-label="Quitar">✕</button></div>`).join('');
  }).join('');
  const actList=acts.map(x=>actRow(x,d)).join('');
  return `<div class="rings">${ringI}${ringA}</div>
  <p class="note" style="margin:0 2px 6px">Son dos objetivos independientes: la actividad no se resta de la ingesta ni se suma a ella.</p>
  ${macros}${detail}
  <div class="card"><h2>Comidas de hoy</h2>${foodList||'<div class="empty">Toca “+ Añadir” cuando comas algo.</div>'}</div>
  <div class="card"><h2>Actividad de hoy</h2>${actList||'<div class="empty">Sin actividad apuntada hoy.</div>'}</div>
  <div class="card"><h2>Resumen de hoy</h2>
    <div class="sum"><div><b>${fmt(tot)}</b><small>kcal</small></div><div><b>${fR(pTot)}</b><small>g proteína</small></div><div><b>${fR(hcTot)}</b><small>g HC</small></div><div><b>${fR(fTot)}</b><small>g grasa</small></div></div>
    <div class="mut">${ents.length} ${ents.length===1?'registro':'registros'} de comida · ${fR(hcTot/hcR())} raciones de HC</div>
    <div class="sum" style="margin-top:12px"><div><b>${acts.length}</b><small>sesiones</small></div><div><b>${fmt(mins)}</b><small>min</small></div><div><b>${fmt(kn)}</b><small>kcal netas</small></div><div><b>${fmt(kg_)}</b><small>kcal brutas</small></div></div>
    <div class="mut">${D.p?fmt(D.p)+' pasos (los pasos no se convierten en kcal). ':''}Gasto estimado con MET; ver Actividad.</div></div>
  <p class="note">Cifras orientativas (valores típicos redondeados, sin verificar uno a uno). Medida sirve para aprender a ver lo que suma cada cosa, no para juzgar.</p>`;
}
function actRow(x,d){
  const k=actOf(x), est = x.met>0 ? `≈ ${fmt(k.n)} kcal netas` : 'sin estimar (registro antiguo)';
  const meta=[x.vl, x.dist>0?rr(x.dist)+' km':'', x.nota].filter(Boolean).map(esc).join(' · ');
  return `<div class="ent"><div class="em">${esc(x.e||'🏃')}</div><div class="tx">${esc(x.n)}<small>${x.min} min${meta?' · '+meta:''}${x.ts&&x.ts.length>10?' · '+x.ts.slice(11,16):''}</small><small><b>${est}</b></small></div><button class="x" data-act="repAct" data-id="${x.id}" data-d="${d}" aria-label="Repetir hoy">↻</button><button class="x" data-act="editAct" data-id="${x.id}" data-d="${d}" aria-label="Editar">✎</button><button class="x" data-act="delAct" data-id="${x.id}" data-d="${d}" aria-label="Quitar">✕</button></div>`;
}

function vPlatos(){
  return `<div class="card"><h2>Platos de casa</h2>
    <p class="mut" style="margin-top:0">Hay ${S.dishes.filter(d=>d.ej).length} platos típicos ya cargados, con una ración orientativa. Toca uno para ajustar ingredientes y cantidades a como lo hace tu madre, o crea el tuyo.</p>
    <button class="btn" data-act="newDish" style="width:100%">+ Añadir plato nuevo</button>
    <button class="btn ghost" data-act="openOnline" style="width:100%;margin-top:6px">🌐 Buscar alimento en Internet / crear uno propio</button>
    <input id="pq" class="search" type="search" placeholder="Buscar plato…" value="${esc(PF.q)}" autocomplete="off">
    ${chipsHtml(PF,'pchip')}
    <div id="pgrid">${gridHtml(S.dishes,PF,'editDish')}</div></div>`+eqCard();
}

function eqCard(){
  const ids=['pan','panint','arroz','arrozk','pasta','pastak','pata','lent','lentk','garb','avena','gall','cere','manz','plat','nara','uva','leche','yog','azuc','miel','zumo'];
  return `<div class="card"><h2>¿Cuánto es 1 ración de HC?</h2>
    <p class="mut" style="margin-top:0">1 ración = ${hcR()} g de hidratos de carbono. Estas cantidades de cada alimento aportan lo mismo (aproximado; “crudo” o “cocido” importa mucho):</p>`+
    ids.map(id=>{const i=ING[id]; return `<div class="cat"><b style="width:auto;flex:1;font-weight:500">${esc(i.n)}</b><em style="width:auto">${fmt(hcR()*100/i.h)} ${i.liq?'ml':'g'}</em></div>`;}).join('')+
    `<p class="note" style="margin:8px 0 0">Verduras de hoja, tomate, calabacín, carnes, pescados y huevos casi no aportan HC. El queso curado tampoco se cuenta.</p></div>`;
}
function vAct(){
  const d=ymd(), D=getDay(d), G=goalFor(d);
  const wd=weekDays(), todayS=ymd();
  const dots=wd.map(x=>{const k=ymd(x); const L='LMXJVSD'[(x.getDay()+6)%7]; return `<div><b class="${isActive(k)?'on':''} ${k===todayS?'today':''}">${isActive(k)?'✓':''}</b>${L}</div>`;}).join('');
  const nAct=wd.filter(x=>isActive(ymd(x))).length;
  const wl=wd.map(x=>getDay(ymd(x)));
  const pasosDias=wl.filter(x=>x.p>0);
  const pasosMed=pasosDias.length?sum(pasosDias.map(x=>x.p))/pasosDias.length:0;
  const st=streak();
  const wmins=sum(wl.map(x=>sum((x.a||[]).map(y=>y.min)))), wmG=G.wmin>0?`<div class="bar" style="height:12px"><i style="width:${Math.min(100,wmins/G.wmin*100)}%;background:#2f7fd0"></i></div><div class="mut">${fmt(wmins)} de ${fmt(G.wmin)} min esta semana (${Math.round(wmins/G.wmin*100)} %)</div>`:`<div class="mut">${fmt(wmins)} min de actividad esta semana · «Sin objetivo semanal configurado»</div>`;
  const acts=dayActs(d).slice().sort((a,b)=>(a.ts||'')<(b.ts||'')?-1:1);
  const quick=quickActs().map(a=>`<button class="qa" data-act="actPick" data-id="${a.id}">${esc(a.e)} ${esc(a.n)}</button>`).join('');
  const hist=[]; for(let i=1;i<=14;i++){const k=ymd(addDays(new Date(),-i)); const A=dayActs(k); if(A.length) hist.push(`<div class="cat"><b style="width:auto;flex:1;font-weight:500">${k.slice(8)}/${k.slice(5,7)} · ${A.length} ${A.length===1?'sesión':'sesiones'}</b><em style="width:auto">${fmt(sum(A.map(x=>x.min)))} min · ${fmt(sum(A.map(x=>actOf(x).n)))} kcal</em></div>`);}
  return `<div class="card"><h2>Constancia</h2>
    <div class="big">${nAct} <small>de 7 días activos esta semana</small></div>
    <div class="dots">${dots}</div>
    <div class="streak">${st>0?`🔥 Racha: <b>${st}</b> ${st===1?'día seguido':'días seguidos'}`:'Sin racha todavía: un día activo la empieza.'}</div>
    ${wmG}
    <p class="mut" style="margin-bottom:0">Día activo = al menos ${fmt(S.set.pasos)} pasos o ${S.set.min} min de actividad registrada.</p></div>
  <div class="card"><h2>Registrar actividad</h2>
    <button class="btn" data-act="openAct" style="width:100%">+ Elegir actividad del catálogo</button>
    ${quick?`<div class="qas">${quick}</div>`:''}</div>
  <div class="card"><h2>Pasos de hoy</h2>
    <div class="row"><label>Pasos<input id="pasos" type="number" inputmode="numeric" value="${D.p||''}" placeholder="0"></label><button class="btn" data-act="pasosSave">Guardar</button></div>
    <div class="bar" style="height:14px"><i style="width:${Math.min(100,D.p/S.set.pasos*100)}%;background:var(--teal)"></i></div>
    <div class="mut">Objetivo ${fmt(S.set.pasos)}${pasosMed?` · media de la semana ${fmt(pasosMed)}`:''}. Los pasos cuentan para la constancia, pero no se convierten en kcal (la equivalencia depende de la zancada y la velocidad).</div></div>
  <div class="card"><h2>Hoy</h2>${acts.map(x=>actRow(x,d)).join('')||'<div class="empty">Sin sesiones apuntadas hoy.</div>'}
    <div class="mut">Total hoy: ${fmt(sum(acts.map(x=>x.min)))} min · ≈ ${fmt(sum(acts.map(x=>actOf(x).n)))} kcal netas · ≈ ${fmt(sum(acts.map(x=>actOf(x).g)))} brutas${G.act>0?` · objetivo ${fmt(G.act)} netas`:''}</div></div>
  ${hist.length?`<div class="card"><h2>Últimos 14 días</h2>${hist.join('')}</div>`:''}
  <div class="card"><h2>Cómo se estima</h2><p class="mut" style="margin:0">kcal/min = MET × 3,5 × peso(kg) / 200. Los MET son del Compendio de Actividad Física 2024 (pacompendium.com). <b>Bruto</b> incluye lo que gastarías igualmente en reposo (1 MET); <b>neto</b> resta ese 1 MET y es lo que mostramos como cifra principal. Es una estimación para una persona media: el gasto real varía entre personas, y el valor MET depende de la intensidad que elijas.</p></div>`;
}
function quickActs(){
  const all=allActs(), out=[], seen={};
  (S.favA||[]).forEach(id=>{const a=all.find(x=>x.id===id); if(a&&!seen[id]){seen[id]=1; out.push(a);}});
  const rec=[]; Object.keys(S.log).forEach(d=>(S.log[d].a||[]).forEach(x=>{if(x.aid) rec.push([x.ts||d,x.aid]);}));
  rec.sort((a,b)=>a[0]<b[0]?1:-1).forEach(([,id])=>{const a=all.find(x=>x.id===id); if(a&&!seen[id]&&out.length<8){seen[id]=1; out.push(a);}});
  return out;
}

/* ---------- registrar / editar actividad ---------- */
let AC, AP={cat:'aer',q:''};
const defKg = () => +S.set.kg>0 ? +S.set.kg : ((S.body.filter(b=>b.peso).slice(-1)[0]||{}).peso||'');
function nowHM(){const n=new Date(); return String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0');}
function openAct(){AP={cat:quickActs().length?'rec':'aer',q:''}; renderActPick();}
function renderActPick(){
  const q=norm(AP.q).trim();
  const fav=quickActs(), isF=id=>(S.favA||[]).includes(id);
  const list=q?allActs().filter(a=>norm(a.n).includes(q)):(AP.cat==='rec'?fav:allActs().filter(a=>a.c===AP.cat));
  setSheet(`<h2>¿Qué actividad has hecho?</h2>
    <input id="actq" class="search" type="search" placeholder="Buscar actividad…" value="${esc(AP.q)}" autocomplete="off">
    <div class="pills sm">${(fav.length?[['rec','★ Mías']]:[]).concat(ACT_CATS).map(([k,l])=>`<button class="${!q&&AP.cat===k?'on':''}" data-act="actcat" data-v="${k}">${l}</button>`).join('')}</div>
    ${!q&&AP.cat==='rec'?`<p class="mut" style="margin:4px 0">Tus favoritas (★) y las últimas que has usado.</p>`:''}
    ${!q&&AP.cat==='per'?`<button class="btn" data-act="actCustom" style="width:100%;margin:6px 0">+ Actividad personalizada (con tu propio MET)</button><p class="mut">Aquí puedes crear cualquier actividad poniendo tú el MET (no verificado).</p>`:''}
    <div id="actgrid" class="grid">${list.map(a=>`<button class="dish" data-act="actPick" data-id="${a.id}"><div class="em">${esc(a.e)}</div><b>${isF(a.id)?'★ ':''}${esc(a.n)}</b><span>${a.u?'MET lo pones tú':a.v.length>1?a.v.length+' intensidades':'MET '+a.v[0][1]}</span></button>`).join('')||'<div class="empty">Nada coincide.</div>'}</div>`);
}
function startAct(a,e){
  AC={a, vi:0, min:'', kg:defKg(), dist:'', date:ymd(), time:nowHM(), nota:'', eid:null, od:null};
  if(e){ AC.eid=e.id; AC.od=e.od; AC.min=e.min; AC.kg=e.kg||defKg(); AC.dist=e.dist||''; AC.date=e.date; AC.time=(e.ts||'').slice(11,16)||nowHM(); AC.nota=e.nota||'';
    const j=a.v.findIndex(x=>x[0]===e.vl); AC.vi=j>=0?j:0; if(a.custom&&e.met) AC.cm=e.met; }
  if(a.id==='_new'){AC.cn=''; AC.cm='';}
  renderActForm();
}
function acKcal(){ const met = AC.a.id==='_new' ? +AC.cm : +AC.a.v[AC.vi][1]; return {met, ...actKcal(met,+AC.kg,+AC.min)}; }
function acPrevHtml(){
  const k=acKcal();
  if(!(k.met>0)||!(+AC.min>0)||!(+AC.kg>0)) return 'Indica minutos y peso para ver la estimación.';
  return `≈ <b>${fmt(k.n)} kcal netas</b> <span class="mut">(bruto ${fmt(k.g)} · MET ${k.met})</span>`;
}
function spHtml(){
  const a=AC.a; if(!(a.d && +AC.dist>0 && +AC.min>0)) return '';
  const v=+AC.dist/(+AC.min/60), j=a.v.findIndex(x=>x[3]>0 && v>=x[2] && v<x[3]);
  return `<div class="mut">Velocidad media ≈ ${rr(v)} km/h${j>=0&&j!==AC.vi?` · <button class="lnk" data-act="actUseVar" data-v="${j}">usar «${esc(a.v[j][0])}»</button>`:''}</div>`;
}
function renderActForm(){
  const a=AC.a, isNew=a.id==='_new', fav=(S.favA||[]).includes(a.id);
  const vs = isNew ? '' : (a.v.length>1 ? `<label>Intensidad / velocidad<select data-ac="vi">${a.v.map((v,i)=>`<option value="${i}" ${i===AC.vi?'selected':''}>${esc(v[0])} — MET ${v[1]}${v[4]?' ('+v[4]+')':''}</option>`).join('')}</select></label>` : `<div class="mut">${esc(a.v[0][0])} — MET ${a.v[0][1]}</div>`) + (a.note?`<div class="mut">${esc(a.note)}</div>`:'');
  setSheet(`<h2>${esc(a.e)} ${isNew?'Actividad personalizada':esc(a.n)}</h2>
    ${isNew?`${AC.ref?`<div class="hint warm">${esc(AC.ref)}</div>`:''}<label>Nombre<input data-ac="cn" value="${esc(AC.cn||'')}" placeholder="Nombre de la actividad"></label><label style="margin-top:8px">MET que introduces tú (1–20)<input data-ac="cm" type="number" step="0.1" inputmode="decimal" value="${esc(AC.cm||'')}"></label><p class="mut">Este MET lo pones tú: no está verificado por el Compendio. La estimación de kcal valdrá lo que valga ese número.</p>`:vs}
    <div class="row"><label>Duración (min)<input data-ac="min" type="number" inputmode="numeric" value="${esc(AC.min)}" placeholder="30"></label><label>Peso (kg)<input data-ac="kg" type="number" step="0.1" inputmode="decimal" value="${esc(AC.kg)}"></label></div>
    ${a.d?`<label>Distancia (km, opcional)<input data-ac="dist" type="number" step="0.1" inputmode="decimal" value="${esc(AC.dist)}"></label><div id="acsp">${spHtml()}</div>`:''}
    <div class="row"><label>Fecha<input data-ac="date" type="date" value="${esc(AC.date)}" max="${ymd()}"></label><label>Hora<input data-ac="time" type="time" value="${esc(AC.time)}"></label></div>
    <label>Apunte (opcional)<input data-ac="nota" value="${esc(AC.nota)}" placeholder="Pesas piernas, cinta…"></label>
    <div class="hint" id="acprev">${acPrevHtml()}</div>
    ${+AC.kg>0?'':'<div class="mut">Sin peso no se puede estimar: indícalo (se recordará en Ajustes).</div>'}
    <div class="row"><button class="btn" data-act="actSave">${AC.eid?'Guardar cambios':'Añadir'}</button>${isNew?'':`<button class="btn ghost" data-act="favAct">${fav?'★ Favorita':'☆ Favorita'}</button>`}<button class="btn ghost" data-act="${AC.eid?'closeSheet':'openAct'}">${AC.eid?'Cancelar':'Atrás'}</button></div>`);
}
function saveAct(){
  const a=AC.a, isNew=a.id==='_new';
  const min=Math.round(+AC.min), kg=+AC.kg;
  if(isNew){ if(!(AC.cn||'').trim()){toast('Pon un nombre'); return;} if(!(+AC.cm>=1&&+AC.cm<=20)){toast('MET entre 1 y 20'); return;} }
  if(!(min>0)||min>1440){toast('Indica los minutos'); return;}
  if(!(kg>=20&&kg<=400)){toast('Indica tu peso (20–400 kg)'); return;}
  if(!AC.date||AC.date>ymd()){toast('Fecha no válida'); return;}
  let act=a;
  if(isNew){ const nm=AC.cn.trim(); act=(S.actCust||[]).find(x=>norm(x.n)===norm(nm)&&x.v[0][1]===+AC.cm) || {id:'u_'+uid(),n:nm,e:'⭐',c:'per',v:[['MET propio',+AC.cm]],custom:1}; if(!(S.actCust||[]).includes(act)) S.actCust.push(act); }
  const v=act.v[isNew?0:AC.vi];
  const ent={id:AC.eid||uid(), aid:act.id, n:act.n, e:act.e, vl:act.v.length>1||isNew?v[0]:'', met:v[1], cod:v[4]||'', min, kg, dist:+AC.dist>0?+AC.dist:0, ts:AC.date+'T'+(AC.time||'12:00'), nota:(AC.nota||'').trim()};
  if(AC.eid){ const o=ensureDay(AC.od); o.a=o.a.filter(x=>x.id!==AC.eid); }
  ensureDay(AC.date).a.push(ent);
  S.set.kg=kg;
  save(); closeSheet(); render(); toast(AC.eid?'Actividad actualizada':'Añadida: ≈ '+fmt(actKcal(v[1],kg,min).n)+' kcal netas');
}

function spark(data,unit){
  if(data.length<2) return '<div class="empty">Hacen falta al menos 2 registros para ver la línea.</div>';
  const v=data.map(x=>x.v), mn=Math.min(...v), mx=Math.max(...v), r=(mx-mn)||1, W=300, H=60;
  const pts=data.map((x,i)=>`${(i/(data.length-1)*(W-10)+5).toFixed(1)},${(H-8-(x.v-mn)/r*(H-16)).toFixed(1)}`).join(' ');
  const first=v[0], last=v[v.length-1], dif=last-first;
  return `<svg class="sp" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="#2f7d6d" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>
  <div class="mut">${first} → <b>${last} ${unit}</b> (${dif>0?'+':''}${dif.toFixed(1)} desde el primer registro)</div>`;
}

function vSem(){
  const wd=weekDays(), tope=curGoal().kcal||0, todayS=ymd();
  const tots=wd.map(x=>dayTotal(ymd(x)));
  const scale=Math.max(tope*1.25,...tots,1);
  const cols=wd.map((x,i)=>{
    const t=tots[i]; const L='LMXJVSD'[i];
    const cls=t===0?'no':(tope>0&&t>tope)?'hi':'';
    return `<div class="c"><div class="b ${cls}" style="height:${t===0?4:t/scale*100}%"></div><small>${L}</small></div>`;
  }).join('');
  const logged=tots.filter(t=>t>0);
  const media=logged.length?sum(logged)/logged.length:0;
  const pesos=S.body.filter(b=>b.peso).map(b=>({v:b.peso}));
  const cints=S.body.filter(b=>b.cin).map(b=>({v:b.cin}));
  const hist=S.body.slice().sort((a,b)=>b.d<a.d?-1:1).slice(0,6).map(b=>`<div class="ent"><div class="tx">${b.d}<small>${b.peso?b.peso+' kg':''}${b.peso&&b.cin?' · ':''}${b.cin?b.cin+' cm de cintura':''}</small></div><button class="x" data-act="delBody" data-d="${b.d}">✕</button></div>`).join('');
  return `${histCard()}${mejorasCard()}
  <div class="card"><h2>Peso y cintura</h2>
    <div class="row"><label>Peso (kg)<input id="bp" type="number" step="0.1" inputmode="decimal"></label><label>Cintura (cm)<input id="bc" type="number" step="0.5" inputmode="decimal"></label></div>
    <div class="row"><button class="btn" data-act="bodySave">Guardar hoy</button></div>
    <h2 style="margin-top:12px">Peso</h2>${spark(pesos,'kg')}
    <h2 style="margin-top:12px">Cintura</h2>${spark(cints,'cm')}
    ${hist?`<div style="margin-top:10px">${hist}</div>`:''}</div>
  <div class="card"><h2>Compartir</h2>
    <p class="mut" style="margin-top:0">Resumen de la semana en texto para enviarlo por WhatsApp, o copia de seguridad de todos los datos.</p>
    <div class="row"><button class="btn" data-act="share">Enviar resumen</button><button class="btn ghost" data-act="exportData">Exportar datos</button></div></div>
  ${libCard()}`;
}

/* ---------- hojas (modales) ---------- */
function setSheet(html,keep){
  const s=$('#sheet'), old=s.querySelector('.panel'), sc=(keep&&old)?old.scrollTop:0;
  s.innerHTML=`<div class="back" data-act="closeSheet"></div><div class="panel">${html}</div>`; s.classList.add('on');
  if(sc) s.querySelector('.panel').scrollTop=sc;
}
function closeSheet(){const s=$('#sheet'); s.classList.remove('on'); s.innerHTML=''; ED=null;}

let AD;
function findItem(id){return S.dishes.concat(MEASURES).find(x=>x.id===id);}
function openAdd(){AD={tab:'dishes', sel:null, mult:1, slot:autoSlot(), q:'', t:''}; renderAdd();}
function qtxt(p,f){return (p.man||!(p.q>0)) ? '' : ' · '+rr(p.q*f)+' '+(p.u||'g');}
function renderAdd(){
  if(AD.tab==='food' && !AD.sel){ FA.sel=null; return renderFoodAdd(); }
  if(!AD.sel){
    const body = AD.tab==='dishes'
      ? `<button class="btn small" data-act="newDish" style="margin-bottom:6px">+ Plato nuevo</button>
         <input id="aq" class="search" type="search" placeholder="Buscar plato…" value="${esc(AD.q)}" autocomplete="off">
         ${chipsHtml(AD,'achip')}<div id="agrid">${gridHtml(S.dishes,AD,'pick')}</div>`
      : `<div class="grid">${MEASURES.map(d=>`<button class="dish" data-act="pick" data-id="${d.id}"><div class="em">${esc(d.emoji)}</div><b>${esc(d.name)}</b><span>${fmt(dK(d))} kcal · ${fR(dH(d)/hcR())} R HC</span></button>`).join('')}</div>`;
    setSheet(`<h2>¿Qué has comido?</h2>
      <div class="tabs"><button class="${AD.tab==='dishes'?'on':''}" data-act="addtab" data-v="dishes">Mis platos</button><button data-act="addtab" data-v="food">Alimentos</button><button class="${AD.tab==='meas'?'on':''}" data-act="addtab" data-v="meas">Medidas</button></div>${body}`);
  } else {
    const d=AD.sel, r=Math.max(1,+d.r||1), k=dK(d)*AD.mult;
    const mults=[0.5,1,1.5,2].map(m=>`<button class="${AD.mult===m?'on':''}" data-act="mult" data-v="${m}">${m===0.5?'½':m===1.5?'1½':m}</button>`).join('');
    const slots=SLOTS.map(s=>`<button class="${AD.slot===s.id?'on':''}" data-act="slot" data-v="${s.id}">${s.n}</button>`).join('');
    const rows=d.parts.map(p=>`<div class="cat"><b style="width:auto;flex:1">${esc(p.n)}<small class="mut">${qtxt(p,AD.mult/r)}</small></b><em style="width:auto">${fmt(pk(p)/r*AD.mult)} kcal</em></div>`).join('');
    setSheet(`<h2>${esc(d.emoji||'')} ${esc(d.name)}</h2>
      ${rows}
      <p class="mut">Ración</p><div class="pills">${mults}</div>
      <p class="mut">¿Cuándo?</p><div class="pills">${slots}</div>
      <div class="hint">Esto suma <b>${fmt(k)} kcal</b> ${curGoal().kcal>0?`(${Math.round(k/curGoal().kcal*100)}% del objetivo)`:''} y <b>${fR(dH(d)*AD.mult/hcR())} raciones de HC</b>.</div>
      <div class="row"><button class="btn" data-act="confirmAdd">Añadir al día</button><button class="btn ghost" data-act="backAdd">Atrás</button></div>`);
  }
}

/* ---------- editor de platos ---------- */
let ED;
function newPart(){return {ing:'',n:'',q:'',u:'g',c:'resto'};}
function openEditor(id){
  const d=S.dishes.find(x=>x.id===id);
  ED = d ? {id:d.id,_orig:d.name,name:d.name,emoji:d.emoji||'🍽️',photo:d.photo||'',t:d.t||'',r:d.r||1,ej:d.ej,fav:!!d.fav,parts:d.parts.map(p=>({...p}))}
         : {id:null,name:'',emoji:'🍽️',photo:'',t:'',r:1,fav:false,parts:[newPart()]};
  renderEditor();
}
const edTotal = () => sum(ED.parts.map(pk));
function sugHtml(i){
  const p=ED.parts[i], q=norm(p.n).trim();
  if(!q) return '<span class="mut">Escribe y elige de la lista (aceite, patata, pollo…)</span>';
  const all=Object.values(ING).concat(S.cust);
  const m=all.filter(x=>norm(x.n).includes(q)).sort((a,b)=>(norm(a.n).startsWith(q)?0:1)-(norm(b.n).startsWith(q)?0:1)||a.n.localeCompare(b.n,'es')).slice(0,8);
  return m.map(x=>`<button data-act="setIng" data-i="${i}" data-id="${x.id}">${esc(x.n)}</button>`).join('')+`<button class="new" data-act="newIng" data-i="${i}">+ «${esc(p.n.trim())}» como ingrediente nuevo</button>`;
}
function ghWarn(p){return gramsOf(p)>1500;}
function ghText(p){
  const g=gramsOf(p); if(!(g>0)) return '';
  const o=[];
  if(p.u&&p.u!=='g'&&p.u!=='ml') o.push('≈ '+fmt(g)+' g en total');
  const r=ph(p)/hcR(); if(r>=0.05) o.push(fR(r)+(Math.abs(r-1)<0.05?' ración':' raciones')+' HC');
  if(ghWarn(p)) o.push('¿Seguro? Son más de 1,5 kg: revisa la unidad');
  return o.join(' · ');
}
function edRow(p,i){
  const x=`<button class="x" data-act="dishDelPart" data-i="${i}" aria-label="Quitar ingrediente">✕</button>`;
  if(p.man) return `<div class="ir"><div class="r1"><input data-ed="pn" data-i="${i}" value="${esc(p.n)}">${x}</div><div class="r2"><input data-ed="pmk" data-i="${i}" type="number" inputmode="numeric" value="${p.k||''}" placeholder="kcal"><span class="pk">kcal totales</span></div></div>`;
  const ing=ingOf(p);
  if(!ing) return `<div class="ir"><div class="r1"><input data-ed="pn" data-i="${i}" value="${esc(p.n)}" placeholder="Ingrediente (ej. patata)" autocomplete="off">${x}</div><div class="sug" id="sug${i}">${sugHtml(i)}</div></div>`;
  const units=[ing.liq?'ml':'g'].concat((ing.u||[]).map(u=>u[0])).concat(ing.h>=4?[HCU]:[]);
  const sel=units.map(u=>`<option ${p.u===u?'selected':''}>${esc(u)}</option>`).join('');
  const cust=!ING[p.ing];
  return `<div class="ir"><div class="r1"><b class="in">${esc(ing.n)}</b><button class="x" data-act="chgIng" data-i="${i}" aria-label="Cambiar ingrediente">↺</button>${x}</div>
    <div class="r2"><input data-ed="pq" data-i="${i}" type="number" inputmode="decimal" step="any" min="0" value="${p.q===''||p.q==null?'':p.q}" placeholder="Cantidad"><select data-ed="pu" data-i="${i}">${sel}</select><span class="pk" id="pk${i}">${fmt(pk(p))} kcal</span></div>
    <div class="gh ${ghWarn(p)?'warn':''}" id="gh${i}">${ghText(p)}</div>
    ${cust?`<div class="r3"><label>kcal por 100 g o ml (etiqueta)<input data-ed="pk100" data-i="${i}" type="number" inputmode="decimal" value="${ing.k||''}"></label><label>Hidratos por 100 g (etiqueta)<input data-ed="ph100" data-i="${i}" type="number" inputmode="decimal" value="${ing.h||''}"></label><label>Tipo<select data-ed="pcc" data-i="${i}">${Object.entries(CATS).map(([k,v])=>`<option value="${k}" ${ing.c===k?'selected':''}>${v[0]}</option>`).join('')}</select></label></div>`:''}</div>`;
}
function renderEditor(){
  const tsel=['<option value="">Tipo de plato</option>'].concat(TYPES.filter(t=>t[0]!=='mios'&&t[0]!=='fav').map(([k,l])=>`<option value="${k}" ${ED.t===k?'selected':''}>${l}</option>`)).join('');
  setSheet(`<h2>${ED.id?'Editar plato':'Nuevo plato'}</h2>
    <label>Nombre<input data-ed="name" value="${esc(ED.name)}" placeholder="Ej.: Papas con carne"></label>
    <div class="row"><label style="flex:0 0 76px">Icono<input data-ed="emoji" value="${esc(ED.emoji)}" maxlength="4"></label>
      <label>Tipo<select data-ed="t">${tsel}</select></label></div>
    <div class="row"><div class="ph">${ED.photo?`<img src="${ED.photo}" alt="">`:''}<label class="btn ghost small" style="color:var(--teal);flex:none">${ED.photo?'Cambiar foto':'Añadir foto'}<input type="file" accept="image/*" hidden data-ed="photo"></label></div></div>
    <p class="mut" style="margin-bottom:2px"><b>Ingredientes de toda la receta</b>, con su cantidad:</p>
    ${ED.parts.map(edRow).join('')}
    <div class="row"><button class="btn ghost small" data-act="dishAddPart">+ Ingrediente</button></div>
    <label>Raciones que salen de la receta<input data-ed="r" type="number" inputmode="numeric" min="1" step="1" value="${ED.r}"></label>
    <div class="hint">Receta entera: <b id="edTot">${fmt(edTotal())}</b> kcal · <b>Por ración: <span id="edPer">${fmt(edTotal()/Math.max(1,+ED.r||1))}</span> kcal</b><br>Hidratos por ración: <b><span id="edHR">${fR(sum(ED.parts.map(ph))/Math.max(1,+ED.r||1)/hcR())}</span> raciones HC</b></div>
    <div class="row"><button class="btn ghost small" data-act="favDish">${ED.fav?'★ Favorito':'☆ Marcar favorito'}</button></div>
    <div class="row"><button class="btn" data-act="saveDish">Guardar</button>${ED.id?`<button class="btn ghost" data-act="saveCopy">Guardar como copia</button>`:''}${ED.id?`<button class="btn ghost" data-act="delDish">Borrar</button>`:''}<button class="btn ghost" data-act="closeSheet">Cancelar</button></div>
    <p class="note" style="margin:8px 0 0">Pon la cantidad en crudo salvo que el ingrediente diga “cocido”. Con “Guardar como copia” haces una variante (por ejemplo, con menos aceite) sin perder el original.</p>`, true);
}
function refreshTotals(){
  if(!ED) return;
  ED.parts.forEach((p,i)=>{const el=$('#pk'+i); if(el&&!p.man) el.textContent=fmt(pk(p))+' kcal';
    const g=$('#gh'+i); if(g&&!p.man){g.textContent=ghText(p); g.classList.toggle('warn',ghWarn(p));}});
  const t=edTotal(), r=Math.max(1,+ED.r||1), a=$('#edTot'), b=$('#edPer');
  if(a) a.textContent=fmt(t); if(b) b.textContent=fmt(t/r);
  const hr=$('#edHR'); if(hr) hr.textContent=fR(sum(ED.parts.map(ph))/r/hcR());
}
function focusSel(sel){setTimeout(()=>{const e=document.querySelector(sel); if(e) e.focus();},30);}
function doSaveDish(asCopy){
  const name=ED.name.trim(); if(!name){toast('Ponle un nombre al plato'); return;}
  const parts=[];
  for(const p of ED.parts){
    if(p.man){ if(+p.k>0) parts.push({n:p.n.trim()||'Ingrediente',k:+p.k,c:p.c||'resto',man:1,h:+p.h||0,p:p.p==null?null:+p.p,f:p.f==null?null:+p.f}); continue; }
    const ing=ingOf(p);
    if(!ing){ if(p.n.trim()){toast('Elige el ingrediente “'+p.n.trim()+'” de la lista'); return;} continue; }
    if(!(+p.q>0)){toast('Falta la cantidad de '+ing.n); return;}
    parts.push({ing:p.ing,n:ing.n,q:+p.q,u:p.u||'g',c:ing.c});
  }
  if(!parts.length){toast('Añade al menos un ingrediente'); return;}
  const base=asCopy?{id:uid(),name:(name===ED._orig?name+' (copia)':name)}:{id:ED.id||uid(),name};
  const obj={...base,emoji:ED.emoji||'🍽️',photo:ED.photo||'',t:ED.t||'',fav:!!ED.fav,r:Math.max(1,Math.round(+ED.r||1)),parts};
  const i=S.dishes.findIndex(x=>x.id===obj.id); if(i>=0) S.dishes[i]=obj; else S.dishes.push(obj);
  save(); closeSheet(); render(); toast(asCopy?'Copia guardada':'Plato guardado');
}

function openSettings(){
  const G=curGoal(), v=x=>x>0?x:'';
  const hist=(S.goals||[]).slice().sort((a,b)=>a.from<b.from?1:-1).map(g=>`<div class="mut">${g.from===TODAY0?'Desde el inicio':'Desde '+g.from}: ${g.kcal>0?fmt(g.kcal)+' kcal':'sin objetivo'}${g.p>0||g.hc>0||g.f>0?` · P ${fmt(g.p||0)} / HC ${fmt(g.hc||0)} / G ${fmt(g.f||0)} g`:''}${g.act>0?' · actividad '+fmt(g.act)+' kcal':''}${g.wmin>0?' · '+fmt(g.wmin)+' min/semana':''} (${SRC[g.src]||g.src})</div>`).join('');
  setSheet(`<h2>Ajustes</h2>
    <h2 style="margin-top:6px">Objetivos diarios</h2>
    <p class="mut" style="margin-top:0">Son referencias para visualizar, no prescripciones. Déjalos vacíos si no quieres usarlos. Conviene fijarlos con el médico o dietista.</p>
    <label>Ingesta (kcal)<input id="g_kcal" type="number" inputmode="numeric" value="${v(G.kcal)}"></label>
    <div class="row"><label>Proteína (g)<input id="g_p" type="number" inputmode="numeric" value="${v(G.p)}"></label><label>HC (g)<input id="g_hc" type="number" inputmode="numeric" value="${v(G.hc)}"></label><label>Grasa (g)<input id="g_f" type="number" inputmode="numeric" value="${v(G.f)}"></label></div>
    <div class="row" style="margin-top:8px"><label>Actividad (kcal netas/día)<input id="g_act" type="number" inputmode="numeric" value="${v(G.act)}"></label><label>Minutos de actividad/semana<input id="g_wmin" type="number" inputmode="numeric" value="${v(G.wmin)}"></label></div><div class="mut">La fibra no se puede fijar como objetivo: la base de alimentos no tiene datos de fibra.</div>
    <label style="margin-top:8px">Origen del objetivo<select id="g_src">${['general','personal','profesional'].map(k=>`<option value="${k}" ${G.src===k?'selected':''}>${SRC[k]}</option>`).join('')}</select></label>
    <div class="mut" style="margin-top:6px">Al cambiarlos se guarda uno nuevo desde hoy; los días anteriores conservan el suyo.</div>
    ${hist}
    <h2 style="margin-top:14px">Otros ajustes</h2>
    <label>Peso para estimar el gasto (kg)<input id="s_kg" type="number" step="0.1" inputmode="decimal" value="${v(+S.set.kg||defKg())}"></label>
    <label style="margin-top:8px">Objetivo de pasos<input id="s_pasos" type="number" inputmode="numeric" value="${S.set.pasos}"></label>
    <label style="margin-top:8px">Minutos de actividad para contar día activo<input id="s_min" type="number" inputmode="numeric" value="${S.set.min}"></label>
    <label style="margin-top:8px">Gramos de hidratos por ración de HC (10 g es lo habitual en España)<input id="s_hc" type="number" inputmode="numeric" value="${hcR()}"></label>
    <label style="margin-top:8px">Clave de USDA FoodData Central (opcional, gratuita; se guarda solo en este móvil)<input id="s_usda" value="${esc(S.set.usdaKey||'')}" autocomplete="off"></label>
    <div class="row" style="margin-top:12px"><button class="btn" data-act="saveSettings">Guardar</button><button class="btn ghost" data-act="importData">Importar datos</button><button class="btn ghost" data-act="exportData">Exportar datos</button></div>
    <h2 style="margin-top:16px">Privacidad y versión</h2><p class="mut" style="margin-top:0">Medida v${APP_VERSION}</p><p class="mut" style="margin-top:0">Tus datos están solo en este móvil. No hay cuentas, ni telemetría, ni anuncios. Solo se envía a Internet el texto que escribes al buscar un alimento.</p><button class="btn ghost" data-act="wipe" style="width:100%;color:#b3472b">Borrar todos mis datos</button>`);
}
function openChooser(){
  setSheet(`<h2>¿Qué quieres apuntar?</h2><div class="choose"><button data-act="chooseFood"><span>🍽️</span>Comida</button><button data-act="openAct"><span>🏃</span>Actividad</button></div>`);
}
function openEditEntry(id){
  const e=getDay(ymd()).m.find(x=>x.id===id); if(!e) return;
  EE={id,mult:e.mult,slot:e.slot}; renderEE();
}
let EE;
function renderEE(){
  const e=getDay(ymd()).m.find(x=>x.id===EE.id); if(!e) return;
  const mults=[0.5,1,1.5,2,3].map(m=>`<button class="${EE.mult===m?'on':''}" data-act="eemult" data-v="${m}">${m===0.5?'½':m===1.5?'1½':m}</button>`).join('');
  const slots=SLOTS.map(s=>`<button class="${EE.slot===s.id?'on':''}" data-act="eeslot" data-v="${s.id}">${s.n}</button>`).join('');
  const k=sum(e.parts.map(p=>p.k))*EE.mult;
  setSheet(`<h2>${esc(e.emoji||'')} ${esc(e.name)}</h2><p class="mut">Ración</p><div class="pills">${mults}</div><p class="mut">¿Cuándo?</p><div class="pills">${slots}</div>
    <div class="hint">Pasará a <b>${fmt(k)} kcal</b>.</div><div class="row"><button class="btn" data-act="eesave">Guardar</button><button class="btn ghost" data-act="closeSheet">Cancelar</button></div>`);
}

/* ---------- acciones ---------- */
function resize(file,cb){
  const r=new FileReader();
  r.onload=()=>{const im=new Image(); im.onload=()=>{
    const m=240, s=Math.min(1,m/Math.max(im.width,im.height));
    const c=document.createElement('canvas'); c.width=Math.round(im.width*s); c.height=Math.round(im.height*s);
    c.getContext('2d').drawImage(im,0,0,c.width,c.height); cb(c.toDataURL('image/jpeg',.7));
  }; im.src=r.result;};
  r.readAsDataURL(file);
}
function summaryText(){
  const wd=weekDays();
  const lines=wd.map(x=>{const k=ymd(x); const t=dayTotal(k); const D=getDay(k); const hh=sum(D.m.map(eH))/hcR();
    const a=[]; if(D.p) a.push(fmt(D.p)+' pasos'); const am=sum((D.a||[]).map(y=>y.min)); if(am) a.push('actividad '+am+' min (≈'+fmt(sum((D.a||[]).map(y=>actOf(y).n)))+' kcal netas)');
    return `${x.toLocaleDateString('es-ES',{weekday:'short',day:'numeric'})}: ${t?fmt(t)+' kcal · '+fR(hh)+' R HC':'—'}${a.length?' · '+a.join(', '):''}`;}).join('\n');
  const bs=S.body.slice().sort((a,b)=>a.d<b.d?-1:1); const lb=bs[bs.length-1];
  return `Resumen semanal (Medida)\n${lines}\nDías activos: ${wd.filter(x=>isActive(ymd(x))).length}/7 · Racha: ${streak()}${lb?`\nÚltimo registro (${lb.d}): ${lb.peso?lb.peso+' kg':''}${lb.peso&&lb.cin?' · ':''}${lb.cin?lb.cin+' cm cintura':''}`:''}\n(kcal orientativas)`;
}
function download(name,text){
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text],{type:'application/json'})); a.download=name; document.body.appendChild(a); a.click(); a.remove();
}

function act(a,ds){
  switch(a){
    case 'tab': TAB=ds.v; render(); window.scrollTo(0,0); break;
    case 'add': openChooser(); break;
    case 'chooseFood': openAdd(); break;
    case 'openAct': openAct(); break;
    case 'actcat': AP.cat=ds.v; AP.q=''; renderActPick(); break;
    case 'actPick': { const a=allActs().find(x=>x.id===ds.id); if(!a) break; if(a.u){ startAct({id:'_new',n:a.n,e:a.e,c:'per',v:[['MET propio',0]]}); AC.cn=a.n; AC.ref=a.ref; renderActForm(); } else startAct(a); break; }
    case 'actCustom': startAct({id:'_new',n:'Personalizada',e:'⭐',c:'per',v:[['Personalizada',0]]}); break;
    case 'actUseVar': AC.vi=+ds.v; renderActForm(); break;
    case 'favAct': { const i=S.favA.indexOf(AC.a.id); if(i>=0) S.favA.splice(i,1); else S.favA.push(AC.a.id); save(); renderActForm(); break; }
    case 'actSave': saveAct(); break;
    case 'editAct': { const D=getDay(ds.d), x=(D.a||[]).find(y=>y.id===ds.id); if(!x) break;
      let a=allActs().find(y=>y.id===x.aid);
      if(!a && x.legacy) a=ACT.find(y=>y.id===(/Natación/.test(x.n)?'nat':'pes'));
      if(!a) a={id:'_new',n:x.n,e:x.e||'⭐',c:'per',v:[['Personalizada',x.met]]};
      startAct(a,{id:x.id,od:ds.d,date:ds.d,ts:x.ts,min:x.min,kg:x.kg,dist:x.dist,nota:x.nota,vl:x.vl,met:x.met});
      if(a.id==='_new'){AC.cn=x.n; AC.cm=x.met; renderActForm();} break; }
    case 'repAct': { const D=getDay(ds.d), x=(D.a||[]).find(y=>y.id===ds.id); if(!x||!(x.met>0)){toast('Este registro antiguo no se puede repetir: edítalo primero'); break;}
      ensureDay(ymd()).a.push({...x,id:uid(),ts:ymd()+'T'+nowHM()}); save(); render(); toast('Repetida hoy'); break; }
    case 'editEntry': openEditEntry(ds.id); break;
    case 'eemult': EE.mult=+ds.v; renderEE(); break;
    case 'eeslot': EE.slot=ds.v; renderEE(); break;
    case 'eesave': { const e=getDay(ymd()).m.find(x=>x.id===EE.id); if(e){e.mult=EE.mult; e.slot=EE.slot; save();} closeSheet(); render(); toast('Registro actualizado'); break; }
    case 'closeSheet': closeSheet(); break;
    case 'addtab': AD.tab=ds.v; AD.sel=null; renderAdd(); break;
    case 'achip': AD.t=ds.v; renderAdd(); break;
    case 'pchip': PF.t=ds.v; render(); break;
    case 'pick': AD.sel=findItem(ds.id); AD.mult=1; renderAdd(); break;
    case 'backAdd': AD.sel=null; renderAdd(); break;
    case 'mult': AD.mult=+ds.v; renderAdd(); break;
    case 'slot': AD.slot=ds.v; renderAdd(); break;
    case 'confirmAdd': {
      const d=AD.sel, r=Math.max(1,+d.r||1);
      ensureDay(ymd()).m.push({id:uid(),slot:AD.slot,name:d.name,emoji:d.emoji,mult:AD.mult,parts:d.parts.map(p=>({n:p.n,k:pk(p)/r,c:catOf(p),h:ph(p)/r,p:pp(p)==null?null:pp(p)/r,f:pf(p)==null?null:pf(p)/r})),t:Date.now()});
      save(); closeSheet(); render(); toast('Añadido: '+fmt(dK(d)*AD.mult)+' kcal'); break; }
    case 'delEntry': { const D=ensureDay(ymd()); D.m=D.m.filter(e=>e.id!==ds.id); save(); render(); break; }
    case 'newDish': openEditor(null); focusSel('[data-ed=name]'); break;
    case 'editDish': openEditor(ds.id); break;
    case 'dishAddPart': ED.parts.push(newPart()); renderEditor(); focusSel('[data-ed=pn][data-i="'+(ED.parts.length-1)+'"]'); break;
    case 'dishDelPart': ED.parts.splice(+ds.i,1); if(!ED.parts.length) ED.parts.push(newPart()); renderEditor(); break;
    case 'setIng': { const i=+ds.i, ing=ING[ds.id]||S.cust.find(x=>x.id===ds.id); if(!ing) break;
      const p=ED.parts[i]; p.ing=ing.id; p.n=ing.n; p.c=ing.c; p.u=(ing.u&&ing.u[0])?ing.u[0][0]:(ing.liq?'ml':'g'); p.q='';
      renderEditor(); focusSel('[data-ed=pq][data-i="'+i+'"]'); break; }
    case 'newIng': { const i=+ds.i, p=ED.parts[i], nm=p.n.trim(); if(!nm) break;
      const c={id:'u_'+uid(),n:nm,k:0,h:0,c:'resto',u:[],liq:false}; S.cust.push(c);
      p.ing=c.id; p.n=nm; p.u='g'; p.q=''; renderEditor(); focusSel('[data-ed=pk100][data-i="'+i+'"]'); break; }
    case 'chgIng': { const i=+ds.i; ED.parts[i]=newPart(); renderEditor(); focusSel('[data-ed=pn][data-i="'+i+'"]'); break; }
    case 'favDish': ED.fav=!ED.fav; renderEditor(); break;
    case 'saveDish': doSaveDish(false); break;
    case 'saveCopy': doSaveDish(true); break;
    case 'delDish': if(confirm('¿Borrar este plato? Lo ya apuntado en días pasados se conserva.')){S.dishes=S.dishes.filter(x=>x.id!==ED.id); save(); closeSheet(); render();} break;
    case 'pasosSave': { const v=Math.max(0,Math.round(+$('#pasos').value||0)); ensureDay(ymd()).p=v; save(); render(); toast('Pasos guardados'); break; }
    case 'delAct': { const D=ensureDay(ds.d); D.a=D.a.filter(x=>x.id!==ds.id); save(); render(); toast('Actividad quitada'); break; }
    case 'bodySave': {
      const p=parseFloat($('#bp').value), c=parseFloat($('#bc').value);
      if(!(p>0)&&!(c>0)){toast('Indica peso o cintura'); break;}
      const d=ymd(); let e=S.body.find(b=>b.d===d); if(!e){e={d:d}; S.body.push(e);} if(p>0) e.peso=p; if(c>0) e.cin=c;
      S.body.sort((a,b)=>a.d<b.d?-1:1); save(); render(); toast('Guardado'); break; }
    case 'delBody': S.body=S.body.filter(b=>b.d!==ds.d); save(); render(); break;
    case 'share': {
      const t=summaryText();
      if(navigator.share){navigator.share({text:t}).catch(()=>{});}
      else if(navigator.clipboard){navigator.clipboard.writeText(t).then(()=>toast('Resumen copiado'));}
      else{prompt('Copia el resumen:',t);} break; }
    case 'exportData': download('medida-'+ymd()+'.json',JSON.stringify(S,(k,v)=>k==='usdaKey'?undefined:v)); break;
    case 'importData': $('#imp').click(); break;
    case 'settings': openSettings(); break;
    case 'saveSettings': {
      const n=id=>{const v=$(id).value.trim(); return v===''?null:+v;};
      const kcal=n('#g_kcal'), p=n('#g_p'), hc=n('#g_hc'), f=n('#g_f'), ac=n('#g_act'), wm=n('#g_wmin');
      if([kcal,p,hc,f,ac,wm].some(x=>x!==null&&!(x>=0))){toast('Revisa los objetivos: números positivos'); break;}
      const g={from:ymd(),kcal:kcal>0?kcal:null,p:p>0?p:null,hc:hc>0?hc:null,f:f>0?f:null,act:ac>0?ac:null,wmin:wm>0?wm:null,src:$('#g_src').value};
      const cur=curGoal(), same=['kcal','p','hc','f','act','wmin','src'].every(k=>(cur[k]||null)===(g[k]||null));
      if(!same){ S.goals=S.goals.filter(x=>x.from!==g.from); S.goals.push(g); S.set.tope=g.kcal||0; }
      const kg=+$('#s_kg').value, ps=+$('#s_pasos').value, m=+$('#s_min').value, h=+$('#s_hc').value;
      if(kg>=20&&kg<=400) S.set.kg=kg; if(h>0) S.set.hc=h; if(ps>0) S.set.pasos=ps; if(m>0) S.set.min=m;
      const uk=$('#s_usda').value.trim(); if(uk) S.set.usdaKey=uk; else delete S.set.usdaKey;
      save(); closeSheet(); render(); toast('Ajustes guardados'); break; }
    default: if(typeof onlineAct==='function') onlineAct(a,ds); if(typeof insightsAct==='function') insightsAct(a,ds); if(typeof foodAct==='function') foodAct(a,ds); if(typeof storeAct==='function') storeAct(a,ds);
  }
}

document.addEventListener('click', e=>{
  const b=e.target.closest('[data-act]'); if(!b) return;
  if(b.tagName==='LABEL') return;
  act(b.dataset.act, b.dataset);
});
document.addEventListener('input', e=>{
  const t=e.target;
  if(typeof onlineInput==='function' && OS && onlineInput(t)) return;
  if(t.id==='pq'){PF.q=t.value; $('#pgrid').innerHTML=gridHtml(S.dishes,PF,'editDish'); return;}
  if(t.id==='aq'){AD.q=t.value; $('#agrid').innerHTML=gridHtml(S.dishes,AD,'pick'); return;}
  if(t.id==='actq'){AP.q=t.value; const q=norm(AP.q).trim(); renderActPick(); const _i=$('#actq'); if(_i){_i.focus(); _i.setSelectionRange(_i.value.length,_i.value.length);} return;}
  if(t.dataset&&t.dataset.ac&&AC){ AC[t.dataset.ac]=t.value; const p=$('#acprev'); if(p) p.innerHTML=acPrevHtml(); const sp=$('#acsp'); if(sp) sp.innerHTML=spHtml(); return; }
  const k=t.dataset&&t.dataset.ed; if(!k||!ED) return;
  const i=+t.dataset.i;
  if(k==='name') ED.name=t.value;
  else if(k==='emoji') ED.emoji=t.value;
  else if(k==='r'){ED.r=t.value; refreshTotals();}
  else if(k==='pn'){ED.parts[i].n=t.value; const s=$('#sug'+i); if(s) s.innerHTML=sugHtml(i);}
  else if(k==='pq'){ED.parts[i].q=t.value===''?'':+t.value; refreshTotals();}
  else if(k==='pk100'){const ing=ingOf(ED.parts[i]); if(ing) ing.k=+t.value||0; refreshTotals();}
  else if(k==='ph100'){const ing=ingOf(ED.parts[i]); if(ing) ing.h=+t.value||0; refreshTotals();}
  else if(k==='pmk'){ED.parts[i].k=+t.value||0; refreshTotals();}
});
document.addEventListener('change', e=>{
  const t=e.target;
  if(t.dataset&&t.dataset.ac==='vi'&&AC){AC.vi=+t.value; renderActForm(); return;}
  const k=t.dataset&&t.dataset.ed; if(!k||!ED) return;
  const i=+t.dataset.i;
  if(k==='pu'){ED.parts[i].u=t.value; refreshTotals();}
  else if(k==='pcc'){const ing=ingOf(ED.parts[i]); if(ing){ing.c=t.value; ED.parts[i].c=t.value;}}
  else if(k==='t') ED.t=t.value;
  else if(k==='photo' && t.files && t.files[0]){ resize(t.files[0], url=>{ED.photo=url; renderEditor();}); }
});
$('#imp').addEventListener('change', e=>{
  const f=e.target.files[0]; if(!f) return;
  const r=new FileReader();
  r.onload=()=>{
    try{const s=JSON.parse(r.result); if(s&&s.v>=1&&s.v<=3&&s.log&&s.dishes){try{localStorage.setItem(KEY+'_antes_import', JSON.stringify(S));}catch(x){} const _uk=S.set&&S.set.usdaKey; S=migrate(s); if(S.set) delete S.set.usdaKey; if(_uk) S.set.usdaKey=_uk; save(); closeSheet(); render(); toast('Datos importados');} else toast('Archivo no válido');}
    catch(err){toast('Archivo no válido');}
  };
  r.readAsText(f); e.target.value='';
});

render();
const APP_VERSION = '9.0.3';   /* debe coincidir con VERSION en sw.js */
function showUpdate(w){
  if($('#upd')) return;
  const d=document.createElement('div'); d.id='upd';
  d.innerHTML='Hay una versión nueva de Medida. <button id="updgo">Actualizar</button><button id="updno" class="ghost">Luego</button>';
  document.body.appendChild(d);
  $('#updgo').onclick=()=>{ w.postMessage('SKIP_WAITING'); d.textContent='Actualizando…'; };
  $('#updno').onclick=()=>d.remove();
}
if('serviceWorker' in navigator && location.protocol.startsWith('http')){
  const hadCtl=!!navigator.serviceWorker.controller; let reloading=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(!hadCtl||reloading) return; reloading=true; location.reload(); });
  navigator.serviceWorker.register('sw.js').then(reg=>{
    const chk=()=>reg.update().catch(()=>{});
    chk(); document.addEventListener('visibilitychange',()=>{ if(!document.hidden) chk(); });
    if(reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
    reg.addEventListener('updatefound',()=>{ const nw=reg.installing; if(!nw) return;
      nw.addEventListener('statechange',()=>{ if(nw.state==='installed' && navigator.serviceWorker.controller) showUpdate(nw); }); });
  }).catch(()=>{});
}
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden && !$('#sheet').classList.contains('on')) render(); });
