import ZawatyStorefront from "@/components/ZawatyStorefront";
import { getSessionIdFromCookies } from "@/lib/auth";
import {
  getUserBySessionId,
  listCatalog,
  listProductReviews,
  listPublicCoupons,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { categories, occasions, packagingOptions, products } = listCatalog();
  const coupons = listPublicCoupons();
  const reviews = listProductReviews();
  const sessionId = await getSessionIdFromCookies();
  const initialUser = sessionId ? getUserBySessionId(sessionId) : null;

  return (
    <ZawatyStorefront
      initialCategories={categories}
      initialOccasions={occasions}
      initialPackaging={packagingOptions}
      initialProducts={products}
      initialCoupons={coupons}
      initialReviews={reviews as unknown as Array<{
        id: string;
        product_id: string;
        product_name_ar: string;
        author_name: string;
        rating: number;
        comment_ar: string;
        photo_url: string | null;
      }>}
      initialUser={initialUser}
    />
  );
}
