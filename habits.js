'use strict';
/* NutriBalance v12 — «Mis hábitos saludables»
   Motor de evaluación DETERMINISTA, local y auditable (sin IA, sin red).
   Capas (no se mezclan ni se guardan como registros originales):
     1) registros originales  → S.log, S.body, S.hyd, S.prof, S.seg (los escribe el usuario)
     2) datos de referencia   → HB_CLS (clasificación por alimento), HB_ACT (clasificación de actividades)
     3) variables calculadas  → hbDay(), hbEval()  (se recalculan cada vez; nunca se guardan)
     4) evaluación de hábitos → hbEval().dims
     5) tendencias            → hbTrend()
     6) recomendaciones       → hbRecs()  (cada una lleva su referencia de HB_REFS)
   Principio: la ausencia de registro NO es ausencia de conducta. Con pocos datos no se valora nada. */

/* ---------- 2a) clasificación de alimentos (por id de ING; no se infiere por el nombre) ---------- */
const HB_CATS = {fru:'Frutas', ver:'Verduras y hortalizas', leg:'Legumbres', fse:'Frutos secos', pes:'Pescados y mariscos', car:'Carnes', hue:'Huevos', lac:'Lácteos',
  cin:'Cereales integrales', cre:'Cereales refinados', ace:'Aceites y grasas', dul:'Dulces y bollería', bza:'Bebidas azucaradas', ult:'Ultraprocesados', otr:'Otros'};
const HB_LIST = {
  fru:'pera manz plat nara mand uva melo sand fres meloc kiwi pina higo cerez',
  ver:'tom cebo ajo pimv pimr zana calab bere judv espi lechu pepi cham coli broc puer calaz repo acel alca espa',
  leg:'garb garbk lent lentk alub',
  fse:'alme nuec caca pist avel pipa fsec',
  pes:'merl salm atunf atunn atuna sard boq gamb calam bacal dora meji pulp alma',
  car:'pech muslo tern cerdo picada jams jamc chor panc costi cone pavo salc',
  hue:'huevo',
  lac:'b_kefir leche lechs lechd yog queso nata qcre moza yogf l_yog l_nat l_que l_qpr',
  cin:'panint avena bo_tor',
  cre:'pan panr harin pan_m cere cflk gran d_cep',
  ace:'aoli mant mayo',
  dul:'azuc miel merm cacao choc gall crois flan arrl hela lecon b_gal b_pas b_esc b_tar c_cho c_azu c_bar c_unt h_agu h_lac bo_cro bo_don bo_donc bo_muf bo_cook bo_bro bo_pas bo_pch bo_gal bo_gals bo_bar bo_gof bo_bcr bo_pte bo_biz bo_bizm bo_mufc',
  bza:'cola zumo v_zum v_smo v_bat v_ene v_sab b_zman b_zuva b_zpin b_zpom b_limon b_tonic b_ginger b_limlim b_naran b_iso b_coco b_lchoc',
  ult:'s_pat s_cra s_ext r_piz r_san r_pas r_otr zero edul',
  /* «Otros»: conocidos pero que NO se cuentan como verdura, cereal integral, etc. (patata, arroz y pasta sin especificar, panes sin garantía de integral…) */
  otr:'b_agua b_aguam b_cafd b_espr b_teneg b_teverd b_infu b_manz b_soja b_alm b_arroz b_ztom b_zzan b_cerv0 a_cervl a_cervf a_tinto a_blanc a_rosad a_dulce a_jerez a_vsin a_sidra a_sake a_ron a_vodka a_whis a_gin a_lcaf a_lcre a_menta a_daiq a_pinac a_wsour pata bata patak arroz arrozk pasta pastak pan_c pan_g guis acei agua tomf caldo vino cerv cafe dest v_veg d_cem s_fse r_ens r_sop'
};
/* Estimación de «ultraprocesado» por TIPO de producto (no por la etiqueta de cada marca). Es una estimación, y así se muestra. */
const HB_UP = 'b_tonic b_ginger b_limlim b_naran b_iso gall s_pat s_cra s_ext r_piz r_san r_pas r_otr cola zero v_ene v_sab edul cflk d_cep gran lecon'.split(' ');
const HB_CLS = {}, HB_UPSET = {};
Object.keys(HB_LIST).forEach(c=>HB_LIST[c].split(' ').forEach(id=>{ if(id) HB_CLS[id]=c; }));
HB_UP.forEach(id=>{ HB_UPSET[id]=1; });
['b_','bo_','c_','h_'].forEach(p=>Object.keys(HB_CLS).forEach(id=>{ if(id.indexOf(p)===0 && id!=='bo_tor') HB_UPSET[id]=1; }));
const HB_AZUL = {salm:1, atunf:1, sard:1, boq:1};
/* Nombre exacto del ingrediente → id (los registros guardan el nombre, y desde v12 también el id) */
let HB_N2I = null;
function hbN2I(){
  if(HB_N2I) return HB_N2I; HB_N2I = {};
  try{ Object.keys(ING).forEach(id=>{ HB_N2I[ING[id].n]=id; }); }catch(e){}
  return HB_N2I;
}
/* Clasifica una parte de comida registrada. known=false → «no clasificado» (se excluye, no se asume) */
function hbClass(part){
  let id = part.i && HB_CLS[part.i] ? part.i : null;
  if(!id && !part.man){ const m=hbN2I()[part.n]; if(m && HB_CLS[m]) id=m; }
  if(!id) return {known:false, id:null, cat:null, up:false};
  return {known:true, id, cat:HB_CLS[id], up:!!HB_UPSET[id]};
}

/* ---------- 2b) clasificación de actividades ---------- */
const HB_STR = {pes:1, pcu:1, cal:1, cir:1, fun:1};   // fuerza muscular (OMS: «actividades de fortalecimiento muscular»)
const HB_BAL = {yog:1, pil:1};                         // equilibrio / movilidad (orientativo)
const HB_STR_RX = /\b(pesas?|mancuernas?|gomas?|bandas? el[aá]sticas?|fuerza|sentadillas?|flexiones|abdominales|musculaci[oó]n)\b/i;
const HB_BAL_RX = /\b(equilibrio|tai ?chi|movilidad|estiramientos?|yoga|pilates)\b/i;
function hbActKind(x){
  let a=null; try{ a=ACT.find(q=>q.id===x.aid); }catch(e){}
  const nm=(x.n||'')+' '+(x.nota||'');
  const daily = !!(a && a.c==='dia');
  const str = !!(HB_STR[x.aid] || (!a && HB_STR_RX.test(nm)));
  const bal = !!(HB_BAL[x.aid] || (!a && HB_BAL_RX.test(nm)));
  return {daily, str, bal, structured:!daily};
}

/* ---------- 12) referencias (verificadas en diciembre de 2026; si un dato no se pudo confirmar, se dice) ---------- */
const HB_REFS = {
  oms_af:{ s:'OMS', t:'WHO guidelines on physical activity and sedentary behaviour. Ginebra: Organización Mundial de la Salud; 2020. Bull FC et al., Br J Sports Med 2020;54(24):1451-1462. doi:10.1136/bjsports-2020-102955',
    r:'Adultos: 150-300 min/semana de actividad aeróbica moderada (o 75-150 vigorosa o combinación). Fortalecimiento muscular de los grandes grupos ≥2 días/semana. Mayores de 65: además, actividad multicomponente con equilibrio y fuerza ≥3 días/semana.',
    p:'Adultos; mayores de 65 años', l:'No es una prescripción individual. Personas con enfermedades o limitaciones: adaptar con su equipo sanitario.' },
  oms_dieta:{ s:'OMS', t:'Healthy diet (hoja informativa). Organización Mundial de la Salud; consulta en línea, diciembre de 2026 (fecha de la última actualización no verificada).',
    r:'Al menos 400 g (5 raciones) de frutas y hortalizas al día, sin contar patatas ni tubérculos feculentos; azúcares libres <10 % de la energía (idealmente <5 %); dieta basada en frutas, verduras, legumbres, frutos secos y cereales integrales.',
    p:'Adultos', l:'Referencia general de población, no una pauta individual.' },
  aesan:{ s:'AESAN', t:'AESAN. Comité Científico. Informe sobre recomendaciones dietéticas sostenibles y recomendaciones de actividad física para la población española. Ref. AESAN-2022-007; aprobado el 27 de julio de 2022.',
    r:'Cada día: ≥3 raciones de hortalizas y 2-3 de fruta (el zumo no sustituye a la fruta entera). Cada semana: ≥4 raciones de legumbres, ≥3 de frutos secos sin sal ni azúcares añadidos, ≥3 de pescado y marisco (mayoritariamente azul). Reducir los ultraprocesados ricos en grasas y azúcares.',
    p:'Población adulta sana española', l:'NutriBalance cuenta «comidas con ese alimento», que no equivale exactamente a «raciones».' },
  espen:{ s:'ESPEN', t:'Volkert D, Beck AM, Cederholm T, et al. ESPEN practical guideline: Clinical nutrition and hydration in geriatrics. Clin Nutr 2022;41(4):958-989. doi:10.1016/j.clnu.2022.01.024',
    r:'Rec. 2 (grado B): la ingesta de proteínas en personas mayores debe ser al menos 1 g por kg de peso y día. Rec. 5 (grado B): ofrecer al menos 1,6 L de bebidas al día a las mujeres mayores y 2,0 L a los hombres, salvo condición clínica que requiera otro enfoque. Dietas para adelgazar solo en personas mayores con obesidad y problemas de salud relacionados con el peso.',
    p:'Personas mayores (la edad exacta de corte no se ha podido verificar en el texto consultado)', l:'Guía para el ámbito clínico; aquí solo se usa como referencia orientativa.' },
  efsa_prot:{ s:'EFSA', t:'EFSA NDA Panel. Scientific Opinion on Dietary Reference Values for protein. EFSA Journal 2012 (número de artículo no verificado).',
    r:'Ingesta de referencia de la población (PRI) para adultos, incluidos los mayores: 0,83 g de proteína por kg de peso y día.',
    p:'Adultos sanos', l:'Es un valor para población sana, no un objetivo clínico.' },
  efsa_agua:{ s:'EFSA', t:'EFSA NDA Panel. Scientific Opinion on Dietary Reference Values for water. EFSA Journal 2010;8(3):1459. doi:10.2903/j.efsa.2010.1459',
    r:'Ingesta adecuada de agua total (bebidas y alimentos): 2,0 L/día en mujeres y 2,5 L/día en hombres adultos (los mayores, igual que los adultos), en clima moderado y actividad física moderada.',
    p:'Adultos', l:'Incluye el agua de los alimentos. No se usa aquí como objetivo rígido.' }
};

