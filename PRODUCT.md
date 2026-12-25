# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

APB ERP es un ERP web que APBCode ofrece a negocios de cualquier rubro (tiendas de ropa, bodegas y minimarkets, ferreterías, farmacias, distribuidoras). Cada cliente tiene su propia instalación con su nombre y logo. La app la usan cuatro grupos, cada uno en su contexto:

- **Dueño y gerencia**, sobre todo desde el celular durante el día: revisan ventas, margen, stock y alertas.
- **Vendedores en tienda**, en celular o tablet con el cliente al frente: registran pedidos rápido y consultan el stock disponible en su tienda.
- **Almacén y logística**, en computadora: reciben mercadería, cuadran stock y hacen órdenes de compra a proveedores.
- **Ventas por redes**, a partir de pedidos tomados por WhatsApp, redes, delivery o la web que se registran después en la app.

Cada usuario pertenece a un área: Tienda, Almacén, Logística o Soporte TI. Los administradores no tienen área.

## Product Purpose

Ser el sistema de gestión comercial del negocio: ventas, cajas, inventario por ubicación (y por variante si el negocio las usa), clientes, canales, proveedores, órdenes de compra, reportes y control del personal en una sola aplicación.

Las cuatro prioridades, todas confirmadas:

1. **Vender rápido sin errores**: registrar un pedido en segundos, sin que el stock quede mal.
2. **Stock exacto por tienda**: saber cuánto hay de cada producto en cada tienda o almacén y cuándo reponer.
3. **Ver cómo va el negocio**: ingresos, margen, canales y productos que se venden o se estancan.
4. **Control del personal**: permisos por área, ubicación asignada y trazabilidad de cada operación.

## Positioning

Un ERP genérico pensado para negocios peruanos pequeños y medianos:

- Stock por ubicación y, si el negocio lo necesita, por variante configurable (Talla, Presentación, Color, Medida…). Sin variantes, cada producto tiene un solo stock por ubicación.
- Tiendas físicas y canales digitales en un mismo lugar.
- Personal por área con acceso limitado a su tienda o almacén.
- Precios en soles (S/).

Cada cliente configura su nombre, logo, datos fiscales, alertas de stock y variantes desde Configuración, sin tocar código.

## Operating Context

- **Ventas:** cada venta descuenta stock de una ubicación concreta (tienda o almacén) y pertenece a un canal: tienda física, Instagram, WhatsApp, web, etc.
- **Ventas válidas:** solo cuentan en las métricas las Completadas y las Pendientes. Las Devueltas y Canceladas se muestran aparte.
- **Cajas:** cada tienda tiene una o varias cajas.
  - Cada vendedor abre la suya con un fondo inicial, y una venta en tienda solo se registra si hay una caja abierta en esa tienda. Se cobra completa en efectivo (con vuelto), Yape/Plin, tarjeta o transferencia, y se puede dividir entre varios medios.
  - Se registran entradas y salidas de efectivo con su motivo.
  - Devolver o anular una venta devuelve el stock y saca de la caja el efectivo cobrado.
  - Al cerrar, se cuentan billetes y monedas, se calcula la diferencia con lo esperado (si no cuadra se pide una nota) y se imprime el ticket de cierre.
  - Las ventas desde almacén (redes, web) no usan caja; el pago es opcional y puede ser un adelanto.
- **Órdenes de compra:** llegan a un almacén destino y suman stock al recibirse.
- **Tienda y Almacén:** su personal solo ve y opera su ubicación. Lo aplica la base de datos, no solo la pantalla.
- **Soporte TI:** revisa el Registro del sistema (errores, operaciones, trazas) y gestiona usuarios que no son administradores.
- **Idioma:** la app está en español de Perú.
- **Opciones de la empresa:** el super admin edita en Configuración la razón social, el nombre comercial, el RUC, la dirección, el teléfono, el correo, el logo, los umbrales de las alertas de stock y las variantes: si se usan, cómo se llaman (Talla, Presentación, Color…) y su lista de valores (columnas `usa_variantes`, `variante_nombre` y `tallas`). Sin variantes, todo el stock va al valor «Única». Se guardan en la tabla `empresa` (una sola fila): todos los usuarios la leen y solo el super admin la cambia. Un valor de variante con stock no se puede quitar.

