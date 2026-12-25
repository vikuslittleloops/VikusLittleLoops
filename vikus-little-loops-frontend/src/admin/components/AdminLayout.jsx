import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  FiGrid, FiBox, FiTag, FiGift, FiHeart, FiShoppingBag,
  FiUsers, FiStar, FiHome, FiLogOut, FiMenu, FiX, FiExternalLink, FiImage,
} from "react-icons/fi";
import { useAuth } from "@/admin/context/AuthContext";
import { IconButton, ThemeSwitch } from "@/admin/components/AdminUI";
import { mayLeave, useAskBeforeLeaving } from "@/admin/lib/unsaved";
import { useHomepage } from "@/lib/hooks";
import { img } from "@/lib/format";

const nav = [
  { to: "/admin", label: "Dashboard", icon: FiGrid, end: true },
  { to: "/admin/site-content", label: "Site Content", icon: FiImage },
  { to: "/admin/homepage", label: "Homepage", icon: FiHome },
  { to: "/admin/products", label: "Products", icon: FiBox },
  { to: "/admin/categories", label: "Categories", icon: FiTag },
  { to: "/admin/orders", label: "Orders", icon: FiShoppingBag },
  { to: "/admin/custom-orders", label: "Custom Orders", icon: FiHeart },
  { to: "/admin/reviews", label: "Reviews", icon: FiStar },
  { to: "/admin/coupons", label: "Coupons", icon: FiGift },
  { to: "/admin/customers", label: "Customers", icon: FiUsers },
];

const row = "flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition-colors";
const quiet = "text-muted hover:bg-hover hover:text-strong";

function Sidebar({ logout }) {
  const { data: homepage } = useHomepage();
  const logo = homepage?.branding?.content?.logo_url;
  return (
    <>
      <div className="flex items-center gap-3 px-6 py-5">
        {logo
          ? <img src={img(logo, 200)} alt="" className="h-10 w-10 rounded-full object-cover" />
          : <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-full bg-btn text-white">✿</span>}
        <div>
          <p className="font-display text-lg font-semibold leading-tight text-strong">Little Loops</p>
          <p className="text-xs text-faint">Admin</p>
        </div>
      </div>
      <nav aria-label="Admin pages" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 py-1">
        {nav.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) => `${row} ${isActive ? "bg-accent/[0.12] font-medium text-accent shadow-[inset_3px_0_0_rgb(var(--adm-bar))]" : quiet}`}
          >
            <n.icon size={18} aria-hidden="true" /> {n.label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 border-t border-line px-3 py-3">
        <a href="/" target="_blank" rel="noreferrer" className={`${row} ${quiet}`}><FiExternalLink size={18} aria-hidden="true" /> View Store</a>
        <button type="button" onClick={logout} className={`${row} ${quiet}`}><FiLogOut size={18} aria-hidden="true" /> Logout</button>
      </div>
    </>
  );
}

export default function AdminLayout() {
  const auth = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const menu = useRef(null);
  useAskBeforeLeaving();

  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);

  // The menu on phones: Escape closes it, and the page behind it doesn't scroll.
  useEffect(() => {
    if (!open) return undefined;
    const before = document.activeElement;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    menu.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      before?.focus?.();
    };
  }, [open]);

  const logout = () => { if (mayLeave()) auth.logout(); };

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-line bg-panel lg:flex"><Sidebar logout={logout} /></aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside ref={menu} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Menu" className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-panel !outline-none">
            <IconButton label="Close menu" icon={FiX} onClick={() => setOpen(false)} className="absolute right-3 top-5 border-0" />
            <Sidebar logout={logout} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-line bg-page/90 px-4 py-3 backdrop-blur sm:px-6">
          <IconButton label="Open menu" icon={FiMenu} onClick={() => setOpen(true)} className="lg:hidden" />
          <div className="ml-auto"><ThemeSwitch /></div>
          <div className="hidden min-w-0 text-right sm:block">
            <p className="truncate text-sm font-medium text-strong">{auth.admin?.name || "Admin"}</p>
            <p className="truncate text-xs text-faint">{auth.admin?.email}</p>
          </div>
          <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-btn font-display text-white">{(auth.admin?.name || "A")[0]}</span>
        </header>
        <main className="px-4 py-6 sm:px-6"><Outlet /></main>
      </div>
    </div>
  );
}
