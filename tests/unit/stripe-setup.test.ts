import { mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import { client, saveEnv, setup } from "../../scripts/stripe-setup.mjs";

/** Cuenta de Stripe en memoria, con otro proyecto que no se debe tocar. */
type Item = Record<string, unknown> & { id: string };
let store: Record<string, Item[]>;
const changes: string[] = [];
const nest = (params: URLSearchParams) => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of params) {
    const path = key.replaceAll("]", "").split("[");
    let at = out;
    for (const step of path.slice(0, -1)) at = (at[step] ??= {}) as Record<string, unknown>;
    at[path.at(-1)!] = value;
  }
  return out;
};
vi.stubGlobal("fetch", async (input: string, init: { method: string; headers: Record<string, string>; body?: string }) => {
  const url = new URL(input);
  expect(url.origin).toBe("https://api.stripe.com");
  expect(init.headers.Authorization).toBe("Bearer sk_test_x");
  const kind = Object.keys(store).find((k) => url.pathname.startsWith(`/v1/${k}`))!;
  const id = url.pathname.slice(`/v1/${kind}/`.length);
  if (init.method === "GET") {
    const lookup = url.searchParams.get("lookup_keys[0]");
    return Response.json({ data: store[kind].filter((item) => !lookup || (item.lookup_key === lookup && item.active !== false)) });
  }
  const data = nest(new URLSearchParams(init.body));
  const found = store[kind].find((item) => item.id === id);
  if (id && !found) return Response.json({ error: { code: "resource_missing", message: "no existe" } }, { status: 404 });
  changes.push(`${init.method} ${kind}${id && `/${id}`}`);
  if (init.method === "DELETE") {
    store[kind] = store[kind].filter((item) => item !== found);
    return Response.json({ id, deleted: true });
  }
  if (found) return Response.json(Object.assign(found, data, data.active === "false" ? { active: false } : {}));
  const created: Item = { id: `${kind}_${store[kind].length + 1}`, ...data, ...(data.unit_amount ? { unit_amount: Number(data.unit_amount) } : {}) };
  store[kind].push(created);
  return Response.json(kind === "webhook_endpoints" ? { ...created, secret: `whsec_${store[kind].length}` } : created);
});
afterAll(() => vi.unstubAllGlobals());

const project = { project: "finanzas", name: "FinanzasAPP", site: "https://finanzas.example", amount: 499, currency: "eur", interval: "month", webhookPath: "/api/stripe/webhook", terms: "/legal/terminos", privacy: "/legal/privacidad" };
beforeEach(() => {
  changes.length = 0;
  store = {
    products: [{ id: "proyecto_otro" }],
    prices: [{ id: "price_otro", lookup_key: "otro_month", unit_amount: 100, currency: "eur" }],
    "billing_portal/configurations": [{ id: "bpc_otro", metadata: { proyecto: "otro" } }],
    webhook_endpoints: [{ id: "we_otro", url: "https://otro.example/api/stripe/webhook" }],
  };
});

it("crea lo que falta y, al repetir, no duplica ni toca los otros proyectos", async () => {
  const stripe = client("sk_test_x");
  const others = JSON.stringify(Object.values(store).map((list) => list[0]));
  const first = await setup(stripe, project);
  expect(first).toEqual({ price: "prices_2", portal: "billing_portal/configurations_2", webhookSecret: "whsec_2" });
  expect(store.products[1]).toMatchObject({ id: "proyecto_finanzas", statement_descriptor: "FINANZASAPP", metadata: { proyecto: "finanzas" } });
  expect(store.prices[1]).toMatchObject({ unit_amount: 499, tax_behavior: "inclusive", recurring: { interval: "month" } });
  expect(await setup(stripe, project)).toEqual({ price: first.price, portal: first.portal, webhookSecret: undefined });
  expect(Object.values(store).map((list) => list.length)).toEqual([2, 2, 2, 2]);
  expect(JSON.stringify(Object.values(store).map((list) => list[0]))).toBe(others);
  expect(changes.filter((c) => c.includes("otro"))).toEqual([]);
});

it("cambiar el precio crea otro y retira el anterior; renovar el webhook da un secreto nuevo", async () => {
  const stripe = client("sk_test_x");
  await setup(stripe, project);
  const changed = await setup(stripe, { ...project, amount: 599, renewWebhook: true });
  expect(changed.price).toBe("prices_3");
  expect(store.prices[1].active).toBe(false);
  expect(changed.webhookSecret).toBeTruthy();
  expect(store.webhook_endpoints.filter((h) => h.url === "https://finanzas.example/api/stripe/webhook")).toHaveLength(1);
});

it("guarda en .env sin tocar lo demás y sin que otros usuarios puedan leerlo", () => {
  const path = join(mkdtempSync(join(tmpdir(), "stripe-")), ".env");
  writeFileSync(path, "OTRA=1\nSTRIPE_PRICE_ID=\nFINAL=$&x");
  saveEnv(path, { STRIPE_PRICE_ID: "price_$&", STRIPE_WEBHOOK_SECRET: "whsec_1" });
  expect(readFileSync(path, "utf8")).toBe("OTRA=1\nSTRIPE_PRICE_ID=price_$&\nFINAL=$&x\nSTRIPE_WEBHOOK_SECRET=whsec_1\n");
  expect(statSync(path).mode & 0o777).toBe(0o600);
});
