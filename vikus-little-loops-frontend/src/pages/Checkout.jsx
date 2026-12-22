import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { m as motion } from "framer-motion";
import { FiCheckCircle, FiShield, FiCreditCard } from "react-icons/fi";
import Button from "@/components/ui/Button";
import { cartKey, useCart } from "@/context/CartContext";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useToast } from "@/context/ToastContext";
import { inr, img } from "@/lib/format";
import { customerApi } from "@/lib/api";
import { loadRazorpay } from "@/lib/loadScript";
import { gaItem, track, trackCart } from "@/lib/analytics";

const schema = z.object({
  name: z.string().min(2, "Please enter your full name"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().min(10, "Please enter a valid 10-digit phone number").max(13, "Phone number too long").regex(/^[+\d]+$/, "Phone number must contain only digits"),
  address: z.string().min(10, "Please enter your complete address (min 10 characters)"),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  pincode: z.string().regex(/^\d{6}$/, "Please enter a valid 6-digit pincode"),
  coupon_code: z.string().optional(),
  notes: z.string().optional(),
});

/**
 * Opens the Razorpay checkout widget and returns a Promise that resolves
 * with the payment response or rejects if the user closes/fails.
 */
async function openRazorpay({ keyId, razorpayOrderId, amount, name, email, phone, orderNumber }) {
  await loadRazorpay().catch(() => {}); // usually already loaded when the page opened
  return new Promise((resolve, reject) => {
    const options = {
      key: keyId,
      amount,                     // in paise (already set server-side)
      currency: "INR",
      name: "Viku's Little Loops",
      description: `Order ${orderNumber}`,
      order_id: razorpayOrderId,
      prefill: { name, email, contact: phone },
      theme: { color: "#d97b8f" }, // blush-500
      modal: {
        ondismiss: () => reject(new Error("Payment window closed")),
      },
      handler: (response) => resolve(response),
    };
    if (!window.Razorpay) {
      reject(new Error("the payment window couldn't load — please check your connection and try again"));
      return;
    }
    const rzp = new window.Razorpay(options);
    rzp.on("payment.failed", (resp) => reject(new Error(resp.error?.description || "Payment failed")));
    rzp.open();
  });
}

export default function Checkout() {
  const { items, subtotal, deliveryCharge, total, freeDeliveryThreshold, clear } = useCart();
  const { customer, loading: authLoading, updateProfile } = useCustomerAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [placed, setPlaced] = useState(null);
  const [error, setError] = useState("");
  const [useSaved, setUseSaved] = useState(Boolean(customer?.address));
  const [saveAddress, setSaveAddress] = useState(true);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: customer?.name || "",
      email: customer?.email || "",
      phone: customer?.phone || "",
    },
  });

  // Prefill (and re-fill on toggle) once the customer profile is available.
  useEffect(() => {
    if (!customer) return;
    const withSaved = useSaved && customer.address;
    reset({
      name: customer.name || "",
      email: customer.email || "",
      phone: customer.phone || "",
      address: withSaved ? customer.address : "",
      city: withSaved ? customer.city || "" : "",
      state: withSaved ? customer.state || "" : "",
      pincode: withSaved ? customer.pincode || "" : "",
      coupon_code: "",
      notes: "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customer, useSaved]);

  // Fetch the payment window early so it opens at once.
  useEffect(() => { loadRazorpay().catch(() => {}); }, []);

  // Analytics: checkout started (once per visit to this page).
  const startedRef = useRef(false);
  useEffect(() => {
    if (startedRef.current || !customer || items.length === 0 || placed) return;
    startedRef.current = true;
    trackCart("begin_checkout", items);
  }, [customer, items, placed]);

  // ── Success screen ──────────────────────────────────────────────────────────
  if (placed) {
    return (
      <main className="container-lux grid min-h-[70vh] place-items-center pt-36 pb-16 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <FiCheckCircle className="mx-auto text-olive" size={64} />
          <h1 className="heading-display mt-5 text-4xl">Payment Confirmed! 🌷</h1>
          <p className="mt-3 font-serif text-xl text-ink-soft">
            Order <b className="text-blush-700">{placed.order_number}</b> is confirmed &amp; being crafted with love.
          </p>

          <div className="mt-7 rounded-xl3 border border-blush-200/50 bg-ivory/80 p-8 text-center shadow-soft">
            <p className="text-5xl">💗</p>
            <h2 className="heading-display mt-3 text-2xl">Thank you for your order!</h2>
            <p className="mt-2 font-serif text-base text-ink-soft">
              Your payment has been verified. We'll start crafting your order right away.
              You can track it anytime from your account.
            </p>
            <div className="mt-5 flex items-center justify-center gap-2 text-sm text-olive-deep">
              <FiShield size={16} />
              <span>Secured by Razorpay</span>
            </div>
          </div>

          <div className="mt-7"><Button to="/account">View My Orders</Button></div>
        </motion.div>
      </main>
    );
  }

  // ── Loading / empty / guest guards ─────────────────────────────────────────
  if (authLoading)
    return (
      <main className="grid min-h-[60vh] place-items-center pt-36">
        <span className="h-12 w-12 animate-spin rounded-full border-2 border-blush-300 border-t-blush-500" />
      </main>
    );

  if (items.length === 0)
    return (
      <main className="container-lux grid min-h-[60vh] place-items-center pt-36 text-center">
        <div>
          <p className="text-7xl">🛍️</p>
          <h1 className="heading-display mt-5 text-3xl">Nothing to check out yet</h1>
          <div className="mt-6"><Button to="/shop">Browse the Boutique</Button></div>
        </div>
      </main>
    );

  if (!customer)
    return (
      <main className="container-lux grid min-h-[60vh] place-items-center pt-36 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-md rounded-xl3 border border-blush-200/50 bg-ivory/80 p-10 shadow-soft"
        >
          <p className="text-6xl">🔐</p>
          <h1 className="heading-display mt-5 text-3xl">Please sign in to checkout</h1>
          <p className="mt-3 font-serif text-lg text-ink-soft">
            Create an account or log in so we can save your order and let you track it anytime.
          </p>
          <div className="mt-7 flex flex-col items-center gap-3">
            <Button
              to="/login"
              state={{ from: { pathname: "/checkout" } }}
              className="w-full justify-center"
            >
              Login / Create Account
            </Button>
            <Link to="/cart" className="text-sm text-ink-soft hover:text-blush-600">
              ← Back to cart
            </Link>
          </div>
          <p className="mt-5 text-xs text-warmgray">Your {items.length} item{items.length > 1 ? "s" : ""} will be waiting in your cart.</p>
        </motion.div>
      </main>
    );

  // ── Main submit handler ─────────────────────────────────────────────────────
  const onSubmit = async (form) => {
    setError("");
    let order;

    // 1️⃣ Create the order on the backend (also creates a Razorpay order).
    try {
      const payload = {
        ...form,
        items: items.map((i) => ({ product_id: i.product_id, variant_id: i.variant_id ?? null, quantity: i.quantity })),
      };
      const { data } = await customerApi.post("/orders", payload);
      order = data;
    } catch (e) {
      setError(e?.response?.data?.detail || "Could not place order. Please try again.");
      return;
    }

    // 2️⃣ Open the Razorpay widget.
    let paymentResponse;
    try {
      paymentResponse = await openRazorpay({
        keyId: order.razorpay_key_id || import.meta.env.VITE_RAZORPAY_KEY_ID,
        razorpayOrderId: order.razorpay_order_id,
        amount: Math.round(parseFloat(order.total) * 100),
        name: form.name,
        email: form.email,
        phone: form.phone,
        orderNumber: order.order_number,
      });
    } catch (e) {
      // User closed the modal or payment failed — order is already created
      // but unpaid. Let them know and don't clear the cart.
      setError(
        e?.message === "Payment window closed"
          ? "Payment cancelled. Your order is saved — you can complete payment from your account."
          : `Payment failed: ${e?.message || "please try again."}`
      );
      return;
    }

    // 3️⃣ Verify the payment signature server-side.
    try {
      await customerApi.post(`/orders/${order.order_number}/payment/verify`, {
        razorpay_payment_id: paymentResponse.razorpay_payment_id,
        razorpay_order_id: paymentResponse.razorpay_order_id,
        razorpay_signature: paymentResponse.razorpay_signature,
      });
    } catch (e) {
      setError("Payment was made but verification failed. Please contact us with your payment ID: " + paymentResponse.razorpay_payment_id);
      return;
    }

    // 4️⃣ Optionally save this address to the profile for next time.
    if (!useSaved && saveAddress) {
      try {
        await updateProfile({ address: form.address, city: form.city, state: form.state, pincode: form.pincode });
      } catch {
        // Non-critical — the order already succeeded.
      }
    }

    // 5️⃣ All good — record the sale, clear cart and show success.
    track("purchase", {
      transaction_id: order.order_number,
      currency: "INR",
      value: Number(order.total) || total,
      shipping: Number(order.shipping_amount ?? deliveryCharge) || 0,
      items: items.map((i) => gaItem(i)),
    });
    clear();
    setPlaced(order);
  };

  const field = "w-full rounded-2xl border border-blush-300/50 bg-white/80 px-5 py-3.5 text-sm outline-none transition-shadow focus:border-blush-500 focus:shadow-glow";

  return (
    <main className="container-lux pb-16 pt-28 sm:pb-28 sm:pt-36">
      <h1 className="heading-display mb-8 text-[clamp(2rem,5vw,3.2rem)] sm:mb-10">Checkout</h1>
      <div className="flex flex-col-reverse gap-8 lg:grid lg:grid-cols-[1.5fr_1fr] lg:gap-12">
        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <h3 className="font-display text-xl">Shipping details</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" error={errors.name}><input className={field} placeholder="Your full name" {...register("name")} /></Field>
            <Field label="Email" error={errors.email}><input type="email" className={field} placeholder="your@email.com" {...register("email")} /></Field>
            <Field label="Phone" error={errors.phone}><input className={field} placeholder="10-digit mobile number" {...register("phone")} /></Field>
          </div>
          {customer?.address && (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setUseSaved(true)}
                className={`rounded-full border px-4 py-2 text-xs uppercase tracking-wide transition ${useSaved ? "border-blush-500 bg-blush-500/15 text-blush-700" : "border-blush-300/50 text-ink-soft"}`}
              >
                Use my saved address
              </button>
              <button
                type="button"
                onClick={() => setUseSaved(false)}
                className={`rounded-full border px-4 py-2 text-xs uppercase tracking-wide transition ${!useSaved ? "border-blush-500 bg-blush-500/15 text-blush-700" : "border-blush-300/50 text-ink-soft"}`}
              >
                Ship to a different address
              </button>
            </div>
          )}

          {useSaved && customer?.address ? (
            <div className="rounded-2xl border border-blush-200/50 bg-white/60 px-5 py-4 text-sm text-ink-soft">
              {customer.address}, {customer.city} {customer.state} {customer.pincode}
            </div>
          ) : (
            <>
              <Field label="Address" error={errors.address}><textarea rows={2} className={field} placeholder="House/flat no., Street, Area" {...register("address")} /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="City" error={errors.city}><input className={field} placeholder="City" {...register("city")} /></Field>
                <Field label="State" error={errors.state}><input className={field} placeholder="State" {...register("state")} /></Field>
              </div>
              <Field label="Pincode" error={errors.pincode}><input className={field} placeholder="6-digit pincode" maxLength={6} {...register("pincode")} /></Field>
              {customer && (
                <label className="flex items-center gap-2 text-sm text-ink-soft">
                  <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
                  Save this address to my profile
                </label>
              )}
            </>
          )}
          <Field label="Coupon code (optional)"><input className={`${field} uppercase`} {...register("coupon_code")} /></Field>
          <Field label="Order notes (optional)"><textarea rows={2} className={field} {...register("notes")} /></Field>

          {error && (
            <div className="rounded-2xl border border-blush-200 bg-blush-50/60 px-5 py-4 text-sm text-blush-700">
              {error}
            </div>
          )}

          <Button type="submit" size="lg" className={isSubmitting ? "pointer-events-none opacity-60" : ""}>
            {isSubmitting ? "Opening payment…" : "Place Order & Pay"}
          </Button>

          {/* Trust badges */}
          <div className="flex items-center gap-3 rounded-2xl border border-blush-100 bg-white/60 px-5 py-3.5">
            <FiShield className="shrink-0 text-olive-deep" size={20} />
            <p className="text-xs text-ink-soft leading-relaxed">
              Pay securely via <b className="text-ink">Razorpay</b> — cards, UPI, netbanking &amp; wallets accepted.
              Your payment is 100% secure and encrypted.
            </p>
            <FiCreditCard className="shrink-0 text-blush-400" size={20} />
          </div>
        </form>

        {/* Order Summary */}
        <div className="h-fit rounded-xl2 border border-blush-200/50 bg-ivory/80 p-7 shadow-soft">
          <h3 className="font-display text-xl">Your Order</h3>
          <div className="mt-5 space-y-4">
            {items.map((i) => (
              <div key={cartKey(i)} className="flex items-center gap-3">
                <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-blush-100">
                  {i.image ? <img src={img(i.image)} alt={i.name} loading="lazy" decoding="async"  className="h-full w-full object-cover" /> : <span className="text-2xl">{i.emoji}</span>}
                </span>
                <div className="flex-1 text-sm">
                  <p className="font-medium">{i.name}</p>
                  <p className="text-ink-soft">{i.variant_name ? `${i.option_label || "Option"}: ${i.variant_name} · ` : ""}Qty {i.quantity}</p>
                </div>
                <span className="font-serif font-medium">{inr(i.price * i.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="mt-5 space-y-2 border-t border-blush-200/50 pt-5 text-ink-soft">
            <div className="flex justify-between"><span>Subtotal</span><span className="text-ink">{inr(subtotal)}</span></div>
            <div className="flex justify-between">
              <span>Delivery</span>
              {deliveryCharge > 0 ? <span className="text-ink">{inr(deliveryCharge)}</span> : <span className="text-olive-deep">Free</span>}
            </div>
            <div className="flex justify-between"><span>Payment</span><span className="text-ink">Razorpay</span></div>
            {deliveryCharge > 0 && (
              <p className="text-xs text-blush-600">
                Add {inr(freeDeliveryThreshold - subtotal)} more to unlock free delivery! 🌷
              </p>
            )}
          </div>
          <div className="mt-4 flex justify-between border-t border-blush-200/50 pt-4 font-serif text-2xl font-semibold">
            <span>Total</span><span>{inr(total)}</span>
          </div>
          <Link to="/cart" className="mt-4 block text-center text-sm text-ink-soft hover:text-blush-600">Edit cart</Link>
        </div>
      </div>
    </main>
  );
}

function Field({ label, error, children }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-blush-700">{error.message}</p>}
    </div>
  );
}
