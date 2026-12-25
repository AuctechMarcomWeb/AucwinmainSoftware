import { createContext, useContext, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getToken, setToken, onTokenChange } from "./http";
import { getMe, login, impersonate } from "./api";

const AuthContext = createContext(null);

// While "logging in as" someone, we stash the original super-admin session here
// so a "switch back" control (and a page reload) can restore it.
const IMP_KEY = "harbour.impersonator";
const readImpersonator = () => {
  try {
    return JSON.parse(localStorage.getItem(IMP_KEY) || "null");
  } catch {
    return null;
  }
};
const writeImpersonator = (v) => {
  try {
    v
      ? localStorage.setItem(IMP_KEY, JSON.stringify(v))
      : localStorage.removeItem(IMP_KEY);
  } catch {
    /* storage unavailable */
  }
};

/**
 * Keeps the signed-in user. `session` is truthy while a login token exists
 * (same name as before so the rest of the app is unchanged).
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    const token = getToken();
    console.log('🔐 AuthProvider initial state:', { hasToken: !!token });
    return token ? { token } : null;
  });
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  // The original super admin's profile while impersonating, else null.
  const [impersonating, setImpersonating] = useState(
    () => readImpersonator()?.profile ?? null,
  );
  const qc = useQueryClient();
  // Drop every cached query so the new identity loads fresh data instead of
  // briefly showing the previous user's leads/reports until a manual refresh.
  const resetCache = () => {
    try {
      qc.clear();
    } catch {
      /* ignore */
    }
  };

  async function loadProfile() {
    console.log('📡 Loading profile from /api/auth/me...');
    try {
      const user = await getMe();
      console.log('✅ Profile loaded:', user.email, user.role);
      setProfile(user);
    } catch (e) {
      console.error('❌ Profile load failed:', e.message, e.status);
      if (e.status === 403 && e.code === "inactive")
        setProfile((p) =>
          p ? { ...p, is_active: false } : { is_active: false },
        );
      else if (e.status === 401) {
        console.error('❌ Unauthorized - clearing token');
        setToken(null);
      }
    }
  }

  useEffect(() => {
    console.log('🔄 AuthProvider mounted');
    let mounted = true;
    (async () => {
      const token = getToken();
      console.log('🔐 Initial token check:', { hasToken: !!token });
      if (token) {
        console.log('✅ Token found, loading profile...');
        await loadProfile();
      } else {
        console.log('⚠️ No token found');
      }
      if (mounted) {
        console.log('✅ AuthProvider loading complete');
        setLoading(false);
      }
    })();
    const off = onTokenChange((t) => {
      console.log('🔄 Token changed:', t ? 'Token set' : 'Token cleared');
      setSession(t ? { token: t } : null);
      if (!t) {
        setProfile(null);
      } else {
        // Token was set — reload profile
        console.log('🔄 Loading profile after token change...');
        loadProfile();
      }
    });
    return () => {
      console.log('🔄 AuthProvider unmounted');
      mounted = false;
      off();
    };
  }, []);

  const value = {
    session,
    profile,
    loading,
    isAdmin: profile?.role === "admin" || profile?.role === "super_admin",
    isSuperAdmin: profile?.role === "super_admin",
    isOwner: profile?.is_owner === true,
    impersonating,
    async signIn(email, password) {
      try {
        const res = await login(email, password);
        resetCache();
        setProfile(res.user);
        setToken(res.token);
        return null;
      } catch (e) {
        return e.message || "Sign-in failed";
      }
    },
    // Super admin only: switch into another user's session.
    async loginAs(user) {
      const res = await impersonate(user.id);
      if (!impersonating) {
        // remember the real session so we can come back to it
        writeImpersonator({ token: getToken(), profile });
        setImpersonating(profile);
      }
      resetCache();
      setProfile(res.user);
      setToken(res.token);
    },
    // Restore the original super-admin session.
    async stopImpersonating() {
      const original = readImpersonator();
      writeImpersonator(null);
      setImpersonating(null);
      resetCache();
      if (original?.token) {
        setProfile(original.profile ?? null);
        setToken(original.token);
        if (getToken()) await loadProfile();
      } else {
        setToken(null);
        setProfile(null);
      }
    },
    async signOut() {
      writeImpersonator(null);
      setImpersonating(null);
      resetCache();
      setToken(null);
      setProfile(null);
    },
    async refreshProfile() {
      if (getToken()) await loadProfile();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
