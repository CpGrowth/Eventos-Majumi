// Majumi · Inventario: guarda el inventario en Netlify Blobs.
// GET  /api/inventario            → { doc }
// POST /api/inventario  { ops }   → aplica los cambios sobre la última versión y devuelve { doc, hechos }
// Hace falta sesión (ver acceso.mjs). Los perfiles «lector» solo pueden ver.
import { getStore } from '@netlify/blobs';
import { inventarioInicial, aplicar } from '../../inventario/nucleo.js';
import { usuarioDe, json } from '../lib/acceso.mjs';

const KEY = 'actual';

export default async (req) => {
  const yo = await usuarioDe(req);
  if (!yo) return json({ error: 'sesion' }, 401);

  const store = getStore({ name: 'inventario', consistency: 'strong' });

  if (req.method === 'GET') {
    const doc = await store.get(KEY, { type: 'json' });
    return json({ doc: doc || inventarioInicial() });
  }
  if (req.method !== 'POST') return json({ error: 'método' }, 405);
  if (yo.rol === 'lector') return json({ error: 'Tu perfil es solo de lectura.' }, 403);

  let body;
  try { body = await req.json(); } catch { return json({ error: 'json' }, 400); }
  const ops = Array.isArray(body?.ops) ? body.ops.slice(0, 200) : [];

  for (let intento = 0; intento < 5; intento++) {
    const actual = await store.getWithMetadata(KEY, { type: 'json' });
    const base = actual?.data || inventarioInicial();
    const { doc, hechos, errores } = aplicar(base, ops, yo.nombre);
    const r = await store.setJSON(KEY, doc, actual?.etag ? { onlyIfMatch: actual.etag } : { onlyIfNew: true });
    if (r?.modified !== false) return json({ doc, hechos, errores });
  }
  return json({ error: 'ocupado' }, 409);
};

export const config = { path: '/api/inventario' };
