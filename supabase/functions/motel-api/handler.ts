import { z } from "zod";
import { booking, room, promotion } from "./schemas.ts";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
  Vary: "Origin",
};
const failure = (status: number, message: string): never => {
  throw Object.assign(new Error(message), { status });
};
export async function handler(
  req: Request,
  makeDb: () => any,
  makeAuth: () => any,
): Promise<Response> {
  const send = (value: unknown, status = 200) =>
    new Response(status === 204 ? null : JSON.stringify(value), {
      status,
      headers: {
        ...cors,
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    if (Number(req.headers.get("content-length") || 0) > 100000)
      failure(413, "Solicitud demasiado grande");
    const url = new URL(req.url),
      path =
        url.pathname.replace(/^.*\/motel-api/, "").replace(/^\/api/, "") || "/",
      method = req.method;
    let body: any = {};
    if (!["GET", "HEAD"].includes(method)) {
      const raw = await req.text();
      if (raw.length > 100000) failure(413, "Solicitud demasiado grande");
      try {
        body = raw ? JSON.parse(raw) : {};
      } catch {
        failure(400, "JSON inválido");
      }
    }
    const db = makeDb(),
      auth = makeAuth();
    const rpc = async (
      op: string,
      data: any = {},
      actor: string | null = null,
    ) => {
      const { data: result, error } = await db.rpc("motel_api", {
        actor,
        operation: op,
        payload: data,
      });
      if (error) {
        const code = error.code;
        const status =
          code === "42501"
            ? 403
            : code === "P0002"
              ? 404
              : ["23P01", "23505", "40P01"].includes(code)
                ? 409
                : ["22023", "23514", "22P02", "22007", "P0001"].includes(code)
                  ? 400
                  : 500;
        if (status === 500) {
          console.error("Database operation failed", op, error.code);
          failure(500, "No se pudo completar la operación");
        }
        failure(status, error.message);
      }
      return result;
    };
    if (path === "/auth/login" && method === "POST") {
      const d = z
        .object({
          correo: z.string().email().max(190),
          password: z.string().min(1).max(72),
        })
        .parse(body);
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown";
      const limit = await rpc("auth_limit", {
        key: await digest(ip + "|" + d.correo.toLowerCase()),
      });
      if (!limit.allowed)
        failure(429, "Demasiados intentos. Espera 15 minutos.");
      const { data, error } = await auth.auth.signInWithPassword({
        email: d.correo,
        password: d.password,
      });
      if (error) failure(401, "Correo o contraseña incorrectos");
      const user = await rpc("me", {}, data.user.id);
      return send({
        token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        user,
      });
    }
    if (path === "/auth/refresh" && method === "POST") {
      const d = z
        .object({ refresh_token: z.string().min(1).max(4000) })
        .parse(body);
      const { data, error } = await auth.auth.refreshSession(d);
      if (error || !data.session)
        failure(401, "La sesión venció. Inicia sesión de nuevo.");
      return send({
        token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });
    }
    if (path === "/auth/registro" && method === "POST") {
      const d = z
        .object({
          nombre: z.string().trim().min(2).max(120),
          correo: z.string().email().max(190),
          password: z.string().min(10).max(72),
          tipo_cliente: z
            .enum(["general", "estudiante", "docente"])
            .default("general"),
        })
        .parse(body);
      const { data, error } = await auth.auth.signUp({
        email: d.correo,
        password: d.password,
        options: { data: { nombre: d.nombre, tipo_cliente: d.tipo_cliente } },
      });
      if (error) failure(400, error.message);
      if (!data.user || !data.session)
        return send(
          {
            message:
              "Revisa tu correo y confirma la cuenta antes de iniciar sesión.",
          },
          202,
        );
      return send(
        {
          token: data.session.access_token,
          refresh_token: data.session.refresh_token,
          user: await rpc("me", {}, data.user.id),
        },
        201,
      );
    }
    const publicOps: Record<string, string> = {
      "/health": "health",
      "/habitaciones": "rooms",
      "/habitaciones/disponibles": "available",
      "/promociones": "promos",
      "/vista-servidor": "server_view",
    };
    if (method === "GET" && publicOps[path]) {
      const params = Object.fromEntries(url.searchParams);
      if (path === "/habitaciones/disponibles")
        z.object({
          entrada: z.string().datetime({ offset: true }),
          salida: z.string().datetime({ offset: true }),
          huespedes: z.coerce.number().int().min(1).max(30),
        }).parse(params);
      return send(await rpc(publicOps[path], params));
    }
    if (method === "GET" && /^\/habitaciones\/\d+$/.test(path))
      return send(await rpc("room", { id: Number(path.split("/").pop()) }));
    const token = (req.headers.get("Authorization") || "").replace(
      /^Bearer /,
      "",
    );
    if (!token) failure(401, "Inicia sesión para continuar");
    const { data: authData, error: authError } = await auth.auth.getUser(token);
    if (authError || !authData.user)
      failure(401, "La sesión venció. Inicia sesión de nuevo.");
    const actor = authData.user.id;
    if (path === "/auth/logout" && method === "POST") {
      await db.auth.admin.signOut(token, "global");
      return send({ ok: true });
    }
    const fixed: Record<string, string> = {
      "GET /auth/me": "me",
      "GET /reservaciones": "bookings",
      "GET /clientes": "users",
      "GET /admin/resumen": "summary",
      "GET /admin/habitaciones": "all_rooms",
      "GET /admin/promociones": "all_promos",
    };
    if (fixed[method + " " + path])
      return send(await rpc(fixed[method + " " + path], {}, actor));
    if (path === "/reservaciones/cotizar" && method === "POST") {
      const d = booking.parse(body);
      return send(
        await rpc(
          "quote",
          {
            ...d,
            ...(body.id_reservacion
              ? {
                  id_reservacion: z.coerce
                    .number()
                    .int()
                    .positive()
                    .parse(body.id_reservacion),
                }
              : {}),
          },
          actor,
        ),
      );
    }
    if (path === "/reservaciones" && method === "POST")
      return send(await rpc("save_booking", booking.parse(body), actor), 201);
    if (path === "/habitaciones" && method === "POST")
      return send(await rpc("save_room", room.parse(body), actor), 201);
    if (path === "/promociones" && method === "POST")
      return send(await rpc("save_promo", promotion.parse(body), actor), 201);
    const parts = path.split("/").filter(Boolean),
      id = parts[1];
    if (parts[0] === "reservaciones" && /^\d+$/.test(id || "")) {
      if (method === "GET" && parts.length === 2)
        return send(await rpc("booking", { id: Number(id) }, actor));
      if (method === "PUT" && parts.length === 2)
        return send(
          await rpc(
            "save_booking",
            { ...booking.parse(body), id: Number(id) },
            actor,
          ),
        );
      if (method === "DELETE" && parts.length === 2) {
        await rpc("delete_booking", { id: Number(id) }, actor);
        return send(null, 204);
      }
      if (method === "PATCH" && parts[2] === "estado") {
        const d = z
          .object({
            estado: z.enum([
              "confirmada",
              "en_curso",
              "finalizada",
              "cancelada",
            ]),
            alumnos_verificados: z.boolean().default(false),
          })
          .parse(body);
        return send(await rpc("state", { ...d, id: Number(id) }, actor));
      }
    }
    if (
      ["habitaciones", "promociones"].includes(parts[0]) &&
      /^\d+$/.test(id || "")
    ) {
      if (method === "PUT")
        return send(
          await rpc(
            parts[0] === "habitaciones" ? "save_room" : "save_promo",
            {
              ...(parts[0] === "habitaciones" ? room : promotion).parse(body),
              id: Number(id),
            },
            actor,
          ),
        );
      if (method === "DELETE") {
        await rpc(
          parts[0] === "habitaciones" ? "delete_room" : "delete_promo",
          { id: Number(id) },
          actor,
        );
        return send(null, 204);
      }
      if (
        method === "PATCH" &&
        parts[0] === "habitaciones" &&
        parts[2] === "condicion"
      ) {
        const d = z
          .object({
            condicion: z.enum(["disponible", "limpieza", "mantenimiento"]),
          })
          .parse(body);
        return send(await rpc("condition", { ...d, id: Number(id) }, actor));
      }
    }
    if (parts[0] === "usuarios" && method === "PATCH") {
      z.string().uuid().parse(id);
      if (parts[2] === "validacion")
        return send(
          await rpc(
            "validate_user",
            { id, ...z.object({ validado: z.boolean() }).parse(body) },
            actor,
          ),
        );
      if (parts[2] === "rol")
        return send(
          await rpc(
            "role",
            {
              id,
              ...z
                .object({ rol: z.enum(["cliente", "recepcion", "admin"]) })
                .parse(body),
            },
            actor,
          ),
        );
    }
    failure(404, "Ruta no encontrada");
  } catch (e: any) {
    if (e instanceof z.ZodError)
      return send({ error: e.issues.map((i) => i.message).join("; ") }, 400);
    return send(
      { error: e.status ? e.message : "No se pudo completar la operación" },
      e.status || 500,
    );
  }
}
async function digest(value: string) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(hash), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
