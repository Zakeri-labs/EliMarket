import { unstable_cache, updateTag } from "next/cache";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Category, Product } from "@/app/_types/database.types";
import { publicEnv } from "@/config/env";
import { applyLiveCampaignsToProducts } from "@/lib/campaigns/apply";
import { loadActiveCampaigns } from "@/lib/campaigns/load";

/** Cleared by every product / campaign / brand / category change in admin. */
export const CATALOG_TAG = "storefront-catalog";

const PRODUCT_SELECT =
  "*, category:categories(*), brand:brands(*), features:product_features(*), images:product_images(*)";

/**
 * The storefront catalogue used to load only in the browser, after hydration, with the
 * products and campaigns queries one after the other (each Supabase round trip is slow from
 * the server). It is public data, so it is read with a cookie-less anon client, both queries
 * run in parallel, and the result is cached until an admin change clears it (max 60s, so
 * stock changes from orders still show quickly).
 */
function anonClient() {
  return createSupabaseClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function sortProduct(product: Product): Product {
  return {
    ...product,
    features: product.features ? [...product.features].sort((a, b) => a.sort_order - b.sort_order) : product.features,
    images: product.images ? [...product.images].sort((a, b) => a.sort_order - b.sort_order) : product.images,
  };
}

export const getCachedCatalogProducts = unstable_cache(
  async (): Promise<Product[]> => {
    const supabase = anonClient();
    const [products, campaigns] = await Promise.all([
      supabase.from("products").select(PRODUCT_SELECT).eq("is_active", true).order("name"),
      loadActiveCampaigns(supabase),
    ]);
    if (products.error) throw products.error;
    return applyLiveCampaignsToProducts(((products.data ?? []) as Product[]).map(sortProduct), campaigns);
  },
  ["storefront-catalog-products"],
  { tags: [CATALOG_TAG], revalidate: 60 },
);

export const getCachedCategories = unstable_cache(
  async (): Promise<Category[]> => {
    const { data, error } = await anonClient().from("categories").select("*").order("sort_order");
    if (error) throw error;
    return (data ?? []) as Category[];
  },
  ["storefront-catalog-categories"],
  { tags: [CATALOG_TAG], revalidate: 300 },
);

/** Call after an admin change to products, campaigns, brands or categories (server actions only). */
export function refreshCatalog() {
  updateTag(CATALOG_TAG);
}
