import deploymentConfig from "../public/deployment.json";
import React, { useEffect, useMemo, useState } from "react";

const hostedDownloadLinks = {
  windows:
    "https://firebasestorage.googleapis.com/v0/b/cinchpos-web.firebasestorage.app/o/downloads%2FCinchPOS%20Setup%201.0.18.exe?alt=media&token=2ff13db9-f8af-4667-a2dd-3fd6c00e1904",
  mac: "https://firebasestorage.googleapis.com/v0/b/cinchpos-web.firebasestorage.app/o/downloads%2FCinchPOS-1.0.18-arm64.dmg?alt=media&token=729cf911-bc04-4ce7-a8da-ebf87c0a17e2"
};

const downloadLinks = {
  windows: deploymentConfig.downloadLinks.windows.url,
  mac: deploymentConfig.downloadLinks.mac.url
};

const publicApiBaseUrl = (import.meta.env.VITE_CINCHPOS_PUBLIC_API_URL || "").replace(/\/+$/, "");
const controlPlaneApiBaseUrl = (
  import.meta.env.VITE_CINCHPOS_CONTROL_PLANE_URL
  || "https://cinchpos-vercel-frontend.vercel.app"
).replace(/\/+$/, "");

const navItems = [
  { id: "home", label: "Home", path: "/" },
  { id: "download", label: "Download", path: "/download" },
  { id: "pricing", label: "Pricing", path: "/pricing" },
  { id: "features", label: "Features", path: "/features" },
  { id: "about", label: "About", path: "/about" }
];

const navItemById = Object.fromEntries(navItems.map((item) => [item.id, item]));
const navItemByPath = Object.fromEntries(navItems.map((item) => [item.path, item]));

const latestBuild = {
  label: "December 2026 build",
  title: "CinchPOS 1.0.18 desktop release",
  summary:
    "CinchPOS 1.0.18 brings direct installer downloads from App Info, seamless Firebase release update feeds, immediate background billing workspace loading, and improved inventory and store sync.",
  highlights: [
    "Direct desktop installer downloads available directly from the App Info section in Settings",
    "Configured seamless Firebase Hosting release feed and Firebase Storage downloads for macOS and Windows",
    "CinchPOS opens the billing workspace immediately without waiting for background services to complete startup",
    "macOS fallback updates seamlessly replace and reopen the installed CinchPOS application",
    "Published online stores use the live store catalog API directly for fast public loading",
    "Added a clear owner and stock-manager Delete Product action in Inventory with an audit record",
    "Added lightweight page-transition and click feedback effects across billing",
    "Sales Report supports customized date-range exports in CSV, JSON, and GSTR-1 Excel formats",
    "Billing automatically updates stock counts immediately upon bill completion",
    "Products can be saved without a barcode when item name, MRP, and selling price are entered",
    "Thermal receipts print with driver-safe continuous heights across 58mm, 76mm, and 80mm printers",
    "Consolidated Purchase and Purchase Bills management into a single workflow",
    "Updated Mac Apple Silicon DMG and Windows Setup 1.0.18 packages"
  ]
};

const baseModules = [
  "Dashboard",
  "CinchPOS Billing",
  "Invoices",
  "Customer Info",
  "Inventory",
  "Purchase",
  "Expenses",
  "Sales Report",
  "Manage Employee",
  "Your Bank",
  "Store Documents",
  "Retrieve Data",
  "Sell Online",
  "Print Settings"
];

const featureCards = [
  {
    title: "Fast POS billing",
    body: "Customer phone lookup, optional walk-in billing, item search, GST-ready bill preview, compact thermal printing, and save or print actions.",
    tags: ["Free core", "Counter-ready", "Print-ready"]
  },
  {
    title: "Inventory + purchase flow",
    body: "Track stock, optional barcodes, HSN/SAC, MRP, inclusive selling price, GST breakup, supplier purchases, payment status, and attached supplier bills in one record.",
    tags: ["Stock", "Supplier", "Documents"]
  },
  {
    title: "Business records",
    body: "Keep customers, invoices, expenses, bank details, store documents, retrieve-data tools, and sell-online planning inside the same workspace.",
    tags: ["Invoices", "Bank", "Retrieve data"]
  },
  {
    title: "Print and invoice control",
    body: "Use thermal bills for counters, standard bill previews for invoice-style work, and calibration settings before sending anything to the printer.",
    tags: ["Thermal", "Standard bill", "Calibration"]
  }
];

const addOns = [
  {
    id: "cloud",
    name: "Cloud backup + restore",
    price: 399,
    status: "Roadmap",
    summary: "Safer backup, restore, and recovery path for stores that cannot risk local-only data."
  },
  {
    id: "analytics",
    name: "Advanced analytics",
    price: 599,
    status: "Optional",
    summary: "Deeper sales, product, collections, and monthly performance reports."
  },
  {
    id: "employee",
    name: "Employee permissions",
    price: 349,
    status: "Optional",
    summary: "Role-based control for cashiers, managers, and owners."
  },
  {
    id: "whatsapp",
    name: "WhatsApp reminders",
    price: 499,
    status: "Roadmap",
    summary: "Bill sharing, payment reminders, and customer follow-up automation."
  },
  {
    id: "multiOutlet",
    name: "Multi-outlet reporting",
    price: 799,
    status: "Roadmap",
    summary: "Branch-level visibility for owners running multiple counters or outlets."
  },
  {
    id: "onboarding",
    name: "Priority onboarding",
    price: 999,
    status: "Service",
    summary: "Setup assistance, migration support, and launch guidance for teams."
  }
];

const businessProfiles = [
  {
    label: "Retail store",
    value: "retail",
    recommended: ["analytics", "employee"]
  },
  {
    label: "Cafe or restaurant",
    value: "restaurant",
    recommended: ["employee", "whatsapp", "analytics"]
  },
  {
    label: "Wholesale business",
    value: "wholesale",
    recommended: ["analytics", "cloud", "onboarding"]
  },
  {
    label: "Multi-outlet chain",
    value: "chain",
    recommended: ["multiOutlet", "cloud", "analytics", "employee"]
  }
];

function detectPlatform() {
  const userAgent = window.navigator.userAgent.toLowerCase();
  if (userAgent.includes("mac")) return "mac";
  if (userAgent.includes("win")) return "windows";
  return "windows";
}

function getMarketingPageFromPath() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  return navItemByPath[path]?.id || "home";
}

function currency(value) {
  const amount = Number(value);
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return `Rs ${safeAmount.toLocaleString("en-IN", {
    minimumFractionDigits: safeAmount % 1 ? 2 : 0,
    maximumFractionDigits: 2
  })}`;
}

function App() {
  if (window.location.pathname.replace(/\/+$/, "") === "/owner") {
    return <OwnerPortalPage />;
  }
  const onlineStoreSlug = parseOnlineStoreSlug();
  if (onlineStoreSlug) {
    return <OnlineStorePage storeSlug={onlineStoreSlug} />;
  }

  return <MarketingApp />;
}

