/* Medida — alimentos añadidos en la Fase 2.
   Solo se incluyen valores con fuente identificada. NO se han inventado valores.
   Fuente: Tabula® (Partearroyo et al., CEU-UCM): composición de alimentos y bebidas envasados en España según etiquetado,
   MEDIANA por categoría (ias.ceu.es/wp-content/uploads/Tabula_G2_ESP.pdf). Son categorías genéricas, no productos concretos:
   las medianas de cada nutriente se calculan por separado, por lo que no tienen por qué cuadrar exactamente con las kcal.
   Pendiente: no hay valores verificados para productos individuales (croissant, donut…): son marcas o fichas sueltas. */
/* Otros grupos de Tabula usados: G1 confitería, G3 snacks, G4 bebidas, G5 helados, G6 cereales, G7 lácteos, G8 quesos, G9 platos preparados. */
const EXTRA = [
 /* id, nombre, kcal, categoría, HC, proteína, grasa, líquido? */
 /* Bollería y dulces (G2, G1) */
 ['b_gal','Galletas dulces (mediana de la categoría)',473,'azucar',65.5,6.5,19],
 ['b_pas','Pastas y hojaldres dulces (mediana de la categoría)',503.5,'azucar',56,5.7,28],
 ['b_esc','Escones y bollos (mediana de la categoría)',348.5,'azucar',40,5.8,18],
 ['b_tar','Tartas y bizcochos (mediana de la categoría)',414,'azucar',52,5.3,20],
 ['c_cho','Confitería de chocolate (mediana)',545,'azucar',52,7.3,33],
 ['c_azu','Confitería de azúcar: caramelos, gominolas (mediana)',365,'azucar',70.1,3.5,1.7],
 ['c_bar','Barritas de cereales y similares (mediana)',467,'azucar',61,7.1,19],
 ['c_unt','Cremas de cacao para untar (mediana)',540.5,'azucar',57,4.6,31],
 ['h_agu','Helados y polos a base de agua (mediana)',85,'azucar',20,0.1,0.2],
 ['h_lac','Helados a base de lácteos (mediana)',272,'azucar',29,3.7,14],
 /* Snacks salados (G3) */
 ['s_pat','Patatas fritas de bolsa y chips (mediana)',516,'resto',52.5,6.2,30.8],
 ['s_cra','Galletas saladas y crackers (mediana)',427.5,'resto',64.8,10,12],
 ['s_ext','Snacks extruidos (ganchitos, etc.) (mediana)',494,'resto',61.2,6,25],
 ['s_fse','Frutos secos y semillas envasados (mediana)',567,'resto',12.8,18.2,43.7],
 /* Cereales de desayuno (G6) */
 ['d_cep','Cereales de desayuno procesados (mediana)',398,'pan',70,7.9,6.1],
 ['d_cem','Cereales de desayuno poco procesados (mediana)',367,'pan',64,12,4.8],
 /* Comida preparada y rápida (G9) */
 ['r_piz','Pizza (mediana)',236,'resto',27,10,9.1],
 ['r_san','Sándwich, wrap, hamburguesa, taco, perrito (mediana)',246,'resto',31,10,7.8],
 ['r_pas','Plato preparado de pasta o arroz con salsa (mediana)',172.5,'resto',25,5,4.9],
 ['r_ens','Ensalada preparada (mediana)',138,'resto',10.4,4.3,7.2],
 ['r_otr','Otros platos preparados con carne o verdura (mediana)',172,'resto',14.9,6.9,7.8],
 ['r_sop','Sopas y cremas (mediana)',38,'resto',4,0.9,1.5],
 /* Bebidas (G4) */
 ['v_zum','Zumo 100 % de fruta (mediana)',44,'beb',10,0.6,0.1,1],
 ['v_smo','Batido o smoothie de fruta (mediana)',72.5,'beb',16.7,0.6,0,1],
 ['v_bat','Batidos y cafés con leche envasados (mediana)',65,'beb',8.9,3,1.5,1],
 ['v_veg','Bebida vegetal (mediana)',45.5,'beb',6.7,0.8,1.7,1],
 ['v_ene','Bebida energética (mediana)',40.5,'beb',10.2,0,0,1],
 ['v_sab','Bebida de sabores a base de agua (mediana)',21,'beb',4.8,0,0,1],
 /* Lácteos (G7, G8) */
 ['l_yog','Yogures y leches fermentadas (mediana)',65,'resto',5.6,3.7,2.1],
 ['l_nat','Nata (mediana)',291,'aceite',5,2.3,28],
 ['l_que','Quesos, todos (mediana)',312,'resto',1.6,20,25],
 ['l_qpr','Quesos procesados (mediana)',262,'resto',3,13,21.5]
];
EXTRA.forEach(([id,n,k,c,h,p,f,liq])=>{ ING[id]={id,n,k,c,u:[],liq:!!liq,h,p,f,src:'Tabula (CEU-UCM), mediana por categoría'}; });

