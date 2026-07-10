#!/bin/zsh
# Share Iqra Academy publicly via a Cloudflare quick tunnel.
# Usage: ./share.sh   (Ctrl+C to stop sharing)
cd "$(dirname "$0")"

python3 -m http.server 8788 &
SERVER_PID=$!
trap "kill $SERVER_PID" EXIT

echo "Starting public tunnel — your shareable URL will appear below:"
cloudflared tunnel --url http://localhost:8788
