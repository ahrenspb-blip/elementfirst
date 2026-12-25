#!/bin/sh
# Corre todas las pruebas contra una copia local del sitio. Uso: cd pruebas && npm test
set -u
RAIZ=$(cd "$(dirname "$0")/.." && pwd); SALIDA=${SALIDA:-$(mktemp -d)}; PUERTO=8960
python3 "$RAIZ/pruebas/servidor.py" $PUERTO "$RAIZ" >/dev/null 2>&1 & SRV=$!
trap 'kill $SRV 2>/dev/null' EXIT
sleep 1; FALLO=0
cp "$RAIZ/demo.html" "$SALIDA/demo.antes"; python3 "$RAIZ/demo/generar.py" >/dev/null && cmp -s "$RAIZ/demo.html" "$SALIDA/demo.antes" || { echo "FALLA demo.html no está al día: ejecuta python3 demo/generar.py"; FALLO=1; }
for t in test_demo test_rol test_nuevo test_analitica test_landing auditoria; do
  echo "── $t"
  node "$RAIZ/pruebas/$t.js" "$SALIDA" > "$SALIDA/$t.log" 2>&1; c=$?
  tail -n 4 "$SALIDA/$t.log"
  if [ $c -ne 0 ] || grep -q "HAY FALLOS\|^FALLA" "$SALIDA/$t.log"; then echo "   ✗ $t falló"; FALLO=1; fi
done
echo "Capturas y registros en $SALIDA"; exit $FALLO
