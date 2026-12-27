import { createContext, useContext, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { TOKEN_KEY, getMe, signIn, whenSignedOut } from "@/admin/lib/adminApi";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const qc = useQueryClient();
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [admin, setAdmin] = useState(null);
  // The server stopped accepting the sign-in (it lasts 7 days). The page stays
  // open behind the sign-in box, so nothing typed is lost.
  const [ended, setEnded] = useState(false);

  // Still signed in from last time? A server that doesn't answer is no reason to sign out.
  const check = useQuery({
    queryKey: ["admin-me", token],
    queryFn: () => getMe(token),
    enabled: Boolean(token) && !admin,
    staleTime: Infinity,
  });
  useEffect(() => { if (check.data) setAdmin(check.data); }, [check.data]);

  // The shop's own device: index.html leaves it out of Google Analytics, also after signing out.
  useEffect(() => {
    if (admin) try { localStorage.setItem("vll_no_stats", "1"); } catch { /* storage blocked */ }
  }, [admin]);

  useEffect(() => whenSignedOut(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setEnded(true);
  }), []);

  const login = async (email, password) => {
    const fresh = await signIn(email, password);
    const me = await getMe(fresh);
    localStorage.setItem(TOKEN_KEY, fresh);
    setToken(fresh);
    setAdmin(me);
    setEnded(false);
    qc.invalidateQueries(); // whatever could not be loaded while signed out
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setAdmin(null);
    setEnded(false);
    qc.clear(); // customers' details don't stay behind
  };

  return <AuthContext.Provider value={{ admin, token, check, ended, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
