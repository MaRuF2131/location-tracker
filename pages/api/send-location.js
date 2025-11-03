import nodemailer from "nodemailer";

/** Get client IP (works with proxies / ngrok / vercel) */
const getClientIp = (req) => {
  const xff = req.headers["x-forwarded-for"];
  if (xff) return xff.split(",")[0].trim();
  const addr = req.socket?.remoteAddress;
  if (!addr) return "unknown";
  return addr.replace(/^.*:/, ""); // normalize ::ffff:127.0.0.1
};

/** Optional: lookup ISP/org using ip-api.com */
async function lookupIpInfo(ip) {
  try {
    const url = `http://ip-api.com/json/${ip}?fields=status,message,query,isp,org,country,city,as`;
    const r = await fetch(url);
    const j = await r.json();
    if (j?.status === "success") return j;
    return { status: "fail", message: j?.message || "lookup failed" };
  } catch (err) {
    return { status: "error", message: err.message };
  }
}

let transporter;
function getTransporter() {
  if (transporter) return transporter;
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    throw new Error("EMAIL_USER and EMAIL_PASS must be set in env");
  }
  transporter = nodemailer.createTransport({
    service: "gmail",
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
  return transporter;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ success: false, error: "Method not allowed" });

  try {
    const { id, lat, lng, accuracy, permissionDenied, errorMessage } = req.body || {};
    const clientIp = getClientIp(req);
    const now = new Date().toLocaleString();
    const ipInfo = await lookupIpInfo(clientIp);

    const lines = [];
    lines.push(`Event time: ${now}`);
    lines.push(`Visitor ID: ${id || "unknown"}`);
    lines.push("");

    if (!permissionDenied && lat && lng) {
      lines.push("Location (user allowed):");
      lines.push(`Latitude: ${lat}`);
      lines.push(`Longitude: ${lng}`);
      lines.push(`Accuracy: ${accuracy ?? "N/A"} meters`);
      lines.push(`Google Maps: https://www.google.com/maps?q=${lat},${lng}`);
      lines.push("");
    } else {
      lines.push("Location not shared (permission denied or error).");
      if (errorMessage) lines.push(`Error: ${errorMessage}`);
      lines.push("");
    }

    lines.push(`Client IP: ${clientIp}`);
    lines.push(`ISP: ${ipInfo?.isp || "N/A"}`);
    lines.push(`Org: ${ipInfo?.org || "N/A"}`);
    lines.push(`AS: ${ipInfo?.as || "N/A"}`);
    lines.push(`Location: ${ipInfo?.country || ""} / ${ipInfo?.city || ""}`);
    lines.push("");

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: "marufahmmed916@gmail.com",
      subject: `📍 Visitor info: ${id || clientIp}`,
      text: lines.join("\n"),
    };

    await getTransporter().sendMail(mailOptions);
    return res.status(200).json({ success: true, ip: clientIp, ipInfo });
  } catch (err) {
    console.error("Error in /api/send-location:", err);
    return res.status(500).json({ success: false, error: err.message });
  }
}
