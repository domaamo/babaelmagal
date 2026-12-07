# BABA ELMAGAL — Multi-page catalogue

A multi-page catalogue site for BABA ELMAGAL, an Egyptian clothing brand.
Visitors browse the homepage, open a category, open a product, add items to
a cart, search the catalogue, and send the finished order to WhatsApp in one
message. The site never takes payment and never creates an account.

English only. The brand wordmark is plain text (`BABA ELMAGAL` in Anton)
until a real logo file exists.

Pages: `index.html` (home), `category.html` (one category or all products),
`product.html` (one product), `cart.html`, `search.html`, `faq.html`. All
pages are plain files — no router, no build step, no server code. The cart
lives only in the visitor's browser (`localStorage`, key `bem_cart_v1`).

## Preview locally

The pages load their products with `fetch`, so opening an HTML file directly
from disk will not load the product grid or the product details. Serve the
folder with any static server, for example:

```bash
cd site
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Every page works from a pasted URL, for
example `http://localhost:8000/product.html?p=black-oversized-tee`.

## Deploy

### GitHub Pages (current live host)

1. Push this folder to a public GitHub repository.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**,
   branch `main`, folder `/` (root).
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
Adding one object to the `products` array is enough: it appears on its
category page through its `category` field, in Best sellers if `featured`
is `true`, in search through its name, category and `tags`, and on its own
page through its `slug`.

- `id`: unique string, never reused.
- `slug`: unique, lowercase, hyphens only — this is the product URL
  (`product.html?p=<slug>`).
- `price` is a number only (`450`, not `"450 EGP"`). The currency label
  comes from `brand.currency`.
- `category` must match one of the `id` values in `categories`
  (`tshirts`, `jackets`, `pants`, `jeans`). This is the only thing that
  decides which category page the product appears on.
- `images`: array of photo paths; the first is the cover. Put the photo in
  `assets/` and point at it, for example `"images": ["assets/p-007.jpg"]`.
  Use a 4:5 photo. With one image the thumbnail row on the product page
  stays hidden.
- `colours`: array of `{ "name", "hex" }`. May be empty — then the product
  page shows no colour picker.
- `sizes`: array of strings, for example `["S", "M", "L", "XL"]` or
  `["30", "32", "34", "36"]` for jeans. May be empty.
- `tags`: search words only, never shown anywhere on the site. English
  words are lowercase; Arabic words are written normally, so a visitor who
  types Arabic still finds the English listing.
- `badge`: optional text (`"New"`, `"Best seller"`, `"Melton"`). Leave it
  out (or empty) for no badge. `badgeStyle` is `"accent"` or `"dark"`.
- `featured`: `true` puts the product in Best sellers on the homepage.
- `description`: one plain sentence, no HTML.
- `active`: `false` hides the product everywhere, including its own page.
- Category counts on the tiles are computed from the `products` array, so
  adding or removing a product updates the count automatically.

## Replace the WhatsApp number

In `data/products.json`, change `brand.whatsappNumber` to the real number in
international format **without** a plus sign, for example `"201001234567"`.

While it is still the placeholder `20XXXXXXXXXX`, every "Order on
WhatsApp" button is disabled and the browser console shows one warning.
Do not commit a real private number unless the brand owner has approved it.

`brand.instagram` and `brand.facebook` hold the footer links.

## Real photos

The photos in `assets/` are free stock photos from Pexels, used as
placeholders until the brand's own photographs exist. Replace any of them
with the brand's photos using the same file names and the site updates
automatically. If a product gets more photos, add them to its `images`
array — the product page shows a thumbnail row for each one.

## Swap the wordmark for a real logo

In every HTML file, find the header link:

```html
<a class="wordmark" href="index.html" aria-label="BABA ELMAGAL — home">BABA ELMAGAL</a>
```

Replace the text with an image, keeping the same class and link:

```html
<a class="wordmark" href="index.html" aria-label="BABA ELMAGAL — home"><img src="assets/logo.png" alt="BABA ELMAGAL" height="28"></a>
```

The layout does not need to change. Do the same for the footer wordmark
(`<p class="wordmark footer-wordmark">BABA ELMAGAL</p>`).

## Notes

- There is no admin panel, login, cart on a server, checkout, database, or
  API key in this build. The only thing stored on the device is the cart
  (`bem_cart_v1` in localStorage: product id, colour, size and quantity —
  nothing personal). The only outbound action a visitor can take is opening
  WhatsApp.
- No cookies and no tracking are used.
