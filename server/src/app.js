import express from "express";
import cors from "cors";
import helmet from "helmet";
import { ZodError } from "zod";
import { env } from "./config/env.js";
import { api } from "./routes/api.js";
export const app = express();
app.use(helmet());
app.use(cors({ origin: env.origins }));
app.use(express.json({ limit: "100kb" }));
app.use("/api", api);
app.use((req, res) => res.status(404).json({ error: "Ruta no encontrada" }));
app.use((err, req, res, next) => {
  if (err instanceof ZodError)
    return res.status(400).json({
      error: err.issues
        .map((i) => i.path.join(".") + ": " + i.message)
        .join("; "),
    });
  if (err.code === "ER_DUP_ENTRY")
    return res.status(409).json({ error: "El correo ya está registrado" });
  if (err.code === "ER_LOCK_DEADLOCK")
    return res.status(409).json({
      error: "Otra operación cambió la disponibilidad. Intenta de nuevo.",
    });
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({
    error: status === 500 ? "No se pudo completar la operación" : err.message,
  });
});