/* ---------- utilidades ---------- */
const HB_WIN = [['7','7 días',7],['30','30 días',30],['90','90 días',90],['all','Desde el inicio',0]];
const HB_AGES = [['45-59','45-59 años'],['60-69','60-69 años'],['70-79','70-79 años'],['80+','80 años o más']];
const HB_GOALS = [['peso','Cuidar mi peso'],['fuerza','Mantenerme fuerte'],['mover','Moverme más'],['comer','Comer mejor']];
const HB_PREFS = [['caminar','Caminar'],['pesas','Pesas o gomas'],['piscina','Piscina'],['bici','Bicicleta'],['casa','Ejercicio en casa'],['baile','Baile o clases']];
const hbP = () => S.prof || {};
const hbDow = d => new Date(d+'T12:00:00').toLocaleDateString('es-ES',{weekday:'short',day:'numeric'});
function hbFirstDate(){
  let f=null;
  Object.keys(S.log||{}).forEach(d=>{ const D=S.log[d]; if((D.m&&D.m.length)||(D.a&&D.a.length)||D.p>0){ if(!f||d<f) f=d; } });
  return f;
}
function hbRange(win,ref){
  const end=ymd(ref||new Date()); let n=+win; 
  if(win==='all'){ const f=hbFirstDate(); if(!f) return {from:end,to:end,days:[end]}; const out=[]; for(let d=new Date(f+'T12:00:00'); ymd(d)<=end; d=addDays(d,1)) out.push(ymd(d)); return {from:out[0],to:end,days:out}; }
  const days=[]; for(let i=n-1;i>=0;i--) days.push(ymd(addDays(new Date(end+'T12:00:00'),-i)));
  return {from:days[0],to:end,days};
}
function hbPrev(rg){ const n=rg.days.length, st=new Date(rg.from+'T12:00:00'), days=[]; for(let i=n;i>=1;i--) days.push(ymd(addDays(st,-i))); return {from:days[0],to:days[n-1],days}; }
/* mínimo de días con registro útil (≥2 comidas) para valorar: regla propia, documentada */
function hbMinEx(n){ return n<=7?2:n<=30?4:n<=90?8:Math.max(4,Math.ceil(n/10)); }
function hbMin(n){ return n<=7?4:n<=30?10:n<=90?25:Math.max(10,Math.ceil(n/4)); }
const hbRound = (v,d) => { const m=Math.pow(10,d||0); return Math.round(v*m)/m; };
const hbNum = (v,d) => (hbRound(v,d||0)).toLocaleString('es-ES',{maximumFractionDigits:d||0});

/* ---------- 3) variables calculadas por día ---------- */
function hbDay(d){
  const D=getDay(d), ms=D.m||[], acts=D.a||[];
  const o={d, meals:ms.length, useful:ms.length>=2, cats:{}, ids:{}, up:false, bza:false, unk:0, kc:0, kunk:0, protOK:ms.length>0 && !ms.some(eInc), prot:0, slotP:{}, unkNames:[],
           steps:D.p||0, acts:[], minS:0, minMod:0, minUnk:0, str:false, bal:false, daily:0, any:ms.length>0||acts.length>0||(D.p>0), items:[]};
  ms.forEach(m=>{
    const seen={}; o.prot+=eP(m); o.slotP[m.slot]=(o.slotP[m.slot]||0)+eP(m);
    (m.parts||[]).forEach(p=>{
      const kc=(+p.k||0)*m.mult, c=hbClass(p); o.kc+=kc;
      if(!c.known){ o.unk++; o.kunk+=kc; if(o.unkNames.indexOf(p.n)<0) o.unkNames.push(p.n); return; }
      seen[c.cat]=1; o.ids[c.id]=p.n;
      if(c.up) o.up=true; if(c.cat==='bza') o.bza=true;
      o.items.push(c.cat+':'+p.n);
    });
    Object.keys(seen).forEach(k=>{ o.cats[k]=(o.cats[k]||0)+1; });
  });
  acts.forEach(x=>{
    const k=hbActKind(x); o.acts.push({n:x.n,min:+x.min||0,k});
    if(k.structured){ o.minS+=+x.min||0; if(x.met>=3) o.minMod+=+x.min||0; else if(!(x.met>0)) o.minUnk+=+x.min||0; } else o.daily+=+x.min||0;
    if(k.str) o.str=true; if(k.bal) o.bal=true;
  });
  return o;
}

/* ---------- 4) evaluación de un periodo ---------- */
function hbEval(rg){
  const n=rg.days.length, today=ymd(), first=hbFirstDate(), info=rg.days.filter(d=>d<=today&&(!first||d>=first)).map(hbDay), N=info.length;   // los días anteriores al primer registro no cuentan como «sin actividad»
  const min=hbMin(n), useful=info.filter(x=>x.useful), U=useful.length;
  const foodOK = U>=min;
  const kc=sum(info.map(x=>x.kc)), kunk=sum(info.map(x=>x.kunk));
  const unkShare = kc>0 ? kunk/kc : 0;
  const lowCls = unkShare>0.3;
  const rate = cat => U ? sum(useful.map(x=>x.cats[cat]||0))/U*7 : 0;       // «comidas con X» por semana, calculado SOLO sobre días con registro
  const dayPct = cat => U ? useful.filter(x=>x.cats[cat]).length/U : 0;
  const idsAll={}; useful.forEach(x=>Object.keys(x.ids).forEach(i=>{ idsAll[i]=1; }));
  const catsAll={}; useful.forEach(x=>Object.keys(x.cats).forEach(c=>{ catsAll[c]=1; }));
  const food={ok:foodOK, U, min, N, lowCls, unkShare,
    fruD:dayPct('fru'), verD:dayPct('ver'), legW:rate('leg'), fseW:rate('fse'), pesW:rate('pes'), cinW:rate('cin'),
    upD:U?useful.filter(x=>x.up).length/U:0, bzaD:U?useful.filter(x=>x.bza).length/U:0,
    varIds:Object.keys(idsAll).length, varCats:Object.keys(catsAll).length, usefulShare:N?U/N:0};
  /* proteína: solo días cuyo registro de proteína está completo */
  const pd=useful.filter(x=>x.protOK), kg=hbKg(), P=pd.length;
  const pm=P?sum(pd.map(x=>x.prot))/P:0;
  const slots={}; let sp=0; pd.forEach(x=>Object.keys(x.slotP).forEach(s=>{ slots[s]=(slots[s]||0)+x.slotP[s]; sp+=x.slotP[s]; }));
  const age=hbP().age||'', ref = (age==='70-79'||age==='80+') ? {v:1.0,id:'espen',t:'≥ 1,0 g por kg y día (ESPEN, personas mayores)'} : {v:0.83,id:'efsa_prot',t:'0,83 g por kg y día (EFSA, adultos)'};
  const prot={ok:P>=min, P, min, mean:pm, kg, perKg:kg>0&&P?pm/kg:null, ref, slots, share:sp>0?Object.keys(slots).reduce((a,s)=>{a[s]=slots[s]/sp;return a;},{}):null, incompleteDays:U-P};
  /* actividad: ventana evaluable si hay ≥ min días con algún registro (comida, actividad o pasos) */
  /* Suficiencia SEPARADA: ejercicio estructurado (días con al menos una actividad que no sea «Vida diaria») y pasos (días con pasos).
     Las comidas no cuentan. Los pasos no cuentan como ejercicio. No apuntar ≠ no hacer. */
  const exDaysN=info.filter(x=>x.acts.some(q=>q.k.structured)).length, minEx=hbMinEx(n), actOK=exDaysN>=minEx, anyD=info.filter(x=>x.any).length;
  const wk = N? 7/N : 0;
  const stepsD=info.filter(x=>x.steps>0);
  const act={ok:actOK, exDays:exDaysN, minEx, anyD, min, stepsOK:stepsD.length>=min, minW:sum(info.map(x=>x.minS))*wk, modW:sum(info.map(x=>x.minMod))*wk, unkMinW:sum(info.map(x=>x.minUnk))*wk,
    sessionsW:sum(info.map(x=>x.acts.filter(a=>a.k.structured).length))*wk, dailyW:sum(info.map(x=>x.daily))*wk,
    stepsDays:stepsD.length, stepsAvg:stepsD.length?sum(stepsD.map(x=>x.steps))/stepsD.length:0, stepsGoal:+S.set.pasos||0,
    kinds:Object.keys(info.reduce((a,x)=>{ x.acts.forEach(q=>{ if(q.k.structured&&q.n) a[q.n]=1; }); return a; },{})).length};
  const str={ok:actOK, daysW:info.filter(x=>x.str).length*wk, days:info.filter(x=>x.str).length};
  const bal={ok:actOK, daysW:info.filter(x=>x.bal).length*wk, days:info.filter(x=>x.bal).length};
  /* hidratación (opcional): solo si el usuario la activó */
  const hd=Object.keys(S.hyd||{}).filter(d=>d>=rg.from&&d<=rg.to&&S.hyd[d]>0);
  const hyd={on:!!hbP().hyd, days:hd.length, avg:hd.length?sum(hd.map(d=>S.hyd[d]))/hd.length:0};
  /* peso y cintura: medidas del propio usuario, sin valorar */
  const bs=(S.body||[]).filter(b=>b.d>=rg.from&&b.d<=rg.to).sort((a,b)=>a.d<b.d?-1:1);
  const wts=bs.filter(b=>b.peso), ws=bs.filter(b=>b.cin);
  const span=a=>a.length>=2 ? Math.round((new Date(a[a.length-1].d)-new Date(a[0].d))/864e5) : 0;
  const body={w:wts, c:ws, wOK:wts.length>=2&&span(wts)>=(n<=7?3:14), cOK:ws.length>=2&&span(ws)>=(n<=7?3:14)};
  return {rg, n, N, info, food, prot, act, str, bal, hyd, body, age, hasAny:info.some(x=>x.any)};
}
function hbKg(){
  const b=(S.body||[]).filter(x=>x.peso).slice().sort((a,b)=>a.d<b.d?-1:1).pop();
  if(b) return +b.peso; if(+hbP().kg>0) return +hbP().kg; return +S.set.kg>0?+S.set.kg:0;
}

