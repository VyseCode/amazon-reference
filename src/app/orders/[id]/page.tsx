import { OrderDetailPageClient } from "./OrderDetailPageClient";

// Blocking route: params are runtime data; allow non-instant prerender under cacheComponents.
export const instant = false;

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return <OrderDetailPageClient params={params} />;
}
