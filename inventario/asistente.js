// Majumi · Inventario · Asistente
// Entiende frases como «añade 7 barceló», «quita 2 coronas», «hay 12 aperol»,
// «¿cuánto ron queda?», «nuevo producto Nordés Rosé en gin 3» o «precio barceló 14,50».
// Todo se resuelve en el navegador, sin servicios externos.

import { norm } from './nucleo.js';

const NUM_PALABRAS = {
  un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18,
  diecinueve: 19, veinte: 20, veinticuatro: 24, treinta: 30, cuarenta: 40, cincuenta: 50, cien: 100, docena: 12
};

// Palabras que indican sección
const PISTAS = {
  espumoso: 'espumoso', espumosos: 'espumoso', cava: 'espumoso', cavas: 'espumoso', champan: 'espumoso',
  champagne: 'espumoso', champanes: 'espumoso',
  vermut: 'vermut', vermuts: 'vermut', vermouth: 'vermut', vermu: 'vermut',
  generoso: 'generosos', generosos: 'generosos', jerez: 'generosos',
  blanco: 'blancos', blancos: 'blancos',
  rosado: 'rosados', rosados: 'rosados',
  tinto: 'tinto', tintos: 'tinto',
  cerveza: 'cervezas', cervezas: 'cervezas', birra: 'cervezas', birras: 'cervezas',
  refresco: 'refrescos', refrescos: 'refrescos', tonica: 'refrescos', tonicas: 'refrescos',
  gin: 'gin', gins: 'gin', ginebra: 'gin', ginebras: 'gin',
  ron: 'ron', rones: 'ron',
  vodka: 'vodka', vodkas: 'vodka',
  whisky: 'whisky', whiskys: 'whisky', whiskies: 'whisky', whiskey: 'whisky', wisky: 'whisky', guisqui: 'whisky',
  licor: 'licores', licores: 'licores',
  bote: 'bote', botes: 'bote',
  cocteleria: 'cocteleria', coctel: 'cocteleria', cocteles: 'cocteleria', coctail: 'cocteleria'
};

// Se quitan del nombre buscado
const RELLENO = new Set(('este esta estos estas ese esa producto productos nuevo nueva nuevos al a en inventario ' +
  'seccion apartado por favor porfa mas otro otra otros otras vino unidades unidad uds ud u botellas botella bot ' +
  'latas lata cajas caja barril barriles packs pack de del el la los las hay quedan queda tenemos tengo ' +
  'precio cuesta vale euros euro eur ahora total me te le que').split(' '));
// Pesan poco al comparar (pero forman parte de nombres como «La Raspa»)
const DEBILES = new Set('de del la el los las y con da'.split(' '));

const VERBOS = [
  ['deshacer', /^(deshacer|deshaz|undo|me he equivocado|vuelve atras)$/],
  ['ayuda', /^(ayuda|help|que puedes hacer|como funciona|comandos)\b/],
  ['resumen', /^(resumen|total|totales|valor|cuanto vale (el|todo)|cuanto suma)\b/],
  ['agotados', /\b(sin stock|agotad[oa]s?|faltan|que falta|vacios)\b/],
  ['borrar', /\b(borra|borrar|elimina|eliminar|quita(r)? (el|este) producto)\b/],
  ['precio', /(\bprecio\b|\bcuesta\b|\bvale\b|€|\beuros?\b|\beur\b)/],
  ['nuevo', /\b(nuevo|nueva|crea|crear|crealo|alta|da de alta|añade (este |el |un )?producto|anade (este |el |un )?producto|agrega (este |el |un )?producto|producto)\b/],
  ['consulta', /(^|\b)(cuanto|cuanta|cuantos|cuantas|stock de|que queda|queda\b|tenemos\b|hay\b)(?!.*\d)|\?$/],
  ['set', /^(pon|poner|ponle|deja|dejar|cuenta|contado|son|hay|quedan|actualiza|cambia|corrige|=)\b|^=/],
  ['quitar', /^(quita|quitar|resta|restar|saca|sacar|sale|salen|vendid[oa]s?|vende|vendo|gastad[oa]s?|gasta|rotura|rompe|roto|rota|baja|menos|-)\b|^-/],
  ['sumar', /^(añade|añadir|añadimos|anade|anadir|suma|sumar|mete|meter|entra|entran|entrada|llegan|llegaron|han llegado|ha llegado|recibido|recibidas?|compra|compramos|agrega|agregar|mas|\+)\b|^\+/]
];

