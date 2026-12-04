import { app } from "./app.js";
import { env } from "./config/env.js";
import { db } from "./config/database.js";
const server = app.listen(env.port, env.host, () =>
  console.log(`API escuchando en http://${env.host}:${env.port}/api`),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () =>
    server.close(async () => {
      await db.end();
      process.exit(0);
    }),
  );
