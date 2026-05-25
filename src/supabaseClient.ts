import { createClient } from "@supabase/supabase-js";

// Access client-side Supabase configurations
const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || (import.meta as any).env?.SUPABASE_URL || "";
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || (import.meta as any).env?.SUPABASE_ANON_KEY || "";

export const supabase = (supabaseUrl && supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

if (supabase) {
  console.log("[Supabase Frontend] Directly initialized client-side Supabase connection database core.");
} else {
  console.info("[Supabase Frontend] Client-side Supabase credentials missing/unconfigured in frontend bundle context. Falling back to active microservices.");
}
