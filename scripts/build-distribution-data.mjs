// Selección educativa, no inventario exhaustivo ni polígonos de ocupación.
// Se contrastan los territorios elegidos con registros georreferenciados de GBIF.
import { readFile, writeFile } from 'node:fs/promises'
import territories from '../shared/countries.json' with { type: 'json' }
import departments from '../shared/peru.json' with { type: 'json' }

const ranges = {
  'Lagidium viscacia': ['PE BO CL AR', 'Vive entre roquedales y quebradas de los Andes centrales y del sur.'],
  'Vicugna pacos': ['PE BO CL AR EC', 'La alpaca es doméstica. El mapa destaca países andinos donde se cría, especialmente en los pastizales de la puna.'],
  'Vicugna vicugna': ['PE BO CL AR', 'Recorre las planicies altas de la puna, donde alterna entre pastizales secos y bofedales.'],
  'Mazama gouazoubira': ['BR BO PY UY AR', 'En el centro y sur de Sudamérica frecuenta bosques abiertos, sabanas arboladas y matorrales.'],
  'Lycalopex culpaeus': ['CO EC PE BO CL AR', 'Su distribución sigue los Andes y se extiende hasta las estepas de la Patagonia.'],
  'Tremarctos ornatus': ['VE CO EC PE BO', 'Se desplaza entre bosques nublados y zonas altas de los Andes tropicales en busca de alimento.'],
  'Puma concolor': ['CA US MX BZ GT HN NI CR PA CO VE GY GF SR EC PE BO BR PY CL AR', 'Desde Canadá hasta la Patagonia, ocupa montañas, bosques y ambientes áridos de América.'],
  'Alouatta seniculus': ['CO VE EC PE BR', 'Vive en las copas de los árboles de los bosques tropicales del norte y el oeste de Sudamérica.'],
  'Leopardus colocolo': ['CL', 'El mapa toma como ejemplo las poblaciones chilenas del complejo de gatos del pajonal, en matorrales y pastizales.'],
  'Panthera onca': ['MX BZ GT HN NI CR PA CO VE GY SR GF EC PE BO BR PY AR', 'Su distribución actual está fragmentada desde México hasta el norte argentino. La Amazonía conserva una gran extensión de su hábitat.'],
  'Leontocebus weddelli': ['PE BR BO', 'Recorre el sotobosque y los bordes de selva de la Amazonía suroccidental.'],
  'Leopardus wiedii': ['MX BZ GT HN SV NI CR PA CO VE GY GF EC PE BR BO PY UY AR', 'Habita bosques tropicales y subtropicales desde México hasta el sur de Sudamérica.'],
  'Ateles chamek': ['PE BO BR', 'En el oeste de la Amazonía necesita bosques con copas conectadas para moverse entre árboles frutales.'],
  'Sapajus apella': ['CO VE GY SR GF BR PE', 'Se encuentra en bosques amazónicos y de las Guayanas, tanto en tierra firme como cerca de ríos.'],
  'Cebus capucinus': ['PA CO', 'El mapa destaca los bosques tropicales del este de Panamá y el occidente de Colombia.'],
  'Saimiri boliviensis': ['PE BO BR', 'Forma grupos en los bosques de la Amazonía occidental, a menudo cerca de ríos y áreas inundables.'],
  'Lagothrix lagothricha': ['CO EC PE BR', 'Se desplaza por el dosel de las selvas húmedas de la cuenca amazónica occidental.'],
  'Hydrochoerus hydrochaeris': ['CO VE GY GF SR EC PE BO BR PY UY AR', 'Sigue los humedales, ríos y sabanas inundables de Sudamérica al este de los Andes.'],
  'Dicotyles tajacu': ['US MX GT BZ SV HN NI CR PA CO VE GY GF SR EC PE BR BO PY AR', 'Desde el sur de Estados Unidos hasta el norte argentino, ocupa tanto matorrales secos como selvas tropicales.'],
  'Dinomys branickii': ['CO EC PE BO BR', 'Vive en selvas húmedas de las estribaciones orientales de los Andes y la Amazonía occidental.'],
  'Geranoaetus melanoleucus': ['VE CO EC PE BO CL AR BR UY PY', 'Planea sobre laderas, cañones y áreas abiertas de los Andes y del sur de Sudamérica.'],
  'Bubo virginianus': ['CA US MX GT BZ HN SV NI CO VE GY GF PE BO BR PY UY AR', 'Habita bosques y terrenos abiertos de América. Las poblaciones sudamericanas varían según la clasificación utilizada.'],
  'Falco peregrinus': ['*', 'Sus rutas migratorias atraviesan continentes. Se observa en costas, acantilados, humedales y ciudades de casi todo el mundo.'],
  'Phalcoboenus megalopterus': ['PE BO CL AR', 'Recorre a pie y en vuelo los pastizales y laderas rocosas de la alta cordillera andina.'],
  'Geranoaetus polyosoma': ['CO EC PE BO CL AR FK', 'A lo largo de los Andes y en la Patagonia aprovecha ambientes abiertos, desde la costa hasta las montañas.'],
  'Cathartes aura': ['CA US MX CU GT BZ SV HN NI CR PA CO VE GY GF SR EC PE BR BO PY CL UY AR', 'Se distribuye por gran parte de América. Las poblaciones del norte pueden viajar hacia el sur durante el invierno.'],
  'Oressochen melanopterus': ['PE BO CL AR', 'Se reúne en bofedales y orillas de lagunas altoandinas, donde encuentra pastos tiernos.'],
  'Lophonetta specularioides': ['PE BO CL AR FK', 'Ocupa lagunas de la puna y, más al sur, lagos y costas de la Patagonia.'],
  'Plegadis ridgwayi': ['PE BO CL AR', 'Frecuenta humedales de altura en los Andes centrales y también lagunas costeras, especialmente en Perú.'],
  'Crax globulosa': ['CO PE BR BO', 'Depende de bosques que se inundan estacionalmente junto a grandes ríos de la Amazonía.'],
  'Struthio camelus': ['SN NE TD CM ET KE TZ UG NA BW ZW ZA', 'En África ocupa sabanas y terrenos semiáridos abiertos. El mapa destaca localidades de varias regiones del continente.'],
  'Falco sparverius': ['CA US MX BS CU JM DO PR GT BZ HN SV NI CR PA CO VE EC PE BO BR PY UY CL AR', 'Desde Norteamérica hasta el extremo sur del continente, utiliza pastizales y campos con puntos elevados de vigilancia.'],
  'Ara macao': ['MX GT BZ HN NI CR PA CO VE GY SR GF EC PE BO BR', 'Sus poblaciones habitan selvas tropicales de América Central y la Amazonía, con grandes árboles para anidar.'],
  'Psittacara erythrogenys': ['EC PE', 'Su área de origen se concentra en el oeste de Ecuador y el noroeste de Perú, entre bosques secos y valles arbolados.'],
  'Sarcoramphus papa': ['MX GT BZ HN SV NI CR PA CO VE GY SR GF EC PE BO BR PY AR', 'Sobrevuela zonas boscosas cálidas desde el sur de México hasta el norte de Argentina.'],
  'Buteo albigula': ['VE CO EC PE BO CL AR', 'Recorre bosques montanos andinos. Parte de la población se reproduce en el sur de Chile y Argentina y migra hacia el norte.'],
  'Ara ararauna': ['PA CO VE GY SR GF EC PE BO BR PY TT', 'Se desplaza entre palmerales y bosques ribereños de las tierras bajas tropicales americanas.'],
  'Ara chloropterus': ['PA CO VE GY SR GF EC PE BO BR PY AR', 'Habita grandes extensiones de bosque tropical al este de los Andes y en el extremo oriental de Panamá.'],
  'Amazona farinosa': ['CO VE GY SR GF EC PE BR BO', 'El mapa destaca los bosques húmedos de la Amazonía y las Guayanas donde busca frutos y semillas.'],
  'Amazona ochrocephala': ['PA CO VE GY SR GF EC PE BO BR', 'Ocupa llanuras arboladas, bosques ribereños y sectores de la cuenca amazónica.'],
  'Amazona amazonica': ['CO VE TT GY SR GF EC PE BO BR PY', 'Se encuentra en tierras bajas tropicales del norte de Sudamérica, incluidos bosques que se inundan durante las lluvias.'],
  'Amazona mercenarius': ['VE CO EC PE BO', 'Sigue la franja de bosques montanos húmedos de los Andes, desde Venezuela hasta Bolivia.'],
  'Pavo cristatus': ['IN LK NP', 'El pavo real de la India es originario del sur de Asia. El mapa muestra su región de origen, no los países donde se cría como ave ornamental.'],
  'Ara militaris': ['MX CO VE EC PE BO AR', 'Sus poblaciones están separadas entre México y varias laderas andinas. Utiliza bosques y paredes rocosas.'],
  'Lophura nycthemera': ['CN MM TH LA KH VN', 'Habita el sotobosque de montañas y colinas del sur de China y del sudeste asiático.'],
  'Chrysolophus pictus': ['CN', 'Es originario de los bosques y matorrales montañosos del centro de China. También existen poblaciones introducidas fuera de Asia.'],
  'Penelope montagnii': ['VE CO EC PE BO', 'Ocupa bosques nublados de las laderas andinas, desde Venezuela hasta Bolivia.'],
  'Psittacara wagleri': ['CO VE', 'El mapa destaca las poblaciones de los Andes del norte, en valles y laderas arboladas de Colombia y Venezuela.'],
  'Pionus menstruus': ['CR PA CO VE TT GY SR GF EC PE BR BO', 'Frecuenta bosques tropicales húmedos desde el sur de Centroamérica hasta la Amazonía.'],
  'Chelonoidis denticulatus': ['CO VE GY SR GF EC PE BO BR TT', 'Vive en el suelo húmedo de selvas sudamericanas, especialmente en la cuenca del Amazonas y las Guayanas.'],
  'Iguana iguana': ['MX GT BZ HN SV NI CR PA CO VE TT GY SR GF EC PE BR PY', 'Ocupa ambientes tropicales de América, a menudo en las ramas de árboles cercanos a ríos y quebradas.'],
  'Cavia tschudii': ['PE BO CL AR', 'Se refugia entre hierbas y arbustos de los Andes centrales y de algunos valles costeros del Pacífico.'],
  'Bolborhynchus orbygnesius': ['PE BO AR', 'Recorre las montañas de Perú y Bolivia, normalmente entre los 3 000 y 4 000 metros. También hay registros en Jujuy y Salta, al noroeste de Argentina.'],
}

