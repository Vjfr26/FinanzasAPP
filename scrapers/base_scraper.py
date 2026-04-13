import logging
import os
from enum import Enum
from typing import List, Dict, Any
from config import Config
from playwright_stealth import Stealth

class ScraperState(Enum):
    INIT = "INIT"
    CHECK_SESSION = "CHECK_SESSION"
    LOGIN = "LOGIN"
    LOGIN_USER = "LOGIN_USER"
    LOGIN_PASS = "LOGIN_PASS"
    NAVIGATE = "NAVIGATE"
    EXTRACT = "EXTRACT"
    DOWNLOAD = "DOWNLOAD"
    DONE = "DONE"
    ERROR = "ERROR"

class BaseScraper:
    def __init__(self, compania: str, email: str, password: str, headless: bool = True, download_dir: str = 'downloads', use_stealth: bool = True):
        self.compania = compania
        self.email = email
        self.password = password
        self.headless = headless
        self.download_dir = download_dir
        self.use_stealth = use_stealth
        self.state = ScraperState.INIT
        self.logger = logging.getLogger(self.__class__.__name__)
        
        os.makedirs(self.download_dir, exist_ok=True)

    def _set_state(self, state: ScraperState):
        self.state = state
        self.logger.info(f"[{self.compania}] [STATE] → {state.value}")

    def _apply_stealth(self, page):
        if self.use_stealth:
            try:
                Stealth().apply_stealth_sync(page)
            except Exception as e:
                self.logger.warning(f"No se pudo aplicar modo stealth: {e}")

    def _handle_cookies(self, page):
        """Busca y acepta banners de cookies comunes."""
        cookie_selectors = [
            "#cookiescript_accept",
            "#onetrust-accept-btn-handler",
            "button:has-text('Aceitar')",
            "button:has-text('Aceptar')",
            "button:has-text('Accept')",
            "button:has-text('Aceito')",
            "#CybotCookiebotDialogBodyLevelButtonLevelOptinAllowAll",
            ".accept-cookies",
            "#accept-cookies"
        ]
        for selector in cookie_selectors:
            try:
                element = page.locator(selector).first
                if element.is_visible(timeout=3000):
                    self.logger.info(f"Aceptando cookies con selector: {selector}")
                    element.click()
                    page.wait_for_timeout(1000)
            except:
                continue

    def _clean_amount(self, amount_str: str) -> float:
        cleaned = amount_str.replace("€", "").replace("EUR", "").strip()
        cleaned = cleaned.replace(".", "").replace(",", ".")
        try:
            return float(cleaned)
        except:
            self.logger.warning(f"No se pudo convertir importe: {amount_str}")
            return 0.0

    def _download_pdf(self, page, download_btn, identifier):
        self._set_state(ScraperState.DOWNLOAD)
        try:
            with page.expect_download() as download_info:
                download_btn.click()
            download = download_info.value
            file_name = f"{self.compania}_{identifier.replace(' ', '_')}.pdf"
            file_path = os.path.join(self.download_dir, file_name)
            download.save_as(file_path)
            self.logger.info(f"✔ PDF guardado: {file_name}")
            return file_path
        except Exception as e:
            self.logger.warning(f"Error descargando PDF ({identifier}): {e}")
            return ""

    def take_screenshot(self, page, name: str):
        path = os.path.join(Config.SCREENSHOTS_DIR, f"{self.compania.lower()}_{name}.png")
        page.screenshot(path=path)
        self.logger.info(f"Captura de pantalla guardada: {path}")
        return path
