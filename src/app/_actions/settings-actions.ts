"use server";

import { revalidatePath, updateTag } from "next/cache";
import { createClient } from "@/core/supabase/server";
import { getCachedStoreSettingsRow, STORE_SETTINGS_ID, STOREFRONT_LAYOUT_TAG } from "@/lib/storefront/layout-data";
import { requireAdmin } from "@/core/supabase/auth-helpers";
import { actionErrorMessage } from "@/i18n/action-error";
import { serverT } from "@/i18n/server";
import type { AboutPhoto, ImagePlaceholderMode, StoreSettings } from "@/app/_types/database.types";
import { generateBlurHashFromFile } from "@/lib/images/generate-blur-hash";
import { roundMoney } from "@/config/brand";
import { withDeadlockRetry } from "@/lib/supabase/retry-deadlock";
import type { SupabaseClient } from "@supabase/supabase-js";

const SETTINGS_ID = STORE_SETTINGS_ID;

const DEFAULT_SETTINGS: StoreSettings = {
  id: SETTINGS_ID,
  show_prices: true,
  show_product_detail_extras: true,
  image_placeholder: "skeleton",
  cash_surcharge: 0,
  updated_at: new Date().toISOString(),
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

async function updateStoreSettingsRow(
  supabase: SupabaseClient,
  patch: Record<string, unknown>,
): Promise<StoreSettings> {
  return withDeadlockRetry(async () => {
    const updated_at = new Date().toISOString();
    const { data, error } = await supabase
      .from("store_settings")
      .update({ ...patch, updated_at })
      .eq("id", SETTINGS_ID)
      .select("*")
      .maybeSingle();

    if (error) throw error;
    if (data) {
      updateTag(STOREFRONT_LAYOUT_TAG);
      return { ...DEFAULT_SETTINGS, ...data } as StoreSettings;
    }

    const { data: inserted, error: insertError } = await supabase
      .from("store_settings")
      .insert({
        id: SETTINGS_ID,
        show_prices: true,
        show_product_detail_extras: true,
        ...patch,
        updated_at,
      })
      .select("*")
      .single();

    if (insertError) throw insertError;
    updateTag(STOREFRONT_LAYOUT_TAG);
    return { ...DEFAULT_SETTINGS, ...inserted } as StoreSettings;
  });
}

async function readSettingsRowFresh() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("store_settings")
    .select("*")
    .eq("id", SETTINGS_ID)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getStoreSettingsAction(options?: { fresh?: boolean }) {
  try {
    // Checkout passes fresh: money and cart gating must never use a cached row.
    const data = options?.fresh ? await readSettingsRowFresh() : await getCachedStoreSettingsRow();

    const settings: StoreSettings = data
      ? { ...DEFAULT_SETTINGS, ...data }
      : DEFAULT_SETTINGS;

    return { success: true as const, data: settings };
  } catch (err) {
    return {
      success: false as const,
      error: await actionErrorMessage("errors.settingsLoadFailed", err),
      data: DEFAULT_SETTINGS,
    };
  }
}

export async function setShowPricesAction(showPrices: boolean) {
  try {
    const { supabase } = await requireAdmin();
    const data = await updateStoreSettingsRow(supabase, {
      show_prices: showPrices,
    });

    revalidatePath("/");
    return { success: true as const, data };
  } catch (err) {
    return {
      success: false as const,
      error: await actionErrorMessage("errors.settingsUpdateFailed", err),
    };
  }
}

export async function toggleShowPricesAction() {
  try {
    const { supabase } = await requireAdmin();
    const { data, error } = await supabase
      .from("store_settings")
      .select("show_prices")
      .eq("id", SETTINGS_ID)
      .maybeSingle();

    if (error) throw error;
    const next = !(data?.show_prices ?? true);
    return setShowPricesAction(next);
  } catch (err) {
    return {
      success: false as const,
      error: await actionErrorMessage("errors.priceToggleFailed", err),
    };
  }
}

export async function setShowProductDetailExtrasAction(show: boolean) {
  try {
    const { supabase } = await requireAdmin();
    const data = await updateStoreSettingsRow(supabase, {
      show_product_detail_extras: show,
    });

    revalidatePath("/");
    revalidatePath("/products", "layout");
    return { success: true as const, data };
  } catch (err) {
    return {
      success: false as const,
      error: await actionErrorMessage("errors.settingsUpdateFailed", err),
    };
  }
}

export async function setImagePlaceholderAction(mode: ImagePlaceholderMode) {
  try {
    const { supabase } = await requireAdmin();
    const safe: ImagePlaceholderMode = mode === "logo" ? "logo" : "skeleton";
    const data = await updateStoreSettingsRow(supabase, { image_placeholder: safe });

    revalidatePath("/", "layout");
    return { success: true as const, data };
  } catch (err) {
    return {
      success: false as const,
      error: await actionErrorMessage("errors.settingsUpdateFailed", err),
    };
  }
}

export type AboutMediaInput = { photos: AboutPhoto[]; video_url: string | null };

const ABOUT_MAX_PHOTOS = 12;

const ABOUT_PREFIX = "/storage/v1/object/public/product-images/";

/** Storage path (about/…) of a file this store uploaded into its own bucket's about/ folder, else null. */
function ownAboutPath(url: unknown): string | null {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
  if (typeof url !== "string" || !base || url.length > 600) return null;
  try {
    const u = new URL(url);
    if (u.origin !== new URL(base).origin || u.search || u.hash) return null;
    if (!u.pathname.startsWith(ABOUT_PREFIX + "about/")) return null;
    const path = decodeURIComponent(u.pathname.slice(ABOUT_PREFIX.length));
    return /^about\/[\w.-]+$/.test(path) && !path.includes("..") ? path : null;
  } catch {
    return null;
  }
}

const caption = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 140) : "");

