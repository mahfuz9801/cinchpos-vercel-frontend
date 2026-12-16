import crypto from "node:crypto";
import express from "express";
import cors from "cors";
import { Firestore } from "@google-cloud/firestore";

const app = express();
const port = process.env.PORT || 8080;

const firestore = new Firestore({
  projectId: process.env.GOOGLE_CLOUD_PROJECT || "cinchpos-web"
});

// Configure CORS for all origins, supporting Electron custom scheme cinchpos://app
const allowedOrigins = [
  "cinchpos://app",
  "https://www.cinchpos.in",
  "https://cinchpos.in",
  "https://cinchpos-web.web.app",
  "https://cinchpos-web.firebaseapp.com",
  "https://cinchpos-vercel-frontend.vercel.app"
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin) || /^https?:\/\/(?:[a-z0-9-]+\.)*(?:cinchpos\.in|web\.app|firebaseapp\.com)$/i.test(origin)) {
      callback(null, true);
    } else {
      callback(null, true); // Allow desktop Electron and web
    }
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-CinchPOS-Admin-Key", "X-Requested-With", "Accept"],
  credentials: true,
  maxAge: 86400
}));

app.use(express.json({ limit: "15mb" }));

// Ensure API responses are never cached by CDN so live inventory updates reflect immediately
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  next();
});

// Helper functions
function safeId(value) {
  return String(value || "").trim().replace(/[^A-Za-z0-9._-]+/g, "-").slice(0, 128);
}

function safeSlug(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

function numberValue(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 100) / 100 : 0;
}

function hashSyncToken(token) {
  return crypto.createHash("sha256").update(String(token || ""), "utf8").digest("hex");
}

function makeOrderId() {
  return `web_${Date.now()}_${crypto.randomBytes(5).toString("hex")}`;
}

function makeInvoiceNumber() {
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(now.getUTCDate()).padStart(2, "0");
  const suffix = `${now.getUTCHours()}${now.getUTCMinutes()}${now.getUTCSeconds()}${crypto.randomBytes(2).toString("hex")}`;
  return `WEB-${yyyy}${mm}${dd}-${suffix}`;
}

async function verifyAdminKey(req) {
  const received = String(req.headers["x-cinchpos-admin-key"] || req.query.key || "").trim();
  if (!received) return false;
  const envKey = String(process.env.ADMIN_PORTAL_KEY || "").trim();
  if (envKey && received === envKey) return true;

  try {
    const doc = await firestore.collection("config").doc("admin").get();
    if (doc.exists) {
      const data = doc.data() || {};
      const stored = data.ownerKey;
      if (stored && received === stored) return true;
      const allowed = Array.isArray(data.allowedKeys) ? data.allowedKeys : [];
      if (allowed.includes(received)) return true;
    }
  } catch {}

  const defaultKeys = [
    "cinchpos-admin-2026",
    "Mahfuz@980",
    "Mahfuz@980cinchpos-admin-2026"
  ];
  return defaultKeys.includes(received);
}

// ----------------------
// Routes
// ----------------------

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", service: "cinchpos-api", timestamp: new Date().toISOString() });
});

// Admin Telemetry: Record device heartbeat
app.post("/api/admin/heartbeat", async (req, res) => {
  try {
    const payload = req.body || {};
    const deviceId = safeId(payload.deviceId || req.query.deviceId);
    const businessId = safeId(payload.businessId || req.query.businessId || "local-workspace");

    if (!deviceId) {
      return res.status(400).json({ error: "deviceId is required." });
    }

    const now = new Date().toISOString();
    const docRef = firestore.collection("devices").doc(deviceId);
    const existing = await docRef.get();
    const existingData = existing.exists ? existing.data() : null;

    const record = {
      deviceId,
      businessId,
      businessName: String(payload.businessName || req.query.businessName || "").trim().slice(0, 160) || "Local CinchPOS workspace",
      appVersion: String(payload.appVersion || req.query.appVersion || "unknown").trim().slice(0, 48),
      platform: String(payload.platform || req.query.platform || "Desktop").trim().slice(0, 80),
      activeView: String(payload.activeView || req.query.activeView || "billing").trim().slice(0, 48),
      status: String(payload.status || req.query.status || "online").toLowerCase() === "offline" ? "offline" : "online",
      firstSeenAt: existingData?.firstSeenAt || now,
      lastSeenAt: now
    };

    await docRef.set(record, { merge: true });
    return res.json({ status: "recorded", device: record });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Could not record device heartbeat." });
  }
});

