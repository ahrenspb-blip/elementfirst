const { chromium } = require('playwright');
const W = 540, H = 960, OUT = process.argv[2] || __dirname + '/video';
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const ctx = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, timezoneId: 'America/Lima', locale: 'es-PE', recordVideo: { dir: OUT, size: { width: W, height: H } } });
  const p = await ctx.newPage();
  const espera = ms => p.waitForTimeout(ms);
  const rotulo = (t, s = '') => p.evaluate(([t, s]) => {
    let r = document.getElementById('rotulo-video');
    if (!r) { r = document.createElement('div'); r.id = 'rotulo-video'; r.style.cssText = 'zoom:1.3;position:fixed;left:14px;right:14px;bottom:78px;z-index:9999;background:rgba(31,50,96,.96);color:#fff;border-radius:14px;padding:13px 16px;font:800 20px/1.15 Archivo,sans-serif;box-shadow:0 18px 40px -12px rgba(0,0,0,.45);transition:opacity .25s,transform .25s;pointer-events:none'; document.body.appendChild(r); }
    r.style.opacity = 0; r.style.transform = 'translateY(10px)';
    setTimeout(() => { r.innerHTML = t + (s ? `<div style="font:500 14px/1.3 Archivo,sans-serif;color:#DCE3F3;margin-top:5px">${s}</div>` : ''); r.style.opacity = 1; r.style.transform = 'none'; }, 260);
  }, [t, s]);
  const sinBarra = () => p.evaluate(() => document.querySelector('.ef-demo-barra')?.remove());
  await p.goto('http://localhost:8960/demo.html'); await p.waitForFunction(() => document.documentElement.dataset.listo === '1');
  await p.evaluate(() => document.querySelector('.ef-dialogo [data-r="1"]').click()); await sinBarra(); await espera(400);
  // 1. Inicio
  await rotulo('Tus ventas del día,<br>en el celular', 'APB ERP · ventas, caja e inventario');
  await espera(3200);
  await p.mouse.wheel(0, 300); await espera(1800); await p.mouse.wheel(0, -300); await espera(600);
  // 2. Venta con escáner
  await p.evaluate(() => navTo('caja')); await sinBarra(); await espera(400);
  await p.evaluate(() => abrirNuevoPedido()); await espera(500);
  await rotulo('Escanea y cobra', 'Lector USB o la cámara del celular');
  const cod = await p.evaluate(() => [PRODUCTS[3].barcode, PRODUCTS[0].sku + '-Caja']);
  await p.click('#vp-scan'); await espera(500);
  for (const c of [cod[0], cod[0], cod[1]]) { await p.type('#vp-scan', c, { delay: 45 }); await p.keyboard.press('Enter'); await espera(900); }
  await p.evaluate(() => document.getElementById('vp-scan').blur());
  await rotulo('Precio por unidad o por caja', 'El precio cambia solo con la presentación');
  await p.evaluate(() => document.getElementById('vp-total-preview').scrollIntoView({ behavior: 'smooth', block: 'center' })); await espera(2600);
  await rotulo('Efectivo, Yape, Plin o tarjeta', 'Con cálculo del vuelto');
  await espera(2200);
  await p.click('#vp-guardar'); await espera(900);
  await rotulo('Ticket de 80 mm al instante');
  await espera(2400);
  await p.evaluate(() => document.querySelector('.ef-dialogo [data-r="0"]')?.click()); await espera(500);
  // 3. Caja
  await p.evaluate(() => { navTo('caja'); scrollTo(0, 0); }); await sinBarra();
  await rotulo('La caja cuadra sola', 'Cobros del turno por medio de pago');
  await espera(3000);
  // 4. Inventario
  await p.evaluate(() => { navTo('inventory'); scrollTo(0, 0); }); await sinBarra();
  await rotulo('Stock por tienda<br>y por presentación', 'Con alertas de stock bajo');
  await espera(2400); await p.mouse.wheel(0, 350); await espera(1600);
  // 5. Reportes
  await p.evaluate(() => { navTo('reports'); scrollTo(0, 0); }); await sinBarra();
  await rotulo('Reportes para decidir', 'Margen, ticket promedio y productos que más dejan');
  await espera(2400); await p.mouse.wheel(0, 420); await espera(1800);
  // 6. Cierre
  await p.evaluate(() => {
    document.getElementById('rotulo-video')?.remove();
    const d = document.createElement('div');
    d.style.cssText = 'zoom:1.3;position:fixed;inset:0;z-index:10000;display:grid;place-items:center;text-align:center;color:#fff;background:linear-gradient(160deg,#1F3260,#243B6C);font-family:Archivo,sans-serif;opacity:0;transition:opacity .5s';
    d.innerHTML = '<div><div style="width:70px;height:70px;margin:0 auto 16px;border-radius:18px;background:#A0562A;display:grid;place-items:center;font:800 28px Archivo">AP</div><div style="font:800 38px/1 Archivo;letter-spacing:-.02em">APB ERP</div><div style="font:500 17px/1.35 Archivo;color:#DCE3F3;margin:14px 24px 26px">Para bodegas, tiendas, ferreterías<br>y distribuidoras</div><div style="display:inline-block;background:#A0562A;border-radius:999px;padding:12px 20px;font:800 17px Archivo">Prueba la demo gratis</div><div style="font:600 16px/1.6 Archivo;margin-top:18px">element-first-app.vercel.app<br>WhatsApp +51 993 837 563</div></div>';
    document.body.appendChild(d); requestAnimationFrame(() => d.style.opacity = 1);
  });
  await espera(4200);
  const v = p.video(); await ctx.close(); console.log(await v.path());
  await b.close();
})();
