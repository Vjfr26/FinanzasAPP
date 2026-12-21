# Robots de facturas

Entran en tus áreas de cliente, leen tus facturas y, si quieres, las envían a FinanzasAPP. Son para uso personal: se ejecutan en tu ordenador y tus contraseñas no salen de él.

| Servicio | Estado |
|---|---|
| Águas do Planalto | Lee las columnas por su título. Si la web cambia, avisa en vez de guardar datos erróneos |
| MEO | Suele pedir un captcha: usa `HEADLESS_MODE=False` y resuélvelo tú, o añade la factura a mano en la app |
| Santander Consumer | Guarda los créditos en la base de datos local; no se envían a la app |

No los ofrezcas a clientes: las condiciones de estos servicios pueden prohibirlo y tendrías que guardar contraseñas ajenas.

## Instalación

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/playwright install chromium
cp .env.example .env && chmod 600 .env
```

Rellena en `.env` solo los servicios que uses. Para enviar a la app, crea una clave en *Configuración › Conexión de facturas* y ponla en `FINANZAS_API_TOKEN`.

## Uso

```bash
.venv/bin/python main.py
```

Cada día a las 9:00, con `crontab -e`:

```
0 9 * * * cd /ruta/a/scrapers && .venv/bin/python main.py >/dev/null 2>&1
```

El resultado queda en `logs/`. Pruebas sin conexión: `python -m unittest discover -s tests`.
