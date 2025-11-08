// src/supabase.js
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

export default supabase;

// ----------------------
// Helper functions that map between app fields and DB columns
// DB schema (expected):
// Table `users`: id, cartype, license, departure_time
// Table `slots`: id, cartype, license, departure_time, double_car, status

// Save a user (maps UI field names to DB column names)
export const saveUser = async (user) => {
  // user is expected to have: { name?, license, carSize, departure }
  const payload = {
    cartype: user.carSize || user.cartype || null,
    license: user.license || null,
    departure_time: user.departure || user.departure_time || null,
  };

  const { data, error } = await supabase.from("users").insert([payload]);
  if (error) {
    console.error("Error saving user:", error);
    return { error };
  }
  return { data };
};

// Save or update a parking slot (maps app slot object to DB columns)
export const saveSlot = async (slotIndex, slotData) => {
  // slotData expected: { status, carType, license, departure, doubleCar }
  const payload = {
    id: slotIndex,
    cartype: slotData.carType || slotData.cartype || null,
    license: slotData.license || null,
    departure_time: slotData.departure || slotData.departure_time || null,
    double_car: !!slotData.doubleCar,
    status: slotData.status || null,
  };

  const { data, error } = await supabase
    .from("slots")
    .upsert([payload], { onConflict: "id" });

  if (error) {
    console.error("Error saving slot:", error);
    return { error };
  }
  return { data };
};

// Get all slots and map DB columns to app-friendly fields
export const getSlots = async () => {
  const { data, error } = await supabase.from("slots").select("*").order("id", { ascending: true });
  if (error) {
    console.error("Error getting slots:", error);
    return { error, data: [] };
  }

  // Map DB rows to app slot shape
  const mapped = (data || []).map((r) => ({
    id: r.id,
    status: r.status || "available",
    carType: r.cartype || "",
    license: r.license || "",
    departure: r.departure_time || null,
    doubleCar: !!r.double_car,
  }));

  return { data: mapped };
};

// Test Supabase connection (simple read)
export const testConnection = async () => {
  try {
    const { data, error } = await supabase.from("slots").select("id").limit(1);
    if (error) {
      console.error("Supabase connection test failed:", error.message);
      return { success: false, error };
    }
    return { success: true, data };
  } catch (err) {
    console.error("Supabase connection test failed:", err.message);
    return { success: false, error: err };
  }
};