export async function updateAboutMediaAction(input: AboutMediaInput) {
  try {
    const { supabase } = await requireAdmin();
    const given = Array.isArray(input.photos) ? input.photos : [];
    if (given.length > ABOUT_MAX_PHOTOS) throw new Error(await serverT("admin.aboutPage.tooManyPhotos"));
    if (given.some((p) => !ownAboutPath(p?.url)) || (input.video_url && !ownAboutPath(input.video_url))) {
      throw new Error(await serverT("admin.aboutPage.invalidFiles"));
    }
    const unique = given.filter((p, i) => given.findIndex((q) => q.url === p.url) === i);
    const photos = unique.map((p) => ({
      url: p.url,
      caption_fa: caption(p.caption_fa),
      caption_ar: caption(p.caption_ar),
      caption_en: caption(p.caption_en),
    }));
    const video = input.video_url || null;

    const before = await readSettingsRowFresh().catch(() => null);
    const data = await updateStoreSettingsRow(supabase, { about_photos: photos, about_video_url: video });

    // Delete files that were removed or replaced, so storage does not fill up with old videos.
    const kept = new Set([...photos.map((p) => p.url), video]);
    const oldUrls = [
      ...((before?.about_photos as AboutPhoto[] | undefined) ?? []).map((p) => p?.url),
      before?.about_video_url as string | null | undefined,
    ];
    const dropped = oldUrls.filter((u) => u && !kept.has(u)).map(ownAboutPath).filter((x): x is string => !!x);
    if (dropped.length) {
      const { error: removeError } = await supabase.storage.from("product-images").remove(dropped);
      if (removeError) console.error("about media: could not delete old files", dropped, removeError.message);
    }

    revalidatePath("/about");
    return { success: true as const, data };
  } catch (err) {
    return {
      success: false as const,
      error: await actionErrorMessage("errors.settingsUpdateFailed", err),
    };
  }
}

