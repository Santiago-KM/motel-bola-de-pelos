import { test, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
process.env.JWT_SECRET = "test-only-secret-with-at-least-thirty-two-characters";
const { app } = await import("../src/app.js");
const { db } = await import("../src/config/database.js");
after(() => db.end());
test("ruta inexistente responde JSON 404", async () => {
  const r = await request(app).get("/api/no-existe");
  assert.equal(r.status, 404);
  assert.match(r.body.error, /Ruta/);
});
test("reservaciones requieren autenticación", async () => {
  const r = await request(app).get("/api/reservaciones");
  assert.equal(r.status, 401);
});
test("login valida datos antes de consultar MySQL", async () => {
  const r = await request(app)
    .post("/api/auth/login")
    .send({ correo: "incorrecto" });
  assert.equal(r.status, 400);
});
test("disponibilidad rechaza periodo inválido", async () => {
  const r = await request(app).get(
    "/api/habitaciones/disponibles?entrada=mal&salida=mal&huespedes=0",
  );
  assert.equal(r.status, 400);
});