/* Fuentes de los pocos valores de la base original que SÍ se contrastaron (solo la energía; proteína/HC/grasa de estos ingredientes siguen sin verificar). */
ING.aoli.src='kcal contrastada con USDA FoodData Central (884 kcal/100 g); resto sin verificar';
ING.chor.src='kcal contrastada con USDA FoodData Central (455 kcal/100 g); resto sin verificar';
ING.garb.src='kcal contrastada con Moreiras et al. 2013 vía MAPA (373 kcal/100 g, garbanzo seco); resto sin verificar';


/* ===== Fiabilidad de los datos (v9) =====
   v = Verificado (fuente de composición identificable) · e = Estimado (aproximación o mediana de categoría)
   p = Personalizado (introducido por el usuario) · el estado «incompleto» se calcula aparte (faltan macros). */
const FIA={v:['Verificado','#216a3a','#d9efe0'],e:['Estimado','#8a5a00','#fbe8c7'],p:['Personalizado','#2f5f9e','#dce9f8']};
function fiaOf(i){ return i.fia || ((i.id&&String(i.id).indexOf('u_')===0)?'p':'e'); }
function incompleto(i){ return !i||i.k==null||i.p==null||i.f==null||i.h==null; }
function fiaChip(i){ const t=FIA[fiaOf(i)]||FIA.e; return `<span class="fia" style="color:${t[1]};background:${t[2]}">${t[0]}</span>`+(incompleto(i)?'<span class="fia" style="color:#8a1f1f;background:#f6d9d9">Incompleto</span>':''); }
Object.values(ING).forEach(i=>{ if(!i.fia) i.fia='e'; });

/* ===== Bollería industrial individual (v9) =====
   Fuente: USDA FoodData Central, SR Legacy, archivo oficial CSV (fdc.nal.usda.gov, abril 2018), leído directamente por programa (sin transcripción manual). Pesos por unidad: gramos de las porciones oficiales del mismo registro (food_portion). Nombres genéricos. Sin valor = no disponible (no se ha inventado).
   campos: id, nombre, kcal, P, HC, G, fibra, azúcares, saturadas, sal, unidades [[nombre,g]], fuente, referencia */