function partir(texto) {
  // Separa por saltos de línea, «;», comas fuera de paréntesis y « y » / « e »
  const out = [];
  let cur = '', depth = 0;
  const t = texto.replace(/\s+(y|e)\s+(?=(\d|un\b|una\b|dos\b|tres\b|cuatro\b|cinco\b|seis\b|siete\b|ocho\b|nueve\b|diez\b|añade|anade|quita|pon|suma|resta|saca|hay|precio))/gi, ' ; ');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === '(') depth++;
    if (c === ')') depth = Math.max(0, depth - 1);
    const corte = c === '\n' || c === ';' || (c === ',' && depth === 0 && !(/\d/.test(t[i - 1] || '') && /\d/.test(t[i + 1] || '')));
    if (corte) { if (cur.trim()) out.push(cur.trim()); cur = ''; } else cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

const ceroCero = (t) => (/^(0[,.]0|00|cero cero)$/.test(t) ? '0,0' : t);
const limpiaTok = (t) => ceroCero(t.replace(/^[,.()]+|[,.()]+$/g, ''));
const singular = (t) => t.replace(/(es|s)$/, '');

function sim(a, b) {
  if (a === b) return 1;
  const esNum = /\d/.test(a) || /\d/.test(b);
  if (esNum) return a.replace(/[^0-9]/g, '') === b.replace(/[^0-9]/g, '') && a.replace(/[^0-9]/g, '') ? 0.9 : 0;
  if (singular(a) === singular(b) || singular(a) === b || a === singular(b)) return 0.95;
  if (a.length >= 3 && b.startsWith(a)) return 0.7 + 0.25 * (a.length / b.length);
  if (a.length < 4 || b.length < 4) return 0;
  const s = 1 - lev(a, b) / Math.max(a.length, b.length);
  return s >= 0.6 ? s : 0;
}

const tokensNombre = (nombre) => norm(nombre).split(' ').map(limpiaTok).filter(Boolean);

// Puntúa un producto contra las palabras buscadas
function puntua(p, q, pistaSec) {
  const nt = tokensNombre(p.nombre);
  const cand = nt.map((t, i) => ({ t, idx: [i] }));
  for (let i = 0; i < nt.length - 1; i++) cand.push({ t: nt[i] + nt[i + 1], idx: [i, i + 1] });
  const tocados = new Set();
  let num = 0, den = 0;
  for (const { t, peso, pista } of q) {
    let best = 0, bestIdx = [];
    for (const c of cand) { const s = sim(t, c.t); if (s > best) { best = s; bestIdx = c.idx; } }
    if (pista && best < 0.8) continue; // «blanco» que no está en el nombre solo indica sección
    num += peso * best; den += peso;
    if (best >= 0.75) bestIdx.forEach((i) => tocados.add(i));
  }
  if (!den) return 0;
  const fuertes = nt.map((t, i) => i).filter((i) => !DEBILES.has(nt[i]));
  const nc = fuertes.length ? fuertes.filter((i) => tocados.has(i)).length / fuertes.length : 0;
  const qc = num / den;
  if (qc < 0.3) return 0;
  return 0.65 * qc + 0.35 * nc + (pistaSec && pistaSec === p.sec ? 0.12 : 0);
}

function buscar(doc, q, pistaSec) {
  if (!q.length) return [];
  const res = [];
  for (const p of doc.productos) {
    const s = puntua(p, q, pistaSec);
    if (s >= 0.45) res.push({ p, s });
  }
  return res.sort((a, b) => b.s - a.s);
}

