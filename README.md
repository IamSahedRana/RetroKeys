# RetroKeys: project rules (read fully before any task)

## What this is
Mobile-first one-product store (Retro Audio recorder keychain), prepaid bKash only, traffic from organic TikTok. Next.js is the storefront; one Google Apps Script web app (`apps-script/Code.gs`, ALREADY WRITTEN AND TESTED, do not rewrite it) is the database + admin panel. Original design = 7 Stitch HTML screens in `/legacy` (see map below). Port them pixel-faithfully; do not redesign.

## Stack
Next.js App Router, TypeScript strict, Tailwind, shadcn/ui, react-hook-form + zod, Sonner toasts, Vercel. No other packages unless the task says so.
- Check `package.json` first. Next 15+: `params`, `searchParams`, `cookies()`, `headers()` are async (await them). Next 16+: `middleware.ts` is renamed `proxy.ts` (export `proxy`); on 15 use `middleware.ts`. Use whichever matches the installed version.
- Tailwind: if v4, load legacy tokens with `@config "../tailwind.config.ts"` in globals.css (copy `theme.extend` from the `tailwind-config` script in `legacy/product.html` into `tailwind.config.ts`). If v3, put it straight into tailwind.config.ts. Legacy class names (`bg-navy`, `text-on-surface-secondary`, `rounded-DEFAULT`, `p-lg`, `text-body-md`, ...) must work unchanged.
- Fonts: Poppins via `next/font/google` (weights 400,500,600,700) exposed as the `font-*` families from the token config. Icons: Google Material Symbols Outlined `<link>` in layout (same as legacy), used via `<span className="material-symbols-outlined">`.
- Layout: legacy is a centered mobile column (`max-w-[390px] mx-auto`). Keep it on desktop too. Replace `min-h-[884px]` with `min-h-screen`.

## Architecture (fixed)
Browser -> Next.js server (route handlers + server components) -> Apps Script -> Sheets.
- `APPS_SCRIPT_URL` and `APPS_SCRIPT_SECRET` are read ONLY in server code via `lib/sheets.ts` (`import 'server-only'`). Never `NEXT_PUBLIC_`, never logged, never sent to the client.
- Apps Script call: `POST APPS_SCRIPT_URL` body JSON `{secret, action, data}`, `redirect:'follow'`, 8s timeout via AbortController. Response `{ok:true,data}` or `{ok:false,error,message}`. Parse with zod. Retry once on network error for READ actions only. Never auto-retry writes.
- Apps Script does its own validation, locking, order-ID generation, idempotency. The server still validates with zod first.

## Apps Script contract (exact)
Read: `getConfig {}` -> Record<string,string> with keys base_price, compare_at_price, bkash_number, delivery_window, marquee_text, promo_marquee, whatsapp_number, active_experiment, offer_deadline, batch_label, site_url, courier_name (any may be empty string).
`getExperiments {}` -> `[{experiment_id,variant_id,weight,price|null,compare_at_price|null,headline,cta_text}]` (running only).
`getReviews {}` -> `{reviews:[{name,district,rating,text,photo_url,date}], stats:{avg_rating,approved_count,delivered_count,orders_this_week,units_available}}`.
`getOrder {order_id,phone}` -> `{order:{order_id,created_at,name,district,area,qty,price_charged,status}, payment:{status:'none'|'pending'|'verified'|'mismatch'|'not_found', trx_id, amount_expected, amount_received, amount_due, verified_at, pay_deadline}, delivery:null|{courier,tracking_code,consignment_id,pickup_date,delivered_date,status}, reviewed:boolean}` (dates are ISO UTC strings or '').
Write: `createOrder {name,phone,district,area,address,note,qty,price_charged,variant_id,src,video_id,session_id,client_token}` -> `{order_id,created_at,duplicate?}`.
`submitPayment {order_id,phone,payer_number,trx_id}` -> `{status:'pending',duplicate?}`.
`resubmitTrx {order_id,phone,trx_id,payer_number?}` -> `{status:'pending'}`.
`submitReview {order_id,phone,rating,text,photo_url?}` -> `{status:'received'}`.
`logEvents {events:[{timestamp,session_id,anon_id,event,variant_id,src,video_id,device,in_app_browser,meta}]}` -> `{logged:n}` (max 50 per call; event name must be in the allow-list below).
Error codes: UNAUTHORIZED, BAD_REQUEST, INVALID_PHONE, INVALID_TRX, NOT_FOUND, TRX_IN_USE, ALREADY_SUBMITTED, ALREADY_REVIEWED, BAD_STATE, TOO_MANY_PENDING, BUSY, INTERNAL. Map each to a friendly message in `lib/errors.ts`. BUSY, INTERNAL and network failures => "Please try again" + retry button. Never show raw error text from Apps Script for INTERNAL.
Event allow-list: page_view, scroll_25, scroll_50, scroll_75, scroll_100, gallery_swipe, video_play, faq_open, review_scroll, order_now_click, whatsapp_click, checkout_view, field_error, checkout_submit, order_created, payment_view, copy_bkash_number, copy_order_id, app_switch_return, trx_submit, payment_abandon, trx_resubmit.

