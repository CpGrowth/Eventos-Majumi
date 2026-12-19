// Majumi · Inventario: gestión de acceso.  POST /api/acceso  { accion, ... }
import {
  ROLES, json, leer, modificar, hash, compruebaClave, firmar, usuarioDe, publico, correo, correoValido, aleatorio, DIAS
} from '../lib/acceso.mjs';

const espera = () => new Promise((r) => setTimeout(r, 400 + Math.random() * 300));
const claveValida = (c) => typeof c === 'string' && c.length >= 6;

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);
  let b;
  try { b = await req.json(); } catch { return json({ error: 'Petición no válida' }, 400); }
  const accion = b?.accion;

  try {
    // ---------- Sin sesión ----------
    if (accion === 'estado') {
      const usuarios = await leer('usuarios', {});
      return json({ hayUsuarios: Object.keys(usuarios).length > 0 });
    }

    if (accion === 'crearAdmin') {
      const email = correo(b.email), nombre = String(b.nombre || '').trim().slice(0, 60);
      if (!nombre || !correoValido(email) || !claveValida(b.password)) return json({ error: 'Rellena nombre, correo y una contraseña de 6 caracteres o más.' }, 400);
      let creado = null;
      await modificar('usuarios', {}, (us) => {
        if (Object.keys(us).length) return false;
        creado = us[email] = { email, nombre, rol: 'admin', ...hash(b.password), ver: 0, activo: true, creado: new Date().toISOString() };
      });
      if (!creado) return json({ error: 'Ya hay un administrador. Entra con tu correo y contraseña.' }, 409);
      return json({ token: await firmar(creado), usuario: publico(creado) });
    }

    if (accion === 'login') {
      const email = correo(b.email);
      const usuarios = await leer('usuarios', {});
      const u = usuarios[email];
      if (!u || u.activo === false || !compruebaClave(b.password, u)) { await espera(); return json({ error: 'Correo o contraseña incorrectos.' }, 401); }
      await modificar('usuarios', {}, (us) => { if (!us[email]) return false; us[email].ultimo = new Date().toISOString(); });
      return json({ token: await firmar(u), usuario: publico(u) });
    }

    if (accion === 'verInvitacion' || accion === 'aceptar') {
      const invs = await leer('invitaciones', {});
      const inv = invs[b.token];
      if (!inv || inv.expira < Date.now()) return json({ error: 'Este enlace ya no es válido. Pide uno nuevo a quien te invitó.' }, 404);
      if (accion === 'verInvitacion') return json({ email: inv.email, nombre: inv.nombre, tipo: inv.tipo });
      if (!claveValida(b.password)) return json({ error: 'La contraseña necesita 6 caracteres o más.' }, 400);
      let u = null;
      await modificar('usuarios', {}, (us) => {
        const prev = us[inv.email];
        u = us[inv.email] = {
          ...(prev || { email: inv.email, nombre: inv.nombre, rol: inv.rol, creado: new Date().toISOString() }),
          ...hash(b.password), ver: (prev?.ver || 0) + 1, activo: true, ultimo: new Date().toISOString()
        };
        if (!prev && inv.rol) u.rol = inv.rol;
      });
      await modificar('invitaciones', {}, (is) => { delete is[b.token]; });
      return json({ token: await firmar(u), usuario: publico(u) });
    }

    // ---------- Con sesión ----------
    const yo = await usuarioDe(req);
    if (!yo) return json({ error: 'sesion' }, 401);

    if (accion === 'yo') return json({ usuario: publico(yo) });

    if (accion === 'cambiarClave') {
      if (!compruebaClave(b.actual, yo)) { await espera(); return json({ error: 'La contraseña actual no es correcta.' }, 400); }
      if (!claveValida(b.nueva)) return json({ error: 'La nueva contraseña necesita 6 caracteres o más.' }, 400);
      let u;
      await modificar('usuarios', {}, (us) => { u = us[yo.email] = { ...us[yo.email], ...hash(b.nueva), ver: (us[yo.email].ver || 0) + 1 }; });
      return json({ token: await firmar(u), usuario: publico(u) });
    }

    // ---------- Solo administradores ----------
    if (yo.rol !== 'admin') return json({ error: 'Solo un administrador puede hacer esto.' }, 403);

    if (accion === 'lista') {
      const [us, is] = await Promise.all([leer('usuarios', {}), leer('invitaciones', {})]);
      const ahora = Date.now();
      return json({
        usuarios: Object.values(us).map(publico).sort((a, b) => a.nombre.localeCompare(b.nombre)),
        invitaciones: Object.entries(is).filter(([, i]) => i.expira > ahora)
          .map(([token, i]) => ({ token, email: i.email, nombre: i.nombre, rol: i.rol, tipo: i.tipo, expira: i.expira, por: i.por }))
      });
    }

    if (accion === 'invitar' || accion === 'restablecer') {
      const email = correo(b.email);
      const us = await leer('usuarios', {});
      let datos;
      if (accion === 'invitar') {
        const nombre = String(b.nombre || '').trim().slice(0, 60);
        if (!nombre || !correoValido(email) || !ROLES.includes(b.rol)) return json({ error: 'Pon nombre, un correo válido y el tipo de perfil.' }, 400);
        if (us[email]) return json({ error: 'Ese correo ya tiene perfil. Si ha olvidado la contraseña, usa «Nueva contraseña».' }, 409);
        datos = { email, nombre, rol: b.rol, tipo: 'alta' };
      } else {
        if (!us[email]) return json({ error: 'No existe ese perfil.' }, 404);
        datos = { email, nombre: us[email].nombre, rol: us[email].rol, tipo: 'clave' };
      }
      const token = aleatorio();
      await modificar('invitaciones', {}, (is) => {
        for (const [k, v] of Object.entries(is)) if (v.email === email || v.expira < Date.now()) delete is[k];
        is[token] = { ...datos, creada: Date.now(), expira: Date.now() + DIAS.invitacion * 864e5, por: yo.nombre };
      });
      return json({ token, ...datos, dias: DIAS.invitacion });
    }

    if (accion === 'cancelarInvitacion') {
      await modificar('invitaciones', {}, (is) => { delete is[b.token]; });
      return json({ ok: true });
    }

    if (['cambiarRol', 'activar', 'desactivar', 'borrar'].includes(accion)) {
      const email = correo(b.email);
      if (email === yo.email) return json({ error: 'No puedes cambiar tu propio perfil desde aquí.' }, 400);
      if (accion === 'cambiarRol' && !ROLES.includes(b.rol)) return json({ error: 'Tipo de perfil no válido.' }, 400);
      let ok = false;
      await modificar('usuarios', {}, (us) => {
        const u = us[email];
        if (!u) return false;
        ok = true;
        if (accion === 'cambiarRol') u.rol = b.rol;
        if (accion === 'activar') u.activo = true;
        if (accion === 'desactivar') { u.activo = false; u.ver = (u.ver || 0) + 1; }
        if (accion === 'borrar') delete us[email];
      });
      return ok ? json({ ok: true }) : json({ error: 'No existe ese perfil.' }, 404);
    }

    return json({ error: 'Acción desconocida' }, 400);
  } catch (e) {
    return json({ error: e.message === 'ocupado' ? 'Hay mucho movimiento, vuelve a intentarlo.' : 'Error del servidor' }, 500);
  }
};

export const config = { path: '/api/acceso' };