// Analiza un trozo: devuelve verbo, candidatos a cantidad y palabras
function analiza(seg) {
  const n = norm(seg).replace(/\?/g, '');
  let verbo = null;
  const crudo = seg.toLowerCase();
  for (const [v, re] of VERBOS) {
    if (re.test(n) || (v === 'precio' && /€/.test(crudo)) || (v === 'consulta' && /\?\s*$/.test(seg))) { verbo = v; break; }
  }
  return { n, verbo };
}

function lee(seg) {
  // Palabras originales (para nombres nuevos) y normalizadas (para comparar)
  const orig = seg.replace(/[¿?¡!]/g, ' ').replace(/(\d)(uds?|unidades|u|bot|botellas|x)\b/gi, '$1 $2')
    .replace(/\bx(\d)/gi, '$1').split(/\s+/).filter(Boolean);
  return orig.map((o) => ({ o, t: limpiaTok(norm(o)) })).filter((w) => w.t);
}

const QUITA_VERBOS = /^(añade|añadir|añadimos|anade|anadir|suma|sumar|mete|meter|entra|entran|entrada|llegan|llegaron|han|ha|llegado|recibido|recibidas?|compra|compramos|agrega|agregar|quita|quitar|resta|restar|saca|sacar|sale|salen|vendid[oa]s?|vende|vendo|gastad[oa]s?|gasta|rotura|rompe|roto|rota|baja|menos|pon|poner|ponle|deja|dejar|cuenta|contado|son|actualiza|cambia|corrige|cuanto|cuanta|cuantos|cuantas|stock|crea|crear|crealo|alta|borra|borrar|elimina|eliminar|dime|mira|ver|[+=-])$/;

function cantidades(words, modo) {
  // Devuelve lista de {valor, idxs, prioridad}
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const t = words[i].t;
    const sig = words[i + 1]?.t || '';
    if (/^\d+([.,]\d+)?$/.test(t) && t !== '0,0') {
      const v = Number(t.replace(',', '.'));
      const unidad = /^(uds?|unidades|unidad|u|bot|botellas?|latas?|€|euros?|eur)$/.test(sig);
      if (v >= 1000 && !unidad) continue; // años y nombres como 1906 o 1880
      // «2 cajas de 24»
      if (/^cajas?$/.test(sig) && words[i + 2]?.t === 'de' && /^\d+$/.test(words[i + 3]?.t || '')) {
        out.push({ valor: v * Number(words[i + 3].t), idxs: [i, i + 1, i + 2, i + 3], prioridad: 3 });
        continue;
      }
      const idxs = unidad ? [i, i + 1] : [i];
      const pr = modo === 'precio' ? ((/[.,]/.test(t) || /^(€|euros?|eur)$/.test(sig)) ? 3 : 1) : (unidad ? 2 : 1);
      out.push({ valor: v, idxs, prioridad: pr });
    } else if (NUM_PALABRAS[t] !== undefined) {
      if (t === 'docena' && words[i - 1]?.t === 'media') { out.push({ valor: 6, idxs: [i - 1, i], prioridad: 1 }); continue; }
      out.push({ valor: NUM_PALABRAS[t], idxs: [i], prioridad: 0 });
    }
  }
  return out;
}

function consulta(words, quita) {
  // Palabras de búsqueda (sin verbos ni relleno), sección indicada y nombre limpio para crear
  let pistaSec = null;
  const q = [];
  const nombre = [];
  for (let i = 0; i < words.length; i++) {
    if (quita.has(i)) continue;
    const { o, t } = words[i];
    const sig = words[i + 1]?.t;
    if (t === 'vino' && PISTAS[sig]) { pistaSec = PISTAS[sig]; continue; }
    if (t === 'licores' && sig === 'de' && words[i + 2]?.t === 'bote') { pistaSec = 'bote'; i += 2; continue; }
    if (QUITA_VERBOS.test(t)) continue;
    if (PISTAS[t]) { pistaSec = pistaSec || PISTAS[t]; q.push({ t, peso: 1, pista: true }); continue; }
    if (DEBILES.has(t)) { q.push({ t, peso: 0.25 }); nombre.push(o); continue; }
    if (RELLENO.has(t)) continue;
    q.push({ t, peso: 1 });
    nombre.push(o);
  }
  // Nombre limpio: sin artículos sueltos al principio o al final
  while (nombre.length && DEBILES.has(norm(nombre[0])) && !/^la$|^el$/i.test(nombre[0])) nombre.shift();
  while (nombre.length && DEBILES.has(norm(nombre[nombre.length - 1]))) nombre.pop();
  return { q, pistaSec, nombre: nombre.join(' ').toUpperCase() };
}

