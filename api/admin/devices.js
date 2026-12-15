import { allowOwnerPortal, hasAdminAccess, listDevices, sendJSON } from "../_lib/admin-telemetry.mjs";

export default async function handler(request, response) {
  allowOwnerPortal(request, response);
  if (request.method === "OPTIONS") {
    response.statusCode = 204;
    response.end();
    return;
  }
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET, OPTIONS");
    return sendJSON(response, 405, { error: "Method not allowed." });
  }
  if (!hasAdminAccess(request)) {
    return sendJSON(response, 401, { error: "Owner access is required." });
  }
  try {
    const devices = await listDevices();
    return sendJSON(response, 200, { devices, generatedAt: new Date().toISOString() });
  } catch (error) {
    return sendJSON(response, 500, { error: error.message || "Could not load devices." });
  }
}
