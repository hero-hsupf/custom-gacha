"""Verify the preview still responds after its terminal stops reading logs."""
from http.client import HTTPConnection
from pathlib import Path
from subprocess import PIPE, Popen
import sys
import unittest


class PreviewServerTest(unittest.TestCase):
    def test_requests_survive_closed_log_pipe(self):
        script = Path(__file__).resolve().parents[1] / "scripts" / "serve.py"
        with Popen([sys.executable, str(script), "--port", "0"], stdout=PIPE, stderr=PIPE, text=True) as server:
            try:
                port = int(server.stdout.readline().strip().rsplit(":", 1)[1])
                server.stderr.close()
                connection = HTTPConnection("127.0.0.1", port, timeout=3)
                try:
                    connection.request("GET", "/")
                    response = connection.getresponse()
                    self.assertEqual(response.status, 200)
                    self.assertIn(b'src/ui/app.js', response.read())
                finally:
                    connection.close()
            finally:
                server.terminate()
                server.wait(timeout=3)


if __name__ == "__main__":
    unittest.main()
