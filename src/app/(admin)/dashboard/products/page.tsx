import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { getAdminBrandsAction } from "@/app/_actions/brand-actions";
import { getAdminProductsAction, getCategoriesAction } from "@/app/_actions/product-actions";
import { ProductsPageClient } from "./ProductsPageClient";

/**
 * Products, categories and brands are read on the server in parallel and sent with the page.
 * Before, the browser requested them after load as three server actions, which Next.js runs
 * one at a time, each paying for its own auth check and Supabase round trips.
 */
export default async function AdminProductsPage() {
  const [products, categories, brands] = await Promise.all([
    getAdminProductsAction(),
    getCategoriesAction(),
    getAdminBrandsAction(),
  ]);
  const queryClient = new QueryClient();
  if (products.success) queryClient.setQueryData(["admin-products"], products.data);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProductsPageClient
        initial={{
          categories: categories.success ? categories.data : null,
          brands: brands.success ? brands.data : null,
        }}
      />
    </HydrationBoundary>
  );
}