## Capabilities and Constraints

- **Stack:**
  - `index.html` con el JavaScript integrado y minificado, más `styles.css` (Tailwind precompilado).
  - Supabase: base de datos con reglas de acceso por fila (RLS), funciones RPC, almacenamiento y la función `admin-usuarios`.
  - Vercel publica automáticamente al fusionar en `main`.
- **Instalable:** la app se puede instalar como aplicación (`manifest.json`, `sw.js`).
- **Reglas de trabajo confirmadas por el dueño:**
  - No reescribir ni "limpiar" código que funciona sin preguntar antes.
  - Publicar solo fusionando a `main`.
  - Probar cada cambio antes de publicarlo.
- **Datos personales:** DNI de 8 dígitos y sexo (hombre o mujer) por usuario. Cada usuario sube su propia foto de perfil.

## Brand Commitments

- **Nombre del producto:** "APB ERP", de APBCode. Dentro de la app manda la marca del cliente: su nombre comercial y su logo (o sus iniciales) salen de Configuración.
- **Dirección visual:** índigo sobre papel cálido, documentada en DESIGN.md. Es neutra respecto al rubro del cliente.
- **Voz:** español claro y directo, sin tecnicismos para el usuario. Los mensajes de error dicen qué pasó y qué hacer.

## Evidence on Hand

- El primer cliente (una marca de denim) dejó de usar el sistema; sus datos de prueba se van a vaciar para el próximo cliente.
- La demo pública (`demo.html`) usa un minimarket ficticio con la variante «Presentación» (Unidad y Caja, con precio de caja), con datos simulados en el navegador.
  - La dirección principal (`/`) redirige temporalmente a la página de presentación `/inicio.html` (con capturas en `landing/` e imagen para compartir `landing/og.png`), que lleva a `/demo.html`. Los botones de WhatsApp y correo aparecen al completar `APB_CONTACTO` en `inicio.html`. La app real sigue en `/index.html`; quitar la redirección de `vercel.json` cuando haya un cliente con base de datos.
  - La demo trae una barra con «Ver como» (administrador, gerente, vendedora de tienda, almacén), un recorrido guiado y «Reiniciar». El personal de una tienda solo ve su ubicación, igual que con las reglas de la base real.
- No hay testimonios, métricas públicas ni fotos de producto profesionales. No inventarlos.

## Funciones recientes