// Nombres verificados en api.gbif.org/v1/geocode/gadm/PER.{n}_1. Se agrupan ambas Limas.
const gadm = ' AMA ANC APU ARE AYA CAJ CAL CUS HUV HUC ICA JUN LAL LAM LIM LIM LOR MDD MOQ PAS PIU PUN SAM TAC TUM UCA'.split(' ')
const records = JSON.parse(await readFile('artifacts/distribution/observations.json', 'utf8'))
const data = {}
for (const [taxon, [codes, description]] of Object.entries(ranges)) {
  const { countries, regions, elevation, key } = records[taxon]
  if (!countries || regions == null || !key) throw new Error(`Faltan datos: ${taxon}`)
  const present = countries.split(' ').map(token => token.split(':')[0]).filter(id => Object.hasOwn(territories, id))
  const selected = codes === '*' ? present : codes.split(' ').filter(id => present.includes(id))
  const places = new Set()
  for (const [, id, count] of regions.matchAll(/\bPER\.(\d+)_1:(\d+)/g)) {
    const code = `PE-${gadm[id]}`
    if (selected.includes('PE') && Number(count) >= 3 && Object.hasOwn(departments, code)) places.add(code)
  }
  const limits = elevation?.replaceAll(',', '').replace('Sea Level', '0').match(/^(\d+) to (\d+) m$/)
  data[taxon] = { key, countries: selected, regions: [...places].sort(), description,
    ...(limits ? { altitudeMin: Number(limits[1]), altitudeMax: Number(limits[2]) } : {}) }
}
// Intervalo habitual; la fuente también documenta observaciones ocasionales más altas.
Object.assign(data['Bolborhynchus orbygnesius'], {
  altitudeMin: 3000, altitudeMax: 4000, altitudeSourceUrl: 'https://parrots.org/encyclopedia/andean-parakeet/',
})
await writeFile('src/features/animals/distribution.json', JSON.stringify(data, null, 2) + '\n')
