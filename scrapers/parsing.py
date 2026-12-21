"""Lectura de lo que muestran las webs: importes, fechas, estados y tablas.

Regla de oro: si algo no se entiende se devuelve None. Nunca se inventa un 0
ni se guarda una fila a medias.
"""
import re
import unicodedata
from datetime import date
from typing import Dict, List, Optional

MONTHS = {
    "jan": 1, "fev": 2, "mar": 3, "abr": 4, "mai": 5, "jun": 6, "jul": 7, "ago": 8, "set": 9, "out": 10, "nov": 11, "dez": 12,
    "ene": 1, "feb": 2, "may": 5, "sep": 9, "oct": 10, "dic": 12,
}


def plain(text: str) -> str:
    """Minúsculas, sin tildes y con espacios simples."""
    text = unicodedata.normalize("NFD", text.replace("º", "").replace("ª", ""))
    text = "".join(c for c in text if not unicodedata.combining(c)).lower()
    return re.sub(r"\s+", " ", text).strip()


def to_cents(text: str) -> Optional[int]:
    """'1.234,56 €' → 123456 · '45.30 €' → 4530 · 'Fatura' → None"""
    value = re.sub(r"€|EUR|\s", "", text, flags=re.IGNORECASE)
    if not re.fullmatch(r"-?\d[\d.,]*", value):
        return None
    negative, value = value.startswith("-"), value.lstrip("-")
    # Los decimales son las 1 o 2 cifras tras el último separador; con 3 es separador de miles.
    match = re.fullmatch(r"(.*?)(?:[.,](\d{1,2}))?", value)
    whole, decimals = match.group(1), match.group(2) or ""
    if not re.fullmatch(r"\d+|\d{1,3}(?:\.\d{3})+|\d{1,3}(?:,\d{3})+", whole):
        return None
    cents = int(re.sub(r"[.,]", "", whole)) * 100 + int(decimals.ljust(2, "0"))
    return -cents if negative else cents


def to_date(text: str) -> Optional[str]:
    """Devuelve AAAA-MM-DD. Acepta 31/12/2026, 2026-12-31 y '31 dez 2026'."""
    text = plain(text)
    if match := re.search(r"\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b", text):
        year, month, day = map(int, match.groups())
    elif match := re.search(r"\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b", text):
        day, month, year = map(int, match.groups())
    elif match := re.search(r"\b(\d{1,2})\s+(?:de\s+)?([a-z]{3})[a-z]*\.?\s+(?:de\s+)?(\d{4})\b", text):
        day, month, year = int(match.group(1)), MONTHS.get(match.group(2), 0), int(match.group(3))
    else:
        return None
    try:
        return date(year, month, day).isoformat()
    except ValueError:
        return None


def to_status(text: str) -> Optional[str]:
    text = plain(text)
    if re.search(r"nao pag|por pagar|por liquidar|divida|pendent|pendient|vencid|atras|a pagamento", text):
        return "PENDING"
    if re.search(r"\bpag[oa]s?\b|liquidad|regularizad|cobrad", text):
        return "PAID"
    return None


def safe_filename(*parts: str) -> str:
    """El nombre viene de una web: solo letras, números y guiones, para que nunca pueda ser una ruta."""
    name = re.sub(r"[^A-Za-z0-9-]+", "_", "_".join(plain(p) for p in parts)).strip("_-")
    return f"{name[:100] or 'factura'}.pdf"


COLUMNS = {
    "vencimiento": r"limite|vencimento|pagar ate|pagamento ate",
    "estado": r"estado|situacao",
    "importe": r"valor|montante|importe|total",
    "fecha": r"data|emissao|fecha",
    "numero": r"^n\b|^n[.o]|numero|documento|fatura|factura",
}


def map_columns(headers: List[str]) -> Dict[str, int]:
    """Busca cada dato por el título de su columna, no por su posición."""
    found: Dict[str, int] = {}
    for field, pattern in COLUMNS.items():
        for index, header in enumerate(headers):
            if index not in found.values() and re.search(pattern, plain(header)):
                found[field] = index
                break
    return found


def read_row(columns: Dict[str, int], cells: List[str]) -> Dict[str, object]:
    """Convierte una fila en factura. Lanza ValueError diciendo qué falta, sin incluir los valores."""
    cell = lambda field: cells[columns[field]].strip() if field in columns and columns[field] < len(cells) else ""
    number, issued, cents = cell("numero"), to_date(cell("fecha")), to_cents(cell("importe"))
    problems = [name for name, ok in (
        ("número", bool(re.search(r"\d", number))), ("fecha", issued is not None), ("importe", cents is not None and cents > 0),
    ) if not ok]
    if problems:
        raise ValueError("no se reconoce: " + ", ".join(problems))
    return {
        "numero_factura": number,
        "fecha": issued,
        "fecha_vencimiento": to_date(cell("vencimiento")),
        "importe": cents / 100,
        "estado": to_status(cell("estado")) or "PENDING",
    }
