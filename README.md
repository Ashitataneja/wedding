# Prapti & Param · #ParamPra: wedding invitation site

Plain HTML, CSS and JS, built with Vite. Motion uses GSAP (ScrollTrigger, Draggable) and sound uses Howler.

```bash
npm install
npm run dev      # local preview at http://localhost:5173
npm run build    # static site in dist/
```

Status: **step 1 of 6** (S01 box + S02 scroll). This README is completed in step 6:
guest links, dates and copy, swapping images, and deploying.

## Where things live

- `content.json`: names, events, copy and family names. Anything starting with `TODO` is a placeholder.
- `guests.json`: guest groups. `site.com/?g=friends` shows only that group's events.
- `sections/`: one file per section, each with its own init function.
- `src/core/`: shared helpers (image layers, parrot, sound, scroll lock, guest filtering).
- `public/img/`: web-ready images named after the design doc. `public/sound/` holds the placeholder sounds.
- `scripts/asset-map.json` + `scripts/process_assets.py`: turn the Figma exports into `public/img`.
- `docs/asset-audit.md`: missing and renamed artwork.

## Deploy (GitHub Pages)

Every push to `main` builds the site and publishes `dist/` with the workflow in
`.github/workflows/deploy.yml`. One-time setting: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
Live address: https://ashitataneja.github.io/wedding/ (add `?g=friends` etc. for guest links).
