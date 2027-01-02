# My Shop

A small online shop that runs on **GitHub + Cloudflare Pages**, with payments by **Stripe Checkout**.
No build step and no dependencies.

```
index.html            storefront (five perfume doors + cart drawer)
success.html          shown after a successful payment
style.css, app.js     styling and cart logic
products.json         your catalog (edit this to add products)
functions/api/checkout.js   Cloudflare Pages Function that creates the Stripe session
```

## 1. Put it on GitHub

1. Create a new repository on github.com (e.g. `my-shop`).
2. Upload all files from this folder, keeping the `functions/api/` folder structure.

## 2. Get your Stripe key

1. Create a Stripe account and stay in **Test mode** for now.
2. In the Stripe dashboard go to Developers → API keys and copy the **Secret key** (`sk_test_...`).
   Never put this key in GitHub.

## 3. Deploy on Cloudflare Pages

1. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git.
2. Pick your repository.
3. Build settings: framework preset **None**, build command **empty**, output directory **`/`**.
4. After the first deploy, open the project → Settings → Variables and Secrets and add a
   secret named `STRIPE_SECRET_KEY` with your key. Redeploy.

Test with card `4242 4242 4242 4242`, any future date and any CVC.

## 4. Go live

1. Switch Stripe to live mode and replace `STRIPE_SECRET_KEY` with the live key (`sk_live_...`).
2. Add your own domain under the Pages project → Custom domains.
3. Add your legal pages (imprint, terms, returns, privacy) before taking real orders.

## Optional extras

- **Mood finder (AI):** the "Describe your mood" button always works with built-in keyword matching. For smarter,
  free-text answers in every language, add a secret named `ANTHROPIC_API_KEY` in Cloudflare Pages
  (Settings > Variables and Secrets). The shop then asks Claude (`functions/api/mood.js`); without the key, or if it
  fails, it silently falls back to the built-in matching. Each AI answer costs a small amount of API credit.
- **Perfume chapters:** every perfume page has "Read the story", a short silent scrolling chapter (no voice, no music).
  Code in `chapter.js`, texts in `i18n-chapter.js`.
- **Gift reveal:** the gift link opens an elegant unboxing (`openGift` in `extras.js`).
- **Natural storyteller voice (About us), currently switched off** (`NARRATOR = false` in `about.js`; the button is a music toggle). The "Listen" button reads the story with a natural AI voice through
  `functions/api/narrate.js`, and only appears for languages that have a realistic voice (the phone's robotic voice is
  never used). Today that is English and Spanish (Cloudflare Workers AI, binding `AI`, Deepgram Aura-2). For one soft
  voice in all 8 languages, add a secret named `OPENAI_API_KEY` in Cloudflare Pages (Settings > Variables and Secrets,
  type Secret); it then uses OpenAI `gpt-4o-mini-tts` (voice "shimmer") and the button appears in every language.
  Every sentence is generated once per voice and language and cached at the edge for a year.
- **Discovery Set credit:** the set (5 x 2 ml, EUR 29, edit `products.json`) is credited on a full bottle through a
  Stripe promotion code: in the Stripe dashboard create a coupon (EUR 29 off, ideally one use) with a promotion code, and
  print that code on the card in the box. Checkout already accepts promotion codes.
- **Gifts:** gift orders carry the wrapping, sender name and message in the Stripe order's metadata
  (`gift_wrap`, `gift_from`, `gift_message`). The buyer gets a link that opens the animated gift box.

## Editing the shop

- **Products:** edit `products.json` (`id` must be unique, `price` in euros). Commit and Cloudflare redeploys automatically.
- **Product photos:** put images in an `images/` folder and use `"image": "/images/mug.jpg"`.
- **Wording printed on the bottle label** (for example the "50 ML • 45 %" line): it is drawn in `viewer.js` (`drawLabel`) and is baked into the 3D models, the product photos, the Discovery Set picture and the scroll-animation frames. After changing it, regenerate them with the scripts in `tools/`, in this order (they need playwright and a local three.js r160, see the head of each script):
  1. `python3 tools/texgen.py` (label textures into `tex/`), then `python3 tools/patch_glb_labels.py tex models/*.glb` and `python3 tools/make_ar_models.py` (the light AR models),
  2. `python3 tools/render_photos.py 0 1 2 3 4` (the product photos `images/<id>.jpg`),
  3. `THREE_DIR=<folder of three.js r160> node tools/render_film.js images/seq <id>` for each perfume (the film of the product page, about 10 minutes each;
     raise `r` in the script and `00.webp?r=` in `app.js`, so browsers fetch the new pictures),
  4. `images/discovery-set.jpg` is a composite of the five bottles; only the small text line was repainted in it.
- **The five doors:** the home page shows the five photos as doors. In `products.json`, `wall` is the dark ground of the perfume's own page and `ink` the light text colour used on it.
  The first perfume in the file has the open door at the start; the one with `featured` is the one behind the glowing "New" link.
  The cut-out bottles in `images/bottles/` are made from the product photos with `python3 tools/cut_bottles.py` (needs Pillow);
  run it again after changing a photo.
- **Design rules:** see `DESIGN.md`. Fonts are in `fonts/` (Marcellus, Hanken Grotesk, and Alexandria for Arabic), so visitors load them from your own site.
- **Shipping:** countries and flat rate are at the top of `functions/api/checkout.js`.
- **Order notifications:** Stripe emails you for each payment by default (Settings → Email notifications). Orders and shipping addresses appear in the Stripe dashboard under Payments.

## Security note

Prices are read from `products.json` on the server, so customers cannot change prices from the browser.