## Business rules (never change)
- Prepaid only. bKash Send Money + manual TrxID check by owner. NO cash on delivery text anywhere.
- Delivery window = `Config.delivery_window` (default '4–7 days'), counted from payment verified. Estimated date range = verified_at + min..max days (parse the two numbers from the text; fall back to hiding dates if unparsable).
- bKash number, WhatsApp number, support email text come from Config / `lib/site.ts`. No placeholders (`01XXXXXXXXX`, `8801700000000`). If WhatsApp number is empty, hide every WhatsApp button.
- Price is decided on the server: unit price = running experiment variant price (from cookie `rk_exp`) else `Config.base_price`; `price_charged = unit price x qty`. Browser price is ignored. Checkout has NO quantity control (legacy has none): qty = 1.
- Reviews: only real, approved ones from `getReviews`. Review section, star rating and "orders delivered" pill appear only when real data supports them (reviews need approved_count >= 3; pill needs delivered_count > 0). No customer avatar photos in the pill. No fake or placeholder reviews.
- No fake scarcity ("Only 5 left" removed). Honest elements only: `batch_label` + `units_available` (if > 0), `offer_deadline` (if in the future), `orders_this_week` (if >= 5).
- No Meta Pixel, no ad pixels. Only first-party events + Microsoft Clarity.
- Order status enum: payment_pending, verified, mismatch, not_found, packed, shipped, delivered, cancelled, refunded. ('placed' is only a timeline label, never a stored status.) Put the union + zod enum in `lib/types.ts`.
- Owner decisions (final): keep the ORDER VIA WHATSAPP button and the floating WhatsApp button (log `whatsapp_click`; hide only if Config.whatsapp_number is empty). `promo_marquee` is plain text only, no multi-quantity pricing. The 3 UGC videos are real customer videos, keep them.
- Packing copy everywhere: "within 24–48 hours after payment is verified".

## Legacy screen map (rename files into /legacy exactly like this)
product.html (Retro Audio recorder) -> app/(store)/page.tsx
checkout-details.html -> app/checkout/page.tsx
checkout-payment.html -> app/order/[id]/pay/page.tsx
order-confirmed.html (Payment confirmed) -> app/order/[id]/page.tsx when verified/packed/shipped/delivered
payment-mismatch.html -> same page, status mismatch
payment-not-found.html -> same page, status not_found
track.html -> app/track/page.tsx
No legacy file exists for "Order received / verifying": build it from the order-confirmed layout with honest copy ("We received your TrxID. We are verifying your payment. Updates will be sent on WhatsApp and appear here."; never claim verified; no estimated dates until verified).
Copy all static text and classes from the legacy files, EXCEPT the fixes below. Static text that stays: product copy, how-to blocks, FAQs, comparison table, in-the-box, sizing, "7-day easy replacement", footer email retrokey@outlook.com and hours.

## Fixes to apply while porting
1. Marquee 1 -> `Config.marquee_text` (remove "Only 5 left", "COD"). Marquee 2 -> `Config.promo_marquee`, hidden if empty.
2. Rating line "4.8 - 10+ Reviews" -> real stats, hidden until approved_count >= 3. Pill "25+ orders Delivered" -> real delivered_count.
3. Replace the 5 placeholder reviews with real ones (Carousel), hidden until 3 approved. Add "Verified buyer" badge.
4. "Insured & tackable Shipping" -> "Insured & trackable Shipping". "2 and 8 days" -> Config.delivery_window. "Dispatched via Steadfast Express" -> Config.courier_name. "SMS Tracking" -> "WhatsApp tracking updates".
5. Footer tracker (hardcoded "In Transit ... (COD)") -> small form that navigates to `/track?id=RK-XXXX`. Footer policy links -> real pages `/policies/[slug]` (privacy-policy, refund-policy, terms-of-service, shipping-policy, contact-information). Write short plain-English text using ONLY facts in this file (prepaid bKash, delivery window, full bKash refund if we cannot deliver, 7-day replacement if faulty, contact email/hours, data collected: name, phone, address, TrxID, anonymous usage events, Clarity; not sold). Header "Track Order" -> /track. Credit line "Design & Developed by Abdulla Sahed" = plain text, no click.
6. Remove all toast-only fake interactions ("Added to cart!", "Opening WhatsApp", policy toasts). Real behavior or nothing.
7. Remove prefilled demo values (phone 01745, TrxID, order id, "Rahim", dates, "SF-88421903").
8. Checkout: districts = all 64 districts of Bangladesh (`lib/bd-locations.ts`); area = text input with `<datalist>` suggestions from the legacy lists (never blocks free typing). Mobile input shows fixed "+88" prefix, 11 digits, live validation (no error shown until touched).
9. Payment: the always-ticked preorder checkbox becomes a real required checkbox (default checked, can be unticked, validated). Amount, bKash number, refund sentence all dynamic.
10. All images/videos local under /public (see assets). No `lh3.googleusercontent.com` URLs left in the codebase.

