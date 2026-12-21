import os
from dotenv import load_dotenv

# Todo se guarda junto a este archivo, se ejecute desde donde se ejecute.
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))

def _path(name: str, default: str) -> str:
    return os.path.join(BASE_DIR, os.getenv(name, default))

class Config:
    # MEO
    MEO_EMAIL = os.getenv("MEO_EMAIL")
    MEO_PASSWORD = os.getenv("MEO_PASSWORD")
    MEO_LOGIN_URL = os.getenv("MEO_LOGIN_URL", "https://cliente.meo.pt/pt/login")
    MEO_INVOICES_URL = os.getenv("MEO_INVOICES_URL", "https://cliente.meo.pt/faturas")
    MEO_HOME_URL = os.getenv("MEO_HOME_URL", "https://my.meo.pt/")
    
    # Aguas do Planalto
    AGUAS_EMAIL = os.getenv("AGUAS_EMAIL")
    AGUAS_PASSWORD = os.getenv("AGUAS_PASSWORD")
    AGUAS_LOGIN_URL = os.getenv("AGUAS_LOGIN_URL", "https://www.aquamatrix.pt/AguasPlanalto/Account/Login?ReturnUrl=%2fAguasTeja")
    AGUAS_BASE_URL = os.getenv("AGUAS_BASE_URL", "https://www.aquamatrix.pt/AguasPlanalto")
    
    # Santander Consumer
    SANTANDER_EMAIL = os.getenv("SANTANDER_EMAIL")
    SANTANDER_PASSWORD = os.getenv("SANTANDER_PASSWORD")
    SANTANDER_BASE_URL = os.getenv("SANTANDER_BASE_URL", "https://www.santanderconsumer.pt/")
    SANTANDER_LOGIN_URL = os.getenv("SANTANDER_LOGIN_URL", "https://clientes.santanderconsumer.pt/AuthAuthClientProvider/LoginForm.aspx")
    
    # Configuración General
    HEADLESS_MODE = os.getenv("HEADLESS_MODE", "True").lower() in ("true", "1", "yes")
    DB_NAME = _path("DB_NAME", "facturas.db")
    DOWNLOAD_DIR = _path("DOWNLOAD_DIR", "downloads")
    LOGS_DIR = _path("LOGS_DIR", "logs")
    SCREENSHOTS_DIR = _path("SCREENSHOTS_DIR", "screenshots")

    # Envío a la app (opcional)
    FINANZAS_URL = os.getenv("FINANZAS_URL", "http://localhost:3000")
    FINANZAS_API_TOKEN = os.getenv("FINANZAS_API_TOKEN")
    
    @staticmethod
    def validate():
        missing = []
        if not Config.MEO_EMAIL or not Config.MEO_PASSWORD: missing.append("MEO Credentials")
        if not Config.AGUAS_EMAIL or not Config.AGUAS_PASSWORD: missing.append("Aguas Planalto Credentials")
        if not Config.SANTANDER_EMAIL or not Config.SANTANDER_PASSWORD: missing.append("Santander Credentials")
        
        if missing:
            print(f"Advertencia: Faltan variables de entorno: {', '.join(missing)}")

# Asegurar que los directorios necesarios existan
for directory in [Config.DOWNLOAD_DIR, Config.LOGS_DIR, Config.SCREENSHOTS_DIR]:
    os.makedirs(directory, exist_ok=True)
