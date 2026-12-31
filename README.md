# Kuber Dhan website

Website of Kuber Dhan Co-operative (Urban) Thrift & Credit Society Ltd., with an admin panel so the society
can change the site themselves.

## Run it

Set these in `.env.local` (or in the host's environment, e.g. Vercel):

```
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=kuberdhan
ADMIN_SESSION_SECRET=<at least 32 random characters>
```

```bash
npm install
node scripts/seed-admin.mjs     # creates the first admin, prints the password once
npm run build && npm start      # http://localhost:4100, admin at /admin
```

- `seed-admin.mjs` also writes `ADMIN_SESSION_SECRET` to `.env.local` if it is missing.
- `node scripts/seed-admin.mjs --reset` gives the first admin a new password (use it only if every admin is locked out).
- The build needs MongoDB reachable, because pages are pre-rendered with the admin's saved changes.

## What the admin can do

| Admin page | What it changes |
|---|---|
| Pages | Click any text, link or photo on a page and change it. Copy or remove list items (FAQ, cards, gallery photos). Google title and description per page. Change a page's web address (the old address forwards to the new one). Hide or show a page. |
| Menu | Header menu and footer links: rename, reorder, add, remove, dropdown items. At most 8 main links and 65 letters in total, so the menu fits on one line. |
| Enquiries | Messages sent from the contact form. Mark each New, Contacted or Closed. |
| History | Every saved change. Restore puts back the version from before it. |
| Site settings | Society name, phone, WhatsApp, email, address, Google Maps link, office hours, UPI ID, social links, announcement bar (message, button, on/off). Used on every page. |
| Admin users | Add or remove admins, reset another admin's password. |
| Your account | Change your own password (needs the current one). |

Login is blocked for 15 minutes after 5 wrong passwords. Removing an admin or changing a password signs that
account out everywhere.

## Where things live

| What | Where |
|---|---|
| Page content | `data/pages/*.json` (original) plus admin changes in MongoDB, applied at render time |
| Header and footer | `data/chrome.json` plus admin changes in MongoDB |
| Placeholders like `{{phone}}`, `{{address}}`, `{{workingTime}}` | filled from Site settings by `lib/site/render.ts` |
| Site settings fields and defaults | `lib/site/fields.ts` |
| Colours | `lib/site/theme.ts` (theme CSS is recoloured when served, via `middleware.ts` and `app/theme-css`) |
| Layout and phone fixes | `public/kd/site.css` |
| Contact form script | `public/kd/enquiry.js` posts to `app/api/enquiry` |
| Logo | `app/brand/logo.svg/route.ts`, built from Site settings and `public/kd/brand/` |
| Photos | `public/kd/photos/`; uploaded images are stored in MongoDB and served from `/media/...` |

## MongoDB collections

| Collection | Holds |
|---|---|
| `pageContent`, `siteChrome`, `siteSettings` | admin changes to pages, header/footer, settings |
| `media` (GridFS) | uploaded images |
| `pageRoutes` | custom page addresses and hidden pages |
| `revisions` | History (last 30 versions of each item) |
| `enquiries` | contact form messages |
| `adminUsers`, `loginAttempts` | admins and failed-login counts |

## How pages are built

- `app/[[...slug]]` renders a page from its JSON. Head tags, CSS and scripts keep their original order so the
  slider, accordion and other front-end scripts work.
- In the page editor every editable element gets a `data-kd-id` (`m-12` = 13th editable element of the page
  body, `h-` header, `f-` footer). Changes are applied to the stored HTML, not the live page.

## Before go-live

- The society should check scheme interest rates, fees and counters, and correct them in the admin.
- Upload the real UPI QR code (Online Payment page and footer) and set the UPI ID and Google Maps link in Site settings.
- Add a second admin, so a forgotten password can be reset without a developer.
