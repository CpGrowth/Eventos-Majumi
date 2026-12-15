/**
 * Majumi · Solicitudes de presupuesto
 * Guarda las solicitudes de la web en esta hoja y alimenta el panel /admin.
 *
 * 1. Cambia la contraseña de abajo por la que queráis usar en el panel.
 * 2. Implementar > Nueva implementación > Aplicación web
 *    Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario
 * 3. Copia la URL que termina en /exec y pégala en config.js
 */
const ADMIN_PASSWORD = 'CAMBIA-ESTA-CLAVE';

const SHEET_NAME = 'Solicitudes';
const COLS = ['id', 'creado', 'actualizado', 'nombre', 'telefono', 'evento', 'fecha',
  'adultos', 'ninos', 'total', 'detalle', 'seleccion', 'comentario', 'pdf', 'estado', 'notas'];
const STANDS_SHEET = 'Stands';
const SCOLS = ['id', 'creado', 'actualizado', 'nombre', 'telefono', 'evento', 'fecha', 'stands', 'quesos', 'total'];
function standsSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(STANDS_SHEET);
  if (!sh) {
    sh = ss.insertSheet(STANDS_SHEET);
    sh.getRange(1, 1, 1, SCOLS.length).setValues([SCOLS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
const ESTADOS = ['Nuevo', 'Contactado', 'Pendiente de cerrar', 'Confirmado', 'Descartado'];

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.getRange(1, 1, 1, COLS.length).setValues([COLS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function str_(v, max) {
  return String(v == null ? '' : v).slice(0, max || 500);
}

function cell_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return v;
}

function doGet() {
  return out_({ ok: true, servicio: 'Majumi presupuestos' });
}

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
      const now = new Date().toISOString();
      const r = rowOf(L.id);
      const prev = r ? values[r - 1] : null;
      const row = [
        str_(L.id, 40),
        prev ? cell_(prev[1]) : now,
        now,
        str_(L.nombre, 120),
        str_(L.telefono, 40),
        str_(L.evento, 120),
        str_(L.fecha, 10),
        Number(L.adultos) || 0,
        Number(L.ninos) || 0,
        Number(L.total) || 0,
        str_(L.detalle, 5000),
        str_(L.seleccion, 5000),
        str_(L.comentario, 1000),
        (prev && String(prev[13]) === 'sí') || L.pdf ? 'sí' : 'no',
        prev ? prev[14] || 'Nuevo' : 'Nuevo',
        prev ? prev[15] || '' : ''
      ];
      const target = r || sh.getLastRow() + 1;
      const range = sh.getRange(target, 1, 1, COLS.length);
      range.setNumberFormat('@');
      range.setValues([row.map(String)]);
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
      const now2 = new Date().toISOString();
      const row2 = [str_(St.id, 40), r2 ? cell_(v2[r2 - 1][1]) : now2, now2, str_(St.nombre, 120), str_(St.telefono, 40),
        str_(St.evento, 120), str_(St.fecha, 10), str_(St.stands, 300), str_(St.quesos, 600), Number(St.total) || 0];
      const rg = sh2.getRange(r2 || sh2.getLastRow() + 1, 1, 1, SCOLS.length);
      rg.setNumberFormat('@'); rg.setValues([row2.map(String)]);
      return out_({ ok: true });
    }

    // A partir de aquí, solo el panel de administración
    if (String(body.password) !== ADMIN_PASSWORD) return out_({ ok: false, error: 'auth' });

    if (body.action === 'list') {
      const leads = values.slice(1).filter(v => v[0]).map(v => {
        const o = {};
        COLS.forEach((k, i) => { o[k] = cell_(v[i]); });
        o.adultos = Number(o.adultos) || 0;
        o.ninos = Number(o.ninos) || 0;
        o.total = Number(o.total) || 0;
        return o;
      });
      const sv = standsSheet_().getDataRange().getValues();
      const stands = sv.slice(1).filter(v => v[0]).map(v => {
        const o = {};
        SCOLS.forEach((k, i) => { o[k] = cell_(v[i]); });
        o.total = Number(o.total) || 0;
        return o;
      });
      return out_({ ok: true, leads, stands });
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
        sh.getRange(r, COLS.indexOf('fecha') + 1).setNumberFormat('@').setValue(body.fecha);
      }
      sh.getRange(r, COLS.indexOf('actualizado') + 1).setNumberFormat('@').setValue(new Date().toISOString());
      return out_({ ok: true });
    }

    if (body.action === 'login') return out_({ ok: true });

    return out_({ ok: false, error: 'accion' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
