// Majumi · Inventario: perfiles, contraseñas, invitaciones y sesiones (Netlify Blobs).
import { getStore } from '@netlify/blobs';
import crypto from 'node:crypto';

export const ROLES = ['admin', 'editor', 'lector'];
const DIAS_SESION = 30;
const DIAS_INVITACION = 7;

let _store = null;
export const store = () => (_store ||= getStore({ name: 'acceso', consistency: 'strong' }));

export const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});

export async function leer(key, def) {
  const v = await store().get(key, { type: 'json' });
  return v ?? structuredClone(def);
}

// Lee, cambia y guarda solo si nadie ha escrito entre medias (si no, reintenta)
export async function modificar(key, def, fn) {
  for (let i = 0; i < 6; i++) {
    const cur = await store().getWithMetadata(key, { type: 'json' });
    const data = cur?.data ?? structuredClone(def);
    const out = await fn(data);
    if (out === false) return data;
    const r = await store().setJSON(key, data, cur?.etag ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
    if (r?.modified !== false) return data;
  }
  throw new Error('ocupado');
}

async function secreto() {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  let s = await store().get('secreto');
  if (!s) {
    await store().set('secreto', crypto.randomBytes(32).toString('hex'), { onlyIfNew: true });
    s = await store().get('secreto');
  }
  return s;
}

const b64 = (x) => Buffer.from(x).toString('base64url');
export const aleatorio = (n = 24) => crypto.randomBytes(n).toString('base64url');

export function hash(password, salt = crypto.randomBytes(16).toString('hex')) {
  const h = crypto.scryptSync(String(password), salt, 32).toString('hex');
  return { salt, hash: h };
}
export function compruebaClave(password, u) {
  if (!u?.hash) return false;
  const h = crypto.scryptSync(String(password), u.salt, 32);
  const g = Buffer.from(u.hash, 'hex');
  return h.length === g.length && crypto.timingSafeEqual(h, g);
}

export async function firmar(u) {
  const payload = b64(JSON.stringify({ e: u.email, v: u.ver || 0, x: Date.now() + DIAS_SESION * 864e5 }));
  const sig = crypto.createHmac('sha256', await secreto()).update(payload).digest('base64url');
  return payload + '.' + sig;
}

async function leeToken(token) {
  const [payload, sig] = String(token || '').split('.');
  if (!payload || !sig) return null;
  const ok = crypto.createHmac('sha256', await secreto()).update(payload).digest('base64url');
  if (ok.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(ok), Buffer.from(sig))) return null;
  try {
    const p = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return p.x > Date.now() ? p : null;
  } catch { return null; }
}

export const publico = (u) => ({ email: u.email, nombre: u.nombre, rol: u.rol, activo: u.activo !== false, creado: u.creado, ultimo: u.ultimo || null });

// Usuario de la petición (cabecera Authorization: Bearer …) o null
export async function usuarioDe(req) {
  const t = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const p = await leeToken(t);
  if (!p) return null;
  const usuarios = await leer('usuarios', {});
  const u = usuarios[p.e];
  if (!u || u.activo === false || (u.ver || 0) !== p.v) return null;
  return u;
}

export const correo = (e) => String(e || '').trim().toLowerCase();
export const correoValido = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
export const DIAS = { invitacion: DIAS_INVITACION };
