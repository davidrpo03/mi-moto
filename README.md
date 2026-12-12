# Mi moto

App web instalable (PWA) para llevar el control de tu moto: mantenimiento, documentos, gasolina y costos.
Funciona sin internet y **guarda los datos solo en tu celular** (nada se sube a ningún servidor).

**Enlace para instalar:** https://davidrpo03.github.io/mi-moto/

## Instalar en iPhone
1. Abre el enlace en **Safari**.
2. Toca **Compartir** (el cuadro con la flecha) → **Agregar a pantalla de inicio**.
3. Deja activado **Abrir como app web** y toca **Agregar**.

## Instalar en Android
1. Abre el enlace en **Chrome**.
2. Menú (⋮) → **Instalar app** (o **Agregar a la pantalla principal**).

## Respaldo
- **Ajustes → Exportar respaldo**: crea un archivo `.json` y abre el menú de compartir (WhatsApp, Archivos, correo).
- **Ajustes → Restaurar desde archivo**: en otro celular, elige ese archivo. Se agrega todo sin borrar lo que ya tengas.
- Cada domingo la app te recuerda hacer el respaldo (se puede apagar en Ajustes).
- **Exportar historial (CSV)** sirve para abrir tus registros en Excel o Google Sheets.

## Compartir con amigos
Envía el enlace (o usa **Ajustes → Compartir la app**). Cada persona configura su propia moto al abrirla:
los datos de cada uno viven solo en su celular y nadie ve los de otro.

## Para desarrolladores
- HTML, CSS y JavaScript sin dependencias. Fuentes Geist incluidas en `fonts/` (licencia SIL OFL).
- Service worker con red primero y caché de respaldo (`sw.js`). **En cada actualización sube `VERSION` en `sw.js`.**
- Datos en `localStorage` con esquema versionado (`js/store.js`); las migraciones nunca borran datos.
- Pruebas de cálculos: `node tests/calc.test.js`.
