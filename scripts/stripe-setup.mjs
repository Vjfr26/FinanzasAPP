/*
 * Prepara en Stripe un proyecto: producto, precio, portal de clientes y avisos (webhook).
 * Sirve para cualquier proyecto: no depende de esta app ni de ninguna librería. Guía: docs/stripe.md
 * Se puede repetir sin duplicar nada. La clave se lee de STRIPE_SECRET_KEY y nunca se muestra.
 */
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const VERSION = "2026-12-16.endive";
const EVENTS = ["checkout.session.completed", "customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted"];

/** Stripe recibe los datos anidados como a[b][0]=c */
function encode(value, prefix = "", out = new URLSearchParams()) {
  for (const [key, item] of Object.entries(value)) {
    if (item === undefined || item === null) continue;
    const name = prefix ? `${prefix}[${key}]` : key;
    if (typeof item === "object") encode(item, name, out);
    else out.append(name, String(item));
  }
  return out;
}

export function client(secret) {
  return async (method, path, data = {}) => {
    const body = encode(data);
    const url = `https://api.stripe.com/v1${path}${method === "GET" && body.size ? `?${body}` : ""}`;
    const response = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${secret}`, "Stripe-Version": VERSION, "Content-Type": "application/x-www-form-urlencoded" },
      body: method === "GET" ? undefined : body.toString(),
    });
    const result = await response.json();
    if (!response.ok) throw Object.assign(new Error(result.error?.message ?? `Stripe respondió ${response.status}`), { code: result.error?.code });
    return result;
  };
}

/** Crea lo que falte y actualiza lo demás. Devuelve los identificadores y, si el webhook es nuevo, su secreto. */
export async function setup(stripe, { project, name, site, amount, currency, interval, webhookPath, terms, privacy, renewWebhook = false }) {
  const metadata = { proyecto: project };
  const details = { name, metadata, statement_descriptor: name.normalize("NFD").replace(/[^A-Za-z0-9 .-]/g, "").toUpperCase().slice(0, 22) };
  const productId = `proyecto_${project}`;
  const product = await stripe("POST", `/products/${productId}`, details).catch((error) => {
    if (error.code !== "resource_missing") throw error;
    return stripe("POST", "/products", { id: productId, ...details });
  });

  const lookup = `${project}_${interval}`;
  const { data: [current] } = await stripe("GET", "/prices", { lookup_keys: [lookup], active: true, limit: 1 });
  let price = current;
  if (!price || price.unit_amount !== amount || price.currency !== currency) {
    // Un precio no se puede modificar: se crea otro. Quien ya paga conserva el suyo.
    price = await stripe("POST", "/prices", { product: product.id, unit_amount: amount, currency, recurring: { interval }, tax_behavior: "inclusive", lookup_key: lookup, transfer_lookup_key: true, metadata });
    if (current) await stripe("POST", `/prices/${current.id}`, { active: false });
  }

  const portalData = {
    business_profile: { headline: `${name}: tu suscripción`, terms_of_service_url: site + terms, privacy_policy_url: site + privacy },
    default_return_url: site,
    features: {
      customer_update: { enabled: true, allowed_updates: ["name", "address", "tax_id"] },
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: "at_period_end", cancellation_reason: { enabled: true, options: ["too_expensive", "missing_features", "unused", "other"] } },
    },
    metadata,
  };
  const portals = await stripe("GET", "/billing_portal/configurations", { active: true, limit: 100 });
  const ownPortal = portals.data.find((item) => item.metadata?.proyecto === project);
  const portal = await stripe("POST", `/billing_portal/configurations${ownPortal ? `/${ownPortal.id}` : ""}`, portalData);

  const url = site + webhookPath;
  const hooks = await stripe("GET", "/webhook_endpoints", { limit: 100 });
  let hook = hooks.data.find((item) => item.url === url);
  if (hook && renewWebhook) {
    await stripe("DELETE", `/webhook_endpoints/${hook.id}`);
    hook = undefined;
  }
  hook = hook
    ? await stripe("POST", `/webhook_endpoints/${hook.id}`, { enabled_events: EVENTS, disabled: false })
    : await stripe("POST", "/webhook_endpoints", { url, enabled_events: EVENTS, api_version: VERSION, description: name, metadata });
  return { price: price.id, portal: portal.id, webhookSecret: hook.secret };
}

/** Cambia o añade variables en un archivo .env sin tocar el resto. */
export function saveEnv(path, values) {
  let text = existsSync(path) ? readFileSync(path, "utf8") : "";
  for (const [key, value] of Object.entries(values)) {
    const line = `${key}=${value}`;
    const pattern = new RegExp(`^${key}=.*$`, "m");
    text = pattern.test(text) ? text.replace(pattern, () => line) : `${text}${text && !text.endsWith("\n") ? "\n" : ""}${line}\n`;
  }
  writeFileSync(path, text, { mode: 0o600 });
  chmodSync(path, 0o600);
}

const HELP = `Uso:
  node --env-file=.env scripts/stripe-setup.mjs --proyecto finanzas --nombre FinanzasAPP \\
    --web https://finanzas.ejemplo.com --precio 4.99 --guardar .env

  --moneda eur          --cada month | year        --webhook /api/stripe/webhook
  --terminos /legal/terminos    --privacidad /legal/privacidad
  --renovar-webhook     crea otro secreto si has perdido el anterior
  --real                necesario para usar una clave real (cobros de verdad)`;

async function main() {
  const text = (value) => ({ type: "string", default: value });
  const { values: v } = parseArgs({
    options: {
      proyecto: text(), nombre: text(), web: text(), precio: text(), moneda: text("eur"), cada: text("month"), guardar: text(),
      webhook: text("/api/stripe/webhook"), terminos: text("/legal/terminos"), privacidad: text("/legal/privacidad"),
      "renovar-webhook": { type: "boolean", default: false }, real: { type: "boolean", default: false },
    },
  });
  const stop = (message) => {
    console.error(`✘ ${message}\n\n${HELP}`);
    process.exit(1);
  };
  const secret = process.env.STRIPE_SECRET_KEY ?? "";
  if (!/^(sk|rk)_(test|live)_/.test(secret)) stop("Falta STRIPE_SECRET_KEY, la clave de Stripe, en el archivo .env.");
  const live = secret.includes("_live_");
  if (live && !v.real) stop("Esa clave es la real. Prueba antes con la de pruebas o añade --real.");
  if (!/^[a-z0-9-]{2,40}$/.test(v.proyecto ?? "")) stop("--proyecto debe ser un nombre corto en minúsculas, sin espacios.");
  if (!v.nombre || !v.web?.startsWith("https://")) stop("Faltan --nombre o --web (con https://).");
  if (!/^\d+([.,]\d{1,2})?$/.test(v.precio ?? "") || Number(v.precio.replace(",", ".")) <= 0) stop("--precio debe ser un importe, por ejemplo 4.99.");
  if (!["day", "week", "month", "year"].includes(v.cada)) stop("--cada debe ser month o year.");

  const result = await setup(client(secret), {
    project: v.proyecto, name: v.nombre, site: v.web.replace(/\/+$/, ""), amount: Math.round(Number(v.precio.replace(",", ".")) * 100), currency: v.moneda.toLowerCase(),
    interval: v.cada, webhookPath: v.webhook, terms: v.terminos, privacy: v.privacidad, renewWebhook: v["renovar-webhook"],
  });
  const values = { STRIPE_PRICE_ID: result.price, STRIPE_PORTAL_CONFIG_ID: result.portal, ...(result.webhookSecret ? { STRIPE_WEBHOOK_SECRET: result.webhookSecret } : {}) };
  if (v.guardar) saveEnv(v.guardar, values);
  console.log(`✔ ${v.nombre} listo en Stripe (${live ? "modo real" : "modo de prueba"}).`);
  console.log(`  Precio: ${result.price}\n  Portal: ${result.portal}`);
  if (!result.webhookSecret) console.log("  Avisos: ya existían. Si has perdido su secreto, repite con --renovar-webhook.");
  else console.log(v.guardar ? `  Avisos: creados; su secreto está en ${v.guardar}.` : "  Avisos: creados, pero su secreto no se ha guardado. Repite con --guardar .env --renovar-webhook.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main().catch((error) => {
    console.error(`✘ ${error.message}`);
    process.exit(1);
  });
}
