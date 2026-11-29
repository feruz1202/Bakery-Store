// Empty = same origin (the Vite dev/preview proxy forwards /api to the backend).
// Production builds set VITE_API_URL to the Render URL via .env.production.
export const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "")

const TOKEN_KEY = "token"

export const tokenStore = {
  get: () => {
    try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
  },
  set: (t) => {
    try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY) } catch { /* ignore */ }
  },
}

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message)
    this.status = status
    this.details = details
  }
}

// Listeners notified when the server says our session is no longer valid
const unauthorizedListeners = new Set()
export const onUnauthorized = (fn) => {
  unauthorizedListeners.add(fn)
  return () => unauthorizedListeners.delete(fn)
}

/**
 * Small fetch wrapper: JSON in/out, bearer token, timeouts, typed errors.
 */
export async function api(path, { method = "GET", body, params, signal, raw = false, timeout = 20000 } = {}) {
  const url = new URL(`${API_URL}/api${path}`, window.location.origin)
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v)
    }
  }
  const headers = { Accept: "application/json" }
  const token = tokenStore.get()
  if (token) headers.Authorization = `Bearer ${token}`
  const isForm = typeof FormData !== "undefined" && body instanceof FormData
  if (body && !isForm) headers["Content-Type"] = "application/json"

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(new DOMException("Request timed out", "TimeoutError")), timeout)
  signal?.addEventListener("abort", () => ctrl.abort(signal.reason))

  let res
  try {
    res = await fetch(url, { method, headers, body: isForm ? body : body ? JSON.stringify(body) : undefined, signal: ctrl.signal })
  } catch (err) {
    if (err?.name === "AbortError" && signal?.aborted) throw err
    throw new ApiError(0, err?.name === "TimeoutError" || ctrl.signal.reason?.name === "TimeoutError"
      ? "The server is taking too long to respond. Please try again."
      : "Can't reach the server. Check your connection and try again.")
  } finally {
    clearTimeout(timer)
  }

  if (raw) {
    if (!res.ok) throw new ApiError(res.status, "Download failed")
    return res
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && token) unauthorizedListeners.forEach((fn) => fn())
    throw new ApiError(res.status, data?.message || `Request failed (${res.status})`, data?.details)
  }
  return data
}

/** Download a file from an authenticated endpoint (e.g. CSV export) */
export async function download(path, params, filename) {
  const res = await api(path, { params, raw: true, timeout: 60000 })
  const blob = await res.blob()
  const a = document.createElement("a")
  a.href = URL.createObjectURL(blob)
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/** Resolve product image paths: absolute URLs pass through, "./x.jpg" → "/x.jpg" */
export const imageUrl = (src) => {
  if (!src) return "/bread.jpg"
  if (/^https?:\/\//.test(src)) return src
  return "/" + src.replace(/^\.?\//, "")
}
