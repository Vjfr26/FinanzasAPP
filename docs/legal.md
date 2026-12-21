# Obligaciones legales

Revisión del 20/12/2026, con sede en Portugal y clientes de cualquier país. No sustituye a un abogado ni a un contable: antes de cobrar, que uno de ellos confirme los puntos marcados con ⚠️.

## Qué cumple ya la app

| Obligación | Norma | Dónde |
| --- | --- | --- |
| Identificar a quien presta el servicio ⚠️ | DL 7/2004, art. 10; DL 24/2014, art. 4 | Nombre, correo y teléfono en el aviso legal. NIF y dirección, solo si se rellenan |
| Enlace visible al Livro de Reclamações | DL 156/2005, art. 5-B | Pie de todas las pantallas públicas y Configuración |
| Informar del arbitraje de consumo | Ley 144/2015, art. 18; Ley 24/96, art. 14 | Aviso legal, términos |
| Aviso claro de que se paga | DL 24/2014, art. 5 | Página de pago |
| Desistir en 14 días, con acuse y reembolso | DL 24/2014, arts. 10 a 12; Directiva 2023/2673 | Configuración, correos |
| Confirmar el contrato por escrito | DL 24/2014, art. 6 | Correo al suscribirse |
| Informar sobre datos personales y derechos | RGPD, arts. 13 a 22; Ley 58/2019 | Privacidad, exportar, borrar |
| Informar en portugués | DL 238/86 | Textos legales en español y portugués |

La app no arranca en público con cobro activado si faltan el nombre público, el correo o el teléfono.

## Qué te toca a ti

- Rellenar el nombre público, el teléfono y el correo con `npm run datos`.
- ⚠️ `LEGAL_TAX_ID` y `LEGAL_ADDRESS` son opcionales y, vacíos, no se muestran. El DL 7/2004 (art. 10) pide que el NIF y la dirección estén también en la web. Con una empresa registrada son los de la empresa, no datos personales.
- ⚠️ Tener la actividad abierta en Finanças, con un código que cubra la venta de software, antes del primer cobro real.
- Si más adelante creas la empresa, pon su nombre con `npm run datos`, rellena `LEGAL_TAX_ID` y `LEGAL_ADDRESS`, corrige «trabajador independiente» en `src/app/legal/aviso` y `src/app/legal/identificacao`, avisa a los clientes y cambia el titular en Stripe.
- Registrarte en [livroreclamacoes.pt](https://www.livroreclamacoes.pt) como prestador y responder en 15 días hábiles.
- ⚠️ **Facturas.** Los recibos de Stripe no son facturas válidas en Portugal. Emite una factura-recibo por cada cobro en el Portal das Finanças o con un programa certificado que se conecte a Stripe.
- ⚠️ **IVA.** Confirma si sigues en el régimen de exención (art. 53 del CIVA). Al vender a consumidores de otros países de la UE, a partir de 10.000 € al año se paga el IVA del país del cliente (régimen OSS). Fuera de la UE, cada país tiene sus reglas.
- Aceptar el contrato de tratamiento de datos (DPA) de cada proveedor: Cloudflare o tu servidor, Google y Stripe.
- ⚠️ Comprobar si Portugal ha publicado la norma que adapta la Directiva 2023/2673 (botón de desistimiento, aplicable desde el 19/06/2026). No la encontré, pero la app ya sigue la directiva.

## Si hay una fuga de datos

1. Corta el acceso y guarda los registros.
2. En 72 horas, notifícalo a la [CNPD](https://www.cnpd.pt) si hay riesgo para las personas (RGPD, art. 33).
3. Si el riesgo es alto, avisa a las personas afectadas sin demora (art. 34).
4. Apunta qué pasó y qué hiciste, aunque no haya que notificarlo.

## Registro de tratamiento (RGPD, art. 30)

| Para qué | Datos | Base | Quién los recibe | Cuánto tiempo |
| --- | --- | --- | --- | --- |
| Prestar el servicio | Nombre, correo, finanzas, facturas | Contrato | Alojamiento y red | Hasta borrar la cuenta, +14 días en copias |
| Seguridad | IP, navegador, intentos de acceso | Interés legítimo | Alojamiento y red | Hasta que caduca la sesión |
| Avisos por correo | Correo, vencimientos | Consentimiento | Proveedor de correo | Hasta desactivarlos |
| Cobro | Nombre, correo, pagos | Contrato y obligación legal | Stripe, programa de facturas | 10 años |

Si cambias `BACKUP_KEEP_DAYS` (14 días), cambia también los textos de privacidad. Al modificar un texto legal, actualiza `LEGAL_UPDATED` en `src/components/app/legal.tsx`.
