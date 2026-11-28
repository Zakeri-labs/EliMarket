"use client";

import { useSeededHasOffers } from "@/app/_hooks/SeedStoreSettings";
import { useProducts } from "@/app/(storefront)/_hooks/use-products";
import { isPromoProduct } from "@/lib/products/pricing";

/**
 * True only when something is on promotion. Offer links, the deals row and
 * discount filters hide otherwise, and come back on their own once an offer is
 * added in the admin panel. Uses the server's answer until products load, so
 * nothing pops in or out after the first paint.
 */
export function useHasOffers() {
  const seeded = useSeededHasOffers();
  const { data: products, isPending } = useProducts();
  if (isPending || !products) return seeded ?? false;
  return products.some(isPromoProduct);
}
