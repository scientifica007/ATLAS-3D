#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
exec python3 -u - <<'PY'
import os, http.server, webbrowser
from functools import partial
class Local(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control','no-cache')
        super().end_headers()
    def list_directory(self, path):
        return self.send_error(404)
    def do_GET(self):
        if '/.' in self.translate_path(self.path): return self.send_error(404)
        return super().do_GET()
server = http.server.ThreadingHTTPServer(('127.0.0.1',int(os.getenv('PORT','8765'))),Local)
url = 'http://127.0.0.1:%d/' % server.server_port
print("ATLAS 3D  | ",url," |  Ctrl+C to stop")
if not os.getenv("NO_BROWSER"): webbrowser.open(url)
try: server.serve_forever()
except KeyboardInterrupt: pass
PY
