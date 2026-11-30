import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { getAdminNotificationsAction } from "@/app/_actions/notification-actions";

/**
 * The notification bell (in every admin page) used to request its list after load, queued
 * behind each page's own server actions. It is read on the server and sent with the page.
 */
export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const queryClient = new QueryClient();
  const notifications = await getAdminNotificationsAction().catch(() => null);
  if (notifications?.success) queryClient.setQueryData(["admin-notifications"], notifications.data);
  return <HydrationBoundary state={dehydrate(queryClient)}>{children}</HydrationBoundary>;
}
