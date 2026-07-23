import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { authApi } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("access_token"));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initialize = async () => {
      const stored = localStorage.getItem("access_token");
      if (!stored) {
        setLoading(false);
        return;
      }
      try {
        const res = await authApi.me();
        setUser(res.data);
        setToken(stored);
      } catch {
        localStorage.removeItem("access_token");
        setToken(null);
      } finally {
        setLoading(false);
      }
    };
    initialize();
  }, []);

  const login = useCallback(async (username, password) => {
    const res = await authApi.login({ username, password });
    localStorage.setItem("access_token", res.data.access_token);
    setToken(res.data.access_token);
    setUser(res.data.user);
  }, []);

  const register = useCallback(async (username, email, password) => {
    const res = await authApi.register({ username, email, password });
    localStorage.setItem("access_token", res.data.access_token);
    setToken(res.data.access_token);
    setUser(res.data.user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("access_token");
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const res = await authApi.me();
    setUser(res.data);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, token, loading, login, register, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