- **Precio por variante:** `productos.precios_variante` (jsonb), por ejemplo Unidad S/ 2 y Caja S/ 20. Si falta un valor se usa el precio general. En el pedido, el precio sigue a la variante mientras el vendedor no lo cambie a mano.
- **Código de barras:** `productos.codigo_barras` (único). En el pedido hay un campo para lector USB y, en Android, un botón de cámara (BarcodeDetector). Si un producto no tiene código, se busca por SKU; `SKU-Caja` agrega directamente esa variante.
- **Ticket de venta de 80 mm:** se imprime desde el detalle de la venta y se ofrece al registrar una venta en tienda. Es una nota de venta, no un comprobante electrónico.
- **Importar productos:** plantilla CSV (`;` o `,`), revisión por fila y carga; si el SKU existe se actualiza. El stock entra con órdenes de compra.
- **Cliente opcional en tienda:** sin nombre se registra como «Cliente varios».
- **Importar Excel directo:** además de CSV, acepta `.xlsx` (primera hoja) con un lector propio sin librerías.
- **Material de venta:** video vertical y folleto PDF en `landing/` (fuentes en `marketing/`); términos y privacidad en `terminos.html` y `privacidad.html`; planes con precios configurables (`APB_PRECIOS` en `inicio.html`).
- **Guías:** `docs/lanzamiento.md` (respaldo urgente de la base, dominio, analítica, precios, legales), `docs/sunat.md` y `docs/instalar-cliente.md`.
- **Pruebas automáticas:** `pruebas/` (Playwright y axe) corre en GitHub Actions en cada PR: demo, roles, funciones nuevas, portada, accesibilidad y desbordes.
- **Costos confiables:** `productos.unidades_variante` (por ejemplo Caja = 12 unidades) da el costo de cada presentación, y `venta_items.costo_unitario` guarda el costo al momento de la venta (lo llena un trigger), así la utilidad pasada no cambia si sube el costo.
- **Stock en riesgo por ritmo de venta:** «Riesgo» si el stock dura `riesgo_dias` o menos al ritmo de los últimos 30 días de esa ubicación, o si quedan `riesgo_unidades` o menos de algo que se vende; «Stock bajo» por debajo de `stock_bajo`.
- **Menú por flujo de trabajo:** General (Inicio, Alertas) · Vender (Caja, Ventas, Clientes, Canales) · Inventario (Productos, Inventario, Almacenes) · Compras (Reposición, Órdenes de compra, Proveedores) · Análisis (Reportes) · Administración. En el celular la barra inferior es Inicio, Caja, Ventas, Stock y Más; las alertas siguen en la campana.
- **Reposición (página propia en Compras):** venta × (entrega del proveedor + días a cubrir) − stock − lo que está en órdenes en borrador o enviadas. Primero propone traslados desde el almacén y luego compras. «Crear todas las órdenes» las deja en borrador, una por proveedor y ubicación; «Trasladar todo» hace los traslados. Muestra indicadores (por reponer, urgentes, para trasladar, compra sugerida) y un contador en el menú.
- **Automático:** la reposición se recalcula en cada carga de datos y alimenta el contador y una alerta; los datos se actualizan solos cada 5 minutos si la pantalla está en reposo, y al volver a la pestaña, sin interrumpir formularios, diálogos ni la caja.
- **Análisis en Reportes:** análisis ABC, mapa de días y horas, calidad de datos y descargas CSV, con un acceso directo a Reposición.
- **Controles:** aviso al vender por debajo del costo; al recibir una compra, ofrece el costo promedio ponderado; alertas de caja abierta más de 12 h, pedidos pendientes de más de 3 días, ventas bajo costo y productos sin costo. «Más vendidos» usa lo cobrado de verdad, y los clientes genéricos («Cliente varios») ya no entran en los segmentos.
- Migraciones pendientes de aplicar cuando haya base de datos: `20261224120000_empresa_variantes.sql`, `20261225090000_productos_precios_barras.sql`, `20261226100000_costos_historicos.sql` y `20261226110000_traslados.sql`. Con la base ya en el repositorio, falta además que `resumen_ventas` y `resumen_productos` usen `venta_items.costo_unitario`.

## Product Principles

1. **La venta primero**: registrar un pedido debe tomar segundos y no puede dejar el stock inconsistente.
2. **Cada número es real**: nada fijo ni de ejemplo. Si no hay datos, se dice "Sin ventas" en lugar de mostrar ceros engañosos.
3. **Cada quien ve lo suyo**: el área y la ubicación definen lo que cada persona ve y puede hacer, y la base de datos lo hace cumplir.
4. **Todo queda registrado**: cada operación es trazable desde el clic hasta la base de datos.
5. **Pensada para el celular**: el dueño y los vendedores la usan de pie, con una mano.

## Accessibility & Inclusion

- Contraste WCAG AA en el texto (4.5:1; 3:1 en texto grande e íconos).
- Áreas táctiles de 40–44 px en el celular.
- Texto funcional de 11 px como mínimo.
- Se puede usar con el teclado y lector de pantalla: controles con nombre y tablas desplazables con el teclado.
- Respeta la preferencia de "reducir movimiento".
