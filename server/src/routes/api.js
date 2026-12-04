import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { db } from "../config/database.js";
import { env } from "../config/env.js";
import { auth, roles } from "../middleware/auth.js";
import { booking, room, promotion } from "../domain/schemas.js";
import { price } from "../domain/pricing.js";
import {
  saveBooking,
  changeState,
  fail,
  own,
} from "../services/reservations.js";
export const api = Router();
const staff = roles("admin", "recepcion"),
  admin = roles("admin");
const session = (user) => ({
  token: jwt.sign({}, env.secret, {
    subject: String(user.id_usuario),
    expiresIn: "8h",
    algorithm: "HS256",
  }),
  user: (({ password_hash, ...safe }) => safe)(user),
});
api.get("/health", async (req, res) => {
  await db.query("SELECT 1");
  res.json({ ok: true });
});
const authLimit = rateLimit({
  windowMs: 15 * 60000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});
api.post("/auth/registro", authLimit, async (req, res) => {
  const data = z
    .object({
      nombre: z.string().trim().min(2).max(120),
      correo: z
        .string()
        .email()
        .max(190)
        .transform((v) => v.toLowerCase()),
      password: z.string().min(10).max(72),
      tipo_cliente: z
        .enum(["general", "estudiante", "docente"])
        .default("general"),
    })
    .parse(req.body);
  const [r] = await db.execute(
    "INSERT INTO usuarios(nombre,correo,password_hash,tipo_cliente) VALUES(?,?,?,?)",
    [
      data.nombre,
      data.correo,
      await bcrypt.hash(data.password, 12),
      data.tipo_cliente,
    ],
  );
  const [u] = await db.execute("SELECT * FROM usuarios WHERE id_usuario=?", [
    r.insertId,
  ]);
  res.status(201).json(session(u[0]));
});
api.post("/auth/login", authLimit, async (req, res) => {
  const d = z
    .object({
      correo: z
        .string()
        .email()
        .transform((v) => v.toLowerCase()),
      password: z.string().min(1).max(72),
    })
    .parse(req.body);
  const [r] = await db.execute("SELECT * FROM usuarios WHERE correo=?", [
    d.correo,
  ]);
  if (!r[0] || !(await bcrypt.compare(d.password, r[0].password_hash)))
    fail(401, "Correo o contraseña incorrectos");
  res.json(session(r[0]));
});
api.get("/auth/me", auth, (req, res) => res.json(req.user));
api.get("/habitaciones", async (req, res) => {
  const capacity = z.coerce
    .number()
    .int()
    .min(1)
    .max(30)
    .parse(req.query.huespedes || 1);
  const [r] = await db.execute(
    "SELECT * FROM habitaciones WHERE activa=1 AND capacidad>=? ORDER BY tarifa_hora",
    [capacity],
  );
  res.json(r);
});
api.get("/habitaciones/disponibles", async (req, res) => {
  const d = z
    .object({
      entrada: z.string().datetime({ offset: true }),
      salida: z.string().datetime({ offset: true }),
      huespedes: z.coerce.number().int().min(1).max(30),
    })
    .parse(req.query);
  if (new Date(d.salida) <= new Date(d.entrada)) fail(400, "Periodo inválido");
  const [r] = await db.execute(
    "SELECT h.* FROM habitaciones h WHERE h.activa=1 AND h.condicion='disponible' AND h.capacidad>=? AND NOT EXISTS (SELECT 1 FROM reservaciones r WHERE r.id_habitacion=h.id_habitacion AND r.estado IN ('pendiente','confirmada','en_curso') AND r.fecha_hora_entrada<? AND r.fecha_hora_salida>?)",
    [d.huespedes, new Date(d.salida), new Date(d.entrada)],
  );
  res.json(r);
});
api.get("/habitaciones/:id", async (req, res) => {
  const [r] = await db.execute(
    "SELECT * FROM habitaciones WHERE id_habitacion=?",
    [req.params.id],
  );
  if (!r[0]) fail(404, "Habitación no encontrada");
  res.json(r[0]);
});
api.post("/habitaciones", auth, admin, async (req, res) => {
  const d = room.parse(req.body);
  const [r] = await db.execute(
    "INSERT INTO habitaciones(nombre,descripcion,servicios,capacidad,tarifa_hora,foto_url,condicion,activa) VALUES(?,?,?,?,?,?,?,?)",
    [
      d.nombre,
      d.descripcion,
      JSON.stringify(d.servicios),
      d.capacidad,
      d.tarifa_hora,
      d.foto_url,
      d.condicion,
      d.activa,
    ],
  );
  res.status(201).json({ id_habitacion: r.insertId });
});
api.put("/habitaciones/:id", auth, admin, async (req, res) => {
  const d = room.parse(req.body);
  const [r] = await db.execute(
    "UPDATE habitaciones SET nombre=?,descripcion=?,servicios=?,capacidad=?,tarifa_hora=?,foto_url=?,condicion=?,activa=? WHERE id_habitacion=?",
    [
      d.nombre,
      d.descripcion,
      JSON.stringify(d.servicios),
      d.capacidad,
      d.tarifa_hora,
      d.foto_url,
      d.condicion,
      d.activa,
      req.params.id,
    ],
  );
  if (!r.affectedRows) fail(404, "Habitación no encontrada");
  res.json({ ok: true });
});
api.patch("/habitaciones/:id/condicion", auth, staff, async (req, res) => {
  const d = z
    .object({ condicion: z.enum(["disponible", "limpieza", "mantenimiento"]) })
    .parse(req.body);
  const c = await db.getConnection();
  try {
    await c.beginTransaction();
    const [r] = await c.execute(
      "SELECT * FROM habitaciones WHERE id_habitacion=? FOR UPDATE",
      [req.params.id],
    );
    if (!r[0]) fail(404, "Habitación no encontrada");
    const [busy] = await c.execute(
      "SELECT id_reservacion FROM reservaciones WHERE id_habitacion=? AND estado='en_curso'",
      [req.params.id],
    );
    if (busy.length)
      fail(409, "Registra la salida antes de cambiar la condición");
    await c.execute(
      "UPDATE habitaciones SET condicion=? WHERE id_habitacion=?",
      [d.condicion, req.params.id],
    );
    await c.commit();
    res.json({ ok: true });
  } catch (e) {
    await c.rollback();
    throw e;
  } finally {
    c.release();
  }
});
api.delete("/habitaciones/:id", auth, admin, async (req, res) => {
  const [r] = await db.execute(
    "UPDATE habitaciones SET activa=0 WHERE id_habitacion=?",
    [req.params.id],
  );
  if (!r.affectedRows) fail(404, "Habitación no encontrada");
  res.status(204).end();
});
api.get("/promociones", async (req, res) => {
  const [r] = await db.execute(
    "SELECT * FROM promociones WHERE activa=1 AND vigencia_inicio<=UTC_TIMESTAMP() AND vigencia_fin>=UTC_TIMESTAMP()",
  );
  res.json(r);
});
api.get("/admin/promociones", auth, admin, async (req, res) => {
  const [r] = await db.query("SELECT * FROM promociones");
  res.json(r);
});
api.get("/admin/habitaciones", auth, staff, async (req, res) => {
  const [r] = await db.query("SELECT * FROM habitaciones");
  res.json(r);
});
api.post("/promociones", auth, admin, async (req, res) => {
  const d = promotion.parse(req.body);
  const [r] = await db.execute(
    "INSERT INTO promociones(nombre,tipo,porcentaje,requisitos,min_alumnos,vigencia_inicio,vigencia_fin,activa) VALUES(?,?,?,?,?,?,?,?)",
    [
      d.nombre,
      d.tipo,
      d.porcentaje,
      d.requisitos,
      d.min_alumnos,
      new Date(d.vigencia_inicio),
      new Date(d.vigencia_fin),
      d.activa,
    ],
  );
  res.status(201).json({ id_promocion: r.insertId });
});
api.put("/promociones/:id", auth, admin, async (req, res) => {
  const d = promotion.parse(req.body);
  const [r] = await db.execute(
    "UPDATE promociones SET nombre=?,tipo=?,porcentaje=?,requisitos=?,min_alumnos=?,vigencia_inicio=?,vigencia_fin=?,activa=? WHERE id_promocion=?",
    [
      d.nombre,
      d.tipo,
      d.porcentaje,
      d.requisitos,
      d.min_alumnos,
      new Date(d.vigencia_inicio),
      new Date(d.vigencia_fin),
      d.activa,
      req.params.id,
    ],
  );
  if (!r.affectedRows) fail(404, "Promoción no encontrada");
  res.json({ ok: true });
});
api.delete("/promociones/:id", auth, admin, async (req, res) => {
  await db.execute("UPDATE promociones SET activa=0 WHERE id_promocion=?", [
    req.params.id,
  ]);
  res.status(204).end();
});
api.post("/reservaciones/cotizar", auth, async (req, res) => {
  const d = booking.parse(req.body);
  let customer = req.user;
  if (req.body.id_reservacion !== undefined) {
    const id = z.coerce
      .number()
      .int()
      .positive()
      .parse(req.body.id_reservacion);
    const [rows] = await db.execute(
      "SELECT * FROM reservaciones WHERE id_reservacion=?",
      [id],
    );
    if (!rows[0]) fail(404, "Reservación no encontrada");
    own(req.user, rows[0]);
    const [users] = await db.execute(
      "SELECT * FROM usuarios WHERE id_usuario=?",
      [rows[0].id_cliente],
    );
    customer = users[0];
  }
  const [r] = await db.execute(
    "SELECT * FROM habitaciones WHERE id_habitacion=? AND activa=1",
    [d.id_habitacion],
  );
  if (!r[0]) fail(404, "Habitación no encontrada");
  const [p] = await db.query("SELECT * FROM promociones WHERE activa=1");
  res.json(price(r[0], customer, d, p));
});
api.post("/reservaciones", auth, async (req, res) =>
  res.status(201).json(await saveBooking(req.user, booking.parse(req.body))),
);
api.get("/reservaciones", auth, async (req, res) => {
  const [r] = await db.execute(
    "SELECT r.*,h.nombre AS habitacion,u.nombre AS cliente FROM reservaciones r JOIN habitaciones h USING(id_habitacion) JOIN usuarios u ON u.id_usuario=r.id_cliente " +
      (req.user.rol === "cliente" ? "WHERE r.id_cliente=? " : "") +
      "ORDER BY r.fecha_hora_entrada DESC",
    req.user.rol === "cliente" ? [req.user.id_usuario] : [],
  );
  res.json(r);
});
api.get("/reservaciones/:id", auth, async (req, res) => {
  const [r] = await db.execute(
    "SELECT * FROM reservaciones WHERE id_reservacion=?",
    [req.params.id],
  );
  if (!r[0]) fail(404, "Reservación no encontrada");
  own(req.user, r[0]);
  res.json(r[0]);
});
api.put("/reservaciones/:id", auth, async (req, res) =>
  res.json(await saveBooking(req.user, booking.parse(req.body), req.params.id)),
);
api.patch("/reservaciones/:id/estado", auth, async (req, res) => {
  const d = z
    .object({
      estado: z.enum(["confirmada", "en_curso", "finalizada", "cancelada"]),
      alumnos_verificados: z.boolean().optional(),
    })
    .parse(req.body);
  res.json(
    await changeState(req.user, req.params.id, d.estado, d.alumnos_verificados),
  );
});
api.delete("/reservaciones/:id", auth, admin, async (req, res) => {
  const [r] = await db.execute(
    "DELETE FROM reservaciones WHERE id_reservacion=? AND estado<>'en_curso'",
    [req.params.id],
  );
  if (!r.affectedRows) fail(409, "No existe o tiene una estancia en curso");
  res.status(204).end();
});
api.get("/clientes", auth, staff, async (req, res) => {
  const [r] = await db.query(
    "SELECT id_usuario,nombre,correo,rol,tipo_cliente,validado FROM usuarios ORDER BY nombre",
  );
  res.json(r);
});
api.patch("/usuarios/:id/validacion", auth, staff, async (req, res) => {
  const d = z.object({ validado: z.boolean() }).parse(req.body);
  const [r] = await db.execute(
    "UPDATE usuarios SET validado=? WHERE id_usuario=? AND tipo_cliente IN ('estudiante','docente')",
    [d.validado, req.params.id],
  );
  if (!r.affectedRows) fail(404, "Estudiante o docente no encontrado");
  res.json({ ok: true });
});
api.patch("/usuarios/:id/rol", auth, admin, async (req, res) => {
  const d = z
    .object({ rol: z.enum(["cliente", "recepcion", "admin"]) })
    .parse(req.body);
  if (Number(req.params.id) === req.user.id_usuario)
    fail(400, "No puedes cambiar tu propio rol");
  await db.execute("UPDATE usuarios SET rol=? WHERE id_usuario=?", [
    d.rol,
    req.params.id,
  ]);
  res.json({ ok: true });
});
api.get("/admin/resumen", auth, staff, async (req, res) => {
  const [estados] = await db.query(
    "SELECT estado,COUNT(*) AS cantidad FROM reservaciones GROUP BY estado",
  );
  const [ocupacion] = await db.query(
    "SELECT condicion,COUNT(*) AS cantidad FROM habitaciones WHERE activa=1 GROUP BY condicion",
  );
  const [entradas] = await db.query(
    "SELECT r.*,h.nombre AS habitacion,u.nombre AS cliente FROM reservaciones r JOIN habitaciones h USING(id_habitacion) JOIN usuarios u ON u.id_usuario=r.id_cliente WHERE DATE(CONVERT_TZ(r.fecha_hora_entrada,'+00:00','-06:00'))=DATE(UTC_TIMESTAMP()-INTERVAL 6 HOUR) ORDER BY fecha_hora_entrada",
  );
  res.json({ estados, ocupacion, entradas });
});
