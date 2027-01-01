---
name: Laniko
description: Every perfume is drawn as its own bottle label, on the off-white of the bottle.
colors:
  glass: "#eceae5"
  navy: "#0a1330"
  paper: "#f8f6f1"
  muted: "#4c5162"
  gold: "#ecd9a0"
  gold-line: "#d9bd78"
  gold-dark: "#8a6a2c"
  night: "#0c0e14"
  label-blanc: "#d7b88d"
  label-reve: "#08260f"
  label-noir: "#12100b"
  label-rouge: "#4a0408"
  label-bleu: "#07112e"
typography:
  display:
    fontFamily: Cormorant Garamond, Amiri, serif
    fontSize: 100px
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: 0.06em
  body:
    fontFamily: Cormorant Garamond, Amiri, serif
    fontSize: 1.25rem
    fontWeight: 600
    lineHeight: 1.4
components:
  button-primary:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.glass}"
    padding: 10px 28px
---

# Laniko

## Overview

The shop is built from the thing it sells: the label on the bottle. Each perfume is a panel in its label colour with a double gold frame, its name in spaced capitals, a thin rule with a diamond, and a gold plate to buy it. The page around the labels is the off-white of the bottle.

## Colors

- Each perfume owns three colours in `products.json`: `wall` (label ground), `ink` (writing) and `frame` (the gold lines). Blanc Royal is the one light label, with brown writing.
- Its label, product page, story, pictures and share card all use those three.
- Pages that belong to no perfume are off-white with navy text; at night near-black with cream-gold text. The labels stay the same by day and night.
- Body text keeps a contrast of at least 4.5:1, large text 3:1.

## Typography

Cormorant Garamond for everything; Amiri for Arabic; the system serif for Chinese. The letters are fine, so running text is large (1.25rem) and semi-bold (600), never lighter or below about 1.0625rem. Headings are spaced capitals. Perfume names stay in Latin letters in every language. Numbers use lining figures.

## Layout

One wide label for the new perfume (`featured` in `products.json`), four smaller labels in a row below it (two by two on phones), then the Discovery Set as a white label. The logo stands in the middle of the header, on the leading side on smaller screens.

## Elevation & Depth

Flat colour. Only the bottles, the cart, messages and the gift card cast a shadow.

## Shapes

Square corners. The double frame belongs to labels: perfumes, the Discovery Set, quiz answers, the story and the gift window.

## Components

- **Label** (`labelHTML` in `app.js`, `.lab`): bottle and name open the perfume; heart and button sit inside the frame.
- **Rule** (`.rule`): two thin lines and a diamond, under a label's name only.
- **Button:** a plain plate that turns into an outline on hover.
- **Ways to find a scent:** three compact columns split by thin gold lines; plain rows on phones.
- **Tile:** the bottle on its label colour (`images/bottles/<id>-tile.webp`).
- **Welcome doors:** once per visit, black marble doors close the shop; the gold logo draws itself, and a tap splits the doors along its outline. The owner wants this entrance kept.
- **Messages:** errors stand next to the button that caused them.

## Do's and Don'ts

- Do give a new perfume its `wall`, `ink` and `frame`, then run `tools/cut_bottles.py`.
- Do keep text inside the frame in all eight languages.
- Don't put frames around ordinary page sections.
- Don't add gradients, rounded corners or thin small text.
