// Majumi · Inventario
// Catálogo inicial (del inventario en PDF) y lógica que aplica los cambios.
// Lo usan la web (/inventario/) y la función de Netlify (netlify/functions/inventario.mjs).

export const SECCIONES = [
  ['espumoso', 'Espumoso', [
    'DON PERIGNON VINTAGE', 'MOET CHANDON ICE ROSE IMPERIAL', 'MOET CHANDON ICE IMPERIAL',
    'MOET CHANDON NECTAR IMPERIAL ROSE', 'MOET CHANDON BRUT IMPERIAL', 'MOET CHANDON IMPERIAL ROSE',
    'FREIXENET ELYSSIA GRAN CUVEE BRUT', 'UN JOUR 1911', 'SEBASTIEN DAVIAUX EXTRA BRUT', 'REMY MASSIN ROSE',
    'MESTRE COUQUET', 'AT ROCA BRUT ROSADO', 'PEDREGOSA BN PETIT CUVEE ROSE', 'PEDREGOSA BN PETIT CUVEE',
    'FINCA ELS GORGS 2014', 'TARTRATOS', 'CLOE']],
  ['vermut', 'Vermut', ['ATAMAN', 'VENTURA 27', 'MARTINI ROJO', 'MARTINI BLANCO', 'MANOLETE']],
  ['generosos', 'Generosos', [
    'MARUJA (MANZANILLA, PALOMINO)', 'MICAELA (MANZANILLA, PALOMINO)', 'TIO PEPE AMONTILLADO',
    'TIO PEPE FINO PALOMINO', 'CAMBORIO FINO', 'ALFONSO', 'GREAT DUKE OLOROSO', 'JUAN PIÑERO VORS (AMONTILLADO)',
    'JUAN PIÑERO VORS (OLOROSO)', 'GREAT DUKE AMONTILLADO', 'VIÑA AXARQUIA', 'TOKAJ OREMUS 5', 'BARBIANA',
    'DERBY MANZANILLA']],
  ['blancos', 'Blancos', [
    'BADMAN', 'LA RASPA', 'CLOE', 'MAR DE FRADES', 'MAURO GODELLO', '40 VENDIMIAS VERDEJO',
    '40 VENDIMIAS MAGNUM VERDEJO', '40 VENDIMIAS SAUVIGNON BLANC', 'SAN ROMAN', 'PREDICADOR RIOJA BLANCO',
    'ZARATE', 'BICO DA RAN', 'AILALA', 'AALTO', 'GRES', 'BARBADILLO FRISANTE VI COL', 'EL MARIDO DE MI AMIGA',
    'VALDEAMOR ALBARIÑO', 'BARBADILLO', 'BOGA GODELLO VALDEORRAS', 'QUINTA CONSUELO RIAS BAIXAS',
    'BOURGOGNE ROUGE DOMAINE CHAVY', 'BREÑAL', 'LA VIÑOA', 'CUATRO RAYAS SAUVIGNON BLANC']],
  ['rosados', 'Rosados', [
    'CHARLATAN', 'LUZ DE LUNA GARNACHA', 'VIÑA ZORZAL GARNACHA', 'LALOMBA FINCA LA LINDE RIOJA', 'CRAZY',
    'SIERRA DE CANTABRIA', 'BADMAN', 'MIRAVAL', 'PIEDRA ROSADO', 'YOANA RIOJA CLARETE', 'PICCO LAMBRUSCO',
    'CASA LA TEJA GARNACHA']],
  ['tinto', 'Tinto', [
    'BADMAN', 'CHINCHILLA 6+6', 'PAGO DEL ESPINO', 'CORTIJO DE LOS AGUILARES', 'SEMELE CRIANZA',
    'TOBIA SELECCIÓN AUTOR', 'BICICLETA VOLADORA', '7 FUENTES', 'MOLAR JUNILLA', 'ALMIREZ', 'VICTORIANO',
    'VEGA SICILIA UNICO', 'VALBUENA 5º AÑO', 'PINTIA', 'AALTO', 'PSI', 'FLOR DE PINGUS', 'TOMAS POSTIGO 3º AÑO',
    'GARMON', 'MACAN CLASICO', 'MACAN 2020', 'RAMON BILBAO 2021', 'RAMON BILBAO E.L.', 'PREDICADOR TINTO',
    'SAN ROMAN 2021']],
  ['cervezas', 'Cervezas', [
    'ESTRELLA DE GALICIA', 'ESTRELLA DE GALICIA SIN GLUTEN', 'ESTRELLA DE GALICIA 0,0',
    'ESTRELLA DE GALICIA TOSTADA 0,0', 'CORONA 0,0', 'CORONA', 'RADLER', '1906 VINTAGE RED', '1906',
    'ALHAMBRA VERDE', 'ALHAMBRA ROJA', 'TINTO DE VERANO LIMON', 'TINTO DE VERANO 0,0', 'TINTO DE VERANO CASERA',
    'KOPPARBERG FRUTOS ROJOS', 'KOPPARBERG LIMA']],
  ['refrescos', 'Refrescos', [
    'AGUA', 'AGUA CON GAS', 'SCHWEPPES TONICA', 'COCA COLA', 'COCA COLA ZERO ZERO', 'COCA COLA ZERO',
    'AQUARIUS DE LIMON', 'AQUARIUS DE MELOCOTON', 'AQUARIUS DE NARANJA', '7UP', 'NESTEA LIMON', 'NESTEA MARACUYA',
    'NESTEA MANGO PIÑA', 'FANTA DE LIMON', 'FANTA DE NARANJA', 'LIMON&NADA', 'ZUMO DE MANZANA', 'ZUMO DE PIÑA',
    'ZUMO DE TOMATE', 'MOSTO', 'ZUMO DE NARANJA', 'ZUMO DE MELOCOTON', 'BATIDO PULEVA CHOCOLATE',
    'BATIDO PULEVA VAINILLA', 'BATIDO PULEVA FRESA', 'TONICA BLISS', 'ROYAL BLISS BITTER ROSSO',
    'ROYAL BLISS GINGER ALE', 'ROYAL BLISS GINGER BEER', 'ROYAL BLISS CRISP SODA', 'ROYAL BLISS 0,0',
    'ROYAL BLISS BERRY', 'ROYAL BLISS POMELO', 'ROYAL BLISS FEVER TREE POMELO', 'SCHWEPPES POMELO',
    'SALITOS ROJOS', 'SALITOS AZUL']],
  ['gin', 'Gin', [
    'LARIOS', 'LARIOS ROSE', 'LARIOS 12', "SEAGRAM'S", 'BEEFEATER', 'TANQUERAY', 'TANQUERAY TEN', 'TANQUERAY 0,0',
    'PUERTO DE INDIAS', 'PUERTO DE INDIAS LEGACY', 'PUERTO DE INDIAS MELON', 'PUERTO DE INDIAS EXOTICA', 'RIVES',
    'RIVES ESPECIAL', 'RIVES EXOTICA', 'RIVES 1880', 'RIVES PINK', 'RIVES APERITIVO', 'ROKU', "MARTIN MILLER'S",
    'BOMBAY SAPPHIRE', "HENDRICK'S", 'NORDES', 'FORMENTERA', 'BROCKMANS']],
  ['ron', 'Ron', [
    'BARCELO', 'AREHUCAS', 'BACARDI', 'BRUGAL', 'BRUGAL 1888', 'LEGENDARIO', 'ZACAPA', 'CACIQUE', 'SANTA TERESA',
    'SANTA TERESA 1796', 'MALIBU']],
  ['vodka', 'Vodka', ['BELVEDERE', 'ABSOLUT', 'CIROC', 'ERISTOFF BLACK', 'AU VODKA BLUE', 'AU VODKA PINK', 'GREY GOOSE']],
  ['whisky', 'Whisky', [
    "JACK DANIEL'S", "JACK DANIEL'S APPLE", "JACK DANIEL'S FIRE", "JACK DANIEL'S HONEY", 'MACALLAN 12',
    'MACALLAN 15', 'MACALLAN 18', 'WHITE LABEL', 'WHITE LABEL 12', 'RED LABEL', 'BLACK LABEL', 'GREEN LABEL',
    'BLUE LABEL', "BALLANTINE'S", "BALLANTINE'S 10", 'JAMESON', 'JB', 'DYC 8', 'HIBIKI']],
  ['licores', 'Licores', [
    'FRANGELICO', 'PACHARAN BAINES', 'PACHARAN ZOCO', 'TEQUILA FRESA', 'LICOR 43', 'TIA MARIA', 'JÄGERMEISTER',
    'TEQUILA (CIENMALOS)', 'TEQUILA 1800', 'TERRY CENTENARIO', 'MEZCAL 400 CONEJITOS', 'ST. GERMAIN',
    'PISCO DEL PERU', 'LUXARDO', 'TEQUILA 1800 AÑEJO', 'JOSE CUERVO', 'JOSE CUERVO TRADICIONAL SILVER',
    'DISARONNO', 'AMOR AMARETTO SIN ALCOHOL', 'LIMONCELLO P.C.', 'LIMONCELLO VILLAMASSA',
    'LICOR DE HIERBAS RUAVIEJA', 'CREMA RUAVIEJA', 'CEROL LICOR DE CAFE', 'MAGNO', 'LICOR DE MORA',
    'LICOR DE MELOCOTON', 'LICOR DE MANZANA', 'LICOR DE CAFE RUAVIEJA', 'PACHARAN RUAVIEJA', 'BAILEYS',
    'TEQUILA CLASE AZUL', 'TEQUILA DON JULIO', 'VOLCAN', 'HENNESSY', 'HENNESSY X.O.', 'ANIS DULCE',
    'MARTINI EXTRA DRY', 'JOSE CUERVO TRADICIONAL REPOSADO', 'PONCHE CABALLERO', 'BRANDY MONTESCO']],
  ['bote', 'Licores de bote', [
    'LICOR LIMON', 'CREMA ORUJO', 'CREMA CHOCOLATE AVELLANAS', 'LICOR PACHARAN', 'VODKA CARAMELO', 'CREMA WHISKY',
    'LICOR HIERBAS', 'CREMA DULCE LECHE']],
  ['cocteleria', 'Coctelería', [
    'COINTREAU', 'APEROL', 'CAMPARI', 'PASSOA', 'TRIPLE SECO', 'ZUMO POMELO', 'ORSADRINKS SUGAR',
    'ORSADRINKS VAINILLA', 'VEDRENNE VAINILLA', 'VEDRENNE ALMENDRA', 'VEDRENNE AZUCAR', 'VEDRENNE CURACAO',
    'VEDRENNE MANGO', 'CACHACA', 'RIVES GRANADINA', 'GRANADINA', 'CINZANO', 'ORDAL', 'PISCO HERMANO', 'ANGOSTURA',
    'PURE MELOCOTON', 'PURE PIÑA', 'PURE COCO', 'PURE MANGO', 'PURE FRUTOS ROJOS', 'PURE MANGO PASSION',
    'PURE FRUTA PASION', 'CIROP LAVANDA', 'CIROP MIEL', 'CIROP MANGO', 'CIROP POMELO', 'PURE PEPINILLO',
    'ONEDRINKS PIÑA', 'ONEDRINKS PASION', 'MIXER SANDIA', 'MIXER MANZANA', 'MARIE BRIZARD CACAO BLANC',
    'MARIE BRIZARD ANIS', 'MARIE BRIZARD CURACAO', 'ONEDRINKS MELON', 'CIROP PEPINILLO', 'ZUMO PIÑA',
    'ZUMO MELOCOTON', 'ZUMO NARANJA']]
];