/* ---------- 5) tendencias: siempre contra el periodo equivalente anterior, y solo si ambos tienen datos suficientes ---------- */
function hbTrend(ev){
  const pv=hbEval(hbPrev(ev.rg)); const out=[];
  if(pv.N<0.8*pv.n || ev.N<0.8*ev.n){ ['Días con comidas apuntadas','Días con fruta (de los apuntados)','Días con verdura (de los apuntados)','Proteína apuntada por día','Ejercicio apuntado por semana','Pasos (días con pasos)','Días de fuerza por semana'].forEach(l=>out.push({label:l,state:'nodata'})); return out; }   // ambos periodos deben estar casi enteros dentro del tiempo de uso de la app
  const cmp=(label,a,b,ok,unit,dec,refBetter)=>{
    if(!ok) { out.push({label,state:'nodata'}); return; }
    const rel = b>0 ? (a-b)/b : (a>0?1:0), diff=Math.abs(a-b);
    out.push({label,state:'ok',a,b,unit,dec:dec||0, word: (Math.abs(rel)<0.2||diff<(unit==='%'?10:1)) ? 'parecido' : (a>b?'más':'menos')});
  };
  cmp('Días con comidas apuntadas', ev.food.usefulShare*100, pv.food.usefulShare*100, ev.food.ok&&pv.food.ok, '%');
  cmp('Días con fruta (de los apuntados)', ev.food.fruD*100, pv.food.fruD*100, ev.food.ok&&pv.food.ok&&!ev.food.lowCls&&!pv.food.lowCls, '%');
  cmp('Días con verdura (de los apuntados)', ev.food.verD*100, pv.food.verD*100, ev.food.ok&&pv.food.ok&&!ev.food.lowCls&&!pv.food.lowCls, '%');
  cmp('Proteína apuntada por día', ev.prot.mean, pv.prot.mean, ev.prot.ok&&pv.prot.ok, 'g');
  cmp('Ejercicio apuntado por semana', ev.act.minW, pv.act.minW, ev.act.ok&&pv.act.ok, 'min');
  cmp('Pasos (días con pasos)', ev.act.stepsAvg, pv.act.stepsAvg, ev.act.stepsOK&&pv.act.stepsOK, 'pasos');
  cmp('Días de fuerza por semana', ev.str.daysW, pv.str.daysW, ev.str.ok&&pv.str.ok, 'días', 1);
  return out;
}

/* ---------- 6) recomendaciones: como máximo 3, con referencia y con los datos que las motivan ---------- */
function hbRecs(ev){
  const f=ev.food, r=[], P=hbP(), pref=P.pref||[];
  const walk = pref.indexOf('caminar')>=0 || !pref.length;
  const add=(k,text,why,ref)=>r.push({k,text,why,ref});
  if(f.ok && !f.lowCls){
    if(f.verD<0.5) add('ver','Prueba a añadir verdura a una de tus comidas, por ejemplo una ensalada, un caldo de verduras o una guarnición.', `Has apuntado verdura en ${Math.round(f.verD*f.U)} de ${f.U} días con comidas registradas.`, 'aesan');
    if(f.fruD<0.5) add('fru','Puedes probar una pieza de fruta de postre o en el desayuno. La fruta entera es mejor opción que el zumo.', `Has apuntado fruta en ${Math.round(f.fruD*f.U)} de ${f.U} días con comidas registradas.`, 'aesan');
    if(f.legW<2) add('leg','Las legumbres son una buena opción: una vez más a la semana, por ejemplo unas lentejas o unos garbanzos.', `Comidas con legumbres apuntadas: ${hbNum(f.legW,1)} por semana (referencia AESAN: 4 raciones o más).`, 'aesan');
    if(f.pesW<1.5) add('pes','Un día más a la semana puedes tomar pescado: sardinas, salmón, merluza, atún en lata…', `Comidas con pescado apuntadas: ${hbNum(f.pesW,1)} por semana (referencia AESAN: 3 raciones o más).`, 'aesan');
    if(f.fseW<1.5) add('fse','Un puñado pequeño de frutos secos sin sal (almendras, nueces) puede ser un buen tentempié.', `Comidas con frutos secos apuntadas: ${hbNum(f.fseW,1)} por semana (referencia AESAN: 3 raciones o más).`, 'aesan');
    if(f.bzaD>=0.5) add('bza','Si te apetece, prueba a cambiar un refresco o zumo al día por agua, café o infusión sin azúcar.', `Has apuntado bebidas azucaradas o zumo en ${Math.round(f.bzaD*f.U)} de ${f.U} días.`, 'oms_dieta');
    if(f.upD>=0.6) add('ult','Cuando puedas, cambia un producto envasado por una versión sencilla hecha en casa (una tostada en lugar de una galleta, por ejemplo).', `Productos que se estiman ultraprocesados en ${Math.round(f.upD*f.U)} de ${f.U} días (estimación por tipo de producto).`, 'aesan');
  }
  const p=ev.prot;
  if(p.ok && p.perKg!=null && p.perKg < p.ref.v*0.85) add('prot','Prueba a incluir una fuente de proteína en cada comida: huevo, pescado, legumbres, lácteos o carne.', `Proteína apuntada: ${hbNum(p.perKg,2)} g por kg y día de media en ${p.P} días (referencia: ${p.ref.t}). Depende de lo que apuntes: si algún día no apuntas todo, la cifra queda por debajo de la real.`, p.ref.id);
  const a=ev.act;
  if(a.ok && a.minW<75) add('act', walk?'Un paseo de 10 minutos después de una comida ya suma. Puedes empezar por ahí.':'Prueba a añadir 10 minutos de la actividad que más te guste, en un día que ya tengas libre.', `Ejercicio apuntado: ${hbNum(a.minW)} min por semana en ${a.exDays} días con ejercicio (referencia OMS: 150 min o más). Solo cuenta lo apuntado.`, 'oms_af');
  if(a.stepsOK && a.stepsGoal>0 && a.stepsAvg < a.stepsGoal*0.5) add('steps','Puedes probar a sumar un pequeño paseo al día para acercarte a tu objetivo de pasos.', `Media de ${hbNum(a.stepsAvg)} pasos en los ${a.stepsDays} días con pasos apuntados; tu objetivo es ${hbNum(a.stepsGoal)}.`, null);
  if(ev.str.ok && ev.str.daysW<1) add('str','Prueba una sesión corta de fuerza esta semana: con gomas, pesas ligeras o levantándote de una silla varias veces.', `Días con ejercicio de fuerza apuntados: ${hbNum(ev.str.daysW,1)} por semana (referencia OMS: 2 días o más).`, 'oms_af');
  if((ev.age==='70-79'||ev.age==='80+') && ev.bal.ok && ev.bal.daysW<1) add('bal','Prueba unos ejercicios sencillos de equilibrio, por ejemplo mantenerte unos segundos sobre una pierna apoyándote en una silla o en la pared.', `Días con equilibrio apuntados: ${hbNum(ev.bal.daysW,1)} por semana (OMS: en mayores, actividad con equilibrio y fuerza 3 días o más).`, 'oms_af');
  return r.slice(0,3);
}
function hbGood(ev){
  const f=ev.food, g=[];
  if(f.ok&&!f.lowCls){
    if(f.verD>=0.7) g.push('Tomas verdura casi todos los días que apuntas.');
    if(f.fruD>=0.7) g.push('Tomas fruta casi todos los días que apuntas.');
    if(f.legW>=4) g.push('Las legumbres están bien presentes en tus comidas.');
    if(f.pesW>=3) g.push('Tomas pescado con buena regularidad.');
  }
  if(ev.prot.ok&&ev.prot.perKg!=null&&ev.prot.perKg>=ev.prot.ref.v) g.push('Tu proteína apuntada llega a la referencia.');
  if(ev.act.ok&&ev.act.minW>=150) g.push('Tu ejercicio apuntado llega a 150 minutos por semana.');
  if(ev.str.ok&&ev.str.daysW>=2) g.push('Haces ejercicio de fuerza dos días a la semana o más.');
  if(ev.act.stepsOK&&ev.act.stepsGoal>0&&ev.act.stepsAvg>=ev.act.stepsGoal) g.push('Tu media de pasos llega a tu objetivo.');
  if(ev.food.ok&&ev.food.usefulShare>=0.8) g.push('Apuntas tus comidas con mucha regularidad.');
  return g.slice(0,4);
}
function hbReliability(ev){
  if(!ev.food.ok && !ev.act.ok) return {lv:'low',t:'Todavía hay pocos datos para valorar este periodo.'};
  if(ev.food.lowCls) return {lv:'mid',t:`Fiabilidad media: ${Math.round(ev.food.unkShare*100)} % de lo apuntado no se ha podido clasificar.`};
  if(ev.food.usefulShare>=0.7) return {lv:'high',t:'Fiabilidad buena: hay muchos días apuntados.'};
  return {lv:'mid',t:'Fiabilidad media: faltan días por apuntar. Lo que no apuntas no se puede contar.'};
}

