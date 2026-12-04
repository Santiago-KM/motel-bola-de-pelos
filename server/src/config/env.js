import "dotenv/config";
export const env = {
  port: Number(process.env.PORT || 3001),
  host: process.env.HOST || "0.0.0.0",
  apiUrl:
    process.env.SUPABASE_API_URL ||
    "https://ietisjrbwvqnfszrekpx.supabase.co/functions/v1/motel-api",
  origins: (
    process.env.CORS_ORIGINS || "http://localhost:8081,http://localhost:4173"
  ).split(","),
};
