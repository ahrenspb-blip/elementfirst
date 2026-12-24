# Genera demo.html: una copia de index.html que entra sola con datos de ejemplo y no se conecta a Supabase.
# Uso (desde la raíz del repositorio): python3 demo/generar.py
# Vuelve a ejecutarlo cada vez que cambie index.html para que la demo muestre la versión actual del ERP.
import pathlib, sys

raiz = pathlib.Path(__file__).resolve().parent.parent
html = (raiz / 'index.html').read_text(encoding='utf-8')
motor = (raiz / 'demo' / 'demo.js').read_text(encoding='utf-8')

def cambiar(viejo, nuevo, veces=1):
    global html
    n = html.count(viejo)
    if n != veces:
        sys.exit(f'No se pudo generar la demo: se esperaba {veces} vez "{viejo[:70]}" y hay {n}')
    html = html.replace(viejo, nuevo)

# 1) Sin Supabase: la librería se reemplaza por un cliente vacío; demo.js instala la base simulada.
cambiar('<script src="./vendor/supabase-js-2.45.4.js"></script>',
        '<script>window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})}})};</script>')
# 2) No se instala como app ni registra el service worker del ERP real.
cambiar('<link rel="manifest" href="./manifest.json">', '')
cambiar('navigator.serviceWorker.register("./sw.js").catch(()=>{})', 'void 0')
# 2b) La demo no consulta si hay un administrador: entra sola.
cambiar('async function revisarPrimerAcceso(){', 'async function revisarPrimerAcceso(){return;')
# 3) Título y descripción de la demo.
cambiar('<title>APB ERP — Gestión comercial</title>',
        '<title>APB ERP — Demo</title><meta name="description" content="Demo de APB ERP: ventas, inventario, cajas, compras y reportes para cualquier negocio, con datos de ejemplo.">')
if '</script>' in motor:
    sys.exit('demo.js no puede contener la etiqueta de cierre de script')
i = html.rfind('</body>')
html = html[:i] + '<script id="ef-demo">' + motor + '</script>' + html[i:]
(raiz / 'demo.html').write_text(html, encoding='utf-8')
print('demo.html generado', len(html), 'bytes')
