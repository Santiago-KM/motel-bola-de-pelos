import { readFile } from "node:fs/promises";
import bcrypt from "bcryptjs";
import { db } from "../src/config/database.js";
const conn = await db.getConnection();
try {
  const [existing] = await conn.query("SHOW TABLES LIKE 'usuarios'");
  if (existing.length)
    throw new Error(
      "La base ya contiene tablas. Usa una base vacía para evitar duplicar o sobrescribir datos.",
    );
  for (const file of ["schema.sql", "seed.sql"]) {
    const sql = (
      await readFile(new URL("../../database/" + file, import.meta.url), "utf8")
    ).replace(/^--.*$/gm, "");
    for (const statement of sql.split(";").filter((s) => s.trim()))
      await conn.query(statement);
  }
  const password = await bcrypt.hash("DemoMotel2026!", 12);
  for (const [nombre, correo, rol, tipo] of [
    ["Administrador", "admin@motel.test", "admin", "general"],
    ["Recepción", "recepcion@motel.test", "recepcion", "general"],
    ["Docente Demo", "docente@motel.test", "cliente", "docente"],
    ["Estudiante Demo", "estudiante@motel.test", "cliente", "estudiante"],
    ["Cliente Demo", "cliente@motel.test", "cliente", "general"],
  ])
    await conn.execute(
      "INSERT INTO usuarios(nombre,correo,password_hash,rol,tipo_cliente,validado) VALUES(?,?,?,?,?,?)",
      [nombre, correo, password, rol, tipo, true],
    );
  console.log("Base inicializada: 5 usuarios, 8 habitaciones y 3 promociones.");
} finally {
  conn.release();
  await db.end();
}
