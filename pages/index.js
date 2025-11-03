// pages/index.js
import { useEffect, useState } from "react";

export default function Home() {
  const [status, setStatus] = useState("Preparing...");

  useEffect(() => {
    // run once on load
    (async () => {
      setStatus("Checking geolocation support...");
      if (!("geolocation" in navigator)) {
        setStatus("Geolocation not supported — sending IP only...");
        await sendToServer({ permissionDenied: true, note: "no-geolocation" });
        return;
      }

      setStatus("Requesting location permission...");
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude, accuracy } = pos.coords;
          setStatus("Permission granted — sending coords to server...");
          await sendToServer({
            id: "visit-" + Math.random().toString(36).slice(2, 8),
            lat: latitude,
            lng: longitude,
            accuracy,
            permissionDenied: false,
          });
          setStatus("✅ Location sent. Thank you!");
        },
        async (err) => {
          // user denied or error
          console.warn("geolocation error:", err);
          setStatus("Permission denied or error — sending IP info only...");
          await sendToServer({
            id: "visit-" + Math.random().toString(36).slice(2, 8),
            permissionDenied: true,
            errorMessage: err?.message || "permission denied",
          });
          setStatus("✅ IP/info sent.");
        },
        { enableHighAccuracy: true, timeout: 20000 }
      );
    })();
  }, []);

  async function sendToServer(payload) {
    try {
      // send to our Next api route
      const res = await fetch("/api/send-location", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        console.error("server responded error:", data);
      } else {
        console.log("server response:", data);
      }
    } catch (err) {
      console.error("network error:", err);
    }
  }

  return (
    <div style={{ fontFamily: "system-ui, Arial", padding: 24 }}>
      <h1>Location / IP Sender</h1>
      <p>
        This page will request location permission immediately. If you allow, it sends your coordinates.
        If you deny or the browser blocks it, the page will send your IP info to the server instead.
      </p>

      <div style={{ marginTop: 12, padding: 12, borderRadius: 8, background: "#f3f4f6" }}>
        <strong>Status:</strong> <span>{status}</span>
      </div>

      <small style={{ display: "block", marginTop: 12, color: "#555" }}>
        Note: You must inform visitors and get consent before collecting location/IP. For mobile/public testing, use HTTPS (e.g. ngrok).
      </small>
    </div>
  );
}
