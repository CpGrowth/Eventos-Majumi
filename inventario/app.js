// Majumi · Inventario · app
import { inventarioInicial, aplicar, totales, norm, mesActual } from './nucleo.js';
import { interpretar, AYUDA } from './asistente.js';

const LS = 'majumi-inventario';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => (Math.round((n || 0) * 100) / 100).toLocaleString('es-ES', { maximumFractionDigits: 2 });
const eur = (n) => (n || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const eur0 = (n) => (n || 0).toLocaleString('es-ES', { maximumFractionDigits: 0 }) + ' €';
const coma = (n) => (n == null ? '' : String(n).replace('.', ','));
const aNum = (v) => Number(String(v).trim().replace(/\s|€/g, '').replace(',', '.'));
const movil = () => matchMedia('(max-width:960px)').matches;
const ROL = { admin: 'Administrador', editor: 'Editor', lector: 'Lector' };

// Nombres: en la hoja van en mayúsculas; en pantalla «Moet Chandon Brut Imperial»
const SIGLAS = new Set(['JB', 'PSI', 'DYC', 'AU', 'AT', 'BN', 'VORS', 'X.O.', 'E.L.', 'P.C.', 'XO', '7UP']);
const MENUDAS = new Set(['DE', 'DEL', 'LA', 'EL', 'Y', 'DA', 'CON', 'SIN', 'LOS', 'LAS', 'MI', 'EN']);
const bonito = (s) => String(s).split(' ').map((w, i) => {
  if (SIGLAS.has(w)) return w;
  if (i > 0 && MENUDAS.has(w)) return w.toLowerCase();
  return w.charAt(0) + w.slice(1).toLowerCase();
}).join(' ').replace(/\((\p{L})/gu, (m, c) => '(' + c.toUpperCase());
const MAYUS = /[A-ZÀ-ÝÑ][A-ZÀ-ÝÑ0-9 '´.,&+()º-]{2,}/g;
const plano = (h) => String(h).replace(MAYUS, (m) => (/[A-ZÀ-ÝÑ]{2}/.test(m) ? bonito(m) : m));
const linea = (h) => esc(plano(h));

/* =================== Estado =================== */
let doc = null;
let yo = null;
let modo = 'nube'; // nube | local
let token = localStorage.getItem(LS + '-token') || '';
let vista = 'inicio';
let deshacer = [];
let pendiente = Promise.resolve();
let enCurso = 0;
const abiertas = new Set();
const puedeEditar = () => yo && yo.rol !== 'lector';

/* =================== Servidor =================== */
async function api(ruta, { method = 'POST', body } = {}) {
  const r = await fetch('/api/' + ruta, {
    method, cache: 'no-store',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const ct = r.headers.get('content-type') || '';
  if (!ct.includes('json')) { const e = new Error('Sin servidor'); e.noApi = true; throw e; }
  const data = await r.json();
  if (!r.ok) {
    const e = new Error(data.error || 'Error');
    e.status = r.status;
    if (r.status === 401 && data.error === 'sesion') { salir(true); }
    throw e;
  }
  return data;
}

/* =================== Arranque y entrada =================== */
async function arranque() {
  const inv = location.hash.match(/^#\/invitacion\/([\w-]+)/);
  let estadoSrv;
  try { estadoSrv = await api('acceso', { body: { accion: 'estado' } }); } catch (e) {
    if (e.noApi) return modoLocal();
    return pantallaLogin('login', { error: 'No se puede conectar. Revisa la conexión y recarga.' });
  }
  if (inv) return pantallaInvitacion(inv[1]);
  if (!estadoSrv.hayUsuarios) return pantallaLogin('setup');
  if (!token) return pantallaLogin('login');
  try { const { usuario } = await api('acceso', { body: { accion: 'yo' } }); yo = usuario; await entrar(); } catch (e) { if (e.status !== 401) pantallaLogin('login', { error: 'No se puede conectar. Revisa la conexión y recarga.' }); }
}

function modoLocal() {
  modo = 'local';
  yo = { nombre: 'Equipo', rol: 'admin', email: '' };
  doc = JSON.parse(localStorage.getItem(LS) || 'null') || inventarioInicial();
  mostrarApp();
  estado('local');
}

let loginModo = 'login', invToken = null;
function pantallaLogin(m, { error = '', datos } = {}) {
  loginModo = m;
  $('#app').hidden = true;
  $('#vLogin').hidden = false;
  const setup = m === 'setup', invi = m === 'invitacion';
  $('#lgT').textContent = setup ? 'Primera vez' : invi ? `Hola, ${datos.nombre}` : 'Inventario';
  $('#lgS').textContent = setup ? 'Crea la cuenta de administrador. Desde ella podrás invitar al resto del equipo.'
    : invi ? (datos.tipo === 'clave' ? 'Elige tu nueva contraseña para entrar.' : 'Te han invitado al inventario de Majumi. Elige tu contraseña para entrar.')
    : 'Entra con tu correo y tu contraseña.';
  $('#lgNombreC').hidden = !setup;
  $('#lgEmail').readOnly = invi;
  if (invi) $('#lgEmail').value = datos.email;
  $('#lgPass2C').hidden = !(setup || invi);
  $('#lgPass').autocomplete = setup || invi ? 'new-password' : 'current-password';
  $('#lgBtn').textContent = setup ? 'Crear y entrar' : invi ? 'Guardar contraseña y entrar' : 'Entrar';
  $('#lgNota').hidden = setup || invi;
  $('#lgErr').textContent = error;
  (setup ? $('#lgNombre') : invi ? $('#lgPass') : $('#lgEmail')).focus();
}

async function pantallaInvitacion(t) {
  try {
    const d = await api('acceso', { body: { accion: 'verInvitacion', token: t } });
    invToken = t;
    pantallaLogin('invitacion', { datos: d });
  } catch (e) {
    history.replaceState(null, '', '#/');
    pantallaLogin('login', { error: e.message });
  }
}

$('#fLogin').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('#lgEmail').value.trim(), password = $('#lgPass').value;
  const err = (t) => { $('#lgErr').textContent = t; };
  if (loginModo !== 'login') {
    if (password.length < 6) return err('La contraseña necesita 6 caracteres o más.');
    if (password !== $('#lgPass2').value) return err('Las dos contraseñas no coinciden.');
  }
  $('#lgBtn').disabled = true;
  try {
    const body = loginModo === 'setup' ? { accion: 'crearAdmin', nombre: $('#lgNombre').value, email, password }
      : loginModo === 'invitacion' ? { accion: 'aceptar', token: invToken, password }
      : { accion: 'login', email, password };
    const r = await api('acceso', { body });
    token = r.token; localStorage.setItem(LS + '-token', token);
    yo = r.usuario;
    $('#lgPass').value = $('#lgPass2').value = '';
    if (loginModo === 'invitacion') history.replaceState(null, '', '#/');
    await entrar();
  } catch (x) { err(x.message); } finally { $('#lgBtn').disabled = false; }
});

async function entrar() {
  try { doc = (await api('inventario', { method: 'GET' })).doc; estado('ok'); } catch (e) { doc = inventarioInicial(); estado('err'); }
  mostrarApp();
}

function salir(caducada) {
  token = ''; yo = null;
  localStorage.removeItem(LS + '-token');
  pantallaLogin('login', { error: caducada ? 'Tu sesión ha caducado. Vuelve a entrar.' : '' });
}

function mostrarApp() {
  $('#vLogin').hidden = true;
  $('#app').hidden = false;
  $('#yoAv').textContent = (yo.nombre || '?').trim().charAt(0).toUpperCase();
  $('#yoNm').textContent = $('#yoNm2').textContent = yo.nombre;
  $('#yoRol').textContent = ROL[yo.rol] + (yo.email ? ' · ' + yo.email : '');
  $('#bClave').hidden = modo === 'local';
  $('#bSalir').hidden = modo === 'local';
  $$('[data-admin]').forEach((x) => (x.hidden = yo.rol !== 'admin'));
  $$('[data-editar]').forEach((x) => (x.hidden = !puedeEditar()));
  $('#tAcceso').classList.toggle('bloq', yo.rol !== 'admin');
  $('#tA').textContent = yo.rol === 'admin' ? 'Invita y gestiona perfiles' : 'Solo administradores';
  document.body.classList.toggle('solo-lectura', !puedeEditar());
  if (!$('#log').children.length) bot(`Hola, ${yo.nombre.split(' ')[0]}. Soy Mico. Dime qué ha entrado o salido y lo apunto, o pregúntame lo que quieras del inventario. Por ejemplo: «añade 7 barceló» o «¿qué botella tenemos en más cantidad?».`);
  ruta();
}

/* =================== Rutas =================== */
const VISTAS = ['inicio', 'inventario', 'valor', 'mico', 'acceso'];
function ruta() {
  if (!yo) return;
  const h = location.hash.replace(/^#\/?/, '').split('/')[0] || 'inicio';
  if (h.startsWith('invitacion')) return arranque();
  let v = VISTAS.includes(h) ? h : h === 'majumito' ? 'mico' : 'inicio';
  if (v === 'acceso' && yo.rol !== 'admin') v = 'inicio';
  const cambia = v !== vista;
  vista = v;
  $$('main[data-vista]').forEach((m) => (m.hidden = m.dataset.vista !== v));
  $$('#nav a').forEach((a) => a.setAttribute('aria-current', (a.getAttribute('href') === '#/' + (v === 'inicio' ? '' : v)) ? 'page' : 'false'));
  colocaChat();
  pintar(true);
  if (v === 'acceso') cargaAcceso();
  if (cambia) window.scrollTo(0, 0);
  if (v === 'mico') setTimeout(() => { $('#log').scrollTop = 1e9; if (!movil()) $('#msg').focus(); }, 30);
}
addEventListener('hashchange', ruta);
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-scroll]');
  if (a) { e.preventDefault(); $(a.getAttribute('href')).scrollIntoView({ behavior: 'smooth' }); }
});

function colocaChat() {
  const dock = $('#dock');
  dock.hidden = vista !== 'inventario';
  document.body.classList.toggle('con-dock', vista === 'inventario');
  if (vista === 'mico') {
    $('#chatSitio').append($('#log'));
    $('#chatPie').append($('#sug'), $('#comp'));
  } else if (vista === 'inventario') {
    $('#dockCuerpo').append($('#log'), $('#sug'));
    $('#dockPie').append($('#comp'));
  }
}

/* =================== Cambios en el inventario =================== */
function cambiar(ops, { inversos, apilar = true, silencio } = {}) {
  ops = ops.filter(Boolean);
  if (!ops.length) return [];
  if (!puedeEditar()) { toast('Tu perfil es solo de lectura.'); return []; }
  const inv = inversos || calculaInversos(ops);
  const { doc: d, hechos, errores } = aplicar(doc, ops, yo.nombre);
  doc = d;
  if (hechos.length && apilar) { deshacer.push(inv); if (deshacer.length > 50) deshacer.shift(); }
  pintar();
  ops.forEach((o) => o.id && marca(o.id));
  if (modo === 'local') localStorage.setItem(LS, JSON.stringify(doc));
  else {
    estado('sync');
    enCurso++;
    pendiente = pendiente.then(() => api('inventario', { body: { ops } })
      .then((r) => { if (--enCurso === 0) { doc = r.doc; estado('ok'); pintar(); } })
      .catch((e) => { enCurso--; estado('err'); toast(e.status === 403 ? e.message : 'No se ha podido guardar. Revisa la conexión y vuelve a intentarlo.'); }));
  }
  if (errores.length && !silencio) toast(errores.join(' · '));
  return hechos;
}

function calculaInversos(ops) {
  const inv = [];
  for (const o of ops) {
    const p = o.id ? doc.productos.find((x) => x.id === o.id) : null;
    if ((o.t === 'add' || o.t === 'set') && p) inv.unshift({ t: 'set', id: p.id, n: p.cant });
    else if (o.t === 'price' && p) inv.unshift({ t: 'price', id: p.id, p: p.precio });
    else if (o.t === 'rename' && p) inv.unshift({ t: 'rename', id: p.id, nombre: p.nombre });
    else if (o.t === 'del' && p) inv.unshift({ t: 'restore', producto: structuredClone(p), pos: doc.productos.indexOf(p) });
    else if (o.t === 'new') inv.unshift({ t: 'del', id: o.id });
    else if (o.t === 'zero') doc.productos.filter((x) => x.cant).forEach((x) => inv.unshift({ t: 'set', id: x.id, n: x.cant }));
    else if (o.t === 'mes') inv.unshift({ t: 'mes', mes: doc.mes });
  }
  return inv;
}

function deshaz() {
  const inv = deshacer.pop();
  if (!inv) return 'No hay nada que deshacer.';
  const hechos = cambiar(inv, { apilar: false });
  return 'Deshecho: ' + (hechos.map(plano).join(' · ') || 'listo');
}

const nuevoId = (sec, nombre) => sec + '--' + norm(nombre).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Math.random().toString(36).slice(2, 6);
const conIds = (ops) => ops.map((o) => (o.t === 'new' && !o.id ? { ...o, id: nuevoId(o.sec, o.nombre) } : o));

/* =================== Pintar =================== */
function estado(s) {
  const el = $('#estado');
  el.className = 'estado ' + s;
  el.querySelector('span').textContent = { ok: 'Guardado', sync: 'Guardando…', err: 'Sin guardar', local: 'Solo en este dispositivo' }[s] || '';
}

let estructura = '';
function pintar(forzar) {
  if (!doc) return;
  const t = totales(doc);
  const mes = doc.mes || mesActual();
  const mesTxt = new Date(mes + '-01T12:00').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  if (vista === 'inicio') {
    const h = new Date().getHours();
    $('#hHola').textContent = `${h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches'}, ${yo.nombre.split(' ')[0]}`;
    $('#hMes').textContent = 'Inventario · ' + mesTxt;
    $('#hP').textContent = doc.productos.length;
    $('#hU').textContent = fmt(t.unidades);
    $('#hV').textContent = eur0(t.valor);
    $('#tP').textContent = doc.productos.length;
    $('#tS').textContent = doc.secciones.length;
    $('#tV').textContent = eur(t.valor);
    revela();
  } else if (vista === 'inventario') {
    $('#mes').value = mes;
    $('#printMes').textContent = 'Inventario de ' + mesTxt;
    $('#invSub').textContent = `${doc.productos.length} productos en ${doc.secciones.length} categorías · ${fmt(t.unidades)} uds · ${eur(t.valor)} sin IVA`;
    const est = doc.productos.map((p) => p.id + p.nombre).join('|') + '#' + $('#q').value;
    if (forzar || est !== estructura) { estructura = est; pintaLista(); }
    else { doc.productos.forEach(actualizaFila); doc.secciones.forEach(actualizaCab); }
  } else if (vista === 'valor') pintaValor();
}

function pintaLista() {
  const q = norm($('#q').value);
  const palabras = q.split(' ').filter(Boolean);
  const out = [];
  doc.secciones.forEach((s, i) => {
    const prods = doc.productos.filter((p) => p.sec === s.id && palabras.every((w) => norm(p.nombre).includes(w)));
    if (q && !prods.length) return;
    const abierta = q ? true : abiertas.has(s.id);
    out.push(`<details class="cat" data-sec="${s.id}"${abierta ? ' open' : ''}>
      <summary><span class="n">${String(i + 1).padStart(2, '0')}</span><h2>${esc(s.nombre)}</h2><span class="cuenta">${prods.length} productos</span><span class="st">${cabSec(s.id)}</span><span class="flecha" aria-hidden="true">⌄</span></summary>
      <div class="cols"><span>Producto</span><span>Cantidad</span><span>Precio s/IVA</span><span>Total</span></div>
      ${prods.map(fila).join('')}
      ${q || !puedeEditar() ? '' : `<button class="add" data-add="${s.id}">+ Añadir producto a ${esc(s.nombre)}</button>`}
    </details>`);
  });
  $('#lista').innerHTML = out.join('') || `<p class="vacio-msg">No hay productos con «${esc($('#q').value)}». Puedes crearlo con Mico: «nuevo producto ${esc($('#q').value)} en …»</p>`;
  $('#bAbrir').textContent = doc.secciones.every((s) => abiertas.has(s.id)) ? 'Cerrar todo' : 'Abrir todo';
}
const cabSec = (id) => { const t = totales(doc, id); return `<b>${fmt(t.unidades)}</b> uds · <b>${eur(t.valor)}</b>`; };
function actualizaCab(s) { const el = document.querySelector(`.cat[data-sec="${s.id}"] .st`); if (el) el.innerHTML = cabSec(s.id); }

function fila(p) {
  return `<div class="row${p.cant ? '' : ' cero'}" data-id="${p.id}">
    <button class="nm" data-edit="${p.id}" title="${puedeEditar() ? 'Editar' : ''}">${esc(bonito(p.nombre))}</button>
    <div class="step"><button data-d="-1" aria-label="Quitar uno">−</button><input inputmode="decimal" value="${coma(p.cant)}" aria-label="Cantidad de ${esc(bonito(p.nombre))}" data-q ${puedeEditar() ? '' : 'readonly'}><button data-d="1" aria-label="Sumar uno">+</button></div>
    <div class="pr"><input inputmode="decimal" value="${coma(p.precio)}" placeholder="precio" aria-label="Precio sin IVA de ${esc(bonito(p.nombre))}" data-p ${puedeEditar() ? '' : 'readonly'}></div>
    <div class="tt${p.precio == null ? ' vacio' : ''}">${p.precio == null ? '—' : eur(p.cant * p.precio)}</div>
  </div>`;
}
function actualizaFila(p) {
  const r = document.querySelector(`.row[data-id="${CSS.escape(p.id)}"]`);
  if (!r) return;
  r.classList.toggle('cero', !p.cant);
  const qi = r.querySelector('[data-q]'), pi = r.querySelector('[data-p]');
  if (document.activeElement !== qi && qi.value !== coma(p.cant)) qi.value = coma(p.cant);
  if (document.activeElement !== pi && pi.value !== coma(p.precio)) pi.value = coma(p.precio);
  const tt = r.querySelector('.tt');
  tt.textContent = p.precio == null ? '—' : eur(p.cant * p.precio);
  tt.classList.toggle('vacio', p.precio == null);
}
function marca(id) {
  const r = document.querySelector(`.row[data-id="${CSS.escape(id)}"]`);
  if (!r) return;
  const cat = r.closest('details');
  if (cat && !cat.open) { cat.open = true; abiertas.add(cat.dataset.sec); }
  r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash');
}

/* ----- Eventos del inventario ----- */
$('#lista').addEventListener('toggle', (e) => {
  const d = e.target;
  if (!d.matches?.('details.cat') || $('#q').value) return;
  d.open ? abiertas.add(d.dataset.sec) : abiertas.delete(d.dataset.sec);
  $('#bAbrir').textContent = doc.secciones.every((s) => abiertas.has(s.id)) ? 'Cerrar todo' : 'Abrir todo';
}, true);
$('#bAbrir').onclick = () => {
  const todas = doc.secciones.every((s) => abiertas.has(s.id));
  doc.secciones.forEach((s) => (todas ? abiertas.delete(s.id) : abiertas.add(s.id)));
  pintaLista();
};
$('#lista').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const row = b.closest('.row');
  if (b.dataset.d && row) cambiar([{ t: 'add', id: row.dataset.id, n: Number(b.dataset.d) }]);
  else if (b.dataset.edit && puedeEditar()) abreProducto(b.dataset.edit);
  else if (b.dataset.add) abreProducto(null, b.dataset.add);
});
$('#lista').addEventListener('change', (e) => {
  const row = e.target.closest('.row');
  if (!row || !puedeEditar()) return;
  const id = row.dataset.id, v = e.target.value.trim(), n = aNum(v);
  const p = doc.productos.find((x) => x.id === id);
  if (e.target.matches('[data-q]')) {
    if (v !== '' && Number.isFinite(n) && n >= 0) cambiar([{ t: 'set', id, n }]); else actualizaFila(p);
  } else if (e.target.matches('[data-p]')) {
    if (v === '' || (Number.isFinite(n) && n >= 0)) cambiar([{ t: 'price', id, p: v === '' ? null : n }]); else actualizaFila(p);
  }
});
$('#lista').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) e.target.blur(); });
$('#lista').addEventListener('focusin', (e) => { if (e.target.matches('input') && puedeEditar()) e.target.select(); });
$('#q').addEventListener('input', () => pintar());
$('#mes').addEventListener('change', (e) => { if (e.target.value) cambiar([{ t: 'mes', mes: e.target.value }]); });

