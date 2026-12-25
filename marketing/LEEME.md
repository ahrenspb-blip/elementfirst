# Material de venta

Fuentes del video y del folleto que se publican en `landing/`.

- **Video** (`landing/apb-erp-demo.mp4`): con la demo servida en `http://localhost:8960`
  (`python3 pruebas/servidor.py 8960 .`), ejecuta `node marketing/grabar-video.js /tmp/video`
  y convierte el `.webm` resultante:
  `ffmpeg -ss 1.3 -i ENTRADA.webm -c:v libx264 -crf 22 -pix_fmt yuv420p -vf "scale=720:1280:flags=lanczos,fps=30" -movflags +faststart -an landing/apb-erp-demo.mp4`
- **Folleto** (`landing/apb-erp-folleto.pdf`): edita `folleto.html` y ejecuta `node marketing/generar-folleto.js`.
  Los QR llevan a la portada y a WhatsApp; si cambian, regénéralos (por ejemplo con el paquete `qrcode` de Python).
