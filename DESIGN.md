---
name: Laniko
description: Five doors on one dark stage, one per perfume; one is always open.
colors:
  paper: "#f4efe6"
  ink: "#17120d"
  card: "#fcfaf5"
  line: "#d8cfbf"
  muted: "#665c50"
  gold: "#8b682b"
  gold-night: "#d2ab66"
  stage: "#070504"
  night: "#100d0a"
  wall-blanc: "#22180c"
  wall-reve: "#061a10"
  wall-noir: "#0e0c09"
  wall-rouge: "#22060c"
  wall-bleu: "#060e26"
typography:
  display:
    fontFamily: Marcellus, Alexandria, serif
    fontSize: 84px
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: -0.012em
  body:
    fontFamily: Hanken Grotesk, Alexandria, sans-serif
    fontSize: 1.0625rem
    fontWeight: 400
    lineHeight: 1.55
rounded:
  all: 2px
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.all}"
    padding: 10px 28px
---

# Laniko

## Overview

The first screen is a dark stage with five tall doors side by side. Behind each stands one bottle in its own light. One door is open and shows the name, price and button; pointing at another opens that one. Below the stage the shop turns into ivory paper.

## Colors

- The doors use the shop's own photos, so every ground matches its perfume. `wall` in `products.json` is the dark ground the photo ends in; the perfume's page and story stand on it.
- Outside the perfumes: ivory paper with near-black ink, warm hairlines, gold only for small icons and progress bars. At night the paper turns near-black.
- Body text keeps a contrast of at least 4.5:1, large text 3:1. Names never lie on the white bottle.

## Typography

Marcellus for names and headings: sharp, engraved letters that suit the gold logo. Sentence case, one weight. Hanken Grotesk for everything that is read or pressed: 400 for text, 500 for prices and menu, 600 for buttons and labels. Arabic uses Alexandria, Chinese the system sans. Cormorant Garamond is loaded only for the wording on the 3D bottle's label.

## Layout

The open door is 3.1 times as wide as a closed one. On phones the doors lie on top of each other as strips, and a tap opens one. The menu lies over the doors and becomes paper once they have scrolled away.

## Elevation & Depth

Flat. Only the bottles, the cart, messages and the gift card cast a shadow.

## Shapes

One corner for every box: 2px. Boxes are drawn with a single hairline.

## Components

- **Door** (`doorsHTML` in `app.js`, `.door`): pointing, a first tap or the keyboard opens it; a click on the open door goes to the perfume.
- **Small door** (`cardHTML`, `.lab`): photo, name, price and button, on Discover and the wishlist.
- **Button:** 54px high. Filled for the main action, outlined for the second one; they swap on hover.
- **Ways to find a scent:** one box in three parts; rows on phones.
- **Fields:** 54px high, hairline border that darkens on hover and focus.
- **Tile:** the photo cropped around the bottle (`images/bottles/<id>-tile.webp`).
- **New:** the first link of the menu leads to the newest perfume. It is gold with a soft, slowly breathing glow; nothing else in the menu glows.
- **Film of the perfume page** (`detail-anim.js`, pictures from `tools/render_film.js`): one flowing shot, the light travels over the gold, the background lights up behind the nozzle before the spray. The bottle turns by 0.42 rad in all; the owner wants that amount kept.
- **Mist** (`mist.js`): a fine backlit jet, droplets that catch the light, then a thin veil in the perfume's `smoke` colour. Never a white cloud.
- **Welcome doors:** once per visit, black marble doors close the shop; the gold logo draws itself, and a tap splits the doors along its outline. The owner wants this entrance kept.
- **Messages:** errors stand next to the button that caused them.

## Do's and Don'ts

- Do give a new perfume a photo from the same studio set and a `wall`, then run `tools/cut_bottles.py`.
- Do keep one door open at all times.
- Don't add a second corner size, double borders or gold frames.
- Don't set running text in Marcellus.
