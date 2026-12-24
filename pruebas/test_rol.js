const { chromium } = require('playwright');
const out = process.argv[2]; let f = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLA ') + m); if (!c) f++; };
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  for (const [w, h, t] of [[390, 844, 'm'], [1440, 900, 'd']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: t === 'm', hasTouch: t === 'm', deviceScaleFactor: 2 });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8960/demo.html'); await p.waitForFunction(() => document.documentElement.dataset.listo === '1'); await p.waitForTimeout(800);
    await p.screenshot({ path: `${out}/${t}-bienvenida.png` });
    await p.click('.ef-demo-paso[data-i="0"]'); await p.waitForTimeout(600);
    ok(await p.evaluate(() => !document.getElementById('sheet-venta')?.classList.contains('hidden') || /Pedido/.test(document.body.innerText)), `[${t}] el recorrido abre la venta`);
    await p.evaluate(() => closeSheets()); await p.evaluate(() => navTo('dashboard')); await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/${t}-barra.png` });
    await p.selectOption('.ef-demo-rol', 'u-rosa'); await p.waitForTimeout(900);
    const r = await p.evaluate(() => ({ alm: [...new Set(SALES.map(s => s.almacen || s.store || s.warehouse))], perfil: PERFIL.nombre, pag: document.querySelector('.page.active').id, navUsuarios: !!document.querySelector('[data-nav="usuarios"]:not(.hidden)') && getComputedStyle(document.querySelector('[data-nav="usuarios"]')).display !== 'none' }));
    ok(r.perfil === 'Rosa Quispe' && !r.navUsuarios, `[${t}] ver como vendedora: ${JSON.stringify(r)}`);
    await p.screenshot({ path: `${out}/${t}-rosa.png` });
    await p.selectOption('.ef-demo-rol', 'demo-usuario'); await p.waitForTimeout(700);
    ok(await p.evaluate(() => PERFIL.super_admin === true && SALES.length > 300), `[${t}] vuelve a administrador`);
    ok(!errs.length, `[${t}] sin errores ${JSON.stringify(errs.slice(0, 2))}`);
    await ctx.close();
  }
  await b.close(); console.log(f ? 'HAY FALLOS ' + f : 'TODO OK');
})();
