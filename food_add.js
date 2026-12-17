'use strict';
/* Medida — apuntar un alimento suelto (por gramos, ml, medida casera o ración de HC) sin crear un plato. */
let FA = {q:'', sel:null, u:'g', qty:'', slot:null, cat:''};
function foodList(){
  const q=norm(FA.q).trim();
  if(q.length<2){ if(FA.cat==='bol') return Object.values(ING).filter(x=>x.grp==='bol').sort((a,b)=>a.n.localeCompare(b.n,'es')); if(FA.cat==='mis') return S.cust.slice().sort((a,b)=>a.n.localeCompare(b.n,'es')); return []; }
  return Object.values(ING).concat(S.cust).filter(x=>norm(x.n).includes(q)).sort((a,b)=>(norm(a.n).startsWith(q)?0:1)-(norm(b.n).startsWith(q)?0:1)||a.n.localeCompare(b.n,'es')).slice(0,25);
}
function faPart(){ return {ing:FA.sel.id,n:FA.sel.n,q:+FA.qty||0,u:FA.u,c:FA.sel.c}; }
function faPrev(){
  const p=faPart(), g=gramsOf(p);
  if(!(p.q>0)) return 'Indica la cantidad.';
  const pv=pp(p), fv=pf(p);
  const ex=['fib','sug','sat','salt'].filter(k=>FA.sel[k]!=null).map(k=>({fib:'fibra',sug:'azúcares',sat:'saturadas',salt:'sal'}[k])+' '+fR(FA.sel[k]*g/100)+' g').join(' · ');
  return `<b>${fmt(pk(p))} kcal</b> · P ${pv==null?'—':fR(pv)} g · HC ${fR(ph(p))} g (${fR(ph(p)/hcR())} R) · G ${fv==null?'—':fR(fv)} g${ex?'<br>'+ex:''}<br><span class="mut">≈ ${fmt(g)} ${FA.sel.liq?'ml':'g'} en total</span>`;
}
function renderFoodAdd(){
  const tabs=`<div class="tabs"><button data-act="addtab" data-v="dishes">Mis platos</button><button class="on" data-act="addtab" data-v="food">Alimentos</button><button data-act="addtab" data-v="meas">Medidas</button></div>`;
  if(!FA.sel){
    const L=foodList();
    setSheet(`<h2>¿Qué has comido?</h2>${tabs}
      <input id="fq" class="search" type="search" placeholder="Busca un alimento (pizza, cereales, zumo…)" value="${esc(FA.q)}" autocomplete="off">
      <div class="pills sm"><button class="${FA.cat==='bol'?'on':''}" data-act="facat" data-v="bol">🍩 Bollería industrial</button><button class="${FA.cat==='mis'?'on':''}" data-act="facat" data-v="mis">⭐ Mis alimentos</button></div>
      <div id="flist">${faListHtml(L)}</div>
      <button class="btn ghost small" data-act="openOnline" style="margin-top:8px">🌐 No está: buscar en Internet o crear</button>`);
  } else {
    const ing=FA.sel, units=[ing.liq?'ml':'g'].concat((ing.u||[]).map(u=>u[0])).concat(ing.h>=4?[HCU]:[]);
    const slots=SLOTS.map(s=>`<button class="${FA.slot===s.id?'on':''}" data-act="faslot" data-v="${s.id}">${s.n}</button>`).join('');
    setSheet(`<h2>${esc(ing.n)}</h2>
      <div>${fiaChip(ing)}${ing.grp==='bol'?' <span class="mut">Bollería industrial</span>':''}</div>
      <div class="mut">Por 100 ${ing.liq?'ml':'g'}: ${fmt(ing.k)} kcal · P ${ing.p==null?'—':fR(ing.p)} · HC ${fR(ing.h||0)} · G ${ing.f==null?'—':fR(ing.f)}${ing.sat!=null?' · sat '+fR(ing.sat):''}${ing.sug!=null?' · azúc. '+fR(ing.sug):''}${ing.fib!=null?' · fibra '+fR(ing.fib):''}${ing.salt!=null?' · sal '+fR(ing.salt):''}</div>
      ${incompleto(ing)?'<div class="hint warm">Faltan datos (proteína, grasa o hidratos): este alimento no se contará en esos totales y los macros del día se mostrarán como incompletos.</div>':''}
      <details class="mut"><summary>Origen de los datos</summary><div>${(()=>{const c=coherencia(ing); return c?'<b>Coherencia energética:</b> '+esc(c.txt)+' ':'';})()}${ing.src?'Fuente: '+esc(ing.src)+'. ':'Valor típico redondeado, no verificado uno a uno (se trata como estimación). '}${ing.ref?'Referencia: '+esc(ing.ref)+'. ':''}${ing.estado?'Estado: '+esc(ing.estado)+'. ':''}${ing.d?'Fecha de consulta: '+esc(ing.d)+'. ':''}${ing.u&&ing.u.length?'Unidades: '+ing.u.map(x=>esc(x[0])+' ≈ '+x[1]+' g').join('; ')+(fiaOf(ing)==='v'&&ing.grp==='bol'?' (derivadas de las porciones del registro USDA)':'')+'.':''}</div></details>
      <div class="row"><label>Cantidad<input data-fa="qty" type="number" inputmode="decimal" step="any" min="0" value="${esc(FA.qty)}" placeholder="100"></label><label>Unidad<select data-fa="u">${units.map(u=>`<option ${FA.u===u?'selected':''}>${esc(u)}</option>`).join('')}</select></label></div>
      <p class="mut">¿Cuándo?</p><div class="pills">${slots}</div>
      <div class="hint" id="faprev">${faPrev()}</div>
      <div class="row"><button class="btn" data-act="faAdd">Añadir al día</button><button class="btn ghost" data-act="faBack">Atrás</button></div>`);
  }
}
function faListHtml(L){
  if(FA.q.trim().length<2&&!FA.cat) return '<div class="empty">Escribe al menos 2 letras o elige una categoría.</div>';
  if(!L.length) return '<div class="empty">Nada coincide.</div>';
  return L.map(x=>`<button class="dish wide" data-act="faPick" data-id="${x.id}"><b>${esc(x.n)} ${fiaChip(x)}</b><span>${x.k==null?'—':fmt(x.k)} kcal/100 ${x.liq?'ml':'g'}</span></button>`).join('');
}
function foodAct(a,ds){
  switch(a){
    case 'faPick': { const ing=ING[ds.id]||S.cust.find(x=>x.id===ds.id); if(!ing) break; FA.sel=ing; FA.u=ing.liq?'ml':'g'; FA.qty=''; if(!FA.slot) FA.slot=autoSlot(); renderFoodAdd(); focusSel('[data-fa=qty]'); break; }
    case 'facat': FA.cat=(FA.cat===ds.v?'':ds.v); FA.q=''; renderFoodAdd(); break;
    case 'faBack': FA.sel=null; renderFoodAdd(); break;
    case 'faslot': FA.slot=ds.v; renderFoodAdd(); break;
    case 'faAdd': {
      const p=faPart(); if(!(p.q>0)){toast('Indica la cantidad'); break;}
      if(gramsOf(p)>3000){toast('Más de 3 kg o 3 l: revisa la unidad'); break;}
      const ing=FA.sel;
      ensureDay(ymd()).m.push({id:uid(),slot:FA.slot||autoSlot(),name:ing.n+' · '+rr(p.q)+' '+p.u,emoji:'🍽️',mult:1,parts:[{n:ing.n,k:pk(p),c:ing.c||'resto',h:ph(p),p:pp(p),f:pf(p)}],t:Date.now()});
      save(); closeSheet(); render(); toast('Añadido: '+fmt(pk(p))+' kcal'); break; }
  }
}
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='fq'){ FA.q=t.value; const l=$('#flist'); if(l) l.innerHTML=faListHtml(foodList()); }
  else if(t.dataset&&t.dataset.fa==='qty'&&FA.sel){ FA.qty=t.value; const p=$('#faprev'); if(p) p.innerHTML=faPrev(); }
});
document.addEventListener('change',e=>{
  const t=e.target; if(t.dataset&&t.dataset.fa==='u'&&FA.sel){ FA.u=t.value; const p=$('#faprev'); if(p) p.innerHTML=faPrev(); }
});
