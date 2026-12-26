// Demo pública de APB ERP: la misma app, con una base de datos simulada en el navegador.
// No se conecta a Supabase ni a ningún servidor: todo vive en memoria y se reinicia al recargar.
// demo/generar.py inserta este archivo en demo.html junto con una copia de index.html.
(function () {
  'use strict';

  // ── Números aleatorios repetibles (la demo se ve igual cada vez) ──
  let semilla = 20261206;
  const azar = () => { semilla |= 0; semilla = (semilla + 0x6D2B79F5) | 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const entre = (a, b) => a + Math.floor(azar() * (b - a + 1));
  const uno = l => l[Math.floor(azar() * l.length)];
  const r2 = n => Math.round(n * 100) / 100;
  const DIA = 864e5, AHORA = Date.now();
  const hace = (dias, h = 10, m = 0) => { const d = new Date(AHORA - dias * DIA); d.setHours(h, m, 0, 0); return d.toISOString(); };

  // ── Fotos de producto dibujadas (SVG) para no usar fotos reales ──
  function foto(color, fondo, tipo, vista) {
    const sombra = 'rgba(0,0,0,.18)', costura = '#C8553D';
    const piezas = {
      bolsa: `<path d="M190 200h220l30 460H160z" fill="${color}"/><path d="M190 200h220v50H190z" fill="${sombra}"/><rect x="220" y="360" width="160" height="120" rx="14" fill="#fff" opacity=".85"/><path d="M250 420h100" stroke="${costura}" stroke-width="10" stroke-linecap="round"/>`,
      botella: `<path d="M270 130h60v70l40 60v400H230V260l40-60z" fill="${color}"/><rect x="262" y="110" width="76" height="34" rx="8" fill="${sombra}"/><rect x="240" y="380" width="120" height="140" rx="10" fill="#fff" opacity=".85"/><path d="M262 450h76" stroke="${costura}" stroke-width="10" stroke-linecap="round"/>`,
      lata: `<rect x="200" y="300" width="200" height="260" rx="26" fill="${color}"/><ellipse cx="300" cy="300" rx="100" ry="26" fill="${sombra}"/><rect x="220" y="370" width="160" height="110" rx="10" fill="#fff" opacity=".85"/><path d="M250 425h100" stroke="${costura}" stroke-width="10" stroke-linecap="round"/>`,
      caja: `<path d="M170 250l130-60 130 60v330l-130 60-130-60z" fill="${color}"/><path d="M300 310v330l130-60V250z" fill="${sombra}"/><path d="M170 250l130 60 130-60" fill="none" stroke="#fff" stroke-width="6" opacity=".6"/><rect x="195" y="360" width="80" height="90" rx="8" fill="#fff" opacity=".85"/>`,
      rollo: `<rect x="180" y="250" width="240" height="320" rx="30" fill="${color}"/><ellipse cx="300" cy="250" rx="120" ry="34" fill="#fff" opacity=".7"/><ellipse cx="300" cy="250" rx="34" ry="12" fill="${sombra}"/><rect x="210" y="380" width="180" height="90" rx="10" fill="#fff" opacity=".85"/>`,
    };
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800"><rect width="600" height="800" fill="${fondo}"/>${vista ? `<circle cx="300" cy="400" r="290" fill="#fff" opacity=".35"/>` : ''}<g transform="${vista ? 'translate(300 400) scale(1.35) translate(-300 -400)' : ''}">${piezas[tipo]}</g></svg>`;
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  }

  // ── Datos de ejemplo ──
  function crearDatos() {
    const S = {};
    S.empresa = [{ id: 1, razon_social: 'Comercial Aurora E.I.R.L.', nombre_comercial: 'Market Aurora', ruc: '20600000001', direccion: 'Av. Los Próceres 820, Lima', telefono: '999 000 111', correo: 'ventas@ejemplo.pe', logo_url: null, apariencia: {}, stock_bajo: 12, riesgo_unidades: 8, riesgo_dias: 3, tallas: ['Unidad', 'Caja'], usa_variantes: true, variante_nombre: 'Presentación', actualizado_en: hace(20) }];
    S.almacenes = [
      { id: 1, nombre: 'Almacén Principal', tipo: 'almacen', direccion: 'Av. Argentina 2500, Lima', activo: true },
      { id: 2, nombre: 'Tienda Centro', tipo: 'tienda', direccion: 'Jr. de la Unión 410, Lima', activo: true },
      { id: 3, nombre: 'Tienda Norte', tipo: 'tienda', direccion: 'Av. Universitaria 3100, Los Olivos', activo: true },
    ];
    S.canales = [
      { id: 1, nombre: 'Tienda física', color: '#2B4680', activo: true },
      { id: 2, nombre: 'WhatsApp', color: '#2F7A58', activo: true },
      { id: 3, nombre: 'Delivery', color: '#A65A24', activo: true },
      { id: 4, nombre: 'Web', color: '#6B4F8E', activo: true },
    ];
    const catalogo = [
      ['AR-001', 'Arroz extra 5 kg', 'Bolsa 5 kg', 'Abarrotes', null, 24.9, 'bolsa', '#E9DFC6'],
      ['AC-002', 'Aceite vegetal 1 L', 'Botella 1 L', 'Abarrotes', null, 11.5, 'botella', '#E6C34A'],
      ['LE-003', 'Leche evaporada 400 g', 'Lata 400 g', 'Lácteos', null, 4.2, 'lata', '#3E6FB0'],
      ['AZ-004', 'Azúcar rubia 1 kg', 'Bolsa 1 kg', 'Abarrotes', null, 4.8, 'bolsa', '#C9A27A'],
      ['FI-005', 'Fideos spaghetti 500 g', 'Bolsa 500 g', 'Abarrotes', null, 3.5, 'bolsa', '#D9B44A'],
      ['AT-006', 'Atún en trozos 170 g', 'Lata 170 g', 'Conservas', null, 6.9, 'lata', '#2F7A8C'],
      ['CA-007', 'Café instantáneo 200 g', 'Frasco 200 g', 'Desayuno', null, 18.9, 'botella', '#5B3A29'],
      ['GA-008', 'Gaseosa 3 L', 'Botella 3 L', 'Bebidas', null, 10.5, 'botella', '#B8323A'],
      ['AG-009', 'Agua mineral 2.5 L', 'Botella 2.5 L', 'Bebidas', null, 3.8, 'botella', '#8CC3E6'],
      ['DE-010', 'Detergente 2 kg', 'Bolsa 2 kg', 'Limpieza', null, 21.9, 'bolsa', '#4C69A3'],
      ['PH-011', 'Papel higiénico x12', 'Paquete x12', 'Limpieza', null, 15.9, 'rollo', '#F1F1EE'],
      ['GS-012', 'Galletas surtidas x6', 'Caja x6', 'Snacks', null, 5.5, 'caja', '#D7843E'],
    ];
    const fondos = ['#F4F2EC', '#EDF0F7', '#F8F7F3', '#EFEAE0'];
    S.productos = []; S.producto_imagenes = []; S.inventario = [];
    let img = 1, inv = 1;
    catalogo.forEach(([sku, nombre, modelo, cat, color, precio, tipo, tono], i) => {
      const id = i + 1;
      S.productos.push({ id, sku, nombre, modelo, categoria: cat, color, precio, costo: r2(precio * 0.72), imagen_url: '', activo: true, actualizado_en: hace(entre(1, 30)), precios_variante: { Caja: r2(precio * 11) }, unidades_variante: { Caja: 12 }, codigo_barras: '77500000' + String(10000 + id * 7).slice(-5) });
      const f = fondos[i % fondos.length];
      S.producto_imagenes.push({ id: img++, producto_id: id, url: foto(tono, f, tipo, false), orden: 0, creado_en: hace(40) });
      S.producto_imagenes.push({ id: img++, producto_id: id, url: foto(tono, '#DEE3EE', tipo, true), orden: 1, creado_en: hace(40) });
      for (const talla of ['Unidad', 'Caja']) for (const a of [1, 2, 3]) {
        let c = talla === 'Unidad' ? (a === 1 ? entre(60, 240) : entre(8, 60)) : (a === 1 ? entre(10, 40) : entre(0, 8));
        if (id % 5 === 0 && a !== 1) c = entre(0, talla === 'Unidad' ? 6 : 1);
        S.inventario.push({ id: inv++, producto_id: id, talla, cantidad: c, almacen_id: a });
      }
    });
    // Algunos productos con poco stock para que haya alertas
    S.inventario.filter(x => x.producto_id === 3 || x.producto_id === 9).forEach(x => { x.cantidad = Math.min(x.cantidad, 1); });

    const nombres = ['Lucía Ramos', 'Diego Paredes', 'Valeria Quispe', 'Andrés Salazar', 'Camila Torres', 'Renzo Huamán', 'Mariana Flores', 'Jorge Castillo', 'Daniela Rojas', 'Kevin Mendoza', 'Fiorella Vargas', 'Luis Chávez', 'Andrea Gutiérrez', 'Bruno Silva', 'Ximena Cárdenas', 'Sebastián Ríos', 'Alejandra Peña', 'Gabriel Soto', 'Nicole Paredes', 'Martín Aguilar', 'Sofía Espinoza', 'Rodrigo León', 'Carla Medina', 'Joaquín Vega', 'Paola Díaz'];
    S.clientes = nombres.map((n, i) => ({ id: i + 1, nombre: n, telefono: '9' + String(10000000 + i * 3791).slice(0, 8), email: null, creado_en: hace(60 - i) }));

    S.cajas = [
      { id: 1, almacen_id: 2, nombre: 'Caja 1', activa: true, creado_en: hace(50) },
      { id: 2, almacen_id: 2, nombre: 'Caja 2', activa: true, creado_en: hace(50) },
      { id: 3, almacen_id: 3, nombre: 'Caja 1', activa: true, creado_en: hace(50) },
    ];
    S.caja_turnos = []; S.venta_pagos = []; S.caja_movimientos = [];
    S.ventas = []; S.venta_items = [];
    const vendedores = { 2: ['Rosa Quispe', 'Carlos Ramos'], 3: ['Ana Torres'] };
    const turnoDe = {};
    const metodos = ['efectivo', 'efectivo', 'efectivo', 'yape_plin', 'yape_plin', 'tarjeta', 'transferencia'];
    let vid = 1, iid = 1, pid = 1, tid = 1, mid = 1;
    for (let d = 44; d >= 0; d--) {
      // Turnos de caja de los últimos 7 días (hoy, uno abierto por quien usa la demo)
      if (d <= 7) for (const [cajaId, alm] of [[1, 2], [3, 3]]) {
        const abierto = d === 0;
        const t = { id: tid++, caja_id: cajaId, almacen_id: alm, estado: abierto ? 'abierta' : 'cerrada', abierta_por: abierto && cajaId === 1 ? 'demo-usuario' : 'vendedor-' + alm, abierta_por_nombre: abierto && cajaId === 1 ? 'Visitante de la demo' : uno(vendedores[alm]), abierta_en: hace(d, 9, entre(0, 20)), monto_inicial: 150 };
        S.caja_turnos.push(t); turnoDe[d + '-' + alm] = t;
      }
      const nVentas = entre(3, 9) + (new Date(AHORA - d * DIA).getDay() === 6 ? 4 : 0);
      for (let k = 0; k < nVentas; k++) {
        const canal = uno([1, 1, 1, 2, 2, 3, 3, 4]);
        const alm = canal === 1 ? uno([2, 2, 3]) : uno([1, 1, 2]);
        const enTienda = alm !== 1;
        const est = d === 0 && azar() < 0.3 ? 'Pendiente' : azar() < 0.04 ? 'Devuelta' : azar() < 0.02 ? 'Cancelada' : 'Completada';
        const items = []; const n = azar() < 0.25 ? 2 : 1;
        for (let j = 0; j < n; j++) { const p = uno(S.productos); { const caja = azar() < 0.12; items.push({ p, talla: caja ? 'Caja' : 'Unidad', cantidad: caja ? 1 : uno([1, 1, 1, 2, 2, 3, 6]) }); } }
        const pu = x => x.talla === 'Caja' ? x.p.precios_variante.Caja : x.p.precio;
        const total = r2(items.reduce((a, x) => a + pu(x) * x.cantidad, 0));
        const turno = enTienda ? turnoDe[d + '-' + alm] : null;
        const id = vid++, fecha = hace(d, entre(10, 20), entre(0, 59));
        if (d === 0 && new Date(fecha) > new Date()) continue;
        S.ventas.push({ id, codigo: 'V-' + String(id).padStart(4, '0'), cliente_id: entre(1, S.clientes.length), canal_id: canal, almacen_id: alm, estado: est, total, fecha, registrado_por: null, turno_id: turno ? turno.id : null });
        items.forEach(x => S.venta_items.push({ id: iid++, venta_id: id, producto_id: x.p.id, talla: x.talla, cantidad: x.cantidad, precio_unitario: pu(x), costo_unitario: r2(x.p.costo * (x.talla === 'Caja' ? 12 : 1)) }));
        if (turno || azar() < 0.7) {
          const m = turno ? uno(metodos) : uno(['yape_plin', 'transferencia', 'tarjeta']);
          if (turno && m === 'efectivo' && azar() < 0.2) {
            const e = r2(Math.round(total * 0.5)); S.venta_pagos.push({ id: pid++, venta_id: id, turno_id: turno.id, metodo: 'efectivo', monto: e, operacion: null });
            S.venta_pagos.push({ id: pid++, venta_id: id, turno_id: turno.id, metodo: 'yape_plin', monto: r2(total - e), operacion: String(entre(100000, 999999)) });
          } else S.venta_pagos.push({ id: pid++, venta_id: id, turno_id: turno ? turno.id : null, metodo: m, monto: total, operacion: m === 'efectivo' ? null : String(entre(100000, 999999)) });
        }
      }
      // Movimientos y cierre de los turnos del día
      if (d <= 7) for (const alm of [2, 3]) {
        const t = turnoDe[d + '-' + alm];
        if (azar() < 0.6) S.caja_movimientos.push({ id: mid++, turno_id: t.id, tipo: 'salida', monto: uno([10, 15, 20, 25]), motivo: uno(['Taxi o delivery', 'Bolsas y empaques', 'Útiles de limpieza']), registrado_por_nombre: t.abierta_por_nombre, creado_en: hace(d, 14, 30) });
        if (azar() < 0.3) S.caja_movimientos.push({ id: mid++, turno_id: t.id, tipo: 'entrada', monto: 50, motivo: 'Sencillo para vuelto', registrado_por_nombre: t.abierta_por_nombre, creado_en: hace(d, 11, 0) });
        if (t.estado === 'cerrada') {
          const esp = esperado(S, t.id), dif = uno([0, 0, 0, 0, -10, 5, -2.5]);
          const contado = r2(esp + dif);
          t.estado = 'cerrada'; t.cerrada_en = hace(d, 21, 5); t.cerrada_por_nombre = t.abierta_por_nombre; t.efectivo_esperado = esp; t.efectivo_contado = contado; t.diferencia = r2(contado - esp);
          t.conteo = conteoDe(contado); t.nota_cierre = dif ? (dif < 0 ? 'Se dio vuelto de más a un cliente' : 'Sobró una moneda') : null;
        }
      }
    }
    S.proveedores = [
      { id: 1, nombre: 'Distribuidora del Norte S.A.C.', ruc: '20500000011', contacto: 'Rosa Medina', telefono: '988 000 001', email: 'pedidos@ejemplo-distribuidora.pe', condiciones: '30 días', rubro: 'Mercadería', plazo_pago_dias: 30, activo: true },
      { id: 2, nombre: 'Bebidas Andinas S.A.', ruc: '20500000022', contacto: 'Jorge Castro', telefono: '988 000 002', email: 'contacto@ejemplo-bebidas.pe', condiciones: 'Contado', rubro: 'Mercadería', plazo_pago_dias: 0, activo: true },
      { id: 3, nombre: 'Limpieza Total E.I.R.L.', ruc: '10400000033', contacto: 'Milagros Soto', telefono: '988 000 003', email: null, condiciones: '15 días', rubro: 'Mercadería', plazo_pago_dias: 15, activo: true },
      { id: 4, nombre: 'Transportes Rápidos Lima', ruc: '20500000044', contacto: 'Pedro Aguilar', telefono: '988 000 004', email: 'ventas@ejemplo-transportes.pe', condiciones: '30 días', rubro: 'Transporte y logística', plazo_pago_dias: 30, activo: true },
    ];
    S.ordenes_compra = []; S.orden_compra_items = [];
    [[1, 'Recibida', 30], [3, 'Recibida', 18], [3, 'Enviada', 6], [2, 'Enviada', 3], [4, 'Borrador', 1]].forEach(([prov, estado, d], i) => {
      const id = i + 1; let total = 0;
      for (let k = 0; k < entre(2, 4); k++) { const p = uno(S.productos), c = entre(24, 120), cu = p.costo; total += c * cu; S.orden_compra_items.push({ id: S.orden_compra_items.length + 1, orden_compra_id: id, producto_id: p.id, talla: 'Unidad', cantidad: c, costo_unitario: cu, cantidad_recibida: estado === 'Recibida' ? c : 0 }); }
      S.ordenes_compra.push({ id, codigo: 'OC-' + String(id).padStart(4, '0'), proveedor_id: prov, almacen_id: 1, estado, total: r2(total), fecha: hace(d), fecha_recepcion: estado === 'Recibida' ? hace(d - 2) : null, notas: null, registrado_por: null });
    });
    S.registro_eventos = []; S.perfiles = [];
    return S;
  }
  function esperado(S, tid) {
    const t = S.caja_turnos.find(x => x.id === tid);
    return r2(t.monto_inicial
      + S.venta_pagos.filter(p => p.turno_id === tid && p.metodo === 'efectivo').reduce((a, p) => a + p.monto, 0)
      + S.caja_movimientos.filter(m => m.turno_id === tid && m.tipo === 'entrada').reduce((a, m) => a + m.monto, 0)
      - S.caja_movimientos.filter(m => m.turno_id === tid && m.tipo !== 'entrada').reduce((a, m) => a + m.monto, 0));
  }
  function conteoDe(monto) {
    const c = {}; let resto = Math.round(monto * 100);
    for (const d of ['200', '100', '50', '20', '10', '5', '2', '1', '0.50', '0.20', '0.10']) { const v = Math.round(Number(d) * 100), n = Math.floor(resto / v); if (n) { c[d] = n; resto -= n * v; } }
    return c;
  }

  // ── Cada quien ve lo suyo: el personal de una tienda o almacén solo ve su ubicación (como las reglas RLS reales) ──
  function alcance(t, filas) {
    const P = typeof PERFIL !== 'undefined' ? PERFIL : null;
    if (!P || P.rol !== 'usuario' || !P.almacen_id || !['ventas', 'cajas', 'caja_turnos', 'inventario'].includes(t)) return filas;
    return filas.filter(r => r.almacen_id === undefined || r.almacen_id === P.almacen_id);
  }

  // ── Supabase simulado (subconjunto que usa la app) ──
  function instalarBase(S) {
    const ahora = () => new Date().toISOString();
    const DEF = {
      ordenes_compra: { estado: 'Borrador', total: 0, fecha: ahora, fecha_recepcion: null, notas: null },
      orden_compra_items: { cantidad_recibida: 0 }, almacenes: { activo: true }, proveedores: { activo: true }, productos: { activo: true, imagen_url: '' },
      ventas: { estado: 'Pendiente', total: 0, fecha: ahora }, clientes: { telefono: null, email: null }, producto_imagenes: { orden: 0, creado_en: ahora },
      cajas: { activa: true, creado_en: ahora }, registro_eventos: { creado: ahora, momento: ahora },
    };
    const nextId = t => S[t].reduce((m, r) => Math.max(m, typeof r.id === 'number' ? r.id : 0), 0) + 1;
    const conDef = (t, r) => { const o = { ...r }; for (const [k, v] of Object.entries(DEF[t] || {})) if (o[k] === undefined) o[k] = typeof v === 'function' ? v() : v; return o; };
    const busca = (t, id) => (S[t] || []).find(x => x.id === id) || null;
    function embebe(t, row, cols) {
      const o = { ...row };
      if (t === 'productos') {
        if (/inventario\(/.test(cols)) o.inventario = alcance('inventario', S.inventario).filter(i => i.producto_id === row.id).map(i => ({ talla: i.talla, cantidad: i.cantidad, almacen_id: i.almacen_id }));
        if (/producto_imagenes\(/.test(cols)) o.producto_imagenes = S.producto_imagenes.filter(i => i.producto_id === row.id).map(i => ({ id: i.id, url: i.url, orden: i.orden }));
      }
      if (t === 'ventas') {
        if (/clientes\(/.test(cols)) { const c = busca('clientes', row.cliente_id); o.clientes = c ? { nombre: c.nombre, telefono: c.telefono } : null; }
        if (/canales\(/.test(cols)) { const c = busca('canales', row.canal_id); o.canales = c ? { nombre: c.nombre } : null; }
        if (/almacenes\(/.test(cols)) { const a = busca('almacenes', row.almacen_id); o.almacenes = a ? { nombre: a.nombre } : null; }
        if (/venta_items\(/.test(cols)) o.venta_items = S.venta_items.filter(i => i.venta_id === row.id).map(i => ({ ...i, productos: busca('productos', i.producto_id) }));
        if (/venta_pagos\(/.test(cols)) o.venta_pagos = S.venta_pagos.filter(i => i.venta_id === row.id).map(i => ({ metodo: i.metodo, monto: i.monto, operacion: i.operacion }));
      }
      if (t === 'ordenes_compra') {
        if (/proveedores\(/.test(cols)) { const p = busca('proveedores', row.proveedor_id); o.proveedores = p ? { nombre: p.nombre } : null; }
        if (/almacenes\(/.test(cols)) { const a = busca('almacenes', row.almacen_id); o.almacenes = a ? { nombre: a.nombre } : null; }
        if (/orden_compra_items\(/.test(cols)) o.orden_compra_items = S.orden_compra_items.filter(i => i.orden_compra_id === row.id).map(i => ({ ...i, productos: /productos\(/.test(cols) ? busca('productos', i.producto_id) : undefined }));
      }
      return o;
    }
    function qb(t) {
      if (!S[t]) S[t] = [];
      const f = []; let cols = '*', opts = null, orden = null, lim = null, rango = null, modo = 'select', datos = null, devolver = false, uno_ = null;
      const filas = () => alcance(t, S[t]).filter(r => f.every(fn => fn(r)));
      async function run() {
        try {
          if (modo === 'insert') {
            const ins = (Array.isArray(datos) ? datos : [datos]).map(r => { const x = conDef(t, { id: nextId(t), ...r }); S[t].push(x); return x; });
            return { data: devolver ? (uno_ ? ins[0] : ins) : null, error: null };
          }
          if (modo === 'update') { const r = filas(); r.forEach(x => Object.assign(x, datos)); return { data: devolver ? (uno_ ? r[0] || null : r) : null, error: null }; }
          if (modo === 'delete') { const q = new Set(filas()); S[t] = S[t].filter(x => !q.has(x)); return { data: null, error: null }; }
          let r = filas();
          if (opts && opts.head) return { data: null, count: r.length, error: null };
          if (orden) r = [...r].sort((a, b) => (a[orden[0]] > b[orden[0]] ? 1 : a[orden[0]] < b[orden[0]] ? -1 : 0) * (orden[1] === false ? -1 : 1));
          const total = r.length;
          if (rango) r = r.slice(rango[0], rango[1] + 1);
          if (lim) r = r.slice(0, lim);
          r = r.map(x => embebe(t, x, cols));
          if (uno_ === 'single') return r.length ? { data: r[0], error: null } : { data: null, error: { message: 'No se encontró el registro', code: 'PGRST116' } };
          if (uno_ === 'maybe') return { data: r[0] || null, error: null };
          return { data: r, count: opts && opts.count ? total : null, error: null };
        } catch (e) { return { data: null, error: { message: e.message } }; }
      }
      const b = {
        select(c, o) { if (modo !== 'select') { devolver = true; return b; } cols = c || '*'; opts = o || null; return b; },
        eq(c, v) { f.push(r => r[c] === v); return b; }, neq(c, v) { f.push(r => r[c] !== v); return b; },
        gt(c, v) { f.push(r => r[c] > v); return b; }, gte(c, v) { f.push(r => r[c] >= v); return b; },
        lt(c, v) { f.push(r => r[c] < v); return b; }, lte(c, v) { f.push(r => r[c] <= v); return b; },
        in(c, vs) { f.push(r => vs.includes(r[c])); return b; }, is(c, v) { f.push(r => (r[c] ?? null) === v); return b; },
        not(c, op, v) { f.push(r => op === 'is' ? (r[c] ?? null) !== v : op === 'eq' ? r[c] !== v : true); return b; },
        ilike(c, pat) { const re = new RegExp('^' + String(pat).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*') + '$', 'i'); f.push(r => re.test(String(r[c] ?? ''))); return b; },
        or() { return b; }, match(o) { for (const [k, v] of Object.entries(o)) f.push(r => r[k] === v); return b; },
        order(c, o) { orden = [c, o && o.ascending]; return b; }, limit(n) { lim = n; return b; }, range(a, z) { rango = [a, z]; return b; },
        single() { uno_ = 'single'; return b; }, maybeSingle() { uno_ = 'maybe'; return b; }, abortSignal() { return b; },
        insert(d) { modo = 'insert'; datos = d; return b; }, upsert(d) { modo = 'insert'; datos = d; return b; },
        update(d) { modo = 'update'; datos = d; return b; }, delete() { modo = 'delete'; return b; },
        then(a, c) { return run().then(a, c); }, catch(c) { return run().catch(c); },
      };
      return b;
    }
    db.from = t => qb(t);
    const archivos = {}, urls = {};
    db.storage = { from(bucket) { return {
      async upload(p, file) { archivos[bucket + '/' + p] = file; return { data: { path: p }, error: null }; },
      getPublicUrl(p) { const k = bucket + '/' + p; if (!urls[k]) urls[k] = archivos[k] ? URL.createObjectURL(archivos[k]) : ''; return { data: { publicUrl: urls[k] } }; },
      async remove() { return { data: [], error: null }; }, async list() { return { data: [], error: null }; },
    }; } };
    db.channel = () => ({ on() { return this; }, subscribe() { return this; } });
    db.removeChannel = () => { };
    db.auth = { getSession: async () => ({ data: { session: null } }), getUser: async () => ({ data: { user: { id: 'demo-usuario', email: 'demo@ejemplo.pe' } } }), signOut: async () => ({}), signInWithPassword: async () => ({ error: null }), updateUser: async () => ({ error: { message: 'En la demo no se cambian contraseñas' } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() { } } } }) };
    db.rpc = async (f, a) => rpc(S, f, a || {});
  }

  // ── Funciones del servidor (resúmenes, ventas, cajas, compras) ──
  function rpc(S, f, a) {
    const ok = data => ({ data, error: null }), err = message => ({ data: null, error: { message } });
    const now = new Date().toISOString(), yo = 'demo-usuario', valida = v => v.estado === 'Completada' || v.estado === 'Pendiente';
    const enRango = v => (!a.p_desde || v.fecha >= a.p_desde) && (!a.p_hasta || v.fecha < a.p_hasta);
    const itemsDe = v => S.venta_items.filter(i => i.venta_id === v.id);
    const costoDe = i => { if (i.costo_unitario != null) return i.costo_unitario * i.cantidad; const p = S.productos.find(x => x.id === i.producto_id); return (p ? p.costo * (Number((p.unidades_variante || {})[i.talla]) || 1) : 0) * i.cantidad; };
    const nid = t => S[t].reduce((m, r) => Math.max(m, typeof r.id === 'number' ? r.id : 0), 0) + 1;
    if (f === 'resumen_ventas') {
      const V = alcance('ventas', S.ventas).filter(enRango), val = V.filter(valida), can = {};
      val.forEach(v => { can[v.canal_id] = (can[v.canal_id] || 0) + v.total; });
      return ok({ ingresos: r2(val.reduce((s, v) => s + v.total, 0)), pedidos: val.length, pendientes: V.filter(v => v.estado === 'Pendiente').length, devueltas: V.filter(v => v.estado === 'Devuelta').length, canceladas: V.filter(v => v.estado === 'Cancelada').length, todos: V.length, unidades: val.reduce((s, v) => s + itemsDe(v).reduce((x, i) => x + i.cantidad, 0), 0), costo: r2(val.reduce((s, v) => s + itemsDe(v).reduce((x, i) => x + costoDe(i), 0), 0)), canales: Object.entries(can).map(([k, v]) => ({ canal_id: Number(k), ingresos: r2(v) })) });
    }
    if (f === 'resumen_productos') {
      const m = {}; alcance('ventas', S.ventas).filter(enRango).filter(valida).forEach(v => itemsDe(v).forEach(i => { const x = m[i.producto_id] = m[i.producto_id] || { producto_id: i.producto_id, unidades: 0, ingresos: 0, costo: 0 }; x.unidades += i.cantidad; x.ingresos = r2(x.ingresos + i.cantidad * i.precio_unitario); x.costo = r2(x.costo + costoDe(i)); }));
      return ok(Object.values(m).sort((x, y) => y.ingresos - x.ingresos));
    }
    const agrupar = (clave, filtro) => { const m = {}; alcance('ventas', S.ventas).filter(enRango).filter(filtro || (() => true)).forEach(v => { const x = m[v[clave]] = m[v[clave]] || { [clave]: v[clave], pedidos: 0, unidades: 0, ingresos: 0, devueltas: 0 }; if (valida(v)) { x.pedidos++; x.unidades += itemsDe(v).reduce((s, i) => s + i.cantidad, 0); x.ingresos = r2(x.ingresos + v.total); } else if (v.estado === 'Devuelta') x.devueltas++; }); return Object.values(m); };
    if (f === 'resumen_canales') return ok(agrupar('canal_id'));
    if (f === 'resumen_tiendas') return ok(agrupar('almacen_id', v => (S.almacenes.find(x => x.id === v.almacen_id) || {}).tipo === 'tienda'));
    if (f === 'resumen_clientes') return ok(S.clientes.map(c => { const V = alcance('ventas', S.ventas).filter(v => v.cliente_id === c.id), val = V.filter(valida), cn = {}; val.forEach(v => { cn[v.canal_id] = (cn[v.canal_id] || 0) + 1; }); const top = Object.entries(cn).sort((x, y) => y[1] - x[1])[0]; const fechas = V.map(v => v.fecha).sort(); return { id: c.id, nombre: c.nombre, telefono: c.telefono, email: c.email, pedidos: val.length, total: r2(val.reduce((s, v) => s + v.total, 0)), devueltas: V.filter(v => v.estado === 'Devuelta').length, canal: top ? (S.canales.find(x => x.id === Number(top[0])) || {}).nombre : null, ultima: fechas.at(-1) || null, primera: fechas[0] || null }; }));
    if (f === 'resumen_observabilidad') return ok({ solicitudes: 0, exitosas: 0, fallidas: 0, e400: 0, e401_403: 0, e404: 0, e5xx: 0, timeouts: 0, sin_conexion: 0, errores_bd: 0, errores_pagina: 0, lentas: 0, promedio_ms: null, p95_ms: null, pendientes: 0, operaciones: 0, operaciones_fallidas: 0, usuarios: 1, err_5min: 0, err_hora_previa: 0, red_5min: 0, red_usuarios_5min: 0, timeouts_15min: 0, e5xx_15min: 0, p95_15min: null, escrituras_fallidas_seguidas: 0, escrituras_recientes: 0 });
    // Cajas
    const resumen = tid => { const t = S.caja_turnos.find(x => x.id === tid), c = S.cajas.find(x => x.id === t.caja_id), al = S.almacenes.find(x => x.id === t.almacen_id), pagos = {};
      S.venta_pagos.filter(p => p.turno_id === tid).forEach(p => { const x = pagos[p.metodo] = pagos[p.metodo] || { monto: 0, cantidad: 0, v: new Set() }; x.monto = r2(x.monto + p.monto); x.v.add(p.venta_id); });
      Object.values(pagos).forEach(x => { x.cantidad = x.v.size; delete x.v; });
      const sum = tp => r2(S.caja_movimientos.filter(m => m.turno_id === tid && m.tipo === tp).reduce((s, m) => s + m.monto, 0));
      return { turno_id: t.id, caja_id: t.caja_id, caja: c.nombre, tienda: al.nombre, almacen_id: t.almacen_id, estado: t.estado, abierta_por: t.abierta_por, abierta_por_nombre: t.abierta_por_nombre, abierta_en: t.abierta_en, cerrada_por_nombre: t.cerrada_por_nombre || null, cerrada_en: t.cerrada_en || null, monto_inicial: t.monto_inicial, pagos, ventas: S.ventas.filter(v => v.turno_id === tid).length, entradas: sum('entrada'), salidas: sum('salida'), devoluciones: sum('devolucion'), efectivo_esperado: t.estado === 'cerrada' ? t.efectivo_esperado : esperado(S, tid), efectivo_contado: t.efectivo_contado ?? null, diferencia: t.diferencia ?? null, conteo: t.conteo || null, nota_cierre: t.nota_cierre || null, movimientos: S.caja_movimientos.filter(m => m.turno_id === tid).map(m => ({ tipo: m.tipo, monto: m.monto, motivo: m.motivo, quien: m.registrado_por_nombre, en: m.creado_en })) }; };
    const sol = n => 'S/ ' + Number(n).toFixed(2);
    if (f === 'abrir_caja') { const c = S.cajas.find(x => x.id === a.p_caja_id); if (S.caja_turnos.some(t => t.abierta_por === yo && t.estado === 'abierta')) return err('Ya tienes una caja abierta. Ciérrala antes de abrir otra.'); const o = S.caja_turnos.find(t => t.caja_id === c.id && t.estado === 'abierta'); if (o) return err(`La ${c.nombre} ya está abierta por ${o.abierta_por_nombre}.`); const t = { id: nid('caja_turnos'), caja_id: c.id, almacen_id: c.almacen_id, estado: 'abierta', abierta_por: yo, abierta_por_nombre: 'Visitante de la demo', abierta_en: now, monto_inicial: r2(a.p_monto_inicial) }; S.caja_turnos.push(t); return ok({ turno_id: t.id, caja: c.nombre, tienda: S.almacenes.find(x => x.id === c.almacen_id).nombre }); }
    if (f === 'resumen_turno') return ok(resumen(a.p_turno_id));
    if (f === 'registrar_movimiento_caja') { if (a.p_tipo === 'salida' && a.p_monto > esperado(S, a.p_turno_id)) return err(`En la caja hay ${sol(esperado(S, a.p_turno_id))}; no alcanza para sacar ${sol(a.p_monto)}`); S.caja_movimientos.push({ id: nid('caja_movimientos'), turno_id: a.p_turno_id, tipo: a.p_tipo, monto: r2(a.p_monto), motivo: a.p_motivo, registrado_por_nombre: 'Visitante de la demo', creado_en: now }); return ok({ efectivo_esperado: esperado(S, a.p_turno_id) }); }
    if (f === 'cerrar_caja') { const t = S.caja_turnos.find(x => x.id === a.p_turno_id), cont = r2(Object.entries(a.p_conteo || {}).reduce((s, [d, n]) => s + Number(d) * n, 0)), esp = esperado(S, t.id); Object.assign(t, { estado: 'cerrada', cerrada_en: now, cerrada_por_nombre: 'Visitante de la demo', efectivo_esperado: esp, efectivo_contado: cont, diferencia: r2(cont - esp), conteo: a.p_conteo, nota_cierre: a.p_nota || null }); return ok(resumen(t.id)); }
    if (f === 'registrar_venta') {
      const p = a.p, alm = S.almacenes.find(x => x.id === p.almacen_id), tot = r2(p.items.reduce((s, i) => s + i.cantidad * i.precio_unitario, 0)), pag = r2((p.pagos || []).reduce((s, x) => s + x.monto, 0));
      if (alm.tipo === 'tienda') { if (!p.turno_id) return err('Abre una caja en esta tienda para registrar la venta'); if (pag !== tot) return err(`El pago (${sol(pag)}) no coincide con el total (${sol(tot)})`); } else if (pag > tot) return err('Lo pagado es mayor que el total');
      for (const i of p.items) { const inv = S.inventario.find(x => x.producto_id === i.producto_id && x.talla === i.talla && x.almacen_id === p.almacen_id); if (!inv || inv.cantidad < i.cantidad) { const pr = S.productos.find(x => x.id === i.producto_id); return { data: null, error: { message: `Stock insuficiente de ${pr ? pr.nombre : 'producto'} talla ${i.talla} (disponible: ${inv ? inv.cantidad : 0})`, code: 'P0001' } }; } }
      const id = nid('ventas'), cod = 'V-' + String(id).padStart(4, '0'); let cli = S.clientes.find(c => (p.cliente_telefono && c.telefono === p.cliente_telefono) || c.nombre === p.cliente_nombre); if (!cli) { cli = { id: nid('clientes'), nombre: p.cliente_nombre, telefono: p.cliente_telefono || null, email: null, creado_en: now }; S.clientes.push(cli); }
      const turno = alm.tipo === 'tienda' ? p.turno_id : null;
      S.ventas.push({ id, codigo: cod, cliente_id: cli.id, canal_id: p.canal_id, almacen_id: p.almacen_id, estado: p.estado || 'Pendiente', total: tot, fecha: now, registrado_por: yo, turno_id: turno });
      p.items.forEach(i => { const pr = S.productos.find(x => x.id === i.producto_id); S.venta_items.push({ id: nid('venta_items'), venta_id: id, producto_id: i.producto_id, talla: i.talla, cantidad: i.cantidad, precio_unitario: i.precio_unitario, costo_unitario: pr ? r2(pr.costo * (Number((pr.unidades_variante || {})[i.talla]) || 1)) : null }); S.inventario.find(x => x.producto_id === i.producto_id && x.talla === i.talla && x.almacen_id === p.almacen_id).cantidad -= i.cantidad; });
      (p.pagos || []).forEach(x => S.venta_pagos.push({ id: nid('venta_pagos'), venta_id: id, turno_id: turno, metodo: x.metodo, monto: r2(x.monto), operacion: x.operacion || null }));
      return ok({ id, codigo: cod, total: tot, pagado: pag, ya_procesada: false });
    }
    if (f === 'devolver_venta') { const v = S.ventas.find(x => x.id === a.p_venta_id), alm = S.almacenes.find(x => x.id === v.almacen_id), ef = r2(S.venta_pagos.filter(p => p.venta_id === v.id && p.metodo === 'efectivo').reduce((s, p) => s + p.monto, 0));
      if (v.estado === 'Devuelta' || v.estado === 'Cancelada') return err(`La venta ${v.codigo} ya está ${v.estado.toLowerCase()}`);
      if (ef > 0 && alm.tipo === 'tienda') { if (!a.p_turno_id) return err(`Abre tu caja para devolver ${sol(ef)} en efectivo`); if (ef > esperado(S, a.p_turno_id)) return err('En la caja no alcanza el efectivo para devolver'); S.caja_movimientos.push({ id: nid('caja_movimientos'), turno_id: a.p_turno_id, tipo: 'devolucion', monto: ef, motivo: (a.p_estado === 'Devuelta' ? 'Devolución de ' : 'Anulación de ') + v.codigo + (a.p_motivo ? ': ' + a.p_motivo : ''), venta_id: v.id, registrado_por_nombre: 'Visitante de la demo', creado_en: now }); }
      itemsDe(v).forEach(i => { const inv = S.inventario.find(x => x.producto_id === i.producto_id && x.talla === i.talla && x.almacen_id === v.almacen_id); if (inv) inv.cantidad += i.cantidad; else S.inventario.push({ id: nid('inventario'), producto_id: i.producto_id, talla: i.talla, almacen_id: v.almacen_id, cantidad: i.cantidad }); });
      v.estado = a.p_estado; return ok({ codigo: v.codigo, estado: a.p_estado, efectivo_devuelto: alm.tipo === 'tienda' ? ef : 0, otros_medios: 0 }); }
    // Órdenes de compra
    if (f === 'trasladar_stock') {
      const p = a.p, items = p.items || []; if (!p.origen_id || !p.destino_id || p.origen_id === p.destino_id) return err('Elige un origen y un destino distintos');
      for (const i of items) { const inv = S.inventario.find(x => x.producto_id === i.producto_id && x.talla === i.talla && x.almacen_id === p.origen_id); if (!inv || inv.cantidad < i.cantidad) { const pr = S.productos.find(x => x.id === i.producto_id); return err(`Stock insuficiente de ${pr ? pr.nombre : 'producto'} (${i.talla}) en el origen (disponible: ${inv ? inv.cantidad : 0})`); } }
      S.traslados = S.traslados || []; S.traslado_items = S.traslado_items || [];
      const id = S.traslados.length + 1, cod = 'T-' + String(id).padStart(4, '0'); S.traslados.push({ id, codigo: cod, origen_id: p.origen_id, destino_id: p.destino_id, notas: p.notas || null, creado_en: now });
      items.forEach(i => { S.traslado_items.push({ id: S.traslado_items.length + 1, traslado_id: id, producto_id: i.producto_id, talla: i.talla, cantidad: i.cantidad }); S.inventario.find(x => x.producto_id === i.producto_id && x.talla === i.talla && x.almacen_id === p.origen_id).cantidad -= i.cantidad; let d = S.inventario.find(x => x.producto_id === i.producto_id && x.talla === i.talla && x.almacen_id === p.destino_id); if (!d) { d = { id: nid('inventario'), producto_id: i.producto_id, talla: i.talla, almacen_id: p.destino_id, cantidad: 0 }; S.inventario.push(d); } d.cantidad += i.cantidad; });
      return ok({ id, codigo: cod, unidades: items.reduce((x, i) => x + i.cantidad, 0), ya_procesada: false });
    }
    if (f === 'crear_orden_compra') { const p = a.p, id = nid('ordenes_compra'), cod = 'OC-' + String(id).padStart(4, '0'), tot = r2((p.items || []).reduce((s, i) => s + i.cantidad * i.costo_unitario, 0)); S.ordenes_compra.push({ id, codigo: cod, proveedor_id: Number(p.proveedor_id), almacen_id: Number(p.almacen_id), estado: 'Borrador', total: tot, fecha: now, fecha_recepcion: null, notas: p.notas || null, registrado_por: yo }); (p.items || []).forEach(i => S.orden_compra_items.push({ id: nid('orden_compra_items'), orden_compra_id: id, producto_id: Number(i.producto_id), talla: i.talla, cantidad: i.cantidad, costo_unitario: i.costo_unitario, cantidad_recibida: 0 })); return ok({ id, codigo: cod, total: tot, ya_procesada: false }); }
    if (f === 'recibir_orden_compra') { const o = S.ordenes_compra.find(x => x.id === a.p_id); let u = 0; S.orden_compra_items.filter(i => i.orden_compra_id === o.id).forEach(i => { const pend = i.cantidad - i.cantidad_recibida; if (pend > 0) { const inv = S.inventario.find(x => x.producto_id === i.producto_id && x.talla === i.talla && x.almacen_id === o.almacen_id); if (inv) inv.cantidad += pend; else S.inventario.push({ id: nid('inventario'), producto_id: i.producto_id, talla: i.talla, almacen_id: o.almacen_id, cantidad: pend }); i.cantidad_recibida = i.cantidad; u += pend; } }); o.estado = 'Recibida'; o.fecha_recepcion = now; return ok({ id: o.id, codigo: o.codigo, unidades: u, ya_procesada: false }); }
    return ok([]);
  }

  // ── Usuarios de ejemplo (en la app real los gestiona una función del servidor) ──
  const USUARIOS = [
    { id: 'demo-usuario', email: 'demo@ejemplo.pe', nombre: 'Visitante de la demo', rol: 'administrador', permisos: {}, activo: true, super_admin: true },
    { id: 'u-rosa', email: 'rosa@ejemplo.pe', nombre: 'Rosa Quispe', rol: 'usuario', area: 'tienda', almacen_id: 2, permisos: { ventas: 'editar', clientes: 'ver', inventario: 'ver', dashboard: 'ver' }, activo: true, dni: '70000001', sexo: 'mujer' },
    { id: 'u-carlos', email: 'carlos@ejemplo.pe', nombre: 'Carlos Ramos', rol: 'usuario', area: 'tienda', almacen_id: 2, permisos: { ventas: 'editar', inventario: 'ver' }, activo: true, dni: '70000002', sexo: 'hombre' },
    { id: 'u-ana', email: 'ana@ejemplo.pe', nombre: 'Ana Torres', rol: 'usuario', area: 'tienda', almacen_id: 3, permisos: { ventas: 'editar', inventario: 'ver' }, activo: true, dni: '70000003', sexo: 'mujer' },
    { id: 'u-jorge', email: 'jorge@ejemplo.pe', nombre: 'Jorge Castillo', rol: 'usuario', area: 'almacen', almacen_id: 1, permisos: { inventario: 'editar', productos: 'editar', ordenes_compra: 'editar', proveedores: 'ver' }, activo: true, dni: '70000004', sexo: 'hombre' },
    { id: 'u-mariana', email: 'mariana@ejemplo.pe', nombre: 'Mariana Flores', rol: 'gerente', permisos: {}, activo: true, dni: '70000005', sexo: 'mujer' },
  ];

  // La demo nunca llama al servidor real: se reemplazan antes de que la app arranque.
  fnUsuarios = async b => b && b.accion === 'listar' ? { usuarios: USUARIOS } : { ok: true };
  cerrarSesion = async () => { location.reload(); };


  // ── Recorrido de la demo: barra superior, "Ver como" y bienvenida ──
  const ROLES_DEMO = [['demo-usuario', 'Administrador (todo)'], ['u-mariana', 'Gerente'], ['u-rosa', 'Vendedora · Tienda Centro'], ['u-jorge', 'Almacén principal']];
  async function verComo(id) {
    const u = USUARIOS.find(x => x.id === id); if (!u) return;
    PERFIL = { ...u };
    await cargarDatos(); pintarUsuario();
    const act = (document.querySelector('.page.active') || {}).id || '';
    const pag = act.replace('page-', '');
    navTo(pag && puedeVerPagina(pag) ? pag : primeraPaginaPermitida());
    try { efRefrescarVistas(); renderGreeting(); } catch (_) { }
    document.querySelectorAll('.ef-demo-rol').forEach(sel => sel.value = id);
    showToast(id === 'demo-usuario' ? 'Viendo como administrador' : `Viendo como ${u.nombre}: solo ve lo que su rol permite`);
  }
  window.efDemoVerComo = verComo;
  function barraDemo() {
    const main = document.querySelector('#app-shell main'); if (!main || main.querySelector('.ef-demo-barra')) return;
    const b = document.createElement('div'); b.className = 'ef-demo-barra'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Controles de la demo');
    b.innerHTML = `<span class="ef-demo-chip">Demo</span><p class="ef-demo-txt">Minimarket de ejemplo. Prueba todo: nada se guarda.</p>
      <label class="ef-demo-ver"><span>Ver como</span><select class="ef-demo-rol" aria-label="Ver como" onchange="efDemoVerComo(this.value)">${ROLES_DEMO.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
      <button type="button" class="ef-demo-btn" onclick="efDemoBienvenida()" aria-label="Recorrido" title="Recorrido guiado"><span class="material-symbols-outlined" aria-hidden="true">explore</span><span class="ef-demo-btn-t">Recorrido</span></button>
      <button type="button" class="ef-demo-btn" onclick="location.reload()" aria-label="Reiniciar" title="Reiniciar la demo"><span class="material-symbols-outlined" aria-hidden="true">restart_alt</span><span class="ef-demo-btn-t">Reiniciar</span></button>`;
    main.prepend(b);
  }
  function bienvenida() {
    const prev = document.activeElement, d = document.createElement('div'); d.className = 'ef-dialogo-fondo';
    const pasos = [
      ['point_of_sale', 'Vender en la caja', 'Registra una venta, cobra en efectivo o Yape y mira cómo baja el stock.', () => { navTo('caja'); setTimeout(() => abrirNuevoPedido(), 150); }],
      ['inventory_2', 'Revisar el stock', 'Cuánto hay de cada producto en cada tienda y qué hay que reponer.', () => navTo('inventory')],
      ['analytics', 'Ver cómo va el negocio', 'Ventas, margen, canales y productos que se estancan.', () => navTo('reports')],
      ['badge', 'Entrar como vendedora', 'Cada persona ve solo su tienda y lo que su rol permite.', () => verComo('u-rosa')],
    ];
    d.innerHTML = `<div class="ef-dialogo ef-demo-dlg" role="dialog" aria-modal="true" aria-labelledby="ef-demo-t">
      <p class="ef-demo-chip">Demo</p><h3 id="ef-demo-t">Bienvenido a APB ERP</h3>
      <p class="ef-demo-intro">Es el sistema real con datos de un minimarket de ejemplo. Elige por dónde empezar:</p>
      <div class="ef-demo-pasos">${pasos.map((p, i) => `<button type="button" class="ef-demo-paso" data-i="${i}"><span class="material-symbols-outlined" aria-hidden="true">${p[0]}</span><span><b>${p[1]}</b><small>${p[2]}</small></span></button>`).join('')}</div>
      <div class="ef-dialogo-botones"><button type="button" data-r="1" class="pv-btn">Explorar por mi cuenta</button></div></div>`;
    document.body.appendChild(d);
    const fin = () => { document.removeEventListener('keydown', tecla, true); d.remove(); prev && prev.focus && prev.focus({ preventScroll: true }); };
    const tecla = e => { if (e.key === 'Escape') { e.preventDefault(); fin(); } else if (e.key === 'Tab') { const f = [...d.querySelectorAll('button')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } };
    document.addEventListener('keydown', tecla, true);
    d.addEventListener('click', e => { const p = e.target.closest('.ef-demo-paso'); if (p) { fin(); pasos[+p.dataset.i][3](); } else if (e.target.closest('[data-r]') || e.target === d) fin(); });
    d.querySelector('.ef-demo-paso').focus({ preventScroll: true });
  }
  window.efDemoBienvenida = bienvenida;
  const css = document.createElement('style'); css.id = 'ef-demo-estilos';
  css.textContent = `.ef-demo-barra{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0 0 16px;padding:10px 12px;border:1px solid var(--c-indigo-tint,#DEE3EE);border-radius:12px;background:var(--c-indigo-soft,#EDF0F7);color:var(--c-ink,#1F2430)}
.ef-demo-chip{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:999px;background:var(--c-indigo,#2B4680);color:var(--c-surface,#fff);font-size:12px;font-weight:700;letter-spacing:.02em}
.ef-demo-txt{flex:1 1 180px;margin:0;font-size:13.5px;color:var(--c-ink-2,#3A3F4B)}
.ef-demo-ver{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--c-ink-2,#3A3F4B)}
.ef-demo-ver select{min-height:40px;padding:0 10px;border:1px solid var(--c-line,#E2DED4);border-radius:10px;background:#fff;font-size:13.5px;color:var(--c-ink,#1F2430)}
.ef-demo-btn{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 12px;border:1px solid var(--c-line,#E2DED4);border-radius:999px;background:var(--c-surface,#fff);font-size:13px;font-weight:600;color:var(--c-indigo,#2B4680)}
.ef-demo-btn .material-symbols-outlined{font-size:18px}
@media(hover:hover) and (pointer:fine){.ef-demo-btn:hover,.ef-demo-paso:hover{border-color:var(--c-indigo,#2B4680)}.ef-dialogo>.ef-demo-chip{color:var(--c-surface,#fff)}}
@media(max-width:640px){.ef-demo-barra{flex-wrap:nowrap;gap:8px;padding:8px;margin-bottom:12px}.ef-demo-txt,.ef-demo-ver>span,.ef-demo-btn-t{display:none}.ef-demo-ver{flex:1;min-width:0}.ef-demo-ver select{flex:1;min-width:0;width:100%}.ef-demo-btn{flex:none;justify-content:center;width:40px;padding:0}}
.ef-demo-dlg{max-width:520px!important}.ef-demo-dlg h3{margin-top:8px}
.ef-demo-intro{margin:6px 0 14px;color:var(--c-ink-2,#3A3F4B);font-size:14px}
.ef-demo-pasos{display:grid;gap:8px;margin-bottom:6px}
.ef-demo-paso{display:flex;align-items:flex-start;gap:12px;width:100%;padding:12px;border:1px solid var(--c-line,#E2DED4);border-radius:12px;background:var(--c-surface,#fff);text-align:left;transition:border-color .15s}
.ef-demo-paso .material-symbols-outlined{flex:none;display:grid;place-items:center;width:36px;height:36px;border-radius:10px;background:var(--c-indigo-soft,#EDF0F7);color:var(--c-indigo,#2B4680);font-size:20px}
.ef-demo-paso b{display:block;font-size:14.5px;color:var(--c-ink,#1F2430)}.ef-demo-paso small{display:block;margin-top:2px;font-size:13px;line-height:1.35;color:var(--c-ink-3,#5E5A52)}
.ef-demo-paso:focus-visible{outline:2px solid var(--c-indigo,#2B4680);outline-offset:2px}`;
  document.head.appendChild(css);

  // ── Arranque: entra sola como administradora de ejemplo ──
  window.addEventListener('load', async () => {
    try {
      const S = crearDatos();
      instalarBase(S);
      window.__DEMO_DATOS = S;
      PERFIL = { ...USUARIOS[0] };
      await cargarDatos();
      document.getElementById('app-shell').classList.add('active');
      document.getElementById('view-login').classList.remove('active');
      document.documentElement.classList.remove('ef-restaurando');
      const inicial = (location.hash || '#dashboard').slice(1);
      navTo(inicial === 'login' ? 'dashboard' : inicial);
      initAll(); pintarUsuario();
      document.querySelectorAll('div').forEach(e => { if (e.childNodes.length && /^\s*Base de datos conectada\s*$/.test(e.textContent)) [...e.childNodes].forEach(n => { if (n.nodeType === 3 && /Base de datos conectada/.test(n.textContent)) n.textContent = ' Demo · datos de ejemplo '; }); });
      document.documentElement.dataset.listo = '1';
      let visto = false; try { visto = !!sessionStorage.getItem('ef-demo-visto'); sessionStorage.setItem('ef-demo-visto', '1'); } catch (_) { }
      barraDemo();
      if (!visto) bienvenida();
    } catch (e) { console.error('No se pudo iniciar la demo', e); document.documentElement.dataset.listo = '1'; }
  });
})();
