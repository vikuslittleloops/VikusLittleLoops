import { useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { m as motion } from "framer-motion";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useToast } from "@/context/ToastContext";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const { resetPassword } = useCustomerAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const field = "w-full rounded-2xl border border-blush-300/50 bg-white/80 px-5 py-3.5 text-sm outline-none transition-shadow focus:border-blush-500 focus:shadow-glow";

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) return setError("Password must be at least 6 characters");
    if (password !== confirm) return setError("Passwords don't match");
    setBusy(true);
    try {
      await resetPassword(token, password);
      toast("Password reset — please sign in 🌷");
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err?.response?.data?.detail || "This link is invalid or has expired.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="container-lux grid min-h-screen place-items-center px-6 pt-28 pb-16">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md rounded-xl3 border border-blush-200/50 bg-ivory/80 p-9 shadow-soft"
      >
        <div className="text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-blush-400 to-blush-600 text-2xl text-white shadow-soft">✿</span>
          <h1 className="heading-display mt-4 text-3xl">Choose a new password</h1>
        </div>

        {!token ? (
          <p className="mt-7 text-center font-serif text-lg text-ink-soft">
            This link is missing its reset token. Please request a new one from{" "}
            <Link to="/forgot-password" className="font-medium text-blush-600 hover:underline">forgot password</Link>.
          </p>
        ) : (
          <form onSubmit={submit} className="mt-7 space-y-3" noValidate>
            <input
              type="password"
              className={field}
              placeholder="New password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <input
              type="password"
              className={field}
              placeholder="Confirm new password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
            {error && <p className="text-sm text-blush-700">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-gradient-to-br from-blush-400 to-blush-600 py-3.5 text-sm uppercase tracking-[0.12em] text-white transition hover:shadow-lift disabled:opacity-60"
            >
              {busy ? "Saving…" : "Reset password"}
            </button>
          </form>
        )}
      </motion.div>
    </main>
  );
}
