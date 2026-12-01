"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useEffect, useId, useMemo, useState, type RefObject } from "react";
import { ArrowRight } from "lucide-react";
import { useCategories } from "@/app/(storefront)/_hooks/use-categories";
import { useProducts } from "@/app/(storefront)/_hooks/use-products";
import { cn } from "@/app/utils/cn";
import { StorefrontImage } from "@/components/ui/StorefrontImage";
import { useTranslations } from "@/i18n/use-translations";
import { resolveCategoryImage } from "@/lib/categories/image";
import { categoryAndDescendantSlugs, topLevelCategories } from "@/lib/categories/tree";
import { resolveCategoryName } from "@/lib/i18n/category-name";

/**
 * Empty cells left in a grid's last row: `columns - (count % columns)`, or 0 when the row is full.
 * Reads the live column count, so it follows every breakpoint.
 */
export function useTrailingCells(gridRef: RefObject<HTMLElement | null>, count: number) {
  const [columns, setColumns] = useState(0);
  const hasItems = count > 0;
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const read = () => {
      const template = getComputedStyle(el).gridTemplateColumns;
      // "none" = grid not laid out (hidden): no columns, so no filler.
      setColumns(template === "none" ? 0 : template.split(" ").filter(Boolean).length);
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
    // Re-attach once there is something to fill (the grid may mount after the first render).
  }, [gridRef, hasItems]);
  if (!columns || count === 0) return 0;
  const rest = count % columns;
  return rest === 0 ? 0 : columns - rest;
}

type Props = {
  /** Number of empty cells to cover (from useTrailingCells). */
  span: number;
  /** Category the visitor is already looking at — not suggested again. */
  excludeCategoryId?: string | null;
};

/** Fills the empty end of a product grid's last row with category shortcuts, so a lone card never sits beside a gap. */
export function GridRowFiller({ span, excludeCategoryId }: Props) {
  const { messages: m, locale } = useTranslations();
  const { data: categories } = useCategories();
  const { data: products } = useProducts();
  const titleId = useId();

  const picks = useMemo(
    () =>
      topLevelCategories(categories ?? [])
        .filter((c) => c.id !== excludeCategoryId)
        // Only aisles that actually have products, so a shortcut never opens an empty page.
        .filter((c) => {
          if (!products) return true;
          const slugs = new Set(categoryAndDescendantSlugs(categories ?? [], c.slug));
          return products.some((p) => p.category && slugs.has(p.category.slug));
        })
        .sort((a, b) => a.sort_order - b.sort_order)
        .slice(0, span === 1 ? 2 : Math.min(8, span * 2)),
    [categories, products, excludeCategoryId, span],
  );

  if (span < 1) return null;
  const spanStyle = { gridColumn: `span ${span} / span ${span}` };
  // Until categories arrive, hold the cells so the row does not shift when the tile appears.
  if (!categories) return <div style={spanStyle} className="animate-pulse rounded-xl bg-[var(--skeleton)] motion-reduce:animate-none" aria-hidden />;
  if (picks.length === 0) return null;
  const compact = span === 1;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      style={spanStyle}
      // The visible tile is absolutely placed: the product cards alone set the row height, the tile never stretches them.
      className="relative min-h-[12rem] rounded-xl border border-border-subtle bg-bg-card"
      role="group"
      aria-labelledby={titleId}
    >
      <div className="absolute inset-0 flex flex-col overflow-hidden p-4">
      <p id={titleId} className="text-sm font-semibold text-text-primary">
        {m.home.gridFillerTitle}
      </p>
      {compact ? null : <p className="mt-0.5 text-xs text-text-secondary">{m.home.gridFillerBody}</p>}

      <ul
        className={cn(
          "mt-3 grid flex-1 content-start gap-2",
          compact ? "grid-cols-2 gap-1.5" : span >= 4 ? "grid-cols-4" : span === 3 ? "grid-cols-3" : "grid-cols-2",
        )}
      >
        {picks.map((cat) => {
          const src = resolveCategoryImage(cat);
          const name = resolveCategoryName(cat, locale);
          return (
            <li key={cat.id} className="min-w-0">
              <Link
                href={`/categories/${cat.slug}`}
                title={name}
                className={cn(
                  "group flex items-center gap-2 rounded-lg bg-bg-tile p-2 transition-colors hover:ring-1 hover:ring-border-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-primary",
                  compact && "h-full flex-col justify-center gap-1 text-center",
                )}
              >
                {src ? (
                  <StorefrontImage
                    src={src}
                    alt=""
                    width={40}
                    height={40}
                    withBlur={false}
                    wrapperClassName="relative h-10 w-10 shrink-0 overflow-hidden"
                    className="h-10 w-10 shrink-0 object-contain transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none"
                  />
                ) : null}
                <span className={cn("min-w-0 text-xs font-medium leading-4 text-text-primary", "line-clamp-2")}>
                  {name}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <Link
        href="/categories"
        className="mt-auto inline-flex min-h-9 items-center gap-1.5 self-start pt-2 text-xs font-semibold text-accent-gold underline-offset-2 hover:underline"
      >
        {m.home.gridFillerAll}
        <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden />
      </Link>
      </div>
    </motion.div>
  );
}
