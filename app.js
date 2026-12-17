'use strict';
/* NutriBalance — app de aprendizaje de porciones. Todo se guarda en el móvil (localStorage). Depende de data.js */
const KEY = 'medida_v1';
const SLOTS = [
  {id:'des', n:'Desayuno',     c:'#D9A441'},
  {id:'ent', n:'Tentempié',    c:'#A8B9A5'},
  {id:'com', n:'Almuerzo',     c:'#2F5D4C'},
  {id:'mer', n:'Merienda',     c:'#5E86A8'},
  {id:'cen', n:'Cena',         c:'#8A7BA0'},
  {id:'beb', n:'Bebidas',      c:'#4F9AA0'}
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
function catalog(){return CATALOG.map(([name,emoji,t,list,x],j)=>({id:'c'+j,name,emoji,t,ej:1,r:1,parts:mkParts(list),...(x||{})}));}
const TODAY0 = '2000-01-01';
function migrate(s){
  if(s.v===1){
    s.dishes=(s.dishes||[]).filter(d=>!d.ej).map(d=>({...d,r:1,t:'',parts:d.parts.map(p=>p.ing?p:{n:p.n,k:p.k,c:p.c,man:1})}));
    s.dishes=catalog().concat(s.dishes); s.v=2;
  }
  if(!s.cust) s.cust=[];
  if(!s.cap) s.cap=[]; if(!s.prof) s.prof={}; if(!s.seg) s.seg=[]; if(!s.hyd) s.hyd={};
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
  /* v11.4: «Mis habituales» (comidas y actividades guardadas para repetir). Campo nuevo y opcional; no toca ningún registro anterior. */
  if(!s.hab||typeof s.hab!=='object') s.hab={m:[],a:[]}; if(!Array.isArray(s.hab.m)) s.hab.m=[]; if(!Array.isArray(s.hab.a)) s.hab.a=[];
  /* v11.2: los desayunos con variantes pasan a ser pocos platos con opciones. (1) Se retiran los 37 platos «uno por variante» que dio v11.1
     (ids c62–c98) si se llegaron a guardar. (2) Los platos originales que ahora tienen opciones (c0, c1, c2, c3, c5) se sustituyen por su nueva
     versión SOLO si siguen llamándose como el original (si el usuario los editó, no se tocan). Mantienen su id; los registros de días pasados no cambian. */
  if(!s.catV2){
    s.dishes=s.dishes.filter(d=>!/^c(6[2-9]|[7-9]\d)$/.test(d.id));
    if(Number.isInteger(s.catSeen)&&s.catSeen>62) s.catSeen=62;
    const OLD={c0:'Tostada con aceite y tomate',c1:'Tostada con jamón serrano y aceite',c2:'Tostada con mantequilla y mermelada',c3:'Café con leche con 2 sobres de azúcar',c5:'Cereales con leche'};
    s.dishes=s.dishes.map(d=>{ if(OLD[d.id]&&d.name===OLD[d.id]&&!d.opts){ const j=+d.id.slice(1); return {...catalog()[j],fav:d.fav}; } return d; });
    s.catV2=1;
  }
  /* v11.3: guarniciones. Platos originales que ahora preguntan la guarnición (o el nº de huevos): misma regla, solo si siguen con su nombre original. */
  if(!s.catV3){
    const OLD3={c26:'Pechuga de pollo a la plancha',c27:'Lomo de cerdo a la plancha',c28:'Albóndigas en salsa',c29:'Ternera con tomate',c30:'Filete empanado',c31:'Hamburguesa con pan',c33:'Salmón a la plancha',c34:'Boquerones fritos',c35:'Pescaíto frito variado',c37:'Sardinas a la plancha',c44:'Huevos fritos con patatas',c45:'Tortilla francesa (2 huevos)'};
    s.dishes=s.dishes.map(d=>{ if(OLD3[d.id]&&d.name===OLD3[d.id]&&!d.opts){ const j=+d.id.slice(1); return {...catalog()[j],fav:d.fav}; } return d; });
    s.catV3=1;
  }
  /* v11.1: platos del catálogo añadidos después de que el usuario guardara sus datos (catSeen = nº de platos ya ofrecidos; los datos
     antiguos tenían 62). Solo se añaden los posteriores: un plato del catálogo que el usuario borró no reaparece. */
  const seen = Number.isInteger(s.catSeen) ? s.catSeen : 62;
  if(seen<CATALOG.length){ const have=new Set(s.dishes.map(d=>d.id)); catalog().forEach((d,j)=>{ if(j>=seen&&!have.has(d.id)) s.dishes.push(d); }); }
  s.catSeen=CATALOG.length;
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
  return {v:3, set:{tope:2000, pasos:6000, min:20, hc:10}, goals:[{from:TODAY0,kcal:2000,p:null,hc:null,f:null,act:null,src:'general'}], dishes:catalog(), catSeen:CATALOG.length, catV2:1, catV3:1, log:{}, body:[], cust:[], favA:[], actCust:[], hab:{m:[],a:[]}, cap:[], prof:{}, seg:[], hyd:{}};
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
function toast(m){const t=$('#toast'); t.textContent=m; t.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('on'),Math.max(3500,Math.min(7000,m.length*60)));}

/* ---------- rejilla de platos con buscador y filtros ---------- */
const PF = {q:'', t:''};
function filt(list,f){
  const q=norm(f.q).trim();
  return list.filter(d=>(!f.t || (f.t==='mios' ? !d.ej : f.t==='fav' ? d.fav : d.t===f.t)) && (!q || norm(d.name).includes(q)));
}
function gridHtml(list,f,act){
  const L=filt(list,f).sort((a,b)=>a.name.localeCompare(b.name,'es'));
  if(!L.length) return '<div class="empty">Ningún plato coincide. Prueba otra palabra o crea uno nuevo.</div>';
  return '<div class="grid">'+L.map(d=>`<button class="dish" data-act="${act}" data-id="${d.id}">${d.photo?`<img src="${d.photo}" alt="">`:`<div class="em">${esc(d.emoji||'🍽️')}</div>`}<b>${d.fav?'★ ':''}${esc(d.name)}</b><span>${fmt(dK(effDish(d,optInit(d))))} calorías</span></button>`).join('')+'</div>';
}
function chipsHtml(f,act){
  return '<div class="pills sm">'+[['','Todos']].concat(TYPES).map(([k,l])=>`<button class="${f.t===k?'on':''}" data-act="${act}" data-v="${k}">${l}</button>`).join('')+'</div>';
}

/* ---------- vistas ---------- */
let TAB='hoy', LASTTAB='';
const NAVI={hoy:['house','Inicio'],platos:['utensils','Comidas'],act:['activity','Actividad'],sem:['chart-no-axes-column','Evolución']};
function chrome(){
  document.querySelectorAll('nav button').forEach(b=>{ if(b.dataset.v&&NAVI[b.dataset.v]) b.innerHTML=ic(NAVI[b.dataset.v][0],22)+'<span>'+NAVI[b.dataset.v][1]+'</span>'; else if(b.classList.contains('navset')) b.innerHTML=ic('settings',22)+'<span>Ajustes</span>'; });
  const g=document.querySelector('.gear'); if(g) g.innerHTML=ic('settings',20);
}
function render(){
  if(!document.querySelector('nav button svg')) chrome();
  $('#fecha').textContent = new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'});
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on', b.dataset.v===TAB));
  const v = {hoy:vHoy, platos:vPlatos, act:vAct, sem:vSem}[TAB];
  const mn=$('#main'); mn.innerHTML = v(); mn.dataset.tab=TAB;
  if(TAB!==LASTTAB){ mn.classList.remove('enter'); void mn.offsetWidth; mn.classList.add('enter'); LASTTAB=TAB; window.scrollTo(0,0); }
  if(TAB==='hoy') animateRings();
  const fab = document.querySelector('.fab'); if(fab) fab.remove();   /* v11: sin botón flotante; los anillos y los accesos rápidos ya añaden */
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
  const has=goal>0, pct=has?g/goal*100:0, MC=2*Math.PI*15;
  const badge = !has ? '<span class="mf">Sin objetivo configurado</span>'
    : g>=goal ? `<span class="mf ok">✓ Alcanzado${g>goal?' · superado en '+fR(g-goal)+' g':''}</span>`
    : `<span class="mf">Te quedan ${fR(goal-g)} g</span>`;
  const off=(MC*(1-(has?Math.min(1,pct/100):0))).toFixed(1);
  return `<div class="mac"><svg class="mr" viewBox="0 0 40 40" aria-hidden="true"><circle class="mr-bg" cx="20" cy="20" r="15"/><circle class="mr-f" cx="20" cy="20" r="15" stroke="${color}" stroke-dasharray="${MC.toFixed(1)}" style="--o:${off};--c:${MC.toFixed(1)}" stroke-dashoffset="${off}" transform="rotate(-90 20 20)"/></svg>
    <div class="mh"><b>${label}</b><span class="mv">${fR(g)} g</span><span class="ms">${has?`de ${fR(goal)} g · <b>${Math.round(pct)}%</b>`:''}</span></div>${badge}</div>`;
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
  const rem = hasI ? (tot<=G.kcal ? `Te quedan <b>${fmt(G.kcal-tot)}</b>` : `Te has pasado en <b>${fmt(tot-G.kcal)}</b>`) : '';
  const remA = hasA ? (kn<=G.act ? `Te faltan <b>${fmt(G.act-kn)}</b>` : `Objetivo superado en <b>${fmt(kn-G.act)}</b>`) : '';
  const cfg = '<button class="btn small ghost" data-act="settings">Poner objetivo</button>';
  const ringI = `<div class="rcard${pI>=100?' done':''}" data-act="ringFood" role="button" tabindex="0" aria-label="Añadir comida"><span class="tap" aria-hidden="true">${ic('plus',18)}</span>${ringSvg('in',pI,'#E3B08C',hasI,'Ingesta: '+Math.round(pI)+' por ciento del objetivo')}
    <h3>${ic('utensils',16)} Comida</h3><div class="rn"><b>${fmt(tot)}</b> calorías</div>
    ${hasI?`<div class="rs">${rem}</div>`:`<div class="rs">Aún no tienes objetivo</div>${cfg}`}</div>`;
  const ringA = `<div class="rcard${pA>=100?' done':''}" data-act="ringAct" role="button" tabindex="0" aria-label="Registrar ejercicio"><span class="tap" aria-hidden="true">${ic('plus',18)}</span>${ringSvg('ac',pA,'#B9D0BD',hasA,'Actividad: '+Math.round(pA)+' por ciento del objetivo')}
    <h3>${ic('activity',16)} Ejercicio</h3><div class="rn"><b>${fmt(kn)}</b> calorías</div>
    ${hasA?`<div class="rs">${remA}</div>`:`<div class="rs">Aún no tienes objetivo</div>${cfg}`}</div>`;
  const E=4*pTot+4*hcTot+9*fTot, sh=x=>E>0?Math.round(x/E*100):0;
  const energy = E>0 ? `<div class="en"><div class="stk"><i style="width:${4*pTot/E*100}%;background:#5E86A8"></i><i style="width:${4*hcTot/E*100}%;background:#D9A441"></i><i style="width:${9*fTot/E*100}%;background:#C58B68"></i></div>
    <div class="mut">${inc?'(parcial: faltan datos de proteínas o grasas) ':''}Reparto de la energía: proteínas ${sh(4*pTot)} % · hidratos ${sh(4*hcTot)} % · grasas ${sh(9*fTot)} %. <i>Es la composición de lo comido, no el porcentaje del objetivo; no incluye alcohol ni fibra.</i></div></div>` : '';
  const macros = `<h3 class="sub">Nutrientes de hoy</h3>
    <div class="macs">${macroRow('Proteínas','#5E86A8',pTot,G.p,inc)}${macroRow('Hidratos','#D9A441',hcTot,G.hc,inc)}${macroRow('Grasas','#C58B68',fTot,G.f,inc)}</div>
    <div class="mut" style="margin-top:6px">${fR(hcTot/hcR())} raciones de hidratos</div>${energy}
    ${inc?'<div class="hint warm">Algunos registros (antiguos, medidas manuales o ingredientes propios) no tienen proteínas o grasas: esos totales pueden estar por debajo de lo real.</div>':''}
    ${(G.p>0||G.hc>0||G.f>0)?'':'<div class="mut" style="margin-top:6px">Los objetivos de nutrientes no están configurados (Ajustes → Opciones avanzadas).</div>'}`;
  /* barra clásica por comidas y categorías */
  const scale=Math.max(G.kcal||0,tot,1), tp=(G.kcal||0)/scale*100;
  const segs=ents.map(e=>`<i style="width:${eK(e)/scale*100}%;background:${slotOf(e.slot).c}"></i>`).join('');
  const legend=SLOTS.map(s=>{const k=sum(ents.filter(e=>e.slot===s.id).map(eK)); return k?`<span><span class="dot" style="background:${s.c}"></span>${s.n} ${fmt(k)}</span>`:'';}).join('');
  const ct={}; ents.forEach(e=>e.parts.forEach(p=>{ct[p.c||'resto']=(ct[p.c||'resto']||0)+p.k*e.mult;}));
  const cats=Object.entries(ct).sort((a,b)=>b[1]-a[1]);
  const catHtml=cats.map(([k,v])=>`<div class="cat"><b>${CATS[k]?CATS[k][0]:k}</b><div class="tr"><i style="width:${v/tot*100}%;background:${CATS[k]?CATS[k][1]:'#999'}"></i></div><em>${fmt(v)}</em></div>`).join('');
  const tip = cats.length ? `<div class="hint">💡 ${TIPS[cats[0][0]]||''}</div>` : '';
  const perDish = ents.length ? `<h3 class="sub">Qué aporta cada cosa</h3>`+ents.map(e=>`<div class="cat"><b style="width:auto;flex:1;font-weight:500">${esc(e.name)}${e.mult!==1?' ×'+multTxt(e.mult):''}</b><em style="width:auto;text-align:right">${fmt(eK(e))} cal · prot. ${eInc(e)&&!e.parts.some(p=>p.p!=null)?'—':fR(eP(e))} g · hidr. ${fR(eH(e))} g · grasas ${eInc(e)&&!e.parts.some(p=>p.f!=null)?'—':fR(eF(e))} g</em></div>`).join('') : '';
  const extra = tot ? `<h3 class="sub">Qué ha sumado más hoy</h3><div class="bar">${segs}${G.kcal>0?`<div class="tope" style="left:calc(${tp}% - 1.5px)"></div>`:''}</div><div class="legend">${legend}</div>
    <div style="margin-top:10px">${catHtml}</div>${tip}` : '';
  const details = `<details class="card adv"><summary>Más detalles de hoy: nutrientes y reparto</summary>${macros}${perDish}${extra}</details>`;
  /* registro del día */
  const foodList=SLOTS.map(s=>{
    const es=ents.filter(e=>e.slot===s.id); if(!es.length) return '';
    return `<div class="slot"><span><span class="dot" style="background:${s.c}"></span>${s.n}</span><span>${fmt(sum(es.map(eK)))} calorías</span></div>`+
    es.map(e=>`<div class="ent"><div class="em">${esc(e.emoji||'🍽️')}</div><div class="tx">${esc(e.name)}${e.mult!==1?' ×'+multTxt(e.mult):''}</div><div class="k">${fmt(eK(e))}</div><button class="x" data-act="editEntry" data-id="${e.id}" aria-label="Editar ${esc(e.name)}" title="Editar">✎</button><button class="x" data-act="delEntry" data-id="${e.id}" aria-label="Quitar ${esc(e.name)}" title="Quitar">✕</button></div>`).join('');
  }).join('');
  const actList=acts.map(x=>actRow(x,d)).join('');
  const hh=new Date().getHours(), greet=hh<6?'Buenas noches':hh<13?'Buenos días':hh<21?'Buenas tardes':'Buenas noches';
  const sumLine = (ents.length||acts.length||D.p) ? `${ents.length} ${ents.length===1?'comida registrada':'comidas registradas'} · ${fmt(tot)} calorías${acts.length?` · ${fmt(mins)} min de ejercicio`:''}` : 'Aún no has registrado nada hoy.';
  const quick = `<div class="quick">
    <button data-act="qAdd">${ic('utensils',26)}<span>Añadir comida</span></button>
    <button data-act="qAct">${ic('activity',26)}<span>Registrar ejercicio</span></button>
    <button data-act="qSteps">${ic('footprints',26)}<span>Añadir pasos</span></button></div>
    <button class="habbtn" data-act="habOpen" data-slot="">${ic('star',20)} Mis habituales</button>`;
  /* «Tus objetivos diarios»: cuánto llevas, cuánto te queda y si estás cerca (sin juicios) */
  const gRow=(label,have,goal,unit,kind)=>{
    if(!(goal>0)) return '';
    const pc=have/goal*100, left=goal-have;
    const st = kind==='food' ? (have>goal ? `Has superado tu objetivo de hoy en ${fmt(have-goal)}` : pc>=85 ? `Estás cerca de tu objetivo · te quedan ${fmt(left)}` : `Te quedan ${fmt(left)}`)
                              : (have>=goal ? '✓ Objetivo conseguido' : pc>=80 ? `Casi lo tienes · te faltan ${fmt(left)}` : `Te faltan ${fmt(left)}`);
    return `<div class="grow"><div class="gh"><b>${label}</b><span>Llevas <b>${fmt(have)}</b> de ${fmt(goal)} ${unit}</span></div>
      <div class="pbar" role="progressbar" aria-label="${label}" aria-valuenow="${Math.min(100,Math.round(pc))}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.min(100,pc)}%"></i></div><div class="gs">${st}</div></div>`;
  };
  const goalsHtml = (hasI||hasA) ? gRow('Calorías de comida',tot,G.kcal,'calorías','food')+gRow('Calorías de ejercicio',kn,G.act,'calorías','act') : '';
  const goalsCard = `<div class="card"><h2>Tus objetivos diarios</h2>${goalsHtml||`<div class="mut">Aún no tienes objetivos. Son una referencia para ti, no una obligación.</div><button class="btn small ghost" data-act="settings" style="margin-top:8px">Poner objetivos</button>`}</div>`;
  return `<div class="hello"><h2 class="serif">${greet}</h2><p>${sumLine}</p></div>
  <div class="rings">${ringI}${ringA}</div>
  <div class="ringsug"><button data-act="sgOpen">${ic('sparkles',20)}<span>¿Qué me sugieres comer hoy?</span></button><button data-act="coachOpen">${ic('activity',20)}<span>Necesito un empujón</span></button></div>
  <p class="note ringnote">Toca un círculo para añadir comida o ejercicio. El ejercicio no se resta de la comida: son dos objetivos distintos.</p>
  ${quick}
  ${habitosCard()}
  ${capCard()}
  ${stepsCard()}
  <div class="cols"><div class="col">
  <div class="card"><h2>${ic('utensils',16)} Lo que has comido hoy</h2>${foodList||'<div class="empty">Todavía no has añadido comidas hoy. Toca el círculo de comida.</div>'}</div>
  <div class="card acard"><h2>${ic('activity',16)} Tu actividad de hoy</h2>${actList||'<div class="empty">Todavía no has apuntado ejercicio hoy.</div>'}
    ${acts.length?`<div class="astat two"><div><b>${fmt(mins)}</b><small>minutos</small></div><div><b>${fmt(kn)}</b><small>calorías</small></div></div>`:''}</div>
  </div><div class="col">
  ${goalsCard}
  ${details}
  </div></div>
  <p class="note">Cifras orientativas (valores típicos redondeados, sin verificar uno a uno). NutriBalance sirve para aprender a ver lo que suma cada cosa, no para juzgar.</p>`;
}
function actRow(x,d){
  const k=actOf(x), est = x.met>0 ? (x.kg>0 ? `≈ ${fmt(k.n)} calorías` : 'sin calorías (falta el peso)') : (x.legacy ? 'sin estimar (registro antiguo)' : 'sin calorías estimadas');
  const meta=[x.dist>0?rr(x.dist)+' km':'', x.nota].filter(Boolean).map(esc).join(' · ');
  return `<div class="ent"><div class="em ai">${actIc(x,22)}</div><div class="tx">${esc(x.n)}<small>${x.min} min${meta?' · '+meta:''}${x.ts&&x.ts.length>10?' · '+x.ts.slice(11,16):''}</small><small><b>${est}</b></small></div><button class="x" data-act="repAct" data-id="${x.id}" data-d="${d}" aria-label="Repetir ${esc(x.n)}" title="Repetir">↻</button><button class="x" data-act="editAct" data-id="${x.id}" data-d="${d}" aria-label="Editar ${esc(x.n)}" title="Editar">✎</button><button class="x" data-act="delAct" data-id="${x.id}" data-d="${d}" aria-label="Quitar ${esc(x.n)}" title="Quitar">✕</button></div>`;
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
  const wmins=sum(wl.map(x=>sum((x.a||[]).map(y=>y.min)))), wmG=G.wmin>0?`<div class="bar" style="height:12px"><i style="width:${Math.min(100,wmins/G.wmin*100)}%;background:#668575"></i></div><div class="mut">${fmt(wmins)} de ${fmt(G.wmin)} min esta semana (${Math.round(wmins/G.wmin*100)} %)</div>`:`<div class="mut">${fmt(wmins)} min de actividad esta semana · «Sin objetivo semanal configurado»</div>`;
  const acts=dayActs(d).slice().sort((a,b)=>(a.ts||'')<(b.ts||'')?-1:1);
  const quick=quickActs().map(a=>`<button class="qa" data-act="actPick" data-id="${a.id}">${actIc({aid:a.id},16)} ${esc(a.n)}</button>`).join('');
  const hist=[]; for(let i=1;i<=14;i++){const k=ymd(addDays(new Date(),-i)); const A=dayActs(k); if(A.length) hist.push(`<div class="cat"><b style="width:auto;flex:1;font-weight:500">${k.slice(8)}/${k.slice(5,7)} · ${A.length} ${A.length===1?'sesión':'sesiones'}</b><em style="width:auto">${fmt(sum(A.map(x=>x.min)))} min · ${fmt(sum(A.map(x=>actOf(x).n)))} kcal</em></div>`);}
  const wsteps=wl.map(x=>x.p||0), wlab=wd.map((x,i)=>'LMXJVSD'[i]);
  const pS=D.p||0, goalS=+S.set.pasos||0, pctS=goalS>0?Math.round(pS/goalS*100):0;
  return `<div class="bigacts"><button class="bigact" data-act="openAct">${ic('activity',30)}<b>Registrar ejercicio</b><small>Caminar, nadar, gimnasio…</small></button>
    <button class="bigact alt" data-act="stepsOpen">${ic('footprints',30)}<b>Añadir mis pasos</b><small>El número del móvil</small></button></div>
  ${coachCard()}
  ${stepsCard()}
  <div class="card"><h2>${ic('activity',16)} Ejercicio de hoy</h2>${acts.map(x=>actRow(x,d)).join('')||'<div class="empty">Todavía no has apuntado ejercicio hoy.</div>'}
    <div class="mut">Total hoy: ${fmt(sum(acts.map(x=>x.min)))} min · ≈ ${fmt(sum(acts.map(x=>actOf(x).n)))} calorías${G.act>0?` · objetivo ${fmt(G.act)}`:''}</div></div>
  <div class="card"><h2>Pasos de la semana</h2>${barsHtml(wsteps,wlab,wd.map(()=>goalS),'#668575','plain')}<div class="mut">${goalS>0?'La línea marca tu objetivo diario. ':''}${pasosMed?`Media de los días con pasos: ${stepsFmt(pasosMed)}.`:'Aún no hay pasos esta semana.'}</div></div>
  <div class="card"><h2>Constancia</h2>
    <div class="big">${nAct} <small>de 7 días con actividad esta semana</small></div>
    <div class="dots">${dots}</div>
    <div class="streak">${st>0?`🔥 Racha: <b>${st}</b> ${st===1?'día seguido':'días seguidos'}`:'Sin racha todavía: un día con actividad la empieza.'}</div>
    ${wmG}</div>
  ${hist.length?`<div class="card"><h2>Últimos 14 días</h2>${hist.join('')}</div>`:''}
  <details class="card adv"><summary>Cómo se calculan las calorías</summary><p class="mut" style="margin:8px 0 0">kcal/min = MET × 3,5 × peso(kg) / 200. Los MET son del Compendio de Actividad Física 2024 (pacompendium.com). <b>Bruto</b> incluye lo que gastarías igualmente en reposo (1 MET); <b>neto</b> resta ese 1 MET y es la cifra que se muestra. Es una estimación para una persona media. Un día cuenta como activo con al menos ${stepsFmt(S.set.pasos)} o ${S.set.min} min de ejercicio. Los pasos no se convierten en calorías.</p></details>`;
}
/* pasos: formato español con punto de millares (fmt() no agrupa los de 4 cifras) */
const stepsNum = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const stepsFmt = n => stepsNum(n)+' pasos';
function stepsCard(){
  const D=getDay(ymd()), p=D.p||0, g=+S.set.pasos||0, pc=g>0?Math.round(p/g*100):0;
  return `<div class="card steps" data-act="stepsOpen" role="button" tabindex="0" aria-label="Añadir mis pasos"><h2>${ic('footprints',16)} Pasos de hoy</h2>
    <div class="stepsbig"><b>${stepsNum(p)}</b>${g>0?` <span>de ${stepsNum(g)} pasos</span>`:' <span>pasos</span>'}</div>
    ${g>0?`<div class="pbar" role="progressbar" aria-valuenow="${Math.min(100,pc)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${Math.min(100,pc)}%"></i></div>
    <div class="mut">${p>=g?'✓ Objetivo de pasos alcanzado':'Faltan '+stepsFmt(g-p)} · ${pc} %</div>`:`<div class="mut">Puedes fijar un objetivo de pasos en Ajustes.</div>`}
  </div>`;
}
function openSteps(){
  const D=getDay(ymd()), p=D.p||0;
  setSheet(`<h2>¿Cuántos pasos has dado hoy?</h2>
    ${p?`<div class="hint">Hoy ya tienes apuntados <b>${stepsFmt(p)}</b>. Escribe la cifra total de hoy para <b>actualizarla</b>: no se suma a la anterior.</div>`:`<p class="mut">Mira el número en el contador de pasos de tu móvil y escríbelo aquí.</p>`}
    <input id="pasos" class="stepsin" type="text" inputmode="numeric" autocomplete="off" value="${p?stepsNum(p):''}" placeholder="6.250" aria-label="Número de pasos de hoy">
    <div class="stepsfmt" id="stepsfmt">${p?stepsFmt(p):''}</div>
    <div class="row"><button class="btn big" data-act="pasosSave">Guardar pasos</button></div>
    <details class="adv"><summary>¿Dónde puedes consultar tus pasos?</summary>
      <p class="mut">Muchos móviles cuentan los pasos solos. Suelen verse en la aplicación de salud o de actividad del teléfono (por ejemplo, «Salud» en un iPhone; «Google Fit», «Samsung Health» u otra, según la marca, en Android) y también en pulseras o relojes. La pantalla cambia según el modelo. Si no la encuentras, puedes dejarlo en blanco y anotarlo otro día.</p></details>
    <div class="row"><button class="btn ghost" data-act="closeSheet">Cancelar</button></div>`);
  focusSel('#pasos');
}
function parseSteps(s){
  s=String(s||'').trim(); if(!s) return {err:'Escribe el número de pasos.'};
  if(/[,]/.test(s)||/[^0-9.\s]/.test(s)) return {err:'Escribe solo el número de pasos, por ejemplo 6250.'};
  const v=+s.replace(/[.\s]/g,''); if(!Number.isFinite(v)||v<0) return {err:'Introduce un número de pasos válido.'};
  if(v>100000) return {err:'Ese número de pasos parece demasiado alto. Revísalo.'};
  return {v};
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
/* ---------- registrar actividad (v11): pocas opciones, sin términos técnicos ----------
   Las actividades habituales usan variantes YA existentes del catálogo (Compendio 2024); no se inventan MET.
   Esfuerzo → variante: Suave / Moderada / Intensa (índices en a.v). */
const SIMPLE_ACT = [
  {k:'cam', id:'cam', n:'Caminar',  ic:'footprints',   verb:'caminado',   lv:[2,3,4]},   /* 4 km/h · 4,5–5,5 km/h · 5,6–6,3 km/h */
  {k:'pas', id:'cam', n:'Pasear',   ic:'trees',        verb:'paseado',    lv:[1],  one:1}, /* 3,2–3,9 km/h */
  {k:'cor', id:'cor', n:'Correr',   ic:'person-standing', verb:'corrido', lv:[1,3,5]},   /* 6,4–6,8 · 8,0–8,4 · 9,7–10,1 km/h */
  {k:'bic', id:'bic', n:'Bicicleta',ic:'bike',         verb:'pedaleado',  lv:[0,1,2]},   /* paseo · 16–19 · 19–22 km/h */
  {k:'gim', id:'pes', n:'Gimnasio', ic:'dumbbell',     verb:'entrenado',  lv:[0,1,2]},   /* pesas 3,5 · 5,0 · 6,0 */
  {k:'nat', id:'nat', n:'Natación', ic:'waves',        verb:'nadado',     lv:[4,1,2]},   /* espalda recreativa · recreativa · crol vigoroso */
  {k:'sen', id:'sen', n:'Senderismo',ic:'mountain',    verb:'caminado por el campo', lv:[0,1,3]} /* lento · normal · con mochila */
];
/* v11.4: para el resto de ejercicios del catálogo con varias variantes (salvo «Vida diaria», donde las variantes son tareas distintas, no esfuerzos)
   se ofrecen igualmente Suave / Moderada / Intensa. Criterio mecánico, sin inventar valores: se ordenan las variantes por su MET del Compendio
   y se toma la más baja (Suave), la central (Moderada) y la más alta (Intensa). Con solo dos valores distintos: Suave e Intensa.
   La variante exacta (con su nombre original) sigue visible y modificable en «Ver detalles y más opciones». */
function autoSimple(a){
  if(!a||!a.v||a.v.length<2||a.c==='dia'||a.id==='_new') return null;
  const ix=a.v.map((v,i)=>[i,+v[1]]).filter(x=>x[1]>0).sort((p,q)=>p[1]-q[1]||p[0]-q[0]), u=[];
  ix.forEach(x=>{ if(!u.length||u[u.length-1][1]!==x[1]) u.push(x); });
  if(u.length<2) return null;
  return {k:'_a', id:a.id, n:a.n, ic:null, verb:'dedicado', auto:1, lv:u.length===2?[u[0][0],u[1][0]]:[u[0][0],u[Math.floor(u.length/2)][0],u[u.length-1][0]]};
}
const lbOf = s => s.lb || (s.lv.length>=3?['Suave','Moderada','Intensa']:s.lv.length===2?['Suave','Intensa']:['Moderada']);
const LVL_HELP = {Suave:'puedes hablar con facilidad mientras haces ejercicio.', Moderada:'respiras algo más rápido, pero puedes conversar.', Intensa:'te cuesta mantener una conversación.'};
/* categorías comprensibles de «Otros ejercicios» (solo agrupan; no cambian los datos de ACT) */
const OTH = [['dep','Deportes'],['casa','Ejercicio en casa'],['aire','Al aire libre'],['otros','Otros']];
const IN_CASA = ['cin','bie','ael','rem','esc','aer','dan'], IN_AIRE = ['cam','cor','bic'];
function othOf(a){ if(a.c==='dep') return 'dep'; if(a.c==='ent'||IN_CASA.includes(a.id)) return 'casa'; if(a.c==='nat'||IN_AIRE.includes(a.id)) return 'aire'; return 'otros'; }
function openAct(){
  setSheet(`<h2>¿Qué actividad has hecho?</h2>
    <div class="bigbtns two">${SIMPLE_ACT.map(s=>`<button class="bigbtn" data-act="actSimple" data-k="${s.k}"><span class="bi">${ic(s.ic,28)}</span><b>${s.n}</b></button>`).join('')}
      <button class="bigbtn" data-act="actOthers"><span class="bi">${ic('sparkles',28)}</span><b>Otros ejercicios</b></button></div>
    <button class="btn big alt" data-act="stepsOpen" style="width:100%;margin-top:14px">${ic('footprints',24)} Añadir mis pasos</button>
    <button class="btn ghost" data-act="habOpen" style="width:100%;margin-top:10px">${ic('star',22)} Mis habituales</button>
    <div class="row"><button class="btn ghost" data-act="closeSheet">Cancelar</button></div>`);
}
function openOthers(){AP={cat:quickActs().length?'rec':'dep',q:''}; renderActPick();}
function renderActPick(){
  const q=norm(AP.q).trim();
  const fav=quickActs(), isF=id=>(S.favA||[]).includes(id);
  const list=q?allActs().filter(a=>norm(a.n).includes(q)):(AP.cat==='rec'?fav:AP.cat==='per'?[]:allActs().filter(a=>othOf(a)===AP.cat));
  setSheet(`<button class="bk" data-act="openAct">${ic('chevron-left',20)} Atrás</button><h2>Otros ejercicios</h2>
    <input id="actq" class="search" type="search" placeholder="Buscar ejercicio…" value="${esc(AP.q)}" autocomplete="off" aria-label="Buscar ejercicio">
    ${q?'':`<div class="pills sm">${(fav.length?[['rec','★ Mis ejercicios']]:[]).concat(OTH).map(([k,l])=>`<button class="${AP.cat===k?'on':''}" data-act="actcat" data-v="${k}">${l}</button>`).join('')}</div>`}
    ${!q&&AP.cat==='otros'?`<button class="btn" data-act="actCustom" style="width:100%;margin:6px 0">+ Otra actividad (escribo el nombre)</button>`:''}
    <div id="actgrid" class="grid">${list.map(a=>`<button class="dish" data-act="actPick" data-id="${a.id}"><div class="em">${actIc({aid:a.id},26)}</div><b>${isF(a.id)?'★ ':''}${esc(a.n)}</b></button>`).join('')||'<div class="empty">No encuentro nada con ese nombre.</div>'}</div>`);
}
/* x = registro (o habitual) con aid, vl, sk… → actividad del catálogo y flujo simple con el que se hizo */
function actForEntry(x){
  let a=allActs().find(y=>y.id===x.aid);
  if(!a && x.legacy) a=ACT.find(y=>y.id===(/Natación/.test(x.n)?'nat':'pes'));
  if(!a) a={id:'_new',n:x.n,e:x.e||'⭐',c:'per',v:[['Personalizada',+x.met>0?+x.met:0]]};
  return a;
}
function simpleFor(x,a){
  if(!x.sk) return null;
  const vi=Math.max(0,a.v.findIndex(v=>v[0]===x.vl));
  const s = x.sk==='_a' ? autoSimple(a) : (SIMPLE_ACT.find(z=>z.k===x.sk&&z.id===a.id)||null);
  return s&&s.lv.includes(vi)?s:null;
}
function startAct(a,e,simple){
  AC={a, vi:0, min:e?'':'30', kg:defKg(), dist:'', date:ymd(), time:nowHM(), nota:'', eid:null, od:null, simple:simple||null, lvl:1, rep:0};
  if(!AC.simple && !e) AC.simple=autoSimple(a);
  if(AC.simple){ const L=AC.simple.lv; AC.lvl=L.length>=3?1:0; AC.vi=L[AC.lvl]; }
  if(e){ AC.eid=e.id||null; AC.od=e.od||null; AC.min=e.min; AC.kg=e.kg||defKg(); AC.dist=e.dist||''; AC.date=e.date||ymd(); AC.time=(e.ts||'').slice(11,16)||nowHM(); AC.nota=e.nota||''; AC.rep=e.rep?1:0;
    const j=a.v.findIndex(x=>x[0]===e.vl); AC.vi=j>=0?j:0; if(a.id==='_new'&&e.met) AC.cm=e.met;
    if(!AC.simple) AC.simple=simpleFor(e,a);
    if(AC.simple){ const m=AC.simple.lv.indexOf(AC.vi); AC.lvl=m>=0?m:0; } }
  if(a.id==='_new'){AC.cn=AC.cn||''; AC.cm=AC.cm||'';}
  renderActForm();
}
function acKcal(){ const met = AC.a.id==='_new' ? +AC.cm : +AC.a.v[AC.vi][1]; return {met, ...actKcal(met,+AC.kg,+AC.min)}; }
/* La falta de peso o de un valor fiable NUNCA impide guardar: solo deja la actividad sin calorías estimadas. */
function acPrevHtml(){
  const k=acKcal();
  if(!(+AC.min>0)) return 'Escribe cuántos minutos.';
  if(!(k.met>0)) return 'Se guardará sin calorías: para este ejercicio no hay un cálculo fiable.';
  if(!(+AC.kg>0)) return 'Se guardará sin calorías: falta tu peso (es opcional; puedes añadirlo en «Ver detalles»).';
  return `Calorías estimadas: <b>≈ ${fmt(k.n)}</b>`;
}
function acDetHtml(){
  const k=acKcal(); if(!(k.met>0)||!(+AC.min>0)||!(+AC.kg>0)) return '';
  return `Peso usado: ${AC.kg} kg · calorías totales ${fmt(k.g)} (de ellas ${fmt(k.n)} por encima de estar en reposo) · MET ${k.met}.`;
}
function spHtml(){
  const a=AC.a; if(!(a.d && +AC.dist>0 && +AC.min>0)) return '';
  const v=+AC.dist/(+AC.min/60), j=a.v.findIndex(x=>x[3]>0 && v>=x[2] && v<x[3]);
  return `<div class="mut">Velocidad media ≈ ${rr(v)} km/h${j>=0&&j!==AC.vi?` · <button class="lnk" data-act="actUseVar" data-v="${j}">usar «${esc(a.v[j][0])}»</button>`:''}</div>`;
}
function renderActForm(){
  const a=AC.a, isNew=a.id==='_new', fav=(S.favA||[]).includes(a.id), S_=AC.simple;
  const verb = S_ ? S_.verb : 'dedicado';
  const LB = S_ ? lbOf(S_) : [];
  const lvl = S_&&S_.lv.length>1 ? `<p class="q">¿Con qué esfuerzo?</p><div class="pills big">${S_.lv.map((_,i)=>`<button class="${AC.lvl===i?'on':''}" data-act="acLvl" data-v="${i}" aria-pressed="${AC.lvl===i}">${LB[i]}</button>`).join('')}</div>
    <ul class="lvh">${LB.map(l=>`<li><b>${l}:</b> ${LVL_HELP[l]}</li>`).join('')}</ul>` : '';
  const vsel = (!S_ && !isNew && a.v.length>1) ? `<p class="q">¿Qué tipo?</p><label class="unit"><select data-ac="vi" aria-label="Tipo de actividad">${a.v.map((v,i)=>`<option value="${i}" ${i===AC.vi?'selected':''}>${esc(v[0])}</option>`).join('')}</select></label>` : '';
  const newf = isNew ? `${AC.ref?`<div class="hint warm">Para este ejercicio no hay un valor de gasto fiable en nuestra base: se guardará sin calorías.</div>`:''}<label>Nombre del ejercicio<input data-ac="cn" value="${esc(AC.cn||'')}" placeholder="Por ejemplo, petanca" autocomplete="off"></label>` : '';
  const notes = [AC.ref?esc(AC.ref):'', a.note?esc(a.note):'', a.v.some(v=>/sin contrastar/.test(v[0]))?'Algunos valores de esta actividad no están contrastados con el Compendio.':''].filter(Boolean).join(' ');
  setSheet(`<button class="bk" data-act="${AC.eid?'closeSheet':AC.rep?'habOpen':(S_&&!S_.auto?'openAct':'actOthers')}">${ic('chevron-left',20)} ${AC.eid?'Cancelar':'Atrás'}</button>
    <h2>${S_&&S_.ic?ic(S_.ic,28):actIc({aid:a.id},28)} ${esc(isNew?(AC.cn||'Otra actividad'):(S_&&S_.n)||a.n)}${AC.rep?' <small class="mut">(repetir)</small>':''}</h2>
    ${newf}
    <p class="q">¿Cuánto tiempo has ${verb}?</p>
    <div class="stepper"><button class="stp" data-act="acStep" data-v="-5" aria-label="Menos tiempo">${ic('minus',26)}</button><input data-ac="min" type="number" inputmode="numeric" value="${esc(AC.min)}" placeholder="30" aria-label="Minutos"><span class="unitlbl">min</span><button class="stp" data-act="acStep" data-v="5" aria-label="Más tiempo">${ic('plus',26)}</button></div>
    <div class="pills">${[15,30,45,60].map(m=>`<button class="${+AC.min===m?'on':''}" data-act="acMin" data-v="${m}" aria-pressed="${+AC.min===m}">${m} min</button>`).join('')}</div>
    ${lvl}${vsel}
    <div class="kc" id="acprev">${acPrevHtml()}</div>
    <details class="adv" ${AC.eid||AC.rep?'open':''}><summary>Ver detalles y más opciones</summary>
      <div id="acdet" class="mut">${acDetHtml()}</div>
      <label>Día<input data-ac="date" type="date" value="${esc(AC.date)}" max="${ymd()}"></label>
      <label>Hora<input data-ac="time" type="time" value="${esc(AC.time)}"></label>
      <label>Tu peso en kilos (opcional; solo sirve para calcular calorías)<input data-ac="kg" type="number" step="0.1" inputmode="decimal" value="${esc(AC.kg)}" placeholder="Por ejemplo, 72"></label>
      ${a.d?`<label>Distancia en km (opcional)<input data-ac="dist" type="number" step="0.1" inputmode="decimal" value="${esc(AC.dist)}"></label><div id="acsp">${spHtml()}</div>`:''}
      <label>Nota (opcional)<input data-ac="nota" value="${esc(AC.nota)}" placeholder="Lo que quieras recordar"></label>
      ${(S_&&a.v.length>1)?`<label>Tipo exacto de la lista<select data-ac="vi">${a.v.map((v,i)=>`<option value="${i}" ${i===AC.vi?'selected':''}>${esc(v[0])} — MET ${v[1]}${v[4]?' ('+v[4]+')':''}</option>`).join('')}</select></label>`:''}
      ${isNew?`<label>Esfuerzo propio (avanzado, MET de 1 a 20; déjalo en blanco si no lo conoces)<input data-ac="cm" type="number" step="0.1" inputmode="decimal" value="${esc(AC.cm||'')}"></label><p class="mut">Número que pones tú; no está verificado.</p>`:''}
      ${notes?`<p class="mut">${notes}</p>`:''}
      ${isNew?'':`<button class="btn ghost small" data-act="favAct" style="margin-top:8px">${fav?'★ En mis ejercicios':'☆ Guardar en mis ejercicios'}</button>`}
    </details>
    <div class="row"><button class="btn big" data-act="actSave">${AC.eid?'Guardar cambios':'Guardar actividad'}</button></div>`);
}
function saveAct(){
  const a=AC.a, isNew=a.id==='_new';
  const min=Math.round(+AC.min), kgTxt=String(AC.kg==null?'':AC.kg).trim(), kg=kgTxt===''?0:+kgTxt;
  if(isNew && !(AC.cn||'').trim()){toast('Ponle un nombre al ejercicio'); return;}
  let cm=0; if(isNew && String(AC.cm==null?'':AC.cm).trim()!==''){ cm=+AC.cm; if(!(cm>=1&&cm<=20)){toast('El esfuerzo propio debe estar entre 1 y 20, o déjalo en blanco'); return;} }
  if(!(min>0)||min>1440){toast('Escribe cuántos minutos (por ejemplo, 30)'); return;}
  if(kgTxt!==''&&!(kg>=20&&kg<=400)){toast('Revisa tu peso (entre 20 y 400 kilos) o déjalo en blanco'); return;}
  if(!AC.date||AC.date>ymd()){toast('Ese día no es válido'); return;}
  let act=a, newCust=null;
  if(isNew){ const nm=AC.cn.trim(); act=(S.actCust||[]).find(x=>norm(x.n)===norm(nm)&&(+x.v[0][1]||0)===cm);
    if(!act){ act={id:'u_'+uid(),n:nm,e:'⭐',c:'per',v:[[cm>0?'MET propio':'Personalizada',cm]],custom:1}; S.actCust.push(act); newCust=act; } }
  const v=act.v[isNew?0:AC.vi], met=+v[1]>0?+v[1]:null;
  const ent={id:AC.eid||uid(), aid:act.id, n:(AC.simple&&AC.simple.k==='pas')?'Pasear':(AC.simple&&AC.simple.k==='gim')?'Gimnasio':act.n, e:act.e, vl:act.v.length>1||(isNew&&cm>0)?v[0]:'', met, cod:v[4]||'', min, kg:kg>0?kg:null, dist:+AC.dist>0?+AC.dist:0, ts:AC.date+'T'+(AC.time||'12:00'), nota:(AC.nota||'').trim(), sk:AC.simple?(AC.simple.auto?'_a':AC.simple.k):''};
  const dNew=AC.date, freshNew=!S.log[dNew], od=AC.od, editing=!!AC.eid;
  const oldEnt = editing ? ((getDay(od).a||[]).find(x=>x.id===AC.eid)||null) : null;
  const hadKg=Object.prototype.hasOwnProperty.call(S.set,'kg'), prevKg=S.set.kg;
  if(editing){ const o=ensureDay(od); o.a=o.a.filter(x=>x.id!==AC.eid); }
  ensureDay(dNew).a.push(ent);
  if(kg>0) S.set.kg=kg;
  save(); closeSheet(); render();
  UNDO={ fn(){ const D=S.log[dNew]; if(D) D.a=(D.a||[]).filter(x=>x.id!==ent.id); if(freshNew) dropEmptyDay(dNew);
      if(oldEnt) ensureDay(od).a.push(oldEnt);
      if(newCust) S.actCust=S.actCust.filter(x=>x!==newCust);
      if(hadKg) S.set.kg=prevKg; else delete S.set.kg; },
    hab: editing?null:{k:'a',e:ent} };
  const kc=actOf(ent), calc=ent.met>0&&ent.kg>0;
  snack(editing?'Cambios guardados':(calc?'Registro guardado · ≈ '+fmt(kc.n)+' calorías':'Actividad guardada. No se han calculado las calorías porque falta información'),
    [['undo','Deshacer']].concat(editing?[]:[['saveHab','★ Guardar como habitual']]));
}
function spark(data,unit){
  if(data.length<2) return '<div class="empty">Hacen falta al menos 2 registros para ver la línea.</div>';
  const v=data.map(x=>x.v), mn=Math.min(...v), mx=Math.max(...v), r=(mx-mn)||1, W=300, H=60;
  const pts=data.map((x,i)=>`${(i/(data.length-1)*(W-10)+5).toFixed(1)},${(H-8-(x.v-mn)/r*(H-16)).toFixed(1)}`).join(' ');
  const first=v[0], last=v[v.length-1], dif=last-first;
  return `<svg class="sp" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="#183D32" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>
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
  const prevW=wd.map(x=>addDays(x,-7)), ptots=prevW.map(x=>dayTotal(ymd(x))).filter(t=>t>0);
  const pmed=ptots.length?sum(ptots)/ptots.length:0;
  const wm=wd.map(x=>sum(dayActs(ymd(x)).map(y=>y.min))), pm=prevW.map(x=>sum(dayActs(ymd(x)).map(y=>y.min)));
  const trend=(cur,prev,unit)=>{ if(!(cur>0)&&!(prev>0)) return '<span class="tv mut">sin datos</span>'; if(!(prev>0)) return '<span class="tv mut">semana anterior sin datos</span>'; if(!(cur>0)) return '<span class="tv mut">esta semana sin datos</span>'; const dd=cur-prev, pc=Math.round(dd/prev*100); return `<span class="tv">${ic(dd>0?'arrow-up-right':dd<0?'arrow-down-right':'minus',16)} ${dd>0?'+':''}${fmt(dd)} ${unit} (${pc>0?'+':''}${pc} %)</span>`; };
  const cmp=`<div class="card cmp"><h2>${ic('trending-up',16)} Esta semana frente a la anterior</h2>
    <div class="cmpg"><div><small>Ingesta media (días con registro)</small><b>${media?fmt(media):'—'}<i> kcal</i></b>${trend(media,pmed,'kcal')}<em>antes: ${pmed?fmt(pmed)+' kcal':'—'}</em></div>
    <div><small>Actividad total</small><b>${fmt(sum(wm))}<i> min</i></b>${trend(sum(wm),sum(pm),'min')}<em>antes: ${sum(pm)?fmt(sum(pm))+' min':'—'}</em></div></div>
    <p class="note" style="margin:8px 0 0">Solo se comparan los datos registrados; una subida o bajada no es buena ni mala por sí misma.</p></div>`;
  return `${cmp}${histCard()}${habitosCard()}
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
const SLOT_IC={des:'coffee',ent:'apple',com:'utensils',mer:'cookie',cen:'moon',beb:'glass-water'};
/* paso 1 del registro: elegir la comida (5 botones grandes) */
function openSlotPicker(){
  setSheet(`<h2>¿Qué comida quieres añadir?</h2><div class="bigbtns">${SLOTS.map(s=>`<button class="bigbtn" data-act="pickSlot" data-v="${s.id}"><span class="bi">${ic(SLOT_IC[s.id],28)}</span><b>${s.n}</b>${ic('chevron-right',22,'go')}</button>`).join('')}</div>
    <div class="row"><button class="btn ghost" data-act="closeSheet">Cancelar</button></div>`);
}
function openAdd(slot){AD={tab:slot==='beb'?'food':'dishes', sel:null, mult:1, slot:slot||autoSlot(), q:'', t:'', fixed:!!slot}; FA.slot=AD.slot; FA.fixed=!!slot; FA.sel=null; FA.q=''; FA.cat=''; FA.bg='all'; renderAdd();}
function qtxt(p,f){return (p.man||!(p.q>0)) ? '' : ' · '+rr(p.q*f)+' '+(p.u||'g');}
const MULT_L={0.5:'Medio plato',1:'1 plato',1.5:'1 plato y medio',2:'2 platos'};
const slotBack = () => AD.fixed ? `<button class="bk" data-act="backSlot">${ic('chevron-left',20)} Cambiar comida</button>` : '';
function renderAdd(){
  if(AD.tab==='food' && !AD.sel){ FA.sel=null; return renderFoodAdd(); }
  const sn=slotOf(AD.slot).n;
  if(!AD.sel){
    const body = AD.tab==='dishes'
      ? `<input id="aq" class="search" type="search" placeholder="Buscar plato…" value="${esc(AD.q)}" autocomplete="off" aria-label="Buscar plato">
         <div id="achips"${AD.q.trim()?' hidden':''}>${chipsHtml(AD,'achip')}</div><div id="agrid">${gridHtml(S.dishes,AD,'pick')}</div>
         <button class="btn ghost small" data-act="newDish" style="margin-top:12px">+ Crear un plato nuevo</button>`
      : `<div class="grid">${MEASURES.map(d=>`<button class="dish" data-act="pick" data-id="${d.id}"><div class="em">${esc(d.emoji)}</div><b>${esc(d.name)}</b><span>${fmt(dK(d))} kcal</span></button>`).join('')}</div>`;
    setSheet(`${slotBack()}<h2>${AD.fixed?esc(sn)+': ¿qué has tomado?':'¿Qué has comido?'}</h2>
      <div class="tabs"><button class="${AD.tab==='dishes'?'on':''}" data-act="addtab" data-v="dishes">Platos</button><button data-act="addtab" data-v="food">Buscar alimento</button><button class="${AD.tab==='meas'?'on':''}" data-act="addtab" data-v="meas">Medidas</button></div>${body}`);
  } else {
    const d0=AD.sel; if(!AD.o) AD.o=optInit(d0);
    const d=effDish(d0,AD.o), r=Math.max(1,+d.r||1), k=dK(d)*AD.mult;
    const ML=d0.ml||MULT_L, mults=Object.keys(ML).map(m=>`<button class="${AD.mult===+m?'on':''}" data-act="mult" data-v="${m}">${ML[m]}</button>`).join('');
    const slots=SLOTS.map(s=>`<button class="${AD.slot===s.id?'on':''}" data-act="slot" data-v="${s.id}">${s.n}</button>`).join('');
    const rows=d.parts.map(p=>`<div class="cat"><b style="width:auto;flex:1">${esc(p.n)}<small class="mut">${qtxt(p,AD.mult/r)}</small></b><em style="width:auto">${fmt(pk(p)/r*AD.mult)} kcal</em></div>`).join('');
    setSheet(`<button class="bk" data-act="backAdd">${ic('chevron-left',20)} Atrás</button>
      <h2>${esc(d.emoji||'')} ${esc(d.name)}</h2>
      ${optHtml(d0,AD.o)}
      ${d0.nomult?'':`<p class="q">${d0.ml?'¿Cuántos?':'¿Cuánto has comido?'}</p><div class="pills big">${mults}</div>`}
      ${AD.fixed?'':`<p class="q">¿A qué comida?</p><div class="pills">${slots}</div>`}
      <details class="adv"><summary>Ver detalles</summary>${rows}<div class="mut">${fR(dH(d)*AD.mult/hcR())} raciones de hidratos${curGoal().kcal>0?` · ${Math.round(k/curGoal().kcal*100)} % del objetivo diario`:''}</div></details>
      <div class="addbar"><div class="kc" id="addprev">Suma <b>${fmt(k)} calorías</b></div>
      <button class="btn big" data-act="confirmAdd">${AD.fixed?'Añadir a '+esc(sn):'Añadir'}</button></div>`,true);
  }
}


/* ---------- opciones de un plato (v11.2) ---------- */
function optInit(d){
  return (d.opts||[]).map(g=>{
    if(g.t==='swap'){ const id=d.parts[g.p].ing; return Math.max(0,g.pick.findIndex(x=>x[1]===id)); }
    if(g.t==='amt'){ const q=+d.parts[g.p].q; let b=0,bd=1e9; g.pick.forEach((x,i)=>{const e=Math.abs(x[1]-q); if(e<bd){bd=e;b=i;}}); return b; }
    if(g.t==='count'){ return Math.min(g.max||99,Math.max(g.min||0,Math.round(d.parts[g.p].q/g.per))); }
    if(g.t==='scale'){ return Math.max(0,g.pick.findIndex(x=>x[1]===1)); }
    if(g.t==='side'){ return g.def>=0 ? {k:g.ids.indexOf(g.def)+1,s:1} : {k:0,s:1}; }
    if(g.t==='sweet'){ const sp=d.parts.find(p=>g.kinds.some(k=>k[1]===p.ing)); if(!sp) return {k:0,n:1};
      const k=g.kinds.findIndex(x=>x[1]===sp.ing); return {k:k+1,n:Math.max(1,Math.round(sp.q/g.kinds[k][2]))}; }
    return 0; });
}
function optParts(d,o){
  if(!(d.opts&&d.opts.length)||!o) return d.parts;
  let parts=d.parts.map(p=>({...p}));
  const sw=[];
  d.opts.forEach((g,i)=>{ if(g.t==='sweet') parts=parts.filter(p=>!g.kinds.some(k=>k[1]===p.ing)); });
  d.opts.forEach((g,i)=>{
    const v=o[i];
    if(g.t==='swap'){ const ing=ING[g.pick[v][1]]; Object.assign(parts[g.p],{ing:ing.id,n:ing.n,c:ing.c,u:ing.liq?'ml':'g'}); }
    else if(g.t==='amt'){ parts[g.p].q=g.pick[v][1]; }
    else if(g.t==='count'){ parts[g.p].q=v*g.per; }
    else if(g.t==='scale'){ g.ps.forEach(j=>{ parts[j].q=parts[j].q*g.pick[v][1]; }); }
    else if(g.t==='side'&&v.k>0){ const f=SIZES[v.s][1]; SIDES[g.ids[v.k-1]][1].forEach(([id,q])=>{ const ing=ING[id]; sw.push({ing:id,n:ing.n,q:q*f,u:ing.liq?'ml':'g',c:ing.c}); }); }
    else if(g.t==='sweet'&&v.k>0){ const k=g.kinds[v.k-1], ing=ING[k[1]]; sw.push({ing:ing.id,n:ing.n,q:v.n*k[2],u:'g',c:ing.c}); }
  });
  return parts.concat(sw);
}
/* descripción corta de lo elegido, para el nombre del registro: «Café con leche (desnatada, 2 sobres de azúcar)» */
function optText(d,o){
  if(!(d.opts&&d.opts.length)||!o) return '';
  const bits=[]; d.opts.forEach((g,i)=>{ const v=o[i];
    if(g.t==='swap') bits.push(g.pick[v][0].toLowerCase());
    else if(g.t==='amt') bits.push(g.pick[v][0].toLowerCase()+(/aceite/i.test(g.q)?' de aceite':/leche/i.test(g.q)?' de leche':''));
    else if(g.t==='count') bits.push(v+' '+(v===1?g.unit:g.unitP));
    else if(g.t==='scale'){ if(g.pick[v][1]!==1) bits.push(g.pick[v][0].toLowerCase()+' relleno'); }
    else if(g.t==='side') bits.push(v.k===0?'sin guarnición':'con '+SIDES[g.ids[v.k-1]][0].toLowerCase()+(v.s!==1?' ('+SIZES[v.s][0].toLowerCase()+')':''));
    else if(g.t==='sweet') bits.push(v.k===0?g.none.toLowerCase():v.n+' '+(v.n===1?g.unit:g.unitP)+' de '+g.kinds[v.k-1][0].toLowerCase());
  }); return bits.join(', ');
}
const effDish=(d,o)=>({...d,parts:optParts(d,o)});
function selDish(d){ AD.sel=d; AD.mult=1; AD.o=optInit(d); }
function optHtml(d,o){
  return (d.opts||[]).map((g,i)=>{
    const v=o[i], pills=(arr,cur,act,extra)=>`<div class="pills big">${arr.map((x,j)=>`<button class="${cur===j?'on':''}" data-act="${act}" data-i="${i}" data-v="${j}">${esc(x)}</button>`).join('')}</div>`;
    const step=(n,unit,unitP,act)=>`<div class="stepper"><button class="stp" data-act="${act}" data-i="${i}" data-v="-1" aria-label="Menos">${ic('minus',26)}</button><div class="cnt"><b>${n}</b> <span>${n===1?unit:unitP}</span></div><button class="stp" data-act="${act}" data-i="${i}" data-v="1" aria-label="Más">${ic('plus',26)}</button></div>`;
    let h=`<p class="q">${esc(g.q)}</p>`;
    if(g.t==='swap'||g.t==='amt'||g.t==='scale') h+=pills(g.pick.map(x=>x[0]),v,'optSet');
    else if(g.t==='count') h+=step(v,g.unit,g.unitP,'optStep');
    else if(g.t==='side') h+=pills(['Sin guarnición'].concat(g.ids.map(j=>SIDES[j][0])),v.k,'optSide')+(v.k>0?`<p class="q">¿Cuánta guarnición?</p>`+pills(SIZES.map(x=>x[0]),v.s,'optSideSize'):'');
    else if(g.t==='sweet') h+=pills([g.none].concat(g.kinds.map(k=>k[0])),v.k,'optSweet')+(v.k>0?step(v.n,g.unit,g.unitP,'optSweetN'):'');
    return h; }).join('');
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
    <h2 class="sec">Tus objetivos diarios</h2>
    <p class="mut" style="margin-top:0">Son una referencia para ti, no una obligación. Si no quieres usar alguno, déjalo vacío. Conviene fijarlos con el médico o el dietista.</p>
    <label>Calorías de comida al día<input id="g_kcal" type="number" inputmode="numeric" value="${v(G.kcal)}" placeholder="Por ejemplo, 1800"></label>
    <label style="margin-top:10px">Calorías de ejercicio al día<input id="g_act" type="number" inputmode="numeric" value="${v(G.act)}" placeholder="Por ejemplo, 200"></label>
    <label style="margin-top:10px">Pasos al día<input id="s_pasos" type="number" inputmode="numeric" value="${S.set.pasos}"></label>
    <h2 class="sec">Mi peso</h2>
    <label>Tu peso en kilos (opcional; solo sirve para calcular las calorías del ejercicio)<input id="s_kg" type="number" step="0.1" inputmode="decimal" value="${v(+S.set.kg||defKg())}" placeholder="Por ejemplo, 72"></label>
    <div class="row" style="margin-top:14px"><button class="btn big" data-act="saveSettings">Guardar</button></div>
    <button class="btn ghost" data-act="guideOpen" style="width:100%;margin-top:10px">Guía paso a paso</button>
    <button class="btn ghost" data-act="introOpen" style="width:100%;margin-top:10px">Ver la ayuda inicial</button>
    <details class="adv"><summary>Opciones avanzadas</summary>
      <div class="row"><label>Proteínas (g)<input id="g_p" type="number" inputmode="numeric" value="${v(G.p)}"></label><label>Hidratos (g)<input id="g_hc" type="number" inputmode="numeric" value="${v(G.hc)}"></label><label>Grasas (g)<input id="g_f" type="number" inputmode="numeric" value="${v(G.f)}"></label></div>
      <label>Minutos de ejercicio a la semana<input id="g_wmin" type="number" inputmode="numeric" value="${v(G.wmin)}"></label>
      <div class="mut">La fibra no se puede fijar como objetivo: la base de alimentos no tiene datos de fibra.</div>
      <label style="margin-top:8px">Quién ha fijado los objetivos<select id="g_src">${['general','personal','profesional'].map(k=>`<option value="${k}" ${G.src===k?'selected':''}>${SRC[k]}</option>`).join('')}</select></label>
      <div class="mut" style="margin-top:6px">Al cambiarlos se guarda uno nuevo desde hoy; los días anteriores conservan el suyo.</div>
      ${hist}
      <label style="margin-top:8px">Minutos de ejercicio para contar un día como activo<input id="s_min" type="number" inputmode="numeric" value="${S.set.min}"></label>
      <label style="margin-top:8px">Gramos de hidratos por ración (10 g es lo habitual en España)<input id="s_hc" type="number" inputmode="numeric" value="${hcR()}"></label>
      <label style="margin-top:8px">Clave de USDA FoodData Central (opcional, gratuita; se guarda solo en este móvil)<input id="s_usda" value="${esc(S.set.usdaKey||'')}" autocomplete="off"></label>
    </details>
    <details class="adv"><summary>Copia de seguridad y privacidad</summary>
      <div class="row"><button class="btn ghost" data-act="importData">Importar datos</button><button class="btn ghost" data-act="exportData">Exportar datos</button></div>
      <p class="mut">NutriBalance v${APP_VERSION}. Tus datos están solo en este móvil. No hay cuentas, ni anuncios, ni seguimiento. Solo se envía a Internet el texto que escribes al buscar un alimento.</p>
      <button class="btn ghost" data-act="wipe" style="width:100%;color:#a33a20">Borrar todos mis datos</button></details>`);
}
function openChooser(){
  setSheet(`<h2>¿Qué quieres apuntar?</h2><div class="choose"><button data-act="chooseFood"><span>${ic('utensils',30)}</span>Comida</button><button data-act="openAct" class="alt"><span>${ic('activity',30)}</span>Actividad</button></div>`);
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

/* ---------- v11.4: confirmación con «Deshacer» y «Mis habituales» ----------
   «Deshacer» revierte SOLO la operación recién hecha (borra por id el registro añadido; si fue una edición, devuelve el registro anterior; si el día
   se creó con ese registro y queda vacío, lo quita). Solo existe una acción deshacible a la vez y caduca con el aviso (10 s). */
let UNDO=null, snackT;
function snack(msg,btns,ms){
  const el=$('#snack'); if(!el){ toast(msg); return; }
  el.innerHTML='<span class="sm">'+esc(msg)+'</span><span class="sb">'+(btns||[]).map(b=>`<button data-act="${b[0]}">${esc(b[1])}</button>`).join('')+'</span>';
  el.classList.add('on'); clearTimeout(snackT); snackT=setTimeout(hideSnack,ms||10000);
}
function hideSnack(){ const el=$('#snack'); if(el) el.classList.remove('on'); clearTimeout(snackT); UNDO=null; }
function dropEmptyDay(d){ const D=S.log[d]; if(D && !(D.m||[]).length && !(D.a||[]).length && !D.p && !(D.sw||[]).length && !(D.gy||[]).length) delete S.log[d]; }
function recordMeal(entry,calTxt,allowHab){
  const d=ymd(), fresh=!S.log[d];
  ensureDay(d).m.push(entry); save(); closeSheet(); render();
  UNDO={ fn(){ const D=S.log[d]; if(D) D.m=D.m.filter(e=>e.id!==entry.id); if(fresh) dropEmptyDay(d); }, hab: allowHab?{k:'m',e:entry}:null };
  snack('Registro guardado · '+calTxt, [['undo','Deshacer']].concat(allowHab?[['saveHab','★ Guardar como habitual']]:[]));
}
const habKcal = h => sum(h.parts.map(p=>p.k))*h.mult;
const multTxt = m => String(m).replace('.',',');
let HB={slot:null}, HQ=null;
function openHab(slot){ HB={slot:slot||null}; renderHab(); }
function renderHab(){
  const H=S.hab, cx=HB.slot;
  const ms=H.m.slice().sort((a,b)=>(cx?(b.slot===cx)-(a.slot===cx):0)||slotIdx(a.slot)-slotIdx(b.slot));
  const mRows=ms.map(h=>`<div class="hab"><div class="hi"><span class="em">${esc(h.emoji||'🍽️')}</span><span><b>${esc(h.name)}${h.mult!==1?' ×'+multTxt(h.mult):''}</b><small>${esc(slotOf(h.slot).n)} · ${fmt(habKcal(h))} calorías</small></span></div>
    <div class="hr"><button class="btn small" data-act="habAdd" data-id="${h.id}">Añadir${cx&&cx!==h.slot?' a '+esc(slotOf(cx).n):''}</button><button class="lnk" data-act="habQty" data-id="${h.id}">Cambiar cantidad</button><button class="lnk" data-act="habDel" data-k="m" data-id="${h.id}">Quitar</button></div></div>`).join('');
  const aRows=H.a.map(h=>`<div class="hab"><div class="hi"><span class="em">${actIc({aid:h.aid},24)}</span><span><b>${esc(h.n)}</b><small>${h.min} min</small></span></div>
    <div class="hr"><button class="btn small" data-act="habRep" data-id="${h.id}">Repetir</button><button class="lnk" data-act="habDel" data-k="a" data-id="${h.id}">Quitar</button></div></div>`).join('');
  setSheet(`<h2>${ic('star',22)} Mis habituales</h2>
    ${(H.m.length||H.a.length)?'':'<p class="mut">Aún no tienes habituales. Cuando añadas una comida o un ejercicio, pulsa «Guardar como habitual» y aparecerá aquí para repetirlo en un toque.</p>'}
    ${H.m.length?`<p class="q">Comidas</p>${mRows}`:''}
    ${H.a.length?`<p class="q">Ejercicio</p>${aRows}`:''}
    <div class="row"><button class="btn ghost" data-act="closeSheet">Cerrar</button></div>`);
}
function addHab(id,r,slot){
  const h=S.hab.m.find(x=>x.id===id); if(!h) return;
  const e={id:uid(), slot, name:h.name, emoji:h.emoji, mult:Math.round(h.mult*r*100)/100, parts:h.parts.map(p=>({...p})), t:Date.now()};
  recordMeal(e, fmt(habKcal(h)*r)+' calorías', false);
}
function renderHabQty(){
  const h=S.hab.m.find(x=>x.id===HQ.id); if(!h){ renderHab(); return; }
  const RL=[[0.5,'La mitad'],[1,'Igual'],[1.5,'Una vez y media'],[2,'El doble']];
  setSheet(`<button class="bk" data-act="habOpen">${ic('chevron-left',20)} Atrás</button><h2>${esc(h.emoji||'')} ${esc(h.name)}</h2>
    <p class="q">¿Cuánto vas a tomar esta vez?</p><div class="pills big">${RL.map(([r,l])=>`<button class="${HQ.r===r?'on':''}" data-act="habR" data-v="${r}" aria-pressed="${HQ.r===r}">${l}</button>`).join('')}</div>
    <p class="q">¿A qué comida?</p><div class="pills">${SLOTS.map(s=>`<button class="${HQ.slot===s.id?'on':''}" data-act="habSlot" data-v="${s.id}" aria-pressed="${HQ.slot===s.id}">${s.n}</button>`).join('')}</div>
    <div class="addbar"><div class="kc">Suma <b>${fmt(habKcal(h)*HQ.r)} calorías</b></div><button class="btn big" data-act="habGo">Añadir</button></div>`,true);
}
function habSave(){
  const u=UNDO; if(!u||!u.hab) return; const H=S.hab, e=u.hab.e;
  if(u.hab.k==='m'){
    if(H.m.some(x=>x.name===e.name&&x.slot===e.slot&&x.mult===e.mult)){ hideSnack(); toast('Ya está en «Mis habituales»'); return; }
    H.m.push({id:'hm'+uid(), name:e.name, emoji:e.emoji||'🍽️', slot:e.slot, mult:e.mult, parts:e.parts.map(p=>({...p}))});
  } else {
    if(H.a.some(x=>x.aid===e.aid&&x.vl===e.vl&&x.min===e.min&&x.sk===e.sk)){ hideSnack(); toast('Ya está en «Mis habituales»'); return; }
    H.a.push({id:'ha'+uid(), aid:e.aid, sk:e.sk||'', vl:e.vl||'', n:e.n, e:e.e, min:e.min, met:e.met, cod:e.cod||'', dist:e.dist||0});
  }
  save(); hideSnack(); toast('Guardado en «Mis habituales»');
}
function habDel(k,id){
  const L=S.hab[k], i=L.findIndex(x=>x.id===id); if(i<0) return; const it=L[i];
  L.splice(i,1); save(); renderHab();
  UNDO={ fn(){ if(!S.hab[k].some(x=>x.id===id)) S.hab[k].splice(Math.min(i,S.hab[k].length),0,it); }, hab:null, after:renderHab };
  snack('Quitado de «Mis habituales»',[['undo','Deshacer']],7000);
}

/* ---------- v11.4: ayuda inicial (3 pantallas, opcional, no vuelve a salir) ---------- */
const INTRO=[['utensils','Añade lo que comes','Toca el círculo de comida y elige desayuno, almuerzo o cena. Verás las calorías al momento.'],
  ['activity','Registra tu actividad','Caminar, nadar, gimnasio… Dinos cuánto tiempo y con qué esfuerzo.'],
  ['footprints','Anota tus pasos','Mira el contador de tu móvil y escribe el número. Solo lleva unos segundos.']];
function openIntro(i){
  i=i||0; const [ico,t,tx]=INTRO[i], last=i===INTRO.length-1;
  setSheet(`<div class="intro"><div class="ib" aria-hidden="true">${ic(ico,56)}</div><p class="ip">${i+1} de ${INTRO.length}</p><h2>${t}</h2><p class="it">${tx}</p>
    <div class="idots" aria-hidden="true">${INTRO.map((_,j)=>`<i class="${j===i?'on':''}"></i>`).join('')}</div>
    <button class="btn big" data-act="${last?'closeSheet':'introNext'}" data-i="${i+1}">${last?'Empezar':'Continuar'}</button>
    ${last?`<button class="btn ghost" data-act="guideOpen" style="width:100%;margin-top:10px">Ver la guía paso a paso</button>`:`<button class="btn ghost" data-act="closeSheet" style="width:100%;margin-top:10px">Saltar</button>`}</div>`);
}
function maybeIntro(){
  if(S.intro||$('#sheet').classList.contains('on')) return;
  if(typeof nDays==='function' && nDays(S)>0) return;
  S.intro=1; save(); openIntro(0);   /* se marca como vista al mostrarla: aunque la cierre de cualquier modo, no vuelve a salir */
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
  return `Resumen semanal (NutriBalance)\n${lines}\nDías activos: ${wd.filter(x=>isActive(ymd(x))).length}/7 · Racha: ${streak()}${lb?`\nÚltimo registro (${lb.d}): ${lb.peso?lb.peso+' kg':''}${lb.peso&&lb.cin?' · ':''}${lb.cin?lb.cin+' cm cintura':''}`:''}\n(kcal orientativas)`;
}
function download(name,text){
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text],{type:'application/json'})); a.download=name; document.body.appendChild(a); a.click(); a.remove();
}

function act(a,ds){
  const AL={qFood:'openOnline',qAct:'openAct',qEvo:'tab'};  /* accesos rápidos del inicio: mismas acciones, data-act propio */
  if(AL[a]){ if(a==='qEvo') ds={v:'sem'}; a=AL[a]; }
  switch(a){
    case 'tab': TAB=ds.v; render(); window.scrollTo(0,0); break;
    case 'chooseFood': case 'add': case 'qAdd': case 'ringFood': openSlotPicker(); break;
    case 'pickSlot': openAdd(ds.v); break;
    case 'backSlot': openSlotPicker(); break;
    case 'openAct': openAct(); break;
    case 'ringAct': openAct(); break;
    case 'actOthers': openOthers(); break;
    case 'actSimple': { const s=SIMPLE_ACT.find(x=>x.k===ds.k); const act=ACT.find(x=>x.id===s.id); startAct(act,null,s); break; }
    case 'acLvl': AC.lvl=+ds.v; AC.vi=AC.simple.lv[AC.lvl]; renderActForm(); break;
    case 'acMin': AC.min=String(ds.v); renderActForm(); break;
    case 'acStep': { const q=Math.max(0,(+AC.min||0)+(+ds.v)); AC.min=q?String(q):''; renderActForm(); break; }
    case 'actcat': AP.cat=ds.v; AP.q=''; renderActPick(); break;
    case 'actPick': { const a=allActs().find(x=>x.id===ds.id); if(!a) break; if(a.u){ startAct({id:'_new',n:a.n,e:a.e,c:'per',v:[['Personalizada',0]]}); AC.cn=a.n; AC.ref=a.ref; renderActForm(); } else startAct(a,null,SIMPLE_ACT.find(x=>x.id===a.id&&!x.one)||null); break; }
    case 'actCustom': startAct({id:'_new',n:'Otra actividad',e:'⭐',c:'per',v:[['Personalizada',0]]}); AC.cn=''; renderActForm(); focusSel('[data-ac=cn]'); break;
    case 'actUseVar': AC.vi=+ds.v; renderActForm(); break;
    case 'favAct': { const i=S.favA.indexOf(AC.a.id); if(i>=0) S.favA.splice(i,1); else S.favA.push(AC.a.id); save(); renderActForm(); break; }
    case 'actSave': saveAct(); break;
    case 'editAct': { const D=getDay(ds.d), x=(D.a||[]).find(y=>y.id===ds.id); if(!x) break;
      const a=actForEntry(x);
      startAct(a,{id:x.id,od:ds.d,date:ds.d,ts:x.ts,min:x.min,kg:x.kg,dist:x.dist,nota:x.nota,vl:x.vl,met:x.met,sk:x.sk});
      if(a.id==='_new'){AC.cn=x.n; AC.cm=x.met||''; renderActForm();} break; }
    case 'repAct': { const D=getDay(ds.d), x=(D.a||[]).find(y=>y.id===ds.id); if(!x) break;
      if(x.legacy){toast('Este registro antiguo no se puede repetir: edítalo primero'); break;}
      const a=actForEntry(x); startAct(a,{rep:1,date:ymd(),min:x.min,kg:x.kg,dist:x.dist,nota:x.nota,vl:x.vl,met:x.met,sk:x.sk});
      if(a.id==='_new'){AC.cn=x.n; AC.cm=x.met||''; renderActForm();} break; }
    case 'habOpen': openHab(ds.slot||HB.slot); break;
    case 'habAdd': { const h=S.hab.m.find(x=>x.id===ds.id); if(h) addHab(h.id,1,HB.slot||h.slot); break; }
    case 'habQty': { const h=S.hab.m.find(x=>x.id===ds.id); if(!h) break; HQ={id:h.id,r:1,slot:HB.slot||h.slot}; renderHabQty(); break; }
    case 'habR': HQ.r=+ds.v; renderHabQty(); break;
    case 'habSlot': HQ.slot=ds.v; renderHabQty(); break;
    case 'habGo': addHab(HQ.id,HQ.r,HQ.slot); break;
    case 'habRep': { const h=S.hab.a.find(x=>x.id===ds.id); if(!h) break; const a=actForEntry(h);
      startAct(a,{rep:1,date:ymd(),min:h.min,kg:null,dist:h.dist,vl:h.vl,met:h.met,sk:h.sk}); if(a.id==='_new'){AC.cn=h.n; AC.cm=h.met||''; renderActForm();} break; }
    case 'habDel': habDel(ds.k,ds.id); break;
    case 'saveHab': habSave(); break;
    case 'undo': { const u=UNDO; if(!u||!u.fn) break; u.fn(); hideSnack(); save(); render(); if(u.after&&$('#sheet').classList.contains('on')) u.after(); toast('Registro deshecho'); break; }
    case 'editEntry': openEditEntry(ds.id); break;
    case 'eemult': EE.mult=+ds.v; renderEE(); break;
    case 'eeslot': EE.slot=ds.v; renderEE(); break;
    case 'eesave': { const e=getDay(ymd()).m.find(x=>x.id===EE.id); if(e){e.mult=EE.mult; e.slot=EE.slot; save();} closeSheet(); render(); toast('Registro actualizado'); break; }
    case 'closeSheet': closeSheet(); break;
    case 'introNext': openIntro(+ds.i); break;
    case 'introOpen': openIntro(0); break;
    case 'addtab': AD.tab=ds.v; AD.sel=null; renderAdd(); break;
    case 'achip': AD.t=ds.v; renderAdd(); break;
    case 'pchip': PF.t=ds.v; render(); break;
    case 'pick': selDish(findItem(ds.id)); renderAdd(); break;
    case 'optSet': AD.o[+ds.i]=+ds.v; renderAdd(); break;
    case 'optStep': { const g=AD.sel.opts[+ds.i]; AD.o[+ds.i]=Math.min(g.max||99,Math.max(g.min||0,AD.o[+ds.i]+(+ds.v))); renderAdd(); break; }
    case 'optSweet': { const c=AD.o[+ds.i]; AD.o[+ds.i]={k:+ds.v,n:(c&&c.k===+ds.v)?c.n:1}; } renderAdd(); break;
    case 'optSide': { const c=AD.o[+ds.i]; AD.o[+ds.i]={k:+ds.v,s:c?c.s:1}; renderAdd(); break; }
    case 'optSideSize': AD.o[+ds.i].s=+ds.v; renderAdd(); break;
    case 'optSweetN': { const o=AD.o[+ds.i]; o.n=Math.min(10,Math.max(1,o.n+(+ds.v))); renderAdd(); break; }
    case 'pickDish': AD.tab='dishes'; AD.slot=FA.slot||AD.slot; selDish(findItem(ds.id)); renderAdd(); break;
    case 'backAdd': AD.sel=null; renderAdd(); break;
    case 'mult': AD.mult=+ds.v; renderAdd(); break;
    case 'slot': AD.slot=ds.v; renderAdd(); break;
    case 'confirmAdd': {
      const d0=AD.sel, d=effDish(d0,AD.o||optInit(d0)), r=Math.max(1,+d.r||1), ot=optText(d0,AD.o||optInit(d0));
      recordMeal({id:uid(),slot:AD.slot,name:d.name+(ot?' ('+ot+')':''),emoji:d.emoji,mult:AD.mult,parts:d.parts.map(p=>({i:p.ing||undefined,n:p.n,k:pk(p)/r,c:catOf(p),h:ph(p)/r,p:pp(p)==null?null:pp(p)/r,f:pf(p)==null?null:pf(p)/r})),t:Date.now()}, fmt(dK(d)*AD.mult)+' calorías', true); break; }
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
    case 'pasosSave': { const r=parseSteps($('#pasos').value); if(r.err){ toast(r.err); const h=$('#stepsfmt'); if(h) h.textContent=''; break; } const dd=ensureDay(ymd()), had=dd.p>0; dd.p=Math.round(r.v); save(); closeSheet(); render(); toast(had?'Pasos actualizados: ahora '+stepsFmt(dd.p):'Pasos guardados'); break; }
    case 'stepsOpen': case 'qSteps': openSteps(); break;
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
      if([kcal,p,hc,f,ac,wm].some(x=>x!==null&&!(x>=0))){toast('Escribe solo números positivos en los objetivos'); break;}
      const g={from:ymd(),kcal:kcal>0?kcal:null,p:p>0?p:null,hc:hc>0?hc:null,f:f>0?f:null,act:ac>0?ac:null,wmin:wm>0?wm:null,src:$('#g_src').value};
      const cur=curGoal(), same=['kcal','p','hc','f','act','wmin','src'].every(k=>(cur[k]||null)===(g[k]||null));
      if(!same){ S.goals=S.goals.filter(x=>x.from!==g.from); S.goals.push(g); S.set.tope=g.kcal||0; }
      const kg=+$('#s_kg').value, ps=+$('#s_pasos').value, m=+$('#s_min').value, h=+$('#s_hc').value;
      if(kg>=20&&kg<=400) S.set.kg=kg; if(h>0) S.set.hc=h; if(ps>0) S.set.pasos=ps; if(m>0) S.set.min=m;
      const uk=$('#s_usda').value.trim(); if(uk) S.set.usdaKey=uk; else delete S.set.usdaKey;
      save(); closeSheet(); render(); toast('Ajustes guardados'); break; }
    default: if(typeof onlineAct==='function') onlineAct(a,ds); if(typeof insightsAct==='function') insightsAct(a,ds); if(typeof habitosAct==='function') habitosAct(a,ds); if(typeof helpAct==='function') helpAct(a,ds); if(typeof coachAct==='function') coachAct(a,ds); if(typeof foodAct==='function') foodAct(a,ds); if(typeof storeAct==='function') storeAct(a,ds);
  }
}

document.addEventListener('click', e=>{
  const b=e.target.closest('[data-act]'); if(!b) return;
  if(b.tagName==='LABEL') return;
  act(b.dataset.act, b.dataset);
});
document.addEventListener('input', e=>{
  const t=e.target;
  if(t.id==='pasos'){ const r=parseSteps(t.value); const h=$('#stepsfmt'); if(h) h.textContent=r.err?'':stepsFmt(r.v); return; }
  if(typeof onlineInput==='function' && OS && onlineInput(t)) return;
  if(t.id==='pq'){PF.q=t.value; $('#pgrid').innerHTML=gridHtml(S.dishes,PF,'editDish'); return;}
  if(t.id==='aq'){AD.q=t.value; const ch=$('#achips'); if(ch) ch.hidden=!!t.value.trim(); $('#agrid').innerHTML=gridHtml(S.dishes,AD,'pick'); return;}
  if(t.id==='actq'){AP.q=t.value; const q=norm(AP.q).trim(); renderActPick(); const _i=$('#actq'); if(_i){_i.focus(); _i.setSelectionRange(_i.value.length,_i.value.length);} return;}
  if(t.dataset&&t.dataset.ac&&AC){ AC[t.dataset.ac]=t.value; const p=$('#acprev'); if(p) p.innerHTML=acPrevHtml(); const dd=$('#acdet'); if(dd) dd.innerHTML=acDetHtml(); const sp=$('#acsp'); if(sp) sp.innerHTML=spHtml(); return; }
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
  if(t.dataset&&t.dataset.ac==='vi'&&AC){AC.vi=+t.value; if(AC.simple){ AC.lvl=AC.simple.lv.indexOf(AC.vi); } renderActForm(); return;}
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
window.addEventListener('load',()=>setTimeout(maybeIntro,900));
const APP_VERSION='12.4.0';   /* debe coincidir con VERSION en sw.js */
function showUpdate(w){
  if($('#upd')) return;
  const d=document.createElement('div'); d.id='upd';
  d.innerHTML='Hay una versión nueva de NutriBalance. <button id="updgo">Actualizar</button><button id="updno" class="ghost">Luego</button>';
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

/* elementos pulsables que no son <button> (anillos, tarjeta de pasos): también con teclado */
document.addEventListener('keydown', e=>{ if((e.key==='Enter'||e.key===' ') && e.target.matches && e.target.matches('[role=button][data-act]')){ e.preventDefault(); e.target.click(); } });
