import React, { createContext, useContext, useEffect, useState } from "react";
import api, {
  clearAuthSession,
  getAuthToken,
  getStoredUser,
  saveAuthSession,
  setUnauthorizedHandler,
} from "../services/api";
import { User, UserRole } from "../types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, role?: UserRole) => Promise<User>;
  register: (payload: { name: string; email: string; password: string; role?: UserRole; studentId?: string; phone?: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  login: async () => ({ name: "", email: "", role: "student" }),
  register: async () => {},
  logout: async () => {},
  refreshProfile: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
    });

    const restoreSession = async () => {
      try {
        const [token, storedUser] = await Promise.all([getAuthToken(), getStoredUser()]);
        if (token && storedUser) {
          setUser(storedUser);
          // Refresh profile silently to stay synced with MongoDB
          api.get("/auth/profile")
            .then((res) => {
              if (res.data?.user) {
                setUser(res.data.user);
                saveAuthSession(token, res.data.user);
              }
            })
            .catch(() => {});
        }
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  const login = async (email: string, password: string, role?: UserRole): Promise<User> => {
    const res = await api.post("/auth/login", { email: email.trim(), password, role });
    const { token, user: loggedUser } = res.data;
    await saveAuthSession(token, loggedUser);
    setUser(loggedUser);
    return loggedUser;
  };

  const register = async (payload: { name: string; email: string; password: string; role?: UserRole; studentId?: string; phone?: string }) => {
    const res = await api.post("/auth/register", payload);
    if (res.data?.token && res.data?.user) {
      await saveAuthSession(res.data.token, res.data.user);
      setUser(res.data.user);
    }
  };

  const logout = async () => {
    await clearAuthSession();
    setUser(null);
  };

  const refreshProfile = async () => {
    const token = await getAuthToken();
    if (!token) return;
    const res = await api.get("/auth/profile");
    if (res.data?.user) {
      setUser(res.data.user);
      await saveAuthSession(token, res.data.user);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
