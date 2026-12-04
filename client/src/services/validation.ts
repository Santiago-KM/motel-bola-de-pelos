import { z } from "zod";
export const credentials = z.object({
  correo: z.string().email("Escribe un correo válido"),
  password: z.string().min(1, "Escribe tu contraseña"),
});
export const registration = credentials.extend({
  nombre: z.string().trim().min(2, "Escribe tu nombre"),
  password: z.string().min(10, "Usa al menos 10 caracteres").max(72),
  tipo_cliente: z.enum(["general", "estudiante", "docente"]),
});
export function localISO(value: string) {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value))
    throw new Error("Usa el formato AAAA-MM-DD HH:mm");
  const d = new Date(value.replace(" ", "T"));
  if (!Number.isFinite(+d) || localInput(d.toISOString()) !== value)
    throw new Error("Fecha inválida");
  return d.toISOString();
}
export const bookingSchema = z
  .object({
    id_habitacion: z.number().int().positive(),
    fecha_hora_entrada: z.string().datetime(),
    fecha_hora_salida: z.string().datetime(),
    numero_huespedes: z.number().int().min(1).max(30),
    alumnos_acompanantes: z.array(z.string().min(2)).max(29),
  })
  .refine(
    (d) => new Date(d.fecha_hora_salida) > new Date(d.fecha_hora_entrada),
    "La salida debe ser posterior a la entrada",
  );
export function localInput(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
export const errorMessage = (e: unknown) =>
  e instanceof z.ZodError
    ? e.issues.map((i) => i.message).join(". ")
    : (e as Error).message;
