import { DrizzleQueryError } from "drizzle-orm/errors";
import { expect, it } from "vitest";
import { describeError } from "@/lib/log";

const secret = "ana@example.test";
const failed = (cause: Error) => new DrizzleQueryError("insert into x values ($1)", [secret], cause);

it("los registros nunca incluyen los valores de una consulta", () => {
  const duplicate = Object.assign(new Error(`Key (email)=(${secret}) already exists`), { code: "23505", constraint: "user_email" });
  expect(describeError(failed(duplicate))).toBe("Error de base de datos: PostgreSQL 23505 user_email");
  expect(describeError(duplicate)).toBe("Error de base de datos: PostgreSQL 23505 user_email");
  expect(describeError(new Error("envuelto", { cause: failed(Object.assign(new Error("x"), { code: "ECONNREFUSED" })) }))).toBe("Error de base de datos: ECONNREFUSED");
  expect(describeError(`Aviso: Failed query: select\nparams: ${secret}`)).toBe("Aviso: [consulta fallida]");
});

it("los demás errores se conservan enteros", () => {
  const error = new TypeError("algo");
  expect(describeError(error)).toBe(error);
  expect(describeError("texto")).toBe("texto");
});
