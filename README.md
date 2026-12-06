# BABA ELMAGAL — Showcase Website

A single-page showcase site for BABA ELMAGAL, an Egyptian clothing brand.
It shows the collection and sends every order to WhatsApp. It does not sell
anything itself: no cart, no checkout, no accounts, no database.

English only. The brand wordmark is plain text (`BABA ELMAGAL` in Anton)
until a real logo file exists.

## Preview locally

The site loads its products with `fetch`, so opening `index.html` directly
from disk will not load the product grid. Serve the folder with any static
server, for example:

```bash
cd site
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Deploy

### GitHub Pages

1. Push this folder to a public GitHub repository.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**,
   branch `main`, folder `/` (root) — or `/site` if the repository root
   holds other files.
4. Save. The site is live at `https://<username>.github.io/<repo>/`.

### Cloudflare Pages

1. In the Cloudflare dashboard go to **Workers & Pages → Create → Pages**.
2. Connect the GitHub repository (or drag-and-drop this folder).
3. Build command: none. Build output directory: the folder that holds
   `index.html` (`.` if the repo root is the site).
4. Deploy. The site is live on the `*.pages.dev` address.

No build step and no server code are needed anywhere.

## Add or edit a product

Edit `data/products.json` — nothing about products is hardcoded in the HTML.

- To add a product, add an object to the `products` array (keep the same
  keys). Put the photo in `assets/` and point `image` at it, for example
  `"image": "assets/p-007.jpg"`. Use a 4:5 photo.
- `price` is a number only (`450`, not `"450 EGP"`). The currency label
  comes from `brand.currency`.
- `badge` is optional. Allowed values: `"New"`, `"Best Seller"`, `"Milton"`.
  Leave it out for no badge.
- `category` must match one of the `id` values in `categories`
  (`tshirts`, `jackets`, `pants`, `jeans`).
- Category counts on the tiles are computed from the `products` array, so
  adding or removing a product updates the count automatically.
- Set `"available": false` to hide a product without deleting it.

## Replace the WhatsApp number

In `data/products.json`, change `brand.whatsappNumber` to the real number in
international format **without** a plus sign, for example `"201001234567"`.

While it is still the placeholder `20XXXXXXXXXX`, every "Order on
WhatsApp" link is disabled and the browser console shows one warning.
Do not commit a real private number unless the brand owner has approved it.

## Swap the wordmark for a real logo

In `index.html`, find the header link:

```html
<a class="wordmark" href="#" aria-label="BABA ELMAGAL — home">BABA ELMAGAL</a>
```

Replace the text with an image, keeping the same class and link:

```html
<a class="wordmark" href="#" aria-label="BABA ELMAGAL — home"><img src="assets/logo.png" alt="BABA ELMAGAL" height="28"></a>
```

The layout does not need to change. Do the same for the footer wordmark
(`<p class="wordmark footer-wordmark">BABA ELMAGAL</p>`).

## Photos

The photos in `assets/` are free stock photos from Pexels, used as
placeholders until the brand's own photographs exist. Replace any of them
with the brand's photos using the same file names and the site updates
automatically.

## Notes

- There is no admin panel, login, cart, checkout, database, or API key in
  this build. The only outbound action a visitor can take is opening
  WhatsApp.
- No cookies and no local storage are used.
