# MEO Invoice Scraper

Script automatizado en Python utilizando Playwright para iniciar sesión en la web de MEO (Portugal), extraer datos sobre facturas pendientes, descargar los PDF disponibles y guardar la información en una base de datos local SQLite para evitar duplicados y llevar un registro.

## Requisitos
- **Python 3.8** o superior.
- Navegadores y dependencias de Playwright.

## Instalación

1. Recomendado: crea un entorno virtual y actívalo:
   ```bash
   python -m venv .venv
   source .venv/bin/activate  # En Linux/Mac
   # En Windows: .venv\Scripts\activate
   ```

2. Instala las dependencias de Python:
   ```bash
   pip install -r requirements.txt
   ```

3. Instala los binarios del navegador de Playwright:
   ```bash
   playwright install chromium
   ```

## Configuración de Entorno

1. Copia el archivo `.env.example` a un archivo `.env`:
   ```bash
   cp .env.example .env
   ```

2. Edita el archivo `.env` añadiendo las credenciales correspondientes a tu cuenta de MEO.
   - `HEADLESS_MODE=True` ejecutará el navegador sin interfaz gráfica. Puedes ponerlo en `False` durante las pruebas/depuración.

## IMPORTANTE: Ajuste de Selectores HTML

Dado que MEO puede cambiar sus selectores web o basar su diseño en IDs dinámicos, **es necesario revisar y ajustar los placeholders de selectores CSS**.
1. Abre el archivo `scraper.py`.
2. Busca la sección que dice `SELECTORES PLACEHOLDER (Ajustar según el DOM real de MEO)`.
3. Inicia sesión manualmente en MEO en tu navegador, inspecciona la web e introduce los selectores reales para los formularios de login y la tabla de facturas.

## Ejecución Manual

Simplemente ejecuta el orquestador principal:

```bash
python main.py
```

La consola mostrará el proceso (y lo guardará en `meo_scraper.log`). Si encuentra facturas pendientes, generará un aviso amarillo en la consola. Las descargas de PDF irán a la carpeta `downloads/` (o la que se asigne en `.env`).

## Ejecución Automática (Cron Job - Linux/Mac)

Puedes configurar tu sistema para que el script se ejecute automáticamente todos los días (por ejemplo a las 09:00 AM) usando `cron`:

1. Abre la utilidad crontab:
   ```bash
   crontab -e
   ```

2. Añade la siguiente línea, asegurándote de usar rutas absolutas al proyecto y al Python de tu entorno virtual:

```bash
0 9 * * * cd /home/victor/Documents/Proyectos/FinanzasAPP-main/meo_scraper && /home/victor/Documents/Proyectos/FinanzasAPP-main/meo_scraper/.venv/bin/python main.py >> /home/victor/Documents/Proyectos/FinanzasAPP-main/meo_scraper/cron.log 2>&1
```

*(Ajusta la ruta `/home/victor/Documents/...` en caso de haber desplazado la carpeta del proyecto)*.
