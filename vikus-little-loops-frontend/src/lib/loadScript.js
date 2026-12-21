// Loads an outside script once, only on the pages that need it.
const loading = new Map();

export function loadScript(src) {
  if (!loading.has(src)) {
    loading.set(src, new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = src;
      el.async = true;
      el.onload = resolve;
      el.onerror = () => {
        loading.delete(src); // allow another try
        el.remove();
        reject(new Error(`Could not load ${src}`));
      };
      document.head.appendChild(el);
    }));
  }
  return loading.get(src);
}

export const loadRazorpay = () => loadScript("https://checkout.razorpay.com/v1/checkout.js");
export const loadGoogleSignIn = () => loadScript("https://accounts.google.com/gsi/client");
