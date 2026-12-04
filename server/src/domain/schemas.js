import { z } from "zod";
const date = z.string().datetime({ offset: true });
export const booking = z.object({
  id_habitacion: z.coerce.number().int().positive(),
  fecha_hora_entrada: date,
  fecha_hora_salida: date,
  numero_huespedes: z.coerce.number().int().min(1).max(30),
  alumnos_acompanantes: z
    .array(z.string().trim().min(2).max(120))
    .max(29)
    .default([]),
});
export const room = z.object({
  nombre: z.string().trim().min(2).max(100),
  descripcion: z.string().min(5).max(2000),
  servicios: z.array(z.string().min(1).max(80)).max(20),
  capacidad: z.coerce.number().int().min(1).max(30),
  tarifa_hora: z.coerce.number().positive().max(100000),
  foto_url: z
    .string()
    .url()
    .refine((v) => v.startsWith("https://"), "Usa HTTPS"),
  condicion: z
    .enum(["disponible", "ocupada", "limpieza", "mantenimiento"])
    .default("disponible"),
  activa: z.boolean().default(true),
});
export const promotion = z
  .object({
    nombre: z.string().min(2).max(100),
    tipo: z.enum(["estudiante", "docente", "grupo_docente_alumnos"]),
    porcentaje: z.coerce.number().min(0).max(100),
    requisitos: z.string().max(2000),
    min_alumnos: z.coerce.number().int().min(1).max(29).default(1),
    vigencia_inicio: date,
    vigencia_fin: date,
    activa: z.boolean().default(true),
  })
  .refine(
    (p) => new Date(p.vigencia_fin) > new Date(p.vigencia_inicio),
    "Vigencia inválida",
  );
