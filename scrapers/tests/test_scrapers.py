"""Pruebas sin conexión: no entran en ninguna web ni usan tus claves. Ejecutar: python -m unittest discover scrapers/tests"""
import json
import logging
import os
import sys
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import Database  # noqa: E402
from parsing import map_columns, read_row, safe_filename, to_cents, to_date, to_status  # noqa: E402
import sync  # noqa: E402

logging.disable(logging.CRITICAL)
INVOICE = {"compania": "MEO", "numero_factura": "FT 1", "fecha": "2026-12-01", "importe": 45.3, "estado": "PENDING", "archivo_pdf": ""}


class Parsing(unittest.TestCase):
    def test_amounts(self):
        for text, cents in {"45.30 €": 4530, "45,30 €": 4530, "1.234,56€": 123456, "1,234.56": 123456, "1.234 €": 123400, "12": 1200, "0,5": 50, "-3,10": -310,
                            "1 234,56 €": 123456, "Fatura": None, "": None, "12/04/2026": None, "1.2.3": None, "€": None, "1.23.456,00": None}.items():
            self.assertEqual(to_cents(text), cents, text)

    def test_dates(self):
        for text, day in {"31/12/2026": "2026-12-31", "2026-02-28": "2026-02-28", "5 de dezembro de 2026": "2026-12-05", "Emitida a 12 abr 2026": "2026-04-12",
                          "31/02/2026": None, "Fatura": None, "": None, "12 xyz 2026": None}.items():
            self.assertEqual(to_date(text), day, text)

    def test_status(self):
        for text, status in {"Pago": "PAID", "Paga": "PAID", "Não paga": "PENDING", "Por pagar": "PENDING", "Em dívida": "PENDING", "Liquidada": "PAID", "12/04/2026": None}.items():
            self.assertEqual(to_status(text), status, text)

    def test_filename_is_never_a_path(self):
        self.assertEqual(safe_filename("MEO", "../../etc/passwd"), "meo_etc_passwd.pdf")
        self.assertEqual(safe_filename("", "///"), "factura.pdf")

    def test_columns_by_title(self):
        columns = map_columns(["Tipo", "Nº Documento", "Contrato", "Data Emissão", "Data Limite", "Valor", "Estado"])
        self.assertEqual(columns, {"numero": 1, "fecha": 3, "vencimiento": 4, "importe": 5, "estado": 6})
        row = read_row(columns, ["Fatura", "FT 12/34", "107177", "01/04/2026", "20/04/2026", "45,30 €", "Por pagar"])
        self.assertEqual(row, {"numero_factura": "FT 12/34", "fecha": "2026-04-01", "fecha_vencimiento": "2026-04-20", "importe": 45.3, "estado": "PENDING"})

    def test_shifted_row_is_rejected(self):
        # Así se guardó la factura errónea: tipo en la fecha y contrato en el importe.
        with self.assertRaisesRegex(ValueError, "fecha"):
            read_row({"fecha": 0, "numero": 1, "importe": 2, "estado": 3}, ["Fatura", "123", "107177", "12/04/2026"])


class Storage(unittest.TestCase):
    def test_upsert_and_old_database(self):
        import sqlite3
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "f.db")
            with sqlite3.connect(path) as old:
                old.execute("CREATE TABLE facturas (id INTEGER PRIMARY KEY AUTOINCREMENT, compania TEXT NOT NULL, numero_factura TEXT UNIQUE NOT NULL, fecha TEXT NOT NULL, importe REAL NOT NULL, estado TEXT NOT NULL, archivo_pdf TEXT, fecha_registro TIMESTAMP)")
            db = Database(path)
            self.assertTrue(db.insert_factura({**INVOICE, "archivo_pdf": "a.pdf"}))
            self.assertFalse(db.insert_factura({**INVOICE, "estado": "PAID"}))
            rows = db.get_facturas()
            self.assertEqual([(r["estado"], r["archivo_pdf"]) for r in rows], [("PAID", "a.pdf")])
            self.assertEqual(db.get_facturas_pendientes(), [])


