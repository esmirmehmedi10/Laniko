---
name: Laniko
description: Five perfume names, as large as the page allows, on the colour of the chosen one.
colors:
  lilac: "#cfc3ea"
  oxblood: "#3b0718"
  lilac-pale: "#ebe4f9"
  lilac-ink: "#e4dcf6"
  lilac-tile: "#b5a4de"
  tint-blanc: "#eed5a8"
  tint-reve: "#a9d9b8"
  tint-noir: "#cdc4bb"
  tint-rouge: "#f3aeb0"
  tint-bleu: "#a9c6f7"
  muted: "#5f3f66"
  night: "#1c0d22"
  tomato: "#ff6a45"
  ink-blanc: "#6b3f0e"
  ink-reve: "#07452c"
  ink-noir: "#1c120e"
  ink-rouge: "#6d0a1c"
  ink-bleu: "#10246b"
typography:
  display:
    fontFamily: Six Caps, Alexandria, sans-serif
    fontSize: 330px
    fontWeight: 400
    lineHeight: 1.24
  headline:
    fontFamily: Six Caps, Alexandria, sans-serif
    fontWeight: 400
    lineHeight: 1.16
  body:
    fontFamily: Karla, Alexandria, sans-serif
    fontSize: 1.0625rem
    fontWeight: 400
    lineHeight: 1.5
components:
  button-primary:
    backgroundColor: "{colors.oxblood}"
    textColor: "{colors.lilac}"
    padding: 12px 28px
---

# Laniko

## Overview

A fashion-magazine cover that sells perfume. The home page is a list of the five names in enormous condensed capitals. One is chosen and takes its own dark ink; its bottle leans beside the list with the price and the button. The page takes the colour of the chosen perfume.

## Colors

- Each perfume owns a light colour (`tint`) and a dark ink (`wall`), both in `products.json`. Sand, green, stone, rose and blue follow the labels.
- The whole home page, from menu to footer, takes the colours of the chosen perfume: tint as ground and ink as text by day, the dark ink as ground by night. `paintGround()` in `app.js` works out the shades in between.
- On the perfume's own page and story the dark ink is the ground, with pale text. Pictures of a bottle always stand on its tint.
- Pages that belong to no single perfume stay lilac with oxblood text. Tomato is only for warnings and one quiz answer.
- Body text keeps a contrast of at least 4.5:1, large text 3:1.

## Typography

Six Caps for headings and names, always in capitals and never below about 4rem, because it is so narrow. Karla for everything that is read. Arabic and Chinese headings use Alexandria or the system font at 42% of the size (`--d`), since those letters are much wider; perfume names stay in Latin letters. Line height never goes below 1.1 for capitals with accents.

## Layout

Names on the leading side, the bottle on the other. On wide screens the bottle stays in place while the list scrolls past, and the name in the middle becomes the chosen one. On phones all five names fit above the bottle.

## Elevation & Depth

Flat colour. Only the bottles, the cart, messages and the gift card cast a shadow.

## Shapes

Square corners everywhere.

## Components

- **Name:** pointing at it, tabbing to it, scrolling to it or a first tap chooses it; a click or second tap opens the perfume.
- **Button:** a plain plate that fills with the ground colour from below on hover.
- **Ways to find a scent:** three compact columns split by hairlines, small bold titles in Karla; plain rows on phones.
- **Tile:** the leaning bottle on its own tint (`images/bottles/<id>-tile.webp`).
- **Messages:** errors stand next to the button that caused them.

## Do's and Don'ts

- Do give a new perfume its own tint and dark ink, then run `tools/cut_bottles.py`.
- Do show the bottle whole, cap and label.
- Don't set running text in Six Caps.
- Don't add gradients, gold trim or rounded corners.
