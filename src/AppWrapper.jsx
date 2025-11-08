// src/AppWrapper.jsx
import React, { useState } from "react";
import { Routes, Route } from "react-router-dom";
import Register from "./Register";
import ParkingPortal from "./ParkingPortal";

function AppWrapper() {
  const [user, setUser] = useState(null);
  const [slots, setSlots] = useState(
    Array(12).fill({
      status: "free",
      carType: "",
      license: "",
      departure: null,
      doubleCar: null,
    })
  );

  return (
    <Routes>
      <Route path="/" element={<Register setUser={setUser} />} />
      <Route
        path="/parking-portal"
        element={
          <ParkingPortal
            slots={slots}
            setSlots={setSlots}
            currentUser={user}
          />
        }
      />
    </Routes>
  );
}

export default AppWrapper;
