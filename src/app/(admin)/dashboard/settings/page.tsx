import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { getAiSettingsAction } from "@/app/_actions/ai-settings-actions";
import { getStoreSettingsAction } from "@/app/_actions/settings-actions";
import { SettingsClient } from "./SettingsClient";

/** Store settings and AI settings are read on the server in parallel and sent with the page. */
export default async function AdminSettingsPage() {
  const queryClient = new QueryClient();
  const [store, ai] = await Promise.all([
    getStoreSettingsAction().catch(() => null),
    getAiSettingsAction().catch(() => null),
  ]);
  if (store?.success && store.data) queryClient.setQueryData(["store-settings"], store.data);
  if (ai?.success) queryClient.setQueryData(["ai-settings"], ai.data);
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <SettingsClient />
    </HydrationBoundary>
  );
}
