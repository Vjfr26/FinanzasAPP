import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  customType,
  date,
  foreignKey,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/*
 * Reglas de este esquema:
 *  - El dinero se guarda en céntimos enteros, nunca en decimales.
 *  - Las fechas contables son `date` (AAAA-MM-DD), sin hora ni zona horaria.
 *  - Toda tabla con datos del cliente tiene `user_id`, y las relaciones entre ellas
 *    usan (user_id, id): la base de datos rechaza enlazar datos de dos personas.
 */

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });
const cents = (name: string) => bigint(name, { mode: "number" });
const day = (name: string) => date(name, { mode: "string" });
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

// ---------------------------------------------------------------- Autenticación

/** Better Auth (`generateId: "uuid"`) espera que el identificador lo ponga la base de datos. */
const authId = () => text("id").primaryKey().default(sql`gen_random_uuid()::text`);

export const user = pgTable("user", {
  id: authId(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

const ownerId = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

export const session = pgTable(
  "session",
  {
    id: authId(),
    userId: ownerId(),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index().on(t.userId)],
);

/** Métodos de acceso de una persona (contraseña, Google…). No son cuentas bancarias. */
export const authAccount = pgTable(
  "auth_account",
  {
    id: authId(),
    userId: ownerId(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index().on(t.userId), unique().on(t.providerId, t.accountId)],
);

export const verification = pgTable(
  "verification",
  {
    id: authId(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index().on(t.identifier)],
);

export const twoFactor = pgTable(
  "two_factor",
  {
    id: authId(),
    userId: ownerId(),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    verified: boolean("verified").default(true),
    failedVerificationCount: integer("failed_verification_count").default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
  },
  (t) => [index().on(t.userId), index().on(t.secret)],
);

/** Límite por IP que gestiona Better Auth. */
export const rateLimit = pgTable("rate_limit", {
  id: authId(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/** Límite propio (por correo o por usuario), con ventana fija. */
export const usageLimits = pgTable("usage_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

// ---------------------------------------------------------------- Finanzas

export const currencyEnum = pgEnum("currency", ["EUR", "USD", "GBP", "MXN", "BRL", "CHF"]);
export const scopeEnum = pgEnum("scope", ["PERSONAL", "BUSINESS"]);
export const accountTypeEnum = pgEnum("account_type", ["BANK", "CASH", "SAVINGS", "CREDIT_CARD", "INVESTMENT"]);
export const flowEnum = pgEnum("flow", ["INCOME", "EXPENSE"]);
export const transactionTypeEnum = pgEnum("transaction_type", ["INCOME", "EXPENSE", "TRANSFER"]);
export const frequencyEnum = pgEnum("frequency", ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]);
export const weekendEnum = pgEnum("weekend_adjustment", ["NONE", "PREVIOUS_FRIDAY", "NEXT_MONDAY"]);
export const budgetPeriodEnum = pgEnum("budget_period", ["MONTHLY", "YEARLY"]);
export const debtKindEnum = pgEnum("debt_kind", ["LOAN", "FINANCING", "CARD", "PERSONAL"]);
export const invoiceStatusEnum = pgEnum("invoice_status", ["PENDING", "PAID"]);
export const invoiceSourceEnum = pgEnum("invoice_source", ["MANUAL", "API"]);

export const settings = pgTable("settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  baseCurrency: currencyEnum("base_currency").notNull().default("EUR"),
  timeZone: text("time_zone").notNull().default("Europe/Lisbon"),
  onboardedAt: timestamp("onboarded_at", { withTimezone: true }),
  /** Aviso por correo de lo que vence. Apagado hasta que la persona lo pide. */
  emailReminders: boolean("email_reminders").notNull().default(false),
  lastReminderOn: day("last_reminder_on"),
  updatedAt: updatedAt(),
});

/** Copia del estado de la suscripción en Stripe. Nunca hay datos de tarjetas. */
export const subscriptions = pgTable("subscriptions", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  customerId: text("customer_id").notNull().unique(),
  status: text("status"),
  currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  /** Cuándo se contrató: desde aquí cuentan los 14 días para desistir. */
  startedAt: timestamp("started_at", { withTimezone: true }),
  withdrawnAt: timestamp("withdrawn_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: ownerId(),
    name: text("name").notNull(),
    type: accountTypeEnum("type").notNull(),
    currency: currencyEnum("currency").notNull(),
    scope: scopeEnum("scope").notNull().default("PERSONAL"),
    initialBalanceCents: cents("initial_balance_cents").notNull().default(0),
    color: text("color").notNull(),
    archived: boolean("archived").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [unique("accounts_owner").on(t.userId, t.id)],
);

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: ownerId(),
    name: text("name").notNull(),
    kind: flowEnum("kind").notNull(),
    icon: text("icon").notNull(),
    color: text("color").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    unique("categories_owner").on(t.userId, t.id),
    uniqueIndex("categories_name").on(t.userId, t.kind, sql`lower(${t.name})`),
  ],
);

export const seasons = pgTable(
  "seasons",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: ownerId(),
    name: text("name").notNull(),
    startDate: day("start_date").notNull(),
    endDate: day("end_date").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.userId), check("seasons_dates", sql`${t.endDate} >= ${t.startDate}`)],
);

export const recurringRules = pgTable(
  "recurring_rules",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: ownerId(),
    description: text("description").notNull(),
    amountCents: cents("amount_cents").notNull(),
    type: flowEnum("type").notNull(),
    accountId: uuid("account_id").notNull(),
    categoryId: uuid("category_id"),
    /** Suscripción o servicio contratado: se muestra en "Servicios y suscripciones". */
    isSubscription: boolean("is_subscription").notNull().default(false),
    frequency: frequencyEnum("frequency").notNull(),
    interval: integer("interval").notNull().default(1),
    startDate: day("start_date").notNull(),
    endDate: day("end_date"),
    maxOccurrences: integer("max_occurrences"),
    weekendAdjustment: weekendEnum("weekend_adjustment").notNull().default("NONE"),
    onlyInSeason: boolean("only_in_season").notNull().default(false),
    active: boolean("active").notNull().default(true),
    /** Último día ya convertido en movimientos reales. */
    postedThrough: day("posted_through"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("recurring_rules_owner").on(t.userId, t.id),
    foreignKey({ columns: [t.userId, t.accountId], foreignColumns: [accounts.userId, accounts.id] }),
    foreignKey({ columns: [t.userId, t.categoryId], foreignColumns: [categories.userId, categories.id] }),
    check("recurring_rules_amount", sql`${t.amountCents} > 0`),
    check("recurring_rules_interval", sql`${t.interval} between 1 and 365`),
  ],
);

export const debts = pgTable(
  "debts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: ownerId(),
    name: text("name").notNull(),
    lender: text("lender"),
    kind: debtKindEnum("kind").notNull(),
    scope: scopeEnum("scope").notNull().default("PERSONAL"),
    currency: currencyEnum("currency").notNull(),
    principalCents: cents("principal_cents").notNull(),
    balanceCents: cents("balance_cents").notNull(),
    /** Interés nominal anual en centésimas de punto: 4,75 % = 475. */
    annualRateBps: integer("annual_rate_bps").notNull().default(0),
    installmentCents: cents("installment_cents").notNull(),
    nextPaymentDate: day("next_payment_date"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("debts_owner").on(t.userId, t.id),
    check("debts_amounts", sql`${t.principalCents} > 0 and ${t.balanceCents} >= 0 and ${t.installmentCents} > 0`),
  ],
);

export const transactions = pgTable(
  "transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: ownerId(),
    date: day("date").notNull(),
    description: text("description").notNull(),
    notes: text("notes"),
    type: transactionTypeEnum("type").notNull(),
    /** Siempre positivo y en la moneda de la cuenta de origen. */
    amountCents: cents("amount_cents").notNull(),
    accountId: uuid("account_id").notNull(),
    toAccountId: uuid("to_account_id"),
    /** Importe recibido en la cuenta de destino (difiere si cambia la moneda). */
    toAmountCents: cents("to_amount_cents"),
    categoryId: uuid("category_id"),
    ruleId: uuid("rule_id"),
    ruleDate: day("rule_date"),
    importKey: text("import_key"),
    /** Pago de una deuda: qué parte redujo el capital, para poder deshacerlo. */
    debtId: uuid("debt_id"),
    debtPrincipalCents: cents("debt_principal_cents"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("transactions_owner").on(t.userId, t.id),
    foreignKey({ columns: [t.userId, t.accountId], foreignColumns: [accounts.userId, accounts.id] }),
    foreignKey({ columns: [t.userId, t.toAccountId], foreignColumns: [accounts.userId, accounts.id] }),
    foreignKey({ columns: [t.userId, t.categoryId], foreignColumns: [categories.userId, categories.id] }),
    foreignKey({ columns: [t.userId, t.ruleId], foreignColumns: [recurringRules.userId, recurringRules.id] }),
    foreignKey({ columns: [t.userId, t.debtId], foreignColumns: [debts.userId, debts.id] }),
    check("transactions_debt", sql`(${t.debtId} is null) = (${t.debtPrincipalCents} is null)`),
    // Un cobro recurrente no puede registrarse dos veces, ni una línea de CSV importarse dos veces.
    uniqueIndex("transactions_rule_once").on(t.ruleId, t.ruleDate),
    uniqueIndex("transactions_import_once").on(t.userId, t.importKey),
    index("transactions_by_date").on(t.userId, t.date.desc()),
    index("transactions_by_account").on(t.accountId),
    index("transactions_by_to_account").on(t.toAccountId),
    check("transactions_amount", sql`${t.amountCents} > 0`),
    check(
      "transactions_transfer",
      sql`(${t.type} = 'TRANSFER' and ${t.toAccountId} is not null and ${t.toAccountId} <> ${t.accountId} and ${t.toAmountCents} > 0 and ${t.categoryId} is null)
       or (${t.type} <> 'TRANSFER' and ${t.toAccountId} is null and ${t.toAmountCents} is null)`,
    ),
  ],
);

/** Valor de mercado de una cuenta de inversión en una fecha. */
export const valuations = pgTable(
  "valuations",
  {
    userId: ownerId(),
    accountId: uuid("account_id").notNull(),
    date: day("date").notNull(),
    valueCents: cents("value_cents").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.accountId, t.date] }),
    foreignKey({ columns: [t.userId, t.accountId], foreignColumns: [accounts.userId, accounts.id] }).onDelete("cascade"),
  ],
);

export const budgets = pgTable(
  "budgets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: ownerId(),
    categoryId: uuid("category_id").notNull(),
    period: budgetPeriodEnum("period").notNull().default("MONTHLY"),
    amountCents: cents("amount_cents").notNull(),
    currency: currencyEnum("currency").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    unique("budgets_one_per_category").on(t.userId, t.categoryId, t.period),
    foreignKey({ columns: [t.userId, t.categoryId], foreignColumns: [categories.userId, categories.id] }).onDelete("cascade"),
    check("budgets_amount", sql`${t.amountCents} > 0`),
  ],
);

