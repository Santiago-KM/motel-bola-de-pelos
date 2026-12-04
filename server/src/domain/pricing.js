export const activeStates = ["pendiente", "confirmada", "en_curso"];
export function overlaps(aStart, aEnd, bStart, bEnd) {
  return new Date(aStart) < new Date(bEnd) && new Date(aEnd) > new Date(bStart);
}
export function price(room, user, data, promotions, now = new Date()) {
  const start = new Date(data.fecha_hora_entrada),
    end = new Date(data.fecha_hora_salida);
  if (!Number.isFinite(+start) || !Number.isFinite(+end) || end <= start)
    throw Object.assign(
      new Error("La salida debe ser posterior a la entrada"),
      { status: 400 },
    );
  if (data.numero_huespedes > room.capacidad || data.numero_huespedes < 1)
    throw Object.assign(
      new Error("La cantidad de huéspedes excede la capacidad"),
      { status: 400 },
    );
  const alumnos = data.alumnos_acompanantes || [];
  if (
    alumnos.length &&
    (user.tipo_cliente !== "docente" ||
      alumnos.length + 1 > data.numero_huespedes)
  )
    throw Object.assign(
      new Error("Revisa los alumnos acompañantes y el número de huéspedes"),
      { status: 400 },
    );
  const eligible = promotions.filter(
    (p) =>
      p.activa &&
      new Date(p.vigencia_inicio) <= now &&
      new Date(p.vigencia_fin) >= now &&
      user.validado &&
      (p.tipo === user.tipo_cliente ||
        (p.tipo === "grupo_docente_alumnos" &&
          user.tipo_cliente === "docente" &&
          alumnos.length >= Math.max(1, p.min_alumnos))),
  );
  const promo = eligible.sort((a, b) => b.porcentaje - a.porcentaje)[0];
  const hours = Math.ceil((end - start) / 3600000),
    base = Math.round(hours * Number(room.tarifa_hora) * 100) / 100;
  const discount = Math.round(base * (promo?.porcentaje || 0)) / 100;
  return {
    importe_base: base,
    descuento_aplicado: discount,
    total: Math.round((base - discount) * 100) / 100,
    id_promocion: promo?.id_promocion || null,
    promocion: promo?.nombre || null,
    horas: hours,
  };
}
