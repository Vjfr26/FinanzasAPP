import os
from dotenv import load_dotenv

# Cargar variables de entorno desde el archivo .env
load_dotenv()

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
    DB_NAME = os.getenv("DB_NAME", "facturas.db")
    DOWNLOAD_DIR = os.getenv("DOWNLOAD_DIR", "downloads")
    LOGS_DIR = os.getenv("LOGS_DIR", "logs")
    SCREENSHOTS_DIR = os.getenv("SCREENSHOTS_DIR", "screenshots")
    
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
