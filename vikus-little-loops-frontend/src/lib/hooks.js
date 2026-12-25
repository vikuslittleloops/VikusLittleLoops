import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { orSavedPage, saved, savedCatalog, savedList, savedPages, savedProduct } from "@/lib/snapshot";

// ---- Products ----
export function useProducts(params = {}) {
  return useQuery({
    queryKey: ["products", params],
    queryFn: () => api.get("/products", { params }).then((r) => r.data),
    ...savedList(params),
  });
}

// Pages through every product (for the shop grid).
export function useAllProducts(params = {}) {
  return useInfiniteQuery({
    queryKey: ["products-all", params],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      const p = { ...params, page: pageParam };
      const live = api.get("/products", { params: p }).then((r) => r.data);
      return pageParam > 1 ? orSavedPage(live, p) : live;
    },
    ...savedPages(params),
    getNextPageParam: (last) =>
      last.page * last.page_size < last.total ? last.page + 1 : undefined,
  });
}

// Every piece at once, for pages that pick their own (home, gift pages, guides).
export function useCatalog() {
  return useQuery({
    queryKey: ["catalog"],
    queryFn: async () => {
      const page = (n) => api.get("/products", { params: { page: n, page_size: 100, sort: "featured" } }).then((r) => r.data);
      const first = await page(1);
      const more = Math.ceil(first.total / first.page_size) - 1;
      const rest = await Promise.all(Array.from({ length: Math.max(0, more) }, (_, i) => page(i + 2)));
      return [first, ...rest].flatMap((p) => p.items);
    },
    ...savedCatalog(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useProduct(slug) {
  return useQuery({
    queryKey: ["product", slug],
    queryFn: () => api.get(`/products/${slug}`).then((r) => r.data),
    enabled: Boolean(slug),
    ...savedProduct(slug),
  });
}

// ---- Categories / collections ----
export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: () => api.get("/categories").then((r) => r.data),
    ...saved("categories"),
  });
}

export function useCollections() {
  return useQuery({
    queryKey: ["collections"],
    queryFn: () => api.get("/collections").then((r) => r.data),
  });
}

// ---- Homepage (admin-editable content) ----
export function useHomepage() {
  return useQuery({
    queryKey: ["homepage"],
    queryFn: () => api.get("/homepage").then((r) => r.data),
    ...saved("homepage"),
    staleTime: 5 * 60 * 1000,
  });
}

// ---- Featured reviews (homepage testimonials) ----
export function useFeaturedReviews(limit = 8) {
  return useQuery({
    queryKey: ["featured-reviews", limit],
    queryFn: () => api.get("/reviews/featured", { params: { limit } }).then((r) => r.data),
    staleTime: 0,
    refetchOnMount: "always",
  });
}

// ---- FAQs ----
export function useFaqs() {
  return useQuery({
    queryKey: ["faqs"],
    queryFn: () => api.get("/faqs").then((r) => r.data),
    ...saved("faqs"),
    staleTime: 5 * 60 * 1000,
  });
}
