import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { api, errorMessage } from "../lib/api";
import type { Admin, Session } from "../lib/types";
import { ErrorNotice, Loading } from "./States";
import { appRole } from "../lib/config";

type SessionContextValue = {
  admin: Admin | null;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};
const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [loading, setLoading] = useState(appRole !== "user");
  const [error, setError] = useState("");
  const refresh = useCallback(
    () =>
      api
        .get<Session>("session")
        .then((data) => {
          setAdmin(data.admin);
          setError("");
        })
        .catch((reason: unknown) => setError(errorMessage(reason)))
        .finally(() => setLoading(false)),
    [],
  );
  useEffect(() => {
    if (appRole === "user") return;
    void refresh();
    const expired = () => setAdmin(null);
    window.addEventListener("admin-session-expired", expired);
    return () => window.removeEventListener("admin-session-expired", expired);
  }, [refresh]);
  async function login(username: string, password: string) {
    const data = await api.post<Session>("admin/login", { username, password });
    setAdmin(data.admin);
  }
  async function logout() {
    await api.post("admin/logout");
    setAdmin(null);
  }
  return (
    <SessionContext.Provider
      value={{ admin, loading, error, refresh, login, logout }}
    >
      {children}
    </SessionContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error("SessionProvider is required");
  return context;
}
export function RequireAdmin() {
  const session = useSession();
  const location = useLocation();
  if (session.loading) return <Loading />;
  if (session.error)
    return (
      <ErrorNotice
        message={session.error}
        retry={() => void session.refresh()}
      />
    );
  if (!session.admin)
    return (
      <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
    );
  return <Outlet />;
}
