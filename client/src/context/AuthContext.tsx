import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { api, clearPrivateCache, onSessionExpired } from "../services/api";
import { tokenStore, refreshStore } from "../services/api/storage";
import { User } from "../types";
const Context = createContext<{
  user: User | null;
  loading: boolean;
  login: (data: any, register?: boolean) => Promise<void>;
  logout: () => Promise<void>;
}>({
  user: null,
  loading: true,
  login: async () => {},
  logout: async () => {},
});
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null),
    [loading, setLoading] = useState(true);
  useEffect(() => {
    onSessionExpired(() => setUser(null));
    (async () => {
      try {
        if (await tokenStore.get()) setUser(await api("/auth/me"));
      } catch {
      } finally {
        setLoading(false);
      }
    })();
  }, []);
  const login = async (data: any, register = false) => {
    const session = await api<{
      token: string;
      refresh_token: string;
      user: User;
      message?: string;
    }>(register ? "/auth/registro" : "/auth/login", "POST", data);
    if (!session.token)
      throw new Error(
        session.message || "Confirma tu cuenta por correo antes de ingresar.",
      );
    await clearPrivateCache();
    await tokenStore.set(session.token);
    await refreshStore.set(session.refresh_token);
    setUser(session.user);
    await api("/auth/me");
  };
  const logout = async () => {
    try {
      await api("/auth/logout", "POST");
    } catch {}
    await tokenStore.remove();
    await refreshStore.remove();
    await clearPrivateCache();
    setUser(null);
  };
  return (
    <Context.Provider value={{ user, loading, login, logout }}>
      {children}
    </Context.Provider>
  );
}
export const useAuth = () => useContext(Context);
