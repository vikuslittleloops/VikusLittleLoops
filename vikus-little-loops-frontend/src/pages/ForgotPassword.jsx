import { useState } from "react";
import { Link } from "react-router-dom";
import { m as motion } from "framer-motion";
import { useCustomerAuth } from "@/context/CustomerAuthContext";

export default function ForgotPassword() {
  const { forgotPassword } = useCustomerAuth();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await forgotPassword(email);
      setSent(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const field = "w-full rounded-2xl border border-blush-300/50 bg-white/80 px-5 py-3.5 text-sm outline-none transition-shadow focus:border-blush-500 focus:shadow-glow";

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
          <h1 className="heading-display mt-4 text-3xl">Forgot password?</h1>
          <p className="mt-1 font-serif text-lg text-ink-soft">We'll email you a reset link</p>
        </div>

        {sent ? (
          <p className="mt-7 rounded-2xl border border-blush-200/50 bg-white/60 p-5 text-center font-serif text-lg text-ink-soft">
            If an account exists for <b className="text-ink">{email}</b>, a reset link is on its way. 💌
          </p>
        ) : (
          <form onSubmit={submit} className="mt-7 space-y-3" noValidate>
            <input
              type="email"
              className={field}
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            {error && <p className="text-sm text-blush-700">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-gradient-to-br from-blush-400 to-blush-600 py-3.5 text-sm uppercase tracking-[0.12em] text-white transition hover:shadow-lift disabled:opacity-60"
            >
              {busy ? "Sending…" : "Send reset link"}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-ink-soft">
          <Link to="/login" className="font-medium text-blush-600 hover:underline">Back to sign in</Link>
        </p>
      </motion.div>
    </main>
  );
}
