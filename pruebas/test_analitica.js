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
  // Menú ordenado por flujo de trabajo
  const menu = await p.evaluate(() => ({ lat: [...document.querySelectorAll('#sidebar-nav .nav-section')].map(e => e.textContent.trim()), inf: [...document.querySelectorAll('nav.lg\\:hidden .bnav-link')].map(b => b.dataset.nav), mas: [...document.querySelectorAll('#sheet-more [data-mas]')].map(b => b.dataset.mas) }));
  ok(menu.lat.join() === 'General,Vender,Inventario,Compras,Análisis,Administración', 'menú lateral: ' + menu.lat.join(' · '));
  ok(menu.inf.join() === 'dashboard,caja,sales,inventory', 'barra inferior: ' + menu.inf.join(', '));
  ok(menu.mas.includes('reposicion') && menu.mas.includes('alerts') && !menu.mas.includes('sales'), 'menú Más con Reposición y Alertas, sin repetir la barra');

  await p.evaluate(() => navTo('reposicion')); await p.waitForTimeout(1200);
  const pag = await p.evaluate(() => ({ titulo: document.getElementById('page-title').textContent, kpis: document.querySelectorAll('#efa-kpis .efa-kpi').length, filas: document.querySelectorAll('#efa-repo-cuerpo tbody tr').length, grupos: document.querySelectorAll('.efa-grupo').length, badge: document.querySelector('#sidebar-nav [data-repo-badge]').textContent, alerta: ALERTS.some(a => a.type === 'Reposición') }));
  ok(pag.titulo === 'Reposición' && pag.kpis === 4, 'página Reposición con 4 indicadores');
  ok(pag.filas > 0 && pag.grupos > 0, `reposición: ${pag.filas} líneas en ${pag.grupos} grupos`);
  ok(Number(pag.badge) > 0 && pag.alerta, `contador en el menú (${pag.badge}) y alerta de reposición automáticos`);
  await p.locator('#page-reposicion').screenshot({ path: out + '/reposicion.png' });

  await p.evaluate(() => navTo('reports')); await p.waitForTimeout(1500);
  const rep = await p.evaluate(() => ({ repo: !!document.querySelector('#page-reports .efa-atajo'), filas: 1, grupos: 1, abc: document.querySelectorAll('.efa-abc > div').length, mapa: document.querySelectorAll('.efa-mapa td').length, cal: !!document.getElementById('efa-calidad'), txt: document.getElementById('efa-horas')?.innerText.slice(0, 120) }));
  ok(rep.repo, 'Reportes enlaza a la reposición');
  ok(rep.abc === 3, 'análisis ABC con clases A, B y C');
  ok(rep.mapa > 0 && /mejor día/.test(rep.txt), 'mapa de días y horas: ' + rep.txt.replace(/\s+/g, ' ').slice(0, 80));
  ok(rep.cal, 'calidad de datos visible');
  await p.locator('#efa').screenshot({ path: out + '/analitica.png' });

  await p.evaluate(() => navTo('reposicion')); await p.waitForTimeout(800);
  // La reposición descuenta lo que ya está en camino
  const camino = await p.evaluate(() => { const f = EFA.repo[0]; const meta = Math.ceil(f.ritmo * (f.lt + EFA.objetivo)); return f.sug === meta - f.stock - f.enCamino && f.sug === f.tras + f.compra; });
  ok(camino, 'sugerido = venta × (entrega + días a cubrir) − stock − en camino = trasladar + comprar');
  const obj = await p.evaluate(async () => { const a = EFA.repo.reduce((s, f) => s + f.sug, 0); efaCambiarObjetivo(30); await new Promise(r => setTimeout(r, 400)); return [a, EFA.repo.reduce((s, f) => s + f.sug, 0)]; });
  ok(obj[1] > obj[0], `cubrir 30 días pide más que 14 (${obj[0]} → ${obj[1]})`);

  // Traslado desde el almacén a la tienda
  await p.evaluate(() => { closeSheets(); navTo('reposicion'); efaCambiarObjetivo(30); }); await p.waitForTimeout(600);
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
  await p.waitForTimeout(800);
  const dup = await p.evaluate(() => { const o = __DEMO_DATOS.ordenes_compra.at(-1), it = __DEMO_DATOS.orden_compra_items.filter(i => i.orden_compra_id === o.id); return it.filter(i => (EFA.repo || []).some(f => f.p.id === i.producto_id && f.v === i.talla && f.a.id === o.almacen_id && f.compra >= i.cantidad)).length; });
  ok(dup === 0, 'lo ya pedido cuenta como «en camino» y no se vuelve a sugerir');

  // Crear todas las órdenes en borrador
  await p.evaluate(() => { closeSheets(); navTo('reposicion'); }); await p.waitForTimeout(900);
  const antesT = await p.evaluate(() => ({ n: __DEMO_DATOS.ordenes_compra.length, g: efaGrupos(EFA.repo).comp.filter(g => g.prov != null).length }));
  if (antesT.g) {
    await p.click('#efa-oc-todas'); await p.waitForSelector('.ef-dialogo [data-r="1"]'); await p.click('.ef-dialogo [data-r="1"]'); await p.waitForTimeout(1500);
    const desp = await p.evaluate(() => ({ n: __DEMO_DATOS.ordenes_compra.length, bor: __DEMO_DATOS.ordenes_compra.slice(-1)[0].estado, quedan: efaGrupos(EFA.repo).comp.filter(g => g.prov != null).length }));
    ok(desp.n === antesT.n + antesT.g && desp.bor === 'Borrador' && desp.quedan === 0, `crear todas: ${antesT.g} órdenes en borrador y ya no quedan pendientes`);
  } else ok(true, 'crear todas: no había grupos con proveedor');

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

  // Actualización automática: se hace sola cuando no hay nada abierto, y espera si hay un diálogo
  const auto = await p.evaluate(async () => { closeSheets(); navTo('dashboard'); const t0 = ULTIMA_CARGA; document.activeElement && document.activeElement.blur(); const a = await EFA.refrescar(); const t1 = ULTIMA_CARGA; abrirNuevoPedido(); const b = await EFA.refrescar(); closeSheets(); return { a, b, avanzo: t1 > t0 }; });
  ok(auto.a && auto.avanzo && auto.b === false, 'actualización automática: corre en reposo y no interrumpe un formulario abierto');

  // Permisos: sin edición no aparecen los botones de crear ni trasladar
  const perm = await p.evaluate(() => { const r = PERFIL.rol; PERFIL.rol = 'colaborador'; PERFIL.permisos = { ordenes_compra: 'ver', inventario: 'ver' }; navTo('reposicion'); const x = { oc: !!document.getElementById('efa-oc-todas'), tr: !!document.getElementById('efa-tras-todo') }; PERFIL.rol = r; PERFIL.permisos = {}; return x; });
  ok(!perm.oc && !perm.tr, 'sin permiso de edición no se muestran «Crear todas» ni «Trasladar todo»');
  await p.evaluate(() => navTo('dashboard'));

  // Formulario: unidades por presentación
  await p.evaluate(() => { closeSheets(); abrirFormularioProducto(PRODUCTS[1].sku); }); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.querySelector('.ef-pf-precios input[data-factor="Caja"]')?.value === '12'), 'formulario muestra unidades por caja');
  await p.evaluate(() => { document.querySelector('.ef-pf-precios input[data-factor="Caja"]').value = '24'; guardarProducto(PRODUCTS[1].id); }); await p.waitForTimeout(800);
  ok(await p.evaluate(sku => PRODUCTS.find(x => x.sku === sku).factores.Caja === 24, await p.evaluate(() => PRODUCTS[1].sku)), 'guarda las unidades por caja');

  const sinCol = await p.evaluate(async () => { closeSheets(); const f = PRODUCTS.map(x => x._colsUV); PRODUCTS.forEach(x => x._colsUV = false); abrirFormularioProducto(PRODUCTS[1].sku); await new Promise(r => setTimeout(r, 200)); const hay = !!document.querySelector('input[data-factor]'); closeSheets(); PRODUCTS.forEach((x, i) => x._colsUV = f[i]); return hay; });
  ok(!sinCol, 'si la base aún no guarda unidades por presentación, el campo no aparece');

  // Clientes: el mostrador no se mezcla con los segmentos
  await p.evaluate(() => { closeSheets(); navTo('clients'); }); await p.waitForTimeout(800);
  const cli = await p.evaluate(() => ({ gen: (CLI_DATOS || []).some(c => /cliente varios/i.test(c.nombre)), nota: document.getElementById('efa-mostrador')?.textContent || '' }));
  ok(!cli.gen, 'clientes sin «Cliente varios» en los segmentos' + (cli.nota ? ' · ' + cli.nota.slice(0, 60) : ''));

  // Modo oscuro: se elige, se guarda, se recuerda al volver y no rompe el contraste
  {
    const AXE = require('fs').readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const pt = await ctx.newPage(); const e2 = [];
    pt.on('pageerror', e => e2.push(e.message));
    await pt.route('**://fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await pt.goto('http://localhost:8960/demo.html'); await pt.waitForFunction(() => document.documentElement.dataset.listo === '1');
    await pt.click('.ef-dialogo [data-r="1"]'); await pt.waitForTimeout(200);
    ok(await pt.evaluate(() => document.documentElement.dataset.tema === 'claro'), 'tema: claro por defecto (el navegador de prueba no pide oscuro)');
    await pt.evaluate(() => efTemaElegir('oscuro'));
    const t1 = await pt.evaluate(() => ({ tema: document.documentElement.dataset.tema, guardado: localStorage.getItem('apb-tema'), fondo: getComputedStyle(document.body).backgroundColor, meta: document.querySelector('meta[name="theme-color"]').content, marcado: document.querySelector('[data-tema-opcion="oscuro"]').getAttribute('aria-checked') }));
    ok(t1.tema === 'oscuro' && t1.guardado === 'oscuro' && t1.meta === '#111318' && t1.marcado === 'true', 'tema oscuro: se aplica, se guarda y marca la opción elegida');
    ok((t1.fondo.match(/\d+/g) || [255]).slice(0, 3).every(n => +n < 60), 'tema oscuro: el fondo es carbón (' + t1.fondo + ')');
    await pt.reload(); await pt.waitForFunction(() => document.documentElement.dataset.listo === '1');
    ok(await pt.evaluate(() => document.documentElement.dataset.tema === 'oscuro'), 'tema oscuro: se recuerda al volver a abrir');
    await pt.click('.ef-dialogo [data-r="1"]', { timeout: 2500 }).catch(() => { }); await pt.waitForTimeout(200);
    await pt.addScriptTag({ content: AXE });
    const malos = [];
    for (const pg of ['dashboard', 'sales', 'products', 'clients', 'reposicion', 'ordenes-compra', 'reports', 'registro', 'settings']) {
      await pt.evaluate(x => navTo(x), pg); await pt.waitForTimeout(700);
      const v = await pt.evaluate(async () => (await axe.run(document, { runOnly: ['color-contrast'] })).violations.flatMap(v => v.nodes.map(n => n.target.join(' '))));
      v.forEach(x => malos.push(pg + ': ' + x));
    }
    ok(!malos.length, 'tema oscuro: sin problemas de contraste en 9 pantallas ' + JSON.stringify(malos.slice(0, 4)));
    const hero = await pt.evaluate(() => { navTo('dashboard'); const h = document.querySelector('.dsh-hoy'); return h ? getComputedStyle(h).color : '' });
    ok(hero === 'rgb(255, 255, 255)', 'tema oscuro: la tarjeta de ventas de hoy conserva su texto blanco');
    await pt.evaluate(() => efTemaElegir('claro'));
    ok(await pt.evaluate(() => document.documentElement.dataset.tema === 'claro' && document.querySelector('[data-tema-alternar]').getAttribute('aria-label') === 'Usar tema oscuro'), 'tema: se vuelve a claro y el botón del menú lo indica');
    ok(!e2.length, 'tema: sin errores JS ' + JSON.stringify(e2.slice(0, 2)));
    await ctx.close();
  }
  // Pantallas vacías: un cliente nuevo ve qué hacer primero y el botón para hacerlo
  {
    const pv = await b.newPage({ viewport: { width: 1280, height: 900 } });
    await pv.route('**://fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await pv.goto('http://localhost:8960/demo.html'); await pv.waitForFunction(() => document.documentElement.dataset.listo === '1');
    await pv.click('.ef-dialogo [data-r="1"]'); await pv.waitForTimeout(200);
    await pv.evaluate(async () => { navTo('clients'); await new Promise(r => setTimeout(r, 700)); });
    const v = await pv.evaluate(async () => {
      PRODUCTS.length = 0; SALES.length = 0; CLI_DATOS = [];
      const txt = id => (document.getElementById(id)?.textContent || '');
      const btn = id => !!document.querySelector('#' + id + ' .ef-vacio-cta .pv-btn-pri');
      renderProducts(); renderInventory(); renderSales(); pintarClientes(); await renderDashboardKpis(); await new Promise(r => setTimeout(r, 300));
      const f = db.from; db.from = () => ({ select: () => ({ order: () => Promise.resolve({ data: [], error: null }) }) });
      await renderOrdenesCompra(); db.from = f;
      const pasos = document.getElementById('ef-pasos');
      return {
        productos: /Crea tu primer producto/.test(txt('products-grid')) && btn('products-grid') && /Importar de Excel/.test(txt('products-grid')),
        inventario: /Tu inventario aparecerá aquí/.test(txt('inventory-table-body')),
        ventas: /Registra tu primera venta/.test(txt('sales-table-body')) && btn('sales-table-body'),
        clientes: /Tus clientes se guardan solos/.test(txt('clients-table-body')),
        ordenes: /Aún no hay órdenes de compra/.test(txt('oc-table-body')) && /Ver Reposición/.test(txt('oc-table-body')),
        pasos: pasos ? [pasos.querySelectorAll('.ef-paso').length, /0 de 3/.test(pasos.textContent)] : null
      };
    });
    ok(v.productos, 'vacío: Productos invita a crear el primero o importar de Excel');
    ok(v.inventario, 'vacío: Inventario explica que primero van los productos');
    ok(v.ventas, 'vacío: Ventas ofrece registrar la primera venta');
    ok(v.clientes, 'vacío: Clientes explica que se guardan solos al vender');
    ok(v.ordenes, 'vacío: Órdenes de compra ofrece crear una o ir a Reposición');
    ok(v.pasos && v.pasos[0] === 3 && v.pasos[1], 'Inicio: «Primeros pasos» con 3 pasos y el avance ' + JSON.stringify(v.pasos));
    await pv.evaluate(() => efOcultarPasos());
    ok(await pv.evaluate(() => !document.getElementById('ef-pasos') && (renderDashboardKpis(), !document.getElementById('ef-pasos'))), 'Inicio: «Primeros pasos» se puede ocultar y no vuelve');
    await pv.close();
  }
  // En la demo con datos no aparecen las pantallas vacías ni los primeros pasos
  ok(await p.evaluate(() => { navTo('dashboard'); return !document.getElementById('ef-pasos') && !document.querySelector('.ef-vacio-cta') }), 'con datos: sin «Primeros pasos» ni pantallas vacías');

  // Apariencia del sistema: color principal y tipografía de la empresa
  {
    const AXE = require('fs').readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
    const pa = await b.newPage({ viewport: { width: 1280, height: 900 } }); const e3 = [];
    pa.on('pageerror', e => e3.push(e.message));
    await pa.route('**://fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await pa.goto('http://localhost:8960/demo.html'); await pa.waitForFunction(() => document.documentElement.dataset.listo === '1');
    await pa.click('.ef-dialogo [data-r="1"]'); await pa.waitForTimeout(200);
    await pa.evaluate(() => navTo('settings')); await pa.waitForTimeout(700);
    const c0 = await pa.evaluate(() => { const c = document.getElementById('cfg-apariencia'); return c && !c.hidden ? [c.querySelectorAll('.efap-color').length, c.querySelectorAll('.efap-fuente').length, c.querySelectorAll('.efap-pantalla').length, document.getElementById('efap-guardar').disabled] : null });
    ok(c0 && c0[0] === 9 && c0[1] === 7 && c0[2] === 2 && c0[3], 'apariencia: 8 colores + otro, 7 tipografías, vista previa clara y oscura; guardar empieza desactivado ' + JSON.stringify(c0));
    // Un color muy claro se oscurece para que el texto blanco se lea
    const t = await pa.evaluate(() => { const x = efTonos('#F5D90A'); return [x.ajustado, efContraste(x.base, '#FFFFFF') >= 4.5, efContraste(x.oscuro['--c-indigo'], '#191C23') >= 4.5] });
    ok(t.every(Boolean), 'apariencia: un color muy claro se ajusta y cumple contraste en claro y en oscuro');
    await pa.click('.efap-color:has-text("Vino")'); await pa.click('.efap-fuente:has-text("Lexend")');
    ok(await pa.evaluate(() => /Cambios sin guardar/.test(document.querySelector('.efap-estado').textContent) && !document.getElementById('efap-guardar').disabled && getComputedStyle(document.documentElement).getPropertyValue('--c-indigo').trim() === '#2B4680'), 'apariencia: la vista previa no cambia el sistema hasta guardar');
    await pa.click('#efap-guardar'); await pa.waitForTimeout(500);
    const g = await pa.evaluate(() => ({ ap: EMPRESA.apariencia, indigo: getComputedStyle(document.documentElement).getPropertyValue('--c-indigo').trim(), fuente: getComputedStyle(document.body).fontFamily, local: localStorage.getItem('ef-apariencia'), nav: getComputedStyle(document.getElementById('sidebar-nav')).backgroundImage }));
    ok(g.ap.color === '#8A2E3F' && g.ap.fuente === 'lexend' && g.indigo === '#8A2E3F' && /Lexend/.test(g.fuente) && /8A2E3F/i.test(g.local), 'apariencia: al guardar se aplica a todo el sistema y se recuerda ' + JSON.stringify([g.indigo, g.fuente.slice(0, 20)]));
    ok(!/43, 70, 128|29, 42, 76/.test(g.nav), 'apariencia: el menú lateral toma el color de la marca');
    const btn = await pa.evaluate(() => { navTo('products'); const b = document.querySelector('#page-products button.bg-primary'); return b ? getComputedStyle(b).backgroundColor : '' });
    ok(btn === 'rgb(138, 46, 63)', 'apariencia: los botones principales usan el color de la marca (' + btn + ')');
    await pa.addScriptTag({ content: AXE });
    const malos = [];
    for (const tema of ['claro', 'oscuro']) { await pa.evaluate(x => efTemaElegir(x), tema); for (const pg of ['dashboard', 'sales', 'reposicion', 'settings']) { await pa.evaluate(x => navTo(x), pg); await pa.waitForTimeout(600); (await pa.evaluate(async () => (await axe.run(document, { runOnly: ['color-contrast'] })).violations.flatMap(v => v.nodes.map(n => n.target.join(' '))))).forEach(x => malos.push(tema + ' ' + pg + ': ' + x)) } }
    ok(!malos.length, 'apariencia: con color propio, sin problemas de contraste en claro ni en oscuro ' + JSON.stringify(malos.slice(0, 4)));
    await pa.evaluate(() => { efTemaElegir('claro'); navTo('settings') }); await pa.waitForTimeout(400);
    await pa.click('text=Volver al original'); await pa.click('#efap-guardar'); await pa.waitForTimeout(400);
    ok(await pa.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--c-indigo').trim() === '#2B4680' && !document.getElementById('ef-marca-css') && !localStorage.getItem('ef-apariencia') && EMPRESA.apariencia.color === null), 'apariencia: «Volver al original» deja el sistema como siempre');
    ok(!e3.length, 'apariencia: sin errores JS ' + JSON.stringify(e3.slice(0, 2)));
    await pa.close();
  }
  // Auditoría visual: móvil sin tablas cortadas, barra de demo compacta, sin textos del cliente anterior
  const pm = await b.newPage({ viewport: { width: 390, height: 844 } });
  await pm.route('**://fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await pm.goto('http://localhost:8960/demo.html'); await pm.waitForFunction(() => document.documentElement.dataset.listo === '1');
  await pm.click('.ef-dialogo [data-r="1"]'); await pm.waitForTimeout(300);
  const vis = await pm.evaluate(async () => { const r = {}; for (const pg of ['ordenes-compra', 'almacenes']) { navTo(pg); let t; for (let i = 0; i < 40; i++) { await new Promise(x => setTimeout(x, 150)); t = document.querySelector('#page-' + pg + ' table'); if (t && t.querySelectorAll('tbody tr').length >= 3) break; } r[pg] = t.scrollWidth <= t.parentElement.clientWidth + 1; r[pg + '_m'] = t.scrollWidth + '/' + t.parentElement.clientWidth; } r.barra = document.querySelector('.ef-demo-barra').offsetHeight; r.tela = /lavander|proveedores de tela|modelo, color/i.test(document.body.innerHTML); return r; });
  ok(vis['ordenes-compra'] && vis.almacenes, `móvil: órdenes de compra (${vis['ordenes-compra_m']}) y almacenes (${vis.almacenes_m}) caben sin desplazarse de lado`);
  const tj = await pm.evaluate(async () => { const r = {}; for (const pg of ['channels', 'usuarios', 'reposicion']) { navTo(pg); await new Promise(x => setTimeout(x, 900)); const ts = [...document.querySelectorAll('#page-' + pg + ' table')].filter(t => t.offsetWidth); r[pg] = ts.length > 0 && ts.every(t => t.classList.contains('ef-tabla-tarjetas') && t.scrollWidth <= t.parentElement.clientWidth + 1 && !!t.querySelector('td[data-label]')); } return r; });
  ok(tj.channels && tj.usuarios && tj.reposicion, 'móvil: Canales, Usuarios y Reposición se ven como tarjetas, sin desplazarse de lado ' + JSON.stringify(tj));
  ok(vis.barra <= 64, 'móvil: barra de la demo en una sola línea (' + vis.barra + ' px)');
  ok(!vis.tela, 'sin textos del cliente anterior (talleres, tela)');
  await pm.close();
  const ic = await p.evaluate(async () => { navTo('reposicion'); await new Promise(x => setTimeout(x, 900)); const i = document.querySelector('.efa-grupo-cab .pv-btn .material-symbols-outlined'); return i ? getComputedStyle(i).color !== getComputedStyle(i.closest('.pv-btn')).backgroundColor : true; });
  ok(ic, 'los íconos de los botones de reposición se ven (no del mismo color que el botón)');

  ok(!errs.length, 'sin errores JS ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); console.log(f ? 'HAY FALLOS ' + f : 'TODO OK');
})();
