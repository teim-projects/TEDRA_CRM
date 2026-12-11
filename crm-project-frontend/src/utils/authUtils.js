/**
 * JWT Authentication Helpers for TEDRA CRM
 * Validates token expiration and safely clears stale credentials.
 */

const PROFILE_CACHE_TTL_MS = 15000;
let profileInFlight = new Map();
let profileCache = { key: null, data: null, expiresAt: 0 };

export function resetProfileFetchCache() {
  profileInFlight.clear();
  profileCache = { key: null, data: null, expiresAt: 0 };
}

export function clearAuthSession() {
  const hadAuth = !!(
    localStorage.getItem("access") ||
    localStorage.getItem("token") ||
    localStorage.getItem("refresh") ||
    localStorage.getItem("crm_user_info")
  );
  localStorage.removeItem("access");
  localStorage.removeItem("token");
  localStorage.removeItem("refresh");
  localStorage.removeItem("crm_user_info");
  resetProfileFetchCache();

  if (hadAuth && typeof window !== "undefined") {
    window.dispatchEvent(new Event("authChange"));
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("authChange", () => {
    resetProfileFetchCache();
  });
}

export function getTokenPayload(explicitToken = null) {
  const token = explicitToken || localStorage.getItem("access") || localStorage.getItem("token");
  if (!token) return null;

  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export function getValidAccessToken() {
  const token = localStorage.getItem("access") || localStorage.getItem("token");
  if (!token) return null;

  try {
    const payload = getTokenPayload(token);
    if (!payload) {
      clearAuthSession();
      return null;
    }

    // Check expiration (exp is in seconds)
    if (payload.exp && Date.now() >= payload.exp * 1000) {
      clearAuthSession();
      return null;
    }

    return token;
  } catch {
    clearAuthSession();
    return null;
  }
}

export function isUserLoggedIn() {
  return !!getValidAccessToken();
}

/**
 * Deduplicates concurrent /auth/me/ and /api/customer/me/ fetches across hooks and components,
 * sharing one in-flight request and short-lived cache per active access token.
 */
export async function fetchUserProfileDeduped(baseApi, { forceRefresh = false } = {}) {
  const token = getValidAccessToken();
  if (!token) {
    resetProfileFetchCache();
    throw new Error("No valid access token");
  }

  const normalizedBase = (baseApi || "").replace(/\/$/, "");
  const payload = getTokenPayload(token);
  const endpoint =
    payload?.user_type === "customer"
      ? `${normalizedBase}/api/customer/me/`
      : `${normalizedBase}/auth/me/`;
  const cacheKey = `${endpoint}|${token}`;

  const now = Date.now();
  if (!forceRefresh && profileCache.key === cacheKey && profileCache.data && profileCache.expiresAt > now) {
    return profileCache.data;
  }

  if (!forceRefresh && profileInFlight.has(cacheKey)) {
    return profileInFlight.get(cacheKey);
  }

  const promise = (async () => {
    const res = await fetch(endpoint, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
    if (res.status === 401) {
      clearAuthSession();
      const err = new Error("Unauthorized");
      err.status = 401;
      throw err;
    }
    if (!res.ok) {
      const err = new Error(`Failed to fetch user (${res.status})`);
      err.status = res.status;
      throw err;
    }
    const data = await res.json();
    profileCache = {
      key: cacheKey,
      data,
      expiresAt: Date.now() + PROFILE_CACHE_TTL_MS,
    };
    try {
      localStorage.setItem("crm_user_info", JSON.stringify(data));
    } catch {
      // ignore storage quota errors
    }
    return data;
  })().finally(() => {
    profileInFlight.delete(cacheKey);
  });

  profileInFlight.set(cacheKey, promise);
  return promise;
}

export default {
  getTokenPayload,
  getValidAccessToken,
  clearAuthSession,
  isUserLoggedIn,
  fetchUserProfileDeduped,
  resetProfileFetchCache,
};

