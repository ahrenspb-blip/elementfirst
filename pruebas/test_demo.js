const { chromium } = require('playwright');
const out = process.argv[2];
let f = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLA ') + m); if (!c) f++; };
const PAG = ['dashboard','sales','caja','inventory','products','clients','channels','reports','alerts','proveedores','almacenes','ordenes-compra','usuarios','registro','settings'];
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  for (const [w, h, tag] of [[390, 844, 'm'], [1440, 900, 'd']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: tag === 'm' ? 2 : 1, hasTouch: tag === 'm', isMobile: tag === 'm' });
    const p = await ctx.newPage(); const errs = [], externas = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('request', r => { const u = r.url(); if (!u.startsWith('http://localhost') && !u.startsWith('data:') && !u.startsWith('blob:') && !/fonts\.(googleapis|gstatic)\.com/.test(u)) externas.push(u); });
    await p.route('**://fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await p.goto('http://localhost:8960/demo.html'); await p.waitForFunction(() => document.documentElement.dataset.listo === '1', null, { timeout: 20000 });
    await p.waitForTimeout(400);
    ok(await p.evaluate(() => /Bienvenido a APB ERP/.test(document.body.innerText)), `[${tag}] muestra la bienvenida`);
    await p.screenshot({ path: `${out}/${tag}-bienvenida.png` });
    await p.click('.ef-dialogo [data-r="1"]'); await p.waitForTimeout(500);
    await p.screenshot({ path: `${out}/${tag}-inicio.png`, fullPage: tag === 'd' });
    const ini = await p.evaluate(() => ({ ventas: SALES.length, productos: PRODUCTS.length, kpi: document.getElementById('page-dashboard').innerText.slice(0, 400) }));
    ok(ini.ventas > 100 && ini.productos === 12, `[${tag}] carga datos de ejemplo (${ini.ventas} líneas de venta, ${ini.productos} productos)`);
    for (const pg of PAG) { await p.evaluate(x => navTo(x), pg); await p.waitForTimeout(350); const n = await p.evaluate(x => { const e = document.getElementById('page-' + x); return e && e.classList.contains('active') ? e.innerText.trim().length : -1; }, pg); ok(n > 30, `[${tag}] página ${pg} con contenido (${n})`); if (['sales', 'caja', 'reports', 'products'].includes(pg)) await p.screenshot({ path: `${out}/${tag}-${pg}.png`, fullPage: tag === 'd' }); }
    // Vender en la caja abierta de la demo
    await p.evaluate(() => navTo('caja')); await p.waitForTimeout(500);
    ok(/Caja 1 · Tienda Centro/.test(await p.evaluate(() => document.getElementById('caja-actual').innerText)), `[${tag}] la caja de la demo ya está abierta`);
    await p.evaluate(() => abrirNuevoPedido()); await p.waitForTimeout(300);
    await p.fill('#vp-cliente-nombre', 'Cliente de prueba');
    const prod = await p.evaluate(() => { const i = __DEMO_DATOS.inventario.find(x => x.almacen_id === 2 && x.cantidad > 1); const pr = __DEMO_DATOS.productos.find(x => x.id === i.producto_id); vpDraftItems[0] = { _uid: vpDraftItems[0]._uid, producto_id: pr.id, talla: i.talla, cantidad: 1, precio_unitario: pr.precio }; vpRenderItems(); return pr.precio; });
    await p.click('#vp-guardar'); await p.waitForTimeout(800); if (await p.$('.ef-dialogo [data-r="0"]')) { await p.click('.ef-dialogo [data-r="0"]'); await p.waitForTimeout(200); }
    ok(await p.evaluate(pr => __DEMO_DATOS.ventas.at(-1).total === pr && __DEMO_DATOS.venta_pagos.at(-1).turno_id != null, prod), `[${tag}] registra una venta cobrada en la caja`);
    await p.evaluate(() => navTo('caja')); await p.waitForTimeout(400);
    await p.click('.ef-caja-cerrar'); await p.waitForTimeout(400);
    const esp = await p.evaluate(() => CAJA_CIERRE.r.efectivo_esperado);
    await p.evaluate(e => { let r = Math.round(e * 100); for (const d of ['200','100','50','20','10','5','2','1','0.50','0.20','0.10']) { const v = Math.round(Number(d) * 100), n = Math.floor(r / v); if (n) { document.getElementById('cj-d-' + d.replace('.', '_')).value = n; cjConteo(d, 0); r -= n * v; } } }, esp);
    await p.click('#sheet-caja [type=submit]'); await p.waitForTimeout(200); await p.click('.ef-dialogo [data-r="1"]'); await p.waitForTimeout(700);
    ok(/Cuadra/.test(await p.evaluate(() => document.getElementById('sheet-caja').innerText)), `[${tag}] cierra la caja y cuadra (esperado S/ ${esp})`);
    await p.evaluate(() => closeSheets());
    ok(await p.evaluate(() => /Demo · datos de ejemplo/.test(document.body.innerText)) || tag === 'm', `[${tag}] el menú indica que es una demo`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `[${tag}] sin desborde lateral`);
    ok(!externas.length, `[${tag}] no hace ninguna conexión externa ${JSON.stringify(externas.slice(0, 3))}`);
    ok(!errs.length, `[${tag}] sin errores de JavaScript ${JSON.stringify(errs.slice(0, 3))}`);
    await ctx.close();
  }
  await b.close(); console.log(f ? `HAY FALLOS (${f})` : 'TODO OK');
})();