/* ----- Ficha de producto ----- */
let editando = null;
function abreProducto(id, sec) {
  editando = id;
  const p = id ? doc.productos.find((x) => x.id === id) : null;
  $('#dpT').textContent = p ? 'Editar producto' : 'Nuevo producto';
  $('#dpS').innerHTML = doc.secciones.map((s) => `<option value="${s.id}">${esc(s.nombre)}</option>`).join('');
  $('#dpS').value = p ? p.sec : (sec || doc.secciones[0].id);
  $('#dpS').disabled = !!p;
  $('#dpN').value = p ? bonito(p.nombre) : '';
  $('#dpC').value = p ? coma(p.cant) : '';
  $('#dpP').value = coma(p?.precio);
  $('#dpDel').hidden = !p;
  $('#dProd').showModal();
}
$('#fProd').addEventListener('submit', (e) => {
  if (e.submitter?.value !== 'ok') return;
  const nombre = $('#dpN').value.trim();
  const n = $('#dpC').value.trim() === '' ? 0 : aNum($('#dpC').value);
  const pr = $('#dpP').value.trim() === '' ? null : aNum($('#dpP').value);
  if (!nombre || !Number.isFinite(n) || n < 0 || (pr !== null && !(pr >= 0))) { e.preventDefault(); toast('Revisa el nombre, la cantidad y el precio'); return; }
  if (!editando) {
    cambiar([{ t: 'new', sec: $('#dpS').value, nombre, n, p: pr, id: nuevoId($('#dpS').value, nombre) }]);
    abiertas.add($('#dpS').value);
    return toast('Añadido: ' + bonito(nombre.toUpperCase()), true);
  }
  const p = doc.productos.find((x) => x.id === editando);
  const ops = [];
  if (nombre.toUpperCase() !== p.nombre && bonito(p.nombre) !== nombre) ops.push({ t: 'rename', id: p.id, nombre });
  if (n !== p.cant) ops.push({ t: 'set', id: p.id, n });
  if (pr !== p.precio) ops.push({ t: 'price', id: p.id, p: pr });
  if (ops.length) { cambiar(ops); toast('Guardado', true); }
});
$('#dpCancel').onclick = () => $('#dProd').close();
$('#dpDel').onclick = () => {
  const p = doc.productos.find((x) => x.id === editando);
  if (!p || !confirm(`¿Eliminar ${bonito(p.nombre)} del inventario?`)) return;
  $('#dProd').close();
  cambiar([{ t: 'del', id: p.id }]);
  toast('Eliminado: ' + bonito(p.nombre), true);
};

