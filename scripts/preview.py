#!/usr/bin/env python3
"""Loopback-only preview with portable MIME types, including WebP on Windows."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
from urllib.parse import unquote


# Only files used by the public site. Never expose directory listings or the
# private review files that live alongside the site in this checkout.
PUBLIC_PATH = re.compile(
    r"/(?:index\.html|404\.html|favicon\.ico|wafer-segmentation\.webp"
    r"|assets/css/[\w-]+\.css|assets/js/[\w-]+\.js"
    r"|assets/fonts/[\w-]+\.(?:woff2|txt)"
    r"|assets/art/[\w-]+\.webp"
    r"|(?:images|assets/images(?:/covers)?)/[\w-]+\.(?:webp|jpe?g|png|svg|avif|gif))"
)


class PreviewHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".webp": "image/webp",
        ".svg": "image/svg+xml",
        ".ico": "image/x-icon",
        ".js": "text/javascript",
        ".css": "text/css",
        ".woff2": "font/woff2",
    }

    def send_head(self):
        # Both GET and HEAD pass through here.
        path = unquote(self.path.partition("?")[0])
        if path == "/":
            self.path = path = "/index.html"
        if not PUBLIC_PATH.fullmatch(path):
            self.send_error(404)
            return None
        file = Path(self.translate_path(self.path))
        if not file.is_file() or file.resolve() != file.absolute():
            self.send_error(404)
            return None
        # A local review should always reflect the current file and MIME type.
        if "If-Modified-Since" in self.headers:
            del self.headers["If-Modified-Since"]
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    handler = partial(PreviewHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 8765), handler) as server:
        print("Preview: http://127.0.0.1:8765 (Ctrl+C to stop)", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
