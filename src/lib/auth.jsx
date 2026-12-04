import { createContext, useContext, useEffect, useState } from "react";
import { getToken, setToken, onTokenChange } from "./http";
import { getMe, login } from "./api";

const AuthContext = createContext(null);

/**
 * Keeps the signed-in user. `session` is truthy while a login token exists
 * (same name as before so the rest of the app is unchanged).
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(() =>
    getToken() ? { token: getToken() } : null,
  );
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  async function loadProfile() {
    try {
      setProfile(await getMe());
      return true;
    } catch (e) {
      console.error("❌ Failed to load profile:", e.message);
      if (e.status === 401) {
        // Genuine session expiry — sign out
        console.log("🔐 Token expired, signing out...");
        setToken(null);
        setSession(null);
        return false;
      }
      // 403, 500, network errors — ignore, keep existing session
      return false;
    }
  }

  useEffect(() => {
    let mounted = true;
    (async () => {
      const token = getToken();
      console.log("🔐 Auto-login check:", { 
        hasToken: !!token, 
        token: token ? `${token.substring(0, 20)}...` : 'none'
      });

      if (token) {
        const success = await loadProfile();
        if (success) {
          console.log("✅ Auto-login successful");
        } else {
          console.log("⚠️ Auto-login failed - token invalid or profile load error");
        }
      } else {
        console.log("⚠️ No token found, user needs to login");
      }
      
      if (mounted) setLoading(false);
    })();
    const off = onTokenChange((t) => {
      setSession(t ? { token: t } : null);
      if (!t) setProfile(null);
    });
    return () => {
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
    async signIn(email, password) {
      try {
        const res = await login(email, password);
        setProfile(res.user);
        setToken(res.token);
        return null;
      } catch (e) {
        return e.message || "Sign-in failed";
      }
    },
    async signOut() {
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
