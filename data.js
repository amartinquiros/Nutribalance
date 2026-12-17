'use strict';
/* Base de ingredientes. Fila: [id, nombre, kcal por 100 g (o ml), categoría, unidades caseras 'nombre:gramos,...', líquido?]
   Valores típicos redondeados (orden de magnitud tipo USDA/BEDCA). NO verificados uno a uno: son orientativos. */
const ING_RAW = [
['aoli','Aceite de oliva',884,'aceite','cucharada:14,cucharadita:4.5,chorreón:20'],
['mant','Mantequilla',717,'aceite','cucharadita:5,porción:10'],
['mayo','Mayonesa',680,'aceite','cucharada:15'],
['azuc','Azúcar',387,'azucar','sobre:5,cucharadita:5,cucharada:12'],
['miel','Miel',304,'azucar','cucharadita:7,cucharada:21'],
['merm','Mermelada',250,'azucar','cucharadita:7,cucharada:20'],
['cacao','Cacao soluble',380,'azucar','cucharada:12'],
['choc','Chocolate negro',598,'azucar','onza:10'],
['gall','Galleta María',440,'pan','unidad:6'],
['pan','Pan blanco',265,'pan','rebanada:30,bollo:100'],
['panint','Pan integral',250,'pan','rebanada:30'],
['panr','Pan rallado',395,'pan','cucharada:8'],
['harin','Harina de trigo',364,'pan','cucharada:10'],
['arroz','Arroz (crudo)',360,'pan',''],
['pasta','Pasta (cruda)',360,'pan',''],
['arrozk','Arroz (cocido)',130,'pan',''],
['pastak','Pasta (cocida)',158,'pan',''],
['avena','Copos de avena',380,'pan','cucharada:8'],
['cere','Cereales de desayuno',375,'pan','cuenco:40'],
['crois','Croissant / bollería',406,'pan','unidad:60'],
['pata','Patata',77,'resto','unidad mediana:150'],
['bata','Boniato',86,'resto','unidad:200'],
['garb','Garbanzos (secos)',373,'resto','puñado:30'],
['garbk','Garbanzos (cocidos)',164,'resto',''],
['lent','Lentejas (secas)',350,'resto','puñado:30'],
['lentk','Lentejas (cocidas)',116,'resto',''],
['alub','Alubias blancas (cocidas)',139,'resto',''],
['huevo','Huevo',143,'resto','unidad:55'],
['pech','Pechuga de pollo (cruda)',120,'resto',''],
['muslo','Muslo de pollo con piel (crudo)',211,'resto',''],
['tern','Ternera (cruda)',150,'resto',''],
['cerdo','Cerdo, lomo (crudo)',160,'resto',''],
['picada','Carne picada mixta (cruda)',250,'resto',''],
['jams','Jamón serrano',240,'resto','loncha:15'],
['jamc','Jamón cocido',120,'resto','loncha:20'],
['chor','Chorizo',455,'resto','rodaja:8'],
['panc','Panceta / tocino',520,'resto','loncha:15'],
['merl','Merluza (cruda)',80,'resto',''],
['salm','Salmón (crudo)',208,'resto',''],
['atunf','Atún fresco (crudo)',130,'resto',''],
['atunn','Atún en lata al natural',100,'resto','lata:50'],
['atuna','Atún en lata en aceite',200,'resto','lata:50'],
['sard','Sardinas (crudas)',135,'resto',''],
['boq','Boquerones (crudos)',131,'resto',''],
['gamb','Gambas / langostinos (crudos)',90,'resto',''],
['calam','Calamar (crudo)',92,'resto',''],
['bacal','Bacalao (crudo)',82,'resto',''],
['dora','Dorada / lubina (cruda)',100,'resto',''],
['leche','Leche entera',62,'beb','vaso:200,taza:150',1],
['lechs','Leche semidesnatada',46,'beb','vaso:200,taza:150',1],
['yog','Yogur natural',61,'resto','unidad:125'],
['queso','Queso curado / semicurado',390,'resto','loncha:20,trozo:30'],
['nata','Nata para cocinar',200,'resto','cucharada:15'],
['tom','Tomate',18,'resto','unidad:120'],
['tomf','Tomate frito (de bote)',85,'resto','cucharada:15'],
['cebo','Cebolla',40,'resto','unidad:100'],
['ajo','Ajo',149,'resto','diente:3'],
['pimv','Pimiento verde',20,'resto','unidad:100'],
['pimr','Pimiento rojo',31,'resto','unidad:150'],
['zana','Zanahoria',41,'resto','unidad:80'],
['calab','Calabacín',17,'resto',''],
['bere','Berenjena',25,'resto',''],
['judv','Judías verdes',31,'resto',''],
['espi','Espinacas',23,'resto',''],
['lechu','Lechuga',15,'resto',''],
['pepi','Pepino',15,'resto',''],
['cham','Champiñones',22,'resto',''],
['coli','Coliflor',25,'resto',''],
['broc','Brócoli',34,'resto',''],
['puer','Puerro',61,'resto',''],
['calaz','Calabaza',26,'resto',''],
['repo','Repollo / col',25,'resto',''],
['acel','Acelgas',19,'resto',''],
['guis','Guisantes',81,'resto','cucharada:15'],
['alca','Alcachofas',47,'resto',''],
['espa','Espárragos',20,'resto',''],
['acei','Aceitunas (sin hueso)',145,'resto','unidad:4'],
['agua','Aguacate',160,'resto','unidad:150'],
['manz','Manzana',52,'resto','unidad:180'],
['plat','Plátano',89,'resto','unidad:120'],
['nara','Naranja',47,'resto','unidad:130'],
['mand','Mandarina',53,'resto','unidad:75'],
['pera','Pera',57,'resto','unidad:170'],
['uva','Uvas',69,'resto','racimo:150'],
['melo','Melón',34,'resto','rodaja:200'],
['sand','Sandía',30,'resto','rodaja:300'],
['fres','Fresas',32,'resto','puñado:100'],
['meloc','Melocotón',39,'resto','unidad:150'],
['kiwi','Kiwi',61,'resto','unidad:70'],
['pina','Piña',50,'resto','rodaja:80'],
['higo','Higos',74,'resto','unidad:50'],
['cerez','Cerezas',63,'resto','puñado:80'],
['alme','Almendras',579,'resto','puñado:28'],
['nuec','Nueces',654,'resto','puñado:28'],
['caca','Cacahuetes',567,'resto','puñado:28'],
['pist','Pistachos',560,'resto','puñado:28'],
['avel','Avellanas',628,'resto','puñado:28'],
['pipa','Pipas de girasol',584,'resto','puñado:28'],
['fsec','Frutos secos (mezcla)',600,'resto','puñado:28'],
['vino','Vino',85,'beb','copa:100',1],
['cerv','Cerveza',43,'beb','caña:200,botellín:330',1],
['cola','Refresco de cola',42,'beb','lata:330',1],
['zero','Refresco light / zero',1,'beb','lata:330',1],
['zumo','Zumo de naranja',45,'beb','vaso:200',1],
['cafe','Café solo',2,'beb','taza:50',1],
['caldo','Caldo de verduras o pollo (casero)',8,'resto','',1],
['dest','Destilado (whisky, ron, ginebra…)',231,'beb','copa:50',1]
];
const ING = {};
ING_RAW.forEach(r=>{ING[r[0]]={id:r[0],n:r[1],k:r[2],c:r[3],liq:!!r[5],
  u:(r[4]||'').split(',').filter(Boolean).map(s=>{const i=s.lastIndexOf(':');return [s.slice(0,i),+s.slice(i+1)];})};});