const BOL = [
  ['bo_cro',"Croissant de mantequilla",406.0,8.2,45.8,21.0,2.6,11.26,11.66,0.96,[["croissant mini", 28], ["croissant pequeño", 42], ["croissant mediano", 57], ["croissant grande", 67]],"USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Croissants, butter · sal = sodio 384 mg × 2,5","FDC 174987"],
  ['bo_don',"Donut glaseado (de levadura)",421.0,6.14,47.93,22.7,2.1,22.75,9.45,0.79,[["donut pequeño", 31], ["donut mediano", 60], ["donut grande", 75]],"USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Doughnuts, yeast-leavened, glazed, enriched (includes honey buns) · sal = sodio 316 mg × 2,5","FDC 172758"],
  ['bo_donc',"Donut con cobertura de chocolate (tipo bizcocho)",452.0,4.93,51.33,25.25,1.9,26.65,13.47,0.81,[["donut mediano", 43], ["mini donut (donette)", 18]],"USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Doughnuts, cake-type, plain, chocolate-coated or frosted · sal = sodio 326 mg × 2,5","FDC 174991"],
  ['bo_muf',"Muffin comercial (de arándanos)",375.0,4.49,53.0,16.07,1.1,31.47,2.84,0.84,[["muffin mini", 17], ["muffin pequeño", 66], ["muffin mediano", 113], ["muffin grande", 139]],"USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Muffins, blueberry, commercially prepared (Includes mini-muffins) · sal = sodio 336 mg × 2,5","FDC 172765"],
  ['bo_cook',"Cookie con pepitas de chocolate (comercial)",492.0,5.1,65.36,24.72,2.0,32.9,8.09,0.78,[["cookie", 12.9]],"USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Cookies, chocolate chip, commercially prepared, regular, higher fat, enriched · sal = sodio 311 mg × 2,5","FDC 172716"],
  ['bo_bro',"Brownie comercial",405.0,4.8,63.9,16.3,2.1,36.61,4.24,0.71,[["porción (cuadrado grande)", 56]],"USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Cookies, brownies, commercially prepared · sal = sodio 286 mg × 2,5","FDC 172713"],
  ['bo_pas',"Pastelito relleno de crema (bizcocho)",374.0,3.47,64.03,11.54,1.0,37.3,4.14,1.18,[["pastelito", 42]],"USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Cake, snack cakes, creme-filled, sponge · sal = sodio 470 mg × 2,5","FDC 174943"],
  ['bo_pch',"Pastelito relleno de crema, con cobertura de chocolate",399.0,3.63,60.31,15.93,3.2,37.76,4.88,0.83,[["pastelito", 50]],"USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Cake, snack cakes, creme-filled, chocolate with frosting · sal = sodio 332 mg × 2,5","FDC 174942"],
  ['bo_gal',"Galleta rellena de crema con cobertura de chocolate",481.0,3.6,66.4,26.4,5.2,49.58,7.43,0.81,[["galleta", 17]],"USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Cookies, chocolate sandwich, with creme filling, regular, chocolate-coated · sal = sodio 326 mg × 2,5","FDC 172719"],
  ['bo_gals',"Galleta rellena de crema (sándwich de chocolate)",464.0,5.21,71.0,19.14,2.9,40.67,5.65,0.97,[["galleta (1 ud, 36 g/3)", 12]],"USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Cookies, chocolate sandwich, with creme filling, regular; ración oficial 3 galletas = 36 g, por lo que 1 ud = 12 g (derivado) · sal = sodio 388 mg × 2,5","FDC 172718"],
  ['bo_bar',"Barquillo relleno de crema",502.0,3.84,70.64,23.24,1.6,42.95,11.9,0.26,[["barquillo", 10.1]],"USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Cookies, sugar wafers with creme filling, regular · sal = sodio 103 mg × 2,5","FDC 172736"],
  ['bo_gof',"Gofre congelado (comercial)",285.0,6.47,42.98,9.7,2.2,4.91,1.53,1.59,[["gofre", 35]],"USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Waffles, plain, frozen, ready-to-heat · sal = sodio 638 mg × 2,5","FDC 175038"],
  ['bo_tor',"Tortitas de arroz integral (sin sal)",387.0,8.2,81.5,2.8,4.2,0.88,0.57,0.07,[["tortita", 9]],"USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Snacks, rice cakes, brown rice, plain, unsalted · sal = sodio 26 mg × 2,5","FDC 170250"],
  ['bo_bcr',"Barrita de cereales con cobertura de chocolate",466.0,5.8,63.8,24.9,3.4,null,14.22,0.5,[["barrita", 35]],"USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Snacks, granola bars, soft, coated, milk chocolate coating, chocolate chip · sal = sodio 200 mg × 2,5","FDC 167545"],
  ['bo_pte',"Galleta de mantequilla (pasta de té)",467.0,6.1,68.9,18.8,0.8,20.24,11.05,0.7,[["galleta", 5]],"USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Cookies, butter, commercially prepared, enriched · sal = sodio 282 mg × 2,5","FDC 174950"],
  ['bo_biz',"Bizcocho industrial (esponja)",290.0,5.4,61.0,2.7,0.5,36.66,0.8,1.56,[["trozo", 38]],"USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Cake, sponge, commercially prepared · sal = sodio 623 mg × 2,5","FDC 172706"],
  ['bo_bizm',"Bizcocho industrial de mantequilla",353.0,5.0,53.64,13.96,0.6,33.36,4.81,0.94,[["trozo individual", 49]],"USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Cake, pound, commercially prepared, butter (includes fresh and frozen) · sal = sodio 377 mg × 2,5","FDC 172704"]
];
BOL.forEach(([id,n,k,p,h,f,fib,sug,sat,salt,u,src,ref])=>{ ING[id]={id,n,k,c:'azucar',u,liq:false,h,p,f,fib,sug,sat,salt,src,ref,grp:'bol',fia:'v',estado:'tal como se vende',d:'2026-12-16'}; });
/* Estimado: tabla británica de composición (venta al por menor) leída vía patient.info; sin porción documentada */
ING.bo_mufc={id:'bo_mufc',n:'Muffin de chocolate (comercial)',k:436,c:'azucar',u:[],liq:false,h:50,p:5.5,f:25,fib:1,sug:31,sat:4.8,salt:null,src:'Tabla británica de composición (venta minorista), vía patient.info: Muffins, American, chocolate, retail',ref:'',grp:'bol',fia:'e',estado:'tal como se vende',d:'2026-12-16'};
['b_gal','b_pas','b_esc','b_tar'].forEach(id=>{ if(ING[id]) ING[id].grp='bol'; });


