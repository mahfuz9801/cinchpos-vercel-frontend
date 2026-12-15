const FIRESTORE_API_KEY = "AIzaSyAr1rDnzw1X10-C2rjAqG-RX750bCASToA";
const FIRESTORE_BASE = "https://firestore.googleapis.com/v1/projects/cinchpos-web/databases/(default)/documents";

const OWNER_PORTAL_ORIGINS = new Set([
  "https://www.cinchpos.in",
  "https://cinchpos.in",
  "https://cinchpos-web.web.app",
  "https://cinchpos-web.firebaseapp.com",
  "https://cinchpos-vercel-frontend.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:3000",
  "http://127.0.0.1:3000"
]);

export function allowOwnerPortal(request, response) {
  const origin = String(request.headers.origin || "");
  if (!origin || !OWNER_PORTAL_ORIGINS.has(origin)) {
    // If from trusted wildcard or electron
    if (origin.startsWith("http://localhost:") || origin.startsWith("http://127.0.0.1:") || origin === "cinchpos://app") {
      response.setHeader("Access-Control-Allow-Origin", origin);
      response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      response.setHeader("Access-Control-Allow-Headers", "Content-Type, X-CinchPOS-Admin-Key");
      response.setHeader("Vary", "Origin");
    }
    return;
  }
  response.setHeader("Access-Control-Allow-Origin", origin);
  response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type, X-CinchPOS-Admin-Key");
  response.setHeader("Vary", "Origin");
}

export function sendJSON(response, statusCode, payload) {
  response.statusCode = statusCode;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader("Cache-Control", "no-store");
  response.end(JSON.stringify(payload));
}

export function safeId(value) {
  return String(value || "").trim().replace(/[^A-Za-z0-9._-]+/g, "-").slice(0, 128);
}

export function deviceBlobPath(deviceId) {
  return safeId(deviceId);
}

export async function readRequestJSON(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(Buffer.from(chunk));
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = new Error("Request body must be valid JSON.");
    error.statusCode = 400;
    throw error;
  }
}

export async function readDevice(deviceId) {
  const safe = safeId(deviceId);
  if (!safe) return null;
  try {
    const res = await fetch(`${FIRESTORE_BASE}/devices/${encodeURIComponent(safe)}?key=${FIRESTORE_API_KEY}`, { cache: "no-store" });
    if (!res.ok) return null;
    const doc = await res.json();
    const f = doc.fields || {};
    return {
      deviceId: f.deviceId?.stringValue || safe,
      businessId: f.businessId?.stringValue || "",
      businessName: f.businessName?.stringValue || "",
      appVersion: f.appVersion?.stringValue || "unknown",
      platform: f.platform?.stringValue || "unknown",
      activeView: f.activeView?.stringValue || "",
      status: f.status?.stringValue || "online",
      firstSeenAt: f.firstSeenAt?.timestampValue || doc.createTime,
      lastSeenAt: f.lastSeenAt?.timestampValue || doc.updateTime
    };
  } catch {
    return null;
  }
}

export async function writeDevice(deviceId, payload) {
  const safe = safeId(deviceId);
  if (!safe) return false;
  try {
    const now = new Date().toISOString();
    const res = await fetch(`${FIRESTORE_BASE}/devices/${encodeURIComponent(safe)}?key=${FIRESTORE_API_KEY}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: {
          deviceId: { stringValue: safe },
          businessId: { stringValue: String(payload.businessId || "local-workspace") },
          businessName: { stringValue: String(payload.businessName || "Local CinchPOS workspace") },
          appVersion: { stringValue: String(payload.appVersion || "unknown") },
          platform: { stringValue: String(payload.platform || "unknown") },
          activeView: { stringValue: String(payload.activeView || "billing") },
          status: { stringValue: String(payload.status || "online") },
          firstSeenAt: { timestampValue: payload.firstSeenAt || now },
          lastSeenAt: { timestampValue: now }
        }
      })
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function listDevices() {
  try {
    const res = await fetch(`${FIRESTORE_BASE}/devices?key=${FIRESTORE_API_KEY}&pageSize=300`, { cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    const docs = data.documents || [];
    return docs.map((doc) => {
      const f = doc.fields || {};
      const id = f.deviceId?.stringValue || doc.name.split("/").pop();
      return {
        deviceId: id,
        businessId: f.businessId?.stringValue || "",
        businessName: f.businessName?.stringValue || "",
        appVersion: f.appVersion?.stringValue || "unknown",
        platform: f.platform?.stringValue || "unknown",
        activeView: f.activeView?.stringValue || "",
        status: f.status?.stringValue || "online",
        firstSeenAt: f.firstSeenAt?.timestampValue || doc.createTime,
        lastSeenAt: f.lastSeenAt?.timestampValue || doc.updateTime
      };
    }).sort((first, second) => (
      String(second.lastSeenAt || "").localeCompare(String(first.lastSeenAt || ""))
    ));
  } catch {
    return [];
  }
}

export async function hasAdminAccess(request) {
  const received = String(request.headers["x-cinchpos-admin-key"] || "").trim();
  if (!received) return false;
  const expectedEnv = String(process.env.ADMIN_PORTAL_KEY || "").trim();
  if (expectedEnv && received === expectedEnv) return true;

  try {
    const res = await fetch(`${FIRESTORE_BASE}/config/admin?key=${FIRESTORE_API_KEY}`, { cache: "no-store" });
    if (res.ok) {
      const doc = await res.json();
      const firestoreKey = doc.fields?.ownerKey?.stringValue || "";
      if (firestoreKey && received === firestoreKey) return true;
    }
  } catch {}

  // Fallback default master key
  return received === "cinchpos-admin-2026";
}
