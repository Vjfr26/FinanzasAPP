# Cobrar con Stripe

Sin claves de Stripe, la app es gratis. Esta guía sirve también para tus otros proyectos.

## ¿Una cuenta o varias?

Stripe pide **cuentas separadas para negocios o webs que funcionan de forma independiente** ([norma](https://docs.stripe.com/get-started/account/multiple-accounts)). En la práctica:

| Caso | Qué usar |
| --- | --- |
| Productos tuyos, vendidos como VicTecnology | La misma cuenta, un «proyecto» por producto |
| Producto con marca propia, sin mencionar VicTecnology | Otra cuenta, con el mismo usuario (menú de la cuenta › *New account*) |
| La web de un cliente tuyo | La cuenta de ese cliente, nunca la tuya |

En la misma cuenta, los clientes ven el mismo nombre público, los cobros van al mismo banco y, si Stripe la bloquea, se paran todos los proyectos a la vez.

## Preparar un proyecto

1. En [Stripe](https://dashboard.stripe.com), activa el entorno de pruebas (*Sandbox*) y copia su clave secreta en `STRIPE_SECRET_KEY`, dentro de `.env`.
2. Ejecuta:

   ```bash
   node --env-file=.env scripts/stripe-setup.mjs --proyecto finanzas --nombre FinanzasAPP --web https://finanzas.victecnology.com --precio 4.99 --guardar .env
   ```

Crea el producto, el precio, el portal de clientes y los avisos a tu web, y guarda sus identificadores en `.env`. Puedes repetirlo: actualiza sin duplicar y no toca los demás proyectos. Para cambiar el precio, repítelo con otro `--precio`; quien ya paga conserva el suyo.

Prueba un pago con la tarjeta `4242 4242 4242 4242`. Para cobrar de verdad, pon la clave real y añade `--real`. Antes vacía la tabla `subscriptions`: los clientes de prueba no existen en modo real.

## Usarlo en otro proyecto

Copia `scripts/stripe-setup.mjs`: solo necesita Node 22 o posterior. Cambia `--proyecto`, `--nombre`, `--web` y `--precio`, y las rutas si son distintas (`--webhook`, `--terminos`, `--privacidad`). En el código de ese proyecto:

- **Una clave por proyecto.** Usa una clave restringida (*Developers › API keys › Restricted keys*). Así puedes anular una sin parar los demás.
- **Ignora los avisos ajenos.** Stripe envía a cada web los avisos de *todos* los proyectos de la cuenta. Comprueba que el cliente es tuyo antes de hacer nada y responde 200 igualmente.
- **Pasa el portal del proyecto** (`configuration`) al abrir el portal de clientes. Si no, saldrá el de otro.
- **Verifica siempre la firma** del aviso con el secreto de ese webhook.

Permisos de la clave restringida de esta app, en escritura: *Customers*, *Checkout Sessions*, *Subscriptions*, *Customer portal*, *Charges and Refunds* y *PaymentIntents*. En lectura: *Prices* e *Invoices*. Para el configurador usa la clave secreta normal.

## Cómo funciona aquí

La prueba gratis (`TRIAL_DAYS`) cuenta desde el alta. Al terminar se puede ver, descargar y borrar todo, pero no añadir ni editar. Durante 14 días desde el pago aparece «Desistir del contrato aquí», que devuelve todo y cancela. Pon tu correo en `FREE_ACCOUNT_EMAILS` para no pagarte a ti.
