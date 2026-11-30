"use client";

import { useQuery } from "@tanstack/react-query";
import { useSeededStoreSettings } from "@/app/_hooks/SeedStoreSettings";
import { getStoreSettingsAction } from "@/app/_actions/settings-actions";
import type { ImagePlaceholderMode, StoreSettings } from "@/app/_types/database.types";

const FALLBACK_SETTINGS: StoreSettings = {
  id: "default",
  show_prices: true,
  show_product_detail_extras: true,
  image_placeholder: "skeleton",
  cash_surcharge: 0,
  updated_at: "",
  hero_badge: null,
  hero_title: null,
  hero_subtitle: null,
  hero_cta_label: null,
  hero_cta_href: "/categories",
  hero_image_url: null,
  hero_blur_hash: null,
  receipt_store_name_fa: null,
  receipt_store_name_ar: null,
  receipt_store_name_en: null,
  receipt_store_address_fa: null,
  receipt_store_address_ar: null,
  receipt_store_address_en: null,
  receipt_store_phone: null,
  receipt_footer_fa: null,
  receipt_footer_ar: null,
  receipt_footer_en: null,
  about_photos: [],
  about_video_url: null,
};

export function useStoreSettings() {
  const seed = useSeededStoreSettings();
  const query = useQuery({
    queryKey: ["store-settings"],
    queryFn: async () => {
      const result = await getStoreSettingsAction();
      if (!result.success) throw new Error(result.error);
      return result.data ?? FALLBACK_SETTINGS;
    },
    staleTime: 15_000,
    // Storefront: server-read settings (no fallback flash). Admin: fallback until loaded.
    ...(seed ? { initialData: seed } : { placeholderData: FALLBACK_SETTINGS }),
  });

  return {
    ...query,
    // Admin forms wait for this: the fallback values must not be shown as saved ones, or saved over them.
    isReady: query.data !== undefined && !query.isPlaceholderData,
    loadFailed: query.isError && query.data === undefined,
    showPrices: query.data?.show_prices ?? true,
    showProductDetailExtras: query.data?.show_product_detail_extras ?? true,
    imagePlaceholder: (query.data?.image_placeholder === "logo" ? "logo" : "skeleton") as ImagePlaceholderMode,
    cashSurcharge: Number(query.data?.cash_surcharge ?? 0),
    hero: query.data ?? FALLBACK_SETTINGS,
  };
}
