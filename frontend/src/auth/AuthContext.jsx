import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../api/client.js";

const AuthContext = createContext(null);
const TOKEN_KEY = "careflow.token";

export function AuthProvider({ children }) {
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    window.sessionStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => clearSession();
    window.addEventListener("careflow:unauthorized", handleUnauthorized);

    const restoreSession = async () => {
      if (import.meta.env.DEV && location.pathname.startsWith("/__preview")) {
        setLoading(false);
        return;
      }

      const token = window.sessionStorage.getItem(TOKEN_KEY);
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const { data } = await api.get("/auth/me");
        setUser(data.user);
      } catch {
        clearSession();
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
    return () => window.removeEventListener("careflow:unauthorized", handleUnauthorized);
  }, [clearSession, location.pathname]);

  const authenticate = useCallback(async (path, credentials) => {
    const { data } = await api.post(path, credentials);
    window.sessionStorage.setItem(TOKEN_KEY, data.token);
    try {
      const current = await api.get("/auth/me");
      setUser(current.data.user);
      return current.data.user;
    } catch (error) {
      clearSession();
      throw error;
    }
  }, [clearSession]);

  const login = useCallback(
    (credentials) => authenticate("/auth/login", credentials),
    [authenticate],
  );
  const register = useCallback(
    (credentials) => authenticate("/auth/register", credentials),
    [authenticate],
  );

  const value = useMemo(
    () => ({ user, loading, login, register, logout: clearSession }),
    [user, loading, login, register, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
