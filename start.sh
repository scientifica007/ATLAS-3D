#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
exec python3 -u - <<'PY'
import http.server
import os
from pathlib import Path
import webbrowser

root = Path.cwd()
class Local(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def list_directory(self, path):
        return self.send_error(404)

    def send_head(self):
        target = Path(self.translate_path(self.path)).resolve()
        if target != root and (root not in target.parents or
                any(p.startswith(".") for p in target.relative_to(root).parts)):
            return self.send_error(404)
        return super().send_head()

def bind(port):
    return http.server.ThreadingHTTPServer(("127.0.0.1", port), Local)

try:
    server = bind(int(os.getenv("PORT", "8765")))
except OSError:
    if "PORT" in os.environ:
        raise
    server = bind(0)

url = "http://127.0.0.1:%d/" % server.server_port
print("ATLAS 3D  | ", url, " |  Ctrl+C to stop")
if not os.getenv("NO_BROWSER"):
    import threading
    threading.Thread(target=webbrowser.open, args=(url,), daemon=True).start()
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
finally:
    server.server_close()
PY
