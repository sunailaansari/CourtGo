import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import supabase from "./supabase";
import "./ParkingPortal.css";

const styles = {
  colors: {
    available: "#4A5568",
    occupied: "#2C7A7B",
    doubleparked: "#E53E3E",
    borderAvailable: "#4A5568",
    borderOccupied: "#38B2AC",
    borderDoubleparked: "#FC8181"
  }
};

// Parking slot components with consistent styling
const ParkingSlot = ({ slot, findDoubleCar, formatTime }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.8 }}
    animate={{ opacity: 1, scale: 1 }}
    whileHover={{ scale: 1.02 }}
    style={{
      background: slot.status === "available" ? styles.colors.available : styles.colors.occupied,
      width: "140px",
      height: "180px",
      borderRadius: "16px",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      alignItems: "center",
      color: "white",
      fontWeight: "500",
      boxShadow: "0 4px 15px rgba(0,0,0,0.3)",
      border: `2px solid ${slot.status === "available" ? styles.colors.borderAvailable : styles.colors.borderOccupied}`,
      position: "relative",
      zIndex: 2,
    }}
  >
    {slot.status !== "available" ? (
      <>
        <div style={{ fontSize: "18px", marginBottom: "4px" }}>{slot.cartype}</div>
        <div style={{ fontSize: "14px", opacity: 0.9 }}>{slot.license}</div>
        <div style={{ fontSize: "12px", marginTop: "8px", opacity: 0.7 }}>
          Exit: {formatTime(slot.departure_time)}
        </div>
      </>
    ) : (
      <div style={{ opacity: 0.6 }}>Available</div>
    )}
  </motion.div>
);

const DoubleParkedCar = ({ car, formatTime }) => (
  <motion.div
    initial={{ opacity: 0, y: -10 }}
    animate={{
      opacity: 1,
      y: 20,
      scale: [1, 1.02, 1],
    }}
    whileHover={{
      scale: 1.05,
      boxShadow: "0 12px 40px rgba(229, 62, 62, 0.6)",
    }}
    transition={{
      duration: 1.5,
      repeat: Infinity,
      repeatType: "reverse",
      ease: "easeInOut"
    }}
    style={{
      background: styles.colors.doubleparked,
      width: "140px",
      height: "180px",
      borderRadius: "16px",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      alignItems: "center",
      color: "white",
      fontWeight: "600",
      border: `3px solid ${styles.colors.borderDoubleparked}`,
      position: "absolute",
      top: "40px",
      left: "20px",
      zIndex: 10,
      boxShadow: "0 8px 32px rgba(229, 62, 62, 0.4)",
      transform: "rotate(-5deg) scale(0.95)",
    }}
  >
    <div style={{ 
      position: "absolute",
      top: "-15px",
      left: "50%",
      transform: "translateX(-50%)",
      background: styles.colors.doubleparked,
      padding: "4px 12px",
      borderRadius: "12px",
      fontSize: "12px",
      fontWeight: "bold",
      boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
      border: `2px solid ${styles.colors.borderDoubleparked}`
    }}>
      Double-Parked
    </div>
    <div style={{ fontSize: "16px", marginBottom: "4px", textShadow: "0 2px 4px rgba(0,0,0,0.3)" }}>
      {car.cartype}
    </div>
    <div style={{ fontSize: "14px", opacity: 0.95, textShadow: "0 2px 4px rgba(0,0,0,0.3)" }}>
      {car.license}
    </div>
    <div style={{ fontSize: "12px", marginTop: "8px", opacity: 0.9, textShadow: "0 2px 4px rgba(0,0,0,0.3)" }}>
      Exit: {formatTime(car.departure_time)}
    </div>
  </motion.div>
);

