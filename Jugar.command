#!/bin/bash
# Nochevieja en la Mazmorra - modo fiesta local para Mac (doble clic).
cd "$(dirname "$0")"
echo
echo " ==============================================="
echo "    NOCHEVIEJA EN LA MAZMORRA - modo fiesta local"
echo " ==============================================="
echo
if ! command -v node >/dev/null 2>&1; then
  echo " [!] No encuentro Node.js. Instálalo desde https://nodejs.org y vuelve a abrir este archivo."
  read -n 1 -s -r -p " Pulsa una tecla para cerrar..."
  exit 1
fi
if [ ! -d node_modules ]; then
  echo " Primera vez: instalando lo necesario. Hace falta internet y tarda 1 o 2 minutos..."
  npm install --no-audit --no-fund || { echo " [!] Algo ha fallado. Haz una captura y mándasela a Claude."; read -n 1 -s -r; exit 1; }
fi
echo " Preparando el juego..."
npm run build --silent || { echo " [!] Algo ha fallado. Haz una captura y mándasela a Claude."; read -n 1 -s -r; exit 1; }
echo
echo " Todo listo. Se abrirá el navegador con la pantalla del QR."
echo " Si el Mac pregunta si aceptas conexiones entrantes para \"node\", pulsa Permitir."
echo " Los móviles tienen que estar en la MISMA wifi que este Mac."
echo
echo " Para terminar la fiesta, cierra esta ventana."
echo
(sleep 3 && open "http://localhost:3000/host") &
node server/index.js
