import "dotenv/config";
import { randomBytes } from "node:crypto";
import { writeFile, mkdir } from "node:fs/promises";
const url = process.env.SUPABASE_URL,
  key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key)
  throw new Error(
    "Configura SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY solo en server/.env.",
  );
const secrets = [];
for (const [nombre, mail, rol, tipo] of [
  ["Administrador", "admin", "admin", "general"],
  ["Recepción", "recepcion", "recepcion", "general"],
  ["Docente Demo", "docente", "cliente", "docente"],
  ["Estudiante Demo", "estudiante", "cliente", "estudiante"],
  ["Cliente Demo", "cliente", "cliente", "general"],
]) {
  const password =
    rol === "cliente"
      ? "DemoMotel2026!"
      : randomBytes(18).toString("base64url");
  const r = await fetch(url + "/auth/v1/admin/users", {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: mail + "@motel.test",
      password,
      email_confirm: true,
      user_metadata: { nombre, tipo_cliente: tipo },
    }),
  });
  const data = await r.json();
  if (!r.ok)
    throw new Error(data.msg || data.message || "No se pudo crear la cuenta");
  const update = await fetch(
    url + "/rest/v1/usuarios?id_usuario=eq." + data.id,
    {
      method: "PATCH",
      headers: {
        apikey: key,
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ rol, validado: true }),
    },
  );
  if (!update.ok) throw new Error("No se pudo actualizar el perfil");
  secrets.push(`${mail}@motel.test / ${password}`);
}
await mkdir(new URL("../../output/", import.meta.url), { recursive: true });
await writeFile(
  new URL("../../output/ACCESOS-DEMOSTRACION.txt", import.meta.url),
  secrets.join("\n"),
);
console.log("Cuentas creadas. Accesos guardados en output/ (excluido de Git).");
