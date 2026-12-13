#!/usr/bin/env python3
"""Preview the site locally with clean URLs, like GitHub Pages: python3 serve.py [port]  ->  http://localhost:8830"""
import http.server, os, sys
from pathlib import Path

ROOT = Path(__file__).parent.resolve()

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(ROOT), **k)

    def send_head(self):
        path = self.path.split('?', 1)[0].split('#', 1)[0]
        f = (ROOT / path.lstrip('/')).resolve()
        if ROOT not in f.parents and f != ROOT:
            self.send_error(403); return None
        if not f.exists() and not path.endswith('/') and (ROOT / (path.lstrip('/') + '.html')).exists():
            self.path = path + '.html'
        elif not f.exists():
            body = (ROOT / '404.html').read_bytes()
            self.send_response(404); self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(body))); self.end_headers()
            self.wfile.write(body); return None
        return super().send_head()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, *a):
        pass

if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8830
    print(f'Pipix preview: http://localhost:{port}')
    http.server.ThreadingHTTPServer.request_queue_size = 64  # the default 5 resets connections when several test browsers load at once
    http.server.ThreadingHTTPServer(('127.0.0.1', port), H).serve_forever()
