"use client";

import Link from "next/link";
import { useId } from "react";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/app/(storefront)/_components/BrandLogo";
import { useBrands } from "@/app/(storefront)/_hooks/use-brands";
import { cn } from "@/app/utils/cn";
import { useTranslations } from "@/i18n/use-translations";
import { resolveBrandName } from "@/lib/i18n/brand-name";

/** Home-page row of the brands we carry. Hidden until there are at least two brands with products. */
export function BrandsStrip({ className }: { className?: string }) {
  const { t, dir, locale } = useTranslations();
  const { brands, isPending } = useBrands();
  const titleId = useId();
  if (isPending || brands.length < 2) return null;

  return (
    <section dir={dir} className={className} aria-labelledby={titleId}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2
          id={titleId}
          className={cn("text-start text-lg font-semibold sm:text-2xl", locale === "en" && "font-logo")}
        >
          {t("home.ourBrands")}
        </h2>
        <Link href="/brands" className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-accent-gold">
          {t("home.viewAll")}
          <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
        </Link>
      </div>
      <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {brands.map((brand) => {
          const name = resolveBrandName(brand, locale);
          return (
            <li key={brand.id} className="shrink-0 snap-start">
              <Link
                href={`/brands/${brand.slug}`}
                className="group flex w-28 flex-col items-center gap-2 rounded-2xl border border-border bg-card p-2.5 transition-colors hover:border-accent-gold/50 focus-visible:outline-2 focus-visible:outline-offset-2 sm:w-32"
              >
                <BrandLogo brand={brand} name={name} className="aspect-square w-full transition-transform duration-300 group-hover:scale-[1.03]" />
                <span className="w-full truncate text-center text-sm font-medium">{name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
