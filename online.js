'use strict';
/* Medida — búsqueda de alimentos en Internet (Open Food Facts, USDA FoodData Central), caché en IndexedDB y alimentos propios.
   - Solo se envía a Internet el texto de búsqueda. Nunca datos personales ni clínicos.
   - USDA exige clave: la pone el usuario en Ajustes y se guarda solo en su móvil (no va en el repositorio ni en la exportación).
   - BEDCA no se consulta en línea: no tiene API pública oficial documentada accesible desde el navegador.
   - Estado: NO probado contra las APIs reales desde el entorno de desarrollo (sin acceso a esos servidores); probado con respuestas simuladas.
     Open Food Facts puede bloquear peticiones del navegador por CORS: si ocurre se muestra el error. */
const IDB = {
  open(){ return new Promise((res,rej)=>{ if(!window.indexedDB) return rej(new Error('sin IndexedDB'));
    const r=indexedDB.open('medida_cache',1); r.onupgradeneeded=()=>r.result.createObjectStore('q'); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); },
  async get(k){ try{ const db=await this.open(); return await new Promise(res=>{ const q=db.transaction('q').objectStore('q').get(k); q.onsuccess=()=>res(q.result||null); q.onerror=()=>res(null); }); }catch(e){return null;} },
  async keys(){ try{ const db=await this.open(); return await new Promise(res=>{ const q=db.transaction('q').objectStore('q').getAllKeys(); q.onsuccess=()=>res(q.result||[]); q.onerror=()=>res([]); }); }catch(e){return [];} },
  async set(k,v){ try{ const db=await this.open(); await new Promise(res=>{ const t=db.transaction('q','readwrite'); t.objectStore('q').put(v,k); t.oncomplete=()=>res(); t.onerror=()=>res(); }); }catch(e){} }
};
const TTL = 7*24*3600*1000;
const num = x => (x===undefined||x===null||x===''||isNaN(+x)) ? null : +x;

async function fetchJson(url){
  const ctl=new AbortController(), t=setTimeout(()=>ctl.abort(),12000);
  try{ const r=await fetch(url,{signal:ctl.signal}); if(!r.ok) throw new Error('HTTP '+r.status); return await r.json(); }
  finally{ clearTimeout(t); }
}
/* Estado del alimento deducido del nombre (no se inventa: si no hay pista, se dice «no indicado») */
function foodState(name){
  const t=norm(name||''), w=[];
  [[/\braw\b|crudo|fresco/,'crudo'],[/cooked|boiled|cocid|hervid/,'cocido'],[/fried|frito/,'frito'],[/baked|roasted|asad|horne/,'asado/horneado'],[/grilled|plancha/,'a la plancha'],[/\bdry\b|dried|seco|deshidrat/,'seco'],[/canned|conserva|enlatad/,'en conserva'],[/drained|escurrid/,'escurrido'],[/prepared|preparad/,'preparado']].forEach(([r,l])=>{ if(r.test(t)) w.push(l); });
  return w;
}
const KJ=4.184;
/* quita duplicados dentro de una misma fuente: mismo nombre normalizado, marca y energía */
function dedupe(a){ const seen={}; return a.filter(x=>{ const k=norm(x.name)+'|'+norm(x.brand||'')+'|'+Math.round(x.k); if(seen[k]) return false; seen[k]=1; return true; }); }
const SOURCES = {
  off: { name:'Open Food Facts', async run(q){
    /* search.pl (API antigua) devuelve 503 «solo usuarios con cuenta» (comprobado 2026-12-16); se usa search-a-licious, con CORS abierto */
    const u='https://search.openfoodfacts.org/search?q='+encodeURIComponent(q)+'&page_size=8&fields=code,product_name,brands,nutriments';
    const j=await fetchJson(u);
    if(!j||typeof j!=='object'||(j.hits!==undefined&&!Array.isArray(j.hits))) throw new Error('respuesta mal formada');
    return dedupe((j.hits||[]).map(p=>{ const n=p.nutriments||{};
      let k=num(n['energy-kcal_100g']), kj=false; if(k===null&&num(n.energy_100g)!==null){ k=Math.round(num(n.energy_100g)/KJ); kj=true; }   /* energy_100g viene en kJ */
      let salt=num(n.salt_100g), saltNa=false; if(salt===null&&num(n.sodium_100g)!==null){ salt=+(num(n.sodium_100g)*2.5).toFixed(3); saltNa=true; }  /* sodio_100g en g; sal = sodio × 2,5 */
      return {src:'off',id:p.code,name:p.product_name||'(sin nombre)',brand:(Array.isArray(p.brands)?p.brands:String(p.brands||'').split(',')).map(x=>String(x).replace(/^[a-z]{2}:/,'').trim()).filter(Boolean).join(', '),k,p:num(n.proteins_100g),h:num(n.carbohydrates_100g),f:num(n.fat_100g),sat:num(n['saturated-fat_100g']),sug:num(n.sugars_100g),fib:num(n.fiber_100g),salt,kj,saltNa,state:['tal como se vende (envasado)']};
    }).filter(x=>x&&x.k!==null));
  }},
  usda: { name:'USDA FoodData Central', async run(q){
    const key=(S.set.usdaKey||'').trim(); if(!key) throw new Error('Falta la clave de USDA (Ajustes). Es gratuita: fdc.nal.usda.gov/api-key-signup');
    const u='https://api.nal.usda.gov/fdc/v1/foods/search?query='+encodeURIComponent(q)+'&pageSize=8&dataType=Foundation,SR%20Legacy&api_key='+encodeURIComponent(key);
    const j=await fetchJson(u);
    /* convierte según la unidad que declara USDA (unitName), no suponiendo */
    const nut=(fn,ids,to)=>{ for(const id of ids){ const x=(fn||[]).find(y=>y.nutrientId===id); if(!x||num(x.value)===null) continue; let v=+x.value; const un=String(x.unitName||'').toUpperCase();
      if(to==='g'){ if(un==='MG') v/=1000; else if(un==='UG'||un==='µG') v/=1e6; }
      if(to==='kcal'){ if(un==='KJ') v/=KJ; }
      return v; } return null; };
    if(!j||typeof j!=='object'||(j.foods!==undefined&&!Array.isArray(j.foods))) throw new Error('respuesta mal formada');
    return dedupe((j.foods||[]).map(f=>{ const fn=f.foodNutrients; const na=nut(fn,[1093],'g');
      return {src:'usda',id:String(f.fdcId),name:f.description,brand:'',k:nut(fn,[1008,2047,2048],'kcal'),p:nut(fn,[1003],'g'),h:nut(fn,[1005],'g'),f:nut(fn,[1004],'g'),sat:nut(fn,[1258],'g'),sug:nut(fn,[2000],'g'),fib:nut(fn,[1079],'g'),salt:na===null?null:+(na*2.5).toFixed(3),saltNa:na!==null,kj:false,hTotal:true,state:foodState(f.description)};
    }).filter(x=>x&&x.k!==null));
  }}
};
async function cachedSearch(src,q,force){
  const key=src+'|'+norm(q).trim(), hit=await IDB.get(key), now=Date.now();
  if(hit && !force && now-hit.ts<TTL) return {results:hit.results, ts:hit.ts, cached:true};
  try{ const results=await SOURCES[src].run(q); await IDB.set(key,{ts:now,results}); return {results,ts:now,cached:false}; }
  catch(e){
    if(hit) return {results:hit.results, ts:hit.ts, cached:true, stale:true, error:e.message};
    const msg = (e&&e.name==='AbortError') ? 'tiempo de espera agotado' : (e instanceof TypeError ? 'sin conexión o bloqueado por el navegador (CORS)' : (e instanceof SyntaxError ? 'respuesta no válida del servidor' : e.message));
    return {results:[], ts:now, error:msg};
  }
}
/* validación de coherencia de un alimento por 100 g */
function validateFood(v){
  const w=[]; const {k,p,h,f}=v;
  if([k,p,h,f,v.sat,v.sug,v.fib,v.salt].some(x=>x!==null&&x!==undefined&&x<0)) w.push('Hay valores negativos: no son posibles.');
  if(v.bad) w.push('Hay un campo con un formato que no se entiende.');
  if(k===null||k===undefined) w.push('Falta la energía (kcal).');
  if([p,h,f].some(x=>x===null||x===undefined)) w.push('Faltan proteínas, hidratos o grasas: el alimento se guardará como INCOMPLETO y no se contará en esos totales.');
  if(k>900) w.push('Más de 900 kcal/100 g: imposible salvo aceite puro.');
  if((p||0)+(h||0)+(f||0)>100.5) w.push('Proteína + HC + grasa superan 100 g por 100 g.');
  if(k>=30){ const est=4*(p||0)+4*(h||0)+9*(f||0); if(Math.abs(est-k)/k>0.25) w.push('La energía no cuadra con los macros (4P+4HC+9G ≈ '+Math.round(est)+' kcal): revisa los datos. Es normal si hay alcohol o mucha fibra.'); }
  if(v.sat!=null&&v.f!=null&&v.sat>v.f+0.5) w.push('Las grasas saturadas superan a las grasas totales.');
  if(v.sug!=null&&v.h!=null&&v.sug>v.h+0.5) w.push('Los azúcares superan a los hidratos totales.');
  if(v.salt!=null&&v.salt>100) w.push('La sal supera 100 g por 100 g.');
  return w;
}
let OS = null;
function openOnline(){ OS={tab:'net',q:'',res:null,sel:null,form:null,saved:[]}; renderOnline(); IDB.keys().then(k=>{ OS.saved=[...new Set(k.map(x=>String(x).split('|')[1]).filter(Boolean))].slice(-8); const q=document.getElementById('osq'); if(OS&&!OS.form&&OS.tab==='net'&&!OS.res&&!OS.q&&q&&!q.value) renderOnline(); }); }
const fmtD = ts => new Date(ts).toLocaleString('es-ES',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
const FLD=[['k','energía'],['p','proteína'],['h','HC'],['f','grasa'],['sat','saturadas'],['sug','azúcares'],['fib','fibra'],['salt','sal']];
function resCard(r,i){
  const avail=FLD.map(([k,l])=>r[k]===null||r[k]===undefined?`<s>${l}</s>`:`${l}`).join(' · ');
  const st=(r.state&&r.state.length)?r.state.join(', '):'estado no indicado';
  const g=x=>x===null||x===undefined?'—':fR(x);
  return `<label class="rr"><input type="radio" name="osel" data-os="sel" value="${i}"><span><b>${esc(r.name)}</b>${[r.p,r.h,r.f].some(x=>x===null||x===undefined)?' <span class="fia" style="color:#8a1f1f;background:#f6d9d9">Incompleto</span>':''}${r.brand?` <i class="mut">(${esc(r.brand)})</i>`:''}<small>${fmt(r.k)} kcal · P ${g(r.p)} · HC ${g(r.h)} · G ${g(r.f)} · sat ${g(r.sat)} · azúc. ${g(r.sug)} · fibra ${g(r.fib)} · sal ${g(r.salt)} <i>(g por 100 g)</i></small><small>Estado: ${esc(st)}${r.hTotal?' · HC totales (incluyen fibra)':''}${r.kj?' · kcal convertidas desde kJ':''}${r.saltNa?' · sal = sodio × 2,5':''}</small><small>Campos: ${avail}</small></span></label>`;
}
function renderOnline(){
  if(OS.form) return renderOnlineForm();
  const my=(S.cust||[]).map(c=>`<div class="cat"><b style="width:auto;flex:1;font-weight:500">${esc(c.n)} ${fiaChip(c)}<small class="mut"> ${c.k!=null?fmt(c.k)+' kcal/100 '+(c.liq?'ml':'g'):''}${c.src?' · '+esc(c.src):''}</small></b><button class="x" data-act="osEdit" data-id="${c.id}" aria-label="Editar">✎</button><button class="x" data-act="osDel" data-id="${c.id}" aria-label="Borrar">✕</button></div>`).join('');
  let body='';
  if(OS.tab==='net'){
    const R=OS.res;
    let list='';
    if(R){
      list=['off','usda'].map(s=>{ const r=R[s]; if(!r) return '';
        return `<h2 style="margin-top:12px">${SOURCES[s].name}</h2>`+
          (r.error?`<div class="hint warm">${esc(r.error)}${r.stale?' (se muestran datos guardados)':''}</div>`:'')+
          (r.results.length?`<div class="mut">Consulta: ${fmtD(r.ts)}${r.cached?' · desde caché':''} <button class="lnk" data-act="osRefresh" data-v="${s}">actualizar</button></div>`+r.results.map((x,i)=>resCard(x,s+':'+i)).join(''):(r.error?'':'<div class="empty">Sin resultados.</div>'));
      }).join('');
      /* diferencias entre fuentes: primer resultado de cada una */
      const a=R.off&&R.off.results[0], b=R.usda&&R.usda.results[0];
      if(a&&b){ const d=Math.abs(a.k-b.k)/Math.max(a.k,b.k)*100; list+=`<div class="hint">Primer resultado de cada fuente: ${fmt(a.k)} kcal (Open Food Facts) frente a ${fmt(b.k)} kcal (USDA): diferencia ${Math.round(d)} %. ${d>15?'Son productos distintos o datos discrepantes: compáralos antes de elegir.':''}</div>`; }
    }
    body=`<p class="mut" style="margin-top:0">Solo se envía el texto que escribes. Los datos pueden ser erróneos: revísalos y edítalos antes de guardar.</p>
      <div class="row"><input id="osq" class="search" type="search" placeholder="Ej.: croissant, pizza margarita…" value="${esc(OS.q)}" style="margin:0"><button class="btn" data-act="osSearch">Buscar</button></div>
      ${(!R&&OS.saved&&OS.saved.length)?`<div class="mut">Consultas guardadas (se pueden abrir sin conexión):</div><div class="qas">${OS.saved.map(x=>`<button class="qa" data-act="osSaved" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div>`:''}
      <div id="osres">${list}</div>
      ${R&&OS.pick!==undefined?'':''}<div class="row" style="margin-top:10px"><button class="btn" data-act="osUse">Revisar y guardar el elegido</button></div>`;
  } else {
    body=`<p class="mut" style="margin-top:0">Crea un alimento con los datos de su etiqueta (por 100 g o 100 ml).</p><button class="btn" data-act="osManual" style="width:100%">+ Alimento propio</button>`;
  }
  setSheet(`<h2>Alimentos nuevos</h2><div class="tabs"><button class="${OS.tab==='net'?'on':''}" data-act="ostab" data-v="net">Buscar en Internet</button><button class="${OS.tab==='man'?'on':''}" data-act="ostab" data-v="man">Propio</button></div>${body}${my?`<h2 style="margin-top:16px">Mis alimentos</h2>${my}`:''}`);
}
function startForm(r,edit){
  const today=new Date().toISOString().slice(0,10);
  const nz=x=>(x!==null&&x!==undefined)?x:'';
  if(edit){
    const c=edit;
    OS.form={editId:c.id,n:c.n,k:nz(c.k),p:nz(c.p),h:nz(c.h),f:nz(c.f),sat:nz(c.sat),sug:nz(c.sug),fib:nz(c.fib),salt:nz(c.salt),saltU:'g',base:'100',rg:'',subFib:false,hTotal:false,state:c.estado||'',liq:!!c.liq,un:(c.u&&c.u[0])?c.u[0][0]:'',ug:(c.u&&c.u[0])?c.u[0][1]:'',src:c.src||'',ref:c.ref||'',q:c.q||'',d:c.d||today,orig:null,fiaIn:c.fia||'p'};
  } else {
    OS.form={editId:null,n:r?r.name:'',k:r?nz(r.k):'',p:nz(r&&r.p),h:nz(r&&r.h),f:nz(r&&r.f),sat:nz(r&&r.sat),sug:nz(r&&r.sug),fib:nz(r&&r.fib),salt:nz(r&&r.salt),saltU:'g',base:'100',rg:'',subFib:!!(r&&r.hTotal&&r.fib!==null&&r.fib!==undefined),hTotal:!!(r&&r.hTotal),state:r&&r.state?r.state.join(', '):'',liq:false,un:'',ug:'',
      src:r?SOURCES[r.src].name:'',ref:r?r.id:'',q:r?OS.q:'',d:today,orig:r?{k:r.k,p:r.p,h:r.h,f:r.f,src:r.src}:null,fiaIn:null};
  }
  renderOnlineForm();
}
/* Convierte lo escrito a «por 100 g/ml»: si los valores son por ración se reescalan con el peso de la ración. Un campo vacío es null, nunca 0. */
function formVals(){
  const F=OS.form; let bad=false; const g=x=>{ if(x===''||x===null||x===undefined) return null; const n=+String(x).replace(',','.'); if(isNaN(n)){bad=true; return null;} return n; };
  let k=g(F.k),p=g(F.p),h=g(F.h),f=g(F.f),sat=g(F.sat),sug=g(F.sug),fib=g(F.fib),salt=g(F.salt);
  if(salt!==null&&F.saltU==='mg') salt=+(salt/1000*2.5).toFixed(3);   /* sodio en mg → sal en g (×2,5) */
  if(F.subFib&&h!==null&&fib!==null) h=Math.max(0,+(h-fib).toFixed(2));
  if(F.base==='rac'){ const rg=g(F.rg); if(!(rg>0)){ return {k:null,p:null,h:null,f:null,sat:null,sug:null,fib:null,salt:null,bad,needRg:true}; } const m=100/rg, r=x=>x===null?null:+(x*m).toFixed(2); k=r(k);p=r(p);h=r(h);f=r(f);sat=r(sat);sug=r(sug);fib=r(fib);salt=salt===null?null:+(salt*m).toFixed(3); }
  return {k,p,h,f,sat,sug,fib,salt,bad};
}
function wHtml(){ const F=OS.form, v=formVals(); const w=validateFood(v); if(v.needRg) w.unshift('Indica el peso de la ración para poder pasar los valores a 100 g.'); return w.map(x=>`<div class="hint warm">⚠ ${esc(x)}</div>`).join(''); }
function renderOnlineForm(){
  const F=OS.form, u=F.liq?'ml':'g';
  setSheet(`<h2>${F.editId?'Editar alimento propio':(F.orig?'Revisar alimento':'Alimento propio')}</h2>
    ${F.orig?`<div class="mut">Fuente: ${esc(F.src)} · consulta «${esc(F.q)}» el ${F.d} · valores originales: ${fmt(F.orig.k)} kcal, P ${F.orig.p===null?'—':fR(F.orig.p)}, HC ${F.orig.h===null?'—':fR(F.orig.h)}, G ${F.orig.f===null?'—':fR(F.orig.f)}</div>`:''}
    <label>Nombre<input data-os="n" value="${esc(F.n)}"></label>
    <label>Los valores que escribes son por<select data-os="base"><option value="100" ${F.base==='100'?'selected':''}>100 ${u}</option><option value="rac" ${F.base==='rac'?'selected':''}>una ración</option></select></label>
    ${F.base==='rac'?`<label>Peso de la ración (${u})<input data-os="rg" type="number" min="0" step="any" inputmode="decimal" value="${esc(F.rg)}"></label>`:''}
    <div class="row"><label>Energía (kcal)<input data-os="k" type="number" min="0" step="any" inputmode="decimal" value="${esc(F.k)}"></label><label>Proteínas (g)<input data-os="p" type="number" min="0" step="any" inputmode="decimal" value="${esc(F.p)}"></label></div>
    <div class="row"><label>Hidratos (g)<input data-os="h" type="number" min="0" step="any" inputmode="decimal" value="${esc(F.h)}"></label><label>Grasas (g)<input data-os="f" type="number" min="0" step="any" inputmode="decimal" value="${esc(F.f)}"></label></div>
    <details style="margin-top:6px" ${(F.sat!==''||F.sug!==''||F.fib!==''||F.salt!=='')?'open':''}><summary class="mut">Más datos (opcional): fibra, azúcares, saturadas, sal</summary>
      <div class="row"><label>Fibra (g)<input data-os="fib" type="number" min="0" step="any" inputmode="decimal" value="${esc(F.fib)}"></label><label>Azúcares (g)<input data-os="sug" type="number" min="0" step="any" inputmode="decimal" value="${esc(F.sug)}"></label></div>
      <div class="row"><label>Grasas saturadas (g)<input data-os="sat" type="number" min="0" step="any" inputmode="decimal" value="${esc(F.sat)}"></label><label>Sal o sodio<span class="row" style="margin:0"><input data-os="salt" type="number" min="0" step="any" inputmode="decimal" value="${esc(F.salt)}"><select data-os="saltU"><option value="g" ${F.saltU==='g'?'selected':''}>g de sal</option><option value="mg" ${F.saltU==='mg'?'selected':''}>mg de sodio</option></select></span></label></div></details>
    ${F.hTotal?`<label style="margin-top:6px"><input type="checkbox" data-os="subFib" ${F.subFib?'checked':''} style="width:auto"> Restar la fibra de los hidratos (HC disponibles, como en las raciones españolas)</label>`:''}
    ${F.state?`<div class="mut">Estado: ${esc(F.state)}. Los valores de un alimento crudo y cocinado no son comparables.</div>`:''}
    <label style="margin-top:6px"><input type="checkbox" data-os="liq" ${F.liq?'checked':''} style="width:auto"> Es un líquido (se mide en ml)</label>
    <label>Fuente de los datos<input data-os="src" value="${esc(F.src)}" placeholder="etiqueta del envase, BEDCA, USDA…"></label>
    <div class="row"><label>Medida casera (opcional)<input data-os="un" value="${esc(F.un)}" placeholder="unidad, loncha…"></label><label>Gramos por medida<input data-os="ug" type="number" min="0" step="any" inputmode="decimal" value="${esc(F.ug)}"></label></div>
    <div id="osw">${wHtml()}</div>
    <div class="row"><button class="btn" data-act="osSave">Guardar alimento</button><button class="btn ghost" data-act="osBack">Atrás</button></div>`);
}
function onlineInput(t){
  if(t.id==='osq'){ OS.q=t.value; return true; }
  if(t.dataset&&t.dataset.os&&OS&&OS.form){
    const k=t.dataset.os; OS.form[k]= t.type==='checkbox'?t.checked:t.value;
    if(t.tagName==='SELECT'||k==='liq'){ renderOnlineForm(); return true; }
    const w=$('#osw'); if(w) w.innerHTML=wHtml();
    return true;
  }
  if(t.dataset&&t.dataset.os==='sel'&&OS){ OS.pick=t.value; return true; }
  return false;
}
async function doSearch(srcs,force){
  const q=(OS.q||'').trim(); if(q.length<2){toast('Escribe al menos 2 letras'); return;}
  OS.res=OS.res||{}; OS.pick=undefined;
  srcs.forEach(s=>{OS.res[s]={results:[],ts:Date.now(),error:'Buscando…'};}); renderOnline();
  await Promise.all(srcs.map(async s=>{ OS.res[s]=await cachedSearch(s,q,force); }));
  renderOnline();
}
function onlineAct(a,ds){
  switch(a){
    case 'openOnline': openOnline(); break;
    case 'ostab': OS.tab=ds.v; renderOnline(); break;
    case 'osSearch': doSearch(['off']. concat((S.set.usdaKey||'').trim()?['usda']:[]),false).then(()=>{ if(!(S.set.usdaKey||'').trim()&&OS.res) { OS.res.usda={results:[],ts:Date.now(),error:'USDA no consultado: falta la clave (Ajustes → clave de USDA).'}; renderOnline(); } }); break;
    case 'osSaved': OS.q=ds.q; doSearch(['off'].concat((S.set.usdaKey||'').trim()?['usda']:[]),false); break;
    case 'osRefresh': doSearch([ds.v],true); break;
    case 'osUse': { if(!OS.pick){toast('Elige un resultado'); break;} const [s,i]=OS.pick.split(':'); const r=OS.res[s].results[+i]; startForm(r); break; }
    case 'osManual': startForm(null); break;
    case 'osEdit': { const c=S.cust.find(x=>x.id===ds.id); if(c){ OS.tab='man'; startForm(null,c); } break; }
    case 'osBack': OS.form=null; renderOnline(); break;
    case 'osDel': { const used=(S.dishes||[]).filter(d=>(d.parts||[]).some(p=>p.ing===ds.id)).map(d=>d.n); if(!confirm(used.length?'Este alimento se usa en: '+used.slice(0,4).join(', ')+'. Si lo borras esos platos lo perderán. Los días ya registrados no cambian. ¿Borrar?':'¿Borrar este alimento propio? Los días ya registrados no cambian.')) break; S.cust=S.cust.filter(x=>x.id!==ds.id); save(); renderOnline(); break; }
    case 'osSave': {
      const F=OS.form, v=formVals();
      if(!F.n.trim()){toast('Pon un nombre'); break;}
      if(v.bad||v.needRg){toast('Revisa los campos marcados'); break;}
      if([v.k,v.p,v.h,v.f,v.sat,v.sug,v.fib,v.salt].some(x=>x!==null&&x<0)){toast('No puede haber valores negativos'); break;}
      if(v.k===null||v.k>900){toast('Revisa las kcal (máx. 900 por 100 g)'); break;}
      if(v.h===null){toast('Indica los hidratos (los necesito para las raciones). Si no tiene, escribe 0.'); break;}
      const edited=!!(F.orig&&['k','p','h','f'].some(x=>F.orig[x]!==v[x]));
      let fia='p'; if(F.orig&&!edited&&!F.editId){ fia=F.orig.src==='usda'?'v':'e'; } if(F.editId&&F.fiaIn&&F.fiaIn!=='p'&&!edited) fia=F.fiaIn;
      const old=F.editId?S.cust.find(x=>x.id===F.editId):null;
      const c={id:F.editId||'u_'+uid(),n:F.n.trim(),k:v.k,p:v.p,h:v.h,f:v.f,sat:v.sat,sug:v.sug,fib:v.fib,salt:v.salt,estado:F.state||'',c:(old&&old.c)||'resto',u:[],liq:!!F.liq,src:F.src.trim()||'Introducido a mano',ref:F.ref,q:F.q,d:F.d,fia,edited};
      if(F.un.trim()&&+F.ug>0) c.u=[[F.un.trim(),+F.ug]];
      if(old){ const ix=S.cust.indexOf(old); S.cust[ix]=c; save(); OS.form=null; renderOnline(); toast('Cambios guardados'); break; }
      S.cust.push(c); save(); OS.form=null; renderOnline(); toast('Guardado en «Mis alimentos»'); break; }
  }
}
