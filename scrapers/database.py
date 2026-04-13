import sqlite3
import logging
from typing import Dict, Any, List

logger = logging.getLogger(__name__)

class Database:
    def __init__(self, db_name: str):
        self.db_name = db_name
        self._init_db()

    def _init_db(self):
        """Inicializa la base de datos y crea la tabla si no existe."""
        try:
            with sqlite3.connect(self.db_name) as conn:
                cursor = conn.cursor()
                cursor.execute('''
                    CREATE TABLE IF NOT EXISTS facturas (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        compania TEXT NOT NULL,
                        numero_factura TEXT UNIQUE NOT NULL,
                        fecha TEXT NOT NULL,
                        importe REAL NOT NULL,
                        estado TEXT NOT NULL,
                        archivo_pdf TEXT,
                        fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )
                ''')
                cursor.execute('''
                    CREATE TABLE IF NOT EXISTS creditos (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        compania TEXT NOT NULL,
                        contrato TEXT UNIQUE NOT NULL,
                        descripcion TEXT,
                        proxima_prestacion REAL,
                        proximo_debito TEXT,
                        fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )
                ''')
                conn.commit()
                logger.info(f"Base de datos {self.db_name} inicializada correctamente.")
        except sqlite3.Error as e:
            logger.error(f"Error inicializando la base de datos: {e}")
            raise

    def insert_factura(self, factura: Dict[str, Any]) -> bool:
        """
        Inserta una factura en la base de datos.
        Usa INSERT OR IGNORE para evitar duplicados por numero_factura.
        Retorna True si fue insertada (nueva), False si ya existía.
        """
        try:
            with sqlite3.connect(self.db_name) as conn:
                cursor = conn.cursor()
                cursor.execute('''
                    INSERT OR IGNORE INTO facturas 
                    (compania, numero_factura, fecha, importe, estado, archivo_pdf)
                    VALUES (?, ?, ?, ?, ?, ?)
                ''', (
                    factura['compania'],
                    factura['numero_factura'],
                    factura['fecha'],
                    factura['importe'],
                    factura['estado'],
                    factura.get('archivo_pdf', None)
                ))
                conn.commit()
                if cursor.rowcount > 0:
                    logger.info(f"Factura nueva insertada: {factura['numero_factura']}")
                    return True
                else:
                    logger.debug(f"Factura ya existente ignorada: {factura['numero_factura']}")
                    return False
        except sqlite3.Error as e:
            logger.error(f"Error insertando factura {factura.get('numero_factura')}: {e}")
            return False
            
    def insert_credito(self, credito: Dict[str, Any]) -> bool:
        """
        Inserta un crédito en la base de datos.
        Usa INSERT OR REPLACE para actualizar la información si el contrato ya existe.
        """
        try:
            with sqlite3.connect(self.db_name) as conn:
                cursor = conn.cursor()
                cursor.execute('''
                    INSERT OR REPLACE INTO creditos 
                    (compania, contrato, descripcion, proxima_prestacion, proximo_debito)
                    VALUES (?, ?, ?, ?, ?)
                ''', (
                    credito['compania'],
                    credito['contrato'],
                    credito.get('descripcion'),
                    credito.get('proxima_prestacion'),
                    credito.get('proximo_debito')
                ))
                conn.commit()
                if cursor.rowcount > 0:
                    logger.info(f"Crédito actualizado/insertado: {credito['contrato']}")
                    return True
                return False
        except sqlite3.Error as e:
            logger.error(f"Error insertando crédito {credito.get('contrato')}: {e}")
            return False

    def get_creditos(self) -> List[Dict[str, Any]]:
        """Obtiene todos los créditos almacenados."""
        try:
            with sqlite3.connect(self.db_name) as conn:
                conn.row_factory = sqlite3.Row
                cursor = conn.cursor()
                cursor.execute("SELECT * FROM creditos")
                rows = cursor.fetchall()
                return [dict(row) for row in rows]
        except sqlite3.Error as e:
            logger.error(f"Error obteniendo créditos: {e}")
            return []

    def get_facturas_pendientes(self) -> List[Dict[str, Any]]:
        """Obtiene todas las facturas en estado 'pendiente'."""
        try:
            with sqlite3.connect(self.db_name) as conn:
                conn.row_factory = sqlite3.Row
                cursor = conn.cursor()
                cursor.execute("SELECT * FROM facturas WHERE estado LIKE '%pendiente%' COLLATE NOCASE")
                rows = cursor.fetchall()
                return [dict(row) for row in rows]
        except sqlite3.Error as e:
            logger.error(f"Error obteniendo facturas pendientes: {e}")
            return []
