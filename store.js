'use strict';
/* Medida — persistencia de respaldo en IndexedDB.
   Decisión de diseño: los datos principales siguen en localStorage (lectura síncrona, ya migrados y probados). Migrarlos por completo a IndexedDB
   obligaría a arrancar la app de forma asíncrona y añade riesgo de pérdida de datos sin beneficio claro con el volumen actual.
   En su lugar, cada guardado se REFLEJA en IndexedDB (copia completa, sin la clave de USDA, más una copia anterior de hace ≥24 h).
   Si el navegador borrara localStorage (algo que Safari puede hacer en webs no instaladas), al abrir se ofrece restaurar la copia. Nunca se restaura sin preguntar. */
const MDB = {
  open(){ return new Promise((res,rej)=>{ if(!window.indexedDB) return rej(new Error('sin IndexedDB')); const r=indexedDB.open('medida_data',1); r.onupgradeneeded=()=>r.result.createObjectStore('kv'); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); },
  async get(k){ try{ const db=await this.open(); return await new Promise(res=>{ const q=db.transaction('kv').objectStore('kv').get(k); q.onsuccess=()=>res(q.result||null); q.onerror=()=>res(null); }); }catch(e){return null;} },
  async put(k,v){ try{ const db=await this.open(); return await new Promise(res=>{ const t=db.transaction('kv','readwrite'); t.objectStore('kv').put(v,k); t.oncomplete=()=>res(true); t.onerror=()=>res(false); t.onabort=()=>res(false); }); }catch(e){return false;} },
  async del(k){ try{ const db=await this.open(); await new Promise(res=>{ const t=db.transaction('kv','readwrite'); t.objectStore('kv').delete(k); t.oncomplete=()=>res(); t.onerror=()=>res(); }); }catch(e){} }
};
let _mt=null;
function mirrorSave(){
  clearTimeout(_mt);
  _mt=setTimeout(()=>{_mt=null;mirrorNow();},500);
}
/* si la página se oculta o se cierra con un guardado pendiente, se vuelca ya */
function flushMirror(){ if(_mt){ clearTimeout(_mt); _mt=null; mirrorNow(); } }
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='hidden') flushMirror(); });
window.addEventListener('pagehide',flushMirror);
async function mirrorNow(){
  try{
    const copy=JSON.parse(JSON.stringify(S)); if(copy.set) delete copy.set.usdaKey;
    const old=await MDB.get('state');
    if(old && old.ts && Date.now()-old.ts>24*3600*1000) await MDB.put('state_prev',old);
    await MDB.put('state',{ts:Date.now(),v:APP_VERSION,data:copy});
  }catch(e){}
}
const nDays = s => Object.keys((s&&s.log)||{}).filter(d=>((s.log[d].m||[]).length||(s.log[d].a||[]).length||(s.log[d].sw||[]).length||(s.log[d].gy||[]).length)).length;
async function checkRestore(){
  try{ if(navigator.storage&&navigator.storage.persist) navigator.storage.persist(); }catch(e){}
  if(nDays(S)>0){ mirrorNow(); return; }   /* al arrancar se vuelca el estado vigente: cubre un cierre con guardado pendiente */
  const r=await MDB.get('state'); if(!r||!r.data||nDays(r.data)===0) return;
  const f=new Date(r.ts).toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'});
  setSheet(`<h2>Hemos encontrado una copia de tus datos</h2><p>Esta copia interna es del ${f} y tiene registros de ${nDays(r.data)} ${nDays(r.data)===1?'día':'días'}. Parece que los datos de este navegador se borraron. ¿Quieres recuperarlos?</p>
    <div class="row"><button class="btn" data-act="restoreMirror">Recuperar</button><button class="btn ghost" data-act="closeSheet">Empezar de cero</button></div>`);
}
async function storeAct(a){
  if(a==='restoreMirror'){
    const r=await MDB.get('state'); if(!r||!r.data){toast('No hay copia'); return;}
    const keep=S.set&&S.set.usdaKey; S=migrate(r.data); if(keep) S.set.usdaKey=keep; save(); closeSheet(); render(); toast('Datos recuperados');
  }
}
window.addEventListener('load',()=>setTimeout(checkRestore,400));
