# Eventos Majumi

Web de eventos de Majumi Beach. Es estática (HTML, CSS y JavaScript), sin build.

| Ruta | Para quién | Qué hace |
|---|---|---|
| `/` | Clientes | Presupuesto interactivo genérico: menús, extras, opcionales y PDF con sus datos |
| `/generador/` | Equipo de eventos | Generador de presupuestos a medida (menú cerrado o a la carta por momentos) con vista previa y PDF |
| `/admin/` | Equipo de eventos | Panel CRM: solicitudes de la web, calendario del año, estados y notas |
| `/inventario/` | Barra | Inventario de bebidas con entrada por perfiles: bienvenida, inventario por categorías desplegables, valor (dónde está el dinero), Majumito (asistente) y gestión de acceso |

## Configuración

- `config.js`: URL del script de Google Sheets (`window.MAJUMI_API`). Vacía = la web funciona pero no guarda solicitudes, el panel abre en modo demostración y el generador entra sin contraseña.
- `google-apps-script/Code.gs`: script para pegar en Extensiones > Apps Script de la hoja de Google. La contraseña del panel y del generador se pone ahí (`ADMIN_PASSWORD`), nunca en este repositorio.

## Netlify

Conectar el repositorio, rama `main`. Build command: vacío. Publish directory: `.` (ya viene en `netlify.toml`).

El inventario usa una función de Netlify (`/api/inventario`) que guarda los datos en Netlify Blobs: no hay que configurar nada, Netlify instala `@netlify/blobs` solo al ver `package.json`.
Acceso: la primera persona que entra crea la cuenta de administrador; desde «Gestión de acceso» invita al resto (enlace por correo o WhatsApp, caduca en 7 días). Perfiles: administrador, editor y lector. Contraseñas cifradas (scrypt) en Netlify Blobs (almacén `acceso`). Opcional: variable `AUTH_SECRET` para firmar las sesiones; si no existe se genera sola.
Sin la función (por ejemplo abriendo el HTML en local) el inventario funciona igual pero guarda solo en ese navegador.

## Datos

- Las solicitudes de clientes se guardan en la hoja de Google (pestaña `Solicitudes`).
- Los presupuestos del generador se guardan en el navegador de cada persona (Mis presupuestos).
- Precios, menús y catálogo están en el código de `index.html` y `generador/index.html`.
- Inventario: en Netlify Blobs (almacén `inventario`). El catálogo de partida, sacado del PDF de inventario, está en `inventario/nucleo.js`. Desde la web se descarga en Excel (CSV) y se imprime.
