import { test } from "node:test";
import assert from "node:assert/strict";
import { price, overlaps } from "../src/domain/pricing.js";
const room = { capacidad: 5, tarifa_hora: 100 };
const data = {
  fecha_hora_entrada: "2027-01-01T12:00:00Z",
  fecha_hora_salida: "2027-01-01T14:01:00Z",
  numero_huespedes: 3,
  alumnos_acompanantes: ["Alumno adulto"],
};
const promos = [
  {
    id_promocion: 1,
    nombre: "Docente",
    tipo: "docente",
    porcentaje: 15,
    min_alumnos: 1,
    activa: true,
    vigencia_inicio: "2025-01-01",
    vigencia_fin: "2035-01-01",
  },
  {
    id_promocion: 2,
    nombre: "Grupo",
    tipo: "grupo_docente_alumnos",
    porcentaje: 25,
    min_alumnos: 1,
    activa: true,
    vigencia_inicio: "2025-01-01",
    vigencia_fin: "2035-01-01",
  },
];
test("cobra horas iniciadas y elige la mejor promoción sin acumular", () => {
  const p = price(
    room,
    { tipo_cliente: "docente", validado: true },
    data,
    promos,
  );
  assert.equal(p.importe_base, 300);
  assert.equal(p.descuento_aplicado, 75);
  assert.equal(p.total, 225);
  assert.equal(p.id_promocion, 2);
});
test("no descuenta a usuarios sin validación", () => {
  assert.equal(
    price(room, { tipo_cliente: "docente", validado: false }, data, promos)
      .descuento_aplicado,
    0,
  );
});
test("aplica descuento estudiante vigente", () => {
  const p = price(
    room,
    { tipo_cliente: "estudiante", validado: true },
    { ...data, alumnos_acompanantes: [] },
    [{ ...promos[0], tipo: "estudiante", porcentaje: 10 }],
  );
  assert.equal(p.total, 270);
});
test("excluye promociones vencidas e inactivas", () => {
  assert.equal(
    price(
      room,
      { tipo_cliente: "docente", validado: true },
      data,
      promos.map((p) => ({ ...p, activa: false })),
    ).total,
    300,
  );
  assert.equal(
    price(
      room,
      { tipo_cliente: "docente", validado: true },
      data,
      promos,
      new Date("2040-01-01"),
    ).total,
    300,
  );
});
test("sin alumnos solo aplica descuento docente", () => {
  assert.equal(
    price(
      room,
      { tipo_cliente: "docente", validado: true },
      { ...data, alumnos_acompanantes: [] },
      promos,
    ).total,
    255,
  );
});
test("rechaza fechas invertidas, capacidad y alumnos inconsistentes", () => {
  assert.throws(() =>
    price(
      room,
      {},
      { ...data, fecha_hora_salida: data.fecha_hora_entrada },
      [],
    ),
  );
  assert.throws(() => price(room, {}, { ...data, numero_huespedes: 9 }, []));
  assert.throws(() => price(room, { tipo_cliente: "general" }, data, []));
  assert.throws(() =>
    price(
      room,
      { tipo_cliente: "docente" },
      { ...data, numero_huespedes: 1 },
      [],
    ),
  );
});
test("traslapes: contenido, parcial y abarcado; intervalos adyacentes permitidos", () => {
  const t = (h) => `2027-01-01T${h}:00:00Z`;
  assert.equal(overlaps(t("12"), t("15"), t("14"), t("16")), true);
  assert.equal(overlaps(t("12"), t("18"), t("13"), t("15")), true);
  assert.equal(overlaps(t("13"), t("14"), t("12"), t("18")), true);
  assert.equal(overlaps(t("12"), t("14"), t("14"), t("16")), false);
  assert.equal(overlaps(t("12"), t("14"), t("15"), t("16")), false);
});