export default function ParkingPortal() {
  const location = useLocation();
  const user = location.state;
  const [slots, setSlots] = useState([]);

  // --- Fetch slots from DB ---
  const fetchSlots = async () => {
    try {
      const { data, error } = await supabase
        .from("slots")
        .select("*")
        .order("id", { ascending: true });
      
      if (error) throw error;
      
      // Process the slots to ensure proper data types and structure
      const processedSlots = data.map(slot => ({
        ...slot,
        id: String(slot.id),
        linked_to: slot.linked_to ? String(slot.linked_to) : null,
        departure_time: slot.departure_time ? slot.departure_time.substring(0, 5) : null,
        status: slot.status || (slot.double_car ? 'double-parked' : 'occupied')
      }));
      
      console.log('All slots:', processedSlots);
      console.log('Double-parked cars:', processedSlots.filter(s => s.status === 'double-parked'));
      
      setSlots(processedSlots);
    } catch (err) {
      console.error("Failed to fetch slots:", err.message);
    }
  };

  useEffect(() => {
    fetchSlots();
  }, []);

  useEffect(() => {
    if (user) {
      const allocateSlot = async () => {
        try {
          if (!user?.license) return;
    
          // Prevent reallocation
          const { data: existing } = await supabase
            .from("slots")
            .select("*")
            .eq("license", user.license)
            .maybeSingle();
    
          if (existing) return;
    
          // Get all current slots for analysis
          const { data: allCurrentSlots } = await supabase
            .from("slots")
            .select("*")
            .order("departure_time", { ascending: true });
    
          // Check for an available base slot in main section (first 10 slots)
          const availableMainSlots = allCurrentSlots
            ?.filter(s => !s.double_car && s.status === "available" && s.id <= 10) || [];
    
          if (availableMainSlots.length > 0) {
            // Allocate to main parking area
            const targetSlot = availableMainSlots[0];
            await supabase
              .from("slots")
              .update({
                license: user.license,
                cartype: user.cartype || "None",
                departure_time: user.departure_time || null,
                status: "occupied",
                double_car: false,
              })
              .eq("id", targetSlot.id);
          } else {
            // Smart allocation for overflow and double-parking
            const occupiedSlots = allCurrentSlots?.filter(s => s.status === "occupied") || [];
            let bestMatch = null;
            let lowestTimeDiff = Infinity;
    
            // Find the best matching slot based on departure times
            if (user.departure_time) {
              const userDeparture = new Date(user.departure_time);
              
              for (const slot of occupiedSlots) {
                if (slot.departure_time) {
                  const slotDeparture = new Date(slot.departure_time);
                  const timeDiff = Math.abs(userDeparture - slotDeparture);
                  
                  if (timeDiff < lowestTimeDiff) {
                    // Prioritize slots where new car leaves earlier
                    if (userDeparture < slotDeparture) {
                      bestMatch = slot;
                      lowestTimeDiff = timeDiff;
                    }
                  }
                }
              }
            }
    
            // Create new slot with appropriate status
            const newSlot = {
              license: user.license,
              cartype: user.cartype || "None",
              departure_time: user.departure_time || null,
              double_car: bestMatch ? true : false,
              status: bestMatch ? "double-parked" : "overflow",
              linked_to: bestMatch?.id || null
            };
    
            await supabase.from("slots").insert([newSlot]);
            console.log(`Allocated car ${user.license} to ${bestMatch ? 'double-parking' : 'overflow'}`);
          }
    
          fetchSlots();
        } catch (err) {
          console.error("Slot allocation failed:", err.message);
        }
      };
      
      allocateSlot();
    }
  }, [user]);

  // Organize slots
  const allSlots = slots.sort((a, b) => parseInt(a.id) - parseInt(b.id));
  const baseSlots = allSlots.filter(s => s.status !== 'double-parked');
  const doubleSlots = allSlots.filter(s => s.status === 'double-parked');
  
  // Link double-parked cars to main slots
  doubleSlots.forEach(doubleCar => {
    if (!doubleCar.linked_to) {
      const mainSlotsSorted = baseSlots
        .filter(mainSlot => !doubleSlots.some(ds => ds.linked_to === mainSlot.id))
        .sort((a, b) => {
          const timeA = new Date(`2025-11-08T${a.departure_time}`);
          const timeB = new Date(`2025-11-08T${b.departure_time}`);
          return timeB - timeA;
        });
      
      if (mainSlotsSorted.length > 0) {
        doubleCar.linked_to = mainSlotsSorted[0].id;
        console.log(`Linked double-parked car ${doubleCar.license} to slot ${doubleCar.linked_to}`);
      }
    }
  });

  // Split into lanes
  const mainSlots = baseSlots.slice(0, 10);
  const lane1 = mainSlots.slice(0, 5);
  const lane2 = mainSlots.slice(5, 10);
  const overflowSlots = baseSlots.slice(10);

  // Format time in 24-hour format
  const formatTime = (timeStr) => {
    if (!timeStr) return '';
    try {
      const date = new Date(`2025-11-08T${timeStr}`);
      if (isNaN(date.getTime())) return 'Invalid Date';
      return date.toLocaleTimeString('en-GB', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: false 
      });
    } catch (err) {
      console.error('Error formatting time:', err);
      return 'Invalid Date';
    }
  };

  // Find double-parked car for a slot
  const findDoubleCar = (slotId) => {
    const stringSlotId = String(slotId);
    const doubleCar = doubleSlots.find(ds => String(ds.linked_to) === stringSlotId);
    if (doubleCar) {
      console.log(`Found double-parked car ${doubleCar.license} for slot ${slotId}`);
    }
    return doubleCar;
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #003844, #006D77)",
      padding: "40px 20px",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      fontFamily: "'Poppins', sans-serif",
    }}>
      {/* Status Panel */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          position: "absolute",
          top: "20px",
          right: "20px",
          background: styles.colors.available,
          padding: "15px",
          borderRadius: "12px",
          color: "white",
          fontSize: "14px",
          boxShadow: "0 4px 15px rgba(0,0,0,0.3)",
          border: `2px solid ${styles.colors.borderAvailable}`,
        }}
      >
        <div>Total Slots: {slots.length}</div>
        <div>Available: {slots.filter(s => s.status === "available").length}</div>
        <div>Double-Parked: {doubleSlots.length}</div>
        <div style={{ marginTop: "8px", fontSize: "12px", opacity: 0.8 }}>
          AI Status: Active 🧠
        </div>
      </motion.div>

      <h1 style={{ 
        color: "white", 
        fontSize: "36px", 
        marginBottom: "10px",
        textShadow: "0 2px 4px rgba(0,0,0,0.2)"
      }}>
        Smart Parking AI Portal
      </h1>
      <p style={{ color: "#E0FBFC", marginBottom: "40px", opacity: 0.9 }}>
        Welcome {user?.license || "Driver"} — AI is optimizing your parking space
      </p>

      {/* Main Parking Area */}
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        gap: "120px",
        marginTop: "20px",
      }}>
        {/* Lane 1 */}
        <div style={{ display: "flex", flexDirection: "column", gap: "30px" }}>
          {lane1.map((slot, idx) => (
            <div key={slot.id} style={{ position: "relative" }}>
              <div style={{
                position: "absolute",
                top: "-20px",
                left: "50%",
                transform: "translateX(-50%)",
                color: "white",
                fontSize: "14px",
                opacity: 0.8
              }}>
                Slot {idx + 1}
              </div>
              
              <ParkingSlot slot={slot} findDoubleCar={findDoubleCar} formatTime={formatTime} />
              
              {findDoubleCar(slot.id) && (
                <DoubleParkedCar car={findDoubleCar(slot.id)} formatTime={formatTime} />
              )}
            </div>
          ))}
        </div>

        {/* Center Road */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={{
            width: "180px",
            height: "700px",
            background: "#1A202C",
            borderRadius: "20px",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            color: "#E0FBFC",
            fontWeight: "500",
            letterSpacing: "1px",
            border: "2px dashed #4A5568",
          }}
        >
          <div style={{ transform: "rotate(-90deg)", whiteSpace: "nowrap" }}>
            🚗 DRIVEWAY 🚙
          </div>
        </motion.div>

        {/* Lane 2 */}
        <div style={{ display: "flex", flexDirection: "column", gap: "30px" }}>
          {lane2.map((slot, idx) => (
            <div key={slot.id} style={{ position: "relative" }}>
              <div style={{
                position: "absolute",
                top: "-20px",
                left: "50%",
                transform: "translateX(-50%)",
                color: "white",
                fontSize: "14px",
                opacity: 0.8
              }}>
                Slot {idx + 6}
              </div>
              
              <ParkingSlot slot={slot} findDoubleCar={findDoubleCar} formatTime={formatTime} />
              
              {findDoubleCar(slot.id) && (
                <DoubleParkedCar car={findDoubleCar(slot.id)} formatTime={formatTime} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Overflow Section */}
      {overflowSlots.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            marginTop: "40px",
            padding: "20px",
            background: "#2D3748",
            borderRadius: "20px",
            width: "100%",
            maxWidth: "1000px",
            border: "2px solid #4A5568"
          }}
        >
          <h2 style={{ 
            color: "white", 
            marginBottom: "20px",
            textAlign: "center",
            fontSize: "24px",
          }}>
            Overflow Parking ({overflowSlots.length} vehicles)
          </h2>
          
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
            gap: "20px",
            padding: "10px"
          }}>
            {overflowSlots.map(slot => (
              <motion.div
                key={slot.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.02 }}
                style={{
                  background: styles.colors.occupied,
                  padding: "15px",
                  borderRadius: "16px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  color: "white",
                  border: `2px solid ${styles.colors.borderOccupied}`,
                  position: "relative"
                }}
              >
                <div style={{ fontSize: "18px", marginBottom: "4px" }}>{slot.cartype}</div>
                <div style={{ fontSize: "14px", opacity: 0.9 }}>{slot.license}</div>
                <div style={{ fontSize: "12px", marginTop: "8px", opacity: 0.7 }}>
                  Exit: {formatTime(slot.departure_time)}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Status Dashboard */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          marginTop: "30px",
          padding: "20px",
          background: "#2D3748",
          borderRadius: "16px",
          color: "white",
          textAlign: "center",
          width: "100%",
          maxWidth: "800px",
          border: "2px solid #4A5568"
        }}
      >
        <div style={{ marginBottom: "15px", fontSize: "18px" }}>Parking Status</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "15px" }}>
          <div>
            <div style={{ fontSize: "24px", color: styles.colors.occupied }}>{slots.length}</div>
            <div style={{ fontSize: "14px", opacity: 0.8 }}>Total Cars</div>
          </div>
          <div>
            <div style={{ fontSize: "24px", color: styles.colors.doubleparked }}>{doubleSlots.length}</div>
            <div style={{ fontSize: "14px", opacity: 0.8 }}>Double Parked</div>
          </div>
          <div>
            <div style={{ fontSize: "24px", color: "#feca57" }}>{overflowSlots.length}</div>
            <div style={{ fontSize: "14px", opacity: 0.8 }}>In Overflow</div>
          </div>
          <div>
            <div style={{ fontSize: "24px", color: styles.colors.available }}>
              {slots.filter(s => s.status === "available").length}
            </div>
            <div style={{ fontSize: "14px", opacity: 0.8 }}>Available</div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}