import re
from typing import List, Dict, Any
from playwright.sync_api import sync_playwright
from base_scraper import BaseScraper, ScraperState
from config import Config
from parsing import to_cents

class SantanderScraper(BaseScraper):
    def __init__(self, email: str, password: str, headless: bool = False, download_dir: str = 'downloads'):
        super().__init__("Santander", email, password, headless, download_dir)
        
        # Selectores específicos del Portal de Clientes
        self.selector_iniciar_sessao = "#Tools_Traditional_WebPatterns_v1_wt5_block_wtAction_wt7"
        self.selector_email_input = "#Tools_Traditional_WebPatterns_v1_wtLoginForm_block_wtUsername_wtUserNameInput"
        self.selector_next_button = "#Tools_Traditional_WebPatterns_v1_wtLoginForm_block_wtAction_wt47" # También es el botón Login
        self.selector_password_input = "#Tools_Traditional_WebPatterns_v1_wtLoginForm_block_wtPassword_wtPasswordInput"

    def run(self) -> List[Dict[str, Any]]:
        self._set_state(ScraperState.INIT)
        creditos = []

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=self.headless)
            context = browser.new_context(
                viewport={'width': 1280, 'height': 800},
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
            )
            page = context.new_page()
            self._apply_stealth(page)

            try:
                self._login(page)
                self._navigate_to_credits(page)
                creditos = self._extract_credits(page)
                self._set_state(ScraperState.DONE)
            except Exception as e:
                self._set_state(ScraperState.ERROR)
                self.logger.error(f"Error en {self.compania}: {e}")
                self.take_screenshot(page, "error")
            finally:
                browser.close()

        return creditos

    def _login(self, page):
        self.logger.info(f"Iniciando login en {self.compania} vía portal directo")
        page.goto(Config.SANTANDER_BASE_URL, wait_until="networkidle")
        self._handle_cookies(page)

        # 1. Click Iniciar Sessão
        try:
            btn_iniciar = page.locator(self.selector_iniciar_sessao)
            btn_iniciar.wait_for(state="visible", timeout=10000)
            btn_iniciar.click()
            page.wait_for_load_state("networkidle")
        except Exception as e:
            self.logger.warning(f"No se pudo clickar 'Iniciar Sessão': {e}. Yendo directo al form.")
            page.goto(Config.SANTANDER_LOGIN_URL, wait_until="networkidle")
        
        # 2. Paso 1: Email
        self._set_state(ScraperState.LOGIN_USER)
        page.wait_for_selector(self.selector_email_input, timeout=10000)
        page.click(self.selector_email_input)
        page.keyboard.type(self.email, delay=100)
        page.keyboard.press("Enter")
        
        page.wait_for_load_state("load")
        page.wait_for_timeout(4000)

        # 3. Paso 2: Password
        self._set_state(ScraperState.LOGIN_PASS)
        page.wait_for_selector(self.selector_password_input, timeout=10000)
        page.click(self.selector_password_input)
        page.keyboard.type(self.password, delay=100)
        
        self.logger.info("Enviando formulario de login...")
        page.keyboard.press("Enter")
        
        try:
            page.wait_for_load_state("networkidle", timeout=20000)
        except Exception:
            pass

        page.wait_for_timeout(10000)
        
        if "LoginForm" in page.url or "Login.aspx" in page.url:
             self.take_screenshot(page, "login_failed")
             raise Exception("No se pudo entrar al área de clientes. Verifica las credenciales.")
        
        self.logger.info("Login exitoso en Santander Consumer")

    def _navigate_to_credits(self, page):
        self._set_state(ScraperState.NAVIGATE)
        try:
            # Intentar click en el menú lateral o superior
            page.locator("text='Os Meus Créditos'").first.click()
            page.wait_for_timeout(2000)
            page.locator("text='Financ. a Crédito'").first.click()
            page.wait_for_timeout(3000)
        except Exception as e:
            self.logger.warning(f"Error navegando a créditos: {e}")

    def _extract_credits(self, page) -> List[Dict[str, Any]]:
        self._set_state(ScraperState.EXTRACT)
        creditos = []
        page.wait_for_load_state("networkidle")
        
        # Buscar bloques de contrato
        items = page.locator("div:has-text('Contrato')").all()
        if not items:
            items = page.locator(".Card, .TableRecords tr").all()

        processed_contracts = set()
        for item in items:
            try:
                text = item.inner_text()
                match_contrato = re.search(r"Contrato\s+(\d+)", text)
                if match_contrato:
                    contrato = match_contrato.group(1)
                    if contrato in processed_contracts: continue
                    processed_contracts.add(contrato)
                    
                    descripcion = ""
                    lines = [line.strip() for line in text.split('\n') if line.strip()]
                    for i, line in enumerate(lines):
                        if contrato in line and i > 0:
                            descripcion = lines[i-1]
                            break
                    
                    proxima_prestacion = None
                    match_prestacion = re.search(r"Próxima Prestação\s*([\d,.]+)", text)
                    if match_prestacion:
                        cents = to_cents(match_prestacion.group(1))
                        proxima_prestacion = cents / 100 if cents is not None else None
                    
                    proximo_debito = ""
                    match_debito = re.search(r"Próximo Débito\s*(.*)", text)
                    if match_debito:
                        proximo_debito = match_debito.group(1).split('\n')[0].strip()
                        
                    creditos.append({
                        "compania": self.compania,
                        "contrato": contrato,
                        "descripcion": descripcion,
                        "proxima_prestacion": proxima_prestacion,
                        "proximo_debito": proximo_debito
                    })
            except Exception as e:
                self.logger.warning(f"⚠ Error leyendo un contrato: {e}")
                continue
        return creditos
