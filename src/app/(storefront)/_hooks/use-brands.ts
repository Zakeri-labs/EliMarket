"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getBrandsAction } from "@/app/_actions/brand-actions";
import type { Brand } from "@/app/_types/database.types";
import { useProducts } from "@/app/(storefront)/_hooks/use-products";

export type BrandWithCount = Brand & { productCount: number };

/** Storefront brands with how many active products each has; brands without products are left out. */
export function useBrands() {
  const brandsQuery = useQuery({
    queryKey: ["brands"],
    queryFn: async () => {
      const result = await getBrandsAction();
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
    staleTime: 60_000,
  });
  const { data: products, isPending: productsPending } = useProducts();

  const brands = useMemo<BrandWithCount[]>(() => {
    const counts = new Map<string, number>();
    for (const p of products ?? []) {
      const id = p.brand_id ?? p.brand?.id;
      if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return (brandsQuery.data ?? [])
      .map((b) => ({ ...b, productCount: counts.get(b.id) ?? 0 }))
      .filter((b) => b.productCount > 0);
  }, [brandsQuery.data, products]);

  return {
    brands,
    allBrands: brandsQuery.data ?? [],
    products: products ?? [],
    isPending: brandsQuery.isPending || productsPending,
    error: brandsQuery.error,
  };
}
