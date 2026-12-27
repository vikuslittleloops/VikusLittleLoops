import { api } from "@/lib/api";

api.defaults.timeout = 90_000; // the server may need up to a minute to wake up

const get = (path) => () => api.get(path).then((r) => r.data);

// ---- Sign-in ----
export const TOKEN_KEY = "vll_token"; // src/lib/api.js sends it along

let onSignedOut = () => {};
/** Calls `fn` when the server no longer accepts the sign-in. */
export const whenSignedOut = (fn) => { onSignedOut = fn; };
api.interceptors.response.use(undefined, (err) => {
  if (err?.response?.status === 401 && err.config?.url !== "/auth/login") onSignedOut();
  return Promise.reject(err);
});

export const getMe = (token) => api.get("/auth/me", { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.data);
export const signIn = (email, password) =>
  api
    .post("/auth/login", new URLSearchParams({ username: email.trim(), password }), {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    })
    .then((r) => r.data.access_token);

// ---- Dashboard ----
export const getStats = get("/admin/stats");

// ---- Products ----
export const getAdminProducts = get("/admin/products");
export const getProduct = (slug) => api.get(`/products/${slug}`).then((r) => r.data);
export const createProduct = (payload) => api.post("/products", payload).then((r) => r.data);
export const updateProduct = (id, payload) => api.patch(`/products/${id}`, payload).then((r) => r.data);
export const deleteProduct = (id) => api.delete(`/products/${id}`);

// ---- Categories ----
export const getCategories = get("/categories?active_only=false");
export const createCategory = (payload) => api.post("/categories", payload).then((r) => r.data);
export const updateCategory = (id, payload) => api.patch(`/categories/${id}`, payload).then((r) => r.data);
export const deleteCategory = (id) => api.delete(`/categories/${id}`);

// ---- Coupons ----
export const getCoupons = get("/admin/coupons");
export const createCoupon = (payload) => api.post("/coupons", payload).then((r) => r.data);
export const updateCoupon = (id, payload) => api.patch(`/admin/coupons/${id}`, payload).then((r) => r.data);
export const deleteCoupon = (id) => api.delete(`/admin/coupons/${id}`);

// ---- Texts and photos of the website ----
export const getHomepageSections = get("/admin/homepage");
export const updateHomepageSection = (key, payload) => api.put(`/admin/homepage/${key}`, payload).then((r) => r.data);

// ---- FAQs ----
export const getFaqs = get("/faqs");
export const createFaq = (payload) => api.post("/faqs", payload).then((r) => r.data);
export const updateFaq = (id, payload) => api.patch(`/faqs/${id}`, payload).then((r) => r.data);
export const deleteFaq = (id) => api.delete(`/faqs/${id}`);

// ---- Reviews ----
export const getReviews = get("/admin/reviews");
export const createReview = (payload) => api.post("/admin/reviews", payload).then((r) => r.data);
export const approveReview = (id) => api.patch(`/admin/reviews/${id}/approve`).then((r) => r.data);
export const deleteReview = (id) => api.delete(`/admin/reviews/${id}`);

// ---- Orders ----
export const getOrders = get("/admin/orders");
export const setOrderStatus = (id, status) => api.patch(`/admin/orders/${id}/status`, { status }).then((r) => r.data);
export const setOrderPayment = (id, payment_status) =>
  api.patch(`/admin/orders/${id}/payment`, { payment_status }).then((r) => r.data);

export const getCustomOrders = get("/custom-orders");
export const setCustomOrderStatus = (id, status) =>
  api.patch(`/admin/custom-orders/${id}/status`, { status }).then((r) => r.data);

// ---- Customers ----
export const getCustomers = get("/admin/customers");
export const getSubscribers = get("/admin/newsletter");

// ---- Photos (kept at Cloudinary) ----
export const uploadImage = async (file) => {
  const form = new FormData();
  form.append("file", await smaller(file), file.name);
  const { data } = await api.post("/uploads/image", form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 300_000,
  });
  return data;
};

/** Phone photos are often 5 MB or more, but the shop never shows one wider than
 * 1200 pixels. A smaller copy uploads faster and stays under the 10 MB limit. */
async function smaller(file) {
  if (file.size < 1.5 * 1024 * 1024 || file.type === "image/gif") return file;
  try {
    const photo = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(photo.width, photo.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(photo.width * scale);
    canvas.height = Math.round(photo.height * scale);
    canvas.getContext("2d").drawImage(photo, 0, 0, canvas.width, canvas.height);
    const type = file.type === "image/png" ? "image/png" : "image/jpeg"; // PNG keeps see-through parts
    const copy = await new Promise((done) => canvas.toBlob(done, type, 0.9));
    return copy && copy.size < file.size ? copy : file;
  } catch {
    return file; // a kind of photo this browser can't open: let the server try
  }
}

// ---- When something goes wrong ----
const FIELDS = {
  name: "Name", slug: "Web address", price: "Price", discount_percent: "Discount", stock: "Stock", sku: "SKU",
  variant_name: "Option name", price_override: "Option price", extra: "Extra price", hex: "Colour",
  options: "Choices", details: "Details", label: "Detail", code: "Code", value: "Discount",
  min_order_amount: "Smallest order", usage_limit: "How many times", expires_at: "Last day",
  sort_order: "Position", author_name: "Customer name", rating: "Stars", body: "Review",
};

/** What went wrong, in words for the shop owner. */
export function errText(err) {
  const { status, data } = err?.response || {};
  if (!status) {
    return err?.isAxiosError
      ? "The server didn't answer. Check your internet connection and try again."
      : "Something went wrong on this page. Please reload it and try again.";
  }
  const detail = data?.detail;
  if (Array.isArray(detail)) {
    return detail.map((d) => {
      const field = d.loc?.filter((x) => typeof x === "string").pop();
      return `${FIELDS[field] || field || "Form"}: ${(d.msg || "please check this").replace(/^Input should/, "should")}`;
    }).join(". ");
  }
  if (status === 401) return "Your sign-in has ended. Please sign in again.";
  if (detail === "Not Found" || detail === "Method Not Allowed") return "This works once the server has its latest update.";
  if (typeof detail === "string" && status !== 500) return detail;
  if (status === 413) return "This file is too big.";
  return "The server had a problem. Please try again in a minute.";
}

/** The panel is newer than the server: this part works once the server is updated. */
export const needsServerUpdate = (err) => [404, 405].includes(err?.response?.status);