export const goals = pgTable(
  "goals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: ownerId(),
    name: text("name").notNull(),
    targetCents: cents("target_cents").notNull(),
    savedCents: cents("saved_cents").notNull().default(0),
    currency: currencyEnum("currency").notNull(),
    targetDate: day("target_date"),
    color: text("color").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.userId), check("goals_amounts", sql`${t.targetCents} > 0 and ${t.savedCents} >= 0`)],
);

export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: ownerId(),
    provider: text("provider").notNull(),
    number: text("number").notNull(),
    issueDate: day("issue_date").notNull(),
    dueDate: day("due_date"),
    amountCents: cents("amount_cents").notNull(),
    currency: currencyEnum("currency").notNull(),
    status: invoiceStatusEnum("status").notNull().default("PENDING"),
    source: invoiceSourceEnum("source").notNull().default("MANUAL"),
    transactionId: uuid("transaction_id"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("invoices_owner").on(t.userId, t.id),
    unique("invoices_number").on(t.userId, t.provider, t.number),
    foreignKey({ columns: [t.userId, t.transactionId], foreignColumns: [transactions.userId, transactions.id] }),
    index().on(t.transactionId),
    check("invoices_amount", sql`${t.amountCents} > 0`),
  ],
);

export const invoiceFiles = pgTable(
  "invoice_files",
  {
    invoiceId: uuid("invoice_id").primaryKey(),
    userId: ownerId(),
    size: integer("size").notNull(),
    content: bytea("content").notNull(),
  },
  (t) => [
    foreignKey({ columns: [t.userId, t.invoiceId], foreignColumns: [invoices.userId, invoices.id] }).onDelete("cascade"),
  ],
);

