'use strict';
/* Medida — apuntar un alimento suelto (por gramos, ml, medida casera o ración de HC) sin crear un plato. */
let FA = {q:'', sel:null, u:'g', qty:'', slot:null, cat:''};
const faBeb = () => FA.slot==='beb' && typeof AD!=='undefined' && AD && AD.fixed;
const BEB_G = [['all','Todas'],['agua','Agua e infusiones'],['cafe','Café y té'],['leche','Leche y bebidas vegetales'],['zumo','Zumos y refrescos'],['alc','Alcohol']];
function bebGroup(x){
  const id=x.id;
  if(x.alc>0||/^a_/.test(id)||id==='b_cerv0'||id==='vino'||id==='cerv'||id==='dest') return 'alc';
  if('b_agua b_aguam b_infu b_manz'.split(' ').includes(id)) return 'agua';
  if('cafe b_cafd b_espr b_teneg b_teverd'.split(' ').includes(id)) return 'cafe';
  if('leche lechs lechd b_lchoc b_kefir b_soja b_alm b_arroz b_coco v_veg v_bat'.split(' ').includes(id)) return 'leche';
  return 'zumo';
}
function bebList(){
  const q=norm(FA.q).trim(), g=FA.bg||'all';
  return Object.values(ING).filter(x=>x.c==='beb'&&(g==='all'||bebGroup(x)===g)&&(q.length<1||norm(x.n).includes(q))).sort((a,b)=>a.n.localeCompare(b.n,'es'));
}
function foodList(){
  if(faBeb()) return bebList();
  const q=norm(FA.q).trim();
  if(q.length<2){ if(FA.cat==='bol') return Object.values(ING).filter(x=>x.grp==='bol').sort((a,b)=>a.n.localeCompare(b.n,'es')); if(FA.cat==='mis') return S.cust.slice().sort((a,b)=>a.n.localeCompare(b.n,'es')); return []; }
  return Object.values(ING).concat(S.cust).filter(x=>norm(x.n).includes(q)).sort((a,b)=>(norm(a.n).startsWith(q)?0:1)-(norm(b.n).startsWith(q)?0:1)||a.n.localeCompare(b.n,'es')).slice(0,25);
}
function faPart(){ return {ing:FA.sel.id,n:FA.sel.n,q:+FA.qty||0,u:FA.u,c:FA.sel.c}; }
function faPrev(){
  const p=faPart();
  if(!(p.q>0)) return 'Escribe cuánto has tomado.';
  const al=FA.sel.alc>0?FA.sel.alc*gramsOf(p)/100:0;
  return `Suma <b>${fmt(pk(p))} calorías</b>`+(al>0?` · alcohol <b>${fR(al)} g</b> (${fR(al/10)} UBE)`:'');
}
function faDet(){
  const p=faPart(), g=gramsOf(p); if(!(p.q>0)||!FA.sel) return '';
  const pv=pp(p), fv=pf(p);
  const ex=['fib','sug','sat','salt'].filter(k=>FA.sel[k]!=null).map(k=>({fib:'fibra',sug:'azúcares',sat:'saturadas',salt:'sal'}[k])+' '+fR(FA.sel[k]*g/100)+' g').join(' · ');
  return `Esta cantidad: ${fmt(pk(p))} kcal · proteínas ${pv==null?'—':fR(pv)} g · hidratos ${fR(ph(p))} g (${fR(ph(p)/hcR())} raciones) · grasas ${fv==null?'—':fR(fv)} g${ex?'<br>'+ex:''}${FA.sel.alc>0?'<br>alcohol '+fR(FA.sel.alc*g/100)+' g (≈ '+fR(FA.sel.alc*g/1000)+' UBE; 1 UBE = 10 g)':''}<br>≈ ${fmt(g)} ${FA.sel.liq?'ml':'g'} en total`;
}
function faRefresh(){ const p=$('#faprev'); if(p) p.innerHTML=faPrev(); const d=$('#fadet'); if(d) d.innerHTML=faDet(); const h=$('#fahelp'); if(h) h.textContent=FA.u==='g'?'Escribe los gramos (por ejemplo, 100 g es un puñado grande).':FA.u==='ml'?'Escribe los mililitros (un vaso son unos 200).':''; }
function faBackBtn(){ return (typeof AD!=='undefined'&&AD&&AD.fixed) ? `<button class="bk" data-act="backSlot">${ic('chevron-left',20)} Cambiar comida</button>` : ''; }
function renderFoodAdd(){
  const sn=slotOf(FA.slot||autoSlot()).n, fx=(typeof AD!=='undefined'&&AD&&AD.fixed);
  const tabs=`<div class="tabs"><button data-act="addtab" data-v="dishes">Platos</button><button class="on" data-act="addtab" data-v="food">Buscar alimento</button><button data-act="addtab" data-v="meas">Medidas</button></div>`;
  if(!FA.sel && faBeb()){
    const g=FA.bg||'all';
    setSheet(`${faBackBtn()}<h2>Bebidas: ¿qué has tomado?</h2>
      <input id="fq" class="search" type="search" placeholder="Busca: café, leche, vino, agua…" value="${esc(FA.q)}" autocomplete="off" aria-label="Buscar bebida">
      <div class="pills sm" role="group" aria-label="Tipo de bebida">${BEB_G.map(([k,n])=>`<button class="${g===k?'on':''}" data-act="fabg" data-v="${k}" aria-pressed="${g===k}">${n}</button>`).join('')}</div>
      <div id="flist">${faListHtml(foodList())}</div>`);
    return;
  }
  if(!FA.sel){
    const L=foodList();
    setSheet(`${faBackBtn()}<h2>${fx?esc(sn)+': ¿qué has tomado?':'¿Qué has comido?'}</h2>${tabs}
      <input id="fq" class="search" type="search" placeholder="Escribe: café, pan, pizza…" value="${esc(FA.q)}" autocomplete="off" aria-label="Buscar alimento">
      <div id="flist">${faListHtml(L)}</div>
      <details class="adv"><summary>Más opciones de búsqueda</summary>
        <div class="pills sm"><button class="${FA.cat==='bol'?'on':''}" data-act="facat" data-v="bol">🍩 Bollería</button><button class="${FA.cat==='mis'?'on':''}" data-act="facat" data-v="mis">⭐ Mis alimentos</button></div>
        <button class="btn ghost small" data-act="openOnline" style="margin-top:8px">🌐 No está: buscar en Internet o crear uno</button></details>`);
  } else {
    const ing=FA.sel, units=[ing.liq?'ml':'g'].concat((ing.u||[]).map(u=>u[0])).concat(ing.h>=4?[HCU]:[]);
    const mu=ing.liq?'ml':'g', home=(ing.u||[]).length ? (ing.u||[]).slice(0,4).map(u=>`<button class="${FA.u===u[0]?'on':''}" data-act="faUnit" data-v="${esc(u[0])}" aria-pressed="${FA.u===u[0]}">${esc(u[0])}</button>`).join('')+`<button class="${FA.u===mu?'on':''}" data-act="faUnit" data-v="${mu}" aria-pressed="${FA.u===mu}">${ing.liq?'mililitros':'gramos'}</button>` : '';
    setSheet(`<button class="bk" data-act="faBack">${ic('chevron-left',20)} Atrás</button>
      <h2>${esc(ing.n)}</h2>
      <p class="q">¿Cuánto has tomado?</p>
      ${home?`<div class="pills big">${home}</div>`:''}
      <div class="stepper"><button class="stp" data-act="faStep" data-v="-1" aria-label="Menos">${ic('minus',26)}</button><input data-fa="qty" type="number" inputmode="decimal" step="any" min="0" value="${esc(FA.qty)}" placeholder="${FA.u==='g'||FA.u==='ml'?'100':'1'}" aria-label="Cantidad"><button class="stp" data-act="faStep" data-v="1" aria-label="Más">${ic('plus',26)}</button></div>
      <label class="unit">Medida<select data-fa="u">${units.map(u=>`<option ${FA.u===u?'selected':''}>${esc(u)}</option>`).join('')}</select></label>
      <p class="gh" id="fahelp">${FA.u==='g'?'Escribe los gramos (por ejemplo, 100 g es un puñado grande).':FA.u==='ml'?'Escribe los mililitros (un vaso son unos 200).':''}</p>
      ${fx?'':`<p class="q">¿A qué comida?</p><div class="pills">${SLOTS.map(s=>`<button class="${FA.slot===s.id?'on':''}" data-act="faslot" data-v="${s.id}">${s.n}</button>`).join('')}</div>`}
      <div class="kc" id="faprev">${faPrev()}</div>
      <details class="adv"><summary>Ver detalles</summary>
        <div class="mut">${fiaChip(ing)} Por 100 ${ing.liq?'ml':'g'}: ${fmt(ing.k)} kcal · proteínas ${ing.p==null?'—':fR(ing.p)} · hidratos ${fR(ing.h||0)} · grasas ${ing.f==null?'—':fR(ing.f)}${ing.sat!=null?' · saturadas '+fR(ing.sat):''}${ing.sug!=null?' · azúcares '+fR(ing.sug):''}${ing.fib!=null?' · fibra '+fR(ing.fib):''}${ing.salt!=null?' · sal '+fR(ing.salt):''}${ing.alc>0?' · alcohol '+fR(ing.alc)+' g':''}</div>
        ${incompleto(ing)?'<div class="hint warm">Faltan datos de este alimento: los totales del día pueden salir incompletos.</div>':''}
        <div id="fadet" class="mut"></div>
        <details class="mut"><summary>Origen de los datos</summary><div>${(()=>{const c=coherencia(ing); return c?'<b>Coherencia energética:</b> '+esc(c.txt)+' ':'';})()}${ing.src?'Fuente: '+esc(ing.src)+'. ':'Valor típico redondeado, no verificado uno a uno (se trata como estimación). '}${ing.ref?'Referencia: '+esc(ing.ref)+'. ':''}${ing.estado?'Estado: '+esc(ing.estado)+'. ':''}${ing.d?'Fecha de consulta: '+esc(ing.d)+'. ':''}${(ing.u&&ing.u.length)?'Medidas: '+ing.u.map(u=>esc(u[0])+' = '+u[1]+' g').join(' · ')+'.':''}</div></details></details>
      <div class="row"><button class="btn big" data-act="faAdd">${fx?'Añadir a '+esc(sn):'Añadir'}</button></div>`);
  }
}
function faDishMatches(){
  const q=norm(FA.q).trim(); if(q.length<2||FA.cat||faBeb()) return [];
  const toks=q.split(/\s+/);
  return (S.dishes||[]).filter(d=>{const n=norm(d.name); return toks.every(t=>n.includes(t));}).slice(0,6);
}
function faListHtml(L){
  if(FA.q.trim().length<2&&!FA.cat&&!faBeb()) return '<div class="empty">Escribe el nombre de lo que has tomado.</div>';
  const D=faDishMatches();
  if(!L.length&&!D.length) return '<div class="empty">No encuentro nada con ese nombre. Prueba con otra palabra.</div>';
  const dh=D.length?`<p class="q" style="margin:10px 0 6px">Platos con ese nombre</p>`+D.map(d=>`<button class="dish wide" data-act="pickDish" data-id="${d.id}"><b>${esc(d.name)}</b><span>${fmt(dK(d))} calorías</span></button>`).join(''):'';
  const fh=L.length?(D.length?`<p class="q" style="margin:14px 0 6px">Alimentos sueltos</p>`:'')+L.map(x=>`<button class="dish wide" data-act="faPick" data-id="${x.id}"><b>${esc(x.n)}</b>${(x.u&&x.u.length)?`<span>${esc(x.u.slice(0,3).map(u=>u[0]).join(' · '))}</span>`:''}</button>`).join(''):'';
  return dh+fh;
}
function foodAct(a,ds){
  switch(a){
    case 'faPick': { const ing=ING[ds.id]||S.cust.find(x=>x.id===ds.id); if(!ing) break; FA.sel=ing; const hu=(ing.u&&ing.u[0])?ing.u[0][0]:null; FA.u=hu||(ing.liq?'ml':'g'); FA.qty=hu?'1':''; if(!FA.slot) FA.slot=autoSlot(); renderFoodAdd(); focusSel('[data-fa=qty]'); break; }
    case 'fabg': FA.bg=ds.v; renderFoodAdd(); break;
    case 'facat': FA.cat=(FA.cat===ds.v?'':ds.v); FA.q=''; renderFoodAdd(); break;
    case 'faBack': FA.sel=null; renderFoodAdd(); break;
    case 'faslot': FA.slot=ds.v; renderFoodAdd(); break;
    case 'faUnit': { const wasW=(FA.u==='g'||FA.u==='ml'), isW=(ds.v==='g'||ds.v==='ml'); FA.u=ds.v; if(wasW!==isW||!(+FA.qty>0)) FA.qty=isW?'':'1'; renderFoodAdd(); break; }
    case 'faStep': { const step=(FA.u==='g'||FA.u==='ml')?50:1; let q=(+FA.qty||0)+ (+ds.v)*step; q=Math.max(0,Math.round(q*100)/100); FA.qty=q?String(q):''; const el=document.querySelector('[data-fa=qty]'); if(el) el.value=FA.qty; faRefresh(); break; }
    case 'faAdd': {
      const p=faPart(); if(!(p.q>0)){toast('Escribe cuánto has tomado'); break;}
      if(gramsOf(p)>3000){toast('Parece demasiado: revisa la medida'); break;}
      const ing=FA.sel;
      recordMeal({id:uid(),slot:FA.slot||autoSlot(),name:ing.n+' · '+rr(p.q)+' '+p.u,emoji:'🍽️',mult:1,parts:[{i:ing.id,n:ing.n,k:pk(p),c:ing.c||'resto',h:ph(p),p:pp(p),f:pf(p)}],t:Date.now()}, fmt(pk(p))+' calorías', true); break; }
  }
}
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='fq'){ FA.q=t.value; const l=$('#flist'); if(l) l.innerHTML=faListHtml(foodList()); }
  else if(t.dataset&&t.dataset.fa==='qty'&&FA.sel){ FA.qty=t.value; faRefresh(); }
});
document.addEventListener('change',e=>{
  const t=e.target; if(t.dataset&&t.dataset.fa==='u'&&FA.sel){ FA.u=t.value; renderFoodAdd(); }
});
