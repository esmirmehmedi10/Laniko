---
name: Laniko
description: Five sunlit colour rooms, one for each perfume.
colors:
  chalk: "#f5f5f7"
  aubergine-black: "#171318"
  muted: "#5d5660"
  line: "#d9d6dc"
  night: "#151216"
  plaster: "#e2a98c"
  emerald: "#0b7a4b"
  tobacco: "#4a2a18"
  crimson: "#c4122c"
  cobalt: "#1f46c4"
  saffron: "#eba21d"
typography:
  display:
    fontFamily: Jost, Alexandria, sans-serif
    fontSize: 6rem
    fontWeight: 500
    lineHeight: 0.92
    letterSpacing: -0.03em
  headline:
    fontFamily: Jost, Alexandria, sans-serif
    fontWeight: 500
    lineHeight: 1
    letterSpacing: -0.015em
  body:
    fontFamily: Jost, Alexandria, sans-serif
    fontSize: 1.0625rem
    fontWeight: 400
    lineHeight: 1.55
rounded:
  plate: 2px
components:
  button-primary:
    backgroundColor: "{colors.aubergine-black}"
    textColor: "{colors.chalk}"
    rounded: "{rounded.plate}"
    padding: 12px 26px
---

# Laniko

## Overview

Every perfume lives in a plaster room painted in its own colour, with one hard window of sun crossing the wall. The home page is those five rooms side by side: one stands open, the others wait as narrow doors. Colour is carried by whole walls, never by small accents. Everything around the rooms is a quiet cool chalk (or near-black in dark mode).

## Colors

- Each perfume owns three values in `products.json`: `wall`, `shade` (the wall out of the sun) and `ink` (text on the wall). Pages about a perfume use them through `--wall`, `--shade` and `--ink`.
- Plaster is Blanc Royal, emerald Rêve Paradoxé, tobacco Noir Prestige, crimson Rouge Absolu, cobalt Bleu Éternel. Saffron belongs to the Discovery Set and to warnings.
- A perfume's colour is used for that perfume. Emerald also confirms (language chosen, order paid).
- Body text keeps a contrast of at least 4.5:1, large text 3:1.

## Typography

Jost for everything, because its circles and straight strokes match the logo. Alexandria for Arabic. Both are served from `/fonts`. Weights 400 and 500 only. Large names are set tight, never above 6rem. Arabic gets no letter spacing and more line height. Cormorant appears only on the bottle labels.

## Layout

Full-width bands with one side margin (`--pad`). Text starts at the leading edge; there are no floating cards. On phones the rooms stack: the open room shows the bottle above its text, the others are 50px doors. Everything uses logical properties so Arabic mirrors.

## Elevation & Depth

Depth comes from light in the pictures. Only things that really lie on top (cart, message, gift card) cast a shadow.

## Shapes

Square, like the bottle. 2px corners on plates; pictures and bands have none.

## Components

- **Button:** the bottle's label, a solid plate with a fine inner rule. The rule moves outward on hover and inward when pressed. Secondary buttons are an outline.
- **Room:** picture, name, one sentence, price, add to cart, heart. The door shows the name.
- **Tile:** upright room picture, used in the cart, comparison, wishlist, results and share card.
- **Messages:** errors stand next to the button that caused them.

## Do's and Don'ts

- Do give a new perfume its own wall colour and render its room with `tools/render_rooms.js`.
- Do keep the bottle's cap and label fully visible.
- Don't put a screen in front of the shop.
- Don't add gold trim, gradients on text, or small capitals above headings.
- Don't mix two perfumes' colours in one control.
