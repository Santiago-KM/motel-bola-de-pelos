import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
export const app = express();
app.use(helmet());
app.use(cors({ origin: env.origins }));
app.use(express.json({ limit: "100kb" }));
app.get("/estado", (req, res) =>
  res
    .type("html")
    .send(
      '<!doctype html><html lang="es-MX"><meta charset="utf-8"><title>Servicio Motel</title><h1>Motel Bola de Pelos</h1><p>Vista HTML generada por Express. Los datos remotos se guardan en Supabase.</p><a href="/api/health">Consultar estado remoto</a></html>',
    ),
);
app.use("/api/auth", rateLimit({ windowMs: 15 * 60000, limit: 30 }));
app.use("/api", async (req, res) => {
  try {
    const response = await fetch(env.apiUrl + req.url, {
      method: req.method,
      headers: {
        "Content-Type": "application/json",
        ...(req.headers.authorization
          ? { Authorization: req.headers.authorization }
          : {}),
      },
      body: ["GET", "HEAD"].includes(req.method)
        ? undefined
        : JSON.stringify(req.body),
      signal: AbortSignal.timeout(20000),
    });
    res.status(response.status);
    if (response.status === 204) return res.end();
    res.type("json").send(await response.text());
  } catch {
    res.status(502).json({ error: "No se pudo conectar a Supabase" });
  }
});
app.use((req, res) => res.status(404).json({ error: "Ruta no encontrada" }));
app.use((err, req, res, next) =>
  res
    .status(err.status || 500)
    .json({
      error:
        err.status === 413
          ? "Solicitud demasiado grande"
          : "Solicitud inválida",
    }),
);
