"use client";

import { resolveBrandName } from "@/lib/i18n/brand-name";
import { ProductVariantSelectors } from "@/app/(storefront)/_components/ProductVariantSelectors";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  Star,
  Store,
  Trash2,
  Truck,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { Product } from "@/app/_types/database.types";
import type { Locale } from "@/i18n/config";
import { useCartStore } from "@/app/_store/cart-store";
import { useWishlistStore } from "@/app/_store/wishlist-store";
import { useStoreSettings } from "@/app/_hooks/use-store-settings";
import { cn } from "@/app/utils/cn";
import { Button } from "@/components/ui/Button";
import { Price } from "@/components/ui/Price";
import { AppIcon } from "@/components/icons/AppIcon";
import { STOREFRONT_CONTAINER_BLEED } from "@/config/layout";
import { FREE_DELIVERY_THRESHOLD } from "@/config/brand";
import { notifyFormSuccess } from "@/app/utils/form-notify";
import { useFormatPrice, useTranslations } from "@/i18n/use-translations";
import { useRichText } from "@/i18n/rich-text";
import { resolveProductDescription } from "@/lib/i18n/product-description";
import { resolveCategoryName } from "@/lib/i18n/category-name";
import { resolveFeatureText } from "@/lib/i18n/product-feature";
import { productNameSnapshot, resolveProductName } from "@/lib/i18n/product-name";
import { productCover } from "@/lib/products/gallery";
import { productCompareAtPrice, productDiscountBadge } from "@/lib/products/pricing";
import { getProductReviewsAction } from "@/app/_actions/review-actions";
import { getProductQuestionsAction } from "@/app/_actions/question-actions";
import { ProductGallery } from "@/app/(storefront)/_components/ProductGallery";
import { SimilarProductsSection } from "@/app/(storefront)/_components/SimilarProductsSection";
import { ProductReviewsSection } from "@/app/(storefront)/_components/ProductReviewsSection";
import { ProductQuestionsSection } from "@/app/(storefront)/_components/ProductQuestionsSection";

type Props = {
  product: Product;
  isSkeleton?: boolean;
};

const SIZE_LABEL_PATTERN =
  /^(weight|size|volume|package|وزن|حجم|اندازه|الوزن|الحجم|الحجم\/الوزن)$/i;

function featureLabelCandidates(feature: NonNullable<Product["features"]>[number]): string[] {
  return [feature.label_en, feature.label_fa, feature.label_ar, feature.label]
    .map((value) => value?.trim() ?? "")
    .filter(Boolean);
}

function resolveProductSubtitle(product: Product, locale: Locale): string | null {
  const sizeFeature = product.features?.find((feature) =>
    featureLabelCandidates(feature).some((label) => SIZE_LABEL_PATTERN.test(label)),
  );
  const sizeValue = sizeFeature ? resolveFeatureText(sizeFeature, locale).value.trim() : "";
  if (sizeValue) return sizeValue;
  if (product.brand?.name) return resolveBrandName(product.brand, locale);
  if (product.category) return resolveCategoryName(product.category, locale);
  return null;
}

function AtAGlanceGrid({
  features,
  locale,
}: {
  features: NonNullable<Product["features"]>;
  locale: Locale;
}) {
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {features.map((feature) => {
        const { label, value } = resolveFeatureText(feature, locale);
        if (!label || !value) return null;
        return (
          <div
            key={feature.id}
            className="min-w-0 rounded-lg border border-line-soft bg-card px-3 py-2 text-start"
          >
            <p className="truncate text-[9.5px] uppercase tracking-wide text-text-faint">
              {label}
            </p>
            <p className="mt-0.5 truncate text-[12px] font-semibold leading-snug">{value}</p>
          </div>
        );
      })}
    </div>
  );
}

function RatingSummary({
  average,
  count,
  questionsCount,
}: {
  average: number;
  count: number;
  questionsCount: number;
}) {
  const { t } = useTranslations();
  if (count <= 0 && questionsCount <= 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-text-dim">
      {count > 0 && (
        <span className="inline-flex items-center gap-1.5">
          <AppIcon icon={Star} size="xs" className="fill-current text-accent-gold" />
          {t("product.reviewsCount", { average: average.toFixed(1), count })}
        </span>
      )}
      {questionsCount > 0 && <span>{t("product.questionsCount", { count: questionsCount })}</span>}
    </div>
  );
}

