# Lanzamiento: pendientes antes del primer cliente

Ordenados por urgencia. Revisado el 25 de diciembre de 2026.

## 1. Respaldar la base de datos (urgente)

El repositorio **no tiene la estructura completa de la base**. En `supabase/migrations/` solo están
los cambios desde octubre de 2026 (fotos de perfil, áreas, opciones de empresa, cajas, variantes,
precios y códigos de barras). Las tablas principales (`productos`, `ventas`, `inventario`,
`almacenes`, `perfiles`…), sus reglas de seguridad (RLS) y sus funciones solo existen dentro del
proyecto Supabase `yeneobadnttqwbjmvajd`, que está **pausado** (estado `INACTIVE`).

Supabase permite restaurar un proyecto gratuito pausado solo durante un tiempo limitado (confírmalo
en el panel); después queda únicamente la descarga del respaldo. Si se pierde, habría que rehacer
la base a mano.

Qué hacer (elige una):

- **Descargar el respaldo** desde el panel de Supabase: proyecto `element-first` › Database ›
  Backups (en proyectos pausados aparece la opción de descarga).
- **Restaurarlo un momento**: pausa tu otro proyecto gratuito (el límite es de 2 activos),
  restaura este, y pídele a Claude que guarde la estructura completa en
  `supabase/migrations/00000000000000_base.sql`. Después puedes volver a pausarlo.

Con la estructura en el repositorio, instalar a cada cliente nuevo queda en minutos
(ver `instalar-cliente.md`).

Después de guardar la estructura, aplica en orden las migraciones pendientes:
`20261224120000_empresa_variantes.sql`, `20261225090000_productos_precios_barras.sql`,
`20261226100000_costos_historicos.sql` (costo histórico por venta y unidades por presentación) y
`20261226110000_traslados.sql` (traslados entre almacén y tiendas). Luego actualiza
`resumen_ventas` y `resumen_productos` para que calculen el costo con
`coalesce(vi.costo_unitario, p.costo * unidades)`. Hasta entonces, la app funciona con el costo
actual del producto y el botón «Trasladar» avisa que falta la migración.

## 2. Activar la analítica de visitas

Vercel › proyecto `element-first-app` › Analytics › Enable. La portada ya trae el script; hasta
activarla, el navegador muestra un error 404 en la consola, que el visitante no ve.

## 3. Dominio propio

Disponibles al 25/12/2026 (precio por año en Vercel, en dólares):

| Dominio | Compra | Renovación |
|---|---|---|
| apberp.com | 11.90 | 11.90 |
| apbcode.com | 11.90 | 11.90 |
| apberp.app | 9.99 | 15.00 |

Los `.pe` y `.com.pe` no se venden en Vercel: se compran en un registrador peruano (punto.pe) y se
apuntan a Vercel con un registro DNS. Después de comprar:

1. Vercel › `element-first-app` › Settings › Domains › agregar el dominio.
2. Cambiar `og:image` en `inicio.html` al dominio nuevo.
3. Opcional: correo con el dominio (Google Workspace o Zoho Mail) para reemplazar el de Gmail.

## 4. Precios de los planes

Los planes Tienda, Negocio y Empresa están en la portada con «A cotizar». Para mostrar precios,
llena `APB_PRECIOS` en `inicio.html` (soles al mes, por ejemplo `{ tienda: "89", negocio: "149",
empresa: "" }`). Los límites de cada plan (tiendas y usuarios) son una propuesta: cámbialos en la
sección `#precio` si no te convienen. El sistema no los hace cumplir.

## 5. Términos y privacidad

`terminos.html` y `privacidad.html` son una base escrita según la Ley N.° 29733. Antes de firmar
con un cliente, que los revise un abogado y agrega tu razón social, RUC y domicilio. Si guardas
datos personales de clientes de tus clientes, evalúa inscribir el banco de datos ante la Autoridad
Nacional de Protección de Datos Personales.

## 6. Facturación electrónica

Ver `sunat.md`.
