// src/supabaseClient.js
import { createClient } from "@supabase/supabase-js";

// ✅ Use your own values from the Supabase project settings
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// ✅ Initialize the Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
