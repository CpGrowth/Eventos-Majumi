# Eventos Majumi

Web de eventos de Majumi Beach. Es estática (HTML, CSS y JavaScript), sin build.

| Ruta | Para quién | Qué hace |
|---|---|---|
| `/` | Clientes | Presupuesto interactivo genérico: menús, extras, opcionales y PDF con sus datos |
| `/generador/` | Equipo de eventos | Generador de presupuestos a medida (menú cerrado o a la carta por momentos) con vista previa y PDF. Botón **Crear contrato**: pide zona, horario y datos del cliente y descarga el contrato rellenado con el presupuesto |
| `/admin/` | Equipo de eventos | Panel CRM: solicitudes de la web, calendario del año, estados y notas |

## Configuración

- `config.js`: URL del script de Google Sheets (`window.MAJUMI_API`). Vacía = la web funciona pero no guarda solicitudes, el panel abre en modo demostración y el generador entra sin contraseña.
- `google-apps-script/Code.gs`: script para pegar en Extensiones > Apps Script de la hoja de Google. La contraseña del panel y del generador se pone ahí (`ADMIN_PASSWORD`), nunca en este repositorio.

## Netlify

Conectar el repositorio, rama `main`. Build command: vacío. Publish directory: `.` (ya viene en `netlify.toml`).

## Datos

- Las solicitudes de clientes se guardan en la hoja de Google (pestaña `Solicitudes`).
- Los presupuestos del generador se guardan en el navegador de cada persona (Mis presupuestos).
- Precios, menús y catálogo están en el código de `index.html` y `generador/index.html`.

## Contrato

- `contrato/Contrato_eventos_Majumi_Beach_Club.pdf`: contrato modelo con campos rellenables. El generador lo rellena en el navegador (pdf-lib) y lo deja editable para que el cliente complete sus datos y firme.
- `contrato/build_contrato.py`: script que crea ese PDF (reportlab). Si se cambia el texto, hay que volver a generarlo; los nombres de los campos los usa `generador/index.html`.
- Pagos: 50 % de señal y 50 % hasta 30 días naturales antes del evento; si faltan menos de 30 días, 100 % al reservar. El concepto de la transferencia es `EVENTO` + nombre y apellidos.
