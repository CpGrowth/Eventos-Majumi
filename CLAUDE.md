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
- `/inventario/`: inventario de bebidas con asistente. Datos en Netlify Blobs vía `netlify/functions/inventario.mjs`; catálogo inicial y lógica en `inventario/nucleo.js`; el asistente (sin IA externa) en `inventario/asistente.js`.
