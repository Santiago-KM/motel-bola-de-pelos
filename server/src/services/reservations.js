import { db } from "../config/database.js";
import { price } from "../domain/pricing.js";
export const fail = (status, message) => {
  throw Object.assign(new Error(message), { status });
};
export const own = (user, row) => {
  if (user.rol === "cliente" && row.id_cliente !== user.id_usuario)
    fail(403, "Esta reservación no te pertenece");
};
export async function saveBooking(user, data, id) {
  const c = await db.getConnection();
  try {
    await c.beginTransaction();
    let old;
    if (id) {
      const [r] = await c.execute(
        "SELECT * FROM reservaciones WHERE id_reservacion=? FOR UPDATE",
        [id],
      );
      old = r[0];
      if (!old) fail(404, "Reservación no encontrada");
      own(user, old);
      if (!["pendiente", "confirmada"].includes(old.estado))
        fail(409, "Solo puedes editar reservaciones pendientes o confirmadas");
    }
    const [rooms] = await c.execute(
      "SELECT * FROM habitaciones WHERE id_habitacion=? FOR UPDATE",
      [data.id_habitacion],
    );
    const room = rooms[0];
    if (!room || !room.activa || room.condicion !== "disponible")
      fail(409, "Habitación no disponible");
    if (new Date(data.fecha_hora_entrada) <= new Date())
      fail(400, "La entrada debe ser futura");
    const [conflicts] = await c.execute(
      "SELECT id_reservacion FROM reservaciones WHERE id_habitacion=? AND estado IN ('pendiente','confirmada','en_curso') AND fecha_hora_entrada < ? AND fecha_hora_salida > ? AND id_reservacion<>? FOR UPDATE",
      [
        data.id_habitacion,
        new Date(data.fecha_hora_salida),
        new Date(data.fecha_hora_entrada),
        id || 0,
      ],
    );
    if (conflicts.length)
      fail(409, "El horario ya está reservado. Elige otro periodo.");
    const [users] = await c.execute(
      "SELECT * FROM usuarios WHERE id_usuario=?",
      [old?.id_cliente || user.id_usuario],
    );
    const [promos] = await c.execute(
      "SELECT * FROM promociones WHERE activa=1",
    );
    const quote = price(room, users[0], data, promos);
    const values = [
      data.id_habitacion,
      new Date(data.fecha_hora_entrada),
      new Date(data.fecha_hora_salida),
      data.numero_huespedes,
      JSON.stringify(data.alumnos_acompanantes),
      quote.id_promocion,
      quote.importe_base,
      quote.descuento_aplicado,
      quote.total,
    ];
    if (id)
      await c.execute(
        "UPDATE reservaciones SET id_habitacion=?,fecha_hora_entrada=?,fecha_hora_salida=?,numero_huespedes=?,alumnos_acompanantes=?,id_promocion=?,importe_base=?,descuento_aplicado=?,total=?,alumnos_verificados=0 WHERE id_reservacion=?",
        [...values, id],
      );
    else {
      const [result] = await c.execute(
        "INSERT INTO reservaciones(id_habitacion,fecha_hora_entrada,fecha_hora_salida,numero_huespedes,alumnos_acompanantes,id_promocion,importe_base,descuento_aplicado,total,id_cliente) VALUES(?,?,?,?,?,?,?,?,?,?)",
        [...values, user.id_usuario],
      );
      id = result.insertId;
    }
    await c.commit();
    return { id_reservacion: Number(id), ...quote };
  } catch (e) {
    await c.rollback();
    throw e;
  } finally {
    c.release();
  }
}
export async function changeState(user, id, estado, verified) {
  const c = await db.getConnection();
  try {
    await c.beginTransaction();
    const [rows] = await c.execute(
      "SELECT * FROM reservaciones WHERE id_reservacion=? FOR UPDATE",
      [id],
    );
    const row = rows[0];
    if (!row) fail(404, "Reservación no encontrada");
    own(user, row);
    if (user.rol === "cliente" && estado !== "cancelada")
      fail(403, "Solo el personal puede realizar esta acción");
    const transitions = {
      pendiente: ["confirmada", "cancelada"],
      confirmada: ["en_curso", "cancelada"],
      en_curso: ["finalizada"],
      finalizada: [],
      cancelada: [],
    };
    if (!transitions[row.estado].includes(estado))
      fail(409, "Cambio de estado no permitido");
    const [rooms] = await c.execute(
      "SELECT * FROM habitaciones WHERE id_habitacion=? FOR UPDATE",
      [row.id_habitacion],
    );
    if (["confirmada", "en_curso"].includes(estado)) {
      if (!rooms[0].activa || rooms[0].condicion !== "disponible")
        fail(409, "La habitación no está disponible");
      const [conflicts] = await c.execute(
        "SELECT id_reservacion FROM reservaciones WHERE id_habitacion=? AND id_reservacion<>? AND estado IN ('pendiente','confirmada','en_curso') AND fecha_hora_entrada < ? AND fecha_hora_salida > ? FOR UPDATE",
        [row.id_habitacion, id, row.fecha_hora_salida, row.fecha_hora_entrada],
      );
      if (conflicts.length) fail(409, "Hay un traslape de horarios");
      if (new Date(row.fecha_hora_salida) <= new Date())
        fail(409, "La reservación ya venció");
      const [p] = await c.execute(
        "SELECT tipo FROM promociones WHERE id_promocion=?",
        [row.id_promocion],
      );
      if (
        p[0]?.tipo === "grupo_docente_alumnos" &&
        !verified &&
        !row.alumnos_verificados
      )
        fail(400, "Verifica los alumnos acompañantes antes de confirmar");
    }
    await c.execute(
      "UPDATE reservaciones SET estado=?,alumnos_verificados=? WHERE id_reservacion=?",
      [estado, Boolean(verified || row.alumnos_verificados), id],
    );
    if (estado === "en_curso")
      await c.execute(
        "UPDATE habitaciones SET condicion='ocupada' WHERE id_habitacion=?",
        [row.id_habitacion],
      );
    if (estado === "finalizada")
      await c.execute(
        "UPDATE habitaciones SET condicion='limpieza' WHERE id_habitacion=?",
        [row.id_habitacion],
      );
    await c.commit();
    return { estado };
  } catch (e) {
    await c.rollback();
    throw e;
  } finally {
    c.release();
  }
}