/* Opciones de personalización de un plato (v11.2): preguntas cortas con botones. El plato guarda su composición por defecto
   y las opciones solo la modifican al añadirlo. t: swap = cambiar un ingrediente por otro (misma cantidad) · amt = elegir una cantidad
   (gramos) · count = nº de unidades · scale = poco/normal/mucho sobre varios ingredientes · sweet = endulzante (tipo y nº de unidades). */
const PANES=[['Pan blanco','pan'],['Pan integral','panint'],['Pan de centeno','pan_c'],['Multicereales','pan_g'],['Pan de molde','pan_m']];
const LECHES=[['Entera','leche'],['Semidesnatada','lechs'],['Desnatada','lechd']];
const oPan=p=>({t:'swap',p,q:'¿Qué pan?',pick:PANES});
const oReb=p=>({t:'count',p,q:'¿Cuántas rebanadas?',per:30,min:1,max:6,unit:'rebanada',unitP:'rebanadas'});
const oLeche=p=>({t:'swap',p,q:'¿Con qué leche?',pick:LECHES});
const oAcei=p=>({t:'amt',p,q:'¿Cuánto aceite?',pick:[['Un chorrito',5],['Un poco',10],['Una cucharada',14],['Un chorreón',20]]});
const oRell=ps=>({t:'scale',ps,q:'¿Cuánto relleno?',pick:[['Poco',0.5],['Normal',1],['Mucho',1.5]]});
const oDulceCafe=()=>({t:'sweet',q:'¿Lo endulzas?',none:'Sin azúcar',unit:'sobre',unitP:'sobres',kinds:[['Azúcar','azuc',5],['Edulcorante','edul',1]]});
const oDulceCer=()=>({t:'sweet',q:'¿Lo endulzas?',none:'Sin endulzar',unit:'cucharadita',unitP:'cucharaditas',kinds:[['Azúcar','azuc',5],['Miel','miel',7],['Edulcorante','edul',1]]});