// Support GET for backward compatibility redirects
app.get("/api/admin/heartbeat", async (req, res) => {
  const deviceId = safeId(req.query.deviceId);
  if (!deviceId) {
    return res.status(400).json({ error: "deviceId query parameter is required." });
  }
  try {
    const now = new Date().toISOString();
    const docRef = firestore.collection("devices").doc(deviceId);
    const existing = await docRef.get();
    const existingData = existing.exists ? existing.data() : null;

    const record = {
      deviceId,
      businessId: safeId(req.query.businessId || "local-workspace"),
      businessName: String(req.query.businessName || "").trim().slice(0, 160) || "Local CinchPOS workspace",
      appVersion: String(req.query.appVersion || "unknown").trim().slice(0, 48),
      platform: String(req.query.platform || "Desktop").trim().slice(0, 80),
      activeView: String(req.query.activeView || "billing").trim().slice(0, 48),
      status: String(req.query.status || "online").toLowerCase() === "offline" ? "offline" : "online",
      firstSeenAt: existingData?.firstSeenAt || now,
      lastSeenAt: now
    };

    await docRef.set(record, { merge: true });
    return res.json({ status: "recorded", device: record });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Could not record device heartbeat." });
  }
});

function parseToIso(val) {
  if (!val) return new Date().toISOString();
  if (typeof val === "string") return val;
  if (val && typeof val.toDate === "function") return val.toDate().toISOString();
  if (val && typeof val._seconds === "number") return new Date(val._seconds * 1000).toISOString();
  if (val && typeof val.seconds === "number") return new Date(val.seconds * 1000).toISOString();
  try {
    const d = new Date(val);
    return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  } catch {
    return new Date().toISOString();
  }
}

// Admin Telemetry: List devices
app.get("/api/admin/devices", async (req, res) => {
  const isAuthorized = await verifyAdminKey(req);
  if (!isAuthorized) {
    return res.status(401).json({ error: "Owner access is required." });
  }

  try {
    const snapshot = await firestore.collection("devices").limit(300).get();
    const devices = snapshot.docs.map((doc) => {
      const d = doc.data();
      return {
        ...d,
        firstSeenAt: parseToIso(d.firstSeenAt),
        lastSeenAt: parseToIso(d.lastSeenAt)
      };
    }).sort((a, b) => {
      const timeA = new Date(a.lastSeenAt || 0).getTime();
      const timeB = new Date(b.lastSeenAt || 0).getTime();
      return timeB - timeA;
    });
    return res.json({ devices, generatedAt: new Date().toISOString() });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Could not load devices." });
  }
});

// Admin Telemetry: Delete / dismiss stale device
app.delete("/api/admin/devices/:deviceId", async (req, res) => {
  const isAuthorized = await verifyAdminKey(req);
  if (!isAuthorized) {
    return res.status(401).json({ error: "Owner access is required." });
  }

  try {
    const deviceId = safeId(req.params.deviceId);
    if (!deviceId) {
      return res.status(400).json({ error: "deviceId is required." });
    }
    await firestore.collection("devices").doc(deviceId).delete();
    return res.json({ status: "deleted", deviceId });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Could not delete device." });
  }
});

