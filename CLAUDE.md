# Majumi · notas para Claude

## Colores y letra de Majumi (usar siempre)

| Nombre | Color | Uso |
|---|---|---|
| Mármol | `#121010` (degradado `#1d1816` → `#0c0a09`) | Cabeceras, portadas |
| Crema | `#f4ede3` | Fondo general |
| Papel | `#fbf7f1` | Tarjetas |
| Tinta | `#231a14` | Texto |
| Gris cálido | `#7a6a5c` | Texto secundario |
| Cobre | `#b5713f` | Botones, acentos |
| Cobre claro | `#d9a679` | Detalles sobre mármol |
| Cobre oscuro | `#8a4f27` | Enlaces, hover |
| Línea | `#e2d4c3` | Bordes |

Letra: **Cormorant Garamond** (títulos y cifras) + **Jost** (texto). Logo: `img/logo.png` (cobre claro, sobre oscuro) y `img/logo_dark.png` (sobre claro).

## Estructura

- Web estática en Netlify, rama `main`. Ver `README.md`.
- `/inventario/`: inventario de bebidas. Pantallas (rutas con #): inicio (bienvenida), inventario, valor, mico, acceso.
  - `inventario/app.js` (interfaz), `estilo.css`, `nucleo.js` (catálogo del PDF y cambios), `asistente.js` (Mico, el monito asistente, sin IA externa; avatar en `inventario/mico.svg`).
  - Servidor: `netlify/functions/inventario.mjs` y `acceso.mjs`, con `netlify/lib/acceso.mjs` (perfiles, sesiones, invitaciones). Datos en Netlify Blobs.
  - Proyecto Netlify propio: `inventario-majumi` (https://inventario-majumi.netlify.app), desplegado a mano con solo esa carpeta + `img/logo*.png`; la raíz redirige a `/inventario/`.
