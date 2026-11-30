"use client";

import { useQuery } from "@tanstack/react-query";
import { getProductVariantsAction } from "@/app/_actions/product-actions";

/** Every product in the same variant group (size / country / brand versions). */
export function useProductVariants(productId: string) {
  return useQuery({
    queryKey: ["product-variants", productId],
    queryFn: async () => {
      const result = await getProductVariantsAction(productId);
      if (!result.success) throw new Error(result.error);
      return result.data;
    },
    staleTime: 5 * 60_000,
  });
}
