# Amazora — Anatomy Map (inspired by Amazon web, fictional brand)

Studied from Amazon desktop web anatomy; recreated with CSS-var tokens, fictional
name/logo/data, gradient/SVG product placeholders. No copied assets.

## Layout regions

- **Header (dark navy, ~60px):** logo left ("amazora" wordmark + smile-arrow SVG),
  "Deliver to" location block, search bar center (department select + input +
  orange search button), account/language/returns/orders links, cart icon with
  orange count badge right. Sticky top.
- **Sub-nav (~39px, slightly lighter navy):** hamburger "All", department links,
  "Today's Deals", "Sell", right-aligned promo text. Horizontal scroll on mobile.
- **Main (max-width ~1500px, light gray `#eaeded`-like bg):** white cards with
  4px radius, 20px padding, grid gaps 16–20px.
- **Home hero:** full-width gradient banner with fade into card grid below;
  overlapping department cards row.
- **Product grid:** cards with gradient image area (aspect 1:1), title 2-line
  clamp, star rating + count, price (large dollars + superscript cents),
  Prime-simulated badge, "Add to cart" yellow pill button.
- **Product detail:** 3 columns — gallery (gradient thumbs + main), center info
  (title, store link, rating, price, variant selectors, bullets), right buy box
  (price, delivery estimate, stock, qty select, Add to Cart yellow, Buy Now orange).
- **Cart:** left item list (thumb, title, qty stepper, delete/save-for-later),
  right subtotal card (white, sticky).
- **Checkout:** steps layout — shipping address card, payment card (test cards
  labeled simulated), items card, order summary card with Place Order yellow button.
- **Footer:** dark navy "Back to top" strip, multi-column link footer, copyright.

## Typography

- Font: system sans stack (`Arial`-like humanist sans; use system-ui stack).
- Sizes: body 14px, small 12px, price dollars 28px, headings 20–24px.
- Weights: 400 body, 700 headings/prices. Line-height 1.4.

## Color tokens (CSS vars in globals.css)

- `--navy`: #131921 (header) · `--navy-2`: #232f3e (sub-nav/footer)
- `--orange`: #febd69 (search button) / #f3a847 hover · `--yellow`: #ffd814 (add to cart)
- `--link`: #007185 (teal links) · `--price-red`: #cc0c39 (deal red)
- `--bg`: #eaeded page · `--panel`: #ffffff cards · `--border`: #d5d9d9
- `--text`: #0f1111 · `--muted`: #565959 · `--green`: #067d62 (in stock)

## Density & spacing

4px base scale (4/8/12/16/20/24/32). Compact rows in cart/orders; comfortable
cards in catalog. Radius: inputs 4px, cards 4–8px, pills full. Shadows only on
menus/modals/dropdowns.

## Icons

Inline SVG set (24px grid, 1.8px stroke, currentColor): search, cart, menu,
chevron-down/right, star (filled), heart, location pin, user, box, truck,
shield, check, plus/minus, trash, arrow-left. No emoji as UI icons.

## Signature micro-interactions

- Header links: 1px white outline on hover (Amazon's bordered hover).
- Search button: orange → darker orange on hover; focus ring orange on input.
- Add-to-cart: yellow pill, darker on hover, press scale 0.98.
- Star ratings: orange stars (#ffa41c) with fractional fill via clip.
- Deal bars: red gradient progress with "X% claimed" label.
- Transitions 120–200ms ease-out on opacity/background/transform.

## Responsive

- ≥1024px: full header + 3-col detail + side-by-side cart.
- 768–1023px: search wraps below logo row; detail stacks buy box under info.
- <768px: single column, sub-nav scrolls horizontally, touch targets ≥40px.
