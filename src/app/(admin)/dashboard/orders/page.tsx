import { Suspense } from "react";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { getOrdersAction, getRidersAction } from "@/app/_actions/order-actions";
import AdminOrdersPageContent from "./OrdersPageContent";

/** Orders and riders are read on the server in parallel and sent with the page. */
export default async function AdminOrdersPage() {
  const queryClient = new QueryClient();
  const [orders, riders] = await Promise.all([
    getOrdersAction().catch(() => null),
    getRidersAction().catch(() => null),
  ]);
  if (orders?.success) queryClient.setQueryData(["orders"], orders.data);
  if (riders?.success) queryClient.setQueryData(["riders"], riders.data);
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={null}>
        <AdminOrdersPageContent />
      </Suspense>
    </HydrationBoundary>
  );
}
