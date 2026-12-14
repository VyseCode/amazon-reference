import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../src/lib/db";
import { User, Product, Address, PaymentMethod, Order, Review, Question, Wishlist, Cart, Subscription } from "../src/models";

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(42);

type P = {
  slug: string; title: string; brand: string; department: string; description: string;
  bullets: string[]; priceCents: number; listPriceCents?: number; stock: number;
  primeEligible: boolean; subscribeEligible?: boolean; subscribeDiscountPct?: number;
  sizes?: string[]; colors?: string[]; gradient: string; featured?: boolean;
  deal?: { isDeal: boolean; claimedPct: number }; bundleWith?: string[]; seller: "seller" | "amazora";
};

const PRODUCTS: P[] = [
  { slug: "aurora-wireless-headphones", title: "Aurora SoundMax Wireless Noise-Cancelling Headphones", brand: "Aurora", department: "Electronics", description: "Over-ear Bluetooth headphones with adaptive noise cancellation, 40-hour battery, and plush memory-foam earcups. Fictional demo product.", bullets: ["Adaptive ANC with transparency mode", "40-hour battery, USB-C fast charge", "Multipoint Bluetooth 5.3"], priceCents: 18999, listPriceCents: 24999, stock: 42, primeEligible: true, gradient: "linear-gradient(135deg,#0f2027,#2c5364)", featured: true, deal: { isDeal: true, claimedPct: 68 }, bundleWith: ["volt-usb-c-cable", "padded-headphone-case"], seller: "seller" },
  { slug: "volt-usb-c-cable", title: "VoltCore Braided USB-C Fast-Charge Cable (6 ft)", brand: "VoltCore", department: "Electronics", description: "Braided nylon USB-C to USB-C cable rated for 100W charging and 480Mbps data. Fictional demo accessory.", bullets: ["100W PD fast charging", "Braided nylon, 20k+ bend lifespan"], priceCents: 1299, listPriceCents: 1999, stock: 320, primeEligible: true, gradient: "linear-gradient(135deg,#f7971e,#ffd200)", seller: "amazora" },
  { slug: "padded-headphone-case", title: "Padded Hard-Shell Headphone Travel Case", brand: "NorthPeak", department: "Electronics", description: "EVA hard-shell case with soft interior lining sized for over-ear headphones. Fictional demo accessory.", bullets: ["Crush-resistant shell", "Cable pocket inside"], priceCents: 2499, stock: 150, primeEligible: true, gradient: "linear-gradient(135deg,#41295a,#2f0743)", seller: "amazora" },
  { slug: "lumen-4k-monitor", title: "LumenView 27-inch 4K USB-C Monitor", brand: "LumenView", department: "Electronics", description: "27-inch 4K IPS display with USB-C single-cable docking, HDR400, and height-adjustable stand. Fictional demo product.", bullets: ["3840×2160 IPS, HDR400", "USB-C 90W power delivery"], priceCents: 42999, listPriceCents: 54999, stock: 18, primeEligible: true, gradient: "linear-gradient(135deg,#134e5e,#71b280)", featured: true, seller: "seller" },
  { slug: "mech-keyboard-k87", title: "KeyForge K87 Hot-Swap Mechanical Keyboard", brand: "KeyForge", department: "Electronics", description: "75% mechanical keyboard with hot-swappable tactile switches, PBT keycaps, and tri-mode connectivity. Fictional demo product.", bullets: ["Hot-swap PCB, gasket mount", "Bluetooth / 2.4GHz / USB-C"], priceCents: 8999, listPriceCents: 11999, stock: 64, primeEligible: true, colors: ["Charcoal", "Cream", "Sage"], gradient: "linear-gradient(135deg,#232f3e,#37475a)", seller: "seller" },
  { slug: "smart-speaker-echoish", title: "EchoNest Smart Speaker with Voice Assistant (Simulated)", brand: "EchoNest", department: "Electronics", description: "Room-filling smart speaker with simulated voice assistant for music, timers, and smart-home routines. Fictional demo product — no real voice processing.", bullets: ["360° audio", "Simulated assistant routines"], priceCents: 4999, listPriceCents: 7999, stock: 210, primeEligible: true, gradient: "linear-gradient(135deg,#11998e,#38ef7d)", deal: { isDeal: true, claimedPct: 82 }, seller: "amazora" },
  { slug: "espresso-machine-barista", title: "BaristaPro 15-Bar Espresso Machine with Milk Frother", brand: "BaristaPro", department: "Home & Kitchen", description: "Pump espresso machine with steam wand, 58mm portafilter, and programmable shot timing. Fictional demo appliance.", bullets: ["15-bar Italian pump", "Manual steam frother"], priceCents: 34999, listPriceCents: 44999, stock: 12, primeEligible: true, gradient: "linear-gradient(135deg,#3a1c71,#d76d77)", featured: true, bundleWith: ["single-origin-coffee-beans", "ceramic-mug-set"], seller: "seller" },
  { slug: "single-origin-coffee-beans", title: "Single-Origin Coffee Beans, Medium Roast (12 oz)", brand: "RoastLab", department: "Grocery", description: "Whole-bean medium roast with notes of caramel and citrus. Fictional demo grocery item.", bullets: ["Roasted in small batches (simulated)", "Whole bean, 12 oz bag"], priceCents: 1599, listPriceCents: 1899, stock: 240, primeEligible: true, subscribeEligible: true, subscribeDiscountPct: 15, gradient: "linear-gradient(135deg,#603813,#b29f94)", seller: "amazora" },
  { slug: "ceramic-mug-set", title: "Stoneware Mug Set of 4, Speckled Cream", brand: "KilnHouse", department: "Home & Kitchen", description: "Set of four 12 oz stoneware mugs with speckled glaze. Dishwasher and microwave safe. Fictional demo product.", bullets: ["Set of 4 × 12 oz", "Dishwasher safe"], priceCents: 3499, stock: 88, primeEligible: false, gradient: "linear-gradient(135deg,#ee9ca7,#ffdde1)", seller: "seller" },
  { slug: "cast-iron-skillet", title: "Pre-Seasoned Cast Iron Skillet, 10.25 inch", brand: "IronForge", department: "Home & Kitchen", description: "Cast iron skillet pre-seasoned with flaxseed oil, suitable for stovetop, oven, and campfire. Fictional demo product.", bullets: ["Pre-seasoned, ready to cook", "Oven safe to 500°F"], priceCents: 2799, listPriceCents: 3999, stock: 57, primeEligible: true, gradient: "linear-gradient(135deg,#232526,#414345)", seller: "amazora" },
  { slug: "air-fryer-xl", title: "CrispWave XL Air Fryer, 6-Quart Digital", brand: "CrispWave", department: "Home & Kitchen", description: "6-quart air fryer with 8 presets, shake reminder, and dishwasher-safe basket. Fictional demo appliance.", bullets: ["8 one-touch presets", "Up to 75% less oil (simulated claim)"], priceCents: 11999, listPriceCents: 16999, stock: 33, primeEligible: true, gradient: "linear-gradient(135deg,#ff9966,#ff5e62)", deal: { isDeal: true, claimedPct: 45 }, seller: "seller" },
  { slug: "the-left-hand-of-code", title: "The Left Hand of Code — A Novel of Debugging (Paperback)", brand: "FablePress", department: "Books", description: "A literary novel about a maintenance programmer who finds a sentient bug in production. Fictional book, paperback edition.", bullets: ["320 pages", "Paperback, English"], priceCents: 1699, listPriceCents: 2199, stock: 400, primeEligible: true, gradient: "linear-gradient(135deg,#134e5e,#71b280)", featured: true, seller: "amazora" },
  { slug: "sourdough-masterclass-book", title: "Sourdough, Simplified: A Home Baker's Field Guide", brand: "FablePress", department: "Books", description: "Step-by-step sourdough guide with starter timelines, troubleshooting charts, and 40 recipes. Fictional book.", bullets: ["40 recipes", "Starter troubleshooting charts"], priceCents: 2499, stock: 180, primeEligible: false, gradient: "linear-gradient(135deg,#f6d365,#fda085)", seller: "seller" },
  { slug: "trail-running-shoes", title: "TrailBlaze Grip Trail Running Shoes", brand: "TrailBlaze", department: "Sports & Outdoors", description: "Lightweight trail shoes with 4mm lugs, rock plate, and quick-drain mesh. Fictional demo footwear.", bullets: ["4mm multidirectional lugs", "Protective rock plate"], priceCents: 11999, listPriceCents: 14999, stock: 76, primeEligible: true, sizes: ["8", "9", "10", "11", "12"], colors: ["Ember", "Slate", "Moss"], gradient: "linear-gradient(135deg,#11998e,#38ef7d)", featured: true, seller: "seller" },
  { slug: "yoga-mat-pro", title: "FlexCore Pro Non-Slip Yoga Mat, 6mm", brand: "FlexCore", department: "Sports & Outdoors", description: "6mm cushioned yoga mat with alignment lines and carry strap. Fictional demo product.", bullets: ["6mm joint-friendly cushion", "Alignment grid"], priceCents: 3999, listPriceCents: 5499, stock: 130, primeEligible: true, colors: ["Ocean", "Clay", "Charcoal"], gradient: "linear-gradient(135deg,#8e2de2,#4a00e0)", seller: "amazora" },
  { slug: "adjustable-dumbbell", title: "DialSet Adjustable Dumbbell, 5–52.5 lb (Single)", brand: "DialSet", department: "Sports & Outdoors", description: "Dial-adjustable dumbbell replacing 15 sets of weights, steel plates with knurled handle. Fictional demo product.", bullets: ["15 weights in one", "Steel plates, knurled grip"], priceCents: 34999, listPriceCents: 42999, stock: 9, primeEligible: false, gradient: "linear-gradient(135deg,#232526,#414345)", seller: "seller" },
  { slug: "insulated-bottle-32oz", title: "Summit 32 oz Insulated Steel Bottle", brand: "Summit", department: "Sports & Outdoors", description: "Vacuum-insulated bottle keeping drinks cold 24h or hot 12h, leak-proof straw lid. Fictional demo product.", bullets: ["Cold 24h / hot 12h (simulated)", "Leak-proof lid"], priceCents: 2499, stock: 260, primeEligible: true, colors: ["Black", "Pacific", "Sand"], gradient: "linear-gradient(135deg,#2193b0,#6dd5ed)", seller: "amazora" },
  { slug: "merino-crew-sweater", title: "Merino Wool Crew Sweater", brand: "Northloom", department: "Clothing & Accessories", description: "Fine-gauge merino crew sweater, naturally odor-resistant and temperature regulating. Fictional demo apparel.", bullets: ["100% merino wool (simulated spec)", "Machine washable"], priceCents: 7899, listPriceCents: 9800, stock: 54, primeEligible: true, sizes: ["S", "M", "L", "XL"], colors: ["Navy", "Oat", "Forest"], gradient: "linear-gradient(135deg,#41295a,#2f0743)", seller: "seller" },
  { slug: "canvas-tote-bag", title: "Everyday Canvas Tote Bag", brand: "Northloom", department: "Clothing & Accessories", description: "Heavyweight canvas tote with interior pocket and reinforced handles. Fictional demo product.", bullets: ["16 oz canvas", "Interior zip pocket"], priceCents: 2199, stock: 190, primeEligible: false, colors: ["Natural", "Black", "Olive"], gradient: "linear-gradient(135deg,#56ab2f,#a8e063)", seller: "amazora" },
  { slug: "vitamin-c-serum", title: "GlowLab Vitamin C Brightening Serum (1 fl oz)", brand: "GlowLab", department: "Beauty", description: "15% vitamin C serum with hyaluronic acid for a brighter-looking complexion. Fictional demo cosmetic.", bullets: ["15% stabilized vitamin C", "Fragrance-free"], priceCents: 2899, listPriceCents: 3600, stock: 145, primeEligible: true, subscribeEligible: true, subscribeDiscountPct: 10, gradient: "linear-gradient(135deg,#ee9ca7,#ffdde1)", seller: "seller" },
  { slug: "electric-toothbrush", title: "SonicSmile Electric Toothbrush with 3 Heads", brand: "SonicSmile", department: "Beauty", description: "Sonic electric toothbrush with pressure sensor, 5 modes, and 60-day battery. Fictional demo product.", bullets: ["5 cleaning modes", "Pressure sensor"], priceCents: 5999, listPriceCents: 8999, stock: 92, primeEligible: true, gradient: "linear-gradient(135deg,#2193b0,#6dd5ed)", deal: { isDeal: true, claimedPct: 57 }, seller: "amazora" },
  { slug: "board-game-galaxies", title: "Galaxies Collide — Strategy Board Game", brand: "TabletopWorks", department: "Toys & Games", description: "2–4 player space strategy game with modular board and 90 minutes of play. Fictional demo game.", bullets: ["2–4 players, ages 12+", "90-minute sessions"], priceCents: 4499, listPriceCents: 5999, stock: 67, primeEligible: true, gradient: "linear-gradient(135deg,#0f2027,#2c5364)", featured: true, seller: "seller" },
  { slug: "building-blocks-500", title: "BuildBright 500-Piece Creative Building Set", brand: "BuildBright", department: "Toys & Games", description: "500-piece interlocking brick set compatible with major brands. Fictional demo toy.", bullets: ["500 pieces", "Idea booklet included"], priceCents: 3499, stock: 175, primeEligible: true, gradient: "linear-gradient(135deg,#f7971e,#ffd200)", seller: "amazora" },
  { slug: "plush-fox", title: "CuddlePaws Plush Fox, 14 inch", brand: "CuddlePaws", department: "Toys & Games", description: "Ultra-soft plush fox with embroidered features. Fictional demo toy.", bullets: ["14 inches seated", "Surface washable"], priceCents: 1999, stock: 220, primeEligible: false, gradient: "linear-gradient(135deg,#ff9966,#ff5e62)", seller: "seller" },
  { slug: "organic-quinoa", title: "Organic Quinoa, Rinsed & Ready (2 lb)", brand: "HarvestLab", department: "Grocery", description: "Pre-rinsed organic quinoa, cooks in 15 minutes. Fictional demo grocery item.", bullets: ["Pre-rinsed", "2 lb bag"], priceCents: 899, stock: 300, primeEligible: true, subscribeEligible: true, subscribeDiscountPct: 5, gradient: "linear-gradient(135deg,#56ab2f,#a8e063)", seller: "amazora" },
  { slug: "cold-brew-concentrate", title: "Cold Brew Coffee Concentrate (32 oz)", brand: "RoastLab", department: "Grocery", description: "Ready-to-dilute cold brew concentrate, smooth and chocolatey. Fictional demo grocery item.", bullets: ["Makes 8 servings", "Unsweetened"], priceCents: 1399, stock: 140, primeEligible: true, subscribeEligible: true, subscribeDiscountPct: 10, gradient: "linear-gradient(135deg,#603813,#b29f94)", seller: "amazora" },
  { slug: "desk-lamp-architect", title: "Architect LED Desk Lamp with Wireless Charger", brand: "LumenView", department: "Home & Kitchen", description: "Articulating LED desk lamp with 5 color temperatures and a 10W wireless charging base. Fictional demo product.", bullets: ["5 color temperatures", "Wireless charging base"], priceCents: 4999, listPriceCents: 6999, stock: 81, primeEligible: true, gradient: "linear-gradient(135deg,#134e5e,#71b280)", seller: "seller" },
  { slug: "robot-vacuum-s9", title: "RoboSweep S9 Robot Vacuum with LiDAR Mapping", brand: "RoboSweep", department: "Home & Kitchen", description: "LiDAR-mapped robot vacuum with room-by-room cleaning and 180-minute runtime. Fictional demo appliance.", bullets: ["LiDAR room mapping", "180-min runtime"], priceCents: 29999, listPriceCents: 39999, stock: 15, primeEligible: true, gradient: "linear-gradient(135deg,#232f3e,#37475a)", deal: { isDeal: true, claimedPct: 33 }, seller: "seller" },
  { slug: "wireless-earbuds-pods", title: "PulsePods Wireless Earbuds with Charging Case", brand: "Aurora", department: "Electronics", description: "True wireless earbuds with ANC, wireless charging case, and 32 hours total playtime. Fictional demo product.", bullets: ["ANC + transparency", "32h with case"], priceCents: 7999, listPriceCents: 12999, stock: 188, primeEligible: true, colors: ["White", "Black"], gradient: "linear-gradient(135deg,#8e2de2,#4a00e0)", seller: "amazora" },
  { slug: "hardcover-notebook-set", title: "Dot-Grid Hardcover Notebooks, Pack of 3", brand: "PaperTrail", department: "Books", description: "Three A5 dot-grid notebooks with 100gsm paper and lay-flat binding. Fictional demo stationery.", bullets: ["3 × A5, 192 pages each", "100gsm no-bleed paper"], priceCents: 1899, stock: 260, primeEligible: true, subscribeEligible: true, subscribeDiscountPct: 5, gradient: "linear-gradient(135deg,#f6d365,#fda085)", seller: "amazora" },
  { slug: "winter-parka", title: "Expedition Insulated Winter Parka", brand: "NorthPeak", department: "Clothing & Accessories", description: "Water-resistant insulated parka rated to -20°F with storm cuffs. Fictional demo apparel.", bullets: ["Rated to -20°F (simulated)", "Storm cuffs, 6 pockets"], priceCents: 17999, listPriceCents: 22999, stock: 4, primeEligible: true, sizes: ["S", "M", "L", "XL"], colors: ["Black", "Navy"], gradient: "linear-gradient(135deg,#0f2027,#2c5364)", seller: "seller" },
  { slug: "scented-candle-trio", title: "Scented Soy Candle Trio — Cedar, Fig & Amber", brand: "KilnHouse", department: "Home & Kitchen", description: "Trio of 8 oz soy candles with 45-hour burn time each. Fictional demo home fragrance.", bullets: ["3 × 8 oz soy candles", "45h burn each"], priceCents: 3299, stock: 112, primeEligible: false, gradient: "linear-gradient(135deg,#ee9ca7,#ffdde1)", seller: "amazora" },
  { slug: "mechanical-pencil-set", title: "Precision Mechanical Pencil Set, 0.5mm (6-Pack)", brand: "PaperTrail", department: "Books", description: "Six 0.5mm mechanical pencils with knurled grips and refill leads. Fictional demo stationery.", bullets: ["6 pencils + leads", "Knurled metal grip"], priceCents: 1499, stock: 340, primeEligible: true, gradient: "linear-gradient(135deg,#2193b0,#6dd5ed)", seller: "amazora" },
  { slug: "portable-power-bank", title: "VoltCore 20000mAh Power Bank with USB-C PD", brand: "VoltCore", department: "Electronics", description: "20000mAh power bank with 65W USB-C PD output and digital display. Fictional demo accessory.", bullets: ["65W USB-C PD", "Charges a laptop (simulated)"], priceCents: 3999, listPriceCents: 5499, stock: 97, primeEligible: true, gradient: "linear-gradient(135deg,#f7971e,#ffd200)", seller: "seller" },
];

