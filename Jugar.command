#!/bin/bash
# Nochevieja en la Mazmorra - modo fiesta local para Mac (doble clic).
cd "$(dirname "$0")"

fallo() {
  echo
  echo " [!] $1"
  echo "     Haz una captura de esta ventana y mándasela a Claude."
  read -n 1 -s -r -p " Pulsa una tecla para cerrar..."
  exit 1
}

echo
echo " ==============================================="
echo "    NOCHEVIEJA EN LA MAZMORRA - modo fiesta local"
echo " ==============================================="
echo

# Node.js: usa el del Mac si es la versión 20 o más nueva; si no, descarga uno
# solo para el juego (carpeta .node, sin contraseña de administrador).
export PATH="$PWD/.node/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
node_ok() {
  command -v node >/dev/null 2>&1 || return 1
  local mayor
  mayor=$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null) || return 1
  [ "${mayor:-0}" -ge 20 ]
}

if ! node_ok; then
  echo " No encuentro Node.js en este Mac. Lo descargo ahora (unos 50 MB, hace falta internet)..."
  case "${NV_TEST_ARCH:-$(uname -m)}" in
    arm64) arch=darwin-arm64 ;;
    x86_64) arch=darwin-x64 ;;
    *) arch=${NV_TEST_ARCH} ;;
  esac
  base="https://nodejs.org/dist/latest-v24.x"
  linea=$(curl -fsSL "$base/SHASUMS256.txt" | grep " node-v[0-9.]*-$arch.tar.gz\$") || fallo "No he podido conectar con nodejs.org. ¿Hay internet?"
  suma=${linea%% *}
  archivo=${linea##* }
  tmp=$(mktemp -d)
  curl -fL --progress-bar "$base/$archivo" -o "$tmp/$archivo" || fallo "La descarga de Node.js ha fallado."
  echo "$suma  $tmp/$archivo" | shasum -a 256 -c - >/dev/null 2>&1 || fallo "La descarga de Node.js ha llegado dañada. Vuelve a intentarlo."
  mkdir -p .node-nuevo && tar -xzf "$tmp/$archivo" -C .node-nuevo --strip-components 1 || fallo "No he podido descomprimir Node.js."
  [ -d .node ] && mv .node "$tmp/viejo"
  mv .node-nuevo .node
  rm -f "$tmp/$archivo"
  hash -r
  node_ok || fallo "Node.js no ha quedado bien instalado."
  echo " Node.js $(node -v) listo."
  echo
fi

if [ ! -d node_modules ]; then
  echo " Primera vez: instalando lo necesario. Hace falta internet y tarda 1 o 2 minutos..."
  npm install --no-audit --no-fund || fallo "No se ha podido instalar lo necesario."
fi
echo " Preparando el juego..."
npm run build --silent || fallo "No se ha podido preparar el juego."
echo
echo " Todo listo. Se abrirá el navegador con la pantalla del QR."
echo " Si el Mac pregunta si aceptas conexiones entrantes para \"node\", pulsa Permitir."
echo " Los móviles tienen que estar en la MISMA wifi que este Mac."
echo
echo " Para terminar la fiesta, cierra esta ventana."
echo
(sleep 3 && open "http://localhost:3000/host") &
node server/index.js
