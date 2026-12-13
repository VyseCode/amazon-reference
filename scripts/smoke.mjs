const BASE = process.env.BASE_URL || "http://127.0.0.1:4012";
let cookie = "";
let passed = 0;

function assert(cond, label, extra = "") {
  if (!cond) {
    console.error(`FAIL: ${label} ${extra}`);
    process.exit(1);
  }
  passed++;
  console.log(`ok ${passed} - ${label}`);
}

async function req(method, path, body, useCookie = true) {
  const headers = { "Content-Type": "application/json" };
  if (useCookie && cookie) headers.Cookie = cookie;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
  });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie) cookie = setCookie.split(";")[0];
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* ignore */ }
  return { status: res.status, json, text, headers: res.headers };
}

async function main() {
  // health
  let r = await req("GET", "/api/health", undefined, false);
  assert(r.status === 200 && r.json?.ok === true, "health 200", `got ${r.status}`);

  // me unauthenticated -> 200 {user:null}
  cookie = "";
  r = await req("GET", "/api/auth/me", undefined, false);
  assert(r.status === 200 && r.json?.data?.user === null, "me anon returns user:null 200");

  // login wrong password -> 401 envelope
  r = await req("POST", "/api/auth/login", { email: "shopper@amazora.demo", password: "WrongPass1" }, false);
  assert(r.status === 401 && r.json?.ok === false && r.json?.error?.message, "wrong password 401 envelope");

  // login demo shopper
  r = await req("POST", "/api/auth/login", { email: "shopper@amazora.demo", password: "Demo1234!" }, false);
  assert(r.status === 200 && r.json?.data?.user?.email === "shopper@amazora.demo", "login shopper 200 + cookie");
  assert(cookie.includes("amazora_session="), "session cookie set");
  const shopperCookie = cookie;

  // me authenticated
  r = await req("GET", "/api/auth/me");
  assert(r.status === 200 && r.json?.data?.user?.accountType === "shopper", "me authenticated shopper");

  // search products
  r = await req("GET", "/api/products?q=headphones&limit=5", undefined, false);
  assert(r.status === 200 && Array.isArray(r.json?.data) && r.json.data.length >= 1, "search headphones hits");
  const productId = r.json.data[0].id;
  assert(typeof productId === "string" && productId.length === 24, "product id shape");

  // search injection safety
  r = await req("GET", "/api/products?q=%2E%2A&limit=5", undefined, false);
  assert(r.status === 200, "regex injection q handled 200");

  // pagination clamp
  r = await req("GET", "/api/products?limit=9999&page=1", undefined, false);
  assert(r.status === 200 && r.json?.meta?.limit <= 48, "pagination limit clamped");

  // product detail
  r = await req("GET", `/api/products/${productId}`, undefined, false);
  assert(r.status === 200 && r.json?.data?.product?.id === productId, "product detail 200");
  assert(Array.isArray(r.json?.data?.ratingBreakdown), "rating breakdown present");

  // price history (creative)
  r = await req("GET", `/api/products/${productId}/price-history`, undefined, false);
  assert(r.status === 200 && Array.isArray(r.json?.data?.history) && r.json.data.history.length >= 1, "price history sparkline data");

  // bundle (creative)
  r = await req("GET", `/api/products/${productId}/bundle`, undefined, false);
  assert(r.status === 200 && r.json?.data && typeof r.json.data.totalCents === "number", "bundle endpoint");

  // delivery estimate (creative)
  r = await req("GET", "/api/delivery-estimate?zip=10001&prime=1", undefined, false);
  assert(r.status === 200 && r.json?.data?.zone === "NE", "delivery estimate NE zone");
  r = await req("GET", "/api/delivery-estimate?zip=bad", undefined, false);
  assert(r.status === 400, "delivery estimate bad zip 400");

  // deals
  r = await req("GET", "/api/deals", undefined, false);
  assert(r.status === 200 && Array.isArray(r.json?.data?.items), "deals list");

  // cart add
  r = await req("POST", "/api/cart/items", { productId, quantity: 1 });
  assert(r.status === 201 && r.json?.data?.itemCount >= 1, "cart add 201", `got ${r.status} ${r.text.slice(0, 200)}`);
  const cartItemId = r.json.data.items.find((i) => i.productId === productId)?.id;

  // cart patch qty
  if (cartItemId) {
    r = await req("PATCH", `/api/cart/items/${cartItemId}`, { quantity: 2 });
    assert(r.status === 200, "cart patch qty 200");
  }

  // addresses + payments exist (seeded)
  r = await req("GET", "/api/addresses");
  assert(r.status === 200 && Array.isArray(r.json?.data) && r.json.data.length >= 1, "addresses seeded");
  const addressId = r.json.data[0].id;
  r = await req("GET", "/api/payments");
  assert(r.status === 200 && Array.isArray(r.json?.data) && r.json.data.length >= 1, "payments seeded");
  const paymentId = r.json.data[0].id;
  assert(!JSON.stringify(r.json.data).includes("4242424242424242"), "full card number never returned");

  // non-test card rejected
  r = await req("POST", "/api/payments", { cardholderName: "Demo Shopper", cardNumber: "4111111111111111", expiryMonth: 12, expiryYear: 2030, cvc: "123" });
  assert(r.status === 400, "non-test card rejected 400");

  // place order
  r = await req("POST", "/api/orders", { addressId, paymentId });
  assert(r.status === 201 && r.json?.data?.orderNumber, "place order 201", `got ${r.status} ${r.text.slice(0, 300)}`);
  const orderId = r.json.data.id;
  assert(r.json.data.totalCents > 0, "order total server-computed > 0");

  // order tracking detail
  r = await req("GET", `/api/orders/${orderId}`);
  assert(r.status === 200 && Array.isArray(r.json?.data?.trackingSteps) && r.json.data.trackingSteps.length === 4, "order tracking steps");

  // orders list
  r = await req("GET", "/api/orders?limit=5");
  assert(r.status === 200 && r.json?.data?.items?.length >= 1, "orders list");

  // review create (unique-ish title per run uses product without prior review by shopper? shopper may have seeded review; handle 409 as pass-with-note)
  r = await req("POST", "/api/reviews", { productId, rating: 5, title: "Smoke test review", body: "This is a smoke test review body with enough length." });
  assert(r.status === 201 || r.status === 409, "review create 201 or duplicate 409", `got ${r.status}`);
  r = await req("GET", `/api/reviews?productId=${productId}&limit=5`, undefined, false);
  assert(r.status === 200 && Array.isArray(r.json?.data?.items), "reviews list");

  // wishlist add + list
  r = await req("POST", "/api/wishlist", { productId });
  assert(r.status === 201, "wishlist add 201");
  r = await req("GET", "/api/wishlist");
  assert(r.status === 200 && Array.isArray(r.json?.data), "wishlist list");

  // ownership hiding: other user's order id -> 404 for seller session
  cookie = "";
  r = await req("POST", "/api/auth/login", { email: "seller@amazora.demo", password: "Demo1234!" }, false);
  assert(r.status === 200, "seller login");
  r = await req("GET", `/api/orders/${orderId}`);
  assert(r.status === 404, "other user's order hidden 404", `got ${r.status}`);

  // seller products list
  r = await req("GET", "/api/seller/products");
  assert(r.status === 200 && Array.isArray(r.json?.data), "seller products list");

  // shopper cannot list seller product (403) — switch back to shopper
  cookie = shopperCookie;
  r = await req("POST", "/api/seller/products", { title: "Smoke product title", brand: "Smoke", department: "Books", description: "Smoke description long enough", priceCents: 999, stock: 1 });
  assert(r.status === 403, "shopper seller-create forbidden 403", `got ${r.status}`);

  // leakage checks
  r = await req("GET", "/api/auth/me");
  assert(!r.text.includes("passwordHash"), "no passwordHash leakage");
  assert(!r.text.includes("JWT_SECRET"), "no secret leakage");

  // cancel the smoke order (placed -> cancellable)
  r = await req("POST", `/api/orders/${orderId}/cancel`);
  assert(r.status === 200 && r.json?.data?.status === "cancelled", "cancel placed order", `got ${r.status} ${r.text.slice(0, 200)}`);

  // logout then reuse -> cart 401
  r = await req("POST", "/api/auth/logout", {});
  assert(r.status === 200, "logout 200");
  r = await req("GET", "/api/cart");
  assert(r.status === 401, "cart after logout 401");

  console.log(`\nSMOKE PASSED: ${passed} assertions`);
}

main().catch((e) => {
  console.error("SMOKE ERROR:", e);
  process.exit(1);
});