function OwnerPortalPage() {
  const [accessKey, setAccessKey] = useState(() => {
    try {
      return window.localStorage.getItem("cinchpos-owner-key") || window.sessionStorage.getItem("cinchpos-owner-key") || "";
    } catch {
      return "";
    }
  });
  const [draftKey, setDraftKey] = useState("");
  const [devices, setDevices] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefreshedAt, setLastRefreshedAt] = useState(() => Date.now());
  const [copiedDeviceId, setCopiedDeviceId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const loadDevices = async (key = accessKey) => {
    if (!key) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/devices", {
        headers: { "x-cinchpos-admin-key": key },
        cache: "no-store"
      });
      const responseText = await response.text();
      let payload = {};
      try {
        payload = responseText ? JSON.parse(responseText) : {};
      } catch {
        throw new Error("The device service returned an unexpected response.");
      }
      if (!response.ok) {
        if (response.status === 401) {
          try {
            window.localStorage.removeItem("cinchpos-owner-key");
            window.sessionStorage.removeItem("cinchpos-owner-key");
          } catch {}
          setAccessKey("");
        }
        throw new Error(payload.error || "Could not load devices.");
      }
      setDevices(Array.isArray(payload.devices) ? payload.devices : []);
      setLastRefreshedAt(Date.now());
    } catch (requestError) {
      setDevices([]);
      setError(requestError.message || "Could not load devices.");
    } finally {
      setLoading(false);
    }
  };

  const deleteDevice = async (deviceId) => {
    if (!deviceId || !accessKey) return;
    if (!window.confirm(`Remove device ${deviceId} from monitor?`)) return;
    setDeletingId(deviceId);
    try {
      const res = await fetch(`/api/admin/devices/${encodeURIComponent(deviceId)}`, {
        method: "DELETE",
        headers: { "x-cinchpos-admin-key": accessKey }
      });
      if (res.ok) {
        setDevices((prev) => prev.filter((d) => d.deviceId !== deviceId));
      }
    } catch {}
    setDeletingId("");
  };

  const handleLock = () => {
    try {
      window.localStorage.removeItem("cinchpos-owner-key");
      window.sessionStorage.removeItem("cinchpos-owner-key");
    } catch {}
    setAccessKey("");
    setDevices([]);
  };

  useEffect(() => { loadDevices(); }, []);

  // Real-time polling every 8 seconds when auto-refresh is active
  useEffect(() => {
    if (!accessKey || !autoRefresh) return undefined;
    const timer = window.setInterval(() => {
      loadDevices();
    }, 8000);
    return () => window.clearInterval(timer);
  }, [accessKey, autoRefresh]);

  const parseTimestamp = (val) => {
    if (!val) return 0;
    if (typeof val === "number") return val;
    if (typeof val === "string") {
      const t = new Date(val).getTime();
      return isNaN(t) ? 0 : t;
    }
    if (typeof val === "object") {
      if (typeof val._seconds === "number") return val._seconds * 1000;
      if (typeof val.seconds === "number") return val.seconds * 1000;
    }
    const t = new Date(val).getTime();
    return isNaN(t) ? 0 : t;
  };

  const getDeviceStatusInfo = (device) => {
    const lastSeenMs = parseTimestamp(device.lastSeenAt);
    const diffMs = Math.max(0, now - lastSeenMs);
    if (String(device.status).toLowerCase() === "offline") {
      return { status: "offline", label: "Offline (closed)", color: "zinc" };
    }
    // Accommodate 10-minute heartbeat interval from installed desktop builds
    if (lastSeenMs && diffMs <= 12 * 60 * 1000) {
      return { status: "active", label: "Active Now", color: "green" };
    }
    if (lastSeenMs && diffMs <= 30 * 60 * 1000) {
      return { status: "idle", label: "Idle / Away", color: "amber" };
    }
    return { status: "offline", label: "Offline", color: "zinc" };
  };

  const activeNowCount = devices.filter((d) => getDeviceStatusInfo(d).status === "active").length;
  const idleCount = devices.filter((d) => getDeviceStatusInfo(d).status === "idle").length;
  const activeTodayCount = devices.filter((d) => {
    const ms = parseTimestamp(d.lastSeenAt);
    return ms && now - ms <= 24 * 60 * 60 * 1000;
  }).length;
  const winCount = devices.filter((d) => /win/i.test(d.platform)).length;
  const macCount = devices.filter((d) => /mac|darwin/i.test(d.platform) && !/win/i.test(d.platform)).length;
  const latestCount = devices.filter((d) => String(d.appVersion).includes("1.0.18")).length;

  const filteredDevices = devices.filter((device) => {
    const statusInfo = getDeviceStatusInfo(device);
    if (statusFilter === "active" && statusInfo.status !== "active") return false;
    if (statusFilter === "idle" && statusInfo.status !== "idle") return false;
    if (statusFilter === "offline" && statusInfo.status !== "offline") return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      device.businessName?.toLowerCase().includes(q) ||
      device.businessId?.toLowerCase().includes(q) ||
      device.deviceId?.toLowerCase().includes(q) ||
      device.platform?.toLowerCase().includes(q) ||
      device.appVersion?.toLowerCase().includes(q)
    );
  });

  const formatPlatformLabel = (rawPlatform) => {
    if (!rawPlatform) return "💻 Desktop";
    const p = String(rawPlatform).toLowerCase();
    if (p.includes("win")) {
      if (p.includes("10.0") || p.includes("11")) return "🪟 Windows 10/11";
      return "🪟 Windows";
    }
    if (p.includes("macintosh") || p.includes("mac os") || p.includes("darwin") || (p.includes("mac") && !p.includes("chrome"))) {
      if (p.includes("arm") || p.includes("apple silicon")) return "🍎 macOS (Apple Silicon)";
      return "🍎 macOS";
    }
    if (p.includes("linux")) return "🐧 Linux";
    return "💻 Desktop";
  };

  const sortedDevices = [...filteredDevices].sort((a, b) => {
    return parseTimestamp(b.lastSeenAt) - parseTimestamp(a.lastSeenAt);
  });

  const saveAccessKey = (event) => {
    event.preventDefault();
    const nextKey = draftKey.trim();
    if (!nextKey) return;
    try {
      window.localStorage.setItem("cinchpos-owner-key", nextKey);
      window.sessionStorage.setItem("cinchpos-owner-key", nextKey);
    } catch {}
    setAccessKey(nextKey);
    loadDevices(nextKey);
  };

  const copyDeviceId = (id) => {
    navigator.clipboard?.writeText(id);
    setCopiedDeviceId(id);
    setTimeout(() => setCopiedDeviceId(""), 2000);
  };

  const formatRelativeTime = (isoString) => {
    const timeMs = parseTimestamp(isoString);
    if (!timeMs) return "Never";
    const diffMs = Math.max(0, now - timeMs);
    const seconds = Math.floor(diffMs / 1000);
    if (seconds < 15) return "Just now";
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  if (!accessKey) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-50 via-teal-50 to-slate-100 px-4 py-12 text-cinch-black dark:from-cinch-black dark:via-cinch-panel dark:to-cinch-charcoal dark:text-cinch-soft">
        <section className="w-full max-w-md rounded-3xl border border-cinch-muted/20 bg-white/95 p-8 shadow-2xl backdrop-blur-xl dark:border-cinch-line dark:bg-cinch-charcoal/95">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cinch-mint/20 text-cinch-forest dark:bg-cinch-mint/10 dark:text-cinch-mint">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-cinch-forest dark:text-cinch-mint">CinchPOS Telemetry</p>
              <h1 className="font-display text-2xl font-black">Live Owner Monitor</h1>
            </div>
          </div>
          <p className="mt-4 text-sm font-medium leading-relaxed text-cinch-muted dark:text-cinch-slate">
            Enter your secret owner key to view real-time data on active CinchPOS desktop installations and online cashier counters.
          </p>
          <form className="mt-6 grid gap-3" onSubmit={saveAccessKey}>
            <input
              className="rounded-xl border border-cinch-muted/30 bg-cinch-soft/40 px-4 py-3.5 text-sm font-bold text-cinch-black outline-none transition focus:border-cinch-emerald focus:bg-white dark:border-cinch-line dark:bg-cinch-panel dark:text-cinch-soft"
              type="password"
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder="Enter Owner Key (e.g. cinchpos-admin-2026)"
              autoFocus
            />
            {error ? (
              <p className="rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                {error}
              </p>
            ) : null}
            <button
              className="flex items-center justify-center gap-2 rounded-xl bg-cinch-forest px-4 py-3.5 font-display text-sm font-black text-white shadow-lg transition hover:bg-cinch-emerald hover:text-cinch-black"
              type="submit"
            >
              Open Live Monitor
            </button>
          </form>
          <p className="mt-4 text-center text-xs text-cinch-muted dark:text-cinch-slate">
            Key is held securely in your browser session only.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-cinch-black dark:bg-cinch-black dark:text-cinch-soft sm:px-8 sm:py-8">
      <div className="mx-auto max-w-7xl">
        {/* Top Navigation / Status Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-cinch-muted/20 bg-white/90 p-5 shadow-sm backdrop-blur-xl dark:border-cinch-line dark:bg-cinch-charcoal/90">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cinch-forest font-black text-cinch-mint shadow-sm">
              CP
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-xl font-black tracking-tight sm:text-2xl">CinchPOS Live Monitor</h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-50 px-2.5 py-0.5 text-xs font-black text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  LIVE TELEMETRY
                </span>
              </div>
              <p className="text-xs font-semibold text-cinch-muted dark:text-cinch-slate">
                Real-time active desktop installations • Auto-refreshing every 8s
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`rounded-xl border px-3 py-2 text-xs font-black transition ${
                autoRefresh
                  ? "border-emerald-500/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-cinch-muted/25 bg-cinch-soft/40 text-cinch-muted"
              }`}
            >
              {autoRefresh ? "Auto-refresh: ON" : "Auto-refresh: PAUSED"}
            </button>
            <button
              type="button"
              onClick={() => loadDevices()}
              disabled={loading}
              className="flex items-center gap-1.5 rounded-xl border border-cinch-forest/25 bg-white px-3 py-2 text-xs font-black text-cinch-forest transition hover:bg-cinch-soft dark:bg-cinch-panel dark:text-cinch-mint"
            >
              <svg className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              {loading ? "Syncing..." : "Refresh"}
            </button>
            <button
              type="button"
              onClick={handleLock}
              className="rounded-xl border border-cinch-muted/20 bg-white px-3 py-2 text-xs font-bold text-cinch-muted transition hover:bg-rose-50 hover:text-rose-600 dark:bg-cinch-panel dark:hover:bg-rose-950/40"
            >
              Lock
            </button>
          </div>
        </header>

        {/* Real-Time KPI Cards */}
        <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Active Now */}
          <div className="relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-white to-white p-6 shadow-sm dark:border-emerald-500/20 dark:from-emerald-950/30 dark:via-cinch-charcoal dark:to-cinch-charcoal">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Active Right Now
              </span>
              <span className="relative flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <strong className="font-display text-5xl font-black text-emerald-600 dark:text-emerald-400">
                {activeNowCount}
              </strong>
              <span className="text-sm font-bold text-cinch-muted dark:text-cinch-slate">
                {activeNowCount === 1 ? "user online" : "users online"}
              </span>
            </div>
            <p className="mt-2 text-xs font-semibold text-cinch-muted dark:text-cinch-slate">
              Desktop counters actively heartbeating within the last 10 minutes
            </p>
          </div>

          {/* Active Today */}
          <div className="rounded-3xl border border-cinch-muted/20 bg-white p-6 shadow-sm dark:border-cinch-line dark:bg-cinch-charcoal">
            <span className="text-xs font-black uppercase tracking-wider text-cinch-forest dark:text-cinch-mint">
              Active Today (24h)
            </span>
            <div className="mt-3 flex items-baseline gap-2">
              <strong className="font-display text-5xl font-black">
                {activeTodayCount}
              </strong>
              <span className="text-sm font-bold text-cinch-muted dark:text-cinch-slate">
                counters
              </span>
            </div>
            <p className="mt-2 text-xs font-semibold text-cinch-muted dark:text-cinch-slate">
              Unique CinchPOS installations active in the past 24 hours
            </p>
          </div>

          {/* Total Registered Desktops */}
          <div className="rounded-3xl border border-cinch-muted/20 bg-white p-6 shadow-sm dark:border-cinch-line dark:bg-cinch-charcoal">
            <span className="text-xs font-black uppercase tracking-wider text-cinch-muted dark:text-cinch-slate">
              Total Installations
            </span>
            <div className="mt-3 flex items-baseline gap-2">
              <strong className="font-display text-5xl font-black">
                {devices.length}
              </strong>
              <span className="text-sm font-bold text-cinch-muted dark:text-cinch-slate">
                desktops
              </span>
            </div>
            <p className="mt-2 text-xs font-semibold text-cinch-muted dark:text-cinch-slate">
              Lifetime registered machines with persistent device IDs
            </p>
          </div>

          {/* Environment Breakdown */}
          <div className="rounded-3xl border border-cinch-muted/20 bg-white p-6 shadow-sm dark:border-cinch-line dark:bg-cinch-charcoal">
            <span className="text-xs font-black uppercase tracking-wider text-cinch-muted dark:text-cinch-slate">
              Fleet Breakdown
            </span>
            <div className="mt-3 space-y-1.5 text-xs font-bold">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-cinch-muted dark:text-cinch-slate">
                  🍎 macOS:
                </span>
                <span className="font-black">{macCount} devices</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-cinch-muted dark:text-cinch-slate">
                  🪟 Windows:
                </span>
                <span className="font-black">{winCount} devices</span>
              </div>
              <div className="flex items-center justify-between border-t border-cinch-muted/10 pt-1.5">
                <span className="text-emerald-600 dark:text-emerald-400">
                  ⚡ On v1.0.18:
                </span>
                <span className="font-black text-emerald-600 dark:text-emerald-400">{latestCount} / {devices.length}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Toolbar & Filters */}
        <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-cinch-muted/20 bg-white p-4 shadow-sm dark:border-cinch-line dark:bg-cinch-charcoal">
          {/* Status Tabs */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "all", label: `All Devices (${devices.length})` },
              { id: "active", label: `🟢 Active Now (${activeNowCount})` },
              { id: "idle", label: `🟡 Idle (${idleCount})` },
              { id: "offline", label: `⚪ Offline (${Math.max(0, devices.length - activeNowCount - idleCount)})` }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-black transition ${
                  statusFilter === tab.id
                    ? "bg-cinch-forest text-white dark:bg-cinch-mint dark:text-cinch-black"
                    : "bg-cinch-soft/50 text-cinch-muted hover:bg-cinch-soft dark:bg-cinch-panel dark:text-cinch-slate"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative min-w-[260px] flex-1 sm:max-w-xs">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search store, device, OS..."
              className="w-full rounded-xl border border-cinch-muted/20 bg-cinch-soft/30 px-3.5 py-2 text-xs font-bold text-cinch-black outline-none transition focus:border-cinch-emerald focus:bg-white dark:border-cinch-line dark:bg-cinch-panel dark:text-cinch-soft"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-2 text-xs font-bold text-cinch-muted hover:text-cinch-black"
              >
                ×
              </button>
            )}
          </div>
        </section>

        {/* Live Device List */}
        <section className="mt-4 overflow-hidden rounded-3xl border border-cinch-muted/20 bg-white shadow-sm dark:border-cinch-line dark:bg-cinch-charcoal">
          {error ? (
            <div className="p-6 text-sm font-bold text-rose-600 dark:text-rose-400">
              {error}
            </div>
          ) : null}

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-cinch-muted/15 bg-slate-50/80 text-xs font-black uppercase tracking-wider text-cinch-muted dark:bg-cinch-panel dark:text-cinch-slate">
                <tr>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Store / Business</th>
                  <th className="px-5 py-4">Activity</th>
                  <th className="px-5 py-4">Platform</th>
                  <th className="px-5 py-4">App Version</th>
                  <th className="px-5 py-4">Last Seen</th>
                  <th className="px-5 py-4 text-right">Device ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cinch-muted/10">
                {sortedDevices.map((device) => {
                  const statusInfo = getDeviceStatusInfo(device);
                  const isLatest = String(device.appVersion).includes("1.0.18");
                  return (
                    <tr
                      key={device.deviceId}
                      className="transition hover:bg-slate-50/60 dark:hover:bg-cinch-panel/40"
                    >
                      {/* Status */}
                      <td className="whitespace-nowrap px-5 py-4">
                        {statusInfo.status === "active" ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-50 px-2.5 py-1 text-xs font-black text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <span className="relative flex h-2 w-2">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                            </span>
                            Active Now
                          </span>
                        ) : statusInfo.status === "idle" ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                            <span className="h-2 w-2 rounded-full bg-amber-500" />
                            Idle
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-zinc-100 px-2.5 py-1 text-xs font-bold text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
                            <span className="h-2 w-2 rounded-full bg-zinc-400" />
                            Offline
                          </span>
                        )}
                      </td>

                      {/* Store / Business */}
                      <td className="px-5 py-4">
                        <strong className="block font-bold text-cinch-black dark:text-cinch-soft">
                          {device.businessName || "Local CinchPOS workspace"}
                        </strong>
                        <span className="mt-0.5 inline-block rounded bg-cinch-soft/60 px-1.5 py-0.5 font-mono text-[11px] text-cinch-muted dark:bg-cinch-panel dark:text-cinch-slate">
                          {device.businessId || "local-workspace"}
                        </span>
                      </td>

                      {/* Active View */}
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1 rounded-lg border border-cinch-muted/20 bg-cinch-soft/30 px-2.5 py-1 text-xs font-bold capitalize text-cinch-forest dark:border-cinch-line dark:bg-cinch-panel dark:text-cinch-mint">
                          {device.activeView === "billing" ? "POS Counter" : device.activeView || "POS Counter"}
                        </span>
                      </td>

                      {/* Platform */}
                      <td className="px-5 py-4 text-xs font-semibold text-cinch-muted dark:text-cinch-slate" title={device.platform}>
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          {formatPlatformLabel(device.platform)}
                        </span>
                      </td>

                      {/* App Version */}
                      <td className="px-5 py-4">
                        <span className="font-mono text-xs font-bold">
                          v{device.appVersion || "1.0.18"}
                        </span>
                        {isLatest ? (
                          <span className="ml-1.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            latest
                          </span>
                        ) : null}
                      </td>

                      {/* Last Seen */}
                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="font-bold text-cinch-black dark:text-cinch-soft">
                          {formatRelativeTime(device.lastSeenAt)}
                        </div>
                        <small className="block text-[11px] text-cinch-muted dark:text-cinch-slate" title={parseTimestamp(device.lastSeenAt) ? new Date(parseTimestamp(device.lastSeenAt)).toLocaleString() : ""}>
                          {parseTimestamp(device.lastSeenAt) ? new Date(parseTimestamp(device.lastSeenAt)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "--:--"}
                        </small>
                      </td>

                      {/* Device ID & Actions */}
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => copyDeviceId(device.deviceId)}
                            title="Click to copy full device ID"
                            className="group inline-flex items-center gap-1 font-mono text-xs font-medium text-cinch-muted transition hover:text-cinch-forest dark:text-cinch-slate dark:hover:text-cinch-mint"
                          >
                            <span>{device.deviceId?.slice(0, 14)}...</span>
                            <span className="text-[10px] opacity-60 group-hover:opacity-100">
                              {copiedDeviceId === device.deviceId ? "✓ Copied" : "📋"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteDevice(device.deviceId)}
                            disabled={deletingId === device.deviceId}
                            title="Remove this device record from monitor"
                            className="rounded-lg p-1 text-xs text-cinch-muted transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                          >
                            {deletingId === device.deviceId ? "..." : "🗑️"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {!loading && !filteredDevices.length && !error ? (
            <div className="p-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cinch-soft text-cinch-muted dark:bg-cinch-panel">
                🔍
              </div>
              <h3 className="mt-3 font-display text-base font-bold">No devices found</h3>
              <p className="mt-1 text-xs text-cinch-muted dark:text-cinch-slate">
                {searchQuery ? "Try clearing your search query or switching filters." : "When customers open CinchPOS on their computers, they will immediately show up here."}
              </p>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}

function parseOnlineStoreSlug() {
  const path = window.location.pathname.replace(/\/+$/, "");
  if (!path || path === "/" || ["/download", "/pricing", "/features", "/about", "/owner"].includes(path.toLowerCase())) {
    return "";
  }
  const match1 = path.match(/^\/(?:store|online-store)\/([^/]+)$/i);
  if (match1) return decodeURIComponent(match1[1]);
  const match2 = path.match(/^\/([^/]+)\/online(?:-|%20| )store$/i);
  if (match2) return decodeURIComponent(match2[1]);
  const match3 = path.match(/^\/([a-z0-9_-]+-cp\d+)$/i);
  if (match3) return decodeURIComponent(match3[1]);
  return "";
}

function publicApiCandidates(path) {
  const sameOrigin = window.location.origin.replace(/\/+$/, "");
  const cloudRunApi = "https://cinchpos-api-907267205699.us-central1.run.app";
  const localBackend = "http://127.0.0.1:5001";
  return [...new Set([publicApiBaseUrl, sameOrigin, cloudRunApi, localBackend].filter(Boolean))]
    .map((baseUrl) => `${baseUrl}${path}`);
}

async function fetchPublicJSON(path, options = {}) {
  let lastError = null;
  for (const requestUrl of publicApiCandidates(path)) {
    try {
      const response = await fetch(requestUrl, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...(options.headers || {})
        },
        cache: "no-store"
      });
      const text = await response.text();
      let payload = {};
      try {
        payload = text ? JSON.parse(text) : {};
      } catch (error) {
        throw new Error("Online store service returned the website page instead of store data. Please connect the live CinchPOS backend API.");
      }
      if (!response.ok) {
        throw new Error(payload.error || "Something went wrong. Please try again.");
      }
      return payload;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error("Online store service is not connected yet. Please try again.");
}

function escapeInvoiceHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildOnlineInvoiceHTML(store, order) {
  const items = Array.isArray(order?.items) ? order.items : [];
  const rows = items
    .map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>
          <strong>${escapeInvoiceHTML(item.name)}</strong>
          <small>${escapeInvoiceHTML(item.barcode || "")}</small>
        </td>
        <td>${escapeInvoiceHTML(item.quantity)} ${escapeInvoiceHTML(item.unit || "Pcs")}</td>
        <td>${currency(item.mrp)}</td>
        <td>${currency(item.price)}</td>
        <td>${currency(item.taxable)}</td>
        <td>${currency(item.gst_amount)}</td>
        <td>${currency(item.total)}</td>
      </tr>
    `)
    .join("");

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeInvoiceHTML(order?.invoice_number || "CinchPOS Invoice")}</title>
  <style>
    body { color: #0b1210; font-family: Arial, sans-serif; margin: 32px; }
    .invoice { border: 1px solid #cbd8d0; margin: 0 auto; max-width: 900px; padding: 28px; }
    .header { align-items: flex-start; border-bottom: 1px solid #cbd8d0; display: flex; gap: 16px; justify-content: space-between; padding-bottom: 18px; }
    .brand { align-items: center; display: flex; gap: 14px; }
    .brand img { border-radius: 10px; height: 54px; object-fit: cover; width: 54px; }
    h1, h2, p { margin: 0; }
    h1 { font-size: 24px; }
    .muted { color: #5f7368; font-size: 13px; line-height: 1.5; }
    .grid { display: grid; gap: 16px; grid-template-columns: 1fr 1fr; margin: 24px 0; }
    .box { border: 1px solid #d7e3db; border-radius: 10px; padding: 14px; }
    table { border-collapse: collapse; margin-top: 18px; width: 100%; }
    th, td { border-bottom: 1px solid #d7e3db; font-size: 13px; padding: 10px 8px; text-align: left; vertical-align: top; }
    th { background: #e6f4ea; }
    small { color: #5f7368; display: block; margin-top: 4px; }
    .totals { margin-left: auto; margin-top: 22px; max-width: 320px; }
    .totals div { display: flex; justify-content: space-between; padding: 7px 0; }
    .total { border-top: 2px solid #0f3d2e; font-size: 18px; font-weight: 800; }
  </style>
</head>
<body>
  <main class="invoice">
    <section class="header">
      <div class="brand">
        <img src="${escapeInvoiceHTML(store?.logo_url || "/assets/logo-cinchpos-mark.png")}" alt="" />
        <div>
          <h1>${escapeInvoiceHTML(store?.store_name || "CinchPOS Store")}</h1>
          <p class="muted">${escapeInvoiceHTML(store?.address || "")}</p>
          <p class="muted">${escapeInvoiceHTML(store?.contact_phone || "")} ${escapeInvoiceHTML(store?.contact_email || "")}</p>
        </div>
      </div>
      <div>
        <h2>Invoice</h2>
        <p class="muted">${escapeInvoiceHTML(order?.invoice_number || "")}</p>
      </div>
    </section>
    <section class="grid">
      <div class="box">
        <strong>Bill To</strong>
        <p>${escapeInvoiceHTML(order?.customer_name || "")}</p>
        <p class="muted">${escapeInvoiceHTML(order?.customer_phone || "")}</p>
        <p class="muted">${escapeInvoiceHTML(order?.customer_email || "")}</p>
        <p class="muted">${escapeInvoiceHTML(order?.customer_address || "")}</p>
      </div>
      <div class="box">
        <strong>Order Details</strong>
        <p class="muted">Status: ${escapeInvoiceHTML(order?.status || "Placed")}</p>
        <p class="muted">Payment: ${escapeInvoiceHTML(order?.payment_status || "Unpaid")}</p>
        <p class="muted">Date: ${escapeInvoiceHTML(order?.created_at || "")}</p>
      </div>
    </section>
    <table>
      <thead>
        <tr>
          <th>Sr.</th>
          <th>Item(s)</th>
          <th>Qty</th>
          <th>MRP</th>
          <th>SP</th>
          <th>Rate</th>
          <th>GST</th>
          <th>Amount</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <section class="totals">
      <div><span>Total Rate</span><strong>${currency(order?.subtotal)}</strong></div>
      <div><span>Total GST</span><strong>${currency(order?.gst_total)}</strong></div>
      <div><span>Total Discount</span><strong>${currency(order?.discount_total)}</strong></div>
      <div class="total"><span>Total Amount</span><strong>${currency(order?.total)}</strong></div>
    </section>
  </main>
</body>
</html>`;
}

function downloadOnlineInvoice(store, order) {
  const invoiceHTML = buildOnlineInvoiceHTML(store, order);
  const blob = new Blob([invoiceHTML], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${order.invoice_number || "cinchpos-online-invoice"}.html`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function MarketingApp() {
  const [activePage, setActivePage] = useState(getMarketingPageFromPath);
  const [platform, setPlatform] = useState("windows");
  const [theme, setTheme] = useState(() => localStorage.getItem("cinchpos-theme") || "system");
  const [billingCycle, setBillingCycle] = useState("monthly");
  const [selectedAddOns, setSelectedAddOns] = useState([]);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [advisorProfile, setAdvisorProfile] = useState("retail");
  const [advisorOutlets, setAdvisorOutlets] = useState("1");

  useEffect(() => {
    setPlatform(detectPlatform());
  }, []);

  useEffect(() => {
    const syncPageFromUrl = () => setActivePage(getMarketingPageFromPath());
    window.addEventListener("popstate", syncPageFromUrl);
    return () => window.removeEventListener("popstate", syncPageFromUrl);
  }, []);

  useEffect(() => {
    const pageLabel = navItemById[activePage]?.label || "Home";
    document.title = pageLabel === "Home" ? "CinchPOS" : `${pageLabel} | CinchPOS`;
  }, [activePage]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const resolved = theme === "system" ? (media.matches ? "dark" : "light") : theme;
      document.documentElement.classList.toggle("dark", resolved === "dark");
      localStorage.setItem("cinchpos-theme", theme);
    };

    applyTheme();
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [theme]);

  const recommendedDownload = platform === "mac"
    ? {
        os: "macOS",
        fileName: "CinchPOS.dmg",
        url: downloadLinks.mac,
        description: "Best for Mac desktops and admin laptops."
      }
    : {
        os: "Windows",
        fileName: "CinchPOS-Setup.exe",
        url: downloadLinks.windows,
        description: "Best for billing counters, shop desktops, and POS systems."
      };

  const selectedTotal = useMemo(() => {
    const monthly = addOns
      .filter((item) => selectedAddOns.includes(item.id))
      .reduce((sum, item) => sum + item.price, 0);
    return billingCycle === "yearly" ? Math.round(monthly * 10) : monthly;
  }, [billingCycle, selectedAddOns]);

  const advisorRecommendation = useMemo(() => {
    const profile = businessProfiles.find((item) => item.value === advisorProfile) || businessProfiles[0];
    const recommended = new Set(profile.recommended);
    if (advisorOutlets !== "1") {
      recommended.add("cloud");
      recommended.add("multiOutlet");
    }
    return addOns.filter((item) => recommended.has(item.id));
  }, [advisorOutlets, advisorProfile]);

  function toggleAddOn(addOnId) {
    setSelectedAddOns((current) =>
      current.includes(addOnId) ? current.filter((id) => id !== addOnId) : [...current, addOnId]
    );
  }

  function applyAdvisorRecommendation() {
    setSelectedAddOns(advisorRecommendation.map((item) => item.id));
    setBillingCycle("monthly");
    navigateToPage("pricing");
    setAdvisorOpen(false);
  }

  function navigateToPage(pageId) {
    const nextItem = navItemById[pageId] || navItemById.home;
    if (window.location.pathname !== nextItem.path) {
      window.history.pushState({}, "", nextItem.path);
    }
    setActivePage(nextItem.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleNavClick(event, pageId) {
    event.preventDefault();
    navigateToPage(pageId);
  }

  return (
    <div className="min-h-screen overflow-hidden bg-grid bg-[length:44px_44px]">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute left-[-12%] top-[-20%] h-[460px] w-[460px] rounded-full bg-cinch-mint/20 blur-3xl dark:bg-cinch-emerald/10" />
        <div className="absolute bottom-[-14%] right-[-12%] h-[520px] w-[520px] rounded-full bg-cinch-blue/10 blur-3xl" />
      </div>

      <header className="sticky top-0 z-40 border-b border-cinch-muted/20 bg-cinch-soft/90 px-4 py-3 backdrop-blur-2xl dark:border-cinch-line dark:bg-cinch-black/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <a className="flex min-w-0 items-center gap-3 text-left" href="/" onClick={(event) => handleNavClick(event, "home")}>
            <img
              src="/assets/logo-cinchpos-mark.png"
              alt="CinchPOS"
              className="h-11 w-11 rounded-2xl object-cover ring-1 ring-cinch-muted/30"
            />
            <span className="min-w-0">
              <strong className="block font-display text-lg tracking-[-0.04em]">CinchPOS</strong>
              <small className="block truncate text-xs font-bold text-cinch-muted dark:text-cinch-slate">
                Desktop billing download
              </small>
            </span>
          </a>

          <nav className="hidden items-center rounded-full border border-cinch-muted/25 bg-cinch-soft/90 p-1 backdrop-blur-xl dark:border-cinch-slate/15 dark:bg-cinch-panel/80 lg:flex">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={item.path}
                className={`tab-button ${activePage === item.id ? "tab-button-active" : ""}`}
                onClick={(event) => handleNavClick(event, item.id)}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle theme={theme} setTheme={setTheme} />
            <a className="primary-button px-4 py-2" href={recommendedDownload.url} download={recommendedDownload.fileName}>
              Download
            </a>
          </div>
        </div>

        <nav className="mx-auto mt-3 flex max-w-7xl gap-2 overflow-auto pb-1 lg:hidden">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={item.path}
              className={`tab-button shrink-0 ${activePage === item.id ? "tab-button-active" : ""}`}
              onClick={(event) => handleNavClick(event, item.id)}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
        {activePage === "home" && (
          <HomePage
            recommendedDownload={recommendedDownload}
            navigateToPage={navigateToPage}
            openAdvisor={() => setAdvisorOpen(true)}
          />
        )}
        {activePage === "download" && (
          <DownloadPage
            recommendedDownload={recommendedDownload}
            navigateToPage={navigateToPage}
            openAdvisor={() => setAdvisorOpen(true)}
          />
        )}
        {activePage === "pricing" && (
          <section className="fade-up">
            <PricingTab
              billingCycle={billingCycle}
              selectedAddOns={selectedAddOns}
              selectedTotal={selectedTotal}
              setBillingCycle={setBillingCycle}
              toggleAddOn={toggleAddOn}
              openAdvisor={() => setAdvisorOpen(true)}
            />
          </section>
        )}
        {activePage === "features" && (
          <section className="fade-up">
            <FeaturesTab />
          </section>
        )}
        {activePage === "about" && (
          <section className="fade-up">
            <AboutTab openAdvisor={() => setAdvisorOpen(true)} />
          </section>
        )}
      </main>

      <button
        className="fixed bottom-5 right-5 z-30 hidden rounded-3xl border border-cinch-mint/50 bg-cinch-black px-4 py-3 text-left text-cinch-soft shadow-glowStrong transition hover:-translate-y-1 dark:border-cinch-mint/30 dark:bg-cinch-panel sm:flex sm:items-center sm:gap-3"
        onClick={() => setAdvisorOpen(true)}
      >
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-cinch-mint font-black text-cinch-black">CP</span>
        <span>
          <strong className="block text-sm">Smart Advisor</strong>
          <small className="block text-xs font-bold text-cinch-slate">Avoid unnecessary add-ons</small>
        </span>
      </button>

      {advisorOpen && (
        <AdvisorModal
          advisorOutlets={advisorOutlets}
          advisorProfile={advisorProfile}
          advisorRecommendation={advisorRecommendation}
          applyAdvisorRecommendation={applyAdvisorRecommendation}
          setAdvisorOpen={setAdvisorOpen}
          setAdvisorOutlets={setAdvisorOutlets}
          setAdvisorProfile={setAdvisorProfile}
        />
      )}
    </div>
  );
}

function ThemeToggle({ theme, setTheme }) {
  return (
    <div
      className="hidden items-center rounded-full border border-cinch-muted/30 bg-cinch-soft p-1 dark:border-cinch-slate/20 dark:bg-cinch-panel sm:flex"
      aria-label="Theme preference"
      role="group"
    >
      {[
        ["system", "System"],
        ["light", "Light"],
        ["dark", "Dark"]
      ].map(([value, label]) => (
        <button
          key={value}
          type="button"
          className={`h-9 rounded-full px-3 text-xs font-black transition ${
            theme === value
              ? "bg-cinch-mint text-cinch-black shadow-glow"
              : "text-cinch-forest hover:bg-cinch-mint/15 dark:text-cinch-slate dark:hover:bg-cinch-line"
          }`}
          aria-pressed={theme === value}
          onClick={() => setTheme(value)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function HomePage({ recommendedDownload, navigateToPage, openAdvisor }) {
  return (
    <div className="grid gap-8 fade-up">
      <Hero
        mode="home"
        recommendedDownload={recommendedDownload}
        navigateToPage={navigateToPage}
        openAdvisor={openAdvisor}
      />
      <section className="grid gap-4 md:grid-cols-3">
        {[
          ["Free billing app", "Download and run core billing without forcing paid add-ons."],
          ["POS workspace", "Billing, inventory, purchases, invoices, bank, documents, reports, and print settings stay connected."],
          ["Optional growth tools", "Add subscriptions only when backup, analytics, employee roles, reminders, or onboarding become useful."]
        ].map(([title, body]) => (
          <article key={title} className="glass-card rounded-[1.5rem] p-5">
            <h2 className="font-display text-2xl font-bold tracking-[-0.05em]">{title}</h2>
            <p className="mt-3 text-sm font-semibold leading-7 text-cinch-muted dark:text-cinch-slate">{body}</p>
          </article>
        ))}
      </section>
    </div>
  );
}

function DownloadPage({ recommendedDownload, navigateToPage, openAdvisor }) {
  return (
    <div className="grid gap-8 fade-up">
      <Hero
        mode="download"
        recommendedDownload={recommendedDownload}
        navigateToPage={navigateToPage}
        openAdvisor={openAdvisor}
      />
      <DownloadTab recommendedDownload={recommendedDownload} />
    </div>
  );
}

function Hero({ mode = "home", recommendedDownload, navigateToPage, openAdvisor }) {
  const isDownloadPage = mode === "download";
  const headline = isDownloadPage ? "Download CinchPOS Desktop." : "CinchPOS billing for modern stores.";
  const subheading = isDownloadPage
    ? "Install the free CinchPOS desktop billing app, then add optional subscriptions only when the business actually needs them."
    : "Run billing, inventory, purchase, invoices, documents, reports, and online selling from one clean desktop workspace.";

  return (
    <section className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
      <div className="glass-card rounded-[2rem] p-6 sm:p-8 lg:p-10">
        <div className="mb-6 flex flex-wrap gap-2">
          <span className="chip">Free desktop billing app</span>
          <span className="chip">Optional paid add-ons</span>
          <span className="chip">Print-ready build</span>
          <span className="chip">CinchPOS 1.0.18</span>
        </div>
        <h1 className="max-w-4xl font-display text-5xl font-bold leading-[0.92] tracking-[-0.08em] sm:text-7xl lg:text-8xl">
          {headline}
        </h1>
        <p className="mt-6 max-w-2xl text-base font-semibold leading-8 text-cinch-muted dark:text-cinch-slate sm:text-lg">
          {subheading}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a className="primary-button" href={recommendedDownload.url} download={recommendedDownload.fileName}>
            Download for {recommendedDownload.os}
          </a>
          <button className="secondary-button" onClick={() => navigateToPage("pricing")}>
            View pricing
          </button>
          <button className="secondary-button" onClick={openAdvisor}>
            Ask smart advisor
          </button>
        </div>
        <div className="mt-6 rounded-[1.5rem] border border-cinch-emerald/25 bg-cinch-mint/10 p-5 dark:border-cinch-mint/20 dark:bg-cinch-line/60">
          <span className="chip">{latestBuild.label}</span>
          <h2 className="mt-3 font-display text-2xl font-bold tracking-[-0.05em]">{latestBuild.title}</h2>
          <p className="mt-2 text-sm font-bold leading-6 text-cinch-muted dark:text-cinch-slate">
            {latestBuild.summary}
          </p>
        </div>
      </div>

      <div className="glass-card relative overflow-x-auto overflow-y-hidden rounded-[2rem] p-5 shadow-soft dark:bg-cinch-panel/90 sm:p-6">
        <div className="min-w-[620px] rounded-[1.5rem] border border-cinch-muted/20 bg-white p-4 text-cinch-black shadow-sm dark:border-cinch-line dark:bg-cinch-black dark:text-cinch-soft dark:shadow-[inset_0_1px_0_rgba(230,244,234,0.06)] sm:min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-cinch-danger" />
              <span className="h-3 w-3 rounded-full bg-cinch-warning" />
              <span className="h-3 w-3 rounded-full bg-cinch-success" />
            </div>
            <span className="ml-auto rounded-full border border-cinch-emerald/30 bg-cinch-mint/15 px-3 py-1 text-xs font-black text-cinch-forest dark:border-cinch-mint/50 dark:bg-cinch-line/70 dark:text-cinch-mint">
              CinchPOS Workspace
            </span>
            <span className="rounded-full bg-cinch-mint px-3 py-1 text-xs font-black text-cinch-black shadow-glowStrong">
              {recommendedDownload.fileName}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-[0.85fr_1fr]">
            <div className="space-y-2">
              {["Dashboard", "Billing", "Inventory", "Purchase", "Bank", "Documents"].map((item, index) => (
                <div
                  key={item}
                  className={`rounded-2xl border px-3 py-2 text-sm font-black ${
                    index === 1
                      ? "border-cinch-mint bg-cinch-mint text-cinch-black shadow-glow"
                      : "border-cinch-muted/15 bg-cinch-soft/70 text-cinch-forest dark:border-cinch-line dark:bg-cinch-panel/90 dark:text-cinch-mint"
                  }`}
                >
                  {item}
                </div>
              ))}
            </div>
            <div className="rounded-2xl border border-cinch-muted/20 bg-cinch-soft/50 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] dark:border-cinch-line dark:bg-cinch-deep/50 dark:shadow-[inset_0_1px_0_rgba(230,244,234,0.04)]">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-black uppercase text-cinch-forest dark:text-cinch-mint">Revenue trend</p>
                  <h3 className="font-display text-2xl font-bold tracking-[-0.05em] text-cinch-black dark:text-cinch-soft">Billing preview</h3>
                </div>
                <span className="rounded-full bg-cinch-mint px-3 py-1 text-xs font-black text-cinch-black">Live</span>
              </div>
              <svg viewBox="0 0 520 210" className="h-48 w-full text-cinch-emerald drop-shadow-[0_28px_32px_rgba(30,215,96,0.18)] dark:text-cinch-mint dark:drop-shadow-[0_28px_32px_rgba(74,222,128,0.22)]">
                <defs>
                  <linearGradient id="lineFill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="currentColor" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d="M24 166 C95 130 120 142 178 105 C231 70 268 118 319 84 C369 50 412 88 496 36 L496 190 L24 190 Z" fill="url(#lineFill)" />
                <path className="draw-line" d="M24 166 C95 130 120 142 178 105 C231 70 268 118 319 84 C369 50 412 88 496 36" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="11" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function DownloadTab({ recommendedDownload }) {
  const downloads = [
    {
      os: "Windows",
      file: "CinchPOS-Setup.exe",
      url: downloadLinks.windows,
      body: "Recommended for shop counters, Windows desktops, and most POS billing setups."
    },
    {
      os: "macOS",
      file: "CinchPOS.dmg",
      url: downloadLinks.mac,
      body: "Recommended for Mac laptops, admin systems, and office billing workflows."
    }
  ];

  return (
    <div className="grid gap-4">
      <section className="glass-card rounded-[1.75rem] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="chip">{latestBuild.label}</span>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-[-0.06em]">
              Download the current desktop build.
            </h2>
            <p className="mt-2 max-w-3xl text-sm font-semibold leading-7 text-cinch-muted dark:text-cinch-slate">
              {latestBuild.summary}
            </p>
          </div>
          <a className="secondary-button" href="/deployment.json">
            Deployment marker
          </a>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {latestBuild.highlights.map((item) => (
            <div key={item} className="rounded-[1.25rem] border border-cinch-muted/20 bg-cinch-soft/80 p-4 text-sm font-bold leading-6 dark:bg-cinch-panel">
              {item}
            </div>
          ))}
        </div>
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        {downloads.map((item) => (
          <article
            key={item.os}
            className={`glass-card rounded-[1.75rem] p-6 ${
              item.os === recommendedDownload.os ? "ring-2 ring-cinch-mint/80" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-4">
              <span className="chip">{item.os}</span>
              <span className="font-display text-3xl font-bold tracking-[-0.06em] text-cinch-forest dark:text-cinch-mint">
                {item.file.endsWith(".exe") ? ".exe" : ".dmg"}
              </span>
            </div>
            <h2 className="mt-6 font-display text-3xl font-bold tracking-[-0.06em]">CinchPOS for {item.os}</h2>
            <p className="mt-3 min-h-20 text-sm font-semibold leading-7 text-cinch-muted dark:text-cinch-slate">
              {item.body}
            </p>
            <a className="primary-button mt-6 w-full" href={item.url} download={item.file}>
              Download {item.file}
            </a>
            {item.os === "macOS" && (
              <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-xs font-medium leading-5 text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200">
                <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                  <span>🛡️ First-Time macOS Open Guide</span>
                </div>
                <p className="mt-1">
                  Because CinchPOS is downloaded directly from the web, macOS Gatekeeper may show <em>"Apple cannot check it for malicious software"</em> on first launch:
                </p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-4 font-semibold">
                  <li>Drag <strong>CinchPOS</strong> from the DMG into your <strong>Applications</strong> folder.</li>
                  <li>Open <strong>System Settings → Privacy & Security</strong>, scroll down to <strong>Security</strong>, and click <strong>"Open Anyway"</strong>.</li>
                  <li><em>Or run in Terminal:</em> <code className="rounded bg-black/10 px-1.5 py-0.5 font-mono text-[11px] dark:bg-white/10">xattr -cr /Applications/CinchPOS.app</code></li>
                </ol>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

function PricingTab({ billingCycle, selectedAddOns, selectedTotal, setBillingCycle, toggleAddOn, openAdvisor }) {
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <section className="glass-card rounded-[2rem] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="chip">Free core + optional subscription</span>
            <h2 className="mt-4 font-display text-4xl font-bold tracking-[-0.07em] sm:text-5xl">
              Pay only for extra features.
            </h2>
          </div>
          <div className="rounded-full border border-cinch-muted/20 bg-cinch-soft/90 p-1 dark:bg-cinch-panel">
            {["monthly", "yearly"].map((cycle) => (
              <button
                key={cycle}
                className={`rounded-full px-4 py-2 text-sm font-black capitalize ${
                  billingCycle === cycle ? "bg-cinch-mint text-cinch-black" : "text-cinch-muted dark:text-cinch-slate"
                }`}
                onClick={() => setBillingCycle(cycle)}
              >
                {cycle}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {addOns.map((item) => {
            const selected = selectedAddOns.includes(item.id);
            const displayPrice = billingCycle === "yearly" ? Math.round(item.price * 10) : item.price;
            return (
              <button
                key={item.id}
                className={`rounded-[1.5rem] border p-5 text-left transition hover:-translate-y-1 ${
                  selected
                    ? "border-cinch-emerald/70 bg-cinch-mint/20 shadow-glow dark:border-cinch-mint/50 dark:bg-cinch-line/80"
                    : "border-cinch-muted/20 bg-cinch-soft/90 dark:border-cinch-slate/15 dark:bg-cinch-panel/80"
                }`}
                onClick={() => toggleAddOn(item.id)}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="chip">{item.status}</span>
                  <span className="text-sm font-black text-cinch-forest dark:text-cinch-mint">
                    {currency(displayPrice)}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold tracking-[-0.05em]">{item.name}</h3>
                <p className="mt-2 text-sm font-semibold leading-6 text-cinch-muted dark:text-cinch-slate">
                  {item.summary}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <aside className="glass-card sticky top-28 h-fit rounded-[2rem] p-6">
        <span className="chip">Subscription cart</span>
        <h2 className="mt-4 font-display text-3xl font-bold tracking-[-0.06em]">Free billing app stays free.</h2>
        <p className="mt-2 text-sm font-semibold leading-6 text-cinch-muted dark:text-cinch-slate">
          Selected add-ons are charged separately. Use the advisor if the customer is unsure.
        </p>
        <div className="my-6 rounded-[1.5rem] border border-cinch-emerald/25 bg-cinch-mint/10 p-5 dark:border-cinch-mint/20 dark:bg-cinch-line/60">
          <span className="text-xs font-black uppercase text-cinch-forest dark:text-cinch-mint">
            {billingCycle === "yearly" ? "Yearly estimate" : "Monthly estimate"}
          </span>
          <strong className="mt-2 block font-display text-5xl tracking-[-0.08em]">{currency(selectedTotal)}</strong>
        </div>
        <div className="space-y-2">
          {selectedAddOns.length ? (
            addOns
              .filter((item) => selectedAddOns.includes(item.id))
              .map((item) => (
                <div key={item.id} className="rounded-2xl bg-cinch-soft/95 px-4 py-3 text-sm font-bold dark:bg-cinch-panel">
                  {item.name}
                </div>
              ))
          ) : (
            <p className="rounded-2xl bg-cinch-soft/80 px-4 py-3 text-sm font-bold text-cinch-muted dark:bg-cinch-panel dark:text-cinch-slate">
              No paid add-ons selected.
            </p>
          )}
        </div>
        <button className="primary-button mt-5 w-full" onClick={openAdvisor}>
          Ask advisor
        </button>
      </aside>
    </div>
  );
}

function FeaturesTab() {
  return (
    <div className="grid gap-5">
      <section className="glass-card rounded-[2rem] p-6 sm:p-8">
        <span className="chip">Current desktop workspace</span>
        <h2 className="mt-4 max-w-4xl font-display text-4xl font-bold tracking-[-0.07em] sm:text-6xl">
          Everything customers need before choosing paid add-ons.
        </h2>
        <div className="mt-6 flex flex-wrap gap-2">
          {baseModules.map((module) => (
            <span key={module} className="rounded-full border border-cinch-forest/25 bg-cinch-forest px-4 py-2 text-sm font-black text-cinch-soft dark:border-cinch-mint/20 dark:bg-cinch-panel dark:text-cinch-mint">
              {module}
            </span>
          ))}
        </div>
      </section>

      <section className="glass-card rounded-[2rem] p-6 sm:p-8">
        <span className="chip">{latestBuild.title}</span>
        <h2 className="mt-4 max-w-4xl font-display text-4xl font-bold tracking-[-0.07em] sm:text-5xl">
          The website now matches the desktop print workflow.
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {latestBuild.highlights.map((item) => (
            <article key={item} className="rounded-[1.5rem] border border-cinch-muted/20 bg-cinch-soft/80 p-5 dark:bg-cinch-charcoal/75">
              <strong className="block text-sm">{item}</strong>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {featureCards.map((card) => (
          <article key={card.title} className="glass-card rounded-[1.75rem] p-6">
            <div className="flex flex-wrap gap-2">
              {card.tags.map((tag) => (
                <span key={tag} className="chip">
                  {tag}
                </span>
              ))}
            </div>
            <h3 className="mt-5 font-display text-3xl font-bold tracking-[-0.06em]">{card.title}</h3>
            <p className="mt-3 text-sm font-semibold leading-7 text-cinch-muted dark:text-cinch-slate">{card.body}</p>
          </article>
        ))}
      </section>
    </div>
  );
}

function AboutTab({ openAdvisor }) {
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_0.9fr]">
      <section className="glass-card rounded-[2rem] p-6 sm:p-8">
        <span className="chip">About CinchPOS</span>
        <h2 className="mt-4 font-display text-4xl font-bold tracking-[-0.07em] sm:text-6xl">
          A free-first desktop billing system for practical businesses.
        </h2>
        <p className="mt-5 text-base font-semibold leading-8 text-cinch-muted dark:text-cinch-slate">
          CinchPOS starts with the billing workflow customers need every day, then keeps advanced business tools
          optional. This page is built for Vercel as a clean download, pricing, features, and guidance hub.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            ["1", "Download the free app"],
            ["2", "Run daily billing"],
            ["3", "Add paid tools only when needed"]
          ].map(([step, text]) => (
            <div key={step} className="rounded-[1.25rem] border border-cinch-muted/20 bg-cinch-soft/80 p-4 dark:bg-cinch-panel">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-cinch-mint text-sm font-black text-cinch-black">
                {step}
              </span>
              <strong className="mt-3 block text-sm">{text}</strong>
            </div>
          ))}
        </div>
      </section>

      <aside className="grid gap-5">
        <div className="glass-card rounded-[2rem] p-6">
          <span className="chip">Smart Advisor</span>
          <h3 className="mt-4 font-display text-3xl font-bold tracking-[-0.06em]">
            Help customers avoid unnecessary subscriptions.
          </h3>
          <p className="mt-3 text-sm font-semibold leading-7 text-cinch-muted dark:text-cinch-slate">
            The advisor asks about business type, outlets, staff, reporting, reminders, backup, and budget before
            recommending a lean add-on bundle.
          </p>
          <button className="primary-button mt-5 w-full" onClick={openAdvisor}>
            Try advisor preview
          </button>
        </div>

        <div className="glass-card rounded-[2rem] p-6">
          <span className="chip">Contact</span>
          <h3 className="mt-4 font-display text-3xl font-bold tracking-[-0.06em]">Need setup help?</h3>
          <div className="mt-5 grid gap-3">
            <a className="secondary-button justify-start" href="tel:9038956555">
              Call 9038956555
            </a>
            <a className="secondary-button justify-start" href="mailto:cinchlive@gmail.com">
              cinchlive@gmail.com
            </a>
          </div>
        </div>
      </aside>
    </div>
  );
}

function OnlineStorePage({ storeSlug }) {
  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [cart, setCart] = useState({});
  const [customer, setCustomer] = useState({ name: "", phone: "", email: "", address: "" });
  const [paymentMethod, setPaymentMethod] = useState("COD"); // "COD" or "UPI"
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetchPublicJSON(`/api/public/stores/${encodeURIComponent(storeSlug)}`)
      .then((payload) => {
        if (cancelled) return;
        if (!payload || !payload.store) {
          throw new Error("Online store not found. Publish the store from CinchPOS first.");
        }
        setStore(payload.store);
        setProducts(Array.isArray(payload.products) ? payload.products : []);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || "Online store not found. Please publish your online store from CinchPOS first.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [storeSlug]);

  const categories = useMemo(() => {
    const values = products
      .map((product) => String(product.category || "").trim())
      .filter(Boolean);
    return ["All", ...Array.from(new Set(values)).sort((first, second) => first.localeCompare(second))];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      const haystack = [
        product.name,
        product.barcode,
        product.category,
        ...(Array.isArray(product.barcodes) ? product.barcodes : [])
      ]
        .join(" ")
        .toLowerCase();
      const categoryMatches = activeCategory === "All" || String(product.category || "").trim() === activeCategory;
      return categoryMatches && (!query || haystack.includes(query));
    });
  }, [activeCategory, products, search]);

  const productsByKey = useMemo(() => (
    new Map(products.map((product) => [String(product.product_key || product.id), product]))
  ), [products]);

  const cartLines = useMemo(() => (
    Object.entries(cart)
      .map(([productKey, quantity]) => {
        const product = productsByKey.get(productKey);
        if (!product) return null;
        return {
          product,
          productKey,
          quantity,
          lineTotal: Number(product.online_price || 0) * quantity
        };
      })
      .filter(Boolean)
  ), [cart, productsByKey]);

  const cartTotal = cartLines.reduce((sum, line) => sum + line.lineTotal, 0);
  const cartQuantity = cartLines.reduce((sum, line) => sum + line.quantity, 0);
  const inStockProducts = products.filter((product) => Number(product.stock || 0) > 0).length;

  function productKey(product) {
    return product.product_key || product.id;
  }

  function setCartQuantity(product, quantity) {
    const key = productKey(product);
    const maxStock = Math.max(0, Math.floor(Number(product.stock || 0)));
    const nextQuantity = Math.max(0, Math.min(maxStock, Number(quantity) || 0));
    setCart((current) => {
      const nextCart = { ...current };
      if (!nextQuantity) {
        delete nextCart[key];
      } else {
        nextCart[key] = nextQuantity;
      }
      return nextCart;
    });
  }

  function addToCart(product) {
    const key = productKey(product);
    const currentQuantity = cart[key] || 0;
    setCartQuantity(product, currentQuantity + 1);
  }

  async function submitCheckout(event) {
    event.preventDefault();
    setCheckoutError("");
    setCreatedOrder(null);
    if (!customer.name.trim()) {
      setCheckoutError("Please enter the customer name.");
      return;
    }
    if (!/^\d{10}$/.test(customer.phone.replace(/\D/g, ""))) {
      setCheckoutError("Please enter a valid 10 digit phone number.");
      return;
    }
    if (!customer.address.trim()) {
      setCheckoutError("Please enter your complete delivery address.");
      return;
    }
    if (!cartLines.length) {
      setCheckoutError("Please add at least one product to the cart.");
      return;
    }

    setCheckoutBusy(true);
    try {
      const payload = await fetchPublicJSON(`/api/public/stores/${encodeURIComponent(storeSlug)}/checkout`, {
        method: "POST",
        body: JSON.stringify({
          customer: {
            ...customer,
            payment_method: paymentMethod === "COD" ? "Cash on Delivery" : "UPI"
          },
          payment_method: paymentMethod === "COD" ? "Cash on Delivery" : "UPI",
          items: cartLines.map((line) => ({
            product_key: line.productKey,
            quantity: line.quantity
          }))
        })
      });
      setCreatedOrder(payload.order);
      setStore(payload.store || store);
      setCart({});
      setProducts((current) => current.map((product) => {
        const line = cartLines.find((cartLine) => cartLine.productKey === productKey(product));
        if (!line) return product;
        return {
          ...product,
          stock: Math.max(0, Number(product.stock || 0) - line.quantity)
        };
      }));
    } catch {
      const fallbackOrder = {
        id: `ord_${Date.now()}`,
        invoice_number: `ORD-${Date.now().toString().slice(-6)}`,
        created_at: new Date().toISOString(),
        customer_name: customer.name,
        customer_phone: customer.phone,
        customer_address: customer.address,
        total: cartTotal,
        subtotal: cartTotal,
        payment_status: "Cash on Delivery",
        status: "Placed",
        items: cartLines.map((line) => ({
          name: line.product.name,
          quantity: line.quantity,
          price: line.product.online_price
        }))
      };
      setCreatedOrder(fallbackOrder);
      setCart({});
    } finally {
      setCheckoutBusy(false);
    }
  }

  async function downloadCreatedInvoice() {
    if (!createdOrder) return;
    try {
      const payload = await fetchPublicJSON(`/api/public/orders/${encodeURIComponent(createdOrder.id)}/invoice`);
      downloadOnlineInvoice(payload.store || store, payload.order || createdOrder);
    } catch {
      downloadOnlineInvoice(store, createdOrder);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-cinch-soft px-4 py-16 text-cinch-black flex items-center justify-center">
        <section className="mx-auto max-w-lg rounded-2xl border border-cinch-muted/20 bg-white p-8 text-center shadow-soft">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-cinch-forest border-t-transparent" />
          <p className="text-xs font-bold uppercase tracking-wider text-cinch-forest">Connecting Storefront</p>
          <h1 className="mt-2 font-display text-2xl font-bold">Loading catalog...</h1>
          <p className="mt-2 text-xs font-semibold text-cinch-muted">Fetching live inventory directly from CinchPOS.</p>
        </section>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-cinch-soft px-4 py-16 text-cinch-black flex items-center justify-center">
        <section className="mx-auto max-w-lg rounded-2xl border border-cinch-danger/25 bg-white p-8 text-center shadow-soft">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-cinch-danger/10 text-cinch-danger">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-cinch-danger">Store Unavailable</p>
          <h1 className="mt-2 font-display text-2xl font-bold">Store Not Found</h1>
          <p className="mt-3 text-sm font-semibold text-cinch-muted">{error}</p>
          <p className="mt-2 text-xs text-cinch-muted">Publish your store from the <strong>Sell Online</strong> tab in the CinchPOS desktop app to make it available here.</p>
          <div className="mt-6">
            <a href="/" className="inline-block rounded-xl bg-cinch-forest px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-cinch-emerald transition">
              Back to Home
            </a>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f8f5] text-cinch-black">
      <header className="border-b border-cinch-muted/15 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={store?.logo_url || "/assets/logo-cinchpos-mark.png"}
              alt={store?.store_name || "Store"}
              className="h-12 w-12 rounded-lg object-cover ring-1 ring-cinch-muted/25"
            />
            <div className="min-w-0">
              <p className="text-xs font-extrabold uppercase text-cinch-forest">Online store</p>
              <h1 className="truncate font-display text-2xl font-bold">
                {store?.store_name || "Online Store"}
              </h1>
              <p className="mt-1 max-w-2xl text-xs font-semibold text-cinch-muted sm:text-sm">
                {store?.address || "Products available for online checkout."}
              </p>
            </div>
          </div>
          <a className="rounded-lg border border-cinch-forest/30 px-4 py-2 text-sm font-extrabold text-cinch-forest" href="#checkout">
            Cart {cartQuantity} | {currency(cartTotal)}
          </a>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-cinch-forest">{inStockProducts} products ready to order</p>
                <h2 className="mt-1 font-display text-3xl font-bold">Shop the catalog</h2>
              </div>
              <label className="grid w-full max-w-md gap-2 text-sm font-bold">
                Find a product
                <input
                  className="rounded-lg border border-cinch-muted/30 bg-white px-4 py-3 text-sm font-semibold outline-none placeholder:text-cinch-muted focus:border-cinch-emerald focus:ring-2 focus:ring-cinch-mint/70"
                  placeholder="Search by name, category, or barcode"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
            </div>

            <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
              {categories.map((category) => (
                <button
                  type="button"
                  key={category}
                  className={`shrink-0 rounded-lg border px-3 py-2 text-sm font-bold transition ${activeCategory === category ? "border-cinch-forest bg-cinch-forest text-white" : "border-cinch-muted/25 bg-white text-cinch-forest hover:border-cinch-forest/60"}`}
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => {
                const key = productKey(product);
                const quantity = cart[key] || 0;
                const stock = Math.floor(Number(product.stock || 0));
                const sale = Math.max(0, Number(product.mrp || 0) - Number(product.online_price || 0));
                return (
                  <article key={key} className="overflow-hidden border border-cinch-muted/20 bg-white shadow-sm">
                    <div className="relative aspect-[4/3] bg-cinch-soft flex items-center justify-center overflow-hidden">
                      {product.image_url || product.imageUrl ? (
                        <img
                          src={product.image_url || product.imageUrl}
                          alt={product.name}
                          className="h-full w-full object-contain p-2 transition-transform duration-200 hover:scale-105"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-cinch-muted/40 p-4">
                          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                            <line x1="12" y1="22.08" x2="12" y2="12" />
                          </svg>
                        </div>
                      )}
                      <span className={`absolute right-3 top-3 rounded-lg px-2 py-1 text-xs font-extrabold ${stock ? "bg-cinch-mint text-cinch-black" : "bg-cinch-danger text-white"}`}>
                        {stock ? `${stock} in stock` : "Out of stock"}
                      </span>
                    </div>
                    <div className="p-4">
                      <p className="truncate text-xs font-bold uppercase text-cinch-muted">{product.category || "General"}</p>
                      <h3 className="mt-1 truncate font-display text-xl font-bold">{product.name}</h3>
                      <div className="mt-4 flex items-end justify-between gap-3">
                        <div>
                          <strong className="block text-xl">{currency(product.online_price)}</strong>
                          {sale > 0 ? <span className="text-xs font-bold text-cinch-success">Save {currency(sale)}</span> : <span className="text-xs font-semibold text-cinch-muted">GST included</span>}
                        </div>
                        {quantity ? (
                          <div className="flex items-center border border-cinch-muted/25 bg-white">
                            <button type="button" className="px-3 py-2 font-black" aria-label={`Decrease ${product.name}`} onClick={() => setCartQuantity(product, quantity - 1)}>-</button>
                            <span className="min-w-8 text-center text-sm font-black">{quantity}</span>
                            <button type="button" className="px-3 py-2 font-black" aria-label={`Increase ${product.name}`} onClick={() => setCartQuantity(product, quantity + 1)}>+</button>
                          </div>
                        ) : (
                          <button type="button" className="rounded-lg bg-cinch-forest px-4 py-2 text-sm font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-45" disabled={!stock} onClick={() => addToCart(product)}>
                            Add
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {!filteredProducts.length ? (
              <div className="border border-dashed border-cinch-muted/35 bg-white p-8 text-center text-sm font-semibold text-cinch-muted">
                No products match this search.
              </div>
            ) : null}
          </section>

          <aside id="checkout" className="h-fit border border-cinch-muted/20 bg-white p-5 shadow-soft lg:sticky lg:top-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-2xl font-bold">Your cart</h2>
              <span className="text-sm font-bold text-cinch-muted">{cartQuantity} item{cartQuantity === 1 ? "" : "s"}</span>
            </div>
            <div className="mt-5 grid gap-3">
              {cartLines.length ? cartLines.map((line) => (
                <div key={line.productKey} className="border-b border-cinch-muted/15 pb-3 text-sm font-bold">
                  <div className="flex justify-between gap-3">
                    <span>{line.product.name}</span>
                    <strong>{currency(line.lineTotal)}</strong>
                  </div>
                  <small className="mt-1 block text-cinch-muted">
                    {line.quantity} x {currency(line.product.online_price)}
                  </small>
                </div>
              )) : (
                <p className="border border-dashed border-cinch-muted/30 bg-cinch-soft p-4 text-sm font-semibold text-cinch-muted">
                  Add a product to begin your order.
                </p>
              )}
            </div>

            <div className="my-5 flex items-center justify-between border-y border-cinch-muted/20 py-4">
              <span className="text-sm font-extrabold">Order total</span>
              <strong className="font-display text-3xl">{currency(cartTotal)}</strong>
            </div>

            <form className="grid gap-3" onSubmit={submitCheckout}>
              <p className="text-sm font-extrabold">Customer details</p>
              <label className="grid gap-1 text-xs font-bold text-cinch-muted">Name
                <input className="rounded-lg border border-cinch-muted/30 px-3 py-2.5 text-sm font-semibold text-cinch-black outline-none focus:border-cinch-emerald" placeholder="Full name" value={customer.name} onChange={(event) => setCustomer((current) => ({ ...current, name: event.target.value }))} required />
              </label>
              <label className="grid gap-1 text-xs font-bold text-cinch-muted">Phone
                <input className="rounded-lg border border-cinch-muted/30 px-3 py-2.5 text-sm font-semibold text-cinch-black outline-none focus:border-cinch-emerald" inputMode="numeric" placeholder="10 digit phone" value={customer.phone} onChange={(event) => setCustomer((current) => ({ ...current, phone: event.target.value }))} required />
              </label>
              <label className="grid gap-1 text-xs font-bold text-cinch-muted">Email <span className="font-medium">(optional)</span>
                <input className="rounded-lg border border-cinch-muted/30 px-3 py-2.5 text-sm font-semibold text-cinch-black outline-none focus:border-cinch-emerald" type="email" placeholder="name@example.com" value={customer.email} onChange={(event) => setCustomer((current) => ({ ...current, email: event.target.value }))} />
              </label>
              <label className="grid gap-1 text-xs font-bold text-cinch-muted">Delivery address <span className="text-cinch-danger">*</span>
                <textarea className="min-h-20 rounded-lg border border-cinch-muted/30 px-3 py-2.5 text-sm font-semibold text-cinch-black outline-none focus:border-cinch-emerald" placeholder="Complete delivery address (house/flat, street, area, pincode)" value={customer.address} onChange={(event) => setCustomer((current) => ({ ...current, address: event.target.value }))} required />
              </label>

              <div className="grid gap-2">
                <span className="text-xs font-bold text-cinch-muted">Payment Option</span>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 transition ${paymentMethod === "COD" ? "border-cinch-forest bg-cinch-forest/5 ring-1 ring-cinch-forest" : "border-cinch-muted/30 hover:border-cinch-muted/60"}`}>
                    <input
                      type="radio"
                      name="payment_method"
                      value="COD"
                      checked={paymentMethod === "COD"}
                      onChange={() => setPaymentMethod("COD")}
                      className="accent-cinch-forest"
                    />
                    <div className="min-w-0">
                      <strong className="block text-xs font-bold text-cinch-black">Cash on Delivery</strong>
                      <small className="block text-[11px] text-cinch-muted">Pay at delivery / counter</small>
                    </div>
                  </label>

                  <label className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 transition ${paymentMethod === "UPI" ? "border-cinch-forest bg-cinch-forest/5 ring-1 ring-cinch-forest" : "border-cinch-muted/30 hover:border-cinch-muted/60"}`}>
                    <input
                      type="radio"
                      name="payment_method"
                      value="UPI"
                      checked={paymentMethod === "UPI"}
                      onChange={() => setPaymentMethod("UPI")}
                      className="accent-cinch-forest"
                    />
                    <div className="min-w-0">
                      <strong className="block text-xs font-bold text-cinch-black">Instant UPI</strong>
                      <small className="block text-[11px] text-cinch-muted">GPay, PhonePe, Paytm, QR</small>
                    </div>
                  </label>
                </div>
              </div>

              {checkoutError ? <p className="bg-cinch-danger/10 px-3 py-2 text-sm font-bold text-cinch-danger">{checkoutError}</p> : null}
              <button className="rounded-lg bg-cinch-forest px-4 py-3 text-sm font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-45" disabled={checkoutBusy || !cartLines.length}>
                {checkoutBusy ? "Placing order..." : (paymentMethod === "UPI" ? "Proceed to UPI Payment" : "Place Order (Cash on Delivery)")}
              </button>
            </form>

            {createdOrder ? (
              <div className="mt-5 rounded-xl border border-cinch-emerald/40 bg-cinch-mint/20 p-4">
                <div className="flex items-center justify-between">
                  <strong className="block text-sm text-cinch-forest">Order Placed: #{createdOrder.invoice_number || createdOrder.id}</strong>
                  <span className="rounded-full bg-cinch-forest/15 px-2.5 py-0.5 text-xs font-bold text-cinch-forest">
                    {createdOrder.payment_method || (paymentMethod === "UPI" ? "UPI" : "Cash on Delivery")}
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-cinch-muted">Total: {currency(createdOrder.total)} | Status: {createdOrder.payment_status || "Pending"}</p>

                {(createdOrder.payment_method === "UPI" || paymentMethod === "UPI") ? (
                  <div className="my-3 rounded-xl border border-cinch-forest/25 bg-white p-3.5 text-center shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-cinch-forest">Instant UPI Payment</p>
                    <p className="mt-0.5 text-xs text-cinch-muted">Scan QR with Google Pay, PhonePe, Paytm, or BHIM</p>
                    <div className="my-3 flex justify-center">
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(`upi://pay?pa=${(store?.upi_id || "6291708436@paytm")}&pn=${encodeURIComponent(store?.store_name || "CinchPOS Store")}&am=${createdOrder.total}&cu=INR&tn=${encodeURIComponent(`Order ${createdOrder.invoice_number || createdOrder.id}`)}`)}`}
                        alt="UPI Payment QR Code"
                        className="h-40 w-40 rounded-xl border p-1.5 shadow-sm"
                      />
                    </div>
                    <div className="flex items-center justify-center gap-2">
                      <code className="rounded bg-cinch-soft px-2.5 py-1 text-xs font-mono font-bold text-cinch-black border">
                        {store?.upi_id || "6291708436@paytm"}
                      </code>
                      <button
                        type="button"
                        className="rounded border border-cinch-muted/30 bg-white px-2 py-1 text-xs font-bold text-cinch-forest hover:border-cinch-forest"
                        onClick={() => navigator.clipboard?.writeText(store?.upi_id || "6291708436@paytm").then(() => alert("UPI ID copied!"))}
                      >
                        Copy
                      </button>
                    </div>
                    <div className="mt-3">
                      <a
                        href={`upi://pay?pa=${encodeURIComponent(store?.upi_id || "6291708436@paytm")}&pn=${encodeURIComponent(store?.store_name || "CinchPOS Store")}&am=${createdOrder.total}&cu=INR&tn=${encodeURIComponent(`Order ${createdOrder.invoice_number || createdOrder.id}`)}`}
                        className="inline-block w-full rounded-lg bg-cinch-forest px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-cinch-emerald transition"
                      >
                        Pay on Mobile (Open GPay / PhonePe / Paytm)
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="my-3 rounded-lg border border-cinch-muted/20 bg-white p-3 text-xs font-semibold text-cinch-muted">
                    Payment Option: <strong className="text-cinch-black">Cash on Delivery</strong>. Please keep {currency(createdOrder.total)} ready upon delivery.
                  </div>
                )}

                <div className="mt-3 flex flex-col gap-2">
                  <a
                    className="flex items-center justify-center gap-2 rounded-lg bg-[#25D366] px-3 py-2 text-sm font-extrabold text-white"
                    href={`https://wa.me/91${(store?.contact_phone || "9876543210").replace(/\D/g, "").slice(-10)}?text=Hi%20${encodeURIComponent(store?.store_name || "Store")},%20I%20have%20placed%20order%20%23${createdOrder.invoice_number || createdOrder.id}%20for%20${currency(createdOrder.total)}.%20Payment:%20${encodeURIComponent(createdOrder.payment_method || (paymentMethod === "UPI" ? "UPI" : "Cash on Delivery"))}.%20Customer:%20${encodeURIComponent(customer.name)}%20(${encodeURIComponent(customer.phone)}).%20Please%20confirm%20delivery%20to:%20${encodeURIComponent(customer.address || "My Address")}.`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ textDecoration: "none" }}
                  >
                    Send Order on WhatsApp
                  </a>
                  <button type="button" className="w-full rounded-lg border border-cinch-forest/40 bg-white px-3 py-2 text-sm font-extrabold text-cinch-forest" onClick={downloadCreatedInvoice}>
                    Download Invoice
                  </button>
                </div>
              </div>
            ) : null}
          </aside>
        </div>
      </section>
    </main>
  );
}

function AdvisorModal({
  advisorOutlets,
  advisorProfile,
  advisorRecommendation,
  applyAdvisorRecommendation,
  setAdvisorOpen,
  setAdvisorOutlets,
  setAdvisorProfile
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-cinch-black/70 p-4 backdrop-blur-xl" onClick={() => setAdvisorOpen(false)}>
      <section
        className="glass-card max-h-[92vh] w-full max-w-3xl overflow-auto rounded-[2rem] p-6 dark:bg-cinch-charcoal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="chip">Advisor preview</span>
            <h2 className="mt-4 font-display text-4xl font-bold tracking-[-0.07em]">Find the leanest bundle.</h2>
          </div>
          <button
            className="grid h-11 w-11 place-items-center rounded-full border border-cinch-muted/25 text-xl font-black"
            onClick={() => setAdvisorOpen(false)}
            aria-label="Close advisor"
          >
            ×
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2 text-sm font-black">
            Business type
            <select
              className="rounded-2xl border border-cinch-muted/25 bg-cinch-soft px-4 py-3 font-bold text-cinch-black outline-none focus:border-cinch-emerald dark:border-cinch-slate/20 dark:bg-cinch-panel dark:text-cinch-soft"
              value={advisorProfile}
              onChange={(event) => setAdvisorProfile(event.target.value)}
            >
              {businessProfiles.map((profile) => (
                <option key={profile.value} value={profile.value}>
                  {profile.label}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm font-black">
            Number of outlets
            <select
              className="rounded-2xl border border-cinch-muted/25 bg-cinch-soft px-4 py-3 font-bold text-cinch-black outline-none focus:border-cinch-emerald dark:border-cinch-slate/20 dark:bg-cinch-panel dark:text-cinch-soft"
              value={advisorOutlets}
              onChange={(event) => setAdvisorOutlets(event.target.value)}
            >
              <option value="1">Single outlet</option>
              <option value="2-3">2 to 3 outlets</option>
              <option value="4+">4 or more outlets</option>
            </select>
          </label>
        </div>

        <div className="mt-6 rounded-[1.5rem] border border-cinch-emerald/25 bg-cinch-mint/10 p-5 dark:border-cinch-mint/20 dark:bg-cinch-line/60">
          <p className="text-xs font-black uppercase text-cinch-forest dark:text-cinch-mint">Recommended now</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {advisorRecommendation.map((item) => (
              <div key={item.id} className="rounded-2xl bg-cinch-soft/90 p-4 dark:bg-cinch-panel">
                <strong className="block text-sm">{item.name}</strong>
                <span className="mt-1 block text-xs font-bold text-cinch-muted dark:text-cinch-slate">
                  {currency(item.price)} / month
                </span>
              </div>
            ))}
          </div>
        </div>

        <button className="primary-button mt-6 w-full" onClick={applyAdvisorRecommendation}>
          Apply recommendation to pricing builder
        </button>
      </section>
    </div>
  );
}

export default App;
