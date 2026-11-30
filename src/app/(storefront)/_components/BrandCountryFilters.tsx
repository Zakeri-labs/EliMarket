"use client";

import { resolveBrandName } from "@/lib/i18n/brand-name";
import { useMemo } from "react";
import type { Product } from "@/app/_types/database.types";
import { cn } from "@/app/utils/cn";
import { productOriginCode } from "@/app/(storefront)/_components/OriginFlag";
import { Select } from "@/components/ui/Select";
import { useTranslations } from "@/i18n/use-translations";
import { countryName, countrySearchText, flagSrc } from "@/lib/countries";

type Props = {
  products: Product[];
  brandId: string | null;
  onBrand: (id: string | null) => void;
  country: string | null;
  onCountry: (code: string | null) => void;
  className?: string;
  /** "bar": compact dropdowns in the home filter row; "sheet": full-width rows in the mobile sheet. */
  layout?: "bar" | "sheet";
};

/** Brand and country-of-origin filters, built from the products actually in the catalogue. */
export function BrandCountryFilters({ products, brandId, onBrand, country, onCountry, className, layout = "bar" }: Props) {
  const { t, locale } = useTranslations();

  const brands = useMemo(() => {
    const map = new Map<string, { id: string; name: string; logo: string | null; count: number }>();
    for (const p of products) {
      if (!p.brand) continue;
      const entry = map.get(p.brand.id) ?? { id: p.brand.id, name: resolveBrandName(p.brand, locale), logo: p.brand.logo_url, count: 0 };
      entry.count += 1;
      map.set(p.brand.id, entry);
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, locale));
  }, [products, locale]);

  const countries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      const code = productOriginCode(p);
      if (code) counts.set(code, (counts.get(code) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([code, count]) => ({ code, name: countryName(code, locale), count }))
      .sort((a, b) => a.name.localeCompare(b.name, locale));
  }, [products, locale]);

  const showBrands = brands.length > 1 || Boolean(brandId);
  const showCountries = countries.length > 1 || Boolean(country);
  if (!showBrands && !showCountries) return null;

  const selectClass = layout === "bar" ? "!w-auto min-h-8 max-w-48 py-1 text-xs" : "w-full";

  return (
    <div className={cn(layout === "bar" ? "flex items-center gap-2" : "space-y-3", className)}>
      {showBrands ? (
        <label className={cn(layout === "sheet" && "block space-y-1.5")}>
          {layout === "sheet" ? <span className="text-xs font-medium text-muted">{t("product.brand")}</span> : null}
          <Select
            aria-label={t("product.brand")}
            className={selectClass}
            value={brandId ?? ""}
            onChange={(e) => onBrand(e.target.value || null)}
          >
            <option value="">{t("home.allBrands")}</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id} data-search={b.name}>
                <span className="flex min-w-0 items-center gap-2">
                  {b.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element -- tiny brand logo
                    <img src={b.logo} alt="" width={18} height={18} className="h-[18px] w-[18px] shrink-0 rounded bg-white object-contain" />
                  ) : null}
                  <span className="truncate">{b.name}</span>
                  <span className="ms-auto shrink-0 tabular-nums text-muted">{b.count}</span>
                </span>
              </option>
            ))}
          </Select>
        </label>
      ) : null}
      {showCountries ? (
        <label className={cn(layout === "sheet" && "block space-y-1.5")}>
          {layout === "sheet" ? <span className="text-xs font-medium text-muted">{t("product.origin")}</span> : null}
          <Select
            aria-label={t("product.origin")}
            className={selectClass}
            value={country ?? ""}
            onChange={(e) => onCountry(e.target.value || null)}
          >
            <option value="">{t("home.allCountries")}</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code} data-search={countrySearchText(c.code)}>
                <span className="flex min-w-0 items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG flag */}
                  <img src={flagSrc(c.code)} alt="" width={20} height={15} className="h-[15px] w-5 shrink-0 rounded-[2px] object-cover ring-1 ring-black/10" />
                  <span className="truncate">{c.name}</span>
                  <span className="ms-auto shrink-0 tabular-nums text-muted">{c.count}</span>
                </span>
              </option>
            ))}
          </Select>
        </label>
      ) : null}
    </div>
  );
}
