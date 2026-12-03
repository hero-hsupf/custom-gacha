"""Serve the static prototype locally, including through the managed preview."""
from argparse import ArgumentParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os


class PreviewHandler(SimpleHTTPRequestHandler):
    def log_message(self, message, *args):
        try:
            super().log_message(message, *args)
        except BrokenPipeError:
            # The preview can outlive the terminal that was reading its logs.
            pass


parser = ArgumentParser(description=__doc__)
parser.add_argument("--host", default="127.0.0.1")
parser.add_argument("--port", default=3000, type=int)
parser.add_argument("--strictPort", action="store_true", help="Fail if the requested port is unavailable (default).")
args = parser.parse_args()

os.chdir(Path(__file__).resolve().parent.parent)
with ThreadingHTTPServer((args.host, args.port), PreviewHandler) as server:
    print(f"Serving Custom Gacha at http://{args.host}:{server.server_port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