/* ===== Coherencia energética (v9) =====
   Energía esperada = 4·P + 4·HC + 9·G (+ 7·alcohol). NO corrige nada: solo informa. Casos con explicación conocida:
   · alcohol (vino, cerveza, destilados): el alcohol aporta 7 kcal/g y no figura entre los macros.
   · fruta y verdura: la fibra aporta ~2 kcal/g (no 4) y la lista de raciones usa HC calibrados; la desviación es esperable.
   · medianas de categoría: cada nutriente es una mediana propia, no tienen por qué cuadrar. */
const ALC_IDS=['vino','cerv','dest'];
function coherencia(i){
  if(!i||incompleto(i)||i.k<20) return null;
  const est=4*i.p+4*i.h+9*i.f, dev=(est-i.k)/i.k*100;
  if(ALC_IDS.indexOf(i.id)>=0) return {est,dev,estado:'alcohol',txt:'La energía incluye el alcohol (7 kcal/g), que no figura entre los macros: es normal que no cuadre.'};
  if(Math.abs(dev)<=15) return {est,dev,estado:'ok',txt:'Coherente (4P+4HC+9G ≈ '+Math.round(est)+' kcal, desviación '+Math.round(dev)+' %).'};
  let why='Puede deberse a la fibra, a polialcoholes, a redondeos o a que los HC sigan el criterio de las listas de raciones.';
  if(/mediana/i.test(i.n)) why='Es una mediana de categoría: cada nutriente se calcula por separado.';
  return {est,dev,estado:'revisar',txt:'Revisar: 4P+4HC+9G ≈ '+Math.round(est)+' kcal frente a '+Math.round(i.k)+' ('+(dev>0?'+':'')+Math.round(dev)+' %). '+why+' No se ha corregido sin contrastar con la fuente.'};
}

