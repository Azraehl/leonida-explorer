"""Local server for the map that never lets the browser use stale files.

Python's plain `http.server` sends no caching rules, so browsers may keep old copies
of styles.css and the JS modules after you edit them. This one asks the browser to
re-check every file on each load (unchanged files still come back as a quick 304).

Usage (from the project folder):  python3 tools/serve.py [port]
"""
import functools
import http.server
import os
import sys


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    handler = functools.partial(NoCacheHandler, directory=root)
    with http.server.ThreadingHTTPServer(("127.0.0.1", port), handler) as httpd:
        print(f"Serving {root} at http://localhost:{port}")
        httpd.serve_forever()
