import "dotenv/config";
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
  throw new Error("Configura JWT_SECRET (mínimo 32 caracteres) en server/.env");
export const env = {
  port: Number(process.env.PORT || 3001),
  host: process.env.HOST || "0.0.0.0",
  secret: process.env.JWT_SECRET,
  origins: (process.env.CORS_ORIGINS || "http://localhost:8081").split(","),
};