/* ---------- vista (misma función para Inicio y Evolución) ---------- */
let MH = {w:'7', sub:'main'};
function habitosCard(){
  const ev=hbEval(hbRange('7')), f=ev.food, a=ev.act;
  const exMin=sum(ev.info.map(x=>x.minS)), parts=[];
  if(f.ok) parts.push(`comidas durante ${f.U} ${f.U===1?'día':'días'}`);
  if(a.ok&&exMin>0) parts.push(`${hbNum(exMin)} minutos de ejercicio`);
  const body = parts.length ? `Has registrado ${parts.join(' y ')}.` : 'Empieza registrando tus comidas y actividad para conocer tus hábitos.';
  return `<section class="mhcard" aria-labelledby="mhT"><div class="mhh"><span class="mhico">${ic('sprout',26)}</span><div><h2 class="mhT" id="mhT">Mis hábitos saludables</h2><p class="mhs">Tu evolución, más allá de las calorías.</p></div></div>
    <p class="mhd2">Descubre qué estás haciendo bien y qué pequeños cambios pueden ayudarte a cuidarte mejor.</p>
    <p class="mhp">${body}</p>
    <button class="mhgo" data-act="mhOpen"><span>Ver mis hábitos</span>${ic('chevron-right',22)}</button></section>`;
}
const hbPct = v => Math.round(v*100)+' %';
function hbStatus(ok,good,txt){ return ok ? `<span class="mhst ${good?'g':''}">${txt}</span>` : `<span class="mhst n">Pocos datos</span>`; }
function hbDataRows(ev,fn){
  const rows=ev.info.filter(x=>x.any).map(fn).filter(Boolean);
  return rows.length ? `<details class="mhdet"><summary>Ver los datos</summary>${rows.slice(-30).map(r=>`<div class="mhr">${r}</div>`).join('')}${rows.length>30?'<div class="mhr mut">Se muestran los últimos 30 días.</div>':''}</details>` : '';
}
function hbRefLine(ids){ return `<div class="mhref">Fuente: ${ids.map(i=>HB_REFS[i].s).join(' · ')} — <button class="lnk" data-act="mhRefs">ver fuentes</button></div>`; }
function hbDim(key,title,iconName,status,inner,ref){
  return `<details class="mhd" ${MH.open===key?'open':''} data-k="${key}"><summary>${ic(iconName,20)}<b>${title}</b>${status}</summary><div class="mhin">${inner}</div>${ref?hbRefLine(ref):''}</details>`;
}
function hbView(){
  const win=MH.w, rg=hbRange(win), ev=hbEval(rg), rel=hbReliability(ev);
  const P=hbP(), f=ev.food, a=ev.act, p=ev.prot;
  const pills=HB_WIN.map(([k,l])=>`<button class="${win===k?'on':''}" data-act="mhWin" data-v="${k}" aria-pressed="${win===k}">${l}</button>`).join('');
  const recs=(f.ok||a.ok)?hbRecs(ev):[], good=hbGood(ev), tr=(f.ok||a.ok)?hbTrend(ev):[];
  const fi = n => f.ok ? '' : `<p class="mut">Hay ${f.U} ${f.U===1?'día':'días'} con comidas apuntadas (al menos 2 comidas). Con ${f.min} o más se puede valorar.</p>`;
  /* A. alimentación */
  const catRows=[['ver','Verdura',hbPct(f.verD)+' de los días'],['fru','Fruta',hbPct(f.fruD)+' de los días'],['leg','Legumbres',hbNum(f.legW,1)+' veces por semana'],['pes','Pescado y marisco',hbNum(f.pesW,1)+' veces por semana'],['fse','Frutos secos',hbNum(f.fseW,1)+' veces por semana']];
  const A = f.ok ? `<ul class="mhl">${catRows.map(r=>`<li><span>${r[1]}</span><b>${r[2]}</b></li>`).join('')}
      <li><span>Variedad</span><b>${f.varIds} alimentos distintos · ${f.varCats} grupos</b></li>
      <li><span>Bebidas azucaradas o zumo</span><b>${hbPct(f.bzaD)} de los días</b></li>
      <li><span>Productos ultraprocesados <i class="mut">(estimado)</i></span><b>${hbPct(f.upD)} de los días</b></li></ul>
      <p class="mut">Se calcula solo sobre los ${f.U} días con comidas apuntadas. Un alimento sin apuntar no cuenta como «no lo he comido».</p><p class="mut"><b>Sin clasificar:</b> ${Math.round(f.unkShare*100)} % de lo apuntado (por calorías) no se ha podido clasificar y queda fuera de estas cifras${f.lowCls?'. Es una parte grande, así que no se hacen recomendaciones de alimentación':''}.</p>
      <p class="mut">No se puede valorar: azúcares añadidos, fibra ni grasa saturada (faltan datos en la mayoría de los alimentos).</p>`+
      hbDataRows(ev,x=>x.useful?`<b>${hbDow(x.d)}</b>: ${Object.keys(x.cats).map(c=>HB_CATS[c]).join(', ')||'—'}${x.unkNames.length?` <i class="mut">· sin clasificar: ${x.unkNames.map(esc).join(', ')}</i>`:''}`:null) : fi();
  /* B. proteína */
  const sl = p.share ? SLOTS.filter(s=>p.share[s.id]>0).map(s=>`${s.n} ${hbPct(p.share[s.id])}`).join(' · ') : '';
  const wt=ev.body.w, ct=ev.body.c;
  const bodyTxt = ev.body.wOK ? `Peso: de ${wt[0].peso} kg (${dm(wt[0].d)}) a ${wt[wt.length-1].peso} kg (${dm(wt[wt.length-1].d)}), ${wt.length} medidas.` : (wt.length?`Peso: ${wt.length} ${wt.length===1?'medida':'medidas'} en este periodo; hacen falta al menos 2, con días de separación, para ver una evolución.`:'Sin medidas de peso en este periodo.');
  const cinTxt = ev.body.cOK ? `Cintura: de ${ct[0].cin} cm a ${ct[ct.length-1].cin} cm, ${ct.length} medidas.` : (ct.length?`Cintura: ${ct.length} ${ct.length===1?'medida':'medidas'}.`:'');
  const B = p.ok ? `<ul class="mhl"><li><span>Proteína apuntada (media)</span><b>${hbNum(p.mean)} g al día</b></li>
      ${p.perKg!=null?`<li><span>Por kilo de peso (${hbNum(p.kg,1)} kg)</span><b>${hbNum(p.perKg,2)} g/kg</b></li><li><span>Referencia</span><b>${p.ref.t}</b></li>`:'<li><span>Por kilo de peso</span><b>Falta tu peso</b></li>'}</ul>
      ${sl?`<p class="mut">Reparto entre comidas: ${sl}.</p>`:''}
      <p class="mut"><b>Es proteína apuntada, no la ingesta real.</b> Depende de las comidas que apuntes: si un día no apuntas todo lo que comes, la cifra queda por debajo de lo real. Solo cuentan los ${p.P} días con al menos 2 comidas y proteína conocida en todos sus alimentos${p.incompleteDays>0?` (${p.incompleteDays} días tienen algún alimento sin dato de proteína)`:''}. Es una orientación, no un diagnóstico.</p>
      <p class="mut">${bodyTxt} ${cinTxt}</p>`+hbDataRows(ev,x=>x.useful&&x.protOK?`<b>${hbDow(x.d)}</b>: ${hbNum(x.prot)} g de proteína`:null)
    : `<p class="mut">Hay ${p.P} días con la proteína completa apuntada. Con ${p.min} o más se puede valorar.</p><p class="mut">${bodyTxt} ${cinTxt}</p>`;
  /* C. actividad */
  const stepsBlock = a.stepsOK ? `<h3 class="sub">Pasos</h3><ul class="mhl"><li><span>Media de los ${a.stepsDays} días con pasos</span><b>${hbNum(a.stepsAvg)}</b></li>${a.stepsGoal>0?`<li><span>Tu objetivo</span><b>${hbNum(a.stepsGoal)}</b></li>`:''}</ul><p class="mut">Los pasos son un dato aparte: no se pasan a calorías, ni a minutos, ni se suman al ejercicio, y por sí solos no dicen si cumples las recomendaciones de ejercicio.</p>`
    : `<h3 class="sub">Pasos</h3><p class="mut">Pocos datos de pasos (${a.stepsDays} días; con ${a.min} o más se puede valorar). Es un dato aparte del ejercicio.</p>`;
  const C = (a.ok ? `<h3 class="sub">Ejercicio</h3><ul class="mhl"><li><span>Ejercicio apuntado</span><b>${hbNum(a.minW)} min por semana</b></li>
      <li><span>Días con ejercicio apuntado</span><b>${a.exDays}</b></li>
      <li><span>Actividades distintas</span><b>${a.kinds}</b></li></ul>
      <p class="mut">Solo cuenta el ejercicio apuntado. La actividad de casa (limpiar, jardín…) no cuenta como ejercicio.${a.unkMinW>0?` ${hbNum(a.unkMinW)} min por semana son de actividades sin intensidad conocida.`:''}</p>`+
      hbDataRows(ev,x=>(x.acts.length||x.steps)?`<b>${hbDow(x.d)}</b>: ${x.acts.map(q=>esc(q.n)+' '+q.min+' min').join(', ')||'sin ejercicio'}${x.steps?` · ${hbNum(x.steps)} pasos`:''}`:null)
    : `<p class="mut"><b>Pocos datos para valorar el ejercicio.</b> Hay ${a.exDays} ${a.exDays===1?'día':'días'} con ejercicio apuntado; con ${a.minEx} o más se puede valorar. Si haces ejercicio, apúntalo para verlo aquí. Que no esté apuntado no significa que no lo hagas.</p>`)+stepsBlock;
  const D = a.ok ? `<ul class="mhl"><li><span>Días de fuerza apuntados</span><b>${hbNum(ev.str.daysW,1)} por semana</b></li></ul><p class="mut">Cuenta pesas, gomas, ejercicio con el propio peso, calistenia, circuito y entrenamiento funcional. Referencia OMS: 2 días o más.</p><div class="mhbtns"><button class="btn small ghost" data-act="qAct">Registrar ejercicio</button><button class="btn small ghost" data-act="coachOpen">Necesito un empujón</button><button class="btn small ghost" data-act="capOpen">Mi capacidad: pruebas caseras</button></div>` : `<p class="mut">Pocos datos para valorar. Hace falta tener ejercicio apuntado (${a.minEx} días o más en este periodo).</p><button class="btn small ghost" data-act="qAct">Registrar ejercicio</button>`;
  const elder = (ev.age==='70-79'||ev.age==='80+');
  const E = a.ok ? `<ul class="mhl"><li><span>Días de equilibrio o movilidad</span><b>${hbNum(ev.bal.daysW,1)} por semana</b></li></ul><p class="mut">Cuenta yoga, pilates y ejercicios que hayas apuntado con «equilibrio», «tai chi» o «movilidad». Es un seguimiento opcional: no mide el riesgo de caídas.${elder?' La OMS aconseja a los mayores actividad con equilibrio y fuerza 3 días o más por semana.':''}</p><div class="mhbtns"><button class="btn small ghost" data-act="coachOpen">Necesito un empujón</button><button class="btn small ghost" data-act="capOpen">Prueba de equilibrio</button></div>` : `<p class="mut">Pocos datos para valorar. Es un seguimiento opcional.</p>`;
  const td=ymd(), hv=(S.hyd||{})[td]||0;
  const F = P.hyd ? `<div class="mhhy"><button class="btn ghost" data-act="mhHyd" data-v="-1" aria-label="Quitar un vaso">−</button><div><b>${hv}</b><small>vasos hoy</small></div><button class="btn" data-act="mhHyd" data-v="1" aria-label="Añadir un vaso">+</button></div>
      ${ev.hyd.days?`<p class="mut">Media en los ${ev.hyd.days} días con vasos apuntados: ${hbNum(ev.hyd.avg,1)} vasos.</p>`:''}
      <p class="mut">No hay una cifra obligatoria. Referencias: ESPEN aconseja ofrecer a las personas mayores al menos 1,6 L (mujeres) o 2,0 L (hombres) de bebidas al día, salvo indicación médica; la EFSA da 2,0 L / 2,5 L de agua total, incluida la de los alimentos.</p><button class="btn small ghost" data-act="mhHydOff">Dejar de usar este apartado</button>`
    : `<p class="mut">Apartado opcional para apuntar los vasos que bebes. Sin avisos ni objetivos obligatorios.</p><button class="btn small" data-act="mhHydOn">Activar</button>`;
  const hs = P.hyd && ev.hyd.days ? hbStatus(true,false,hbNum(ev.hyd.avg,1)+' vasos/día') : `<span class="mhst n">Opcional</span>`;
  const dims=[
    hbDim('A','Alimentación: calidad y variedad','utensils', f.ok?hbStatus(true,f.verD>=0.7&&f.fruD>=0.7,'Con datos'):hbStatus(false), A, ['aesan','oms_dieta']),
    hbDim('B','Proteína','activity', p.ok?hbStatus(true,p.perKg!=null&&p.perKg>=p.ref.v,'Con datos'):hbStatus(false), B, ['efsa_prot','espen']),
    hbDim('C','Actividad física','footprints', (a.ok||a.stepsOK)?hbStatus(true,a.ok&&a.minW>=150,'Con datos'):hbStatus(false), C, ['oms_af']),
    hbDim('D','Fuerza muscular','dumbbell', ev.str.ok?hbStatus(true,ev.str.daysW>=2,'Con datos'):hbStatus(false), D, ['oms_af']),
    hbDim('E','Equilibrio y movilidad','activity', `<span class="mhst n">Opcional</span>`, E, ['oms_af']),
    hbDim('F','Hidratación','waves', hs, F, ['espen','efsa_agua'])
  ].join('');
  const recHtml = recs.length ? `<div class="card mhrec"><h2>Pequeños cambios para probar</h2>${recs.map(x=>`<div class="mhrc"><b>${x.text}</b><details class="mhdet"><summary>¿Por qué te lo sugiero?</summary><p class="mut">${x.why}</p><p class="mut">${x.ref?`Es una recomendación general, no una pauta personal. Fuente: ${HB_REFS[x.ref].s}.`:'Se basa en tu propio objetivo de pasos, no en una recomendación externa.'}</p></details></div>`).join('')}</div>`
    : ((f.ok||a.ok)?`<div class="card"><h2>Pequeños cambios para probar</h2><p class="mut">Con lo que has apuntado no hay ningún cambio que destacar. Sigue apuntando para ir viendo tu evolución.</p></div>`:'');
  const goodHtml = good.length ? `<div class="card mhgood"><h2>Lo que estás haciendo bien</h2><ul>${good.map(g=>`<li>${g}</li>`).join('')}</ul></div>` : '';
  const trHtml = tr.length ? `<details class="card mhtr"><summary><h2 style="margin:0">Comparado con el periodo anterior</h2></summary>${win==='all'?'':tr.map(t=>t.state==='nodata'?`<div class="mhr"><span>${t.label}</span><b class="mut">Sin datos suficientes para comparar</b></div>`:`<div class="mhr"><span>${t.label}</span><b>${hbNum(t.b,t.dec)} → ${hbNum(t.a,t.dec)} ${t.unit} · ${t.word}</b></div>`).join('')}${win==='all'?'<p class="mut">Desde el inicio no hay periodo anterior con el que comparar.</p>':'<p class="mut">Se compara solo con el periodo anterior de la misma duración y solo si ambos tienen datos suficientes. «Más» o «menos» no significa mejor ni peor, y no explica por qué ha cambiado.</p>'}</details>` : '';
  /* seguimiento subjetivo */
  const seg=(S.seg||[]).slice(-1)[0], segOld=!seg||((Date.now()-new Date(seg.d+'T12:00:00'))/864e5>14);
  const flag = seg && ((Date.now()-new Date(seg.d+'T12:00:00'))/864e5<=60) && (seg.pw==='si'||seg.fn==='si');
  const segHtml = (flag?`<div class="card mhwarn"><h2>Conviene comentarlo</h2><p>Has indicado ${seg.pw==='si'?'que has perdido peso sin proponértelo':''}${seg.pw==='si'&&seg.fn==='si'?' y ':''}${seg.fn==='si'?'que algunas actividades diarias te cuestan más':''}. Te recomendamos comentarlo con tu médico o tu enfermera. NutriBalance no puede decir a qué se debe.</p></div>`:'') +
    `<div class="card"><h2>¿Cómo te encuentras?</h2><p class="mut" style="margin-top:0">${segOld?'Unas preguntas muy breves, solo si te apetece. Puedes saltarte las que quieras.':'Ya respondiste hace poco. Puedes volver a hacerlo cuando quieras.'}</p><button class="btn ${segOld?'':'ghost'}" data-act="mhSeg">Responder</button></div>`;
  return `<button class="bk" data-act="closeSheet">${ic('chevron-left',20)} Cerrar</button>
    <h2 class="mhT2">Mis hábitos saludables</h2>
    <div class="pills sm" role="group" aria-label="Periodo">${pills}</div>
    <p class="mhrel ${rel.lv}">${rel.t}</p>
    ${recHtml}${goodHtml}
    <div class="mhdims">${dims}</div>
    ${trHtml}
    ${segHtml}
    <div class="card"><h2>Más</h2><div class="mhbtns"><button class="btn ghost" data-act="mhMonth">Resumen del mes</button><button class="btn ghost" data-act="mhPdf">Informe en PDF</button><button class="btn ghost" data-act="mhProf">Mis datos (opcional)</button><button class="btn ghost" data-act="mhRefs">Fuentes</button></div></div>
    <details class="adv"><summary>Calorías y nutrientes (información complementaria)</summary>${typeof mejorasCard==='function'?mejorasCard():''}</details>
    <p class="note">Información educativa basada en recomendaciones generales de población. No es una evaluación médica ni sustituye el consejo de tu médico o dietista.</p>`;
}
function hbOpen(keepScroll){ setSheet(hbView(), keepScroll); }

