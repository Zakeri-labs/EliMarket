"use client";

import { BrandsStrip } from "@/app/(storefront)/_components/BrandsStrip";
import { BrandCountryFilters } from "@/app/(storefront)/_components/BrandCountryFilters";
import { productOriginCode } from "@/app/(storefront)/_components/OriginFlag";
import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useProducts } from "@/app/(storefront)/_hooks/use-products";
import { useCategories } from "@/app/(storefront)/_hooks/use-categories";
import { FlashDeals } from "@/app/(storefront)/_components/FlashDeals";
import { HeroBanner } from "@/app/(storefront)/_components/HeroBanner";
import { HomeFilterBar } from "@/app/(storefront)/_components/HomeFilterBar";
import { ShopSidebar, type ShopRefine } from "@/app/(storefront)/_components/ShopSidebar";
import { StableProductGrid } from "@/app/(storefront)/_components/StableProductGrid";
import { mockCategories } from "@/app/(storefront)/_mocks/category-mock";
import { mockProducts } from "@/app/(storefront)/_mocks/product-mock";
import { useTranslations } from "@/i18n/use-translations";
import {
  applyHomeFilters,
  type HomePill,
} from "@/lib/products/home-filters";
import { productCompareAtPrice } from "@/lib/products/pricing";
import { categoryDescendantIds } from "@/lib/categories/tree";
import { resolveCategoryName } from "@/lib/i18n/category-name";

type SortKey = "newest" | "price-asc" | "price-desc";

export function HomeDesktop() {
  const { t, locale } = useTranslations();
  const { data: products, isPending } = useProducts();
  const { data: categories, isPending: categoriesPending } = useCategories();

  const categoryList = categories ?? [];
  const catalog = useMemo(
    () => (isPending ? mockProducts(locale) : (products ?? [])),
    [isPending, products, locale],
  );
  const [refine, setRefine] = useState<ShopRefine>({
    inStock: true,
    onCampaign: false,
    organic: false,
  });
  const [pill, setPill] = useState<HomePill | null>(null);
  const [sort, setSort] = useState<SortKey>("newest");
  const [brandId, setBrandId] = useState<string | null>(null);
  const [country, setCountry] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const selectedCategoryIds = useMemo(() => {
    if (!selectedCategoryId) return null;
    return [selectedCategoryId, ...categoryDescendantIds(categoryList, selectedCategoryId)];
  }, [categoryList, selectedCategoryId]);

  const selectedCategorySlugs = useMemo(() => {
    if (!selectedCategoryIds?.length) return null;
    return selectedCategoryIds
      .map((id) => categoryList.find((c) => c.id === id)?.slug)
      .filter((slug): slug is string => Boolean(slug));
  }, [categoryList, selectedCategoryIds]);

  const selectedCategoryName = useMemo(() => {
    if (!selectedCategoryId) return null;
    const cat = categoryList.find((c) => c.id === selectedCategoryId);
    return cat ? resolveCategoryName(cat, locale) : null;
  }, [categoryList, locale, selectedCategoryId]);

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
    const next = applyHomeFilters(catalog, {
      ...refine,
      pill,
      categoryIds: selectedCategoryIds,
      categorySlugs: selectedCategorySlugs,
      brandId,
      country,
      originOf: productOriginCode,
    });
    return [...next].sort((a, b) => {
      if (sort === "price-asc") return Number(a.price) - Number(b.price);
      if (sort === "price-desc") return Number(b.price) - Number(a.price);
      if (pill === "bestsellers") return b.stock - a.stock;
      return b.created_at.localeCompare(a.created_at);
    });
  }, [catalog, refine, pill, sort, selectedCategoryIds, selectedCategorySlugs, brandId, country]);

  /* English: force LTR so sidebar stays physical LEFT (260px column).
     fa/ar: RTL so sidebar sits on the inline-start (right). */
  return (
    <div
      dir={locale === "en" ? "ltr" : "rtl"}
      className="flex flex-row items-start gap-8 py-6"
    >
      <ShopSidebar
        categories={categoriesPending ? mockCategories(locale) : categoryList}
        products={catalog}
        refine={refine}
        onRefineChange={setRefine}
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={setSelectedCategoryId}
        isSkeleton={categoriesPending}
      />
      <div className="min-w-0 flex-1 space-y-8">
        <HeroBanner />
        {!selectedCategoryId && <BrandsStrip />}
        <HomeFilterBar
          pills={pills}
          active={pill}
          onToggle={(id) => setPill((current) => (current === id ? null : id))}
          sort={sort}
          onSort={setSort}
          isSkeleton={isPending}
          extra={
            isPending ? null : (
              <BrandCountryFilters products={catalog} brandId={brandId} onBrand={setBrandId} country={country} onCountry={setCountry} />
            )
          }
        />
        {!selectedCategoryId && <FlashDeals limit={5} />}
        <section id="home-product-grid" className="scroll-mt-40">
          <div className="mb-4 flex min-h-7 items-center justify-between gap-3">
            <h2 className="text-start text-lg font-semibold">
              {selectedCategoryName ?? t("home.allProducts")}
            </h2>
            {selectedCategoryId || pill || brandId || country ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryId(null);
                  setPill(null);
                  setBrandId(null);
                  setCountry(null);
                }}
                className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-accent-gold"
              >
                {t("home.viewAll")}
                <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
              </button>
            ) : null}
          </div>
          <StableProductGrid
            excludeCategoryId={selectedCategoryId}
            products={isPending ? mockProducts(locale).slice(0, 10) : filtered}
            isSkeleton={isPending}
            minSlots={10}
            priorityCount={5}
            className="!grid-cols-5"
          />
        </section>
      </div>
    </div>
  );
}