export async function setCashSurchargeAction(amount: number) {
  try {
    const { supabase } = await requireAdmin();
    const safe =
      Number.isFinite(amount) && amount > 0 ? roundMoney(amount) : 0;
    const data = await updateStoreSettingsRow(supabase, {
      cash_surcharge: safe,
    });

    revalidatePath("/");
    revalidatePath("/checkout");
    return { success: true as const, data };
  } catch (err) {
    return {
      success: false as const,
      error: await actionErrorMessage("errors.settingsUpdateFailed", err),
    };
  }
}

export type HeroSettingsInput = {
  hero_badge?: string | null;
  hero_title?: string | null;
  hero_subtitle?: string | null;
  hero_cta_label?: string | null;
  hero_cta_href?: string | null;
  hero_image_url?: string | null;
  hero_blur_hash?: string | null;
};

export async function updateHeroSettingsAction(input: HeroSettingsInput) {
  try {
    const { supabase } = await requireAdmin();
    const data = await updateStoreSettingsRow(supabase, {
      hero_badge: input.hero_badge?.trim() || null,
      hero_title: input.hero_title?.trim() || null,
      hero_subtitle: input.hero_subtitle?.trim() || null,
      hero_cta_label: input.hero_cta_label?.trim() || null,
      hero_cta_href: input.hero_cta_href?.trim() || "/categories",
      hero_image_url: input.hero_image_url?.trim() || null,
      hero_blur_hash: input.hero_blur_hash?.trim() || null,
    });

    revalidatePath("/");
    revalidatePath("/dashboard/banners");
    return { success: true as const, data };
  } catch (err) {
    return {
      success: false as const,
      error: await actionErrorMessage("errors.heroUpdateFailed", err),
    };
  }
}

export type ReceiptSettingsInput = {
  receipt_store_name_fa?: string | null;
  receipt_store_name_ar?: string | null;
  receipt_store_name_en?: string | null;
  receipt_store_address_fa?: string | null;
  receipt_store_address_ar?: string | null;
  receipt_store_address_en?: string | null;
  receipt_store_phone?: string | null;
  receipt_footer_fa?: string | null;
  receipt_footer_ar?: string | null;
  receipt_footer_en?: string | null;
};

export async function updateReceiptSettingsAction(input: ReceiptSettingsInput) {
  try {
    const { supabase } = await requireAdmin();
    const clean = (value?: string | null) => value?.trim() || null;
    const data = await updateStoreSettingsRow(supabase, {
      receipt_store_name_fa: clean(input.receipt_store_name_fa),
      receipt_store_name_ar: clean(input.receipt_store_name_ar),
      receipt_store_name_en: clean(input.receipt_store_name_en),
      receipt_store_address_fa: clean(input.receipt_store_address_fa),
      receipt_store_address_ar: clean(input.receipt_store_address_ar),
      receipt_store_address_en: clean(input.receipt_store_address_en),
      receipt_store_phone: clean(input.receipt_store_phone),
      receipt_footer_fa: clean(input.receipt_footer_fa),
      receipt_footer_ar: clean(input.receipt_footer_ar),
      receipt_footer_en: clean(input.receipt_footer_en),
    });

    return { success: true as const, data };
  } catch (err) {
    return {
      success: false as const,
      error: await actionErrorMessage("errors.settingsUpdateFailed", err),
    };
  }
}

export async function uploadHeroBannerImageAction(formData: FormData) {
  try {
    const { supabase } = await requireAdmin();
    const file = formData.get("file") as File | null;
    if (!file) throw new Error(await serverT("errors.noFileSelected"));

    const ext = file.name.split(".").pop() ?? "jpg";
    const path = `hero/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const blurHash = await generateBlurHashFromFile(file);

    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(path, file, { upsert: false });
    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from("product-images").getPublicUrl(path);
    return {
      success: true as const,
      data: { url: data.publicUrl, blurHash },
    };
  } catch (err) {
    return {
      success: false as const,
      error: await actionErrorMessage("errors.imageUploadFailed", err),
    };
  }
}
