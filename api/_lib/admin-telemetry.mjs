import { list, put } from "@vercel/blob";

const DEVICE_PREFIX = "admin/devices";
const OWNER_PORTAL_ORIGINS = new Set([
  "https://www.cinchpos.in",
  "https://cinchpos.in",
  "https://cinchpos-vercel-frontend.vercel.app"
]);

export function allowOwnerPortal(request, response) {
  const origin = String(request.headers.origin || "");
  if (!OWNER_PORTAL_ORIGINS.has(origin)) return;
  response.setHeader("Access-Control-Allow-Origin", origin);
  response.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "X-CinchPOS-Admin-Key");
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
  const id = safeId(deviceId);
  return id ? `${DEVICE_PREFIX}/${id}.json` : "";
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

export async function readDevice(pathname) {
  const result = await list({ prefix: pathname, limit: 5 });
  const blob = result.blobs.find((entry) => entry.pathname === pathname);
  if (!blob) return null;
  const response = await fetch(blob.downloadUrl || blob.url, { cache: "no-store" });
  return response.ok ? response.json() : null;
}

export async function writeDevice(pathname, payload) {
  return put(pathname, JSON.stringify(payload), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json; charset=utf-8",
    cacheControlMaxAge: 60
  });
}

export async function listDevices() {
  const result = await list({ prefix: `${DEVICE_PREFIX}/`, limit: 1000 });
  const records = await Promise.all(result.blobs.map(async (blob) => {
    const response = await fetch(blob.downloadUrl || blob.url, { cache: "no-store" });
    return response.ok ? response.json() : null;
  }));
  return records.filter(Boolean).sort((first, second) => (
    String(second.lastSeenAt || "").localeCompare(String(first.lastSeenAt || ""))
  ));
}

export function hasAdminAccess(request) {
  const expected = String(process.env.ADMIN_PORTAL_KEY || "");
  const received = String(request.headers["x-cinchpos-admin-key"] || "");
  return Boolean(expected) && received === expected;
}
