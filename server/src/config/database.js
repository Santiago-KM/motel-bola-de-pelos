import "dotenv/config";
import mysql from "mysql2/promise";
import { readFileSync } from "node:fs";
export const db = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "motel",
  password: process.env.DB_PASSWORD || "motel_local",
  database: process.env.DB_NAME || "motel",
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true,
  timezone: "Z",
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === "true",
  ...(process.env.DB_SSL_CA
    ? {
        ssl: {
          ca: readFileSync(process.env.DB_SSL_CA),
          rejectUnauthorized: true,
        },
      }
    : {}),
});
