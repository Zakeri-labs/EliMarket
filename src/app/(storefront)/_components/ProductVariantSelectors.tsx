"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { Product, ProductVariantOption } from "@/app/_types/database.types";
import { cn } from "@/app/utils/cn";
import { OriginFlag, productOriginCode } from "@/app/(storefront)/_components/OriginFlag";
import { useProductVariants } from "@/app/(storefront)/_hooks/use-product-variants";
import { Price } from "@/components/ui/Price";
import { WavingFlag } from "@/components/ui/WavingFlag";
import { useTranslations } from "@/i18n/use-translations";
import { countryName } from "@/lib/countries";
import { resolveBrandName } from "@/lib/i18n/brand-name";
import { firstFitting, humanizeSlug } from "@/lib/i18n/locale-text";

type Attr = "origin" | "brand" | "size";
const ATTRS: Attr[] = ["origin", "brand", "size"];

const attrOf = (v: ProductVariantOption, a: Attr) =>
  a === "origin" ? v.origin_country ?? "" : a === "brand" ? v.brand_id ?? "" : v.variant_label?.trim() ?? "";

/** Best variant for a new value of one attribute, keeping the other choices when possible. */
function pick(list: ProductVariantOption[], current: ProductVariantOption, a: Attr, value: string) {
  const candidates = list.filter((v) => attrOf(v, a) === value);
  const others = ATTRS.filter((x) => x !== a);
  return (
    candidates.find((v) => others.every((o) => attrOf(v, o) === attrOf(current, o))) ??
    candidates.find((v) => others.some((o) => attrOf(v, o) === attrOf(current, o))) ??
    candidates[0]
  );
}

const CHIP =
  "flex min-h-11 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-start transition-colors duration-200";

/** One option: the current value is plain text (aria-current), the others link to their variant. */
function Chip({ href, active, children }: { href: string | null; active: boolean; children: ReactNode }) {
  if (active || !href) {
    return (
      <span
        aria-current={active ? "true" : undefined}
        className={cn(CHIP, "border-accent-teal bg-accent-teal/10 text-foreground")}
      >
        {children}
      </span>
    );
  }
  return (
    <Link href={href} className={cn(CHIP, "border-border bg-surface text-foreground hover:border-accent-teal/50")}>
      {children}
    </Link>
  );
}

function Row({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-start text-[11px] font-semibold uppercase tracking-wide text-muted">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

/**
 * Variant pickers for a product group (products linked by "Group with" in admin). A row
 * appears only for what differs inside the group: country of origin (waving flags), brand
 * (logos) and size (real size labels only). A product with one origin shows its framed flag.
 */
export function ProductVariantSelectors({ product }: { product: Product }) {
  const { t, dir, locale } = useTranslations();
  const { data: variants, isPending } = useProductVariants(product.id);

  // Until the group is known, hold the space of the single-flag card so nothing jumps.
  if (isPending) return <div className="min-h-[62px]" aria-hidden />;

  const list = variants ?? [];
  const current = list.find((v) => v.id === product.id);
  const varies = (a: Attr) => Boolean(current) && new Set(list.map((v) => attrOf(v, a))).size > 1;
  const showOrigin = varies("origin");
  const showBrand = varies("brand");
  const showSize = varies("size") && list.every((v) => Boolean(v.variant_label?.trim()));
  const values = (a: Attr) => [...new Set(list.map((v) => attrOf(v, a)))];
  const chip = (a: Attr, value: string, children: ReactNode) => {
    if (!current) return null;
    const target = pick(list, current, a, value);
    return (
      <Chip key={value || "none"} active={attrOf(current, a) === value} href={target ? `/products/${target.slug}` : null}>
        {children}
      </Chip>
    );
  };

  return (
    <div dir={dir} className="space-y-3.5">
      {showOrigin ? (
        <Row title={t("product.origin")}>
          {values("origin").map((code) =>
            chip(
              "origin",
              code,
              code ? (
                <>
                  <span className="overflow-hidden rounded-[4px] ring-1 ring-border">
                    <WavingFlag code={code} width={32} label={countryName(code, locale)} />
                  </span>
                  <span className="text-sm font-medium" suppressHydrationWarning>
                    {countryName(code, locale)}
                  </span>
                </>
              ) : (
                <span className="text-sm font-medium text-muted">{t("product.originUnknown")}</span>
              ),
            ),
          )}
        </Row>
      ) : productOriginCode(product) ? (
        <OriginFlag product={product} />
      ) : null}

      {showBrand ? (
        <Row title={t("product.brand")}>
          {values("brand").map((brandId) => {
            const brand = list.find((v) => v.brand_id === brandId)?.brand;
            return chip(
              "brand",
              brandId,
              brand ? (
                <>
                  {brand.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- small brand logo from storage
                    <img
                      src={brand.logo_url}
                      alt=""
                      width={28}
                      height={28}
                      className="h-7 w-7 shrink-0 rounded-md bg-white object-contain p-0.5"
                    />
                  ) : null}
                  <span className="text-sm font-medium">{resolveBrandName(brand, locale)}</span>
                </>
              ) : (
                <span className="text-sm font-medium text-muted">{t("product.brandUnknown")}</span>
              ),
            );
          })}
        </Row>
      ) : null}

      {showSize ? (
        <Row title={t("product.size")}>
          {values("size").map((size) => {
            const v = current ? pick(list, current, "size", size) : undefined;
            if (!v) return null;
            return chip(
              "size",
              size,
              <span className="flex min-w-12 flex-col items-center gap-0.5">
                <span className="text-sm font-semibold">{firstFitting(locale, v.variant_label) || humanizeSlug(v.slug)}</span>
                <Price amount={Number(v.price)} currency={v.currency} className="text-[11px] text-muted" />
              </span>,
            );
          })}
        </Row>
      ) : null}
    </div>
  );
}
