# Plan: boletas y facturas electrónicas (SUNAT)

## Por qué

Casi todo negocio formal necesita emitir boletas y facturas electrónicas. Hoy APB ERP emite notas
de venta y tickets internos, que no son comprobantes de pago.

## Cómo se hace

Un comprobante electrónico es un XML en formato UBL 2.1, firmado con el certificado digital del
emisor, que valida la SUNAT o un **OSE** (Operador de Servicios Electrónicos) y que devuelve una
constancia de recepción (CDR). Hacerlo todo por cuenta propia exige firmar XML, manejar
certificados y seguir cada cambio de la SUNAT. Lo práctico es usar un **PSE** (Proveedor de
Servicios Electrónicos) con API: APB ERP le envía los datos de la venta en JSON y el PSE genera,
firma, envía y devuelve el PDF, el XML y el CDR.

Lista oficial de PSE y OSE autorizados: <https://cpe.sunat.gob.pe/aliados/pse>.
Varios ofrecen API para sistemas propios (por ejemplo, Nubefact). No encontramos precios públicos
actualizados: pide cotización. Compara antes de elegir:

- Precio por comprobante o por paquete mensual, y si cobran por cada RUC emisor.
- Ambiente de pruebas (sandbox) gratuito.
- API en JSON con documentación clara y ejemplos.
- Si emiten notas de crédito (para devoluciones y anulaciones) y resúmenes diarios de boletas.
- Si guardan los comprobantes y los envían por correo al cliente final.

## Qué necesita cada negocio cliente

1. RUC activo y afiliación a la emisión electrónica (desde SOL o mediante el PSE).
2. Certificado digital (algunos PSE lo incluyen o lo gestionan).
3. Series asignadas: por ejemplo `B001` para boletas y `F001` para facturas, una por tienda si se
   quiere.

## Cambios en APB ERP (cuando haya cuenta de PSE)

1. **Base de datos**: tabla `comprobantes` (venta, tipo, serie, número, estado, enlaces a PDF/XML/CDR,
   respuesta del PSE) y en `empresa`: RUC, razón social, dirección fiscal y series por almacén.
2. **Función en el servidor** (Supabase Edge Function `emitir-comprobante`): guarda el token del PSE
   como secreto (nunca en el navegador), arma el JSON y llama a la API.
3. **Venta**: al cobrar, elegir «Nota de venta», «Boleta» (con DNI si supera el monto que exige la
   SUNAT) o «Factura» (con RUC del cliente; consulta del RUC opcional).
4. **Ticket**: imprimir el comprobante con el formato que exige la SUNAT (QR y hash).
5. **Devoluciones y anulaciones**: emitir nota de crédito vinculada.
6. **Reintentos**: si el PSE no responde, el comprobante queda «pendiente» y se reenvía.

Trabajo estimado: una a dos semanas con el sandbox del proveedor elegido.

## Siguiente paso

Pedir cotización y acceso al ambiente de pruebas a dos o tres PSE de la lista oficial y compartir
con Claude la documentación de la API elegida.