## Pages behavior
- Order access: after create, set httpOnly signed cookie `rk_o_<ORDERID>` (HMAC-SHA256 with APPS_SCRIPT_SECRET over `orderId|phone`, 30 days, sameSite lax, secure in prod). Pages /order/[id], /order/[id]/pay read it server-side. No valid cookie => show phone verification form (POST lookup, then set cookie). Wrong phone and unknown ID show the SAME message. Phone is never put in a URL.
- /order/[id]/pay: only for status payment_pending with payment.status 'none'. If pending/verified/etc => redirect to /order/[id]. Large order ID + copy button + "Send this link to my WhatsApp" (wa.me share of the page URL; no number needed). Show pay_deadline countdown text only when pay_deadline is non-empty.
- Mismatch page: show amount_received, amount_expected, amount_due. If amount_due is 0 or negative => "Please contact WhatsApp support" (no resubmit form). Resubmit form needs new TrxID (+ payer number prefilled if known).
- Not-found page: show submitted trx_id, "resubmit before {pay_deadline}".
- In-app browser (TikTok/Instagram/FB): detect via user agent; show dismissible "Open in browser" hint on pay page only. Never block.
- Timeline (single shared component): Placed -> Payment verified -> Packed -> Shipped (courier + tracking code + copy) -> Delivered, plus cancelled/refunded variants. Show a timestamp only when the data has one.

## Routes and files
app/(store)/page.tsx, app/checkout/page.tsx, app/order/[id]/pay/page.tsx, app/order/[id]/page.tsx, app/track/page.tsx, app/review/[id]/page.tsx, app/policies/[slug]/page.tsx, app/api/orders/route.ts (POST with `intent`: create | submit_trx | resubmit_trx | lookup | review), app/api/events/route.ts, middleware.ts or proxy.ts, lib/{sheets,config,types,validators,errors,routes,site,bd-locations,assets,auth,track}.ts, scripts/{extract-assets,check-links}.mjs.

## Coding rules
- COMPLETE files only. Never `...rest unchanged`, TODO stubs, pseudo-code, or placeholder functions.
- No `any`. Validate ALL external input with zod: request bodies, Apps Script responses, cookies, route params, query params.
- Phone: Bangladesh mobile = 01 + digit 3-9 + 8 digits; accept +880/880/spaces/dashes; normalize to `01XXXXXXXXX`. TrxID: 8-12 chars A-Z0-9, uppercase.
- Server components by default; `'use client'` only for interactive pieces (carousels, accordions, forms, sticky bar, toasts). Prefer shadcn components named in the stack; keep legacy visuals.
- Every fetch has timeout + handled failure. Site MUST render with Sheets down (defaults in `lib/config.ts`: base_price 699, compare_at_price 999, delivery_window '4–7 days', empty numbers). Never show stack traces; always a friendly message and a way forward.
- Every route has loading, empty and error states. Unknown/expired/cancelled order => friendly page, never a crash or 500.
- Forms: disable submit while pending, `client_token` (uuid per submit attempt, kept in state until success) for createOrder, honeypot hidden field (reject silently if filled), field-level errors, focus first invalid field.
- localStorage/sessionStorage ALWAYS inside try/catch, with SSR guard. Checkout form progress saved to localStorage, cleared on success.
- No dead links: every `href` is a `lib/routes.ts` constant that exists. No `href="#"` unless it is an in-page anchor whose id exists.
- Accessibility: labels on inputs, `alt` on images, `aria-label` on icon buttons, real `<button>`/`<a>`. Respect `prefers-reduced-motion` for the marquee.
- Never log secrets, phone numbers or addresses. Never commit `.env*`.
- Performance: hero image `priority`, other images lazy, `next/image` with width/height for local images, video `preload="none"`.

## Workflow rules
- Do ONLY the phase you are given. Do not touch files outside its scope unless a bug requires it (then say so).
- Do not edit `apps-script/Code.gs`. If you think it has a bug, say so in the final reply.
- Before finishing run `npm run check` (`tsc --noEmit && next lint && next build`). Fix every error until it passes.
- If `/legacy` is missing a file you need, STOP and ask. Do not invent design or copy.
- Final reply: max 8 lines: files created/changed, manual steps for the owner, known gaps. No code echoes, no explanations.