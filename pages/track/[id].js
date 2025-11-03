import { useRouter } from "next/router";
import { useEffect, useState } from "react";

export default function TrackPage() {
  const router = useRouter();
  const { id } = router.query;
  const [status, setStatus] = useState("Waiting for user action...");

  useEffect(() => {
    if (!id) return;

    async function shareOnce() {
      if (!("geolocation" in navigator)) {
        setStatus("Geolocation not supported in this browser.");
        return;
      }

      setStatus("Requesting location permission...");
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        setStatus("Location obtained. Sending to server...");

        try {
          const res = await fetch("/api/send-location", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id,
              lat: latitude,
              lng: longitude,
              accuracy
            })
          });

          const data = await res.json();
          if (data?.success) {
            setStatus("✅ Location sent. Thank you!");
          } else {
            setStatus("⚠️ Failed to send location: " + (data?.error || res.statusText));
          }
        } catch (err) {
          console.error(err);
          setStatus("❌ Network or server error: " + err.message);
        }
      }, (err) => {
        console.error(err);
        setStatus("Permission denied or error: " + err.message);
      }, { enableHighAccuracy: true, timeout: 20000 });
    }

    shareOnce();
  }, [id]);

  return (
    <div style={{ fontFamily: "system-ui, Arial", padding: 24 }}>
      <h2>Location Sharing</h2>
      <p>To share your location with the requester, please allow location access in your browser.</p>
      <div style={{ marginTop: 12, padding: 12, borderRadius: 8, background: "#f3f4f6" }}>
        <strong>Status:</strong> <span>{status}</span>
      </div>
      <div style={{ marginTop: 16 }}>
        <small>Note: This page will only send your location once (current position). It will not track continuously.</small>
      </div>
    </div>
  );
}