/* Guarniciones (v11.3): [nombre, [[ingrediente, gramos de una ración NORMAL]]]. Pesos en crudo, como el resto de la base. La ración se elige Poca ×0,5 / Normal / Mucha ×1,5.
   Patatas fritas y verduras llevan el aceite que absorben o con que se aliñan: cantidad orientativa mía (no hay tabla de aceite absorbido verificada). */
const SIDES=[
  ['Patatas fritas',[['pata',150],['aoli',15]]],
  ['Patatas cocidas',[['patak',150]]],
  ['Patatas asadas',[['pata',150],['aoli',8]]],
  ['Verduras hervidas',[['judv',100],['zana',40],['aoli',5]]],
  ['Verduras a la plancha',[['calab',80],['pimr',50],['cham',50],['aoli',8]]],
  ['Ensalada',[['lechu',60],['tom',60],['cebo',15],['aoli',8]]],
  ['Arroz blanco',[['arrozk',120]]],
  ['Pan',[['pan',45]]]
];
const SIZES=[['Poca',0.5],['Normal',1],['Mucha',1.5]];
const G_CARNE=[0,1,2,3,4,5,6], G_PESC=[0,1,3,4,5,6], G_HUEVO=[0,5,4,7], G_VERD=[1,5,7];
const oGuar=(ids,def)=>({t:'side',q:'¿Con qué guarnición?',ids,def:def==null?-1:def});
const oHuev=p=>({t:'count',p,q:'¿Cuántos huevos?',per:55,min:1,max:4,unit:'huevo',unitP:'huevos'});
const ML_CAFE={1:'1 café',2:'2 cafés',3:'3 cafés'};
/* Catálogo: [nombre, emoji, tipo, [[ingrediente, gramos de UNA ración], ...], extras opcionales {opts, ml, nomult}] */
const CATALOG = [
['Tostada con aceite y tomate','🍞','des',[['pan',60],['aoli',20],['tom',40]],{nomult:1,opts:[oPan(0),oReb(0),oAcei(1)]}],
['Tostada con jamón serrano y aceite','🥪','des',[['pan',60],['jams',30],['aoli',10]],{nomult:1,opts:[oPan(0),oReb(0),oRell([1]),oAcei(2)]}],
['Tostada con mantequilla y mermelada','🍞','des',[['pan',60],['mant',10],['merm',20]],{nomult:1,opts:[oPan(0),oReb(0),oRell([1,2])]}],
['Café con leche','☕','des',[['leche',150],['azuc',10],['cafe',30]],{ml:ML_CAFE,opts:[oLeche(0),oDulceCafe()]}],
['Leche con cacao y 4 galletas','🥛','des',[['leche',200],['cacao',15],['gall',24]]],
['Cereales con leche','🥣','des',[['cere',40],['leche',200]],{nomult:1,opts:[{t:'swap',p:0,q:'¿Qué cereales?',pick:[['Normales','cere'],['Copos de maíz','cflk'],['Azucarados','d_cep'],['Integrales','d_cem'],['Copos de avena','avena'],['Granola','gran']]},{t:'amt',p:0,q:'¿Cuántos cereales?',pick:[['Poco',30],['Normal',40],['Mucho',60]]},oLeche(1),{t:'amt',p:1,q:'¿Cuánta leche?',pick:[['Medio vaso',100],['Un vaso',200],['Vaso y medio',300]]},oDulceCer()]}],
['Yogur con avena y plátano','🥣','des',[['yog',125],['avena',30],['plat',100]]],
['Croissant','🥐','des',[['crois',60]]],
['Lentejas estofadas con chorizo','🍲','cuch',[['lent',60],['chor',20],['pata',50],['zana',30],['cebo',20],['aoli',10]]],
['Lentejas con verduras (sin embutido)','🍲','cuch',[['lent',60],['zana',40],['cebo',30],['pimv',30],['aoli',10]]],
['Potaje de garbanzos con espinacas','🍲','cuch',[['garb',60],['espi',100],['ajo',3],['aoli',10]]],
['Cocido (garbanzos, carne, chorizo y verdura)','🍲','cuch',[['garb',50],['tern',50],['chor',20],['panc',15],['pata',80],['zana',40],['repo',60]]],
['Alubias con chorizo','🍲','cuch',[['alub',200],['chor',25],['zana',30],['cebo',20],['aoli',10]]],
['Sopa de picadillo','🥣','cuch',[['caldo',250],['pasta',25],['jams',15],['huevo',30]]],
['Gazpacho (un plato)','🍅','cuch',[['tom',250],['pepi',50],['pimv',40],['aoli',14],['pan',20],['ajo',2]]],
['Salmorejo','🍅','cuch',[['tom',250],['pan',50],['aoli',20],['ajo',3],['jams',15],['huevo',25]]],
['Crema de verduras','🥣','cuch',[['calab',150],['pata',80],['cebo',30],['aoli',10]]],
['Paella mixta','🥘','arr',[['arroz',80],['muslo',60],['gamb',40],['pimr',30],['tom',30],['guis',20],['aoli',15]]],
['Arroz a la cubana (huevo frito y tomate)','🍳','arr',[['arroz',70],['huevo',55],['tomf',60],['aoli',15]]],
['Arroz blanco con tomate','🍚','arr',[['arroz',70],['tomf',80]]],
['Arroz con pollo','🍗','arr',[['arroz',80],['muslo',100],['pimr',30],['guis',30],['aoli',15]]],
['Macarrones con carne y tomate','🍝','arr',[['pasta',80],['picada',60],['tomf',80],['queso',15]]],
['Espaguetis con tomate','🍝','arr',[['pasta',80],['tomf',100],['aoli',5],['queso',10]]],
['Espaguetis a la carbonara','🍝','arr',[['pasta',80],['panc',30],['nata',40],['queso',15],['huevo',25]]],
['Papas con carne','🥔','carn',[['pata',250],['tern',100],['cebo',40],['tom',50],['aoli',15]]],
['Pollo asado con patatas','🍗','carn',[['muslo',150],['pata',150],['aoli',10]]],
['Pechuga de pollo a la plancha','🍗','carn',[['pech',150],['aoli',5]],{opts:[oGuar(G_CARNE)]}],
['Lomo de cerdo a la plancha','🥩','carn',[['cerdo',150],['aoli',5]],{opts:[oGuar(G_CARNE)]}],
['Albóndigas en salsa','🍖','carn',[['picada',100],['panr',10],['huevo',10],['harin',8],['aoli',15],['tomf',60]],{opts:[oGuar(G_CARNE)]}],
['Ternera con tomate','🥩','carn',[['tern',120],['tomf',100],['cebo',30],['aoli',10]],{opts:[oGuar(G_CARNE)]}],
['Filete empanado','🥩','carn',[['cerdo',120],['huevo',15],['panr',25],['aoli',25]],{opts:[oGuar(G_CARNE)]}],
['Hamburguesa con pan','🍔','carn',[['picada',120],['pan',60],['queso',20],['tom',30]],{opts:[oGuar([0,5])]}],
['Pescado blanco a la plancha con ensalada','🐟','pes',[['merl',180],['lechu',60],['tom',80],['aoli',19]]],
['Salmón a la plancha','🐟','pes',[['salm',150],['aoli',5]],{opts:[oGuar(G_PESC)]}],
['Boquerones fritos','🐟','pes',[['boq',150],['harin',20],['aoli',20]],{opts:[oGuar(G_PESC)]}],
['Pescaíto frito variado','🍤','pes',[['calam',70],['merl',80],['harin',25],['aoli',25]],{opts:[oGuar(G_PESC)]}],
['Bacalao con tomate','🐟','pes',[['bacal',150],['tomf',100],['aoli',10],['pata',80]]],
['Sardinas a la plancha','🐟','pes',[['sard',150],['aoli',5]],{opts:[oGuar(G_PESC)]}],
['Atún con tomate y lechuga','🥗','pes',[['atuna',60],['tom',150],['lechu',50],['cebo',20],['aoli',10]]],
['Ensalada mixta con atún y huevo','🥗','ver',[['lechu',60],['tom',100],['cebo',20],['atunn',40],['huevo',55],['acei',20],['aoli',14]]],
['Ensalada de tomate con cebolla','🍅','ver',[['tom',200],['cebo',20],['aoli',14]]],
['Menestra de verduras con jamón','🥕','ver',[['alca',100],['judv',80],['zana',50],['guis',40],['jams',20],['aoli',10]]],
['Verduras a la plancha','🍆','ver',[['calab',100],['bere',100],['pimr',80],['aoli',10]]],
['Tortilla de patatas (una ración)','🍳','ver',[['pata',150],['huevo',110],['cebo',30],['aoli',25]]],
['Huevos fritos','🍳','ver',[['huevo',110],['aoli',10]],{nomult:1,opts:[oHuev(0),oAcei(1),oGuar(G_HUEVO,0)]}],
['Tortilla francesa','🍳','ver',[['huevo',110],['aoli',5]],{nomult:1,opts:[oHuev(0),oAcei(1),oGuar(G_HUEVO)]}],
['Revuelto de gambas','🍳','ver',[['huevo',110],['gamb',60],['ajo',3],['aoli',10]]],
['Pisto con huevo','🍅','ver',[['tom',150],['calab',100],['pimv',60],['cebo',40],['huevo',55],['aoli',15]]],
['Bocadillo de jamón serrano','🥖','tap',[['pan',100],['jams',40],['aoli',10],['tom',30]]],
['Ensaladilla rusa (una ración)','🥗','tap',[['pata',100],['zana',20],['atuna',20],['huevo',25],['mayo',40],['guis',15]]],
['Tostada de aguacate','🥑','tap',[['pan',50],['agua',70],['aoli',5]]],
['Puñado de frutos secos','🥜','tap',[['fsec',28]]],
['Tapa de aceitunas','🫒','tap',[['acei',40]]],
['Manzana','🍎','pos',[['manz',180]]],
['Plátano','🍌','pos',[['plat',120]]],
['Naranja','🍊','pos',[['nara',130]]],
['Mandarinas (2)','🍊','pos',[['mand',150]]],
['Pera','🍐','pos',[['pera',170]]],
['Macedonia de fruta','🍓','pos',[['nara',100],['manz',80],['plat',60],['uva',50]]],
['Yogur natural','🥛','pos',[['yog',125]]],
['Dos onzas de chocolate negro','🍫','pos',[['choc',20]]],
['Melón o sandía (una rodaja)','🍉','pos',[['melo',200]]]
];