// Online Store: Sync products & catalog from desktop
app.all("/api/online-store/sync", async (req, res) => {
  if (!["POST", "PUT"].includes(req.method)) {
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    const payload = req.body || {};
    const store = payload.store || {};
    const slug = safeSlug(store.slug);
    const syncToken = String(payload.sync_token || payload.syncToken || "");
    const products = Array.isArray(payload.products) ? payload.products : [];

    if (!slug) {
      return res.status(400).json({ error: "Store slug is required." });
    }
    if (!syncToken || syncToken.length < 24) {
      return res.status(401).json({ error: "A valid store sync token is required." });
    }
    if (!products.length) {
      return res.status(400).json({ error: "At least one online product is required." });
    }

    const docRef = firestore.collection("online_stores").doc(slug);
    const existing = await docRef.get();
    const existingData = existing.exists ? existing.data() : null;
    const syncTokenHash = hashSyncToken(syncToken);

    if (existingData?.sync_token_hash && existingData.sync_token_hash !== syncTokenHash) {
      return res.status(403).json({ error: "Store sync token does not match this online store." });
    }

    const cleanedStore = {
      id: String(store.id || ""),
      business_id: String(store.business_id || ""),
      public_code: String(store.public_code || ""),
      slug,
      store_name: String(store.store_name || store.storeName || "CinchPOS Store").trim(),
      contact_phone: String(store.contact_phone || store.contactPhone || "").trim(),
      contact_email: String(store.contact_email || store.contactEmail || "").trim(),
      address: String(store.address || "").trim(),
      logo_url: String(store.logo_url || store.logoUrl || "").trim(),
      upi_id: String(store.upi_id || store.upiId || "").trim(),
      status: String(store.status || "Active"),
      public_url: String(store.public_url || `https://www.cinchpos.in/store/${slug}`).trim(),
      created_at: String(store.created_at || new Date().toISOString()),
      updated_at: new Date().toISOString()
    };

    const cleanedProducts = products.map((p) => {
      const key = String(p.product_key || p.productKey || p.id || "").trim();
      const price = numberValue(p.online_price ?? p.onlinePrice);
      if (!key || !p.name || price <= 0) return null;
      return {
        id: String(p.id || key),
        product_key: key,
        name: String(p.name).trim(),
        barcode: String(p.barcode || "").trim(),
        category: String(p.category || "").trim(),
        unit: String(p.unit || "Pcs").trim(),
        stock: numberValue(p.stock),
        online_price: price,
        mrp: numberValue(p.mrp),
        gst_rate: numberValue(p.gst_rate ?? p.gstRate),
        image_url: String(p.image_url || p.imageUrl || "").trim(),
        status: String(p.status || "Active")
      };
    }).filter(Boolean);

    const record = {
      store: cleanedStore,
      products: cleanedProducts,
      sync_token_hash: syncTokenHash,
      updated_at: new Date().toISOString()
    };

    try {
      await docRef.set(record);
    } catch (setErr) {
      // Fallback if full payload exceeds single doc size: keep text data and URLs under 250KB
      const lightweight = cleanedProducts.map((p) => ({
        ...p,
        image_url: p.image_url.length > 250000 ? "" : p.image_url
      }));
      await docRef.set({
        ...record,
        products: lightweight
      });
    }

    // Save individual products into subcollection in safe chunks of 25 so each product gets independent 1MB storage quota
    const writeSubcollectionChunks = async (targetRef) => {
      const CHUNK_SIZE = 25;
      for (let i = 0; i < cleanedProducts.length; i += CHUNK_SIZE) {
        const chunk = cleanedProducts.slice(i, i + CHUNK_SIZE);
        const batch = firestore.batch();
        for (const prod of chunk) {
          const prodRef = targetRef.collection("products").doc(safeSlug(prod.product_key));
          batch.set(prodRef, prod);
        }
        try {
          await batch.commit();
        } catch (batchErr) {
          console.warn(`Chunk ${i} batch error, saving individually:`, batchErr.message);
          for (const prod of chunk) {
            try {
              await targetRef.collection("products").doc(safeSlug(prod.product_key)).set(prod);
            } catch (indErr) {
              console.error(`Failed to save ${prod.name}:`, indErr.message);
            }
          }
        }
      }
    };

    await writeSubcollectionChunks(docRef);

    // Also update any alias documents with the same public_code or store ID so previous slugs (e.g. store-name-cp000001) always serve latest products
    if (cleanedStore.public_code) {
      try {
        const aliasDocs = await firestore
          .collection("online_stores")
          .where("store.public_code", "==", cleanedStore.public_code)
          .get();
        for (const aliasDoc of aliasDocs.docs) {
          if (aliasDoc.id !== slug) {
            try {
              await aliasDoc.ref.set(record);
            } catch (aSetErr) {
              const lightweight = cleanedProducts.map((p) => ({
                ...p,
                image_url: p.image_url.length > 250000 ? "" : p.image_url
              }));
              await aliasDoc.ref.set({ ...record, products: lightweight });
            }
            await writeSubcollectionChunks(aliasDoc.ref);
          }
        }
      } catch (aliasErr) {
        console.warn("Could not update aliases:", aliasErr.message);
      }
    }

    return res.json({
      status: "synced",
      store: cleanedStore,
      products: cleanedProducts.filter((p) => p.status === "Active"),
      published_count: cleanedProducts.length
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Online store sync failed." });
  }
});

// Public Online Store: View catalog
app.get("/api/public/stores/:storeSlug", async (req, res) => {
  try {
    const slug = safeSlug(req.params.storeSlug);
    if (!slug) {
      return res.status(400).json({ error: "Store slug is required." });
    }

    let docRef = firestore.collection("online_stores").doc(slug);
    let doc = await docRef.get();
    if (!doc.exists) {
      const codeMatch = slug.match(/cp\d+$/i);
      if (codeMatch) {
        const publicCode = codeMatch[0].toUpperCase();
        try {
          const snap = await firestore
            .collection("online_stores")
            .where("store.public_code", "==", publicCode)
            .limit(1)
            .get();
          if (!snap.empty) {
            doc = snap.docs[0];
            docRef = doc.ref;
          }
        } catch (e) {}
      }
    }
    if (!doc.exists) {
      return res.status(404).json({ error: "Online store not found. Publish the store from CinchPOS first." });
    }

    const data = doc.data();
    let products = [];
    try {
      const subSnap = await docRef.collection("products").where("status", "==", "Active").get();
      if (!subSnap.empty) {
        subSnap.forEach((d) => products.push(d.data()));
      }
    } catch (subErr) {
      console.warn("Could not read subcollection:", subErr.message);
    }

    if (!products.length) {
      products = (data.products || []).filter((p) => (p.status || "Active") === "Active");
    }

    return res.json({
      store: data.store,
      products
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Online store could not be loaded." });
  }
});

// Public Online Store: Checkout cart
app.post("/api/public/stores/:storeSlug/checkout", async (req, res) => {
  try {
    const slug = safeSlug(req.params.storeSlug);
    const docRef = firestore.collection("online_stores").doc(slug);
    const doc = await docRef.get();
    if (!doc.exists) {
      return res.status(404).json({ error: "Online store not found." });
    }

    const record = doc.data();
    const payload = req.body || {};
    const customer = payload.customer || {};
    const customerName = String(customer.name || "").trim();
    const customerPhone = String(customer.phone || "").replace(/\D+/g, "").slice(-10);

    const customerAddress = String(customer.address || "").trim();

    if (!customerName) {
      return res.status(400).json({ error: "Customer name is required." });
    }
    if (!/^\d{10}$/.test(customerPhone)) {
      return res.status(400).json({ error: "A valid 10 digit phone number is required." });
    }
    if (!customerAddress) {
      return res.status(400).json({ error: "Complete delivery address is required." });
    }

    const requestedItems = Array.isArray(payload.items) ? payload.items : [];
    let products = Array.isArray(record.products) && record.products.length ? record.products : [];
    if (!products.length) {
      try {
        const subSnap = await docRef.collection("products").get();
        if (!subSnap.empty) {
          products = [];
          subSnap.forEach((d) => products.push(d.data()));
        }
      } catch (e) {}
    }
    const productMap = new Map(products.map((p) => [p.product_key || p.id, p]));
    const orderItems = [];
    const updatedProducts = products.map((p) => ({ ...p }));

    for (const reqItem of requestedItems) {
      const key = String(reqItem.product_key || reqItem.productKey || reqItem.id || "").trim();
      const qty = Math.max(0, Math.floor(Number(reqItem.quantity || 0)));
      const product = productMap.get(key);
      if (!product || qty <= 0) continue;

      const avail = Math.max(0, Math.floor(Number(product.stock || 0)));
      if (avail < qty) {
        return res.status(409).json({ error: `${product.name} has only ${avail} available.` });
      }

      const onlinePrice = numberValue(product.online_price);
      orderItems.push({
        product_key: key,
        name: product.name,
        barcode: product.barcode || "",
        quantity: qty,
        unit: product.unit || "Pcs",
        mrp: numberValue(product.mrp || onlinePrice),
        online_price: onlinePrice,
        total: numberValue(onlinePrice * qty)
      });

      const up = updatedProducts.find((p) => (p.product_key || p.id) === key);
      if (up) {
        up.stock = numberValue(avail - qty);
      }
    }

    if (!orderItems.length) {
      return res.status(400).json({ error: "Add at least one available product to checkout." });
    }

    const total = numberValue(orderItems.reduce((sum, item) => sum + item.total, 0));
    const now = new Date().toISOString();
    const paymentMethod = String(payload.payment_method || payload.paymentMethod || "Cash on Delivery").trim();
    const paymentStatus = paymentMethod === "Cash on Delivery" ? "Cash on Delivery" : (paymentMethod === "UPI" ? "Pending UPI Verification" : "Unpaid");
    const order = {
      id: makeOrderId(),
      invoice_number: makeInvoiceNumber(),
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_email: String(customer.email || "").trim(),
      customer_address: String(customer.address || "").trim(),
      payment_method: paymentMethod,
      items: orderItems,
      total,
      status: "Placed",
      payment_status: paymentStatus,
      created_at: now
    };

    // Save order in online_orders and update store stock
    await firestore.collection("online_orders").doc(order.id).set({
      store: record.store,
      store_slug: slug,
      order
    });
    await docRef.update({
      products: updatedProducts,
      updated_at: now
    });

    return res.status(201).json({
      store: record.store,
      order
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Checkout could not be completed." });
  }
});

// CinchPOS Desktop: Retrieve online orders for this store
app.get("/api/online-store/orders", async (req, res) => {
  try {
    const slug = safeSlug(req.query.slug);
    const syncToken = String(req.query.sync_token || req.headers["x-cinchpos-sync-token"] || "").trim();
    if (!slug) {
      return res.status(400).json({ error: "slug is required." });
    }
    const storeDoc = await firestore.collection("online_stores").doc(slug).get();
    if (!storeDoc.exists) {
      return res.json({ orders: [], count: 0 });
    }
    const storeData = storeDoc.data();
    if (syncToken && storeData.sync_token_hash && hashSyncToken(syncToken) !== storeData.sync_token_hash) {
      return res.status(403).json({ error: "Invalid store sync token." });
    }

    const publicCode = storeData?.store?.public_code;
    const ordersMap = new Map();

    const [snap1, snap2] = await Promise.all([
      firestore.collection("online_orders").where("store_slug", "==", slug).limit(100).get(),
      publicCode
        ? firestore.collection("online_orders").where("store.public_code", "==", publicCode).limit(100).get()
        : Promise.resolve({ forEach: () => {} })
    ]);

    snap1.forEach((doc) => {
      const d = doc.data();
      if (d?.order) ordersMap.set(d.order.id, d.order);
    });
    snap2.forEach((doc) => {
      const d = doc.data();
      if (d?.order) ordersMap.set(d.order.id, d.order);
    });

    const orders = Array.from(ordersMap.values());
    orders.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    return res.json({ orders, count: orders.length });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Could not retrieve orders." });
  }
});

// CinchPOS Desktop: Update order status
app.patch("/api/online-store/orders/:orderId", async (req, res) => {
  try {
    const orderId = safeId(req.params.orderId);
    const status = String(req.body?.status || "").trim();
    if (!orderId || !status) {
      return res.status(400).json({ error: "orderId and status are required." });
    }
    const orderRef = firestore.collection("online_orders").doc(orderId);
    const doc = await orderRef.get();
    if (!doc.exists) {
      return res.status(404).json({ error: "Order not found." });
    }
    await orderRef.update({
      "order.status": status,
      "order.updated_at": new Date().toISOString()
    });
    return res.json({ status: "updated", orderId, newStatus: status });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Could not update order status." });
  }
});

// Public Order Invoice
app.get("/api/public/orders/:orderId/invoice", async (req, res) => {
  try {
    const orderId = safeId(req.params.orderId);
    const doc = await firestore.collection("online_orders").doc(orderId).get();
    if (!doc.exists) {
      return res.status(404).json({ error: "Invoice not found." });
    }
    const data = doc.data();
    return res.json({ store: data.store, order: data.order });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Invoice could not be loaded." });
  }
});

app.listen(port, () => {
  console.log(`CinchPOS Unified API listening on port ${port}`);
});
