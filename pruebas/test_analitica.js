// Pruebas del análisis de procesos: reposición, ABC, horas pico, calidad de datos, alertas y controles.
const { chromium } = require('playwright');
const out = process.argv[2] || '.';
let f = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLA') + ' ' + m); if (!c) f++; };
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0, 160)));
  await p.route('**://fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await p.goto('http://localhost:8960/demo.html'); await p.waitForFunction(() => document.documentElement.dataset.listo === '1');
  await p.click('.ef-dialogo [data-r="1"]'); await p.waitForTimeout(300);

  // Riesgo por ritmo de venta: un producto que se vende rápido y le quedan pocos días es "Riesgo" aunque tenga muchas unidades.
  const r = await p.evaluate(() => { const x = PRODUCTS[0], sz = { ...x.sizes }, v = x._v30, vl = { ...x._v30loc }; Object.keys(x.sizes).forEach(k => x.sizes[k] = 0); x.sizes[TALLAS[0]] = 50; x._v30 = 50 * 30; const e1 = stockStatus(x).label; x._v30 = 0; const e2 = stockStatus(x).label; x.sizes = sz; x._v30 = v; x._v30loc = vl; return [e1, e2]; });
  ok(r[0] === 'Riesgo' && r[1] === 'Disponible', 'riesgo por cobertura: ' + r.join(' / '));

  // Más vendidos por ingresos reales
  const top = await p.evaluate(() => { document.getElementById('top-sort').value = 'ingresos'; renderTopProducts(); const t = [...PRODUCTS].filter(p => p.sold7 > 0).sort((a, b) => b._rev7 - a._rev7)[0]; return [document.querySelector('#top-products-list button p')?.textContent, t && t.name]; });
  ok(top[0] && top[0] === top[1], 'más vendidos por ingresos reales: ' + top[0]);

  // Costo por presentación: la caja cuesta 12 unidades
  const cv = await p.evaluate(() => { const x = PRODUCTS[0]; return [efaCostoVar(x, 'Caja'), x.cost * 12, efaCostoVar(x, 'Unidad'), x.cost]; });
  ok(Math.abs(cv[0] - cv[1]) < 1e-6 && Math.abs(cv[2] - cv[3]) < 1e-6, 'costo por presentación (Caja = 12 unidades)');
  const util = await p.evaluate(() => SALES.filter(l => l.size === 'Caja' && l.cu != null).length);
  ok(util > 0, 'las ventas guardan el costo histórico de cada línea (' + util + ' líneas de caja)');

  // Reportes: panel de análisis
  await p.evaluate(() => navTo('reports')); await p.waitForTimeout(1500);
  const rep = await p.evaluate(() => ({ repo: !!document.getElementById('efa-repo'), filas: document.querySelectorAll('#efa-repo-cuerpo tbody tr').length, grupos: document.querySelectorAll('.efa-grupo').length, abc: document.querySelectorAll('.efa-abc > div').length, mapa: document.querySelectorAll('.efa-mapa td').length, cal: !!document.getElementById('efa-calidad'), txt: document.getElementById('efa-horas')?.innerText.slice(0, 120) }));
  ok(rep.repo && rep.filas > 0 && rep.grupos > 0, `reposición sugerida: ${rep.filas} líneas en ${rep.grupos} grupos`);
  ok(rep.abc === 3, 'análisis ABC con clases A, B y C');
  ok(rep.mapa > 0 && /mejor día/.test(rep.txt), 'mapa de días y horas: ' + rep.txt.replace(/\s+/g, ' ').slice(0, 80));
  ok(rep.cal, 'calidad de datos visible');
  await p.locator('#efa').screenshot({ path: out + '/analitica.png' });

  // La reposición descuenta lo que ya está en camino
  const camino = await p.evaluate(() => { const f = EFA.repo[0]; const meta = Math.ceil(f.ritmo * (f.lt + EFA.objetivo)); return f.sug === meta - f.stock - f.enCamino && f.sug === f.tras + f.compra; });
  ok(camino, 'sugerido = venta × (entrega + días a cubrir) − stock − en camino = trasladar + comprar');
  const obj = await p.evaluate(async () => { const a = EFA.repo.reduce((s, f) => s + f.sug, 0); efaCambiarObjetivo(30); await new Promise(r => setTimeout(r, 400)); return [a, EFA.repo.reduce((s, f) => s + f.sug, 0)]; });
  ok(obj[1] > obj[0], `cubrir 30 días pide más que 14 (${obj[0]} → ${obj[1]})`);

  // Traslado desde el almacén a la tienda
  await p.evaluate(() => efaCambiarObjetivo(30)); await p.waitForTimeout(400);
  const tr = await p.evaluate(() => { const f = EFA.repo.find(x => x.tras > 0); if (!f) return null; const st = l => (__DEMO_DATOS.inventario.find(x => x.producto_id === f.p.id && x.talla === f.v && x.almacen_id === l) || { cantidad: 0 }).cantidad; window.__tr = { o: f.origen.id, d: f.a.id, pid: f.p.id, v: f.v, n: f.tras, so: st(f.origen.id), sd: st(f.a.id) }; efaTrasladar(f.origen.id, f.a.id); return window.__tr; });
  ok(!!tr, 'la reposición propone trasladar desde el almacén' + (tr ? ` (${tr.n} unidades)` : ''));
  if (tr) {
    await p.waitForSelector('.ef-dialogo [data-r="1"]'); await p.click('.ef-dialogo [data-r="1"]'); await p.waitForTimeout(900);
    const des = await p.evaluate(t => { const st = l => (__DEMO_DATOS.inventario.find(x => x.producto_id === t.pid && x.talla === t.v && x.almacen_id === l) || { cantidad: 0 }).cantidad; return [st(t.o), st(t.d), (__DEMO_DATOS.traslados || []).length]; }, tr);
    ok(des[0] <= tr.so - tr.n && des[1] >= tr.sd + tr.n && des[2] === 1, `traslado registrado: origen ${tr.so}→${des[0]}, destino ${tr.sd}→${des[1]}`);
  }
  await p.evaluate(() => efaCambiarObjetivo(14)); await p.waitForTimeout(400);

  // Crear orden de compra prellenada
  const oc = await p.evaluate(async () => { const g = EFA.repo.find(f => f.compra > 0 && f.prov != null) || EFA.repo.find(f => f.compra > 0); efaCrearOC(String(g.prov ?? ''), g.a.id); await new Promise(r => setTimeout(r, 300)); return { prov: document.getElementById('oc-proveedor').value, items: ocDraftItems.length, esperado: EFA.repo.filter(f => f.compra > 0 && String(f.prov ?? '') === String(g.prov ?? '') && f.a.id === g.a.id).length, cant: ocDraftItems[0] && ocDraftItems[0].cantidad }; });
  ok(oc.items === oc.esperado && oc.items > 0 && oc.cant > 0, `orden de compra prellenada (${oc.items} productos, proveedor ${oc.prov || 'por elegir'})`);
  await p.evaluate(() => { if (!document.getElementById('oc-proveedor').value) document.getElementById('oc-proveedor').selectedIndex = 1; });
  const n0 = await p.evaluate(() => __DEMO_DATOS.ordenes_compra.length);
  await p.evaluate(() => guardarOrdenCompra()); await p.waitForTimeout(600);
  ok(await p.evaluate(n => __DEMO_DATOS.ordenes_compra.length === n + 1, n0), 'la orden sugerida se guarda');

  // Al recibir una compra con otro costo, se ofrece el costo promedio ponderado
  const rc = await p.evaluate(async () => { const o = __DEMO_DATOS.ordenes_compra.at(-1); __DEMO_DATOS.orden_compra_items.filter(i => i.orden_compra_id === o.id).forEach(i => i.costo_unitario = r2x(i.costo_unitario * 1.5)); function r2x(n) { return Math.round(n * 100) / 100; } o.estado = 'Enviada'; const pid = __DEMO_DATOS.orden_compra_items.find(i => i.orden_compra_id === o.id).producto_id; const c0 = PRODUCTS.find(x => x.id === pid).cost; window.__efPreguntarOrig = efPreguntar; efPreguntar = async () => true; recibirOC(o.id); return { id: o.id, pid, c0 }; });
  await p.waitForSelector('.ef-dialogo [data-r="1"]', { timeout: 5000 }); const dlg = await p.textContent('.ef-dialogo');
  await p.click('.ef-dialogo [data-r="1"]'); await p.waitForTimeout(800);
  const c1 = await p.evaluate(pid => PRODUCTS.find(x => x.id === pid).cost, rc.pid);
  ok(/promedio ponderado/.test(dlg) && c1 > rc.c0, `costo promedio al recibir: ${rc.c0} → ${c1}`);
  await p.evaluate(() => { efPreguntar = window.__efPreguntarOrig; closeSheets(); });

  // Venta por debajo del costo pide confirmación
  await p.evaluate(() => { navTo('caja'); abrirNuevoPedido(); }); await p.waitForTimeout(300);
  await p.evaluate(() => { const i = __DEMO_DATOS.inventario.find(x => x.almacen_id === 2 && x.cantidad > 1); vpDraftItems[0] = { _uid: vpDraftItems[0]._uid, producto_id: i.producto_id, talla: i.talla, cantidad: 1, precio_unitario: 0.1, _manual: true }; vpRenderItems(); });
  const v0 = await p.evaluate(() => __DEMO_DATOS.ventas.length);
  await p.click('#vp-guardar'); await p.waitForSelector('.ef-dialogo', { timeout: 3000 });
  ok(/por debajo del costo/.test(await p.textContent('.ef-dialogo')), 'aviso de venta por debajo del costo');
  await p.click('.ef-dialogo [data-r="0"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(n => __DEMO_DATOS.ventas.length === n, v0), 'si elige revisar, no se registra la venta');
  await p.evaluate(() => closeSheets());

  // Alertas de proceso
  const al = await p.evaluate(() => { construirAlertas(); return ALERTS.map(a => a.type); });
  ok(al.includes('Venta bajo costo') || al.length > 0, 'alertas: ' + al.join(', '));

  // Formulario: unidades por presentación
  await p.evaluate(() => { closeSheets(); abrirFormularioProducto(PRODUCTS[1].sku); }); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.querySelector('.ef-pf-precios input[data-factor="Caja"]')?.value === '12'), 'formulario muestra unidades por caja');
  await p.evaluate(() => { document.querySelector('.ef-pf-precios input[data-factor="Caja"]').value = '24'; guardarProducto(PRODUCTS[1].id); }); await p.waitForTimeout(800);
  ok(await p.evaluate(sku => PRODUCTS.find(x => x.sku === sku).factores.Caja === 24, await p.evaluate(() => PRODUCTS[1].sku)), 'guarda las unidades por caja');

  // Clientes: el mostrador no se mezcla con los segmentos
  await p.evaluate(() => { closeSheets(); navTo('clients'); }); await p.waitForTimeout(800);
  const cli = await p.evaluate(() => ({ gen: (CLI_DATOS || []).some(c => /cliente varios/i.test(c.nombre)), nota: document.getElementById('efa-mostrador')?.textContent || '' }));
  ok(!cli.gen, 'clientes sin «Cliente varios» en los segmentos' + (cli.nota ? ' · ' + cli.nota.slice(0, 60) : ''));

  ok(!errs.length, 'sin errores JS ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); console.log(f ? 'HAY FALLOS ' + f : 'TODO OK');
})();
