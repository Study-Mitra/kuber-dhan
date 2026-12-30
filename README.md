# kuber-dhan

Website of Kuber Dhan Co-operative (Urban) Thrift & Credit Society Ltd., with a click-to-edit admin.
The layout started as a port of a WordPress/Elementor site; content, colours and branding are Kuber Dhan's.

## Run it

Set these in `.env.local` (or the host's environment):

```
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=kuberdhan
```

```bash
npm install
node scripts/seed-admin.mjs     # creates the admin, prints the password once, writes ADMIN_SESSION_SECRET
npm run build && npm start      # http://localhost:4100, admin at /admin
```

`node scripts/seed-admin.mjs --reset` issues a new password. The build needs MongoDB reachable,
because pages are pre-rendered with the admin's saved edits.

## Where things live

| What | Where |
|---|---|
| Colours (the whole palette) | `lib/site/theme.ts` — every blue in the theme CSS and page HTML is moved onto these hues when served |
| Name, phone, WhatsApp, email, address, social links | Admin → Site settings (defaults in `lib/site/fields.ts`) |
| Layout fixes, rounded cards, mobile fixes | `public/kd/site.css` |
| Logo | `app/brand/logo.svg/route.ts`, built from Site settings + `public/kd/brand/emblem.png` |
| Society photos | `public/kd/photos/` |
| Page content | `data/pages/*.json` (base) + MongoDB `pageContent` (admin edits) |

Page HTML contains placeholders like `{{phone}}`, `{{shortName}}`, `{{address}}`; `lib/site/render.ts` fills them
from Site settings on every render. A social link left empty in settings hides its icon.

## How it is put together

- `app/[[...slug]]` renders a page from `data/pages/<slug>.json`. Head tags, CSS and scripts keep their original
  order, so the Elementor / Slider Revolution front-end scripts run as designed.
- `middleware.ts` sends `/wp-content/**/*.css` through `app/theme-css`, which recolours it with `lib/site/theme.ts`.
- Admin edits live in MongoDB (`pageContent`, `siteChrome`, `siteSettings`, images in the `media` GridFS bucket)
  and are applied over the JSON at render time.
- `scripts/rebrand.mjs` is the one-time pass that turned the scraped copy into Kuber Dhan content (names,
  placeholders, photos, committee, FAQ, removed demo content). It is safe to re-run. Do not re-run
  `scripts/scrape.mjs`: it downloads the original site again and would overwrite this content.

## Admin

- **Pages**: every page with View / Edit. In the editor, hover shows what is editable; click a heading, text,
  button, link or photo, change it on the right, Save. Header and footer edits apply to every page.
  Items in a list (FAQ question, card, gallery photo, committee member) can be copied or removed.
- **Site settings**: society name, registration number, phone, WhatsApp, email, address, social links.

Every editable element gets a `data-kd-id` (`m-12` = 13th editable element of the page body, `h-` header,
`f-` footer). Edits are applied to the stored HTML, not the live DOM.

## Still to do before go-live

- Contact / membership forms post to `/wp-admin/admin-ajax.php`, which does not exist here. They need a backend.
- Scheme interest rates, fees, office hours and the counters (members, team) are from the original site.
  The society must check them and correct them in the admin.
- A real UPI QR code should be uploaded on Online Payment and in the footer (currently the emblem).
# kuber-dhan
# kuber-dhan
# kuber-dhan
