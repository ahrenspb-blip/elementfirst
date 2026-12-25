const { chromium } = require('playwright');
const out = process.argv[2]; let f = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLA ') + m); if (!c) f++; };
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8960/demo.html'); await p.waitForFunction(() => document.documentElement.dataset.listo === '1');
  await p.click('.ef-dialogo [data-r="1"]'); await p.waitForTimeout(300);
  await p.evaluate(() => { const o = window.open; window.open = (...a) => { const w = o(...a); if (w) w.print = () => {}; return w; }; });
  ok(await p.evaluate(() => TALLAS.join() === 'Unidad,Caja' && efVar() === 'Presentación'), 'demo con presentaciones Unidad/Caja');
  // Escáner
  await p.evaluate(() => { navTo('caja'); abrirNuevoPedido(); }); await p.waitForTimeout(300);
  const cod = await p.evaluate(() => PRODUCTS[0].barcode);
  await p.fill('#vp-scan', cod); await p.press('#vp-scan', 'Enter'); await p.waitForTimeout(150);
  await p.fill('#vp-scan', cod); await p.press('#vp-scan', 'Enter'); await p.waitForTimeout(150);
  let it = await p.evaluate(() => vpDraftItems.map(x => ({ id: x.producto_id, t: x.talla, c: x.cantidad, pu: x.precio_unitario })));
  ok(it.length === 1 && it[0].c === 2 && it[0].t === 'Unidad', 'escanear dos veces suma cantidad: ' + JSON.stringify(it));
  await p.evaluate(() => vpActualizarItem(vpDraftItems[0]._uid, 'talla', 'Caja')); await p.waitForTimeout(100);
  it = await p.evaluate(() => [vpDraftItems[0].precio_unitario, efPrecio(PRODUCTS.find(x => x.id == vpDraftItems[0].producto_id), 'Caja')]);
  ok(it[0] === it[1] && it[0] > 50, 'al elegir Caja cambia al precio de caja: ' + it);
  const sku2 = await p.evaluate(() => PRODUCTS[1].sku);
  await p.fill('#vp-scan', sku2 + '-Caja'); await p.press('#vp-scan', 'Enter'); await p.waitForTimeout(150);
  ok(await p.evaluate(s => vpDraftItems.some(x => PRODUCTS.find(p => p.id == x.producto_id).sku === s && x.talla === 'Caja'), sku2), 'SKU-Caja agrega la caja');
  await p.fill('#vp-scan', 'NOEXISTE'); await p.press('#vp-scan', 'Enter'); await p.waitForTimeout(150);
  ok(/No encontramos/.test(await p.textContent('#vp-scan-msg')), 'código desconocido avisa');
  await p.evaluate(() => { vpDraftItems.forEach(x => x.cantidad = 1); vpRenderItems(); });
  await p.screenshot({ path: out + '/pedido-escaner.png' });
  // Guardar y ticket
  const pop = ctx.waitForEvent('page');
  await p.click('#vp-guardar'); await p.waitForTimeout(900); 
  ok(/registrada/.test(await p.evaluate(() => document.querySelector('.ef-dialogo')?.innerText || '')), 'tras vender en tienda ofrece imprimir ticket');
  await p.screenshot({ path: out + '/venta-ok.png' });
  await p.click('.ef-dialogo [data-r="1"]');
  const t = await pop; await t.waitForLoadState(); const tx = await t.evaluate(() => document.body.innerText);
  ok(/NOTA DE VENTA/.test(tx) && /Presentación: Caja/.test(tx) && /TOTAL/.test(tx), 'ticket de 80 mm con detalle');
  await t.setViewportSize({ width: 320, height: 700 }); await t.screenshot({ path: out + '/ticket.png', fullPage: true }); await t.close();
  // Precio por presentación en el formulario
  await p.evaluate(() => abrirFormularioProducto(PRODUCTS[0].sku)); await p.waitForTimeout(300);
  await p.fill('.ef-pf-precios input[data-variante="Caja"]', '300');
  await p.evaluate(() => document.querySelector('.ef-pf-precios').scrollIntoView({ block: 'center' })); await p.screenshot({ path: out + '/form-precios.png' });
  await p.evaluate(() => guardarProducto(PRODUCTS[0].id)); await p.waitForTimeout(700);
  ok(await p.evaluate(() => PRODUCTS.find(x => x.sku === 'AC-002').precios.Caja === 300), 'guarda el precio de caja');
  await p.evaluate(() => abrirFormularioProducto(PRODUCTS[2].sku)); await p.waitForTimeout(200);
  await p.evaluate(c => document.getElementById('pf-barras').value = c, cod);
  await p.evaluate(() => guardarProducto(PRODUCTS[2].id)); await p.waitForTimeout(300);
  ok(await p.evaluate(() => /ya es de/.test(document.body.innerText)), 'no permite código de barras repetido');
  await p.evaluate(() => { closeSheets(); openProductDetail('AR-001'); }); await p.waitForTimeout(300);
  ok(await p.evaluate(() => /Precios por presentación/i.test(document.body.innerText)), 'detalle muestra precios por presentación');
  // Importar
  await p.evaluate(() => { closeSheets(); navTo('products'); efImportarAbrir(); }); await p.waitForTimeout(200);
  const csv = '\uFEFFsku;nombre;categoria;modelo;color;precio;costo;codigo_barras\nNV-100;Yogurt fresa 1 L;Lácteos;Botella 1 L;;7,90;5,10;7750000099999\nAR-001;Arroz extra 5 kg;Abarrotes;Bolsa 5 kg;;25.50;18;\n;Sin sku;;;;3;1;\nNV-101;Pan molde;Panadería;;;abc;2;';
  await p.setInputFiles('.ef-imp-subir input', { name: 'productos.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) }); await p.waitForTimeout(300);
  ok(/1\s*nuevos/.test(await p.textContent('.ef-imp-resumen')) && /2\s*con errores/.test(await p.textContent('.ef-imp-resumen')), 'vista previa: ' + (await p.textContent('.ef-imp-resumen')).replace(/\s+/g, ' '));
  await p.screenshot({ path: out + '/importar.png' });
  const n0 = await p.evaluate(() => PRODUCTS.length);
  await p.click('#ef-imp-ok'); await p.waitForTimeout(900);
  ok(await p.evaluate(n => PRODUCTS.length === n + 1 && PRODUCTS.find(x => x.sku === 'NV-100').price === 7.9 && PRODUCTS.find(x => x.sku === 'AR-001').price === 25.5, n0), 'importa 1 nuevo y actualiza 1');
  // Importar Excel .xlsx (generado con openpyxl: encabezados con mayúsculas y tildes, número de código largo)
  await p.evaluate(() => { closeSheets(); efImportarAbrir(); }); await p.waitForTimeout(200);
  await p.setInputFiles('.ef-imp-subir input', require('path').join(__dirname, 'ejemplo.xlsx')); await p.waitForTimeout(600);
  const rx = (await p.textContent('.ef-imp-resumen')).replace(/\s+/g, ' ');
  ok(/1 nuevos/.test(rx) && /1 se actualizan/.test(rx) && /1 con errores/.test(rx), 'xlsx vista previa: ' + rx);
  const n1 = await p.evaluate(() => PRODUCTS.length);
  await p.click('#ef-imp-ok'); await p.waitForTimeout(900);
  ok(await p.evaluate(n => { const x = PRODUCTS.find(q => q.sku === 'NX-200'); return PRODUCTS.length === n + 1 && x && x.price === 4.2 && x.barcode === '7750000088888' && PRODUCTS.find(q => q.sku === 'AR-001').price === 26; }, n1), 'xlsx importa 1 nuevo (con código de barras) y actualiza 1');
  ok(!errs.length, 'sin errores JS ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); console.log(f ? 'HAY FALLOS ' + f : 'TODO OK');
})();
