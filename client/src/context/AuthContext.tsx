import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { api, clearPrivateCache, onSessionExpired } from "../services/api";
import { tokenStore } from "../services/api/storage";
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
    const session = await api<{ token: string; user: User }>(
      register ? "/auth/registro" : "/auth/login",
      "POST",
      data,
    );
    await clearPrivateCache();
    await tokenStore.set(session.token);
    setUser(session.user);
    await api("/auth/me");
  };
  const logout = async () => {
    await tokenStore.remove();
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
