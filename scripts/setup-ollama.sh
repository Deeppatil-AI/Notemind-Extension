#!/usr/bin/env bash
# Fix Ollama CORS for NoteMind (macOS / Linux)
# Usage: chmod +x scripts/setup-ollama.sh && ./scripts/setup-ollama.sh

set -euo pipefail

ORIGINS='chrome-extension://*'
SHELL_RC=""

if [ -n "${ZSH_VERSION:-}" ] || [ -f "$HOME/.zshrc" ]; then
  SHELL_RC="$HOME/.zshrc"
elif [ -f "$HOME/.bashrc" ]; then
  SHELL_RC="$HOME/.bashrc"
else
  SHELL_RC="$HOME/.profile"
fi

echo "→ Adding OLLAMA_ORIGINS to $SHELL_RC"
if grep -q 'OLLAMA_ORIGINS' "$SHELL_RC" 2>/dev/null; then
  echo "  Already present in $SHELL_RC"
else
  echo "export OLLAMA_ORIGINS=\"$ORIGINS\"" >> "$SHELL_RC"
  echo "  Added export line"
fi

export OLLAMA_ORIGINS="$ORIGINS"

echo "→ Checking Ollama..."
if ! command -v ollama >/dev/null 2>&1; then
  echo "Ollama not found. Install from https://ollama.com/download"
  exit 1
fi

echo "→ Restarting Ollama (quit existing process first)..."
pkill ollama 2>/dev/null || true
sleep 2
ollama serve >/dev/null 2>&1 &
sleep 4

if curl -sf http://127.0.0.1:11434/api/tags >/dev/null; then
  echo "✓ Ollama is running"
else
  echo "! Ollama did not respond. Open the Ollama app manually, then reload NoteMind."
  exit 1
fi

echo "→ Checking Chrome extension CORS..."
STATUS=$(curl -s -o /dev/null -w '%{http_code}' \
  -X POST http://127.0.0.1:11434/api/chat \
  -H 'Origin: chrome-extension://notemind-setup-test' \
  -H 'Content-Type: application/json' \
  -d '{"model":"__cors_probe__","messages":[{"role":"user","content":"x"}],"stream":false}')

if [ "$STATUS" = "404" ]; then
  echo "✓ CORS configured for Chrome extensions"
elif [ "$STATUS" = "403" ]; then
  echo "✗ CORS still blocked. Quit Ollama completely and run this script again."
  exit 1
else
  echo "? CORS probe returned HTTP $STATUS"
fi

if ! ollama list 2>/dev/null | grep -q 'llama3.2'; then
  echo "→ Pulling llama3.2 (~2GB, one-time)..."
  ollama pull llama3.2
fi

echo ""
echo "Done! Reload NoteMind in Chrome and start recording."
