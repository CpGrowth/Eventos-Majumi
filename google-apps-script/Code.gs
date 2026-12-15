/**
 * Majumi · Solicitudes de presupuesto
 * Guarda las solicitudes de la web en esta hoja y alimenta el panel /admin.
 *
 * 1. Cambia la contraseña de abajo por la que queráis usar en el panel.
 * 2. Implementar > Nueva implementación > Aplicación web
 *    Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario
 * 3. Copia la URL que termina en /exec y pégala en config.js
 *
 * Si ya lo tenías implementado: pega este código, guarda, y en
 * Implementar > Gestionar implementaciones > lápiz > Versión: Nueva versión > Implementar.
 * Después recarga la hoja y usa el menú Majumi > Dar formato a las hojas.
 */
const ADMIN_PASSWORD = 'CAMBIA-ESTA-CLAVE';

/* ---------- Estructura (no cambies el orden de las columnas) ---------- */
const SHEET_NAME = 'Solicitudes';
const COLS = ['id', 'creado', 'actualizado', 'nombre', 'telefono', 'evento', 'fecha',
  'adultos', 'ninos', 'total', 'detalle', 'seleccion', 'comentario', 'pdf', 'estado', 'notas'];
const STANDS_SHEET = 'Stands';
const SCOLS = ['id', 'creado', 'actualizado', 'nombre', 'telefono', 'evento', 'fecha', 'stands', 'quesos', 'total'];
const ESTADOS = ['Nuevo', 'Contactado', 'Pendiente de cerrar', 'Confirmado', 'Descartado'];

/* ---------- Aspecto ---------- */
const LABELS = {
  id: 'ID', creado: 'Recibida', actualizado: 'Actualizada', nombre: 'Nombre', telefono: 'Teléfono',
  evento: 'Evento', fecha: 'Fecha del evento', adultos: 'Adultos', ninos: 'Niños', total: 'Total',
  detalle: 'Lo que ha elegido', seleccion: 'Selección (técnico)', comentario: 'Comentario del cliente',
  pdf: 'PDF', estado: 'Estado', notas: 'Notas internas', stands: 'Stands', quesos: 'Quesos elegidos'
};
const WIDTHS = {
  creado: 125, nombre: 170, telefono: 115, evento: 210, fecha: 120, adultos: 70, ninos: 60, total: 95,
  detalle: 340, comentario: 240, pdf: 55, estado: 160, notas: 280, stands: 220, quesos: 420
};
const HIDE = ['id', 'actualizado', 'seleccion'];
const FMT = {
  id: '@', creado: 'dd/mm/yyyy HH:mm', actualizado: 'dd/mm/yyyy HH:mm', telefono: '@', fecha: 'ddd dd/mm/yyyy',
  adultos: '0', ninos: '0', total: '#,##0 "€"'
};
const COLOR = { ink: '#231a14', mar: '#121010', cream: '#f4ede3', paper: '#fbf7f1', copper: '#b5713f', line: '#e2d4c3' };
const ESTADO_COLOR = {
  'Nuevo': ['#f4e3d3', '#8a4f27'], 'Contactado': ['#dfe7ee', '#3f5f76'], 'Pendiente de cerrar': ['#f7ead0', '#8a6116'],
  'Confirmado': ['#dcebdf', '#2f5c39'], 'Descartado': ['#ecebea', '#7d756f']
};
const FONT = 'Jost';

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Majumi').addItem('Dar formato a las hojas', 'darFormato').addToUi();
}

/* ---------- Hojas ---------- */
function getSheet_(name, cols) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    styleSheet_(sh, cols);
    removeDefaultSheet_();
  }
  return sh;
}
const sheet_ = () => getSheet_(SHEET_NAME, COLS);
const standsSheet_ = () => getSheet_(STANDS_SHEET, SCOLS);

function removeDefaultSheet_() {
  const ss = SpreadsheetApp.getActive();
  ['Hoja 1', 'Hoja1', 'Sheet1'].forEach(n => {
    const s = ss.getSheetByName(n);
    if (s && ss.getSheets().length > 1 && s.getLastRow() === 0) ss.deleteSheet(s);
  });
}

