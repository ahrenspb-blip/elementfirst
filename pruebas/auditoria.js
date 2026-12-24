const { chromium } = require('playwright');
const fs = require('fs'); const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const PAG = ['dashboard','sales','caja','inventory','products','clients','channels','reports','alerts','proveedores','almacenes','ordenes-compra','usuarios','registro','settings'];
const URL = "http://localhost:8960/demo.html";
const R = { errores: [], http: [], desborde: [], axe: {}, tactil: {}, texto: {}, tiempos: [] };
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) {
    const movil = w < 768;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: movil, hasTouch: movil });
    const p = await ctx.newPage();
    p.on('pageerror', e => R.errores.push(`[${w}] ${e.message}`));
    p.on('console', m => m.type() === 'error' && R.errores.push(`[${w}] consola: ${m.text().slice(0, 160)}`));
    p.on('response', r => r.status() >= 400 && R.http.push(`[${w}] ${r.status()} ${r.url()}`));
    await p.route('**://fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    const t0 = Date.now(); await p.goto(URL); await p.waitForFunction(() => document.documentElement.dataset.listo === '1');
    R.tiempos.push(`[${w}] listo en ${Date.now() - t0} ms`);
    await p.click('.ef-dialogo [data-r="1"]'); await p.waitForTimeout(300);
    const vistas = PAG.map(x => ['pag', x]);
    if (w === 390 || w === 1440) vistas.push(['js', 'abrirNuevoPedido()'], ['js', 'openProductDetail(PRODUCTS[0].sku)'], ['js', 'navTo("settings");efEditarEmpresa()']);
    for (const [k, v] of vistas) {
      await p.evaluate(() => { try { closeSheets() } catch (e) {} });
      if (k === 'pag') await p.evaluate(x => navTo(x), v); else await p.evaluate(v);
      await p.waitForTimeout(350);
      const nombre = `${v}@${w}`;
      const d = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (d > 0) R.desborde.push(`${nombre}: +${d}px`);
      if (w === 390 || w === 1440) {
        if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ content: AXE });
        const ax = await p.evaluate(async () => { const r = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'], resultTypes: ['violations'] }); return r.violations.map(v => ({ id: v.id, imp: v.impact, n: v.nodes.length, ej: v.nodes.slice(0, 3).map(n => n.target.join(' ') + ' :: ' + (n.failureSummary || '').split('\n')[1]) })); });
        for (const v2 of ax) { const e = R.axe[v2.id] = R.axe[v2.id] || { imp: v2.imp, total: 0, vistas: [], ej: new Set() }; e.total += v2.n; e.vistas.push(nombre); v2.ej.forEach(x => e.ej.size < 6 && e.ej.add(x)); }
      }
      if (movil) {
        const t = await p.evaluate(() => [...document.querySelectorAll('button,a[href],input:not([type=hidden]),select,[role=button],[onclick]')].filter(e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && r.bottom > 0 && r.top < innerHeight * 3 && (r.width < 40 || r.height < 40) && !e.closest('.hidden'); }).map(e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + [...e.classList].slice(0, 2).join('.')) + ` ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)} «${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 20)}»`));
        t.forEach(x => R.tactil[x] = (R.tactil[x] || 0) + 1);
      }
      const tx = await p.evaluate(() => { const o = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement; const r = e.getBoundingClientRect(); if (!r.width) continue; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 11 && !e.closest('.material-symbols-outlined')) o.push(fs + 'px «' + n.textContent.trim().slice(0, 25) + '» ' + e.className.toString().slice(0, 40)); } return o; });
      tx.forEach(x => R.texto[x] = (R.texto[x] || 0) + 1);
    }
    await ctx.close();
  }
  await b.close();
  for (const k in R.axe) R.axe[k].ej = [...R.axe[k].ej], R.axe[k].vistas = R.axe[k].vistas.length + ' vistas';
  fs.writeFileSync((process.argv[2] || ".") + "/auditoria.json", JSON.stringify(R, null, 1));
  const malos = R.errores.filter(e => !/fonts\.googleapis|insights/.test(e)); if (malos.length || R.desborde.length || R.http.filter(x => !/insights/.test(x)).length) { console.log(malos.slice(0, 5), R.desborde.slice(0, 5), R.http.slice(0, 5)); process.exitCode = 1; }
  console.log('errores', malos.length, 'http', R.http.length, 'desborde', R.desborde.length, 'axe', Object.keys(R.axe).length, 'tactil', Object.keys(R.tactil).length, 'texto<11', Object.keys(R.texto).length);
})();
