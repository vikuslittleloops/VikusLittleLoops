import { useState } from "react";
import { m as motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Button from "@/components/ui/Button";
import { Blocks } from "@/components/Html";
import Seo from "@/components/Seo";
import { CUSTOM } from "@/content/pages";
import { INSTAGRAM_DM_URL } from "@/lib/instagram";
import { CUSTOM_DESCRIPTION, CUSTOM_TITLE, WHATSAPP_URL } from "@/lib/seoContent";
import { fadeUp, stagger, reveal } from "@/lib/motion";
import { api } from "@/lib/api";
import { track } from "@/lib/analytics";

const schema = z.object({
  name: z.string().min(2, "Please enter your name"),
  email: z.string().email("Valid email please"),
  color: z.string().min(1, "Tell us your preferred colour"),
  size: z.string().min(1, "Pick a size"),
  yarn: z.string().optional(),
  budget: z.string().optional(),
  date: z.string().optional(),
  details: z.string().min(10, "Describe your dream piece"),
});

const sizes = ["Small", "Medium", "Large", "Custom"];
const yarns = [
  "Acrylic Yarn",
  "Cotton Yarn",
  "Milk Cotton Yarn",
  "Mercerised Cotton Yarn",
  "Wool",
  "Chenille",
  "Fur Yarn",
  "Mohair",
];

export default function CustomOrder() {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } =
    useForm({ resolver: zodResolver(schema) });
  const [status, setStatus] = useState(null); // "sent" | "error"

  const send = async ({ date, ...rest }) => {
    setStatus(null);
    try {
      await api.post("/custom-orders", { ...rest, delivery_date: date || null });
      track("generate_lead", { form: "custom_order" });
      setStatus("sent");
      reset();
    } catch {
      setStatus("error");
    }
  };

  return (
    <main className="container-lux pb-16 pt-28 sm:pb-28 sm:pt-36">
      <Seo title={CUSTOM_TITLE} description={CUSTOM_DESCRIPTION} url="/custom-order" />
      <header className="mx-auto max-w-2xl text-center">
        <span className="text-[0.72rem] uppercase tracking-[0.2em] text-olive-deep">Made Just For You</span>
        <h1 className="heading-display mt-3 text-balance text-[clamp(2.2rem,5.5vw,4rem)] leading-tight">{CUSTOM.h1}</h1>
        <p className="mx-auto mt-4 max-w-lg font-serif text-xl text-ink-soft">{CUSTOM.intro}</p>
      </header>

      <motion.form
        variants={stagger}
        {...reveal}
        onSubmit={handleSubmit(send)}
        noValidate
        className="mx-auto mt-10 max-w-3xl sm:mt-14 rounded-xl3 border border-blush-200/50 bg-ivory/80 p-8 shadow-soft md:p-12"
      >
        <div className="grid gap-6 md:grid-cols-2">
          <Field label="Your name" error={errors.name}><input {...register("name")} className={inp} /></Field>
          <Field label="Email" error={errors.email}><input type="email" {...register("email")} className={inp} /></Field>
          <Field label="Preferred colour" error={errors.color}>
            <input {...register("color")} className={inp} placeholder="e.g. Blush pink with ivory accents" />
          </Field>
          <Field label="Size" error={errors.size}>
            <select {...register("size")} className={inp}><option value="">Select…</option>{sizes.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
          <Field label="Yarn type (optional)" error={errors.yarn}>
            <select {...register("yarn")} className={inp}><option value="">No preference</option>{yarns.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
          <Field label="Budget (₹, optional)"><input {...register("budget")} className={inp} placeholder="e.g. 1500" /></Field>
          <Field label="Needed by (optional)"><input type="date" {...register("date")} className={inp} /></Field>
          <Field label="Have a picture?">
            <span className="block rounded-2xl border border-dashed border-blush-300/70 bg-white/60 px-5 py-3.5 text-sm text-ink-soft">
              Send it on <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={link}>WhatsApp</a> or{" "}
              <a href={INSTAGRAM_DM_URL} target="_blank" rel="noopener noreferrer" className={link}>Instagram</a> after this form.
            </span>
          </Field>
        </div>

        <Field label="Describe your dream piece" error={errors.details} full>
          <textarea rows={5} {...register("details")} className={inp} placeholder="Colours, vibe, who it's for, any reference…" />
        </Field>

        <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
          <Button type="submit" size="lg" disabled={isSubmitting}>{isSubmitting ? "Sending…" : "Send Request"}</Button>
          <span className="font-serif text-base text-ink-soft">We reply within 24 hours 🌸</span>
        </div>
        <p role="status" aria-live="polite" className="mt-4 text-sm">
          {status === "sent" && <span className="text-olive-deep">Your request reached Viku! We'll be in touch soon. 🌸</span>}
          {status === "error" && <span className="text-blush-700">Couldn't send right now. Please try again, or message us on WhatsApp or Instagram.</span>}
        </p>
      </motion.form>

      <Blocks blocks={CUSTOM.blocks} faqs={CUSTOM.faqs} className="mx-auto mt-16 max-w-3xl" />
    </main>
  );
}

const link = "font-semibold text-blush-700 underline underline-offset-4";
const inp = "w-full rounded-2xl border border-blush-300/50 bg-white/80 px-5 py-3.5 text-sm outline-none transition-shadow focus:border-blush-500 focus:shadow-glow";

function Field({ label, error, children, full }) {
  return (
    <motion.label variants={fadeUp} className={`block ${full ? "mt-6" : ""}`}>
      <span className="mb-2 block text-sm font-medium">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-blush-700">{error.message}</span>}
    </motion.label>
  );
}