function styleSheet_(sh, cols) {
  const n = cols.length;
  const maxR = Math.max(sh.getMaxRows(), 500);
  if (sh.getMaxRows() < maxR) sh.insertRowsAfter(sh.getMaxRows(), maxR - sh.getMaxRows());
  if (sh.getMaxColumns() > n) sh.deleteColumns(n + 1, sh.getMaxColumns() - n);
  sh.setHiddenGridlines(true);

  // Cabecera
  const head = sh.getRange(1, 1, 1, n);
  head.setValues([cols.map(k => LABELS[k] || k)])
    .setBackground(COLOR.mar).setFontColor(COLOR.cream).setFontFamily(FONT).setFontSize(10).setFontWeight('bold')
    .setVerticalAlignment('middle').setHorizontalAlignment('left').setWrap(false);
  sh.setRowHeight(1, 38);
  sh.setFrozenRows(1);
  sh.setFrozenColumns(Math.max(1, cols.indexOf('nombre') + 1));

  // Cuerpo
  const body = sh.getRange(2, 1, maxR - 1, n);
  body.setFontFamily(FONT).setFontSize(10).setFontColor(COLOR.ink).setVerticalAlignment('middle')
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
  sh.setRowHeightsForced(2, maxR - 1, 30);
  cols.forEach((k, i) => {
    const col = sh.getRange(2, i + 1, maxR - 1, 1);
    if (FMT[k]) col.setNumberFormat(FMT[k]);
    if (['adultos', 'ninos', 'pdf'].indexOf(k) >= 0) col.setHorizontalAlignment('center');
    if (k === 'total') col.setHorizontalAlignment('right').setFontWeight('bold');
    if (k === 'nombre') col.setFontWeight('bold');
    if (WIDTHS[k]) sh.setColumnWidth(i + 1, WIDTHS[k]);
    if (HIDE.indexOf(k) >= 0) sh.hideColumns(i + 1); else sh.showColumns(i + 1);
  });

  // Filas alternas en crema
  sh.getBandings().forEach(b => b.remove());
  const band = sh.getRange(1, 1, maxR, n).applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false);
  band.setHeaderRowColor(COLOR.mar).setFirstRowColor(COLOR.paper).setSecondRowColor(COLOR.cream);

  // Estado: desplegable y colores
  const ei = cols.indexOf('estado');
  const rules = sh.getConditionalFormatRules().filter(r => false);
  if (ei >= 0) {
    const er = sh.getRange(2, ei + 1, maxR - 1, 1);
    er.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(ESTADOS, true).setAllowInvalid(false).build())
      .setHorizontalAlignment('center').setFontWeight('bold');
    ESTADOS.forEach(s => rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(s)
      .setBackground(ESTADO_COLOR[s][0]).setFontColor(ESTADO_COLOR[s][1]).setRanges([er]).build()));
  }
  // PDF descargado en cobre
  const pi = cols.indexOf('pdf');
  if (pi >= 0) rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('sí').setFontColor(COLOR.copper)
    .setRanges([sh.getRange(2, pi + 1, maxR - 1, 1)]).build());
  sh.setConditionalFormatRules(rules);
  sh.setTabColor(COLOR.copper);
}

/* Convierte filas antiguas guardadas como texto y aplica el formato. Menú Majumi. */
function darFormato() {
  [[SHEET_NAME, COLS], [STANDS_SHEET, SCOLS]].forEach(([name, cols]) => {
    const sh = getSheet_(name, cols);
    const last = sh.getLastRow();
    if (last > 1) {
      const rg = sh.getRange(2, 1, last - 1, cols.length);
      const vals = rg.getValues().map(r => r.map((v, i) => typed_(cols[i], v)));
      rg.setNumberFormats(vals.map(() => cols.map(k => FMT[k] || 'General')));
      rg.setValues(vals);
    }
    styleSheet_(sh, cols);
  });
  removeDefaultSheet_();
  try { SpreadsheetApp.getActive().toast('Formato aplicado', 'Majumi', 4); } catch (e) {}
}

/* ---------- Valores ---------- */
function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function str_(v, max) { return String(v == null ? '' : v).slice(0, max || 500); }
function dateOnly_(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s));
  return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : s;
}
function typed_(k, v) {
  if (v === '' || v == null) return '';
  if (k === 'creado' || k === 'actualizado') return v instanceof Date ? v : (isNaN(Date.parse(v)) ? v : new Date(v));
  if (k === 'fecha') return v instanceof Date ? v : dateOnly_(v);
  if (k === 'adultos' || k === 'ninos' || k === 'total') return Number(v) || 0;
  return v;
}
function cell_(v, k) {
  if (v instanceof Date) {
    if (k === 'fecha') return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    return v.toISOString();
  }
  return v;
}
function writeRow_(sh, rowNum, cols, row) {
  const rg = sh.getRange(rowNum, 1, 1, cols.length);
  rg.setNumberFormats([cols.map(k => FMT[k] || 'General')]);
  rg.setValues([row]);
}
function readAll_(sh, cols) {
  return sh.getDataRange().getValues().slice(1).filter(v => v[0]).map(v => {
    const o = {};
    cols.forEach((k, i) => { o[k] = cell_(v[i], k); });
    ['adultos', 'ninos', 'total'].forEach(k => { if (k in o) o[k] = Number(o[k]) || 0; });
    return o;
  });
}

