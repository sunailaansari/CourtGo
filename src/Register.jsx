import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import supabase from "./supabase";

export default function Register() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    license: "",
    cartype: "Sedan",
    departure_time: "",
  });
  const [redirect, setRedirect] = useState(false); // ✅ separate redirect trigger

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleCarType = (type) => {
    setForm({ ...form, cartype: type });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.license || !form.cartype || !form.departure_time) {
      alert("Please fill in all fields");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.from("users").insert([
        {
          license: form.license,
          cartype: form.cartype,
          departure_time: form.departure_time,
        },
      ]);

      if (error) throw error;

      console.log("✅ Registration successful:", form);

      // Small visual pause
      await new Promise((r) => setTimeout(r, 600));

      // ✅ Trigger redirect safely
      setRedirect(true);
    } catch (error) {
      console.error("Registration failed:", error.message);
      alert("Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ✅ Separate effect for redirect (avoids React race conditions)
  useEffect(() => {
    if (redirect) {
      navigate("/parking-portal", { state: form });
    }
  }, [redirect, navigate, form]);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #003844, #005f73, #0a9396)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'Poppins', sans-serif",
        color: "white",
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        style={{
          background: "rgba(255,255,255,0.1)",
          backdropFilter: "blur(15px)",
          borderRadius: "20px",
          padding: "40px",
          width: "400px",
          boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
          border: "1px solid rgba(255,255,255,0.2)",
        }}
      >
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "20px" }}>
          <h1
            style={{
              fontSize: "42px",
              fontWeight: "bold",
              background: "linear-gradient(to right, #80ffdb, #64dfdf, #48bfe3)",
              WebkitBackgroundClip: "text",
              color: "transparent",
            }}
          >
            CourtGo
          </h1>
          <p style={{ fontSize: "14px", opacity: "0.8" }}>
            Smart Parking Solution
          </p>
        </div>

        <h2
          style={{
            textAlign: "center",
            fontSize: "22px",
            marginBottom: "25px",
            color: "#e0fbfc",
          }}
        >
          Vehicle Registration
        </h2>

        <form onSubmit={handleSubmit}>
          {/* License Plate */}
          <div style={{ marginBottom: "18px" }}>
            <label
              htmlFor="license"
              style={{ fontSize: "14px", opacity: "0.9" }}
            >
              License Plate Number
            </label>
            <input
              id="license"
              type="text"
              name="license"
              value={form.license}
              onChange={handleChange}
              placeholder="Enter plate number"
              style={{
                width: "100%",
                padding: "10px 14px",
                borderRadius: "10px",
                border: "1px solid rgba(255,255,255,0.3)",
                background: "rgba(255,255,255,0.15)",
                color: "white",
                outline: "none",
                marginTop: "6px",
              }}
            />
          </div>

          {/* Car Type */}
          <div style={{ marginBottom: "18px" }}>
            <label style={{ fontSize: "14px", opacity: "0.9" }}>Car Type</label>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "10px",
                marginTop: "8px",
              }}
            >
              {["Sedan", "SUV"].map((type) => (
                <motion.button
                  key={type}
                  type="button"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleCarType(type)}
                  style={{
                    padding: "10px",
                    borderRadius: "10px",
                    border:
                      form.cartype === type
                        ? "2px solid #80ffdb"
                        : "1px solid rgba(255,255,255,0.3)",
                    background:
                      form.cartype === type
                        ? "linear-gradient(90deg, #64dfdf, #48bfe3)"
                        : "rgba(255,255,255,0.1)",
                    color: form.cartype === type ? "#003844" : "white",
                    fontWeight: "500",
                    cursor: "pointer",
                  }}
                >
                  {type}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Departure Time */}
          <div style={{ marginBottom: "22px" }}>
            <label
              htmlFor="departure_time"
              style={{ fontSize: "14px", opacity: "0.9" }}
            >
              Departure Time
            </label>
            <input
              id="departure_time"
              type="time"
              name="departure_time"
              value={form.departure_time}
              onChange={handleChange}
              style={{
                width: "100%",
                padding: "10px 14px",
                borderRadius: "10px",
                border: "1px solid rgba(255,255,255,0.3)",
                background: "rgba(255,255,255,0.15)",
                color: "white",
                outline: "none",
                marginTop: "6px",
              }}
            />
          </div>

          {/* Submit */}
          <motion.button
            type="submit"
            disabled={loading}
            whileHover={{ scale: !loading ? 1.05 : 1 }}
            whileTap={{ scale: !loading ? 0.95 : 1 }}
            style={{
              width: "100%",
              padding: "12px",
              borderRadius: "10px",
              border: "none",
              cursor: loading ? "not-allowed" : "pointer",
              background: loading
                ? "rgba(255,255,255,0.2)"
                : "linear-gradient(90deg, #80ffdb, #48bfe3)",
              color: "#003844",
              fontWeight: "bold",
              fontSize: "16px",
              boxShadow: !loading
                ? "0 4px 15px rgba(72,191,227,0.4)"
                : "none",
              transition: "0.3s ease",
            }}
          >
            {loading ? "Registering..." : "Register Vehicle"}
          </motion.button>
        </form>
      </motion.div>
    </div>
  );
}
