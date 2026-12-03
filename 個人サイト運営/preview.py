#!/usr/bin/env python3
from argparse import ArgumentParser
from errno import EADDRINUSE
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import subprocess

ROOT = Path(__file__).resolve().parent
SITE = ROOT / 'dist'
PACKED_MODELS = frozenset(json.loads((ROOT / 'compressed-models.json').read_text(encoding='utf-8')))


class PreviewHandler(SimpleHTTPRequestHandler):
    def list_directory(self, path):
        self.send_error(404)
        return None

    def send_head(self):
        requested = Path(self.translate_path(self.path))
        relative = requested.relative_to(SITE).as_posix()
        if relative not in PACKED_MODELS or requested.is_file():
            return super().send_head()

        # Fetch decompresses the response, yielding the original GLB.
        packed = requested.with_name(requested.name + '.gz')
        try:
            body = packed.open('rb')
        except OSError:
            self.send_error(404)
            return None

        self.send_response(200)
        self.send_header('Content-Type', 'model/gltf-binary')
        self.send_header('Content-Encoding', 'gzip')
        self.send_header('Content-Length', str(packed.stat().st_size))
        self.send_header('Last-Modified', self.date_time_string(packed.stat().st_mtime))
        self.end_headers()
        return body


def main():
    parser = ArgumentParser()
    parser.add_argument('--no-open', action='store_true')
    args = parser.parse_args()
    if not (SITE / 'home' / 'index.html').is_file():
        parser.exit(1, '同じフォルダの dist にサイトのファイルが見つかりません。\n')
    handler = partial(PreviewHandler, directory=str(SITE))
    try:
        server = ThreadingHTTPServer(('127.0.0.1', 8767), handler)
    except OSError as error:
        if error.errno != EADDRINUSE:
            raise
        server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    with server:
        url = f'http://127.0.0.1:{server.server_port}/home/'
        print(f'個人サイトのプレビュー {url}\n終了するには Control+C を押してください。', flush=True)
        if not args.no_open:
            subprocess.run(['/usr/bin/open', url], check=False)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
