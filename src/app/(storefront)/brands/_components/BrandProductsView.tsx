"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/app/(storefront)/_components/BrandLogo";
import { StableProductGrid } from "@/app/(storefront)/_components/StableProductGrid";
import { useBrands } from "@/app/(storefront)/_hooks/use-brands";
import { cn } from "@/app/utils/cn";
import { useTranslations } from "@/i18n/use-translations";
import { resolveBrandName } from "@/lib/i18n/brand-name";

/** One brand: its logo and every product of that brand. */
export function BrandProductsView({ slug }: { slug: string }) {
  const { t, dir, locale } = useTranslations();
  const { allBrands, products, isPending } = useBrands();
  const brand = allBrands.find((b) => b.slug === slug);
  const items = useMemo(
    () => (brand ? products.filter((p) => (p.brand_id ?? p.brand?.id) === brand.id) : []),
    [brand, products],
  );
  const name = brand ? resolveBrandName(brand, locale) : "";

  return (
    <main dir={dir} className="py-8 md:py-12">
      <Link
        href="/brands"
        className="mb-5 inline-flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
        {t("brandsPage.title")}
      </Link>
      {isPending ? (
        <div className="mb-6 flex items-center gap-4" aria-busy>
          <span className="size-16 animate-pulse rounded-xl bg-[var(--skeleton)] motion-reduce:animate-none" />
          <span className="h-7 w-40 animate-pulse rounded-lg bg-[var(--skeleton)] motion-reduce:animate-none" />
        </div>
      ) : brand ? (
        <div className="mb-6 flex items-center gap-4">
          <BrandLogo brand={brand} name={name} className="size-16 shrink-0 ring-1 ring-border" />
          <div className="min-w-0">
            <h1 className={cn("truncate text-2xl font-semibold", locale === "en" && "font-logo")}>{name}</h1>
            <p className="text-sm text-text-secondary">{t("brandsPage.productCount", { count: items.length })}</p>
          </div>
        </div>
      ) : (
        <p className="py-16 text-center text-sm text-text-secondary">{t("brandsPage.notFound")}</p>
      )}
      {isPending || brand ? (
        <StableProductGrid
          products={items}
          isSkeleton={isPending}
          minSlots={6}
          priorityCount={4}
          emptyMessage={t("brandsPage.noProducts")}
        />
      ) : null}
    </main>
  );
}
