# Brand assets

Source artwork and logo exports for Elsbeth's Quill. The site serves its own
copies from `public/brand`, `public/icons` and `src/app` (favicon, icons).

| File | Use |
|---|---|
| `logo-on-black.jpg`, `logo-on-white.jpg`, `logo-on-paper.jpg` | Original artwork, as supplied |
| `logo-mark.svg` | Master vector logo (burgundy `#6F0126`, lash `#230A10`), transparent background. Traced from `logo-on-white.jpg`. |
| `logo-mark-dark.svg` | Same mark in rose `#D7809B`, for dark backgrounds where burgundy disappears |
| `logo-mark.png`, `logo-mark-dark.png` | 648×1000 transparent PNGs of the above, for places that don't take SVG (social profiles, email) |

App icons put the burgundy mark on the paper tile `#EDECE8`, so they read on
light and dark browser tabs: `src/app/favicon.ico` (16/32/48), `src/app/icon.svg`,
`src/app/apple-icon.png` (180), and `public/icons/` for the web app manifest.
