import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { m as motion } from "framer-motion";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import Button from "@/components/ui/Button";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const { verifyEmail } = useCustomerAuth();
  const [state, setState] = useState("checking"); // checking | success | error

  useEffect(() => {
    if (!token) {
      setState("error");
      return;
    }
    verifyEmail(token)
      .then(() => setState("success"))
      .catch(() => setState("error"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <main className="container-lux grid min-h-screen place-items-center px-6 pt-28 pb-16">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md rounded-xl3 border border-blush-200/50 bg-ivory/80 p-9 text-center shadow-soft"
      >
        {state === "checking" && (
          <>
            <span className="mx-auto block h-12 w-12 animate-spin rounded-full border-2 border-blush-300 border-t-blush-500" />
            <p className="mt-5 font-serif text-lg text-ink-soft">Verifying your email…</p>
          </>
        )}
        {state === "success" && (
          <>
            <p className="text-6xl">🌷</p>
            <h1 className="heading-display mt-4 text-3xl">Email verified!</h1>
            <p className="mt-2 font-serif text-lg text-ink-soft">Your account is now fully confirmed.</p>
            <div className="mt-7"><Button to="/account">Go to my account</Button></div>
          </>
        )}
        {state === "error" && (
          <>
            <p className="text-6xl">😕</p>
            <h1 className="heading-display mt-4 text-3xl">Link invalid or expired</h1>
            <p className="mt-2 font-serif text-lg text-ink-soft">
              Please sign in and resend the verification email from your account page.
            </p>
            <div className="mt-7"><Button to="/login">Go to sign in</Button></div>
          </>
        )}
        <p className="mt-5">
          <Link to="/shop" className="text-xs text-warmgray hover:text-blush-600">Continue shopping →</Link>
        </p>
      </motion.div>
    </main>
  );
}
