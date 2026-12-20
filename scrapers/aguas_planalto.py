from typing import List, Dict, Any
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeoutError
from base_scraper import BaseScraper, ScraperState
from config import Config
from parsing import map_columns, read_row

class AguasPlanaltoScraper(BaseScraper):
    def __init__(self, email: str, password: str, headless: bool = True, download_dir: str = 'downloads'):
        super().__init__("AguasPlanalto", email, password, headless, download_dir)
        
        # Selectors
        self.selector_user_input = "#UserCode"
        self.selector_pass_input = "#Password"
        self.selector_submit_btn = "button[type='submit']"

    def run(self) -> List[Dict[str, Any]]:
        self._set_state(ScraperState.INIT)
        facturas = []

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=self.headless)
            context = browser.new_context(accept_downloads=True)
            page = context.new_page()
            self._apply_stealth(page)

            try:
                self._login(page)
                self._navigate_to_invoices(page)
                facturas = self._extract_invoices(page)
                self._set_state(ScraperState.DONE)
            except PlaywrightTimeoutError as e:
                self._set_state(ScraperState.ERROR)
                self.logger.error(f"Timeout en AguasPlanalto: {e}")
                self.take_screenshot(page, "timeout_error")
            except Exception as e:
                self._set_state(ScraperState.ERROR)
                self.logger.exception(f"Error crítico en AguasPlanalto: {e}")
                self.take_screenshot(page, "fatal_error")
            finally:
                browser.close()

        return facturas

    def _login(self, page):
        self._set_state(ScraperState.LOGIN)
        self.logger.info("Navegando a la página de login...")
        page.goto(Config.AGUAS_LOGIN_URL, wait_until="networkidle")
        self._handle_cookies(page)

        page.fill(self.selector_user_input, self.email)
        page.fill(self.selector_pass_input, self.password)
        page.click(self.selector_submit_btn, force=True)
        page.wait_for_timeout(5000)

        if "Login" in page.url or "Account" in page.url:
            if page.locator(".validation-summary-errors").is_visible():
                raise Exception("Credenciales incorrectas o error en el inicio de sesión")
        
        self.logger.info("✔ Login aparentemente exitoso")

    def _navigate_to_invoices(self, page):
        self._set_state(ScraperState.NAVIGATE)
        self.logger.info("Buscando sección de facturas...")
        
        billing_link = page.locator("a:has-text('Faturação')").first
        if billing_link.count() > 0:
            billing_link.click()
        else:
            page.goto(f"{Config.AGUAS_BASE_URL}/Customer/Invoices", wait_until="domcontentloaded")
            self._handle_cookies(page)

        page.wait_for_timeout(3000)
        self.logger.info(f"Página actual: {page.url}")

    def _extract_invoices(self, page) -> List[Dict[str, Any]]:
        self._set_state(ScraperState.EXTRACT)
        facturas = []
        table = page.locator("table:has(tbody tr)").first
        if table.count() == 0:
            raise Exception("No se ha encontrado la tabla de facturas: puede que la web haya cambiado.")
        headers = table.locator("thead th, thead td, tr:first-child th").all_inner_texts()
        columns = map_columns(headers)
        if not {"numero", "fecha", "importe"} <= columns.keys():
            raise Exception(f"La tabla de facturas ha cambiado y no se reconocen sus columnas: {headers}")
        rows = table.locator("tbody tr:has(td)").all()
        
        self.logger.info(f"Se encontraron {len(rows)} filas en la tabla de facturas")

        for i, row in enumerate(rows):
            try:
                factura = read_row(columns, row.locator("td").all_inner_texts())
                download_btn = row.locator("a[href*='Download'], a[href*='Pdf'], .icofont-download").first
                archivo_pdf = ""
                if download_btn.count() > 0:
                    archivo_pdf = self._download_pdf(page, download_btn, factura["numero_factura"])

                facturas.append({"compania": self.compania, **factura, "archivo_pdf": archivo_pdf})
            except Exception as e:
                self.logger.warning(f"⚠ Error procesando fila {i}: {e}")
                continue

        return facturas