/* ---------- datos personales opcionales ---------- */
function hbProfView(){
  const P=hbP(), kgAuto=(S.body||[]).some(b=>b.peso);
  return `<button class="bk" data-act="mhBack">${ic('chevron-left',20)} Atrás</button><h2>Mis datos (opcional)</h2>
    <p class="mut">Nada es obligatorio. Sirve para ajustar las referencias. No se guarda tu fecha de nacimiento y no se calcula ningún diagnóstico.</p>
    <h3 class="sub">Tu edad</h3><div class="pills" role="group" aria-label="Edad">${HB_AGES.map(([k,l])=>`<button class="${P.age===k?'on':''}" data-act="mhAge" data-v="${k}" aria-pressed="${P.age===k}">${l}</button>`).join('')}</div>
    ${kgAuto?`<p class="mut">Tu peso se toma de tus medidas en «Evolución» (${hbNum(hbKg(),1)} kg).</p>`:`<h3 class="sub">Tu peso (kg)</h3><input id="mhkg" type="number" step="0.1" inputmode="decimal" value="${P.kg||''}" aria-label="Peso en kilos">`}
    <h3 class="sub">Lo que más te interesa</h3><div class="pills" role="group" aria-label="Objetivo">${HB_GOALS.map(([k,l])=>`<button class="${P.goal===k?'on':''}" data-act="mhGoal" data-v="${k}" aria-pressed="${P.goal===k}">${l}</button>`).join('')}</div>
    <h3 class="sub">Actividades que prefieres</h3><div class="pills" role="group" aria-label="Preferencias">${HB_PREFS.map(([k,l])=>`<button class="${(P.pref||[]).indexOf(k)>=0?'on':''}" data-act="mhPref" data-v="${k}" aria-pressed="${(P.pref||[]).indexOf(k)>=0}">${l}</button>`).join('')}</div>
    <div class="row"><button class="btn big" data-act="mhProfSave">Guardar</button></div>`;
}
/* ---------- seguimiento subjetivo: una pregunta por pantalla, todas se pueden saltar ---------- */
const HB_Q = [
  ['ap','¿Cómo ha estado tu apetito últimamente?',[['bien','Normal o bueno'],['menos','Algo menos de lo habitual'],['mucho','Mucho menos']]],
  ['pw','¿Has perdido peso sin proponértelo en los últimos meses?',[['no','No'],['si','Sí'],['ns','No lo sé']]],
  ['fn','¿Te cuestan más que antes algunas tareas de cada día (subir escaleras, levantarte, cargar la compra)?',[['no','No'],['si','Sí, algo más'],]],
  ['en','¿Cómo está tu energía?',[['bien','Bien'],['normal','Normal'],['baja','Baja']]],
  ['pa','¿Has mantenido tus paseos habituales?',[['si','Sí'],['mas','Más o menos'],['no','No']]]
];
let SEGST = null;
function hbSegView(){
  const i=SEGST.i; if(i>=HB_Q.length) return hbSegEnd();
  const q=HB_Q[i];
  return `<button class="bk" data-act="mhBack">${ic('chevron-left',20)} Salir</button><p class="mut">Pregunta ${i+1} de ${HB_Q.length}</p><h2>${q[1]}</h2>
    <div class="mhopts">${q[2].map(o=>`<button class="btn ghost big" data-act="mhSegA" data-k="${q[0]}" data-v="${o[0]}">${o[1]}</button>`).join('')}<button class="btn ghost" data-act="mhSegA" data-k="${q[0]}" data-v="">Prefiero no contestar</button></div>`;
}
function hbSegEnd(){
  const e=SEGST.e, any=Object.keys(e).length;
  if(any){ if(!S.seg) S.seg=[]; S.seg=S.seg.filter(x=>x.d!==ymd()); S.seg.push(Object.assign({d:ymd()},e)); if(S.seg.length>60) S.seg=S.seg.slice(-60); save(); }
  const warn=e.pw==='si'||e.fn==='si'||e.ap==='mucho';
  return `<h2>Gracias</h2>${any?'<p>Respuestas guardadas en tu móvil.</p>':'<p>No has respondido a nada y no se ha guardado nada.</p>'}
    ${warn?`<div class="card mhwarn"><p>Has indicado algo que conviene comentar con tu médico o tu enfermera. NutriBalance no puede decir a qué se debe ni sustituye una valoración profesional.</p></div>`:''}
    <div class="row"><button class="btn big" data-act="mhBack">Volver a mis hábitos</button></div>`;
}
/* ---------- resumen del mes (mes natural) ---------- */
function hbMonthRange(off){
  const t=new Date(); const m=new Date(t.getFullYear(), t.getMonth()-off, 1, 12), e=off===0?t:new Date(t.getFullYear(), t.getMonth()-off+1, 0, 12);
  const days=[]; for(let d=new Date(m); ymd(d)<=ymd(e); d=addDays(d,1)) days.push(ymd(d));
  return {from:days[0],to:days[days.length-1],days,label:m.toLocaleDateString('es-ES',{month:'long',year:'numeric'})};
}
function hbMonthView(off){
  const rg=hbMonthRange(off), ev=hbEval(rg), f=ev.food, a=ev.act, recs=(f.ok||a.ok)?hbRecs(ev):[], good=hbGood(ev);
  const bar=(v,max,label,txt)=>`<div class="mhbar"><div class="mhbl"><span>${label}</span><b>${txt}</b></div><div class="pbar" role="img" aria-label="${label}: ${txt}"><i style="width:${Math.min(100,max>0?v/max*100:0)}%"></i></div></div>`;
  const wt=ev.body.w;
  return `<button class="bk" data-act="mhBack">${ic('chevron-left',20)} Atrás</button><h2>Resumen de ${rg.label}</h2>
    <div class="pills sm"><button class="${off===0?'on':''}" data-act="mhMonth" data-v="0">Este mes</button><button class="${off===1?'on':''}" data-act="mhMonth" data-v="1">Mes anterior</button></div>
    ${(!f.ok&&!a.ok)?`<p class="mut">Hay pocos datos este mes para hacer un resumen fiable (${f.U} días con comidas, ${a.anyD} con algún registro).</p>`:''}
    <div class="card"><h2>Lo que has apuntado</h2>
      ${bar(f.U,ev.N,'Días con comidas apuntadas',`${f.U} de ${ev.N}`)}
      ${f.ok?bar(f.varIds,30,'Variedad',`${f.varIds} alimentos distintos`):''}
      ${a.ok?bar(a.minW,150,'Ejercicio por semana',`${hbNum(a.minW)} min`):''}
      ${a.stepsOK?bar(a.stepsAvg,a.stepsGoal||a.stepsAvg,'Pasos de media',`${hbNum(a.stepsAvg)}`):''}
      ${ev.str.ok?bar(ev.str.days,Math.max(8,ev.str.days),'Días de fuerza',`${ev.str.days}`):''}
      <p class="mut">${ev.body.wOK?`Peso: de ${wt[0].peso} a ${wt[wt.length-1].peso} kg.`:'Peso: sin evolución que mostrar este mes.'} ${ev.body.cOK?`Cintura: de ${ev.body.c[0].cin} a ${ev.body.c[ev.body.c.length-1].cin} cm.`:''}</p></div>
    ${good.length?`<div class="card mhgood"><h2>Lo que estás haciendo bien</h2><ul>${good.map(g=>`<li>${g}</li>`).join('')}</ul></div>`:''}
    ${recs.length?`<div class="card mhrec"><h2>Para el próximo mes</h2>${recs.map(x=>`<div class="mhrc"><b>${x.text}</b></div>`).join('')}</div>`:''}
    <p class="note">El resumen solo cuenta lo que has apuntado. ${hbReliability(ev).t}</p>`;
}
function hbRefsView(){
  return `<button class="bk" data-act="mhBack">${ic('chevron-left',20)} Atrás</button><h2>Fuentes</h2>
    <p class="mut">Cada recomendación se basa en estas fuentes. Son recomendaciones generales de población, no pautas individuales.</p>
    ${Object.keys(HB_REFS).map(k=>{ const r=HB_REFS[k]; return `<div class="card"><h2>${r.s}</h2><p style="margin:0 0 6px"><b>${esc(r.t)}</b></p><p class="mut" style="margin:0 0 6px"><b>Qué dice:</b> ${r.r}</p><p class="mut" style="margin:0 0 6px"><b>A quién se aplica:</b> ${r.p}</p><p class="mut" style="margin:0"><b>Límites:</b> ${r.l}</p></div>`; }).join('')}`;
}

