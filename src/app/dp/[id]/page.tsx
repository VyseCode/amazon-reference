import { ProductPageClient } from "./ProductPageClient";

// Blocking route: params are runtime data; allow non-instant prerender under cacheComponents.
export const instant = false;

export default function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  return <ProductPageClient params={params} />;
}