export const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[´`’']/g, '').replace(/[^a-z0-9ñ,+&.]+/g, ' ').replace(/\s+/g, ' ').trim();

const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function mesActual(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

export function inventarioInicial() {
  const productos = [];
  for (const [sec, , nombres] of SECCIONES) {
    for (const nombre of nombres) productos.push({ id: sec + '--' + slug(nombre), sec, nombre, cant: 0, precio: null });
  }
  return {
    v: 1,
    mes: mesActual(),
    secciones: SECCIONES.map(([id, nombre]) => ({ id, nombre })),
    productos,
    log: []
  };
}

const num = (x) => {
  const n = typeof x === 'string' ? Number(x.replace(',', '.')) : Number(x);
  return Number.isFinite(n) ? n : NaN;
};
const r2 = (n) => Math.round(n * 100) / 100;
const es = (n) => String(n).replace('.', ',');

// Aplica una lista de cambios. Devuelve { doc, hechos, errores }.
// Cambios: add {id,n} · set {id,n} · price {id,p} · new {sec,nombre,n,p} · rename {id,nombre} · del {id}
//          restore {producto,pos} · zero {} · mes {mes}
export function aplicar(doc, ops, quien = '') {
  const d = structuredClone(doc);
  const hechos = [];
  const errores = [];
  const byId = (id) => d.productos.find((p) => p.id === id);
  const ahora = new Date().toISOString();
  const apunta = (txt) => { hechos.push(txt); d.log.unshift({ ts: ahora, txt, quien }); };

  for (const op of ops || []) {
    const p = op.id ? byId(op.id) : null;
    if (['add', 'set', 'price', 'rename', 'del'].includes(op.t) && !p) { errores.push('No existe el producto ' + op.id); continue; }
    if (op.t === 'add') {
      const n = num(op.n);
      if (!Number.isFinite(n)) { errores.push('Cantidad no válida'); continue; }
      p.cant = r2(Math.max(0, p.cant + n));
      apunta(`${n >= 0 ? '+' : ''}${es(n)} ${p.nombre} → ${es(p.cant)}`);
    } else if (op.t === 'set') {
      const n = num(op.n);
      if (!Number.isFinite(n) || n < 0) { errores.push('Cantidad no válida'); continue; }
      p.cant = r2(n);
      apunta(`${p.nombre} = ${es(p.cant)}`);
    } else if (op.t === 'price') {
      const v = op.p === null || op.p === '' ? null : num(op.p);
      if (v !== null && (!Number.isFinite(v) || v < 0)) { errores.push('Precio no válido'); continue; }
      p.precio = v === null ? null : r2(v);
      apunta(`Precio ${p.nombre}: ${v === null ? 'sin precio' : es(p.precio.toFixed(2)) + ' €'}`);
    } else if (op.t === 'rename') {
      const nombre = String(op.nombre || '').trim().toUpperCase();
      if (!nombre) { errores.push('Nombre vacío'); continue; }
      apunta(`Renombrado ${p.nombre} → ${nombre}`);
      p.nombre = nombre;
    } else if (op.t === 'del') {
      d.productos = d.productos.filter((x) => x.id !== p.id);
      apunta(`Eliminado ${p.nombre}`);
    } else if (op.t === 'restore') {
      const q = op.producto;
      if (!q || byId(q.id)) continue;
      const pos = Math.min(Math.max(0, op.pos ?? d.productos.length), d.productos.length);
      d.productos.splice(pos, 0, q);
      apunta(`Recuperado ${q.nombre}`);
    } else if (op.t === 'new') {
      const nombre = String(op.nombre || '').trim().toUpperCase();
      const sec = d.secciones.find((s) => s.id === op.sec);
      if (!nombre || !sec) { errores.push('Falta el nombre o la sección'); continue; }
      let id = op.id || sec.id + '--' + slug(nombre);
      while (byId(id)) id += '-2';
      const n = Number.isFinite(num(op.n)) ? Math.max(0, num(op.n)) : 0;
      const precio = op.p === undefined || op.p === null || op.p === '' ? null : num(op.p);
      const nuevo = { id, sec: sec.id, nombre, cant: r2(n), precio: Number.isFinite(precio) ? r2(precio) : null };
      // Se coloca al final de su sección
      let at = -1;
      d.productos.forEach((x, i) => { if (x.sec === sec.id) at = i; });
      d.productos.splice(at + 1, 0, nuevo);
      apunta(`Nuevo en ${sec.nombre}: ${nombre}${n ? ' (' + es(n) + ')' : ''}`);
    } else if (op.t === 'zero') {
      d.productos.forEach((x) => { x.cant = 0; });
      apunta('Inventario nuevo: cantidades a 0');
    } else if (op.t === 'mes') {
      if (/^\d{4}-\d{2}$/.test(op.mes || '')) { d.mes = op.mes; apunta('Mes del inventario: ' + op.mes); }
    } else {
      errores.push('Cambio desconocido');
    }
  }
  d.log = d.log.slice(0, 300);
  return { doc: d, hechos, errores };
}

export function totales(doc, sec) {
  let unidades = 0, valor = 0, sinPrecio = 0;
  for (const p of doc.productos) {
    if (sec && p.sec !== sec) continue;
    unidades += p.cant;
    if (p.precio == null) { if (p.cant) sinPrecio++; } else valor += p.cant * p.precio;
  }
  return { unidades: r2(unidades), valor: r2(valor), sinPrecio };
}
