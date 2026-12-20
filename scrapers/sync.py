"""Envía las facturas guardadas en este equipo a tu cuenta de FinanzasAPP."""
import base64
import json
import logging
import os
import urllib.error
import urllib.request
from typing import Any, Dict, List
from urllib.parse import urlparse

from parsing import to_date, to_status

logger = logging.getLogger(__name__)
MAX_PDF = 5 * 1024 * 1024
MAX_BATCH = 8 * 1024 * 1024
NAMES = {"AguasPlanalto": "Águas do Planalto"}


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    """Una redirección podría mandar la clave a otra web."""

    def redirect_request(self, *args, **kwargs):
        return None


def read_pdf(path: str, download_dir: str) -> str:
    """El PDF en base64, solo si está en la carpeta de descargas y es un PDF de verdad."""
    if not path:
        return ""
    real = os.path.realpath(path)
    if os.path.commonpath([real, os.path.realpath(download_dir)]) != os.path.realpath(download_dir) or not os.path.isfile(real):
        return ""
    if os.path.getsize(real) > MAX_PDF:
        return ""
    with open(real, "rb") as file:
        content = file.read()
    return base64.b64encode(content).decode() if b"%PDF-" in content[:1024] else ""


def to_payload(row: Dict[str, Any], download_dir: str) -> Dict[str, Any]:
    issued = to_date(str(row["fecha"] or ""))
    cents = round(float(row["importe"] or 0) * 100)
    if not issued or cents <= 0:
        raise ValueError("fecha o importe no válidos")
    # Las filas antiguas guardan el estado tal como lo mostraba la web.
    status = row["estado"] if row["estado"] in ("PAID", "PENDING") else to_status(str(row["estado"] or "")) or "PENDING"
    payload = {
        "provider": NAMES.get(row["compania"], row["compania"]), "number": str(row["numero_factura"])[:60], "issueDate": issued,
        "amount": f"{cents // 100},{cents % 100:02d}", "currency": "EUR", "status": status,
    }
    due = row.get("fecha_vencimiento")
    if due and due >= issued:
        payload["dueDate"] = due
    if pdf := read_pdf(row.get("archivo_pdf") or "", download_dir):
        payload["pdfBase64"] = pdf
    return payload


def send(app_url: str, token: str, rows: List[Dict[str, Any]], download_dir: str) -> Dict[str, int]:
    url = urlparse(app_url)
    if url.scheme != "https" and url.hostname not in ("localhost", "127.0.0.1"):
        raise ValueError("FINANZAS_URL debe empezar por https:// para no exponer tu clave")
    batches: List[List[Dict[str, Any]]] = [[]]
    size = skipped = 0
    for row in rows:
        try:
            payload = to_payload(row, download_dir)
        except ValueError as error:
            skipped += 1
            logger.warning("Factura %s de %s descartada: %s", row.get("id"), row.get("compania"), error)
            continue
        weight = len(payload.get("pdfBase64", "")) + 500
        if batches[-1] and (size + weight > MAX_BATCH or len(batches[-1]) >= 200):
            batches.append([])
            size = 0
        batches[-1].append(payload)
        size += weight
    totals = {"created": 0, "updated": 0, "skipped": skipped}
    opener = urllib.request.build_opener(_NoRedirect)
    for batch in filter(None, batches):
        request = urllib.request.Request(
            app_url.rstrip("/") + "/api/v1/invoices", data=json.dumps({"invoices": batch}).encode(), method="POST",
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
        )
        try:
            with opener.open(request, timeout=30) as response:
                result = json.load(response)
        except urllib.error.HTTPError as error:
            raise RuntimeError(f"La app ha rechazado el envío (HTTP {error.code}). " + ("Revisa tu clave de API." if error.code == 401 else "")) from None
        totals["created"] += result["created"]
        totals["updated"] += result["updated"]
    return totals
