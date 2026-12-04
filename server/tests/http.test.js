import { test } from "node:test";
import assert from "node:assert/strict";
import { handler } from "../../supabase/functions/motel-api/handler.ts";
const db = () => ({
  rpc: async (name, args) => ({
    data:
      args.operation === "health"
        ? { ok: true }
        : args.operation === "auth_limit"
          ? { allowed: true }
          : [],
    error: null,
  }),
});
const auth = () => ({
  auth: {
    getUser: async () => ({
      data: { user: null },
      error: { message: "invalid" },
    }),
  },
});
const request = (path, method = "GET", body) =>
  new Request("https://example.com/motel-api" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
test("health responde JSON remoto", async () => {
  const r = await handler(request("/health"), db, auth);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).ok, true);
});
test("reservaciones requieren autenticación", async () => {
  const r = await handler(request("/reservaciones"), db, auth);
  assert.equal(r.status, 401);
});
test("login valida datos antes de autenticar", async () => {
  const r = await handler(
    request("/auth/login", "POST", { correo: "incorrecto" }),
    db,
    auth,
  );
  assert.equal(r.status, 400);
});
test("disponibilidad rechaza periodo inválido", async () => {
  const r = await handler(
    request("/habitaciones/disponibles?entrada=mal&salida=mal&huespedes=0"),
    db,
    auth,
  );
  assert.equal(r.status, 400);
});
test("token falso se rechaza", async () => {
  const r = await handler(
    new Request("https://example.com/motel-api/reservaciones", {
      headers: { Authorization: "Bearer falso" },
    }),
    db,
    auth,
  );
  assert.equal(r.status, 401);
});
test("preflight habilita métodos de la API", async () => {
  const r = await handler(request("/habitaciones", "OPTIONS"), db, auth);
  assert.equal(r.status, 200);
  assert.match(r.headers.get("Access-Control-Allow-Methods"), /PATCH/);
});