/* ----- Acciones ----- */
$('#bNuevo').onclick = () => abreProducto(null);
$('#bPrint').onclick = () => { doc.secciones.forEach((s) => abiertas.add(s.id)); pintaLista(); setTimeout(() => print(), 50); };
$('#bZero').onclick = () => {
  if (!confirm('Se ponen todas las cantidades a 0 para contar de nuevo. Los precios y productos se quedan. ¿Seguimos?\n\nConsejo: descarga antes el Excel para guardar el inventario actual.')) return;
  cambiar([{ t: 'zero' }, { t: 'mes', mes: mesActual() }]);
  toast('Cantidades a 0', true);
};
$('#bCsv').onclick = () => {
  const c = (x) => String(x).replace('.', ',');
  const filas = [['Categoría', 'Producto', 'Cantidad', 'Precio sin IVA', 'Total']];
  for (const s of doc.secciones) for (const p of doc.productos.filter((x) => x.sec === s.id)) {
    filas.push([s.nombre, p.nombre, c(p.cant), p.precio == null ? '' : c(p.precio), p.precio == null ? '' : c(Math.round(p.cant * p.precio * 100) / 100)]);
  }
  const t = totales(doc);
  filas.push([], ['', 'TOTAL', c(t.unidades), '', c(t.valor)]);
  const csv = '\ufeff' + filas.map((f) => f.map((x) => (/[;"\n]/.test(x ?? '') ? '"' + String(x).replace(/"/g, '""') + '"' : (x ?? ''))).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `inventario-majumi-${doc.mes || mesActual()}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
$('#bMovs').onclick = () => {
  $('#movs').innerHTML = doc.log.length ? doc.log.map((l) => `<div><time>${new Date(l.ts).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</time><span>${linea(l.txt)}${l.quien ? ` <em>· ${esc(l.quien)}</em>` : ''}</span></div>`).join('') : '<p>Todavía no hay movimientos.</p>';
  $('#dMovs').showModal();
};
$('#dmX').onclick = () => $('#dMovs').close();

/* =================== Valor =================== */
let valorTab = 'dinero', topTab = 'dinero';
function pintaValor() {
  const t = totales(doc);
  const conUds = doc.productos.filter((p) => p.cant > 0);
  const sinPrecio = conUds.filter((p) => p.precio == null);
  const secs = doc.secciones.map((s) => ({ s, ...totales(doc, s.id) }));
  const porDinero = [...secs].sort((a, b) => b.valor - a.valor);
  const topSec = porDinero[0]?.valor > 0 ? porDinero[0] : null;
  const valorDe = (p) => (p.precio == null ? 0 : p.cant * p.precio);

  const lista = valorTab === 'dinero' ? porDinero : [...secs].sort((a, b) => b.unidades - a.unidades);
  const max = Math.max(...lista.map((x) => (valorTab === 'dinero' ? x.valor : x.unidades)), 0) || 1;
  const barras = lista.map((x) => {
    const v = valorTab === 'dinero' ? x.valor : x.unidades;
    const pct = valorTab === 'dinero' ? (t.valor ? (x.valor / t.valor) * 100 : 0) : (t.unidades ? (x.unidades / t.unidades) * 100 : 0);
    return `<button class="barra${v ? '' : ' cero'}" data-ir="${x.s.id}" title="Ver ${esc(x.s.nombre)} en el inventario"><span>${esc(x.s.nombre)}</span><span class="bar"><i style="width:${(v / max) * 100}%"></i></span><span class="v">${valorTab === 'dinero' ? eur0(x.valor) : fmt(x.unidades) + ' uds'}<small>${fmt(pct)} %</small></span></button>`;
  }).join('');

  const top = (topTab === 'dinero'
    ? conUds.filter((p) => p.precio != null).sort((a, b) => valorDe(b) - valorDe(a))
    : [...conUds].sort((a, b) => b.cant - a.cant)).slice(0, 10);
  const secNom = (id) => doc.secciones.find((s) => s.id === id)?.nombre || '';
  const topHtml = top.length ? `<ol class="top10">${top.map((p) => `<li><span>${esc(bonito(p.nombre))}<small>${esc(secNom(p.sec))} · ${fmt(p.cant)} uds${p.precio != null ? ' × ' + eur(p.precio) : ''}</small></span><b>${topTab === 'dinero' ? eur(valorDe(p)) : fmt(p.cant) + ' uds'}</b></li>`).join('')}</ol>`
    : `<p class="sub">${topTab === 'dinero' ? 'Todavía no hay productos con unidades y precio.' : 'Todavía no hay unidades contadas.'}</p>`;

  $('#valor').innerHTML = `
    <div class="kpis">
      <div class="kpi oscura"><span>Valor total s/IVA</span><b>${eur(t.valor)}</b><small>${fmt(t.unidades)} unidades</small></div>
      <div class="kpi"><span>Más dinero en</span><b>${topSec ? esc(topSec.s.nombre) : '—'}</b><small>${topSec ? eur0(topSec.valor) + ' · ' + fmt((topSec.valor / t.valor) * 100) + ' %' : 'Faltan precios'}</small></div>
      <div class="kpi"><span>Con unidades</span><b>${conUds.length}</b><small>de ${doc.productos.length} productos</small></div>
      <div class="kpi"><span>Con precio</span><b>${conUds.length - sinPrecio.length}</b><small>${sinPrecio.length ? sinPrecio.length + ' con unidades sin precio' : 'todos los contados'}</small></div>
    </div>
    ${sinPrecio.length ? `<p class="aviso">${sinPrecio.length === 1 ? 'Hay <b>1</b> producto con unidades pero sin precio, así que no suma' : `Hay <b>${sinPrecio.length}</b> productos con unidades pero sin precio, así que no suman`} al valor. <a href="#/inventario">Ponles precio en el inventario</a> o díselo a Mico: «precio barceló 14,50».</p>` : ''}
    <div class="paneles">
      <div class="panel">
        <h2>Por sección</h2><p class="sub">Toca una sección para verla en el inventario.</p>
        <div class="tabs" data-tabs="valor"><button data-t="dinero" aria-pressed="${valorTab === 'dinero'}">Dinero</button><button data-t="uds" aria-pressed="${valorTab === 'uds'}">Unidades</button></div>
        ${barras}
      </div>
      <div>
        <div class="panel">
          <h2>Los que más pesan</h2><p class="sub">Los 10 productos con más ${topTab === 'dinero' ? 'dinero invertido' : 'unidades'}.</p>
          <div class="tabs" data-tabs="top"><button data-t="dinero" aria-pressed="${topTab === 'dinero'}">Dinero</button><button data-t="uds" aria-pressed="${topTab === 'uds'}">Unidades</button></div>
          ${topHtml}
        </div>
        ${sinPrecio.length ? `<div class="panel"><h2>Sin precio</h2><p class="sub">Tienen unidades y no cuentan en el valor.</p><ol class="top10">${sinPrecio.sort((a, b) => b.cant - a.cant).slice(0, 8).map((p) => `<li><span>${esc(bonito(p.nombre))}<small>${esc(secNom(p.sec))}</small></span><b>${fmt(p.cant)} uds</b></li>`).join('')}</ol></div>` : ''}
      </div>
    </div>`;
}
$('#valor').addEventListener('click', (e) => {
  const tb = e.target.closest('[data-tabs] button');
  if (tb) { if (tb.parentElement.dataset.tabs === 'valor') valorTab = tb.dataset.t === 'uds' ? 'uds' : 'dinero'; else topTab = tb.dataset.t === 'uds' ? 'uds' : 'dinero'; return pintaValor(); }
  const b = e.target.closest('[data-ir]');
  if (b) { abiertas.add(b.dataset.ir); location.hash = '#/inventario'; setTimeout(() => document.querySelector(`.cat[data-sec="${b.dataset.ir}"]`)?.scrollIntoView({ behavior: 'smooth' }), 60); }
});

/* =================== Inicio: aparición al hacer scroll =================== */
const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('ver'); io.unobserve(x.target); } }), { threshold: 0.15 }) : null;
function revela() { $$('.tarjeta:not(.ver)').forEach((t, i) => { t.style.transitionDelay = (i % 2) * 90 + 'ms'; io ? io.observe(t) : t.classList.add('ver'); }); }

/* =================== Mico =================== */
const log = $('#log');
function burbuja(html, clase = 'el') {
  const d = document.createElement('div');
  d.className = 'msg ' + clase;
  d.innerHTML = html;
  log.appendChild(d);
  log.scrollTop = log.scrollHeight;
  return d;
}
let ultimoQuien = '';
function burbujaMico(html, clase) {
  if (ultimoQuien !== 'mico') {
    const q = document.createElement('div');
    q.className = 'quien';
    q.innerHTML = '<span class="mito"><img src="mico.svg" alt=""></span>Mico';
    log.appendChild(q);
  }
  ultimoQuien = 'mico';
  return burbuja(html, clase);
}
const bot = (txt) => burbujaMico(linea(txt));

function ejecuta(ops, origen) {
  if (!puedeEditar()) return bot('Tu perfil es solo de lectura: puedo contarte lo que hay, pero no cambiarlo. Pide a un administrador que te haga editor.');
  const hechos = cambiar(conIds(ops));
  if (!hechos.length) return;
  const d = burbujaMico(hechos.map((h) => '✓ ' + linea(h)).join('\n'), 'el ok');
  const u = document.createElement('button');
  u.className = 'undo'; u.textContent = 'Deshacer';
  const nivel = deshacer.length;
  u.onclick = () => { if (deshacer.length !== nivel) return bot('Ya has hecho otros cambios después; escribe «deshacer» las veces que necesites.'); bot(deshaz()); u.remove(); };
  d.appendChild(u);
  if (origen) origen.querySelectorAll('button').forEach((b) => (b.disabled = true));
  if (vista === 'inventario' && !$('#dock').classList.contains('open')) toast(hechos.length === 1 ? plano(hechos[0]) : hechos.length + ' cambios hechos', true);
}

const secNombre = (id) => doc.secciones.find((s) => s.id === id)?.nombre || '';
const valorDe = (p) => (p.precio == null ? 0 : p.cant * p.precio);
function rankingTexto(r) {
  const base = doc.productos.filter((p) => !r.sec || p.sec === r.sec);
  const en = r.sec ? ` en ${secNombre(r.sec)}` : '';
  const lista = (arr, f) => arr.map((p, i) => `${i + 1}. ${bonito(p.nombre)} (${secNombre(p.sec)}): ${f(p)}`).join('\n');
  if (r.por === 'cant') {
    const a = base.filter((p) => p.cant > 0).sort((x, y) => y.cant - x.cant).slice(0, 6);
    return a.length ? `Lo que más tenemos${en}:\n${lista(a, (p) => fmt(p.cant) + ' uds')}` : `Todavía no hay unidades contadas${en}.`;
  }
  if (r.por === 'valor') {
    const a = base.filter((p) => valorDe(p) > 0).sort((x, y) => valorDe(y) - valorDe(x)).slice(0, 6);
    if (!a.length) return `Aún no puedo calcularlo${en}: faltan precios. Ponlos con «precio barceló 14,50» o en el inventario.`;
    const secs = doc.secciones.map((s) => ({ s, ...totales(doc, s.id) })).sort((x, y) => y.valor - x.valor);
    return (r.sec ? '' : `La sección con más dinero es ${secs[0].s.nombre}: ${eur(secs[0].valor)}.\n\n`) + `Productos con más dinero invertido${en}:\n${lista(a, (p) => eur(valorDe(p)))}`;
  }
  if (r.por === 'precio') {
    const a = base.filter((p) => p.precio != null).sort((x, y) => y.precio - x.precio).slice(0, 6);
    return a.length ? `Los más caros${en} (precio sin IVA):\n${lista(a, (p) => eur(p.precio))}` : 'Todavía no hay precios puestos.';
  }
  if (r.por === 'menos') {
    const a = base.filter((p) => p.cant > 0).sort((x, y) => x.cant - y.cant).slice(0, 8);
    const ceros = base.filter((p) => p.cant <= 0).length;
    return (a.length ? `Lo que menos queda${en}:\n${lista(a, (p) => fmt(p.cant) + ' uds')}` : `No hay nada con unidades${en}.`) + (ceros ? `\n\nAdemás hay ${ceros} a cero (escribe «sin stock» para verlos).` : '');
  }
  const secs = doc.secciones.map((s) => ({ s, ...totales(doc, s.id) }));
  if (r.por === 'secciones') {
    const a = secs.filter((x) => x.valor > 0).sort((x, y) => y.valor - x.valor);
    return a.length ? `Secciones por dinero:\n${a.map((x, i) => `${i + 1}. ${x.s.nombre}: ${eur(x.valor)}`).join('\n')}` : 'Aún no hay precios para comparar secciones.';
  }
  const a = secs.filter((x) => x.unidades > 0).sort((x, y) => y.unidades - x.unidades);
  return a.length ? `Secciones por unidades:\n${a.map((x, i) => `${i + 1}. ${x.s.nombre}: ${fmt(x.unidades)} uds`).join('\n')}` : 'Todavía no hay unidades contadas.';
}

function responde(texto) {
  const res = interpretar(texto, doc);
  const juntar = [];
  for (const r of res) {
    if (r.tipo === 'hacer') { juntar.push(...r.ops); continue; }
    if (juntar.length) ejecuta(juntar.splice(0));
    if (r.tipo === 'deshacer') bot(deshaz());
    else if (r.tipo === 'ayuda') bot(AYUDA);
    else if (r.tipo === 'saludo') bot(r.gracias ? 'A ti. Aquí sigo para lo que haga falta.' : `Hola, ${yo.nombre.split(' ')[0]}. ¿Qué apunto?`);
    else if (r.tipo === 'ranking') bot(rankingTexto(r));
    else if (r.tipo === 'conteo') {
      const n = doc.productos.filter((p) => !r.sec || p.sec === r.sec).length;
      bot(`Hay ${n} productos${r.sec ? ' en ' + secNombre(r.sec) : ` en ${doc.secciones.length} categorías`}.`);
    } else if (r.tipo === 'resumen') {
      const t = totales(doc);
      bot(`Total: ${fmt(t.unidades)} uds · ${eur(t.valor)} sin IVA${t.sinPrecio ? `\n(${t.sinPrecio === 1 ? '1 producto con unidades no tiene' : t.sinPrecio + ' productos con unidades no tienen'} precio)` : ''}\n\n` +
        doc.secciones.map((s) => { const x = totales(doc, s.id); return `${s.nombre}: ${fmt(x.unidades)} uds · ${eur(x.valor)}`; }).join('\n'));
    } else if (r.tipo === 'seccion') {
      const con = doc.productos.filter((p) => p.sec === r.sec && p.cant > 0);
      const t = totales(doc, r.sec);
      bot(`${secNombre(r.sec)}: ${fmt(t.unidades)} uds · ${eur(t.valor)} sin IVA\n` + (con.length ? con.map((p) => `· ${bonito(p.nombre)}: ${fmt(p.cant)}`).join('\n') : 'Todo a cero.'));
      if (vista === 'inventario') { abiertas.add(r.sec); pintaLista(); }
    } else if (r.tipo === 'info') bot(r.msg);
    else if (r.tipo === 'elegir') {
      const d = bot(r.msg);
      const box = document.createElement('div');
      box.className = 'ops' + (r.opciones.every((o) => o.seccion) ? ' secs' : '');
      const cierra = (txt) => { box.querySelectorAll('button').forEach((x) => (x.disabled = true)); if (txt) bot(txt); };
      r.opciones.forEach((o) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = linea(o.label);
        if (o.peligro) b.className = 'peligro';
        b.onclick = () => (o.ops.length ? ejecuta(o.ops, box) : cierra('Vale, no cambio nada.'));
        box.appendChild(b);
      });
      const no = document.createElement('button');
      no.type = 'button'; no.textContent = 'Nada, déjalo';
      no.onclick = () => cierra('Vale, no cambio nada.');
      box.appendChild(no);
      d.appendChild(box);
      log.scrollTop = log.scrollHeight;
    }
  }
  if (juntar.length) ejecuta(juntar);
}

