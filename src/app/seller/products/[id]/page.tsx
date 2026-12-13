import { EditProductPageClient } from "./EditProductPageClient";

// Blocking route: params are runtime data; allow non-instant prerender under cacheComponents.
export const instant = false;

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  return <EditProductPageClient params={params} />;
}
