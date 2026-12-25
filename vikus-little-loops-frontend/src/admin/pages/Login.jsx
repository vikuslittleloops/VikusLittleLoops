import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/admin/context/AuthContext";
import { Button, Field, Input, ThemeSwitch } from "@/admin/components/AdminUI";
import { errText } from "@/admin/lib/adminApi";

/** The sign-in form: on its own page, or over a page whose sign-in has ended. */
export function LoginBox({ note }) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!busy) return undefined;
    const timer = setTimeout(() => setSlow(true), 6000);
    return () => { clearTimeout(timer); setSlow(false); };
  }, [busy]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err?.response?.status === 401 ? "This email and password don't match. Please check both." : errText(err));
      setBusy(false);
    }
  };

  return (
    <div className="w-full max-w-sm rounded-3xl border border-line bg-panel p-7 shadow-2xl sm:p-9">
      <div className="mb-7 text-center">
        <span aria-hidden="true" className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-btn text-2xl text-white">✿</span>
        <h1 className="mt-4 font-display text-2xl font-semibold text-strong">Welcome back</h1>
        <p className="mt-1 text-sm text-muted">{note || "Sign in to the Little Loops admin"}</p>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email"><Input type="email" value={email} onChange={setEmail} autoComplete="username" required /></Field>
        <Field label="Password"><Input type="password" value={password} onChange={setPassword} autoComplete="current-password" required /></Field>
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
        <Button type="submit" busy={busy} className="w-full">{busy ? "Signing in…" : "Sign In"}</Button>
        {slow && <p role="status" className="text-center text-sm text-muted">The server is waking up. This can take up to a minute.</p>}
      </form>
    </div>
  );
}

export default function Login() {
  const { admin, ended } = useAuth();
  const from = useLocation().state?.from;
  useEffect(() => { document.title = "Sign in · Little Loops Admin"; }, []);

  if (admin && !ended) return <Navigate to={from ? from.pathname + from.search : "/admin"} replace />;
  return (
    <div className="grid min-h-screen place-items-center px-4 py-20">
      <div className="absolute right-4 top-4"><ThemeSwitch /></div>
      <LoginBox note={ended ? "Your sign-in has ended. Please sign in again." : ""} />
    </div>
  );
}
