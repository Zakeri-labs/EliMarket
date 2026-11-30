import type { Brand } from "@/app/_types/database.types";

type Named = Pick<Brand, "name"> & Partial<Pick<Brand, "name_en" | "name_ar">>;

/** Brand name in the UI language, falling back to the next best language. */
export function resolveBrandName(brand: Named, locale: string): string {
  if (locale === "en") return brand.name_en?.trim() || brand.name;
  if (locale === "ar") return brand.name_ar?.trim() || brand.name_en?.trim() || brand.name;
  return brand.name;
}
