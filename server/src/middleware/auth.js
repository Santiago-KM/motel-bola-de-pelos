import jwt from "jsonwebtoken";
import { db } from "../config/database.js";
import { env } from "../config/env.js";
export async function auth(req, res, next) {
  let payload;
  try {
    payload = jwt.verify(
      (req.headers.authorization || "").replace(/^Bearer /, ""),
      env.secret,
      { algorithms: ["HS256"] },
    );
  } catch {
    return res.status(401).json({ error: "Inicia sesión para continuar" });
  }
  const [rows] = await db.execute(
    "SELECT id_usuario,nombre,correo,rol,tipo_cliente,validado FROM usuarios WHERE id_usuario=?",
    [payload.sub],
  );
  if (!rows[0]) return res.status(401).json({ error: "Usuario no encontrado" });
  req.user = rows[0];
  next();
}
export const roles =
  (...allowed) =>
  (req, res, next) =>
    allowed.includes(req.user.rol)
      ? next()
      : res.status(403).json({ error: "No tienes permiso para esta acción" });
