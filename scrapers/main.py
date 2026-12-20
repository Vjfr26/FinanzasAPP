import logging
import os

# Facturas y registros contienen datos personales: solo los puede leer tu usuario.
os.umask(0o077)

from config import Config
from database import Database
from meo import MeoScraper
from aguas_planalto import AguasPlanaltoScraper
from santander import SantanderScraper
import sync

# Configurar el logging a nivel de toda la aplicación
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - [%(levelname)s] - %(name)s - %(message)s',
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler(f"{Config.LOGS_DIR}/finanzas_scraper.log", encoding='utf-8')
    ]
)
logger = logging.getLogger(__name__)

def main():
    logger.info("==========================================")
    logger.info("Iniciando Bot Extractor de Finanzas")
    logger.info("==========================================")

    try:
        # 1. Validar configuración
        Config.validate()
        
        # 2. Inicializar BD
        db = Database(Config.DB_NAME)
        
        # Scrapers
        invoice_scrapers = []
        credit_scrapers = []
        
        if Config.MEO_EMAIL:
            invoice_scrapers.append(MeoScraper(Config.MEO_EMAIL, Config.MEO_PASSWORD, Config.HEADLESS_MODE, Config.DOWNLOAD_DIR))
        
        if Config.AGUAS_EMAIL:
            invoice_scrapers.append(AguasPlanaltoScraper(Config.AGUAS_EMAIL, Config.AGUAS_PASSWORD, Config.HEADLESS_MODE, Config.DOWNLOAD_DIR))

        if Config.SANTANDER_EMAIL:
            credit_scrapers.append(SantanderScraper(Config.SANTANDER_EMAIL, Config.SANTANDER_PASSWORD, Config.HEADLESS_MODE, Config.DOWNLOAD_DIR))
            
        # Facturas
        total_facturas_nuevas = 0
        for scraper in invoice_scrapers:
            logger.info(f"--- Ejecutando: {scraper.compania} ---")
            try:
                facturas = scraper.run()
                for f in facturas:
                    if db.insert_factura(f): total_facturas_nuevas += 1
                logger.info(f"✔ {scraper.compania}: {len(facturas)} procesadas.")
            except Exception as e:
                logger.error(f"❌ Error en {scraper.compania}: {e}")

        # Créditos
        total_creditos_actualizados = 0
        for scraper in credit_scrapers:
            logger.info(f"--- Ejecutando: {scraper.compania} ---")
            try:
                creditos = scraper.run()
                for c in creditos:
                    if db.insert_credito(c): total_creditos_actualizados += 1
                logger.info(f"✔ {scraper.compania}: {len(creditos)} procesados.")
            except Exception as e:
                logger.error(f"❌ Error en {scraper.compania}: {e}")

        # Summary
        logger.info("==========================================")
        logger.info(f"Resumen: {total_facturas_nuevas} facturas nuevas, {total_creditos_actualizados} créditos actualizados.")
        
        # Reporte rápido
        creditos_activos = db.get_creditos()
        if creditos_activos:
            logger.info("--- Estado de Créditos ---")
            for c in creditos_activos:
                logger.info(f"  -> {c['descripcion']} | Próxima cuota: {c['proximo_debito'] or 'sin fecha'}")

        pendientes = db.get_facturas_pendientes()
        if pendientes:
            logger.warning(f"¡ATENCIÓN! Tienes {len(pendientes)} factura(s) marcada(s) como PENDIENTE.")

        if Config.FINANZAS_API_TOKEN:
            result = sync.send(Config.FINANZAS_URL, Config.FINANZAS_API_TOKEN, db.get_facturas(), Config.DOWNLOAD_DIR)
            logger.info(f"Enviado a FinanzasAPP: {result['created']} nuevas, {result['updated']} actualizadas, {result['skipped']} descartadas.")
        else:
            logger.info("Sin FINANZAS_API_TOKEN: las facturas se quedan solo en este equipo.")
            
    except Exception as e:
        logger.error(f"Error fatal: {e}", exc_info=True)
    finally:
        logger.info("==========================================")
        logger.info("Ejecución finalizada")

if __name__ == "__main__":
    main()
