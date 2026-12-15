import { allowOwnerPortal, readDevice, readRequestJSON, safeId, sendJSON, writeDevice } from "../_lib/admin-telemetry.mjs";

function allowDesktopHeartbeat(request, response) {
  allowOwnerPortal(request, response);
  const origin = String(request.headers.origin || "");
  if (!origin) return;
  const allowed = origin === "cinchpos://app" || /^https?:\/\/(?:[a-z0-9-]+\.)*(?:cinchpos\.in|vercel\.app)(?::\d+)?$/i.test(origin) || /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin);
  if (allowed) {
    response.setHeader("Access-Control-Allow-Origin", origin);
    response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type");
    response.setHeader("Vary", "Origin");
  }
}

export default async function handler(request, response) {
  allowDesktopHeartbeat(request, response);
  if (request.method === "OPTIONS") {
    response.statusCode = 204;
    response.end();
    return;
  }
  
  let payload = {};
  if (request.method === "POST") {
    try {
      payload = await readRequestJSON(request);
    } catch {
      payload = {};
    }
  } else if (request.method === "GET") {
    payload = request.query || {};
  } else {
    response.setHeader("Allow", "GET, POST, OPTIONS");
    return sendJSON(response, 405, { error: "Method not allowed." });
  }

  try {
    const deviceId = safeId(payload.deviceId || request.query?.deviceId);
    const businessId = safeId(payload.businessId || request.query?.businessId || "local-workspace");
    if (!deviceId) {
      return sendJSON(response, 400, { error: "deviceId is required." });
    }
    const existing = await readDevice(deviceId);
    const now = new Date().toISOString();
    const record = {
      deviceId,
      businessId,
      businessName: String(payload.businessName || request.query?.businessName || "").trim().slice(0, 160) || "Local CinchPOS workspace",
      appVersion: String(payload.appVersion || request.query?.appVersion || "unknown").trim().slice(0, 48),
      platform: String(payload.platform || request.query?.platform || "unknown").trim().slice(0, 80),
      activeView: String(payload.activeView || request.query?.activeView || "billing").trim().slice(0, 48),
      status: String(payload.status || request.query?.status || "online").toLowerCase() === "offline" ? "offline" : "online",
      firstSeenAt: existing?.firstSeenAt || now,
      lastSeenAt: now
    };
    await writeDevice(deviceId, record);
    return sendJSON(response, 200, { status: "recorded", device: record });
  } catch (error) {
    return sendJSON(response, error.statusCode || 500, { error: error.message || "Could not record device heartbeat." });
  }
}