$('#comp').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('#msg').value.trim();
  if (!v || !doc) return;
  burbuja(esc(v), 'yo');
  ultimoQuien = 'yo';
  $('#msg').value = '';
  if (vista === 'inventario') abreDock(true);
  responde(v);
});
$('#sug').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  $('#msg').value = b.textContent;
  $('#comp').requestSubmit();
});
function abreDock(si) {
  $('#dock').classList.toggle('open', si);
  $('#dockX').hidden = !si;
  $('#dockSub').hidden = si;
  if (si) log.scrollTop = log.scrollHeight;
}
$('#dockHead').addEventListener('click', (e) => abreDock(e.target.id === 'dockX' ? false : !$('#dock').classList.contains('open')));
$('#msg').addEventListener('focus', () => { if (vista === 'inventario') abreDock(true); });

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SR) {
  const mic = $('#mic');
  mic.hidden = false;
  let rec = null;
  mic.onclick = () => {
    if (rec) return rec.stop();
    rec = new SR();
    rec.lang = 'es-ES'; rec.interimResults = true;
    mic.classList.add('on');
    rec.onresult = (ev) => {
      $('#msg').value = Array.from(ev.results).map((x) => x[0].transcript).join(' ');
      if (ev.results[ev.results.length - 1].isFinal) { rec.stop(); $('#comp').requestSubmit(); }
    };
    rec.onend = rec.onerror = () => { mic.classList.remove('on'); rec = null; };
    rec.start();
  };
}

