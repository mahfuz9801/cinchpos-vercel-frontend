import { deviceBlobPath, readDevice, readRequestJSON, safeId, sendJSON, writeDevice } from "../_lib/admin-telemetry.mjs";

function allowDesktopHeartbeat(request, response) {
  const origin = String(request.headers.origin || "");
  const allowed = origin === "cinchpos://app" || /^http:\/\/localhost(?::\d+)?$/.test(origin);
  if (!allowed) return;
  response.setHeader("Access-Control-Allow-Origin", origin);
  response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");
  response.setHeader("Vary", "Origin");
}

export default async function handler(request, response) {
  allowDesktopHeartbeat(request, response);
  if (request.method === "OPTIONS") {
    response.statusCode = 204;
    response.end();
    return;
  }
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return sendJSON(response, 405, { error: "Method not allowed." });
  }
  try {
    const payload = await readRequestJSON(request);
    const deviceId = safeId(payload.deviceId);
    const businessId = safeId(payload.businessId);
    if (!deviceId || !businessId) {
      return sendJSON(response, 400, { error: "deviceId and businessId are required." });
    }
    const pathname = deviceBlobPath(deviceId);
    const existing = await readDevice(pathname);
    const now = new Date().toISOString();
    const record = {
      deviceId,
      businessId,
      businessName: String(payload.businessName || "").trim().slice(0, 160),
      appVersion: String(payload.appVersion || "unknown").trim().slice(0, 48),
      platform: String(payload.platform || "unknown").trim().slice(0, 80),
      firstSeenAt: existing?.firstSeenAt || now,
      lastSeenAt: now,
      status: "active"
    };
    await writeDevice(pathname, record);
    return sendJSON(response, 200, { status: "recorded", device: record });
  } catch (error) {
    return sendJSON(response, error.statusCode || 500, { error: error.message || "Could not record device heartbeat." });
  }
}