const REVIEW_TEXTS = [
  { rating: 5, title: "Exceeded my expectations", body: "Exactly as described and arrived quickly in this demo. The quality feels a step above the price. Would buy again." },
  { rating: 4, title: "Very good, minor quibbles", body: "Works great overall. I knocked one star because the packaging was a bit plain, but the product itself is solid." },
  { rating: 5, title: "My second one", body: "Bought this after a friend recommended it. Setup was painless and it has held up perfectly so far." },
  { rating: 3, title: "Decent, not amazing", body: "It does the job, though I expected a bit more polish at this price. Customer support (simulated) was responsive." },
  { rating: 5, title: "Great value", body: "Compared a few options and this one won on features per dollar. No complaints after a month of daily use." },
  { rating: 4, title: "Solid choice", body: "Does what it promises. Shipping took the full estimate window, but the product itself is exactly as pictured (gradient aside)." },
];

function priceHistory(priceCents: number) {
  const points: { date: string; priceCents: number }[] = [];
  let current = Math.round(priceCents * (1.08 + rand() * 0.12));
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const drift = (rand() - 0.48) * 0.04;
    current = Math.max(100, Math.round(current * (1 + drift)));
    points.push({ date: d.toISOString().slice(0, 10), priceCents: i === 0 ? priceCents : current });
  }
  return points;
}