const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('es-ES');
const secNombre = (doc, id) => doc.secciones.find((s) => s.id === id)?.nombre || id;
const etiqueta = (doc, p) => `${p.nombre} · ${secNombre(doc, p.sec)}`;

function opDe(verbo, p, n) {
  if (verbo === 'quitar') return { t: 'add', id: p.id, n: -n };
  if (verbo === 'set') return { t: 'set', id: p.id, n };
  if (verbo === 'precio') return { t: 'price', id: p.id, p: n };
  return { t: 'add', id: p.id, n };
}
function textoOp(verbo, p, n) {
  if (verbo === 'quitar') return `Quitar ${fmt(n)} de ${p.nombre}`;
  if (verbo === 'set') return `Dejar ${p.nombre} en ${fmt(n)}`;
  if (verbo === 'precio') return `Precio de ${p.nombre}: ${fmt(n)} €`;
  return `Sumar ${fmt(n)} a ${p.nombre}`;
}

// Interpreta un trozo de texto. Devuelve una respuesta:
// { tipo: 'hacer', ops } · { tipo: 'elegir', msg, opciones: [{ label, ops }] } · { tipo: 'info', msg } · { tipo: 'deshacer' }
function ranking(n) {
  const mas = /\b(mas|mayor|top|ranking|mejor|max|maximo)\b/.test(n);
  const menos = /\b(menos|menor|pocas?|pocos|se acaba|se esta acabando|casi agotad[oa]s?|bajo)\b/.test(n);
  if (!mas && !menos) return null;
  if (/\bseccion(es)?\b|\bcategoria/.test(n) && /(dinero|valor|vale|valen|invertido|inversion)/.test(n)) return 'secciones';
  if (/\bseccion(es)?\b|\bcategoria/.test(n)) return 'seccionesUds';
  if (mas && /(dinero|valor|invertido|inversion|vale mas|valen mas)/.test(n)) return 'valor';
  if (mas && /\b(caro|cara|caros|caras|precio)\b/.test(n)) return 'precio';
  if (menos && !mas) return 'menos';
  if (mas && /(cantidad|unidades|stock|botellas?|tenemos|hay|producto|que mas)/.test(n)) return 'cant';
  return null;
}

