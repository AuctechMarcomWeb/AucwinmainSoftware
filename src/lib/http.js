/**
/**
 * AucWin CRM — HTTP client
 *
 * Multi-tenant: every request carries  x-workspace-id: <subdomain>
 * so the backend knows which company's database to use.
 *
 * Workspace subdomain is resolved in this priority:
 *   1. URL subdomain  — aucwin-crm.localhost:5173  → "aucwin-crm"
 *   2. localStorage   — set by AutoLogin or manual setWorkspace()
 */

export const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "") || "http://localhost:5000";

// ── Storage keys ──────────────────────────────────────────────────────────────
const TOKEN_KEY     = "aucwin.token";
const WORKSPACE_KEY = "aucwin.workspace"; // subdomain, e.g. "acme-crm"

const tokenListeners     = new Set();
const workspaceListeners = new Set();

// ── Token helpers ─────────────────────────────────────────────────────────────
export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function setToken(token) {
  try { token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY); } catch {}
  tokenListeners.forEach((fn) => fn(token));
}
export function onTokenChange(fn) { tokenListeners.add(fn); return () => tokenListeners.delete(fn); }

// ── Workspace helpers ─────────────────────────────────────────────────────────

/** Extract subdomain from current URL — e.g. aucwin-crm.localhost → "aucwin-crm" */
function subdomainFromUrl() {
  try {
    const host = window.location.hostname; // e.g. "aucwin-crm.localhost"
    if (!host.includes(".")) return "";    // plain "localhost" — no subdomain
    const sub = host.split(".")[0];
    // Ignore common non-workspace subdomains
    if (["www", "app", "admin", "localhost"].includes(sub)) return "";
    return sub;
  } catch { return ""; }
}

export function getWorkspace() {
  // URL subdomain takes priority over localStorage
  return subdomainFromUrl() || (localStorage.getItem(WORKSPACE_KEY) ?? "");
}
export function setWorkspace(subdomain) {
  try { subdomain ? localStorage.setItem(WORKSPACE_KEY, subdomain) : localStorage.removeItem(WORKSPACE_KEY); } catch {}
  workspaceListeners.forEach((fn) => fn(subdomain));
}
export function onWorkspaceChange(fn) { workspaceListeners.add(fn); return () => workspaceListeners.delete(fn); }

// ── Error class ───────────────────────────────────────────────────────────────
export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code   = code;
  }
}

// ── Core request ─────────────────────────────────────────────────────────────
/**
 * request("GET", "/api/leads", { query, body }) → parsed JSON
 * Throws ApiError on non-2xx.
 */
export async function request(method, path, { query, body, form } = {}) {
  let url = API_URL + path;
  if (query) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(query))
      if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
    const s = qs.toString();
    if (s) url += (url.includes("?") ? "&" : "?") + s;
  }

  const headers = {};
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  // ── Multi-tenant: send workspace subdomain ────────────────────────────────
  const workspace = getWorkspace();
  if (workspace) headers["x-workspace-id"] = workspace;

  if (body !== undefined && !form) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: form ? form : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Check your internet connection.", 0, "network");
  }

  let data = null;
  const text = await res.text();
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }

  if (!res.ok) {
    // Backend now wraps errors in { statusCode, success, message }
    const msg = (data && (data.message || data.error)) || `Request failed (${res.status})`;
    // Session expired → sign out everywhere (but NOT on /api/auth/login itself)
    if (res.status === 401 && token && path !== "/api/auth/login") setToken(null);
    throw new ApiError(msg, res.status, data && (data.code || data.reason));
  }

  // Backend wraps success in { statusCode, success, data, message }
  // Unwrap transparently so callers stay unchanged
  if (data && typeof data === "object" && "success" in data && "data" in data) {
    return data.data ?? data;
  }
  return data;
}

// ── Shorthand methods ─────────────────────────────────────────────────────────
export const http = {
  get:    (path, query)       => request("GET",    path, { query }),
  post:   (path, body)        => request("POST",   path, { body: body ?? {} }),
  patch:  (path, body)        => request("PATCH",  path, { body: body ?? {} }),
  put:    (path, body)        => request("PUT",    path, { body: body ?? {} }),
  del:    (path, body)        => request("DELETE", path, body !== undefined ? { body } : {}),
  upload: (path, form, query) => request("POST",   path, { form, query }),
};

// ── Error helper ──────────────────────────────────────────────────────────────
export function errMsg(e) {
  if (!e)              return "Unknown error";
  if (typeof e === "string") return e;
  if (e.status === 403 && !e.message) return "You do not have permission to do that.";
  return e.message || "Something went wrong";
}
