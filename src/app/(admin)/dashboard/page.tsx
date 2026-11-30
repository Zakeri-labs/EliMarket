import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { getFinancialReportAction } from "@/app/_actions/report-actions";
import { DashboardClient } from "./DashboardClient";

/** The financial report is read on the server and sent with the page (no request after load). */
export default async function AdminDashboardPage() {
  const queryClient = new QueryClient();
  const report = await getFinancialReportAction().catch(() => null);
  if (report?.success) queryClient.setQueryData(["financial-report"], report.data);
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <DashboardClient />
    </HydrationBoundary>
  );
}
