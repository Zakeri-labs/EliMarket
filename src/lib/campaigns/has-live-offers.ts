import type { SupabaseClient } from "@supabase/supabase-js";

type CompareRow = { price: number | string; compare_at_price: number | string | null };
type CampaignRow = { campaign_products: { products: { is_active: boolean } | null }[] | null };

/**
 * Server-side: is anything on promotion right now? Same rule as isPromoProduct on
 * the client — an active product with a compare-at price above its price, or a live
 * campaign that holds at least one active product — so the first paint matches what
 * the client shows once products load. Errors count as "no offers".
 */
export async function hasLiveOffers(supabase: SupabaseClient): Promise<boolean> {
  const now = new Date().toISOString();
  const [compareAt, campaigns] = await Promise.all([
    supabase
      .from("products")
      .select("price, compare_at_price")
      .eq("is_active", true)
      .not("compare_at_price", "is", null),
    supabase
      .from("campaigns")
      .select("campaign_products(products(is_active))")
      .eq("is_active", true)
      .lte("starts_at", now)
      .gte("ends_at", now),
  ]);

  const discounted = ((compareAt.data ?? []) as CompareRow[]).some(
    (row) => Number(row.compare_at_price) > Number(row.price),
  );
  if (discounted) return true;

  return ((campaigns.data ?? []) as unknown as CampaignRow[]).some((campaign) =>
    (campaign.campaign_products ?? []).some((link) => link.products?.is_active === true),
  );
}
