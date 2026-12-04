import { app } from "./app.js";
import { env } from "./config/env.js";
const server = app.listen(env.port, env.host, () =>
  console.log(`API escuchando en http://${env.host}:${env.port}/api`),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () =>
    server.close(async () => {
      process.exit(0);
    }),
  );
