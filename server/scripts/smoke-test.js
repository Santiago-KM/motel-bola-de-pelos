import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const privateFile = new URL("../../tmp/bootstrap.json", import.meta.url);
const secrets = existsSync(privateFile)
  ? JSON.parse(readFileSync(privateFile, "utf8"))
  : {};
const base =
  process.env.TEST_API_URL ||
  "https://ietisjrbwvqnfszrekpx.supabase.co/functions/v1/motel-api";
async function call(path, method = "GET", body, token) {
  const r = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, data: r.status === 204 ? null : await r.json() };
}
const login = async (correo) => {
  const r = await call("/auth/login", "POST", {
    correo,
    password:
      correo === "admin@motel.test"
        ? process.env.TEST_ADMIN_PASSWORD || secrets.admin
        : "DemoMotel2026!",
  });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  return r.data.token;
};
const token = await login("cliente@motel.test"),
  admin = await login("admin@motel.test"),
  teacher = await login("docente@motel.test");
const rooms = await call("/habitaciones");
assert.equal(rooms.status, 200);
assert.equal(rooms.data.length, 8);
const start = new Date(Date.now() + 10 * 86400000),
  end = new Date(+start + 2 * 3600000);
const payload = {
  id_habitacion: rooms.data[0].id_habitacion,
  fecha_hora_entrada: start.toISOString(),
  fecha_hora_salida: end.toISOString(),
  numero_huespedes: 2,
  alumnos_acompanantes: [],
};
const ids = [];
try {
  const quote = await call("/reservaciones/cotizar", "POST", payload, token);
  assert.equal(quote.status, 200);
  assert.equal(quote.data.total, rooms.data[0].tarifa_hora * 2);
  const group = await call(
    "/reservaciones/cotizar",
    "POST",
    { ...payload, alumnos_acompanantes: ["Alumno Adulto Demo"] },
    teacher,
  );
  assert.equal(group.status, 200);
  assert.equal(group.data.total, quote.data.total * 0.75);
  const results = await Promise.all([
    call("/reservaciones", "POST", payload, token),
    call("/reservaciones", "POST", payload, token),
  ]);
  for (const r of results)
    if (r.status === 201) ids.push(r.data.id_reservacion);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  const id = ids[0];
  assert.equal(
    (await call("/reservaciones/" + id, "GET", undefined, teacher)).status,
    403,
  );
  assert.equal(
    (await call("/admin/resumen", "GET", undefined, token)).status,
    403,
  );
  assert.equal(
    (await call("/admin/resumen", "GET", undefined, admin)).status,
    200,
  );
  assert.equal(
    (
      await call(
        "/reservaciones/" + id + "/estado",
        "PATCH",
        { estado: "cancelada" },
        token,
      )
    ).status,
    200,
  );
  const created = await call("/reservaciones", "POST", payload, token);
  assert.equal(created.status, 201);
  ids.push(created.data.id_reservacion);
  assert.equal(
    (
      await call(
        "/reservaciones/" + created.data.id_reservacion + "/estado",
        "PATCH",
        { estado: "confirmada" },
        admin,
      )
    ).status,
    200,
  );
  assert.equal(
    (
      await call(
        "/reservaciones/" + created.data.id_reservacion + "/estado",
        "PATCH",
        { estado: "cancelada" },
        admin,
      )
    ).status,
    200,
  );
  const groupPayload = {
    ...payload,
    id_habitacion: rooms.data[1].id_habitacion,
    alumnos_acompanantes: ["Alumno Adulto Demo"],
  };
  const groupBooking = await call(
    "/reservaciones",
    "POST",
    groupPayload,
    teacher,
  );
  assert.equal(groupBooking.status, 201);
  const groupId = groupBooking.data.id_reservacion;
  ids.push(groupId);
  const staffQuote = await call(
    "/reservaciones/cotizar",
    "POST",
    { ...groupPayload, id_reservacion: groupId },
    admin,
  );
  assert.equal(staffQuote.data.total, groupBooking.data.total);
  assert.equal(
    (
      await call(
        "/reservaciones/" + groupId + "/estado",
        "PATCH",
        { estado: "confirmada" },
        admin,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await call(
        "/reservaciones/" + groupId + "/estado",
        "PATCH",
        { estado: "confirmada", alumnos_verificados: true },
        admin,
      )
    ).status,
    200,
  );
  assert.equal(
    (
      await call(
        "/reservaciones/" + groupId + "/estado",
        "PATCH",
        { estado: "cancelada" },
        admin,
      )
    ).status,
    200,
  );
  console.log(
    "OK: login, 8 habitaciones, cotización, descuento grupal, concurrencia (201/409), propiedad, roles, panel, confirmación y cancelación.",
  );
} finally {
  for (const id of ids)
    await call("/reservaciones/" + id, "DELETE", undefined, admin);
}
