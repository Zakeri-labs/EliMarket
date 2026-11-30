"use client";

import { BrandsStrip } from "@/app/(storefront)/_components/BrandsStrip";
import { BrandCountryFilters } from "@/app/(storefront)/_components/BrandCountryFilters";
import { productOriginCode } from "@/app/(storefront)/_components/OriginFlag";
import { useMemo, useState } from "react";
import { useProducts } from "@/app/(storefront)/_hooks/use-products";
import { CategoryGrid } from "@/app/(storefront)/_components/CategoryGrid";
import { FilterSheet } from "@/app/(storefront)/_components/FilterSheet";
import { FlashDeals } from "@/app/(storefront)/_components/FlashDeals";
import { HeroCarousel } from "@/app/(storefront)/_components/HeroCarousel";
import { HomeFilterBar } from "@/app/(storefront)/_components/HomeFilterBar";
import { LocationBar, SearchBar } from "@/app/(storefront)/_components/HomeSections";
import type { ShopRefine } from "@/app/(storefront)/_components/ShopSidebar";
import { StableProductGrid } from "@/app/(storefront)/_components/StableProductGrid";
import { StoreClock } from "@/app/(storefront)/_components/StoreClock";
import { mockProducts } from "@/app/(storefront)/_mocks/product-mock";
import { useTranslations } from "@/i18n/use-translations";
import { applyHomeFilters, isOrganicProduct, type HomePill } from "@/lib/products/home-filters";
import { productCompareAtPrice } from "@/lib/products/pricing";

type SortKey = "newest" | "price-asc" | "price-desc";

const DEFAULT_REFINE: ShopRefine = { inStock: true, onCampaign: false, organic: false };

export function HomeMobile() {
  const { t, locale, dir } = useTranslations();
  const { data: products, isPending, error } = useProducts();
  const catalog = useMemo(
    () => (isPending ? mockProducts(locale) : (products ?? [])),
    [isPending, products, locale],
  );

  const [refine, setRefine] = useState<ShopRefine>(DEFAULT_REFINE);
  const [pill, setPill] = useState<HomePill | null>(null);
  const [sort, setSort] = useState<SortKey>("newest");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [brandId, setBrandId] = useState<string | null>(null);
  const [country, setCountry] = useState<string | null>(null);

  const togglePill = (id: HomePill) =>
    setPill((current) => (current === id ? null : id));

  const resetFilters = () => {
    setRefine(DEFAULT_REFINE);
    setPill(null);
    setSort("newest");
    setBrandId(null);
    setCountry(null);
  };

  const pills = useMemo(() => {
    const list = catalog;
    return [
      { id: "campaigns" as const, count: list.filter((p) => p.campaign).length },
      { id: "newest" as const, count: list.length },
      { id: "bestsellers" as const, count: Math.min(list.length, 30) },
      {
        id: "discounted" as const,
        count: list.filter((p) => productCompareAtPrice(p) != null || p.campaign).length,
      },
      { id: "under1" as const, count: list.filter((p) => Number(p.price) < 1).length },
      {
        id: "local" as const,
        count: list.filter((p) => p.category?.slug?.includes("produce")).length,
      },
    ];
  }, [catalog]);

  const filtered = useMemo(() => {
    const next = applyHomeFilters(catalog, { ...refine, pill, brandId, country, originOf: productOriginCode });
    return [...next].sort((a, b) => {
      if (sort === "price-asc") return Number(a.price) - Number(b.price);
      if (sort === "price-desc") return Number(b.price) - Number(a.price);
      if (pill === "bestsellers") return b.stock - a.stock;
      return b.created_at.localeCompare(a.created_at);
    });
  }, [catalog, refine, pill, sort, brandId, country]);

  const refineCounts = useMemo(
    () => ({
      inStock: catalog.filter((p) => p.stock > 0).length,
      onCampaign: catalog.filter((p) => p.campaign).length,
      organic: catalog.filter(isOrganicProduct).length,
    }),
    [catalog],
  );

  const activeFilterCount =
    Number(refine.inStock) + Number(refine.onCampaign) + Number(refine.organic) + Number(Boolean(brandId)) + Number(Boolean(country));

  return (
    <div className="space-y-6 py-4">
      <div className="space-y-3">
        <LocationBar />
        <SearchBar />
      </div>
      <HeroCarousel />
      <CategoryGrid />
      <BrandsStrip />
      <div dir={dir}>
        <StoreClock layout="inline" />
      </div>
      <div dir={dir}>
        <HomeFilterBar
          pills={pills}
          active={pill}
          onToggle={togglePill}
          sort={sort}
          onSort={setSort}
          onOpenFilters={() => setSheetOpen(true)}
          filterCount={activeFilterCount}
          isSkeleton={isPending}
        />
      </div>
      <FlashDeals />
      <section dir={dir}>
        <h2 className="mb-4 min-h-7 text-start text-base font-bold sm:text-lg">
          {t("home.allProducts")}
        </h2>
        {error && !isPending ? (
          <p className="rounded-2xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
            {error.message}
          </p>
        ) : (
          <StableProductGrid
            products={isPending ? mockProducts(locale) : filtered}
            isSkeleton={isPending}
            minSlots={6}
            priorityCount={4}
          />
        )}
      </section>

      <FilterSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        pills={pills}
        activePill={pill}
        onTogglePill={togglePill}
        sort={sort}
        onSort={setSort}
        refine={refine}
        onRefineChange={setRefine}
        refineCounts={refineCounts}
        resultCount={filtered.length}
        onReset={resetFilters}
        extra={
          <BrandCountryFilters layout="sheet" products={catalog} brandId={brandId} onBrand={setBrandId} country={country} onCountry={setCountry} />
        }
      />
    </div>
  );
}
