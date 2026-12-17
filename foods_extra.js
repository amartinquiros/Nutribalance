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
ING.vino.alc=10.6; ING.cerv.alc=3.9; ING.dest.alc=33.4; /* USDA FDC 173190, 168746, 174815 (g de alcohol por 100 g; en estas tres bebidas antiguas se trata 1 g ≈ 1 ml) */
function coherencia(i){
  if(!i||incompleto(i)||i.k<20) return null;
  const est=4*i.p+4*i.h+9*i.f, dev=(est-i.k)/i.k*100;
  if(ALC_IDS.indexOf(i.id)>=0||i.alc>0) return {est,dev,estado:'alcohol',txt:'La energía incluye el alcohol (7 kcal/g), que no figura entre los macros: es normal que no cuadre.'};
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


/* ===== v11.1 — más desayunos: cafés (sin azúcar / 1 / 2 sobres), panes, tostadas y cereales =====
   Ingredientes nuevos: valores leídos del archivo oficial CSV de USDA FoodData Central, SR Legacy (abril 2018), sin transcripción manual.
   sal = sodio (mg) × 2,5 / 1000 (g/100 g). Unidades: gramos de las porciones oficiales del mismo registro.
   «Copos de maíz» es el registro USDA de una marca (RALSTON Corn Flakes) usado como referencia genérica; «Granola» es la casera de USDA.
   SR Legacy no incluye muesli: no se ha añadido un muesli sin fuente. */
const USDA_B3=[
  /* id, nombre, kcal, P, HC, G, fibra, azúcares, saturadas, sodio mg, unidades, categoría, líquido, estado, FDC, descripción USDA */
  ['lechd','Leche desnatada',35,3.37,4.86,0.18,0,5.09,0.117,42,[['vaso',200],['taza',150]],'beb',1,'líquida','FDC 173432','Milk, nonfat, fluid, without added vitamin A and vitamin D (fat free or skim)'],
  ['lecon','Leche condensada azucarada',321,7.91,54.4,8.7,0,54.4,5.486,127,[],'azucar',0,'tal como se vende','FDC 171275','Milk, canned, condensed, sweetened'],
  ['pan_c','Pan de centeno',259,8.5,48.3,3.3,5.8,3.85,0.626,603,[['rebanada',32],['rebanada fina',25]],'pan',0,'tal como se vende','FDC 172684','Bread, rye'],
  ['pan_m','Pan de molde blanco',266,8.85,49.42,3.33,2.7,5.67,0.698,490,[['rebanada',29],['rebanada fina',20]],'pan',0,'tal como se vende','FDC 174924','Bread, white, commercially prepared (includes soft bread crumbs)'],
  ['pan_g','Pan multicereales',265,13.36,43.34,4.23,7.4,6.39,0.872,381,[['rebanada',26],['rebanada grande',41]],'pan',0,'tal como se vende','FDC 168013','Bread, multi-grain (includes whole-grain)'],
  ['qcre','Queso crema para untar',350,6.15,5.52,34.44,0,3.76,20.213,314,[],'resto',0,'tal como se vende','FDC 173418','Cheese, cream'],
  ['cflk','Copos de maíz (corn flakes)',384,5.9,88.01,0.91,2.7,7.84,0.227,571,[['cuenco',30]],'pan',0,'tal como se vende','FDC 174648','Cereals ready-to-eat, RALSTON Corn Flakes'],
  ['gran','Granola',489,13.67,53.88,24.31,8.9,19.8,3.957,26,[['cuenco',40]],'pan',0,'casera','FDC 171646','Cereals ready-to-eat, granola, homemade']
];
USDA_B3.forEach(([id,n,k,p,h,f,fib,sug,sat,na,u,c,liq,est,ref,desc])=>{
  ING[id]={id,n,k,c,u,liq:!!liq,h,p,f,fib,sug,sat,salt:Math.round(na*2.5)/1000,
    src:'USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): '+desc+' · sal = sodio '+na+' mg × 2,5',ref,fia:'v',estado:est,d:'2026-12-17'};
});

/* Aguacate ya existía en la base (kcal 160, unidad 150 g): se conserva el id y las unidades y se completa con el registro USDA (mismos 160 kcal). */
(function(){ const a=ING.agua; Object.assign(a,{p:2.0,h:8.53,f:14.66,fib:6.7,sug:0.66,sat:2.126,salt:0.018,u:a.u.concat([['ración (50 g)',50]]),src:'USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): Avocados, raw, all commercial varieties · sal = sodio 7 mg × 2,5',ref:'FDC 171705',fia:'v',estado:'crudo, parte comestible',d:'2026-12-17'}); })();

/* Edulcorante de mesa (sacarina, sucralosa…): en etiqueta, 0 kcal por sobre o pastilla. Sin registro USDA: valor de etiqueta, no verificado. */
ING.edul={id:'edul',n:'Edulcorante (sobre o pastilla)',k:0,c:'resto',u:[['sobre',1]],liq:false,h:0,p:0,f:0,fib:0,sug:0,sat:0,salt:0,src:'Valor de etiqueta habitual (0 kcal por sobre/pastilla); no verificado contra una tabla. Algunos sobres con maltodextrina aportan <4 kcal.',ref:'',fia:'e',estado:'tal como se vende',d:'2026-12-17'};

/* Desayunos con opciones (v11.2). En lugar de un plato por variante, el plato base pregunta lo que cambia (leche, endulzante, pan, rebanadas, aceite, cantidad…).
   Raciones orientativas: taza de café 40–50 ml, vaso de leche 200 ml, rebanada de pan 30 g, 1 cucharada de aceite 14 g, sobre de azúcar 5 g. */
[
  ['Café solo','☕',[['cafe',50]],{ml:ML_CAFE,opts:[oDulceCafe()]}],
  ['Café cortado','☕',[['cafe',40],['leche',50]],{ml:ML_CAFE,opts:[oLeche(1),oDulceCafe()]}],
  ['Capuchino','☕',[['cafe',40],['leche',120]],{ml:ML_CAFE,opts:[oLeche(1),oDulceCafe()]}],
  ['Café bombón (con leche condensada)','☕',[['cafe',40],['lecon',30]],{ml:ML_CAFE}],
  ['Vaso de leche con cacao','🥛',[['leche',200],['cacao',12]],{nomult:1,opts:[oLeche(0),{t:'count',p:1,q:'¿Cuántas cucharadas de cacao?',per:12,min:1,max:4,unit:'cucharada',unitP:'cucharadas'},oDulceCer()]}],
  ['Tostada con jamón cocido y queso','🥪',[['pan',60],['jamc',30],['queso',20]],{nomult:1,opts:[oPan(0),oReb(0),oRell([1,2])]}],
  ['Tostada con aguacate','🥑',[['pan',60],['agua',50]],{nomult:1,opts:[oPan(0),oReb(0),oRell([1])]}],
  ['Tostada con queso crema','🍞',[['pan',60],['qcre',20]],{nomult:1,opts:[oPan(0),oReb(0),oRell([1])]}],
  ['Tostada con huevo revuelto','🍳',[['pan',60],['huevo',55],['aoli',5]],{nomult:1,opts:[oPan(0),oReb(0),{t:'count',p:1,q:'¿Cuántos huevos?',per:55,min:1,max:3,unit:'huevo',unitP:'huevos'}]}],
  ['Tostada con mantequilla','🍞',[['pan',60],['mant',10]],{nomult:1,opts:[oPan(0),oReb(0),oRell([1])]}],
  ['Tostada con miel','🍯',[['pan',60],['miel',14]],{nomult:1,opts:[oPan(0),oReb(0),{t:'count',p:1,q:'¿Cuántas cucharaditas de miel?',per:7,min:1,max:6,unit:'cucharadita',unitP:'cucharaditas'}]}],
  ['Tostada con crema de cacao','🍫',[['pan',60],['c_unt',15]],{nomult:1,opts:[oPan(0),oReb(0),oRell([1])]}],
  ['Pan con chocolate','🍫',[['pan',60],['choc',10]],{nomult:1,opts:[oPan(0),oReb(0),{t:'count',p:1,q:'¿Cuántas onzas de chocolate?',per:10,min:1,max:4,unit:'onza',unitP:'onzas'}]}],
  ['Yogur con granola','🥣',[['yog',125],['gran',40]],{nomult:1,opts:[{t:'amt',p:1,q:'¿Cuánta granola?',pick:[['Poca',20],['Normal',40],['Mucha',60]]},oDulceCer()]}]
].forEach(([n,e,l,x])=>CATALOG.push([n,e,'des',l,x]));


/* ===== v11.3 — ampliación de platos y guarniciones =====
   Ingredientes nuevos: valores leídos del CSV oficial USDA FoodData Central SR Legacy (abril 2018), sin transcripción manual; sal = sodio × 2,5.
   «Salchichas frescas» = registro USDA de salchicha italiana de cerdo (referencia genérica). «Pechuga de pavo», «conejo», «costillas»: USDA, parte comestible cruda.
   Cantidades de cada plato: raciones orientativas mías (pesos en crudo, como el resto de la base). */
const USDA_B4=[
 ['patak','Patata cocida',86.0,1.71,20.01,0.1,1.8,0.89,0.026,5.0,[['unidad mediana', 150]],'resto',0,'cocida, sin sal','FDC 170440','Potatoes, boiled, cooked without skin, flesh, without salt'],
 ['costi','Costillas de cerdo (crudas)',277.0,15.47,0.0,23.4,0.0,0.0,7.529,81.0,[],'resto',0,'crudo','FDC 167853','Pork, fresh, spareribs, separable lean and fat, raw'],
 ['cone','Conejo (crudo)',136.0,20.05,0.0,5.55,0.0,null,1.66,41.0,[],'resto',0,'crudo','FDC 172521','Game meat, rabbit, domesticated, composite of cuts, raw'],
 ['pavo','Pechuga de pavo (cruda)',114.0,23.66,0.14,1.48,0.0,0.05,0.289,113.0,[],'resto',0,'crudo','FDC 171098','Turkey, whole, breast, meat only, raw'],
 ['salc','Salchichas frescas de cerdo (crudas, tipo italiano)',290.0,13.9,2.97,24.26,0.0,1.19,8.615,563.0,[],'resto',0,'crudo','FDC 171631','Sausage, Italian, pork, mild, raw'],
 ['meji','Mejillones (crudos, sin concha)',86.0,11.9,3.69,2.24,0.0,0.0,0.425,286.0,[],'resto',0,'crudo','FDC 174216','Mollusks, mussel, blue, raw'],
 ['pulp','Pulpo (crudo)',82.0,14.91,2.2,1.04,0.0,0.0,0.227,230.0,[],'resto',0,'crudo','FDC 174218','Mollusks, octopus, common, raw'],
 ['alma','Almejas (crudas, sin concha)',86.0,14.67,3.57,0.96,0.0,0.0,0.187,601.0,[],'resto',0,'crudo','FDC 174214','Mollusks, clam, mixed species, raw'],
 ['moza','Queso mozzarella',299.0,22.17,2.4,22.14,0.0,0.0,13.9,486.0,[],'resto',0,'tal como se vende','FDC 170845','Cheese, mozzarella, whole milk'],
 ['flan','Flan de huevo',145.0,4.53,22.78,4.03,0.0,22.78,1.799,53.0,[],'azucar',0,'receta casera','FDC 167574','Desserts, flan, caramel custard, prepared-from-recipe'],
 ['arrl','Arroz con leche',146.0,3.2,24.92,3.69,0.5,15.26,1.899,106.0,[],'azucar',0,'preparado','FDC 168063','Restaurant, Latino, arroz con leche (rice pudding)'],
 ['hela','Helado de vainilla',207.0,3.5,23.6,11.0,0.7,21.22,6.79,80.0,[],'azucar',0,'tal como se vende','FDC 167575','Ice creams, vanilla'],
 ['yogf','Yogur de frutas',102.0,4.37,19.05,1.08,0.0,19.05,0.697,58.0,[],'resto',0,'tal como se vende','FDC 171285','Yogurt, fruit, low fat, 10 grams protein per 8 ounce']
];
USDA_B4.forEach(([id,n,k,p,h,f,fib,sug,sat,na,u,c,liq,est,ref,desc])=>{
  ING[id]={id,n,k,c,u,liq:!!liq,h,p,f,fib,sug,sat,salt:na==null?null:Math.round(na*2.5)/1000,
    src:'USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): '+desc+(na==null?'':' · sal = sodio '+na+' mg × 2,5'),ref,fia:'v',estado:est,d:'2026-12-17'};
});
(function(){
  const A=(n,e,t,l,x)=>CATALOG.push([n,e,t,l,x]);
  const OIL=oAcei;
  /* ---- Carnes ---- */
  A('Muslo de pollo al horno','🍗','carn',[['muslo',150],['aoli',5]],{opts:[oGuar(G_CARNE)]});
  A('Pollo al ajillo','🍗','carn',[['muslo',150],['ajo',6],['aoli',15],['vino',20]],{opts:[oGuar(G_CARNE)]});
  A('Pollo empanado','🍗','carn',[['pech',120],['huevo',15],['panr',25],['aoli',25]],{opts:[oGuar(G_CARNE)]});
  A('Pechuga de pavo a la plancha','🦃','carn',[['pavo',150],['aoli',5]],{opts:[oGuar(G_CARNE)]});
  A('Conejo al ajillo','🥩','carn',[['cone',150],['ajo',6],['aoli',15],['vino',20]],{opts:[oGuar(G_CARNE)]});
  A('Costillas de cerdo asadas','🍖','carn',[['costi',200]],{opts:[oGuar(G_CARNE)]});
  A('Chuletas de cerdo a la plancha','🥩','carn',[['cerdo',170],['aoli',5]],{opts:[oGuar(G_CARNE)]});
  A('Filete de ternera a la plancha','🥩','carn',[['tern',150],['aoli',5]],{opts:[oGuar(G_CARNE)]});
  A('Estofado de ternera con patatas y zanahoria','🍲','carn',[['tern',120],['pata',100],['zana',40],['cebo',30],['aoli',12],['vino',30]]);
  A('Salchichas a la plancha','🌭','carn',[['salc',120],['aoli',3]],{opts:[oGuar(G_CARNE)]});
  A('Hamburguesa sin pan','🍔','carn',[['picada',120],['aoli',3]],{opts:[oGuar(G_CARNE)]});
  /* ---- Pescados y mariscos ---- */
  A('Merluza a la plancha','🐟','pes',[['merl',180],['aoli',5]],{opts:[oGuar(G_PESC)]});
  A('Merluza rebozada','🐟','pes',[['merl',150],['harin',20],['huevo',20],['aoli',25]],{opts:[oGuar(G_PESC)]});
  A('Merluza en salsa verde','🐟','pes',[['merl',180],['aoli',10],['ajo',3],['harin',5],['guis',20]],{opts:[oGuar(G_PESC)]});
  A('Dorada o lubina a la plancha','🐟','pes',[['dora',200],['aoli',8]],{opts:[oGuar(G_PESC)]});
  A('Atún a la plancha','🐟','pes',[['atunf',150],['aoli',5]],{opts:[oGuar(G_PESC)]});
  A('Bacalao rebozado','🐟','pes',[['bacal',150],['harin',20],['huevo',20],['aoli',25]],{opts:[oGuar(G_PESC)]});
  A('Calamares a la romana','🦑','pes',[['calam',150],['harin',25],['huevo',20],['aoli',25]],{opts:[oGuar(G_PESC)]});
  A('Gambas a la plancha','🍤','pes',[['gamb',150],['aoli',5]]);
  A('Gambas al ajillo','🍤','pes',[['gamb',120],['ajo',6],['aoli',20]]);
  A('Mejillones al vapor','🦪','pes',[['meji',150],['cebo',20],['tomf',30],['aoli',5]]);
  A('Almejas a la marinera','🦪','pes',[['alma',150],['ajo',3],['aoli',10],['vino',20],['harin',5]]);
  A('Pulpo a la gallega','🐙','pes',[['pulp',200],['patak',120],['aoli',10]]);
  /* ---- Arroces y pasta ---- */
  A('Arroz con verduras','🍚','arr',[['arroz',70],['pimr',40],['judv',40],['alca',30],['tom',40],['aoli',12]]);
  A('Arroz negro con calamares','🍚','arr',[['arroz',75],['calam',100],['tomf',30],['cebo',20],['aoli',12]]);
  A('Arroz al horno','🍚','arr',[['arroz',75],['costi',60],['garbk',40],['tom',40],['aoli',12]]);
  A('Fideuà','🍝','arr',[['pasta',80],['gamb',40],['calam',40],['tomf',30],['aoli',12]]);
  A('Macarrones con tomate y queso','🍝','arr',[['pasta',80],['tomf',100],['queso',20],['aoli',5]]);
  A('Macarrones gratinados con jamón','🍝','arr',[['pasta',80],['jamc',30],['nata',30],['queso',20],['tomf',50]]);
  A('Lasaña de carne','🍝','arr',[['pasta',60],['picada',70],['tomf',80],['leche',100],['harin',12],['mant',12],['queso',25]]);
  A('Canelones de carne (3)','🍝','arr',[['pasta',45],['picada',60],['leche',120],['harin',12],['mant',12],['queso',20],['tomf',40]]);
  A('Espaguetis con gambas y ajo','🍝','arr',[['pasta',80],['gamb',60],['ajo',4],['aoli',15]]);
  A('Pasta con atún y tomate','🍝','arr',[['pasta',80],['atuna',40],['tomf',80],['aoli',5]]);
  A('Ensalada de pasta con atún y huevo','🥗','arr',[['pasta',60],['atunn',40],['tom',60],['huevo',25],['mayo',15],['acei',15]]);
  A('Pizza (2 porciones)','🍕','arr',[['r_piz',200]],{ml:{0.5:'1 porción',1:'2 porciones',1.5:'3 porciones',2:'4 porciones'}});
  /* ---- Platos de cuchara ---- */
  A('Alubias con verduras (sin chorizo)','🍲','cuch',[['alub',200],['zana',30],['cebo',20],['pimv',20],['aoli',10]]);
  A('Fabada asturiana','🍲','cuch',[['alub',200],['chor',30],['panc',25],['cerdo',30]]);
  A('Lentejas con arroz','🍲','cuch',[['lent',40],['arroz',20],['zana',30],['cebo',20],['aoli',10]]);
  A('Garbanzos con bacalao y espinacas','🍲','cuch',[['garb',60],['bacal',50],['espi',80],['huevo',25],['aoli',8]]);
  A('Judías verdes con patatas','🥬','cuch',[['judv',200],['pata',100],['jams',10],['ajo',3],['aoli',10]]);
  A('Sopa de fideos','🥣','cuch',[['caldo',250],['pasta',30]]);
  A('Sopa de pollo con arroz','🥣','cuch',[['caldo',250],['arroz',20],['pech',30],['zana',20]]);
  A('Sopa de ajo','🥣','cuch',[['pan',40],['ajo',6],['huevo',55],['caldo',250],['aoli',10],['jams',10]]);
  A('Crema de calabaza','🥣','cuch',[['calaz',200],['pata',50],['cebo',30],['nata',20],['aoli',5]]);
  A('Crema de puerros','🥣','cuch',[['puer',150],['pata',100],['cebo',20],['nata',20],['aoli',5]]);
  A('Puré de patata y verduras','🥣','cuch',[['pata',120],['zana',80],['puer',60],['aoli',5]]);
  A('Taza de caldo de pollo','🥣','cuch',[['caldo',250]]);
  /* ---- Verduras y huevos ---- */
  A('Huevos revueltos','🍳','ver',[['huevo',110],['aoli',8]],{nomult:1,opts:[oHuev(0),oAcei(1),oGuar(G_HUEVO)]});
  A('Huevos cocidos','🥚','ver',[['huevo',110]],{nomult:1,opts:[oHuev(0),oGuar(G_HUEVO)]});
  A('Huevos rotos con jamón','🍳','ver',[['huevo',110],['jams',30],['aoli',10]],{nomult:1,opts:[oHuev(0),oAcei(2),oGuar([0],0)]});
  A('Revuelto de champiñones','🍳','ver',[['huevo',110],['cham',100],['aoli',8]],{nomult:1,opts:[oHuev(0),oAcei(2),oGuar(G_HUEVO)]});
  A('Tortilla de calabacín','🍳','ver',[['huevo',110],['calab',100],['cebo',20],['aoli',10]],{opts:[oGuar(G_HUEVO)]});
  A('Espárragos trigueros a la plancha','🌿','ver',[['espa',150],['aoli',6]]);
  A('Alcachofas a la plancha con jamón','🌿','ver',[['alca',150],['aoli',6],['jams',10]]);
  A('Berenjenas rebozadas','🍆','ver',[['bere',150],['harin',15],['huevo',15],['aoli',20]]);
  A('Pimientos de Padrón','🫑','ver',[['pimv',120],['aoli',12]]);
  A('Pimientos asados con ajo','🫑','ver',[['pimr',150],['aoli',8],['ajo',3]]);
  A('Champiñones al ajillo','🍄','ver',[['cham',200],['ajo',5],['aoli',15],['vino',10]]);
  A('Judías verdes con jamón','🥬','ver',[['judv',200],['jams',20],['aoli',8],['ajo',3]]);
  A('Brócoli o coliflor hervidos con aceite','🥦','ver',[['broc',200],['aoli',8],['ajo',2]]);
  A('Escalivada','🍆','ver',[['pimr',100],['bere',100],['cebo',60],['aoli',12]]);
  A('Verduras hervidas con patata','🥕','ver',[['judv',100],['zana',60],['pata',100],['aoli',8]]);
  A('Ensalada verde','🥗','ver',[['lechu',80],['tom',60],['cebo',15],['pepi',40],['aoli',10]],{opts:[oAcei(4)]});
  A('Ensalada caprese','🍅','ver',[['tom',150],['moza',60],['aoli',10]]);
  A('Ensalada de garbanzos','🥗','ver',[['garbk',100],['tom',60],['cebo',15],['pimv',30],['aoli',10]]);
  A('Ensalada de pollo','🥗','ver',[['lechu',60],['pech',80],['tom',60],['aoli',10]]);
  /* ---- Tapas, raciones y bocadillos ---- */
  A('Bocadillo de tortilla de patatas','🥖','tap',[['pan',100],['pata',100],['huevo',70],['cebo',20],['aoli',20]]);
  A('Bocadillo de jamón cocido y queso','🥖','tap',[['pan',100],['jamc',40],['queso',30]]);
  A('Bocadillo de lomo con queso','🥖','tap',[['pan',100],['cerdo',80],['queso',20],['aoli',8]]);
  A('Bocadillo de calamares','🥖','tap',[['pan',100],['calam',100],['harin',15],['huevo',15],['aoli',18]]);
  A('Bocadillo de atún con tomate','🥖','tap',[['pan',100],['atuna',50],['tom',40],['mayo',10]]);
  A('Bocadillo de chorizo','🥖','tap',[['pan',100],['chor',40]]);
  A('Bocadillo de queso','🥖','tap',[['pan',100],['queso',40]]);
  A('Sándwich mixto','🥪','tap',[['pan_m',60],['jamc',30],['queso',20],['mant',5]]);
  A('Croquetas','🧆','tap',[['leche',90],['harin',15],['mant',10],['jams',20],['huevo',15],['panr',25],['aoli',12]],{ml:{0.5:'3 croquetas',1:'6 croquetas',1.5:'9 croquetas',2:'12 croquetas'}});
  A('Empanadilla de atún','🥟','tap',[['harin',35],['aoli',12],['atuna',25],['tomf',15]],{ml:{1:'1 empanadilla',2:'2 empanadillas',3:'3 empanadillas'}});
  A('Plato de jamón serrano','🥓','tap',[['jams',60]]);
  A('Tabla de queso curado','🧀','tap',[['queso',50]]);
  A('Patatas bravas','🥔','tap',[['pata',200],['aoli',22],['tomf',40],['mayo',10]]);
  A('Bolsa pequeña de patatas fritas','🥔','tap',[['s_pat',30]]);
  /* ---- Fruta y postres ---- */
  A('Melocotón','🍑','pos',[['meloc',150]]);
  A('Uvas (un racimo pequeño)','🍇','pos',[['uva',150]]);
  A('Fresas (un cuenco)','🍓','pos',[['fres',150]]);
  A('Kiwis (2)','🥝','pos',[['kiwi',140]]);
  A('Piña (una rodaja)','🍍','pos',[['pina',100]]);
  A('Cerezas (un puñado)','🍒','pos',[['cerez',80]]);
  A('Higos (2)','🫐','pos',[['higo',100]]);
  A('Flan de huevo','🍮','pos',[['flan',120]]);
  A('Arroz con leche','🍚','pos',[['arrl',150]]);
  A('Helado de vainilla (una copa)','🍨','pos',[['hela',100]]);
  A('Yogur de frutas','🥛','pos',[['yogf',125]]);
  A('Trozo de bizcocho','🍰','pos',[['bo_biz',40]]);
  A('Trozo de tarta','🍰','pos',[['b_tar',100]]);
})();

/* ===== v12.3 — Bebidas (sin alcohol y alcohólicas) =====
   Fuente: USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04). Valores por 100 g convertidos a POR 100 ml con la densidad del propio registro
   (peso de 1 fl oz o 1 taza según la tabla de porciones de USDA; si no hay dato, 1 g/ml). Alcohol: gramos de etanol por 100 ml (campo «alc», USDA nutriente 1018 × densidad).
   Medidas caseras (vaso, caña, copa, chupito…): convención de la app (como en vino/cerveza ya existentes), NO proceden de USDA; los cócteles usan la porción de USDA.
   Son valores medios de registros genéricos de EE. UU.: la graduación y el azúcar de cada marca varían. Se calculan UBE con 1 UBE = 10 g de alcohol (Ministerio de Sanidad de España). */
const USDA_BEB=[
 ["b_agua","Agua del grifo",0.0,0.0,0.0,0.0,0.0,0.0,0.0,4.0,[["vaso", 200], ["botella (500 ml)", 500]],0,"FDC 173647","Beverages, water, tap, drinking",1.001],
 ["b_aguam","Agua mineral embotellada",0.0,0.0,0.0,0.0,0.0,0.0,0.0,2.0,[["vaso", 200], ["botella (500 ml)", 500]],0,"FDC 174158","Water, bottled, generic",1.001],
 ["b_cafd","Café descafeinado",0.0,0.1,0.0,0.0,0.0,0.0,0.0,2.0,[["taza", 50], ["taza grande", 200]],0,"FDC 171889","Beverages, coffee, brewed, prepared with tap water, decaffeinated",1.001],
 ["b_espr","Café expreso",9.0,0.12,1.67,0.18,0.0,0.0,0.09,14.01,[["taza", 50]],0,"FDC 171891","Beverages, coffee, brewed, espresso, restaurant-prepared",1.001],
 ["b_teneg","Té negro",1.0,0.0,0.3,0.0,0.0,0.0,0.0,3.0,[["taza", 200]],0,"FDC 173227","Beverages, tea, black, brewed, prepared with tap water",1.001],
 ["b_teverd","Té verde",1.0,0.23,0.0,0.0,0.0,0.0,0.0,1.04,[["taza", 200]],0,"FDC 171917","Beverages, tea, green, brewed, regular",1.036],
 ["b_infu","Infusión de hierbas (no manzanilla)",1.0,0.0,0.2,0.0,0.0,0.0,0.0,1.0,[["taza", 200]],0,"FDC 173232","Beverages, tea, herb, other than chamomile, brewed",1.001],
 ["b_manz","Infusión de manzanilla",1.0,0.0,0.2,0.0,0.0,0.0,0.0,1.0,[["taza", 200]],0,"FDC 174156","Beverages, tea, herb, brewed, chamomile",1.001],
 ["b_soja","Bebida de soja (original, sin enriquecer)",55.5,3.36,6.45,1.8,0.62,4.1,0.21,52.38,[["vaso", 200], ["taza", 150]],0,"FDC 172446","Soymilk, original and vanilla, unfortified",1.027],
 ["b_alm","Bebida de almendras sin azúcar",16.6,0.44,1.45,1.06,0.22,0.9,0.09,79.7,[["vaso", 200], ["taza", 150]],0,"FDC 174832","Beverages, almond milk, unsweetened, shelf stable",1.107],
 ["b_arroz","Bebida de arroz sin azúcar",47.7,0.28,9.3,0.98,0.3,5.35,0.0,39.55,[["vaso", 200], ["taza", 150]],0,"FDC 171942","Beverages, rice milk, unsweetened",1.014],
 ["b_coco","Bebida de coco (con azúcar, enriquecida)",31.4,0.21,2.96,2.11,0.0,2.54,2.11,19.27,[["vaso", 200], ["taza", 150]],0,"FDC 174116","Beverages, coconut milk, sweetened, fortified with calcium, vitamins A, B12, D2",1.014],
 ["b_lchoc","Leche con chocolate (desnatada)",70.8,3.58,14.23,0.0,0.0,8.87,0.0,83.5,[["vaso", 200], ["taza", 150]],0,"FDC 171303","Milk, chocolate, fat free, with added vitamin A and vitamin D",1.057],
 ["b_kefir","Kéfir natural (semidesnatado)",44.2,3.89,4.9,1.05,0.0,4.73,0.68,41.08,[["vaso", 200]],0,"FDC 170904","Kefir, lowfat, plain, LIFEWAY",1.027],
 ["b_zman","Zumo de manzana (sin azúcar añadido)",48.2,0.1,11.84,0.14,0.21,10.08,0.02,4.19,[["vaso", 200]],0,"FDC 173933","Apple juice, canned or bottled, unsweetened, without added ascorbic acid",1.048],
 ["b_zuva","Zumo de uva (sin azúcar añadido)",64.1,0.4,15.79,0.14,0.21,15.18,0.03,5.34,[["vaso", 200]],0,"FDC 173042","Grape juice, canned or bottled, unsweetened, without added ascorbic acid",1.069],
 ["b_zpin","Zumo de piña (sin azúcar añadido)",56.0,0.38,13.6,0.13,0.21,10.55,0.01,2.11,[["vaso", 200]],0,"FDC 169947","Pineapple juice, canned or bottled, unsweetened, without added ascorbic acid",1.057],
 ["b_zpom","Zumo de pomelo",40.7,0.52,9.6,0.1,0.1,9.5,0.01,1.04,[["vaso", 200]],0,"FDC 173039","Grapefruit juice, white, raw",1.044],
 ["b_ztom","Zumo de tomate (sin sal añadida)",17.5,0.87,3.63,0.3,0.41,2.65,0.02,10.27,[["vaso", 200]],0,"FDC 170545","Tomato juice, canned, without salt added",1.027],
 ["b_zzan","Zumo de zanahoria",39.9,0.95,9.26,0.15,0.8,3.9,0.03,65.87,[["vaso", 200]],0,"FDC 170491","Carrot juice, canned",0.998],
 ["b_limon","Limonada (preparada con concentrado)",44.9,0.05,11.3,0.16,0.1,10.74,0.01,4.18,[["vaso", 200]],0,"FDC 173667","Beverages, lemonade, frozen concentrate, pink, prepared with water",1.045],
 ["b_tonic","Tónica",35.1,0.0,9.07,0.0,0.0,9.07,0.0,12.37,[["lata", 330], ["vaso", 200]],0,"FDC 171869","Beverages, carbonated, tonic water",1.031],
 ["b_ginger","Ginger ale",35.1,0.0,9.03,0.0,0.0,9.18,0.0,7.22,[["lata", 330], ["vaso", 200]],0,"FDC 174846","Beverages, carbonated, ginger ale",1.031],
 ["b_limlim","Refresco de lima-limón",42.7,0.09,10.85,0.0,0.0,10.81,0.0,10.41,[["lata", 330], ["vaso", 200]],0,"FDC 173205","Beverages, carbonated, lemon-lime soda, no caffeine",1.041],
 ["b_naran","Refresco de naranja",50.3,0.0,12.89,0.0,0.0,null,0.0,12.58,[["lata", 330], ["vaso", 200]],0,"FDC 174854","Beverages, carbonated, orange",1.048],
 ["b_iso","Bebida isotónica (tipo Gatorade)",26.8,0.0,6.63,0.0,0.0,5.4,0.0,40.21,[["botella (500 ml)", 500], ["vaso", 200]],0,"FDC 173660","Beverages, PEPSICO QUAKER, Gatorade, G performance O 2, ready-to-drink.",1.031],
 ["b_cerv0","Cerveza sin alcohol (malta, incl. sin alcohol)",37.0,0.21,8.06,0.12,0.0,8.06,0.02,13.01,[["caña", 200], ["botellín", 330]],0.3,"FDC 174863","Malt beverage, includes non-alcoholic beer",1.001],
 ["a_cervl","Cerveza light",28.9,0.24,1.64,0.0,0.0,0.09,0.0,3.99,[["caña", 200], ["botellín", 330]],3.1,"FDC 168749","Alcoholic beverage, beer, light",0.998],
 ["a_cervf","Cerveza fuerte (mayor graduación)",60.0,0.93,0.28,0.0,0.0,0.0,0.0,4.14,[["caña", 200], ["botellín", 330]],8.0,"FDC 171906","Alcoholic beverages, beer, higher alcohol",1.035],
 ["a_tinto","Vino tinto",84.5,0.07,2.59,0.0,0.0,0.62,0.0,3.98,[["copa", 100], ["copa grande", 150]],10.5,"FDC 173190","Alcoholic beverage, wine, table, red",0.994],
 ["a_blanc","Vino blanco",81.5,0.07,2.58,0.0,0.0,0.95,0.0,4.97,[["copa", 100], ["copa grande", 150]],10.2,"FDC 174837","Alcoholic beverage, wine, table, white",0.994],
 ["a_rosad","Vino rosado",85.1,0.37,3.89,0.0,0.0,3.89,0.0,5.12,[["copa", 100], ["copa grande", 150]],9.8,"FDC 171908","Alcoholic beverages, wine, rose",1.025],
 ["a_dulce","Vino dulce (de postre)",159.7,0.2,13.66,0.0,0.0,7.76,0.0,8.98,[["copa pequeña", 50]],15.3,"FDC 173176","Alcoholic beverage, wine, dessert, sweet",0.998],
 ["a_jerez","Vino de postre seco (tipo jerez seco)",151.7,0.2,11.65,0.0,0.0,1.09,0.0,8.98,[["copa pequeña", 50]],15.3,"FDC 175112","Alcoholic beverage, wine, dessert, dry",0.998],
 ["a_vsin","Vino sin alcohol",5.9,0.49,1.08,0.0,0.0,1.08,0.0,6.87,[["copa", 100]],0,"FDC 174157","Beverages, Wine, non-alcoholic",0.981],
 ["a_sidra","Sidra (sidra dura)",56.0,0.0,5.92,0.0,0.0,5.92,0.0,4.0,[["vaso", 200], ["botella (330 ml)", 330]],4.0,"FDC 174146","Beverages, AMBER, hard cider",1.0],
 ["a_sake","Sake",131.9,0.49,4.92,0.0,0.0,0.0,0.0,1.97,[["copa pequeña", 50]],15.8,"FDC 167723","Alcoholic beverage, rice (sake)",0.984],
 ["a_ron","Ron (40 % vol.)",217.1,0.0,0.0,0.0,0.0,0.0,0.0,0.94,[["copa", 50], ["chupito", 30]],31.4,"FDC 174817","Alcoholic beverage, distilled, rum, 80 proof",0.94],
 ["a_vodka","Vodka (40 % vol.)",217.1,0.0,0.0,0.0,0.0,0.0,0.0,0.94,[["copa", 50], ["chupito", 30]],31.4,"FDC 174818","Alcoholic beverage, distilled, vodka, 80 proof",0.94],
 ["a_whis","Whisky (43 % vol.)",235.0,0.0,0.09,0.0,0.0,0.09,0.0,0.0,[["copa", 50], ["chupito", 30]],33.8,"FDC 174819","Alcoholic beverage, distilled, whiskey, 86 proof",0.94],
 ["a_gin","Ginebra (40 % vol.)",217.1,0.0,0.0,0.0,0.0,0.0,0.0,0.94,[["copa", 50], ["chupito", 30]],31.4,"FDC 174815","Alcoholic beverage, distilled, all (gin, rum, vodka, whiskey) 80 proof",0.94],
 ["a_lcaf","Licor de café (≈ 26 % vol.)",395.5,0.12,55.08,0.35,0.0,45.08,0.12,9.42,[["chupito", 30], ["copa", 50]],25.5,"FDC 175097","Alcoholic beverage, liqueur, coffee, 53 proof",1.177],
 ["a_lcre","Licor de café con crema (≈ 17 % vol.)",344.0,2.95,21.99,16.52,0.0,20.79,10.17,96.78,[["chupito", 30], ["copa", 50]],14.5,"FDC 175098","Alcoholic beverage, liqueur, coffee with cream, 34 proof",1.052],
 ["a_menta","Crema de menta (≈ 36 % vol.)",421.5,0.0,47.26,0.34,0.0,47.26,0.02,5.68,[["chupito", 30], ["copa", 50]],33.9,"FDC 173168","Alcoholic beverage, creme de menthe, 72 proof",1.136],
 ["a_daiq","Daiquiri (receta)",189.9,0.06,7.09,0.06,0.1,5.7,0.01,5.1,[["cóctel", 60]],23.6,"FDC 169574","Alcoholic beverage, daiquiri, prepared-from-recipe",1.021],
 ["a_pinac","Piña colada (receta)",184.8,0.45,24.06,2.0,0.32,23.71,1.74,6.37,[["cóctel", 133]],10.5,"FDC 168752","Alcoholic beverage, pina colada, prepared-from-recipe",1.062],
 ["a_wsour","Whisky sour (receta)",157.3,0.06,13.18,0.06,0.0,13.14,0.01,62.71,[["cóctel", 103]],14.9,"FDC 174812","Alcoholic beverage, whiskey sour, prepared from item 14028",1.028]
];
USDA_BEB.forEach(([id,n,k,p,h,f,fib,sug,sat,na,u,alc,ref,desc,dens])=>{
  ING[id]={id,n,k,c:'beb',u,liq:true,h,p,f,fib,sug,sat,salt:na==null?null:Math.round(na*2.5)/1000,alc:alc||0,
    src:'USDA FoodData Central, SR Legacy (archivo oficial CSV 2018-04): '+desc+' · por 100 ml = por 100 g × '+dens+' g/ml'+(alc?' · alcohol '+alc+' g/100 ml':''),ref,fia:'v',estado:'líquida',d:'2026-12-17'};
});
