# Instalar APB ERP para un cliente nuevo

Modelo actual: **una base de datos por cliente** (un proyecto de Supabase por negocio). Es simple y
aísla los datos, pero el plan gratuito de Supabase permite solo dos proyectos activos: con más
clientes hace falta el plan Pro de Supabase o pasar a una sola base compartida con los datos
separados por empresa (cambio grande, a decidir).

> Requisito previo: tener la estructura completa de la base en el repositorio
> (ver `lanzamiento.md`, punto 1). Hoy faltan las tablas principales.

## Pasos

1. **Proyecto**: crear un proyecto en Supabase (región `us-east-1` o la más cercana disponible).
2. **Estructura**: aplicar en orden todos los archivos de `supabase/migrations/`
   (`supabase link --project-ref REF` y luego `supabase db push`, o pegarlos en el SQL Editor).
3. **Función de usuarios**: desplegar `supabase/functions/admin-usuarios`
   (`supabase functions deploy admin-usuarios`).
4. **Primer usuario**: crear el usuario del dueño en Authentication y darle el rol de super admin
   en `perfiles`.
5. **Despliegue**: crear un proyecto de Vercel para el cliente (o un dominio por cliente) con
   `index.html` apuntando a la URL y la clave pública (`anon`) del proyecto nuevo, y actualizar la
   política de seguridad de contenido (CSP) de `vercel.json` con esa URL.
6. **Configuración**: entrar como dueño › Configuración: nombre, logo, variantes (talla,
   presentación o ninguna), tiendas y almacenes, y usuarios del equipo.
7. **Productos**: Productos › Importar › subir su Excel.
8. **Stock inicial**: registrar una orden de compra por almacén con las cantidades actuales.
9. **Prueba**: hacer una venta y un cierre de caja con el dueño antes de entregar.

Cuando la estructura completa esté en el repositorio, estos pasos se pueden reunir en un script.
