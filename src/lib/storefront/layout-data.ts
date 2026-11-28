import { unstable_cache } from "next/cache";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { publicEnv } from "@/config/env";
import { hasLiveOffers } from "@/lib/campaigns/has-live-offers";

/** Tag cleared by settings actions so admin changes show on the next request. */
/** The single store_settings row id, shared with settings-actions. */
export const STORE_SETTINGS_ID = "default";

export const STOREFRONT_LAYOUT_TAG = "storefront-layout";

/**
 * The storefront layout used to make three Supabase round trips (settings plus the
 * two "any offer live?" queries) on every navigation, each ~0.5–2s, before any page
 * could render. Both answers are public and change rarely, so they are read with a
 * cookie-less anon client and cached: settings until an admin saves them (tag), the
 * offers flag for 60s (the client re-checks it against live products anyway).
 */
function anonClient() {
  return createSupabaseClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export const getCachedStoreSettingsRow = unstable_cache(
  async () => {
    const { data, error } = await anonClient()
      .from("store_settings")
      .select("*")
      .eq("id", STORE_SETTINGS_ID)
      .maybeSingle();
    if (error) throw error;
    return data;
  },
  ["storefront-store-settings"],
  { tags: [STOREFRONT_LAYOUT_TAG], revalidate: 300 },
);

export const getCachedHasLiveOffers = unstable_cache(
  async () => hasLiveOffers(anonClient()),
  ["storefront-has-live-offers"],
  { tags: [STOREFRONT_LAYOUT_TAG], revalidate: 60 },
);
