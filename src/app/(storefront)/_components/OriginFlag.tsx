"use client";

import type { Product } from "@/app/_types/database.types";
import { WavingFlag } from "@/components/ui/WavingFlag";
import { useTranslations } from "@/i18n/use-translations";
import { countryCodeFromName, countryName, isCountryCode } from "@/lib/countries";

const ORIGIN_LABEL = /country|origin|کشور|مبدا|مبدأ|منشأ|بلد/i;
const cache = new WeakMap<Product, string | null>();

/** The product's origin country: the admin field when set, else a "Country of origin" spec. */
export function productOriginCode(product: Product): string | null {
  if (cache.has(product)) return cache.get(product) ?? null;
  const code = resolveOrigin(product);
  cache.set(product, code);
  return code;
}

function resolveOrigin(product: Product): string | null {
  if (isCountryCode(product.origin_country)) return product.origin_country.toUpperCase();
  for (const feature of product.features ?? []) {
    const labels = [feature.label, feature.label_en, feature.label_fa, feature.label_ar].filter(Boolean) as string[];
    if (!labels.some((label) => ORIGIN_LABEL.test(label))) continue;
    for (const value of [feature.value_en, feature.value, feature.value_fa, feature.value_ar]) {
      const code = countryCodeFromName(value as string | undefined);
      if (code) return code;
    }
  }
  return null;
}

/** Small framed, waving flag with the country name — shown on the product page. */
export function OriginFlag({ product }: { product: Product }) {
  const { t, locale } = useTranslations();
  const code = productOriginCode(product);
  if (!code) return null;
  const name = countryName(code, locale);

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card/60 p-2.5">
      <span className="shrink-0 overflow-hidden rounded-[5px] ring-1 ring-border">
        <WavingFlag code={code} width={52} label={name} />
      </span>
      <span className="min-w-0 text-start">
        <span className="block text-[11px] text-muted">{t("product.origin")}</span>
        <span className="block truncate text-sm font-medium text-foreground" suppressHydrationWarning>
          {name}
        </span>
      </span>
    </div>
  );
}
