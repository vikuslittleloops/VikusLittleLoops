import { matchPath } from "react-router-dom";
import { lazyPage } from "@/lib/lazyPage";

const Shop = lazyPage(() => import("./Shop"));
const Product = lazyPage(() => import("./Product"));
const Cart = lazyPage(() => import("./Cart"));
const Collections = lazyPage(() => import("./Collections"));
const Guides = lazyPage(() => import("./Guides"));

// Every shop page and its address. A third entry marks a private page: it is its
// browser-tab title, and search engines are told to skip it. The last page
// catches unknown addresses.
export const PAGES = [
  ["/", lazyPage(() => import("./Home"))],
  ["/shop", Shop],
  ["/category/:slug", Shop],
  ["/product/:slug", Product],
  ["/collections", Collections],
  ["/collections/:slug", Collections],
  ["/guides", Guides],
  ["/guides/:slug", Guides],
  ["/about", lazyPage(() => import("./About"))],
  ["/contact", lazyPage(() => import("./Contact"))],
  ["/custom-order", lazyPage(() => import("./CustomOrder"))],
  ["/return-policy", lazyPage(() => import("./ReturnPolicy"))],
  ["/cart", Cart, "Your Cart"],
  ["/checkout", lazyPage(() => import("./Checkout")), "Checkout"],
  ["/wishlist", lazyPage(() => import("./Wishlist")), "Your Wishlist"],
  ["/login", lazyPage(() => import("./Login")), "Sign In"],
  ["/account", lazyPage(() => import("./Account")), "Your Account"],
  ["/verify-email", lazyPage(() => import("./VerifyEmail")), "Verify Your Email"],
  ["/forgot-password", lazyPage(() => import("./ForgotPassword")), "Forgot Password"],
  ["/reset-password", lazyPage(() => import("./ResetPassword")), "Choose a New Password"],
  ["*", lazyPage(() => import("./NotFound"))],
];

// The page being opened. A failure here is handled when the page renders.
export function preloadPage(pathname) {
  const [, Page] = PAGES.find(([path]) => matchPath(path, pathname));
  return Page.preload().catch(() => {});
}

// Once the first page is up, quietly fetch the pages shoppers open next.
export function preloadNextPages() {
  if (navigator.connection?.saveData) return;
  const go = () => [Shop, Product, Cart].forEach((p) => p.preload().catch(() => {}));
  setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(go) : go()), 2500);
}