/* ---------- 11) informe PDF (generador propio, sin librerías, sin red) ---------- */
const HB_W = {n:[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584],
  b:[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584]};
function hbAscii(s){
  return String(s).replace(/[→]/g,'->').replace(/≥/g,'>=').replace(/≤/g,'<=').replace(/≈/g,'~').replace(/[−]/g,'-').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/…/g,'...').replace(/[✓✔]/g,'').replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F]/gu,'').replace(/[^\x09\x0A\x20-\x7E\u00A0-\u00FF–—·€]/g,'');
}
function hbTW(s,size,bold){
  let w=0; const t=hbW_tab(bold);
  for(const ch of s){ let c=ch.charCodeAt(0); if(c>=32&&c<=126) w+=t[c-32]; else if(ch==='¿') w+=611; else if(ch==='¡') w+=333; else { const b=ch.normalize('NFD').charCodeAt(0); w+= (b>=32&&b<=126)?t[b-32]:556; } }
  return w*size/1000;
}
const hbW_tab = bold => bold?HB_W.b:HB_W.n;
function hbPdfBytes(sections,meta){
  const PW=595, PH=842, M=48, CW=PW-2*M; const pages=[]; let pg=null, y=0;
  const esc1=s=>{ let o=''; for(const ch of s){ const c=ch.charCodeAt(0); if(ch==='('||ch===')'||ch==='\\') o+='\\'+ch; else if(ch==='–') o+='\\226'; else if(ch==='—') o+='\\227'; else if(ch==='€') o+='\\200'; else if(c<256) o+= (c<32||c>126)?'\\'+c.toString(8).padStart(3,'0'):ch; else o+='?'; } return o; };
  const newPage=()=>{ pg=[]; pages.push(pg); y=PH-M-14; pg.push(`0.094 0.239 0.196 rg ${M} ${PH-30} ${CW} 2 re f`); };
  const col=c=>({ink:'0.16 0.18 0.16',mut:'0.40 0.45 0.42',forest:'0.094 0.239 0.196',sage:'0.40 0.52 0.46',terra:'0.77 0.55 0.41'}[c]||'0.16 0.18 0.16');
  const txt=(s,x,yy,size,bold,c)=>{ pg.push(`BT /${bold?'F2':'F1'} ${size} Tf ${col(c||'ink')} rg ${x} ${yy} Td (${esc1(hbAscii(s))}) Tj ET`); };
  const wrap=(s,size,bold,w)=>{ const out=[]; hbAscii(s).split('\n').forEach(par=>{ let line=''; par.split(/\s+/).forEach(wd=>{ const t=line?line+' '+wd:wd; if(hbTW(t,size,bold)>w&&line){ out.push(line); line=wd; } else line=t; }); out.push(line); }); return out; };
  const need=h=>{ if(y-h<M+20) newPage(); };
  const para=(s,size,bold,c,indent,gap)=>{ const L=wrap(s,size,bold,CW-(indent||0)); L.forEach(l=>{ need(size*1.4); txt(l,M+(indent||0),y,size,bold,c); y-=size*1.4; }); y-=(gap==null?4:gap); };
  newPage();
  pg.push(`0.094 0.239 0.196 rg 0 ${PH-110} ${PW} 110 re f`);
  pg.push(`BT /F2 26 Tf 1 1 1 rg ${M} ${PH-52} Td (NutriBalance) Tj ET`);
  pg.push(`BT /F1 12 Tf 0.66 0.73 0.65 rg ${M} ${PH-74} Td (${esc1(hbAscii(meta.title))}) Tj ET`);
  pg.push(`BT /F1 10 Tf 0.97 0.96 0.94 rg ${M} ${PH-92} Td (${esc1(hbAscii(meta.sub))}) Tj ET`);
  y=PH-110-28;
  sections.forEach(sec=>{
    need(60); y-=6; txt(sec.h,M,y,13,true,'forest'); y-=6; pg.push(`0.66 0.73 0.65 RG 0.8 w ${M} ${y} m ${M+CW} ${y} l S`); y-=14;
    (sec.items||[]).forEach(it=>{
      if(it.t==='p') para(it.s,10,false,it.c||'ink',it.i||0);
      else if(it.t==='kv'){ need(15); txt(it.k,M,y,10,false,'mut'); const vv=hbAscii(it.v); txt(vv,M+CW-hbTW(vv,10,true),y,10,true,'ink'); y-=15; }
      else if(it.t==='bar'){ need(26); txt(it.k,M,y,9.5,false,'mut'); const vv=hbAscii(it.v); txt(vv,M+CW-hbTW(vv,9.5,true),y,9.5,true,'ink'); y-=8; pg.push(`0.91 0.89 0.84 rg ${M} ${y-4} ${CW} 5 re f 0.4 0.52 0.46 rg ${M} ${y-4} ${Math.max(0,Math.min(1,it.f))*CW} 5 re f`); y-=16; }
      else if(it.t==='b'){ const L=wrap(it.s,10,false,CW-14); need(L.length*14+2); txt('-',M+2,y,10,true,'sage'); L.forEach(l=>{ txt(l,M+14,y,10,false,'ink'); y-=14; }); y-=2; }
    });
    y-=6;
  });
  pages.forEach((p,i)=>{ p.push(`BT /F1 8 Tf ${col('mut')} rg ${M} 28 Td (${esc1(hbAscii('NutriBalance · Informe de seguimiento personal. No es una evaluación médica ni un diagnóstico.'))}) Tj ET BT /F1 8 Tf ${col('mut')} rg ${PW-M-40} 28 Td (${esc1('Página')} ${i+1} de ${pages.length}) Tj ET`); });
  /* ensamblado del PDF (Latin-1: 1 carácter = 1 byte) */
  const objs=[]; const add=s=>{ objs.push(s); return objs.length; };
  add('<< /Type /Catalog /Pages 2 0 R >>'); add(''); const f1=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'), f2=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const kids=[]; pages.forEach(p=>{ const content=p.join('\n'); const c=add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`); kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${c} 0 R >>`)); });
  objs[1]=`<< /Type /Pages /Kids [${kids.map(k=>k+' 0 R').join(' ')}] /Count ${kids.length} >>`;
  const info=add(`<< /Title (${esc1(hbAscii(meta.title))}) /Producer (NutriBalance) >>`);
  let out='%PDF-1.4\n', off=[]; objs.forEach((o,i)=>{ off.push(out.length); out+=`${i+1} 0 obj\n${o}\nendobj\n`; });
  const xr=out.length; out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xr}\n%%EOF`;
  const u=new Uint8Array(out.length); for(let i=0;i<out.length;i++) u[i]=out.charCodeAt(i)&255; return u;
}
function hbPdfSections(ev){
  const f=ev.food,a=ev.act,p=ev.prot, S_=[];
  S_.push({h:'Datos registrados',items:[
    {t:'kv',k:'Días del periodo',v:String(ev.N)},{t:'kv',k:'Días con al menos 2 comidas apuntadas',v:String(f.U)},{t:'kv',k:'Días con algún registro (comida, ejercicio o pasos)',v:String(a.anyD)},
    {t:'p',s:hbReliability(ev).t,c:'mut'}]});
  const A=[]; if(f.ok){
    A.push({t:'bar',k:'Días con verdura',v:hbPct(f.verD),f:f.verD},{t:'bar',k:'Días con fruta',v:hbPct(f.fruD),f:f.fruD},
      {t:'kv',k:'Legumbres (veces por semana)',v:hbNum(f.legW,1)},{t:'kv',k:'Pescado y marisco (veces por semana)',v:hbNum(f.pesW,1)},{t:'kv',k:'Frutos secos (veces por semana)',v:hbNum(f.fseW,1)},
      {t:'kv',k:'Variedad (alimentos distintos)',v:String(f.varIds)},{t:'kv',k:'Días con bebidas azucaradas o zumo',v:hbPct(f.bzaD)},{t:'kv',k:'Días con ultraprocesados (estimado)',v:hbPct(f.upD)},
      {t:'p',s:`Calculado solo sobre los días con comidas apuntadas. Sin clasificar: ${Math.round(f.unkShare*100)} % de lo apuntado (por calorías). No se puede valorar: azúcares añadidos, fibra ni grasa saturada.`,c:'mut'});
  } else A.push({t:'p',s:`Pocos datos para valorar la alimentación (${f.U} días con comidas apuntadas; se necesitan ${f.min}).`});
  S_.push({h:'Alimentación',items:A});
  const B=[]; if(p.ok){ B.push({t:'kv',k:'Proteína apuntada, media (g/día)',v:hbNum(p.mean)}); if(p.perKg!=null) B.push({t:'kv',k:'Por kilo de peso (g/kg/día)',v:hbNum(p.perKg,2)},{t:'kv',k:'Referencia',v:p.ref.t}); B.push({t:'p',s:`Es proteína apuntada, no la ingesta real: depende de las comidas que se apuntan. Días contados: ${p.P}.`,c:'mut'}); } else B.push({t:'p',s:`Pocos datos de proteína (${p.P} días completos; se necesitan ${p.min}).`});
  S_.push({h:'Proteína',items:B});
  const C=[];
  if(a.ok) C.push({t:'kv',k:'Ejercicio apuntado (min/semana)',v:hbNum(a.minW)},{t:'kv',k:'Días con ejercicio apuntado',v:String(a.exDays)},{t:'kv',k:'Días de fuerza por semana',v:hbNum(ev.str.daysW,1)},{t:'kv',k:'Días de equilibrio o movilidad por semana',v:hbNum(ev.bal.daysW,1)});
  else C.push({t:'p',s:`Pocos datos para valorar el ejercicio (${a.exDays} días con ejercicio apuntado; se necesitan ${a.minEx}). Que no esté apuntado no significa que no se haga.`});
  if(a.stepsOK) C.push({t:'kv',k:'Pasos de media (días con pasos)',v:hbNum(a.stepsAvg)}); else C.push({t:'p',s:`Pocos datos de pasos (${a.stepsDays} días; se necesitan ${a.min}).`});
  C.push({t:'p',s:'Los pasos son un dato aparte: no se convierten en calorías ni en minutos ni se suman al ejercicio.',c:'mut'});
  S_.push({h:'Actividad y fuerza',items:C});
  { const cl=['silla','equi'].map(k=>{ const L=(typeof capList==='function')?capList(k).filter(x=>x.d>=ev.rg.from&&x.d<=ev.rg.to):[]; return L.length?{t:'b',s:(k==='silla'?'Prueba de la silla (levantadas en 30 s): ':'Equilibrio sobre una pierna (segundos, máx. 30): ')+L.map(x=>(x.d+' = '+(k==='silla'?x.v+(x.m?' con manos':''):'izq. '+(x.v==null?'-':x.v)+' / der. '+(x.v2==null?'-':x.v2)))).join('; ')}:null; }).filter(Boolean);
    S_.push({h:'Pruebas caseras de capacidad',items: cl.length? cl.concat([{t:'p',s:'Son pruebas para compararse con uno mismo; no son un diagnóstico ni miden el riesgo de caídas.',c:'mut'}]) : [{t:'p',s:'No hay pruebas hechas en este periodo.'}]}); }
  const wt=ev.body.w, ct=ev.body.c;
  S_.push({h:'Peso y cintura',items:[{t:'p',s:(ev.body.wOK?`Peso: de ${wt[0].peso} kg (${wt[0].d}) a ${wt[wt.length-1].peso} kg (${wt[wt.length-1].d}); ${wt.length} medidas.`:'Peso: sin evolución que mostrar (hacen falta al menos 2 medidas con días de separación).')+' '+(ev.body.cOK?`Cintura: de ${ct[0].cin} a ${ct[ct.length-1].cin} cm; ${ct.length} medidas.`:'')}]});
  const tr=(f.ok||a.ok)&&ev.rg.days.length<=90&&ev.rg.days.length>0&&MH.w!=='all'?hbTrend(ev):[];
  if(tr.length) S_.push({h:'Tendencias frente al periodo anterior',items:tr.map(t=>t.state==='nodata'?{t:'kv',k:t.label,v:'sin datos suficientes'}:{t:'kv',k:t.label,v:`${hbNum(t.b,t.dec)} -> ${hbNum(t.a,t.dec)} ${t.unit} (${t.word})`}).concat([{t:'p',s:'"Más" o "menos" no significa mejor ni peor y no indica la causa del cambio.',c:'mut'}])});
  const recs=(f.ok||a.ok)?hbRecs(ev):[];
  S_.push({h:'Recomendaciones generales',items: recs.length? recs.map(r=>({t:'b',s:r.text+' ('+r.why+(r.ref?' Fuente: '+HB_REFS[r.ref].s:' Referencia: tu objetivo de pasos')+')'})) : [{t:'p',s:'Con los datos apuntados no hay ningún cambio que destacar.'}]});
  S_.push({h:'Limitaciones',items:[{t:'b',s:'Solo se cuenta lo que se ha apuntado: lo que no se apunta no se puede valorar, y no equivale a que no se haya hecho.'},{t:'b',s:'Las cantidades de muchos registros antiguos no se guardaron: se cuentan comidas con cada alimento, no raciones exactas.'},{t:'b',s:'La clasificación de alimentos es por tipo de alimento; los alimentos manuales o personalizados quedan sin clasificar.'},{t:'b',s:'Son referencias generales de población, no pautas individuales. Este informe no es una evaluación médica ni un diagnóstico.'}]});
  S_.push({h:'Bibliografía',items:Object.keys(HB_REFS).map(k=>({t:'b',s:HB_REFS[k].t}))});
  return S_;
}
function hbPdf(){
  const rg=hbRange(MH.w), ev=hbEval(rg), nm=HB_WIN.find(w=>w[0]===MH.w)[1];
  const bytes=hbPdfBytes(hbPdfSections(ev),{title:'Informe de hábitos saludables', sub:`Periodo: ${rg.from} a ${rg.to} (${nm}) · Generado el ${ymd()}`});
  const blob=new Blob([bytes],{type:'application/pdf'}), a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='NutriBalance-informe-'+ymd()+'.pdf'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000); toast('Informe creado');
}

/* ---------- acciones ---------- */
function habitosAct(a,ds){
  switch(a){
    case 'mhOpen': MH.w='7'; MH.open=null; hbOpen(); return true;
    case 'mhBack': MH.open=null; hbOpen(); return true;
    case 'mhWin': MH.w=ds.v; hbOpen(true); return true;
    case 'mhProf': setSheet(hbProfView()); return true;
    case 'mhAge': S.prof=S.prof||{}; S.prof.age=(S.prof.age===ds.v?'':ds.v); save(); setSheet(hbProfView(),true); return true;
    case 'mhGoal': S.prof=S.prof||{}; S.prof.goal=(S.prof.goal===ds.v?'':ds.v); save(); setSheet(hbProfView(),true); return true;
    case 'mhPref': { S.prof=S.prof||{}; const l=S.prof.pref||[], i=l.indexOf(ds.v); if(i>=0) l.splice(i,1); else l.push(ds.v); S.prof.pref=l; save(); setSheet(hbProfView(),true); return true; }
    case 'mhProfSave': { S.prof=S.prof||{}; const el=document.getElementById('mhkg'); if(el){ const v=+String(el.value).replace(',','.'); S.prof.kg = v>0&&v<400 ? v : ''; } save(); toast('Guardado'); hbOpen(); return true; }
    case 'mhSeg': SEGST={i:0,e:{}}; setSheet(hbSegView()); return true;
    case 'mhSegA': { if(!SEGST) return true; if(ds.v) SEGST.e[ds.k]=ds.v; SEGST.i++; setSheet(hbSegView()); return true; }
    case 'mhMonth': setSheet(hbMonthView(+ds.v||0)); return true;
    case 'mhRefs': setSheet(hbRefsView()); return true;
    case 'mhPdf': hbPdf(); return true;
    case 'mhHydOn': S.prof=S.prof||{}; S.prof.hyd=1; save(); MH.open='F'; hbOpen(true); return true;
    case 'mhHydOff': S.prof=S.prof||{}; S.prof.hyd=0; save(); MH.open=null; hbOpen(true); return true;
    case 'mhHyd': { S.hyd=S.hyd||{}; const d=ymd(); S.hyd[d]=Math.max(0,(S.hyd[d]||0)+(+ds.v)); if(!S.hyd[d]) delete S.hyd[d]; save(); MH.open='F'; hbOpen(true); return true; }
  }
  return false;
}
document.addEventListener('toggle',e=>{ const d=e.target; if(d&&d.classList&&d.classList.contains('mhd')&&d.open) MH.open=d.dataset.k; },true);