/** Claves para que un programa tuyo envíe facturas. Solo se guarda el hash. */
export const apiTokens = pgTable(
  "api_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: ownerId(),
    name: text("name").notNull(),
    hash: text("hash").notNull().unique(),
    hint: text("hint").notNull(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.userId)],
);

/** Tipos de referencia del BCE: cuántas unidades de la moneda equivalen a 1 EUR. */
export const fxRates = pgTable("fx_rates", {
  currency: currencyEnum("currency").primaryKey(),
  perEur: numeric("per_eur", { precision: 18, scale: 8, mode: "number" }).notNull(),
  date: day("date").notNull(),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Currency = (typeof currencyEnum.enumValues)[number];
export type Scope = (typeof scopeEnum.enumValues)[number];
export type AccountType = (typeof accountTypeEnum.enumValues)[number];
export type TransactionType = (typeof transactionTypeEnum.enumValues)[number];
export type Frequency = (typeof frequencyEnum.enumValues)[number];
export type WeekendAdjustment = (typeof weekendEnum.enumValues)[number];
export type DebtKind = (typeof debtKindEnum.enumValues)[number];
export type Account = typeof accounts.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type RecurringRule = typeof recurringRules.$inferSelect;
export type Season = typeof seasons.$inferSelect;
export type Budget = typeof budgets.$inferSelect;
export type Goal = typeof goals.$inferSelect;
export type Debt = typeof debts.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