function interpretaTrozo(seg, doc, heredado) {
  const { n, verbo: v0 } = analiza(seg);
  let verbo = v0;
  if (verbo === 'deshacer' || verbo === 'ayuda') return { tipo: verbo };
  const words = lee(seg);

  // Preguntas de ranking: «¿qué botella tenemos en más cantidad?», «¿dónde tenemos más dinero?»
  const rk = ranking(n);
  if (rk && !/\d/.test(n)) {
    const { pistaSec } = consulta(words, new Set());
    return { tipo: 'ranking', por: rk, sec: rk === 'secciones' ? null : pistaSec };
  }
  if (/\b(saludo|hola|buenas|hey|gracias)\b/.test(n) && words.length <= 4) return { tipo: 'saludo', gracias: /gracias/.test(n) };
  if (/\bcuant[oa]s (productos|referencias|botellas distintas)\b/.test(n) && !/\d/.test(n)) {
    const { pistaSec } = consulta(words, new Set());
    return { tipo: 'conteo', sec: pistaSec };
  }
  if (/\b(dinero|invertido|inversion|valor total|cuanto vale)\b/.test(n) && !/\d/.test(n)) {
    const { pistaSec } = consulta(words, new Set());
    return pistaSec ? { tipo: 'seccion', sec: pistaSec } : { tipo: 'resumen' };
  }

  if (verbo === 'resumen' && words.length <= 4) return { tipo: 'resumen' };

  if (verbo === 'agotados') {
    const { pistaSec } = consulta(words, new Set());
    const vacios = doc.productos.filter((p) => p.cant <= 0 && (!pistaSec || p.sec === pistaSec));
    if (!vacios.length) return { tipo: 'info', msg: 'No hay nada a cero' + (pistaSec ? ' en ' + secNombre(doc, pistaSec) : '') + '.' };
    const lista = vacios.slice(0, 25).map((p) => '· ' + etiqueta(doc, p)).join('\n');
    return { tipo: 'info', msg: `A cero: ${vacios.length} producto${vacios.length === 1 ? '' : 's'}${pistaSec ? ' en ' + secNombre(doc, pistaSec) : ''}.\n${lista}${vacios.length > 25 ? '\n…' : ''}` };
  }

  const modoNum = verbo === 'precio' ? 'precio' : 'cant';
  const cands = cantidades(words, modoNum);
  if (!verbo) verbo = heredado || (cands.length ? 'set' : 'consulta');
  if (verbo === 'consulta' && cands.length && heredado && heredado !== 'consulta') verbo = heredado;

  // Prueba cada número como cantidad y se queda con el que mejor deja el nombre
  const intentos = [...cands, null].map((c) => {
    const quita = new Set(c ? c.idxs : []);
    const info = consulta(words, quita);
    const res = info.q.some((x) => !x.pista) ? buscar(doc, info.q, info.pistaSec) : [];
    return { c, info, res, top: res[0]?.s || 0 };
  });
  intentos.sort((a, b) => (b.top - a.top) || ((b.c ? b.c.prioridad : -1) - (a.c ? a.c.prioridad : -1)));
  const { c, info, res } = intentos[0];
  const cant = c ? c.valor : null;
  const { pistaSec, nombre } = info;

  if (verbo === 'borrar') {
    if (!res.length) return { tipo: 'info', msg: `No encuentro «${nombre || seg}» en el inventario.` };
    return { tipo: 'elegir', msg: '¿Qué producto quieres eliminar del inventario?',
      opciones: res.slice(0, 4).map(({ p }) => ({ label: 'Eliminar ' + etiqueta(doc, p), ops: [{ t: 'del', id: p.id }], peligro: true })) };
  }

  if (verbo === 'consulta' || (verbo === 'resumen')) {
    if (!res.length && pistaSec) return { tipo: 'seccion', sec: pistaSec };
    if (!res.length) return { tipo: 'info', msg: nombre ? `No encuentro «${nombre}». Prueba con otra palabra o crea el producto con «nuevo producto ${nombre.toLowerCase()} en …».` : 'No te he entendido. Escribe «ayuda» para ver ejemplos.' };
    const top = res.filter((r) => r.s >= res[0].s - 0.15).slice(0, 6);
    return { tipo: 'info', msg: top.map(({ p }) => `${p.nombre} (${secNombre(doc, p.sec)}): ${fmt(p.cant)} ud${p.cant === 1 ? '' : 's'}${p.precio != null ? ' · ' + fmt(p.precio) + ' €' : ''}`).join('\n') };
  }

  if (verbo === 'nuevo') {
    if (!nombre) return { tipo: 'info', msg: 'Dime el nombre del producto. Por ejemplo: «nuevo producto La Viñoa en blancos 7 uds».' };
    const n0 = cant ?? 0;
    const crear = (sec) => ({ t: 'new', sec, nombre, n: n0 });
    const opciones = [];
    const parecidos = res.filter((r) => r.s >= 0.6).slice(0, 3);
    for (const { p } of parecidos) opciones.push({ label: n0 ? `Ya existe: sumar ${fmt(n0)} a ${etiqueta(doc, p)}` : `Ya existe: ${etiqueta(doc, p)}`, ops: n0 ? [{ t: 'add', id: p.id, n: n0 }] : [] });
    if (pistaSec) {
      if (!parecidos.length) return { tipo: 'hacer', ops: [crear(pistaSec)] };
      opciones.push({ label: `Crear «${nombre}» en ${secNombre(doc, pistaSec)}`, ops: [crear(pistaSec)] });
      return { tipo: 'elegir', msg: `Tengo algo parecido a «${nombre}». ¿Es uno de estos o lo creo nuevo?`, opciones };
    }
    for (const s of doc.secciones) opciones.push({ label: `Crear en ${s.nombre}`, ops: [crear(s.id)], seccion: true });
    return { tipo: 'elegir', msg: parecidos.length ? `Tengo algo parecido a «${nombre}». ¿Es uno de estos? Si es nuevo, elige su sección.` : `¿En qué sección pongo «${nombre}»${n0 ? ' (' + fmt(n0) + ' uds)' : ''}?`, opciones };
  }

  // sumar / quitar / set / precio
  if (cant === null) {
    if (res.length) {
      const p = res[0].p;
      return { tipo: 'info', msg: `¿Cuántas? Por ejemplo: «${verbo === 'quitar' ? 'quita' : verbo === 'set' ? 'pon' : verbo === 'precio' ? 'precio' : 'añade'} ${verbo === 'precio' ? p.nombre.toLowerCase() + ' 12,50' : '3 ' + p.nombre.toLowerCase()}». Ahora hay ${fmt(p.cant)}.` };
    }
    return { tipo: 'info', msg: 'Me falta la cantidad y el producto. Por ejemplo: «añade 7 barceló».' };
  }
  if (!res.length) {
    if (!nombre) return { tipo: 'info', msg: '¿De qué producto? Por ejemplo: «añade 7 barceló».' };
    if (verbo === 'precio') return { tipo: 'info', msg: `No encuentro «${nombre}» en el inventario.` };
    const n0 = verbo === 'quitar' ? 0 : cant;
    const opciones = pistaSec
      ? [{ label: `Crear «${nombre}» en ${secNombre(doc, pistaSec)}${n0 ? ' con ' + fmt(n0) : ''}`, ops: [{ t: 'new', sec: pistaSec, nombre, n: n0 }] }]
      : doc.secciones.map((s) => ({ label: `Crear en ${s.nombre}`, ops: [{ t: 'new', sec: s.id, nombre, n: n0 }], seccion: true }));
    return { tipo: 'elegir', msg: `No tengo «${nombre}» en el inventario. ¿Lo creo?`, opciones };
  }
  const [b1, b2] = res;
  const seguro = b1.s >= 0.75 && (!b2 || b1.s - b2.s >= 0.08);
  if (seguro) return { tipo: 'hacer', ops: [opDe(verbo, b1.p, cant)] };
  const top = res.filter((r) => r.s >= Math.max(0.45, b1.s - 0.2)).slice(0, 5);
  return { tipo: 'elegir', msg: top.length > 1 ? '¿Cuál de estos?' : `¿Te refieres a ${etiqueta(doc, b1.p)}?`,
    opciones: top.map(({ p }) => ({ label: textoOp(verbo, p, cant) + ' · ' + secNombre(doc, p.sec), ops: [opDe(verbo, p, cant)] })) };
}

export function interpretar(texto, doc) {
  const trozos = partir(String(texto || ''));
  const out = [];
  let heredado = null;
  for (const t of trozos) {
    const r = interpretaTrozo(t, doc, heredado);
    const v = analiza(t).verbo;
    if (['sumar', 'quitar', 'set', 'precio'].includes(v)) heredado = v;
    out.push({ ...r, texto: t });
  }
  return out;
}

export const AYUDA = `Soy Majumito. Puedo hacer esto:
· «añade 7 barceló» · «han llegado 2 cajas de 24 corona»
· «quita 2 coronas» · «vendidas 3 aperol»
· «hay 12 tanqueray» o «barceló 12» (deja la cantidad exacta)
· «nuevo producto Nordés Rosé en gin 6 uds»
· «precio barceló 14,50»
· «¿cuánto ron queda?» · «sin stock» · «resumen»
· «¿qué botella tenemos en más cantidad?» · «¿dónde tenemos más dinero?»
· «¿qué sección vale más?» · «¿qué se está acabando?» · «¿cuál es la más cara?»
· «deshacer» si me he equivocado
Puedes encadenar: «añade 7 barceló, 3 coronas y 2 aperol».`;
