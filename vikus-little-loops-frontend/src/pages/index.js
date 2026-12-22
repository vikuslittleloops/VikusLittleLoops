import { matchPath } from "react-router-dom";
import { lazyPage } from "@/lib/lazyPage";

const Shop = lazyPage(() => import("./Shop"));
const Product = lazyPage(() => import("./Product"));
const Cart = lazyPage(() => import("./Cart"));

// Every shop page and its address. The last one catches unknown addresses.
export const PAGES = [
  ["/", lazyPage(() => import("./Home"))],
  ["/shop", Shop],
  ["/category/:slug", Shop],
  ["/product/:slug", Product],
  ["/about", lazyPage(() => import("./About"))],
  ["/contact", lazyPage(() => import("./Contact"))],
  ["/custom-order", lazyPage(() => import("./CustomOrder"))],
  ["/cart", Cart],
  ["/checkout", lazyPage(() => import("./Checkout"))],
  ["/wishlist", lazyPage(() => import("./Wishlist"))],
  ["/login", lazyPage(() => import("./Login"))],
  ["/account", lazyPage(() => import("./Account"))],
  ["/verify-email", lazyPage(() => import("./VerifyEmail"))],
  ["/forgot-password", lazyPage(() => import("./ForgotPassword"))],
  ["/reset-password", lazyPage(() => import("./ResetPassword"))],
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
