# Sirve el repositorio con las cabeceras de vercel.json (incluida la regla propia de /demo.html).
import http.server, json, sys, functools
puerto, carpeta = int(sys.argv[1]), sys.argv[2]
reglas = json.load(open(carpeta + '/vercel.json'))['headers']
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        for r in reglas:
            if r['source'] == '/(.*)' or self.path.split('?')[0] == r['source']:
                for h in r['headers']: self.send_header(h['key'], h['value'])
        super().end_headers()
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(('', puerto), functools.partial(H, directory=carpeta)).serve_forever()
