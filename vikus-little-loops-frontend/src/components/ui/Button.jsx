import { m as motion } from "framer-motion";
import { Link } from "react-router-dom";

// Chunky, squishy candy buttons: a solid "lip" shadow that presses in on click.
const base =
  "relative inline-flex items-center justify-center gap-2 rounded-full font-display font-semibold tracking-wide text-[0.98rem] transition-all duration-200 ease-bouncy select-none active:translate-y-[3px] disabled:opacity-50";

const sizes = {
  md: "px-8 py-3.5",
  sm: "px-5 py-2.5 text-[0.86rem]",
  lg: "px-10 py-4 text-[1.08rem]",
};

const variants = {
  primary:
    "bg-gradient-to-b from-blush-400 to-blush-500 text-white shadow-squish hover:brightness-105 active:shadow-none",
  ghost:
    "bg-white text-blush-700 border-2 border-blush-200 shadow-[0_5px_0_0_#FFC9DC] hover:bg-blush-50 active:shadow-none",
  olive:
    "bg-gradient-to-b from-olive to-olive-deep text-white shadow-[0_5px_0_0_#2F7A58] hover:brightness-105 active:shadow-none",
};

export default function Button({
  children,
  to,
  href,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}) {
  const classes = `${base} ${sizes[size]} ${variants[variant]} ${className}`;
  const content = (
    <motion.span
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="contents"
    >
      {children}
    </motion.span>
  );

  if (to)
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  if (href)
    return (
      <a href={href} className={classes} {...props}>
        {content}
      </a>
    );
  return (
    <button className={classes} {...props}>
      {content}
    </button>
  );
}
