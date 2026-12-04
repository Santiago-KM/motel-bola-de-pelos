import { createClient } from "@supabase/supabase-js";
import { handler } from "./handler.ts";
const url = Deno.env.get("SUPABASE_URL")!;
const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
Deno.serve((req) =>
  handler(
    req,
    () =>
      createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      }),
    () =>
      createClient(url, anon, {
        auth: { persistSession: false, autoRefreshToken: false },
      }),
  ),
);