class Sync(unittest.TestCase):
    def serve(self, status, body):
        received = []

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self):
                received.append((self.path, self.headers["Authorization"], json.loads(self.rfile.read(int(self.headers["Content-Length"])))))
                self.send_response(status)
                self.send_header("Location", "http://127.0.0.1:9/robo")
                self.end_headers()
                self.wfile.write(json.dumps(body).encode())

            def log_message(self, *_):
                pass

        server = HTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        return f"http://127.0.0.1:{server.server_port}", received

    def test_sends_valid_rows_only(self):
        url, received = self.serve(200, {"created": 1, "updated": 0})
        with tempfile.TemporaryDirectory() as folder:
            pdf = os.path.join(folder, "a.pdf")
            with open(pdf, "wb") as file:
                file.write(b"%PDF-1.7 prueba")
            result = sync.send(url, "fin_x", [{**INVOICE, "archivo_pdf": pdf, "fecha_vencimiento": "2026-12-20"}, {**INVOICE, "fecha": "Fatura"}], folder)
        self.assertEqual(result, {"created": 1, "updated": 0, "skipped": 1})
        path, auth, body = received[0]
        self.assertEqual((path, auth), ("/api/v1/invoices", "Bearer fin_x"))
        self.assertEqual(body["invoices"], [{"provider": "MEO", "number": "FT 1", "issueDate": "2026-12-01", "amount": "45,30", "currency": "EUR", "status": "PENDING", "dueDate": "2026-12-20", "pdfBase64": "JVBERi0xLjcgcHJ1ZWJh"}])

    def test_never_reads_files_outside_downloads(self):
        with tempfile.TemporaryDirectory() as folder, tempfile.NamedTemporaryFile(suffix=".pdf") as outside:
            outside.write(b"%PDF-1.7")
            outside.flush()
            self.assertEqual(sync.read_pdf(outside.name, folder), "")

    def test_protects_the_token(self):
        with self.assertRaisesRegex(ValueError, "https"):
            sync.send("http://example.com", "fin_x", [INVOICE], "/tmp")
        url, received = self.serve(302, {})
        with self.assertRaisesRegex(RuntimeError, "302"):
            sync.send(url, "fin_x", [INVOICE], "/tmp")
        self.assertEqual(len(received), 1)

    def test_rejected_token(self):
        url, _ = self.serve(401, {})
        with self.assertRaisesRegex(RuntimeError, "clave"):
            sync.send(url, "fin_x", [INVOICE], "/tmp")


try:
    from playwright.sync_api import sync_playwright
    from aguas_planalto import AguasPlanaltoScraper
except ImportError:
    sync_playwright = None


@unittest.skipUnless(sync_playwright, "necesita Playwright")
class AguasTable(unittest.TestCase):
    """La página se carga desde un texto: no hay conexión con la web real."""

    def extract(self, html):
        with tempfile.TemporaryDirectory() as folder, sync_playwright() as p:
            browser = p.chromium.launch(headless=True, channel=os.getenv("PLAYWRIGHT_CHANNEL"))
            try:
                page = browser.new_page()
                page.context.set_offline(True)
                page.set_content(html)
                return AguasPlanaltoScraper("x", "x", True, folder)._extract_invoices(page)
            finally:
                browser.close()

    def test_reads_by_header_and_skips_bad_rows(self):
        rows = self.extract("""<table><thead><tr><th>Tipo</th><th>Nº Documento</th><th>Contrato</th><th>Data</th><th>Valor</th><th>Estado</th></tr></thead><tbody>
            <tr><td>Fatura</td><td>FT 1</td><td>107177</td><td>12/04/2026</td><td>45,30 €</td><td>Paga</td></tr>
            <tr><td>Fatura</td><td>FT 2</td><td>107177</td><td></td><td>sem valor</td><td></td></tr></tbody></table>""")
        self.assertEqual([(r["numero_factura"], r["fecha"], r["importe"], r["estado"]) for r in rows], [("FT 1", "2026-04-12", 45.3, "PAID")])

    def test_changed_table_is_an_error(self):
        with self.assertRaisesRegex(Exception, "columnas"):
            self.extract("<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>")


if __name__ == "__main__":
    unittest.main()