/* Hidratos de carbono, g por 100 g (o ml). Pan, arroz, pasta, lentejas cocidas, leche, azúcar, tomate, brócoli y calabacín calibrados con listas españolas de raciones (1 R = 10 g HC). v9: fruta y alcachofa = carbohidrato total USDA SR Legacy;
   el resto son valores típicos redondeados (USDA/BEDCA), NO verificados uno a uno; en verduras pueden sobrestimar algo (USDA cuenta la fibra). */
const HC100 = {
aoli:0,mant:0.1,mayo:0.6,azuc:99.8,miel:82,merm:65,cacao:76,choc:46,gall:74,pan:49,panint:42,panr:72,harin:76,
arroz:80,pasta:72,arrozk:28,pastak:31,avena:66,cere:80,crois:46,pata:18,bata:20,garb:55,garbk:27,lent:58,lentk:20,alub:25,
huevo:0.7,pech:0,muslo:0,tern:0,cerdo:0,picada:0,jams:0,jamc:1,chor:1.9,panc:0,merl:0,salm:0,atunf:0,atunn:0,atuna:0,sard:0,boq:0,gamb:0,calam:3,bacal:0,dora:0,
leche:4.8,lechs:4.8,yog:4.7,queso:1,nata:3.5,
tom:3.3,tomf:9.5,cebo:9.3,ajo:33,pimv:4.6,pimr:6,zana:9.6,calab:3.3,bere:5.9,judv:7,espi:3.6,lechu:2.9,pepi:3.6,cham:3.3,coli:5,broc:3.3,puer:14,calaz:6.5,repo:5.8,acel:3.7,guis:14,alca:10.51,espa:3.9,acei:3.8,agua:8.5,
manz:13.81,plat:22.84,nara:11.75,mand:13.34,pera:15.23,uva:18.1,melo:8.16,sand:7.55,fres:7.68,meloc:9.54,kiwi:14.66,pina:13.12,higo:19.18,cerez:16.01,
alme:7,nuec:3.5,caca:8,pist:10,avel:7,pipa:17,fsec:8,
vino:1,cerv:3.6,cola:10.6,zero:0,zumo:10.4,cafe:0,caldo:0.5,dest:0
};
Object.keys(ING).forEach(id=>{ING[id].h = HC100[id] || 0;});