function doGet() { return out_({ ok: true, servicio: 'Majumi presupuestos' }); }

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const sh = sheet_();
    const values = sh.getDataRange().getValues();
    const rowOf = id => {
      for (let i = 1; i < values.length; i++) if (String(values[i][0]) === String(id)) return i + 1;
      return 0;
    };

    // Solicitud enviada desde la web pública
    if (body.action === 'lead') {
      const L = body.lead || {};
      if (!L.id || !L.nombre || !L.telefono) return out_({ ok: false, error: 'datos' });
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(L.fecha))) return out_({ ok: false, error: 'fecha' });
      const now = new Date();
      const r = rowOf(L.id);
      const prev = r ? values[r - 1] : null;
      const row = [
        str_(L.id, 40), prev && prev[1] ? typed_('creado', prev[1]) : now, now,
        str_(L.nombre, 120), str_(L.telefono, 40), str_(L.evento, 120), dateOnly_(L.fecha),
        Number(L.adultos) || 0, Number(L.ninos) || 0, Number(L.total) || 0,
        str_(L.detalle, 5000), str_(L.seleccion, 5000), str_(L.comentario, 1000),
        (prev && String(prev[13]) === 'sí') || L.pdf ? 'sí' : 'no',
        prev ? prev[14] || 'Nuevo' : 'Nuevo', prev ? prev[15] || '' : ''
      ];
      writeRow_(sh, r || sh.getLastRow() + 1, COLS, row);
      return out_({ ok: true });
    }

    // Selección de stand guardada desde la web pública
    if (body.action === 'stand') {
      const St = body.stand || {};
      if (!St.id || !St.nombre) return out_({ ok: false, error: 'datos' });
      const sh2 = standsSheet_();
      const v2 = sh2.getDataRange().getValues();
      let r2 = 0;
      for (let i = 1; i < v2.length; i++) if (String(v2[i][0]) === String(St.id)) { r2 = i + 1; break; }
      const now2 = new Date();
      const row2 = [str_(St.id, 40), r2 && v2[r2 - 1][1] ? typed_('creado', v2[r2 - 1][1]) : now2, now2,
        str_(St.nombre, 120), str_(St.telefono, 40), str_(St.evento, 120), St.fecha ? dateOnly_(St.fecha) : '',
        str_(St.stands, 300), str_(St.quesos, 600), Number(St.total) || 0];
      writeRow_(sh2, r2 || sh2.getLastRow() + 1, SCOLS, row2);
      return out_({ ok: true });
    }

    // A partir de aquí, solo el panel de administración
    if (String(body.password) !== ADMIN_PASSWORD) return out_({ ok: false, error: 'auth' });

    if (body.action === 'login') return out_({ ok: true });

    if (body.action === 'list') {
      return out_({ ok: true, leads: readAll_(sh, COLS), stands: readAll_(standsSheet_(), SCOLS) });
    }

    if (body.action === 'update') {
      const r = rowOf(body.id);
      if (!r) return out_({ ok: false, error: 'no-existe' });
      if (body.estado != null) {
        if (ESTADOS.indexOf(body.estado) < 0) return out_({ ok: false, error: 'estado' });
        sh.getRange(r, COLS.indexOf('estado') + 1).setValue(body.estado);
      }
      if (body.notas != null) sh.getRange(r, COLS.indexOf('notas') + 1).setValue(str_(body.notas, 5000));
      if (body.fecha != null && /^\d{4}-\d{2}-\d{2}$/.test(body.fecha)) {
        sh.getRange(r, COLS.indexOf('fecha') + 1).setNumberFormat(FMT.fecha).setValue(dateOnly_(body.fecha));
      }
      sh.getRange(r, COLS.indexOf('actualizado') + 1).setNumberFormat(FMT.actualizado).setValue(new Date());
      return out_({ ok: true });
    }

    return out_({ ok: false, error: 'accion' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