/* =================== Gestión de acceso =================== */
let accesoDatos = null;
async function cargaAcceso() {
  if (modo === 'local') {
    $('#acceso').innerHTML = '<p class="aviso">La gestión de perfiles funciona en la web publicada. Aquí estás en modo local, sin servidor.</p>';
    return;
  }
  if (!accesoDatos) $('#acceso').innerHTML = '<p class="sub">Cargando perfiles…</p>';
  try { accesoDatos = await api('acceso', { body: { accion: 'lista' } }); pintaAcceso(); } catch (e) { $('#acceso').innerHTML = `<p class="aviso">${esc(e.message)}</p>`; }
}
function pintaAcceso() {
  const { usuarios, invitaciones } = accesoDatos;
  const fecha = (x) => (x ? new Date(x).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) : '');
  const u = usuarios.map((p) => {
    const soy = p.email === yo.email;
    return `<div class="perfil${p.activo ? '' : ' off'}" data-email="${esc(p.email)}">
      <span class="av">${esc(p.nombre.charAt(0).toUpperCase())}</span>
      <div><b>${esc(p.nombre)}</b>${soy ? ' <span class="rol admin">Tú</span>' : ''}${p.activo ? '' : ' <span class="rol">Sin acceso</span>'}<small>${esc(p.email)}${p.ultimo ? ' · última entrada ' + fecha(p.ultimo) : ''}</small></div>
      <div class="acc">${soy ? `<span class="rol ${p.rol}">${ROL[p.rol]}</span>` : `
        <select data-rol aria-label="Tipo de perfil de ${esc(p.nombre)}">${Object.entries(ROL).map(([k, v]) => `<option value="${k}"${k === p.rol ? ' selected' : ''}>${v}</option>`).join('')}</select>
        <button class="btn sm" data-a="restablecer">Nueva contraseña</button>
        <button class="btn sm" data-a="${p.activo ? 'desactivar' : 'activar'}">${p.activo ? 'Quitar acceso' : 'Devolver acceso'}</button>
        <button class="btn sm warn" data-a="borrar">Eliminar</button>`}</div>
    </div>`;
  }).join('');
  const i = invitaciones.map((p) => `<div class="perfil pend" data-token="${esc(p.token)}" data-email="${esc(p.email)}">
      <span class="av">${esc(p.nombre.charAt(0).toUpperCase())}</span>
      <div><b>${esc(p.nombre)}</b> <span class="rol">${p.tipo === 'clave' ? 'Nueva contraseña' : 'Invitación pendiente'}</span><small>${esc(p.email)} · ${ROL[p.rol]} · caduca el ${fecha(p.expira)}</small></div>
      <div class="acc"><button class="btn sm" data-a="verEnlace">Ver enlace</button><button class="btn sm warn" data-a="cancelar">Cancelar</button></div>
    </div>`).join('');
  $('#acceso').innerHTML = `<div class="panel"><h2>Perfiles</h2><p class="sub">${usuarios.length} ${usuarios.length === 1 ? 'perfil' : 'perfiles'} con cuenta.</p><div class="perfiles">${u}</div></div>
    ${invitaciones.length ? `<div class="panel"><h2>Invitaciones enviadas</h2><p class="sub">Aún no han creado su contraseña.</p><div class="perfiles">${i}</div></div>` : ''}`;
}
async function accionAcceso(body, ok) {
  try { const r = await api('acceso', { body }); if (ok) toast(ok); await cargaAcceso(); return r; } catch (e) { toast(e.message); }
}
$('#acceso').addEventListener('change', (e) => {
  if (!e.target.matches('[data-rol]')) return;
  const email = e.target.closest('.perfil').dataset.email;
  accionAcceso({ accion: 'cambiarRol', email, rol: e.target.value }, 'Perfil actualizado');
});
$('#acceso').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const card = b.closest('.perfil'), email = card.dataset.email, a = b.dataset.a;
  const nombre = card.querySelector('b').textContent;
  if (a === 'borrar' && !confirm(`¿Eliminar el perfil de ${nombre}? Ya no podrá entrar.`)) return;
  if (a === 'desactivar' && !confirm(`¿Quitar el acceso a ${nombre}? Se cerrará su sesión.`)) return;
  if (a === 'cancelar') return accionAcceso({ accion: 'cancelarInvitacion', token: card.dataset.token }, 'Invitación cancelada');
  if (a === 'verEnlace') { const inv = accesoDatos.invitaciones.find((x) => x.token === card.dataset.token); return muestraEnlace(inv); }
  if (a === 'restablecer') { const r = await accionAcceso({ accion: 'restablecer', email }); if (r) muestraEnlace(r); return; }
  accionAcceso({ accion: a, email }, { borrar: 'Perfil eliminado', desactivar: 'Acceso quitado', activar: 'Acceso devuelto' }[a]);
});
$('#bInvitar').onclick = () => { $('#fInv').reset(); $('#ivErr').textContent = ''; $('#dInv').showModal(); $('#ivN').focus(); };
$('#ivX').onclick = () => $('#dInv').close();
$('#fInv').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const r = await api('acceso', { body: { accion: 'invitar', nombre: $('#ivN').value, email: $('#ivE').value, rol: $('#ivR').value } });
    $('#dInv').close();
    muestraEnlace(r);
    cargaAcceso();
  } catch (x) { $('#ivErr').textContent = x.message; }
});
function muestraEnlace(inv) {
  const url = `${location.origin}${location.pathname}#/invitacion/${inv.token}`;
  const clave = inv.tipo === 'clave';
  const asunto = clave ? 'Tu nueva contraseña del inventario de Majumi' : 'Acceso al inventario de Majumi';
  const cuerpo = `Hola ${inv.nombre},\n\n${clave ? 'Para poner una contraseña nueva en el inventario de Majumi' : `${yo.nombre} te ha dado acceso al inventario de Majumi como ${ROL[inv.rol].toLowerCase()}. Para entrar`}, abre este enlace y elige tu contraseña:\n\n${url}\n\nEl enlace caduca en 7 días.\n\nMajumi`;
  $('#deT').textContent = clave ? 'Enlace para nueva contraseña' : 'Invitación lista';
  $('#deP').textContent = `Envía este enlace a ${inv.nombre} (${inv.email}). Con él ${clave ? 'pone una contraseña nueva' : 'crea su contraseña y entra'}. Caduca en 7 días.`;
  $('#deL').value = url;
  $('#deMail').href = `mailto:${encodeURIComponent(inv.email)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
  $('#deWa').href = `https://wa.me/?text=${encodeURIComponent(cuerpo)}`;
  $('#dEnlace').showModal();
}
$('#deX').onclick = () => $('#dEnlace').close();
$('#deCopiar').onclick = async () => {
  try { await navigator.clipboard.writeText($('#deL').value); } catch { $('#deL').select(); document.execCommand('copy'); }
  $('#deCopiar').textContent = 'Copiado';
  setTimeout(() => ($('#deCopiar').textContent = 'Copiar'), 1500);
};