async function upsertUser(seedKey: string, doc: Record<string, unknown>) {
  await User.updateOne({ seedKey }, { $setOnInsert: { ...doc, seedKey } }, { upsert: true });
  return User.findOne({ seedKey }).lean();
}

async function main() {
  const dbName = mongoose.connection.name || process.env.MONGODB_URI?.split("/").pop()?.split("?")[0] || "";
  if (dbName && !dbName.endsWith("_ref")) throw new Error(`Refusing to seed unexpected database: ${dbName}`);
  await connectDB();
  const actualDb = mongoose.connection.name;
  if (!actualDb.endsWith("_ref")) throw new Error(`Refusing to seed unexpected database: ${actualDb}`);

  const passwordHash = await bcrypt.hash("Demo1234!", 12);

  const shopper = await upsertUser("user-shopper", {
    name: "Demo Shopper", email: "shopper@amazora.demo", passwordHash, accountType: "shopper", primeMember: true,
  });
  const seller = await upsertUser("user-seller", {
    name: "Demo Seller", email: "seller@amazora.demo", passwordHash, accountType: "seller", storeName: "Demo Seller Store", primeMember: false,
  });
  const extraNames = ["Maya Chen", "Jordan Rivera", "Priya Nair", "Sam Okafor", "Elena Petrova", "Tom Becker", "Aisha Khan", "Leo Martins"];
  const extraUsers: { _id: unknown; name: string }[] = [];
  for (let i = 0; i < extraNames.length; i++) {
    const u = await upsertUser(`user-extra-${i}`, {
      name: extraNames[i], email: `user${i + 1}@amazora.demo`, passwordHash, accountType: "shopper", primeMember: i % 2 === 0,
    });
    if (u) extraUsers.push({ _id: u._id, name: extraNames[i] });
  }

  const sellerId = seller!._id;
  const amazoraId = shopper!._id; // Amazora.demo official storefront seller = shopper account acts as house seller for seeding
  const productIds = new Map<string, mongoose.Types.ObjectId>();

  for (const p of PRODUCTS) {
    const sid = p.seller === "seller" ? sellerId : amazoraId;
    const sname = p.seller === "seller" ? "Demo Seller Store" : "Amazora.demo";
    await Product.updateOne(
      { seedKey: `product-${p.slug}` },
      {
        $setOnInsert: {
          seedKey: `product-${p.slug}`,
          slug: p.slug, title: p.title, brand: p.brand, department: p.department,
          description: p.description, bullets: p.bullets, priceCents: p.priceCents,
          listPriceCents: p.listPriceCents, stock: p.stock, sellerId: sid, sellerName: sname,
          primeEligible: p.primeEligible, subscribeEligible: Boolean(p.subscribeEligible),
          subscribeDiscountPct: p.subscribeDiscountPct ?? 0, sizes: p.sizes ?? [], colors: p.colors ?? [],
          gradient: p.gradient, featured: Boolean(p.featured),
          deal: p.deal ?? { isDeal: false, claimedPct: 0 },
          bundleWith: p.bundleWith ?? [], priceHistory: priceHistory(p.priceCents),
          ratingAvg: 0, ratingCount: 0, active: true,
        },
      },
      { upsert: true },
    );
    const doc = await Product.findOne({ seedKey: `product-${p.slug}` }).select("_id").lean();
    if (doc) productIds.set(p.slug, doc._id as mongoose.Types.ObjectId);
  }

  // Addresses + payments for demo shopper (Address/PaymentMethod have no
  // seedKey field; guard on existing count instead — still idempotent).
  const addrCount = await Address.countDocuments({ userId: shopper!._id });
  if (addrCount === 0) {
    await Address.create({ userId: shopper!._id, label: "Home", fullName: "Demo Shopper", street: "350 5th Ave, Apt 12", city: "New York", state: "NY", zip: "10001", country: "United States", isDefault: true });
  }
  const payCount = await PaymentMethod.countDocuments({ userId: shopper!._id });
  if (payCount === 0) {
    await PaymentMethod.create({ userId: shopper!._id, brand: "Visa", last4: "4242", expiryMonth: 12, expiryYear: 2030, cardholderName: "Demo Shopper", isDefault: true, simulated: true });
  }
  // Reviews: 2-4 per product from extra users + shopper.
  // Review has a unique {productId,userId} index, so reviewers must be
  // distinct per product — pick without replacement (rotating offset).
  const reviewers = [{ _id: shopper!._id, name: "Demo Shopper" }, ...extraUsers];
  for (let pi = 0; pi < PRODUCTS.length; pi++) {
    const p = PRODUCTS[pi];
    const pid = productIds.get(p.slug);
    if (!pid) continue;
    const n = 2 + Math.floor(rand() * 3);
    const offset = Math.floor(rand() * reviewers.length);
    for (let k = 0; k < n; k++) {
      const reviewer = reviewers[(offset + k) % reviewers.length];
      const text = REVIEW_TEXTS[Math.floor(rand() * REVIEW_TEXTS.length)];
      const seedKey = `review-${p.slug}-${k}`;
      await Review.updateOne(
        { seedKey },
        { $setOnInsert: { seedKey, productId: pid, userId: reviewer._id, authorName: reviewer.name, rating: text.rating, title: text.title, body: text.body, helpfulCount: Math.floor(rand() * 40), helpfulVoters: [], verifiedPurchase: rand() > 0.5 } },
        { upsert: true },
      );
    }
    // Q&A: one per product for first 12 products
    if (PRODUCTS.indexOf(p) < 12) {
      await Question.updateOne(
        { seedKey: `question-${p.slug}` },
        { $setOnInsert: { seedKey: `question-${p.slug}`, productId: pid, userId: reviewers[1]._id, authorName: reviewers[1].name, question: "Is this covered by the demo 30-day return policy?", answer: "Yes — in this simulated store, delivered orders can be returned within 30 days from the order page.", answeredBy: p.seller === "seller" ? "Demo Seller Store" : "Amazora.demo" } },
        { upsert: true },
      );
    }
  }

  // Recompute ratings
  for (const p of PRODUCTS) {
    const pid = productIds.get(p.slug);
    if (!pid) continue;
    const agg = await Review.aggregate([
      { $match: { productId: pid } },
      { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } },
    ]);
    await Product.findByIdAndUpdate(pid, { ratingAvg: agg[0] ? Math.round(agg[0].avg * 10) / 10 : 0, ratingCount: agg[0]?.n ?? 0 });
  }

  // Wishlist for shopper: headphones + espresso
  for (const slug of ["aurora-wireless-headphones", "espresso-machine-barista", "trail-running-shoes"]) {
    const pid = productIds.get(slug);
    if (pid) await Wishlist.updateOne({ userId: shopper!._id, productId: pid }, { $setOnInsert: { userId: shopper!._id, productId: pid } }, { upsert: true });
  }

  // Cart for shopper: cable x2 (saved later: mug set)
  const cartCount = await Cart.countDocuments({ userId: shopper!._id });
  if (cartCount === 0) {
    await Cart.create({
      userId: shopper!._id,
      items: [
        { productId: productIds.get("volt-usb-c-cable"), variant: "", quantity: 2, subscribe: false, subscribeFrequency: "monthly", savedForLater: false },
        { productId: productIds.get("ceramic-mug-set"), variant: "", quantity: 1, subscribe: false, subscribeFrequency: "monthly", savedForLater: true },
      ],
    });
  }

  // Past orders for shopper: one delivered, one shipped
  async function seedOrder(seedKey: string, slugs: string[], status: "placed" | "shipped" | "out_for_delivery" | "delivered" | "cancelled" | "returned", daysAgo: number) {
    const existing = await Order.findOne({ seedKey }).lean();
    if (existing) return;
    const items = [];
    let subtotal = 0;
    for (const slug of slugs) {
      const prod = await Product.findOne({ slug }).lean();
      if (!prod) continue;
      items.push({
        productId: prod._id, title: prod.title, brand: prod.brand, variant: "", quantity: 1,
        unitPriceCents: prod.priceCents, listPriceCents: prod.listPriceCents ?? prod.priceCents,
        subscribe: false, subscribeFrequency: "", sellerId: prod.sellerId, sellerName: prod.sellerName,
      });
      subtotal += prod.priceCents as number;
    }
    const shipping = subtotal >= 3500 ? 0 : 599;
    const tax = Math.round((subtotal * 8) / 100);
    const placedAt = new Date(Date.now() - daysAgo * 86400000);
    const stepsOrder = ["placed", "shipped", "out_for_delivery", "delivered"];
    const idx = stepsOrder.indexOf(status);
    const trackingSteps = stepsOrder.map((label, i) => ({
      label: label === "placed" ? "Order placed" : label === "shipped" ? "Shipped" : label === "out_for_delivery" ? "Out for delivery" : "Delivered",
      status: i < idx ? "done" : i === idx ? "current" : "upcoming",
      at: i <= idx ? placedAt : undefined,
      note: i === idx ? "Simulated tracking — no carrier scan exists." : "",
    }));
    await Order.create({
      seedKey,
      orderNumber: `AMZ-SEED-${seedKey.replace("order-", "").toUpperCase()}`,
      userId: shopper!._id,
      items, subtotalCents: subtotal, shippingCents: shipping, taxCents: tax,
      totalCents: subtotal + shipping + tax, savingsCents: 0, status,
      addressSnapshot: { fullName: "Demo Shopper", street: "350 5th Ave, Apt 12", city: "New York", state: "NY", zip: "10001", country: "United States" },
      paymentLast4: "4242", paymentBrand: "Visa", authCode: "SIM-4242-SEED",
      trackingSteps, estimatedDelivery: new Date(Date.now() + 2 * 86400000),
      createdAt: placedAt, updatedAt: placedAt,
    });
  }
  await seedOrder("order-delivered-1", ["aurora-wireless-headphones", "volt-usb-c-cable"], "delivered", 12);
  await seedOrder("order-shipped-1", ["the-left-hand-of-code", "hardcover-notebook-set"], "shipped", 1);

  // Active Subscribe & Save plan for the demo shopper (simulated — no charges).
  const coffeeId = productIds.get("single-origin-coffee-beans");
  if (coffeeId) {
    const nextDeliveryAt = new Date(Date.now() + 18 * 86400000);
    await Subscription.updateOne(
      { seedKey: "subscription-coffee-monthly" },
      {
        $setOnInsert: {
          seedKey: "subscription-coffee-monthly",
          userId: shopper!._id,
          productId: coffeeId,
          variant: "",
          quantity: 2,
          frequency: "monthly",
          discountPct: 15,
          status: "active",
          nextDeliveryAt,
          skippedCount: 0,
        },
      },
      { upsert: true },
    );
  }

  const counts = {
    users: await User.countDocuments({}),
    products: await Product.countDocuments({ active: true }),
    reviews: await Review.countDocuments({}),
    questions: await Question.countDocuments({}),
    orders: await Order.countDocuments({}),
    addresses: await Address.countDocuments({}),
    payments: await PaymentMethod.countDocuments({}),
    wishlist: await Wishlist.countDocuments({}),
    carts: await Cart.countDocuments({}),
    subscriptions: await Subscription.countDocuments({}),
  };
  console.log("Seed complete:", counts);
  console.log("Demo shopper: shopper@amazora.demo / Demo1234!");
  console.log("Demo seller:  seller@amazora.demo / Demo1234!");
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
});
