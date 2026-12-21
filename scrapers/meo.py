from typing import List, Dict, Any
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeoutError
from base_scraper import BaseScraper, ScraperState
from config import Config
from parsing import read_row

class MeoScraper(BaseScraper):
    def __init__(self, email: str, password: str, headless: bool = False, download_dir: str = 'downloads'):
        super().__init__("MEO", email, password, headless, download_dir)
        
        # Selectores
        self.selector_email_input = "input[type='email']"
        self.selector_password_input = "input[type='password']"
        self.selector_login_button = "button[type='submit']"

    def run(self) -> List[Dict[str, Any]]:
        self._set_state(ScraperState.INIT)
        facturas = []

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=self.headless)
            context = browser.new_context(
                accept_downloads=True,
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
            )
            page = context.new_page()
            self._apply_stealth(page)

            try:
                self._login(page)
                self._navigate_to_invoices(page)
                facturas = self._extract_invoices(page)
                self._set_state(ScraperState.DONE)
            except PlaywrightTimeoutError as e:
                self._set_state(ScraperState.ERROR)
                self.logger.error(f"Timeout: {e}")
                self.take_screenshot(page, "timeout_error")
            except Exception as e:
                self._set_state(ScraperState.ERROR)
                self.logger.exception(f"Error crítico: {e}")
                self.take_screenshot(page, "fatal_error")
            finally:
                browser.close()

        return facturas

    def _login(self, page):
        self._set_state(ScraperState.CHECK_SESSION)
        page.goto(Config.MEO_HOME_URL, wait_until="domcontentloaded")

        if self._is_logged_in(page):
            self.logger.info("✔ Sesión ya activa")
            return

        self._set_state(ScraperState.LOGIN)
        page.goto(Config.MEO_LOGIN_URL, wait_until="load")
        self._handle_cookies(page)

        # Rellenar credenciales con pequeños retrasos
        page.wait_for_selector(self.selector_email_input)
        page.fill(self.selector_email_input, self.email)
        page.wait_for_timeout(500)
        page.fill(self.selector_password_input, self.password)
        page.wait_for_timeout(500)
        
        page.click(self.selector_login_button)
        page.wait_for_timeout(5000)

        # Detectar hCaptcha
        if page.locator("iframe[src*='hcaptcha']").count() > 0 or "hcaptcha" in page.content().lower():
            if self.headless:
                raise Exception(
                    "MEO pide comprobar que eres una persona. Ejecútalo con HEADLESS_MODE=False y resuélvelo tú, "
                    "o descarga la factura a mano y añádela en la app (Facturas > Añadir factura)."
                )
            self.logger.warning("MEO pide comprobar que eres una persona: resuélvelo en la ventana (tienes 3 minutos).")
            page.wait_for_url(lambda url: "login" not in url, timeout=180_000)

        if "login" in page.url:
            error = page.locator("text=inválido").first
            if error.is_visible():
                raise Exception("❌ Credenciales incorrectas")

        if not self._is_logged_in(page):
            raise Exception("❌ Login fallido (MEO)")

        self.logger.info("✔ Login exitoso")

    def _is_logged_in(self, page):
        try:
            # Si el dashboard o nav está presente
            if page.locator("nav, .user-profile").count() > 0:
                return True
            if "login" not in page.url and "autenticacao" not in page.url:
                return True
            return False
        except Exception:
            return False

    def _navigate_to_invoices(self, page):
        self._set_state(ScraperState.NAVIGATE)
        page.goto(Config.MEO_INVOICES_URL, wait_until="load")
        self._handle_cookies(page)
        page.wait_for_timeout(3000)

        if "login" in page.url:
            raise Exception("❌ Redirigido a login")

        page.wait_for_selector("li", timeout=15000)
        self.logger.info("✔ Página de facturas cargada")

    def _extract_invoices(self, page) -> List[Dict[str, Any]]:
        self._set_state(ScraperState.EXTRACT)
        facturas = []
        rows = page.locator("li:has(.icon-pdf)").all()

        for i, row in enumerate(rows):
            try:
                titulo = row.locator("button").inner_text().strip()
                fecha = row.locator(".emitida").inner_text().strip()

                estado = ""
                estado_el = row.locator(".tipo-movimento")
                if estado_el.count() > 0:
                    estado = estado_el.get_attribute("data-label") or ""

                importe_str = row.locator("span").last.inner_text().strip()
                factura = read_row(
                    {"numero": 0, "fecha": 1, "importe": 2, "estado": 3},
                    [titulo.replace(" (PDF)", ""), fecha, importe_str, estado],
                )
                download_btn = row.locator("button")
                archivo_pdf = self._download_pdf(page, download_btn, factura["numero_factura"])

                facturas.append({"compania": self.compania, **factura, "archivo_pdf": archivo_pdf})
            except Exception as e:
                self.logger.warning(f"⚠ Error en fila {i}: {e}")
                continue

        self.logger.info(f"✔ Facturas obtenidas: {len(facturas)}")
        return facturas