/* Proteínas (P100) y grasas totales (F100), g por 100 g (o ml). Valores típicos redondeados (USDA/BEDCA), NO verificados uno a uno.
   Se comprueba la coherencia energética 4·P + 4·HC + 9·F ≈ kcal (ver pruebas); las bebidas alcohólicas no cuadran porque el alcohol aporta 7 kcal/g. */
const P100 = {
aoli:0,mant:0.9,mayo:1,azuc:0,miel:0.3,merm:0.4,cacao:6,choc:7.8,gall:7,pan:9,panint:12,panr:13,harin:10,
arroz:7,pasta:12.5,arrozk:2.7,pastak:5.8,avena:13,cere:7,crois:8.2,pata:2,bata:1.6,garb:19.5,garbk:8.9,lent:25,lentk:9,alub:9.7,
huevo:12.6,pech:22.5,muslo:16.7,tern:20,cerdo:20,picada:17,jams:30,jamc:19,chor:24,panc:9,merl:17,salm:20,atunf:23,atunn:24,atuna:27,sard:19,boq:20,gamb:20,calam:15.6,bacal:18,dora:19,
leche:3.2,lechs:3.3,yog:3.5,queso:26,nata:2.5,
tom:0.9,tomf:1.4,cebo:1.1,ajo:6.4,pimv:0.9,pimr:1,zana:0.9,calab:1.2,bere:1,judv:1.8,espi:2.9,lechu:1.4,pepi:0.7,cham:3.1,coli:1.9,broc:2.8,puer:1.5,calaz:1,repo:1.3,acel:1.8,guis:5.4,alca:3.3,espa:2.2,acei:1,agua:2,
manz:0.3,plat:1.1,nara:0.9,mand:0.8,pera:0.4,uva:0.7,melo:0.8,sand:0.6,fres:0.7,meloc:0.9,kiwi:1.1,pina:0.5,higo:0.8,cerez:1,
alme:21,nuec:15,caca:26,pist:20,avel:15,pipa:21,fsec:20,
vino:0.1,cerv:0.5,cola:0,zero:0,zumo:0.7,cafe:0.1,caldo:0.5,dest:0
};
const F100 = {
aoli:100,mant:81,mayo:75,azuc:0,miel:0,merm:0.1,cacao:3.5,choc:42.6,gall:12,pan:3.2,panint:3.5,panr:5,harin:1,
arroz:0.7,pasta:1.5,arrozk:0.3,pastak:0.9,avena:6.5,cere:2,crois:21,pata:0.1,bata:0.1,garb:5.5,garbk:2.6,lent:1.1,lentk:0.4,alub:0.5,
huevo:9.5,pech:2.6,muslo:15.3,tern:8,cerdo:9,picada:20,jams:14,jamc:5,chor:38,panc:53,merl:1.5,salm:13.4,atunf:4.5,atunn:1,atuna:9,sard:6,boq:4.8,gamb:1.5,calam:1.4,bacal:0.7,dora:2.5,
leche:3.6,lechs:1.6,yog:3.3,queso:31,nata:20,
tom:0.2,tomf:4,cebo:0.1,ajo:0.5,pimv:0.2,pimr:0.3,zana:0.2,calab:0.3,bere:0.2,judv:0.2,espi:0.4,lechu:0.2,pepi:0.1,cham:0.3,coli:0.3,broc:0.4,puer:0.3,calaz:0.1,repo:0.1,acel:0.2,guis:0.4,alca:0.2,espa:0.1,acei:15,agua:15,
manz:0.2,plat:0.3,nara:0.1,mand:0.3,pera:0.1,uva:0.2,melo:0.2,sand:0.2,fres:0.3,meloc:0.3,kiwi:0.5,pina:0.1,higo:0.3,cerez:0.3,
alme:50,nuec:65,caca:49,pist:45,avel:61,pipa:52,fsec:52,
vino:0,cerv:0,cola:0,zero:0,zumo:0.2,cafe:0,caldo:0.2,dest:0
};
Object.keys(ING).forEach(id=>{ING[id].p = P100[id]||0; ING[id].f = F100[id]||0;});
