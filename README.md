# FinanzasAPP

Cuentas, movimientos, suscripciones, facturas, presupuestos, metas, deudas e inversiones en un solo sitio. Cada persona tiene su cuenta y solo ve sus datos.

**Tecnología:** Next.js 16, React 19, TypeScript, PostgreSQL 18, Drizzle, Better Auth y Tailwind 4.

## Usarla en tu ordenador

Necesitas Node 22 o superior y Docker.

```bash
npm install
npm run setup     # crea .env con claves seguras, arranca la base de datos y la prepara
npm run dev       # http://localhost:3000
```

| Comando | Qué hace |
|---|---|
| `npm run check` | Linter, tipos y pruebas (necesita la base de datos en marcha) |
| `npm run build && npm run test:e2e` | Pruebas en un navegador real, con una base de datos aparte |
| `npm run db:generate` / `npm run db:migrate` | Crear / aplicar un cambio de la base de datos |
| `npm run db:backup` | Copia de tu base de datos local en `backups/` |

Sin `SMTP_URL`, en desarrollo los enlaces de los correos aparecen en la consola. Con `SMTP_URL`, la app también avisa de los vencimientos a quien lo active en *Configuración*.

## Publicarla para otras personas

En un servidor con Docker y un dominio que apunte a él:

```bash
cp .env.example .env.prod && chmod 600 .env.prod
```

Rellena al menos `DOMAIN`, `POSTGRES_PASSWORD` (`openssl rand -hex 32`), `BETTER_AUTH_SECRET` (`openssl rand -base64 48`) y `SMTP_URL`. Después:

> ⚠️ **Pendiente: el correo (`SMTP_URL`).** Sin él, la app no arranca en público con el registro abierto o con cobro. Pasos en [docs/publicar.md](docs/publicar.md).


```bash
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
```

Arranca Caddy (HTTPS automático), la app, la base de datos sin puertos públicos, las migraciones y una copia diaria en `backups/`. Llévate esas copias a otro sitio, cifradas.

Restaurar una copia (sustituye los datos actuales):

```bash
docker compose --env-file .env.prod -f docker-compose.prod.yml exec backup pg_restore -h db -U finanzas -d finanzas --clean --if-exists --single-transaction /backups/ARCHIVO.dump
```

Antes de abrir el registro al público:

- [ ] Completar `LEGAL_*` y seguir la lista de [obligaciones legales](docs/legal.md).
- [ ] Probar que llegan los correos de verificación y recuperación.
- [ ] Probar a restaurar una copia.
- [ ] Decidir el precio y activar el cobro, si quieres cobrar (abajo).

Si solo la vas a usar tú, crea tu cuenta y pon `ALLOW_SIGNUP=false`.

### Guías

- [Publicar en tu dominio](docs/publicar.md): correo, acceso con Google y túnel de Cloudflare.
- [Cobrar con Stripe](docs/stripe.md): esta app y cualquier otro proyecto.
- [Obligaciones legales](docs/legal.md): qué exige la ley portuguesa y europea, y qué te toca hacer.

## Cómo está organizado

| Carpeta | Contenido |
|---|---|
| `src/app` | Páginas y API |
| `src/server` | Consultas y acciones. Todas parten de la sesión y filtran por persona |
| `src/lib/finance` | Dinero, fechas, recurrencia, deudas e importación: funciones puras con pruebas |
| `src/db` | Esquema y migraciones |
| `scrapers` | Robots opcionales que traen facturas (Python) |

Reglas del proyecto:

- El dinero se guarda en céntimos enteros y las fechas contables como `AAAA-MM-DD`.
- Toda tabla lleva `user_id`, y las claves foráneas lo incluyen: la base de datos rechaza mezclar datos de dos personas.
- Toda acción nueva pasa por `action()` (sesión, validación y errores) y se añade a la prueba de aislamiento de `tests/db/ledger.test.ts`.

## API de facturas

Crea una clave en *Configuración › Conexión de facturas*. Solo permite añadir facturas.

```bash
curl -X POST https://TU-DOMINIO/api/v1/invoices -H "Authorization: Bearer fin_..." -H "Content-Type: application/json" -d '{"invoices":[{"provider":"MEO","number":"FT 1","issueDate":"2026-12-01","dueDate":"2026-12-20","amount":"45,30","currency":"EUR","status":"PENDING"}]}'
```

Enviar la misma factura otra vez la actualiza; una pagada nunca vuelve a pendiente. Admite un PDF en `pdfBase64` (5 MB).
