# Publicar en finanzas.victecnology.com

Necesitas `.env.prod` (plantilla: `.env.example`). Este asistente pregunta lo que falta, lo revisa y lo guarda:

```bash
npm run datos
```

Con el registro abierto, el correo es obligatorio.

> ⚠️ **Pendiente: el correo.** Se dejó para más adelante el 21/12/2026. Hasta configurarlo, la app no se puede publicar con el registro abierto ni con cobro: no arranca. En tu equipo funciona, pero los enlaces de los correos salen en la consola y Configuración avisa de que faltan los avisos por correo.

## 1. Correo ⚠️ pendiente

El dominio victecnology.com ya usa Google Workspace. Crea una [contraseña de aplicación](https://myaccount.google.com/apppasswords) (pide tener activada la verificación en dos pasos) y dásela al asistente. A mano, en `.env.prod`:

```
SMTP_URL=smtps://info%40victecnology.com:CONTRASEÑA_DE_APLICACION@smtp.gmail.com:465
MAIL_FROM="FinanzasAPP <info@victecnology.com>"
```

Google admite unos 2.000 correos al día. Para más, usa un servicio de envío. La firma DKIM, que evita acabar en spam, ya está publicada en el dominio; comprueba que sigue activa en la consola de Google Workspace › Gmail › Autenticar correo.

## 2. Registro y acceso con Google

1. En [Google Cloud](https://console.cloud.google.com/auth/clients), crea un proyecto y rellena *Branding*: nombre, correo, web `https://finanzas.victecnology.com`, privacidad `/legal/privacidad` y términos `/legal/terminos`.
2. Crea un cliente de tipo *Web application* con estas direcciones de retorno:
   - `https://finanzas.victecnology.com/api/auth/callback/google`
   - `http://localhost:3000/api/auth/callback/google`
3. Copia el identificador y el secreto en `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`.
4. En *Audience*, pulsa *Publish app*. Mientras siga «en pruebas» solo entran las personas que añadas a mano. Solo se piden nombre y correo, así que Google no exige la revisión larga.

## 3. Arrancar

```bash
docker compose --env-file .env.prod -f docker-compose.prod.yml -f docker-compose.tunel.yml up -d --build
```

La app queda en `127.0.0.1:8310`, accesible solo desde este equipo. Después, el túnel:

```bash
cloudflared tunnel create finanzas
```

```bash
cloudflared tunnel route dns finanzas finanzas.victecnology.com
```

Copia `deploy/tunel.yml.example` a `~/.cloudflared/sitio-finanzas.yml`, cambia el identificador y arráncalo como tus otros sitios:

```bash
cloudflared --config ~/.cloudflared/sitio-finanzas.yml tunnel run
```

## Antes de abrirla a otras personas

- **Un portátil sirve para probar, no para un servicio de pago.** Si se apaga, la web cae. Además, Luna apaga Docker entero al cerrarse o en modo juego. Un servidor pequeño evita las dos cosas: usa `docker-compose.prod.yml` solo y apunta el dominio a su IP.
- Guarda copias de `backups/` fuera del equipo.
