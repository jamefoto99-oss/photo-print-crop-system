import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest, setToken as persistToken, getToken } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    apiRequest("/auth/me")
      .then((data) => setUser(data.user))
      .catch(() => {
        persistToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    async login(username, password) {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password })
      });
      persistToken(data.token);
      setUser(data.user);
      return data.user;
    },
    async register(payload) {
      const data = await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      persistToken(data.token);
      setUser(data.user);
      return data.user;
    },
    async logout() {
      try {
        await apiRequest("/auth/logout", { method: "POST" });
      } catch {
        // Token is cleared locally either way.
      }
      persistToken(null);
      setUser(null);
    }
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
