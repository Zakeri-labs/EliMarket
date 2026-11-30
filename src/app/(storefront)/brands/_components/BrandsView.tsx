"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { BrandLogo } from "@/app/(storefront)/_components/BrandLogo";
import { useBrands } from "@/app/(storefront)/_hooks/use-brands";
import { cn } from "@/app/utils/cn";
import { useTranslations } from "@/i18n/use-translations";
import { resolveBrandName } from "@/lib/i18n/brand-name";

/** All brands we carry, searchable, each linking to its products. */
export function BrandsView() {
  const { t, dir, locale } = useTranslations();
  const { brands, isPending } = useBrands();
  const [query, setQuery] = useState("");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [...brands].sort((a, b) =>
      resolveBrandName(a, locale).localeCompare(resolveBrandName(b, locale), locale),
    );
    if (!q) return list;
    return list.filter((b) => [b.name, b.name_en, b.name_ar, b.slug].some((v) => v?.toLowerCase().includes(q)));
  }, [brands, locale, query]);

  return (
    <main dir={dir} className="py-8 md:py-12">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className={cn("text-2xl font-semibold sm:text-3xl", locale === "en" && "font-logo")}>
            {t("brandsPage.title")}
          </h1>
          <p className="mt-1 text-sm text-text-secondary">{t("brandsPage.subtitle")}</p>
        </div>
        {brands.length > 6 ? (
          <label className="relative block w-full sm:w-72">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("brandsPage.search")}
              aria-label={t("brandsPage.search")}
              className="h-11 w-full rounded-xl border border-border bg-card ps-9 pe-3 text-sm"
            />
          </label>
        ) : null}
      </div>

      {isPending ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3" aria-busy>
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-[var(--skeleton)] motion-reduce:animate-none" />
          ))}
        </ul>
      ) : shown.length === 0 ? (
        <p className="py-16 text-center text-sm text-text-secondary">
          {query ? t("brandsPage.noResults") : t("brandsPage.empty")}
        </p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3">
          {shown.map((brand) => {
            const name = resolveBrandName(brand, locale);
            return (
              <li key={brand.id}>
                <Link
                  href={`/brands/${brand.slug}`}
                  className="group flex h-full flex-col gap-2.5 rounded-2xl border border-border bg-card p-3 transition-colors hover:border-accent-gold/50"
                >
                  <BrandLogo
                    brand={brand}
                    name={name}
                    className="mx-auto aspect-square w-full max-w-24 transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{name}</span>
                    <span className="block text-xs text-muted">
                      {t("brandsPage.productCount", { count: brand.productCount })}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
