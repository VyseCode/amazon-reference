import { connectDB } from "@/lib/db";
import { ok, handleError } from "@/lib/api";
import { Product, User, Order } from "@/models";

export async function GET() {
  try {
    await connectDB();
    const [products, users, orders] = await Promise.all([
      Product.countDocuments({ active: true }),
      User.countDocuments({}),
      Order.countDocuments({}),
    ]);
    return ok({ status: "ok", products, users, orders, ts: new Date().toISOString() });
  } catch (e) {
    return handleError(e);
  }
}