/* v9 — Fruta y alcachofa: HC (carbohidrato por diferencia, total) tomados de USDA SR Legacy; antes calibrados con listas de raciones */
const USDA_FRU={
  manz:[13.81,2.4,10.39,0,'FDC 171688',"Apples, raw, with skin (Includes foods for USDA's Food Distr"],
  plat:[22.84,2.6,12.23,0,'FDC 173944',"Bananas, raw"],
  nara:[11.75,2.4,9.35,0,'FDC 169097',"Oranges, raw, all commercial varieties"],
  mand:[13.34,1.8,10.58,0,'FDC 169105',"Tangerines, (mandarin oranges), raw"],
  pera:[15.23,3.1,9.75,0,'FDC 169118',"Pears, raw"],
  uva:[18.1,0.9,15.48,0,'FDC 174683',"Grapes, red or green (European type, such as Thompson seedle"],
  melo:[8.16,0.9,7.86,0,'FDC 169092',"Melons, cantaloupe, raw"],
  sand:[7.55,0.4,6.2,0,'FDC 167765',"Watermelon, raw"],
  fres:[7.68,2.0,4.89,0,'FDC 167762',"Strawberries, raw"],
  meloc:[9.54,1.5,8.39,0,'FDC 169928',"Peaches, yellow, raw"],
  kiwi:[14.66,3.0,8.99,0,'FDC 168153',"Kiwifruit, green, raw"],
  pina:[13.12,1.4,9.85,0,'FDC 169124',"Pineapple, raw, all varieties"],
  higo:[19.18,2.9,16.26,0,'FDC 173021',"Figs, raw"],
  cerez:[16.01,2.1,12.82,0,'FDC 171719',"Cherries, sweet, raw"],
  alca:[10.51,5.4,0.99,0,'FDC 169205',"Artichokes, (globe or french), raw"]
};
Object.entries(USDA_FRU).forEach(([id,a])=>{const i=ING[id];if(!i)return;i.fib=a[1];i.sug=a[2];i.ref=a[4];i.d='2026-12-16';i.fia='v';i.estado='crudo, parte comestible';i.src='USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): '+a[5]+'. HC = carbohidrato total por diferencia (incluye fibra).';});

/* v9.0.2 — Segundo lote USDA (SR Legacy, CSV oficial): se sustituyen k/P/HC/G por los del registro USDA del mismo alimento. HC = total por diferencia (incluye fibra) */
const USDA_B2={
  garb:[378.0,20.47,62.95,6.04,12.2,10.7,'FDC 173756',"Chickpeas (garbanzo beans, bengal gram), mature seeds, raw"],
  alme:[579.0,21.15,21.55,49.93,12.5,4.35,'FDC 170567',"Nuts, almonds"],
  nuec:[654.0,15.23,13.71,65.21,6.7,2.61,'FDC 170187',"Nuts, walnuts, english"],
  caca:[567.0,25.8,16.13,49.24,8.5,4.72,'FDC 172430',"Peanuts, all types, raw"],
  pist:[560.0,20.16,27.17,45.32,10.6,7.66,'FDC 170184',"Nuts, pistachio nuts, raw"],
  avel:[628.0,14.95,16.7,60.75,9.7,4.34,'FDC 170581',"Nuts, hazelnuts or filberts"],
  fsec:[607.0,19.5,22.42,53.5,6.4,5.0,'FDC 170585',"Nuts, mixed nuts, dry roasted, with peanuts, without salt added"],
  tom:[18.0,0.88,3.89,0.2,1.2,2.63,'FDC 170457',"Tomatoes, red, ripe, raw, year round average"],
  pimr:[26.0,0.99,6.03,0.3,2.1,4.2,'FDC 170108',"Peppers, sweet, red, raw"],
  broc:[34.0,2.82,6.64,0.37,2.6,1.7,'FDC 170379',"Broccoli, raw"],
  calaz:[34.0,0.95,8.59,0.13,1.5,2.2,'FDC 170489',"Squash, winter, all varieties, raw"],
  vino:[85.0,0.07,2.61,0.0,0.0,0.62,'FDC 173190',"Alcoholic beverage, wine, table, red"],
  acei:[145.0,1.03,3.84,15.32,3.3,0.54,'FDC 169096',"Olives, pickled, canned or bottled, green"],
  pipa:[584.0,20.78,20.0,51.46,8.6,2.62,'FDC 170562',"Seeds, sunflower seed kernels, dried"]
};
Object.entries(USDA_B2).forEach(([id,a])=>{const i=ING[id];if(!i)return;i.k=a[0];i.p=a[1];i.h=a[2];i.f=a[3];i.fib=a[4];i.sug=a[5];i.ref=a[6];i.d='2026-12-17';i.fia='v';i.src='USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): '+a[7]+'. HC = carbohidrato total por diferencia (incluye fibra).';});