function DeliveryServiceCard() {
  const { t } = useTranslations();
  const rows = [
    { icon: Truck, title: t("product.sameDayDelivery"), note: t("product.sameDayDeliveryNote") },
    { icon: RotateCcw, title: t("product.easyReturns"), note: t("product.easyReturnsNote") },
    { icon: Store, title: t("product.pickupInStore"), note: t("product.pickupInStoreNote") },
  ];
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-line-soft bg-card p-3">
      <p className="text-[9.5px] font-semibold uppercase tracking-wide text-text-faint">
        {t("product.deliveryServiceTitle")}
      </p>
      {rows.map((row, index) => (
        <div
          key={row.title}
          className={cn(
            "flex items-center gap-2.5",
            index > 0 && "border-t border-line-soft pt-2",
          )}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-bg-tile text-accent-gold">
            <AppIcon icon={row.icon} size="xs" />
          </span>
          <div className="min-w-0 text-start">
            <p className="truncate text-[11.5px] font-semibold">{row.title}</p>
            <p className="truncate text-[10px] text-text-faint">{row.note}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function SpecificationsTable({
  features,
  locale,
}: {
  features: NonNullable<Product["features"]>;
  locale: Locale;
}) {
  return (
    <dl>
      {features.map((feature) => {
        const { label, value } = resolveFeatureText(feature, locale);
        if (!label || !value) return null;
        return (
        <div
          key={feature.id}
          className="flex items-center justify-between gap-4 border-b border-border py-3 text-sm last:border-b-0"
        >
          <dt className="text-muted">{label}</dt>
          <dd className="text-start font-medium">{value}</dd>
        </div>
        );
      })}
    </dl>
  );
}

function ProductCartControl({
  product,
  isSkeleton,
  cover,
}: {
  product: Product;
  isSkeleton?: boolean;
  cover: ReturnType<typeof productCover>;
}) {
  const { t, locale } = useTranslations();
  const addItem = useCartStore((s) => s.addItem);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const cartQuantity = useCartStore(
    (s) => s.items.find((i) => i.productId === product.id)?.quantity ?? 0,
  );
  const inStock = product.stock > 0;

  if (cartQuantity <= 0) {
    return (
      <Button
        type="button"
        fullWidth
        size="md"
        disabled={isSkeleton || !inStock}
        onClick={() => {
          if (isSkeleton || !inStock) return;
          addItem(
            {
              productId: product.id,
              name: resolveProductName(product, locale),
              ...productNameSnapshot(product),
              slug: product.slug,
              price: Number(product.price),
              currency: product.currency,
              imageUrl: cover?.image_url ?? product.image_url,
              blurHash: cover?.blur_hash ?? product.blur_hash,
              stock: product.stock,
            },
            1,
          );
          notifyFormSuccess(t("notifications.addedToCart"));
        }}
      >
        <span className="truncate">
          {inStock ? t("product.addToCartSimple") : t("product.outOfStock")}
        </span>
      </Button>
    );
  }

  return (
    <div className="flex h-11 w-full items-center justify-between rounded-xl border border-border bg-surface-elevated px-2">
      <button
        type="button"
        disabled={isSkeleton}
        aria-label={cartQuantity <= 1 ? t("product.removeFromCart") : undefined}
        onClick={() => {
          if (isSkeleton) return;
          if (cartQuantity <= 1) removeItem(product.id);
          else updateQuantity(product.id, cartQuantity - 1);
        }}
        className="flex h-8 w-9 items-center justify-center text-danger"
      >
        <AppIcon icon={cartQuantity <= 1 ? Trash2 : Minus} size="sm" />
      </button>
      <span className="price-num text-base font-bold">{cartQuantity}</span>
      <button
        type="button"
        disabled={isSkeleton || cartQuantity >= product.stock}
        onClick={() => {
          if (isSkeleton) return;
          updateQuantity(product.id, Math.min(cartQuantity + 1, product.stock || cartQuantity + 1));
        }}
        className="flex h-8 w-9 items-center justify-center text-accent-teal transition-transform duration-200 ease-out hover:scale-110 active:scale-90 disabled:opacity-40 disabled:hover:scale-100"
      >
        <AppIcon icon={Plus} size="sm" />
      </button>
    </div>
  );
}

export function ProductDetailClient({ product, isSkeleton = false }: Props) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const wishlisted = useWishlistStore((s) => s.has(product.id));
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const [descOpen, setDescOpen] = useState(true);
  const [tab, setTab] = useState<"specs" | "reviews" | "questions" | "similar">("specs");
  const { t, locale, dir } = useTranslations();
  const formatPrice = useFormatPrice();
  const rich = useRichText();
  const { showPrices, showProductDetailExtras } = useStoreSettings();

  const { data: reviewsSummary } = useQuery({
    queryKey: ["product-reviews", product.id],
    enabled: !isSkeleton,
    queryFn: async () => {
      const result = await getProductReviewsAction(product.id);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
  });
  const { data: questionsList } = useQuery({
    queryKey: ["product-questions", product.id],
    enabled: !isSkeleton,
    queryFn: async () => {
      const result = await getProductQuestionsAction(product.id);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
  });
  const reviewsCount = reviewsSummary?.count ?? 0;
  const questionsCount = questionsList?.length ?? 0;

  const description =
    resolveProductDescription(product, locale) ?? t("product.noDescription");
  const subtitle = resolveProductSubtitle(product, locale);
  const inStock = product.stock > 0;
  const cover = productCover(product);
  const compareAt = productCompareAtPrice(product);
  const discountBadge = productDiscountBadge(product, formatPrice);
  const badgeLabel = product.campaign?.badge?.trim() || null;
  const buyNowLabel = rich("product.buyNow", {
    price: <Price amount={Number(product.price)} currency={product.currency} />,
  });
  const features = product.features ?? [];
  const glanceFeatures = features.slice(0, 6);
  const categoryName = product.category ? resolveCategoryName(product.category, locale) : null;
  const productName = resolveProductName(product, locale);

  const shareProduct = async () => {
    if (isSkeleton || typeof window === "undefined") return;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: productName, url });
        return;
      }
    } catch {
      return;
    }
    await navigator.clipboard.writeText(url);
  };

  const buyNow = () => {
    if (isSkeleton || !inStock) return;
    const alreadyInCart = useCartStore
      .getState()
      .items.some((i) => i.productId === product.id);
    if (!alreadyInCart) {
      addItem(
        {
          productId: product.id,
          name: productName,
          ...productNameSnapshot(product),
          slug: product.slug,
          price: Number(product.price),
          currency: product.currency,
          imageUrl: cover?.image_url ?? product.image_url,
          blurHash: cover?.blur_hash ?? product.blur_hash,
          stock: product.stock,
        },
        1,
      );
    }
    router.push("/checkout");
  };

  return (
    <main className="flex min-h-0 flex-1 flex-col md:min-h-full md:pb-12" dir={dir}>
      {/* Mobile layout */}
      <div className="flex min-h-0 flex-1 flex-col lg:hidden">
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain">
          <div className={cn("relative", STOREFRONT_CONTAINER_BLEED, isSkeleton && "skeleton")}>
            <div
              className="relative aspect-[4/5] max-h-[46vh] min-h-[280px] w-full bg-transparent"
              aria-busy={isSkeleton}
            >
            <ProductGallery product={product} isSkeleton={isSkeleton} sizes="100vw" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/25 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/15 to-transparent" />
            {!isSkeleton && discountBadge && (
              <span className="absolute start-3 top-16 z-10 rounded-full bg-accent-teal px-2.5 py-0.5 text-[11px] font-bold text-bg-main shadow-sm">
                {discountBadge}
              </span>
            )}
            </div>

            <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 pb-2 pt-3">
              <Link
                href={isSkeleton ? "#" : "/"}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/40 text-white backdrop-blur-sm"
                onClick={(e) => {
                  if (isSkeleton) e.preventDefault();
                }}
                aria-label={t("common.back")}
              >
                <AppIcon icon={ChevronLeft} size="sm" className="rtl:rotate-180" />
              </Link>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  disabled={isSkeleton}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/40 text-white backdrop-blur-sm"
                  aria-label={t("product.share")}
                  onClick={() => void shareProduct()}
                >
                  <AppIcon icon={Share2} size="xs" />
                </button>
                <button
                  type="button"
                  disabled={isSkeleton}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/40 backdrop-blur-sm ${wishlisted ? "text-red-400" : "text-white"}`}
                  aria-label={t("product.wishlist")}
                  onClick={() =>
                    toggleWishlist({
                      productId: product.id,
                      name: productName,
                      slug: product.slug,
                      imageUrl: cover?.image_url ?? product.image_url,
                    })
                  }
                >
                  <AppIcon icon={Heart} size="xs" />
                </button>
              </div>
            </div>

          </div>

          <div className={cn("relative z-10 -mt-6 rounded-t-3xl bg-background px-4 pb-4 pt-5", isSkeleton && "skeleton")}>
            <div className="space-y-3.5">
            {isSkeleton ? <div className="target absolute inset-0 z-10 rounded-2xl" /> : null}
            <div>
              {(badgeLabel || product.sku) && (
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  {badgeLabel && (
                    <span className="inline-block rounded-md border border-gold-wash-border bg-gold-wash-bg px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-gold">
                      {badgeLabel}
                    </span>
                  )}
                  {product.sku && (
                    <span className="font-mono text-[10px] text-text-dim">
                      {t("product.sku", { sku: product.sku })}
                    </span>
                  )}
                </div>
              )}
              <h1
                className={cn(
                  "text-start text-xl font-bold leading-tight",
                  locale === "en" && "font-logo",
                )}
              >
                {productName}
              </h1>
              {subtitle && <p className="mt-1 text-start text-[13px] text-muted">{subtitle}</p>}
              <div className="mt-1.5">
                <RatingSummary
                  average={reviewsSummary?.average ?? 0}
                  count={reviewsCount}
                  questionsCount={questionsCount}
                />
              </div>
            </div>

            {!isSkeleton ? <ProductVariantSelectors product={product} /> : null}

            <div>
              <div className="flex items-start justify-between gap-4">
                {showPrices ? (
                  <div data-price className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <Price
                      amount={Number(product.price)}
                      currency={product.currency}
                      className="text-start text-2xl font-bold tracking-tight text-accent-teal"
                    />
                    {compareAt != null && (
                      <Price
                        amount={compareAt}
                        currency={product.currency}
                        className="text-start text-[13px] text-muted line-through"
                      />
                    )}
                    {discountBadge && (
                      <span className="rounded-full bg-accent-teal px-2 py-0.5 text-[11px] font-semibold text-bg-main">
                        {discountBadge}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-[13px] text-muted">{t("store.pricesHidden")}</p>
                )}
                {inStock ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-accent">
                    <AppIcon icon={CheckCircle2} size="xs" />
                    {t("product.inStock")}
                  </span>
                ) : (
                  <span className="shrink-0 text-[13px] text-danger">{t("product.outOfStock")}</span>
                )}
              </div>
              {showPrices && (
                <p data-price className="mt-0.5 text-start text-[11px] text-muted">{t("product.vatIncluded")}</p>
              )}
              {inStock && (
                <p className="mt-2 flex items-center gap-2 text-start text-[11.5px] text-text-faint">
                  <AppIcon icon={Truck} size="xs" className="text-accent-gold" />
                  {rich("product.freeDeliveryOver", {
                    amount: <Price amount={FREE_DELIVERY_THRESHOLD} />,
                  })}
                </p>
              )}
            </div>

            <DeliveryServiceCard />

            {glanceFeatures.length > 0 && (
              <div>
                <p className="mb-1.5 text-start text-[10px] font-semibold uppercase tracking-wide text-muted">
                  {t("product.atAGlance")}
                </p>
                <AtAGlanceGrid features={glanceFeatures} locale={locale} />
              </div>
            )}

            <div className="h-px bg-border" />

            <div>
              <button
                type="button"
                disabled={isSkeleton}
                className="flex w-full items-center justify-between py-1 text-[13px] font-semibold"
                onClick={() => {
                  if (isSkeleton) return;
                  setDescOpen(!descOpen);
                }}
              >
                <span className="text-start">{t("product.description")}</span>
                <AppIcon
                  icon={ChevronDown}
                  size="xs"
                  className={cn("text-muted transition-transform", descOpen && "rotate-180")}
                />
              </button>
              {descOpen && (
                <p className="mt-1.5 text-start text-[13px] leading-6 text-muted">{description}</p>
              )}
            </div>

            {showProductDetailExtras && (
              <>
                <div>
                  <div className="flex gap-5 overflow-x-auto whitespace-nowrap border-b border-border text-sm font-medium">
                    <button
                      type="button"
                      className={cn(
                        "-mb-px shrink-0 border-b-2 pb-2.5",
                        tab === "specs" ? "border-accent-teal text-accent-teal" : "border-transparent text-muted",
                      )}
                      onClick={() => setTab("specs")}
                    >
                      {t("product.features")}
                    </button>
                    <button
                      type="button"
                      className={cn(
                        "-mb-px shrink-0 border-b-2 pb-2.5",
                        tab === "reviews" ? "border-accent-teal text-accent-teal" : "border-transparent text-muted",
                      )}
                      onClick={() => setTab("reviews")}
                    >
                      {t("product.reviewsTab", { count: reviewsCount })}
                    </button>
                    <button
                      type="button"
                      className={cn(
                        "-mb-px shrink-0 border-b-2 pb-2.5",
                        tab === "questions" ? "border-accent-teal text-accent-teal" : "border-transparent text-muted",
                      )}
                      onClick={() => setTab("questions")}
                    >
                      {t("product.questionsTab", { count: questionsCount })}
                    </button>
                    <button
                      type="button"
                      className={cn(
                        "-mb-px shrink-0 border-b-2 pb-2.5",
                        tab === "similar" ? "border-accent-teal text-accent-teal" : "border-transparent text-muted",
                      )}
                      onClick={() => setTab("similar")}
                    >
                      {t("product.similarProducts")}
                    </button>
                  </div>
                  <div className="pt-4">
                    {tab === "specs" &&
                      (features.length > 0 ? (
                        <SpecificationsTable features={features} locale={locale} />
                      ) : (
                        <p className="py-4 text-center text-sm text-muted">{t("product.noFeatures")}</p>
                      ))}
                    {tab === "reviews" && (
                      <ProductReviewsSection productId={product.id} productSlug={product.slug} />
                    )}
                    {tab === "questions" && (
                      <ProductQuestionsSection productId={product.id} productSlug={product.slug} />
                    )}
                    {tab === "similar" && (
                      <SimilarProductsSection
                        categoryId={product.category_id}
                        excludeProductId={product.id}
                      />
                    )}
                  </div>
                </div>

                {product.category_id && (
                  <div>
                    <div className="mb-2 flex items-baseline gap-3">
                      <p className="text-start text-sm font-bold">
                        {t("product.frequentlyBoughtTogether")}
                      </p>
                      <button
                        type="button"
                        className="ms-auto text-xs text-accent-teal"
                        onClick={() => setTab("similar")}
                      >
                        {t("product.seeAll")}
                      </button>
                    </div>
                    <SimilarProductsSection
                      categoryId={product.category_id}
                      excludeProductId={product.id}
                      limit={3}
                    />
                  </div>
                )}
              </>
            )}
            </div>
          </div>
        </div>

        <div className={cn("shrink-0 border-t border-border bg-background px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]", isSkeleton && "skeleton")}>
          <ProductCartControl product={product} isSkeleton={isSkeleton} cover={cover} />
        </div>
      </div>

      {/* Desktop layout */}
      <div className={cn("hidden lg:block", isSkeleton && "skeleton")} aria-busy={isSkeleton}>
        <nav className="mb-4 flex items-center gap-1.5 text-xs text-muted lg:pt-4">
          <Link href={isSkeleton ? "#" : "/"} className="hover:text-foreground">
            {t("product.breadcrumbHome")}
          </Link>
          {categoryName && product.category && (
            <>
              <AppIcon icon={ChevronLeft} size="xs" className="rotate-180 rtl:rotate-0" />
              <Link
                href={isSkeleton ? "#" : `/categories/${product.category.slug}`}
                className="hover:text-foreground"
              >
                {categoryName}
              </Link>
            </>
          )}
          <AppIcon icon={ChevronLeft} size="xs" className="rotate-180 rtl:rotate-0" />
          <span className="truncate text-foreground">{productName}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-[1.05fr_1fr_0.82fr] lg:gap-8">
          {/* Column 1: gallery */}
          <div className="relative lg:sticky lg:top-24 lg:self-start">
            {!isSkeleton && discountBadge && (
              <span className="absolute start-3 top-3 z-10 rounded-full bg-accent-teal px-2.5 py-0.5 text-[11px] font-bold text-bg-main shadow-sm">
                {discountBadge}
              </span>
            )}
            {!isSkeleton && (
              <div className="absolute end-3 top-3 z-10 flex flex-col gap-2">
                <button
                  type="button"
                  aria-label={t("product.wishlist")}
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/40 backdrop-blur-sm",
                    wishlisted ? "text-red-400" : "text-accent-gold",
                  )}
                  onClick={() =>
                    toggleWishlist({
                      productId: product.id,
                      name: productName,
                      slug: product.slug,
                      imageUrl: cover?.image_url ?? product.image_url,
                    })
                  }
                >
                  <AppIcon icon={Heart} size="xs" />
                </button>
                <button
                  type="button"
                  aria-label={t("product.share")}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/40 text-white backdrop-blur-sm"
                  onClick={() => void shareProduct()}
                >
                  <AppIcon icon={Share2} size="xs" />
                </button>
              </div>
            )}
            <ProductGallery
              product={product}
              isSkeleton={isSkeleton}
              sizes="50vw"
              showThumbs
              thumbsLayout="start"
            />
          </div>

          {/* Column 2: title, meta, size, at-a-glance, description */}
          <div className="relative flex flex-col gap-3.5">
            {isSkeleton ? <div className="target absolute inset-0 z-10 rounded-2xl" /> : null}
            <div>
              {(badgeLabel || product.sku) && (
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  {badgeLabel && (
                    <span className="inline-block rounded-md border border-gold-wash-border bg-gold-wash-bg px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-gold">
                      {badgeLabel}
                    </span>
                  )}
                  {product.sku && (
                    <span className="font-mono text-[10px] text-text-dim">
                      {t("product.sku", { sku: product.sku })}
                    </span>
                  )}
                </div>
              )}
              <h1 className={cn("text-2xl font-bold leading-tight", locale === "en" && "font-logo")}>{productName}</h1>
              {subtitle && <p className="mt-1 text-[13px] text-muted">{subtitle}</p>}
              <div className="mt-1.5">
                <RatingSummary
                  average={reviewsSummary?.average ?? 0}
                  count={reviewsCount}
                  questionsCount={questionsCount}
                />
              </div>
            </div>

            {!isSkeleton ? <ProductVariantSelectors product={product} /> : null}

            {glanceFeatures.length > 0 && (
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
                  {t("product.atAGlance")}
                </p>
                <AtAGlanceGrid features={glanceFeatures} locale={locale} />
              </div>
            )}

            <div className="border-t border-line-soft pt-3.5">
              <p className="mb-1 text-[13px] font-semibold">{t("product.description")}</p>
              <p className="text-[13px] leading-6 text-muted">{description}</p>
            </div>
          </div>

          {/* Column 3: price + buy box + delivery & service */}
          <div className="relative flex flex-col gap-3.5 lg:sticky lg:top-24 lg:self-start">
            {isSkeleton ? <div className="target absolute inset-0 z-10 rounded-2xl" /> : null}
            <div className="space-y-3.5 rounded-2xl border border-gold-hairline bg-card p-3.5">
              {showPrices ? (
                <div data-price>
                  {compareAt != null && (
                    <div className="mb-1 flex items-center gap-2">
                      <Price
                        amount={compareAt}
                        currency={product.currency}
                        className="text-[13px] text-muted line-through"
                      />
                      {discountBadge && (
                        <span className="rounded-md bg-accent-teal px-1.5 py-0.5 text-[10px] font-bold text-bg-main">
                          {discountBadge}
                        </span>
                      )}
                    </div>
                  )}
                  <Price
                    amount={Number(product.price)}
                    currency={product.currency}
                    className="text-[22px] font-bold text-accent-teal"
                  />
                  <p className="mt-0.5 text-[10px] text-text-faint">{t("product.vatIncluded")}</p>
                </div>
              ) : (
                <p className="text-[13px] text-muted">{t("store.pricesHidden")}</p>
              )}

              <div className="space-y-1.5 border-b border-line-soft pb-3">
                {inStock ? (
                  <p className="flex items-center gap-2 text-[13px] font-medium text-accent-teal">
                    <AppIcon icon={CheckCircle2} size="xs" />
                    {t("product.inStock")}
                  </p>
                ) : (
                  <p className="flex items-center gap-2 text-[13px] font-medium text-danger">
                    {t("product.outOfStock")}
                  </p>
                )}
                <p className="flex items-center gap-2 text-[11.5px] text-text-faint">
                  <AppIcon icon={Truck} size="xs" className="text-accent-gold" />
                  {rich("product.freeDeliveryOver", {
                    amount: <Price amount={FREE_DELIVERY_THRESHOLD} />,
                  })}
                </p>
              </div>

              <ProductCartControl product={product} isSkeleton={isSkeleton} cover={cover} />
              {showPrices && (
                <button
                  type="button"
                  data-price
                  disabled={isSkeleton || !inStock}
                  onClick={buyNow}
                  className="flex h-10 w-full items-center justify-center rounded-xl border border-gold-wash-border text-[13px] font-semibold text-[#e0d6bd] disabled:opacity-50"
                >
                  {buyNowLabel}
                </button>
              )}
            </div>

            <DeliveryServiceCard />
          </div>
        </div>

        {showProductDetailExtras && (
          <>
            <div className="mt-10 lg:mt-14">
              <div className="flex gap-6 border-b border-border text-sm font-medium">
                <button
                  type="button"
                  className={cn(
                    "-mb-px border-b-2 pb-3",
                    tab === "specs" ? "border-accent-teal text-accent-teal" : "border-transparent text-muted",
                  )}
                  onClick={() => setTab("specs")}
                >
                  {t("product.features")}
                </button>
                <button
                  type="button"
                  className={cn(
                    "-mb-px border-b-2 pb-3",
                    tab === "reviews" ? "border-accent-teal text-accent-teal" : "border-transparent text-muted",
                  )}
                  onClick={() => setTab("reviews")}
                >
                  {t("product.reviewsTab", { count: reviewsCount })}
                </button>
                <button
                  type="button"
                  className={cn(
                    "-mb-px border-b-2 pb-3",
                    tab === "questions" ? "border-accent-teal text-accent-teal" : "border-transparent text-muted",
                  )}
                  onClick={() => setTab("questions")}
                >
                  {t("product.questionsTab", { count: questionsCount })}
                </button>
                <button
                  type="button"
                  className={cn(
                    "-mb-px border-b-2 pb-3",
                    tab === "similar" ? "border-accent-teal text-accent-teal" : "border-transparent text-muted",
                  )}
                  onClick={() => setTab("similar")}
                >
                  {t("product.similarProducts")}
                </button>
              </div>
              <div className="pt-6">
                {tab === "specs" &&
                  (features.length > 0 ? (
                    <div className="max-w-xl">
                      <SpecificationsTable features={features} locale={locale} />
                    </div>
                  ) : (
                    <p className="py-4 text-sm text-muted">{t("product.noFeatures")}</p>
                  ))}
                {tab === "reviews" && (
                  <div className="max-w-xl">
                    <ProductReviewsSection productId={product.id} productSlug={product.slug} />
                  </div>
                )}
                {tab === "questions" && (
                  <div className="max-w-xl">
                    <ProductQuestionsSection productId={product.id} productSlug={product.slug} />
                  </div>
                )}
                {tab === "similar" && (
                  <SimilarProductsSection
                    categoryId={product.category_id}
                    excludeProductId={product.id}
                  />
                )}
              </div>
            </div>

            {product.category_id && (
              <div className="mt-10 lg:mt-14">
                <div className="mb-3 flex items-baseline gap-3">
                  <p className="text-sm font-bold">{t("product.frequentlyBoughtTogether")}</p>
                  <button
                    type="button"
                    className="ms-auto text-xs text-accent-teal"
                    onClick={() => setTab("similar")}
                  >
                    {t("product.seeAll")}
                  </button>
                </div>
                <SimilarProductsSection
                  categoryId={product.category_id}
                  excludeProductId={product.id}
                  limit={3}
                />
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
