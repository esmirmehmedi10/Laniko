# Shop

Mode: persuade
Files: index.html, app.js, features.js, extras.js, chapter.js, style.css, success.html

## Direction contract

THESIS: Choosing a perfume is choosing a room to stand in.
OWN-WORLD: Painted plaster rooms, one hard window of sun, the real bottle on a ledge.
STORY: See the five, open one, add it to the cart; if unsure, take the Discovery Set or answer three questions.
FIRST VIEWPORT: Five rooms filling the screen, one open with name, sentence, price and add to cart.
FORM: seed: none (unavailable). Code-led build, pictures rendered from the shop's own 3D bottles.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Provenance

- `images/rooms/*.webp`: rendered by `tools/render_rooms.js` from `models/*.glb`. No stock pictures, no image generation.
- `fonts/`: Jost and Alexandria, SIL Open Font License (licence files alongside).
- All other pictures were in the shop before.

## Finish review

Done in the build session; Impeccable's own launcher and detector could not run there.
Checked in Chromium: 8 languages at 1440, 1024 (dark), 390 and 360 px for sideways scrolling, clipped controls, broken words and text contrast (text over photographs judged by eye), plus cart, checkout failure, gift, quiz, mood, stories, 3D viewer and thank-you page.
Not checked: real Stripe payment, Safari, Firefox, real phones, augmented reality.
Verdict: ready for the owner's review.
