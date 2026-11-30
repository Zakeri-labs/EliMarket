import { StorefrontShell } from "@/app/(storefront)/_components/StorefrontShell";
import { SeedStoreSettings } from "@/app/_hooks/SeedStoreSettings";
import { getStoreSettingsAction } from "@/app/_actions/settings-actions";
import { getCachedHasLiveOffers } from "@/lib/storefront/layout-data";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { getCachedCatalogProducts, getCachedCategories } from "@/lib/storefront/catalog-data";

export default async function StorefrontLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Read the price-visibility setting on the server so the very first paint
  // already knows whether prices are hidden. The client hook still refreshes
  // it, but without this the storefront would render prices and then strip
  // them once the client-side settings query resolves (a visible flash).
  // The catalogue comes from the shared server cache and is handed to React Query above the
  // whole shell, so the header (which also reads products) and every page paint with real
  // products instead of a skeleton that waits for a second request after hydration.
  const [{ data: settings }, hasOffers, products, categories] = await Promise.all([
    getStoreSettingsAction(),
    getCachedHasLiveOffers().catch(() => false),
    getCachedCatalogProducts().catch(() => null),
    getCachedCategories().catch(() => null),
  ]);
  const queryClient = new QueryClient();
  if (products) queryClient.setQueryData(["products"], products);
  if (categories) queryClient.setQueryData(["categories"], categories);

  return (
    <div
      className="flex min-h-0 flex-1 flex-col"
      data-hide-prices={settings.show_prices ? undefined : ""}
    >
      <HydrationBoundary state={dehydrate(queryClient)}>
        <SeedStoreSettings settings={settings} hasOffers={hasOffers}>
          <StorefrontShell storePhone={settings.receipt_store_phone ?? null}>{children}</StorefrontShell>
        </SeedStoreSettings>
      </HydrationBoundary>
    </div>
  );
}
