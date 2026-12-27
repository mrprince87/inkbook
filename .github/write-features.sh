#!/usr/bin/env bash
set -euo pipefail
runtime=$(mktemp -d "$RUNNER_TEMP/inkbook-model.XXXXXXXX")
download() {
  curl -fsSL --proto '=https' --retry 2 --max-time 240 "$1" -o "$runtime/$2"
  echo "$3  $runtime/$2" | sha256sum --check
}

# Run only when public store copy changes. No external inference service or API keys.
download https://github.com/ggml-org/llama.cpp/releases/download/b13728/llama-b13728-bin-ubuntu-x64.tar.gz \
  llama.tar.gz c3522f56f9283d598c215741ce1e3ef1fc9f1e04ddd056a886d3e3daa7562e47
download https://huggingface.co/Qwen/Qwen3-4B-GGUF/resolve/bc640142c66e1fdd12af0bd68f40445458f3869b/Qwen3-4B-Q4_K_M.gguf \
  model.gguf 7485fe6f11af29433bc51cab58009521f205840f5b4ae3a32fa7f92e8534fdf5
tar -xzf "$runtime/llama.tar.gz" -C "$runtime"
server=$(find "$runtime" -name llama-server -type f -print -quit)
test -n "$server"
LD_LIBRARY_PATH="$(dirname "$server")" "$server" -m "$runtime/model.gguf" \
  --host 127.0.0.1 --port 8080 --reasoning off -c 12288 -np 1 > "$runtime/server.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for i in {1..90}; do
  if curl -fs http://127.0.0.1:8080/health >/dev/null; then
    node features.mjs "$RUNNER_TEMP/feature-source.json"
    exit 0
  fi
  kill -0 "$pid" 2>/dev/null || break
  sleep 1
done
tail -20 "$runtime/server.log"
exit 1
