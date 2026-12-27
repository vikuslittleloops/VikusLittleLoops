import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { m as motion, useScroll, useSpring, AnimatePresence } from "framer-motion";
import { FiArrowUp } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { track } from "@/lib/analytics";
import { SITE_URL, WHATSAPP_URL } from "@/lib/seoContent";

export default function ScrollWidgets() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  const [show, setShow] = useState(false);
  // The chat opens with a first line, so Viku sees at once which piece it is about.
  const { pathname } = useLocation();
  const message = /^\/(product|category|collections)\/./.test(pathname)
    ? `Hi Viku! I'm looking at this: ${SITE_URL}${pathname}`
    : "Hi Viku! I found your crochet shop and I have a question.";

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 700);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* Progress bar */}
      <motion.div
        style={{ scaleX }}
        className="fixed inset-x-0 top-0 z-[70] h-[3px] origin-left bg-gradient-to-r from-blush-500 to-olive"
      />

      {/* Floating WhatsApp */}
      <a
        href={`${WHATSAPP_URL}?text=${encodeURIComponent(message)}`}
        onClick={() => track("whatsapp_click", { page_path: pathname })}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="fixed bottom-3 left-2 z-[65] grid h-12 w-12 place-items-center rounded-full bg-[#25D366] text-2xl sm:bottom-6 sm:left-6 sm:h-14 sm:w-14 text-white shadow-soft transition-transform duration-500 ease-lux hover:scale-110 hover:rotate-6"
      >
        <FaWhatsapp />
      </a>

      {/* Back to top */}
      <AnimatePresence>
        {show && (
          <motion.button
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.8 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Back to top"
            className="fixed bottom-6 right-6 z-[65] grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-blush-400 to-blush-600 text-lg text-white shadow-soft hover:shadow-lift"
          >
            <FiArrowUp />
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
