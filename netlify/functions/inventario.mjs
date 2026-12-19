// Majumi · Inventario: guarda el inventario en Netlify Blobs.
// GET  /api/inventario            → { doc }
// POST /api/inventario  { ops }   → aplica los cambios sobre la última versión y devuelve { doc, hechos }
// Si en Netlify existe la variable INVENTARIO_PIN, hay que mandarla en la cabecera x-pin.
import { getStore } from '@netlify/blobs';
import { inventarioInicial, aplicar } from '../../inventario/nucleo.js';

const KEY = 'actual';
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});

export default async (req) => {
  const pin = process.env.INVENTARIO_PIN;
  if (pin && req.headers.get('x-pin') !== pin) return json({ error: 'pin' }, 401);

  const store = getStore({ name: 'inventario', consistency: 'strong' });

  if (req.method === 'GET') {
    const doc = await store.get(KEY, { type: 'json' });
    return json({ doc: doc || inventarioInicial() });
  }

  if (req.method !== 'POST') return json({ error: 'método' }, 405);

  let body;
  try { body = await req.json(); } catch { return json({ error: 'json' }, 400); }
  const ops = Array.isArray(body?.ops) ? body.ops.slice(0, 200) : [];
  const quien = String(body?.quien || '').slice(0, 40);

  // Lee, aplica y guarda solo si nadie ha escrito entre medias; si no, reintenta.
  for (let intento = 0; intento < 5; intento++) {
    const actual = await store.getWithMetadata(KEY, { type: 'json' });
    const base = actual?.data || inventarioInicial();
    const { doc, hechos, errores } = aplicar(base, ops, quien);
    const opts = actual?.etag ? { onlyIfMatch: actual.etag } : { onlyIfNew: true };
    const r = await store.setJSON(KEY, doc, opts);
    if (r?.modified !== false) return json({ doc, hechos, errores });
  }
  return json({ error: 'ocupado' }, 409);
};

export const config = { path: '/api/inventario' };