/* ----- Mi cuenta ----- */
$('#yoBtn').onclick = (e) => { e.stopPropagation(); const m = $('#yoMenu'); m.hidden = !m.hidden; $('#yoBtn').setAttribute('aria-expanded', String(!m.hidden)); };
document.addEventListener('click', (e) => { if (!e.target.closest('.yo')) $('#yoMenu').hidden = true; });
$('#bSalir').onclick = () => salir();
$('#bClave').onclick = () => { $('#yoMenu').hidden = true; $('#fClave').reset(); $('#ckErr').textContent = ''; $('#dClave').showModal(); };
$('#ckX').onclick = () => $('#dClave').close();
$('#fClave').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const r = await api('acceso', { body: { accion: 'cambiarClave', actual: $('#ckA').value, nueva: $('#ckN').value } });
    token = r.token; localStorage.setItem(LS + '-token', token);
    $('#dClave').close();
    toast('Contraseña cambiada');
  } catch (x) { $('#ckErr').textContent = x.message; }
});

/* =================== Avisos =================== */
let tt;
function toast(txt, conDeshacer) {
  const el = $('#toast');
  el.querySelector('span').textContent = txt;
  el.querySelector('button').hidden = !conDeshacer || !puedeEditar();
  el.hidden = false;
  clearTimeout(tt);
  tt = setTimeout(() => (el.hidden = true), 5000);
}
$('#toast button').onclick = () => toast(deshaz());

/* =================== Cambios de otros dispositivos =================== */
async function refresca() {
  if (modo !== 'nube' || !yo || document.hidden || enCurso || document.activeElement?.matches('#lista input, dialog input')) return;
  try {
    const { doc: d } = await api('inventario', { method: 'GET' });
    if (JSON.stringify(d) !== JSON.stringify(doc)) { doc = d; pintar(); }
    estado('ok');
  } catch { /* se reintenta */ }
}
setInterval(refresca, 20000);
document.addEventListener('visibilitychange', refresca);

arranque();
