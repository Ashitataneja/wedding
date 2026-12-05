# Prapti & Param · #ParamPra: wedding invitation site

A one-page, mobile-first invitation. Plain HTML, CSS and JS, built with Vite. Motion uses GSAP (ScrollTrigger, Draggable, ScrollTo) and sound uses Howler.

```bash
npm install
npm run dev      # local preview at http://localhost:5173
npm run build    # static site in dist/
```

## The page, top to bottom

| Section | File | What the guest does |
| --- | --- | --- |
| S01 Box | `sections/s01-box.js` | Tap the seal. The lid lifts off, marigolds drop into a ring, and the view zooms into the box onto the scroll. |
| S02 Scroll | `sections/s02-scroll.js` | Untie the ribbon, then pull the tassel down to unroll the invite. |
| S03 Jharokha | `sections/s03-jharokha.js` | Scrolling opens the shutters. Tap the couple for petals. |
| S04 Our story | `sections/s04-story.js` | Stamps land as you scroll. Tap one to flip it and read its caption. |
| E1 Haldi | `sections/e1-haldi.js` | Tap the bowl: the splash fills the screen, then gathers into the details card. |
| E2 Mehendi | `sections/e2-mehendi.js` | Paint the henna with a finger, then find "P & P" in the palm. |
| E3 Sangeet | `sections/e3-sangeet.js` | Curtains part with the scroll and the couple dances as you scroll. The cassette plays music. |
| E4 Wedding | `sections/e4-wedding.js` | The page holds while the car arrives and the gates open (Skip to jump ahead), the band marches with the scroll, then tie the knot for the seven pheras. |
| S05 Countdown | `sections/s05-countdown.js` | Live days, hours and minutes to the wedding (or, for guests not invited to it, their next event). Tap the sun or moon. |
| S06 Blessings | `sections/s06-blessings.js` | Families, diyas that light as you arrive, elephants that trumpet, and an "Are you excited?" button that fills the screen with emojis. |

Shared helpers are in `src/core/`: image layers, natural motion (`nature.js`: petals, swings, diyas, falling), the parrot guide, sound, the scroll lock, the details card and guest filtering.

## Guest links

`guests.json` lists the groups and the events each one sees:

```json
{ "family": ["haldi", "mehendi", "sangeet", "wedding"], "friends": ["sangeet", "wedding"] }
```

Send `https://ashitataneja.github.io/wedding/?g=friends`. That guest sees only those events: on the scroll, in the event sections, in the menu and in the countdown. A link with no `?g=`, or an unknown group, shows every event. Group names are case-sensitive and must not contain spaces.

## Copy, names and dates

Everything a guest reads is in `content.json`. Any value starting with `TODO` is a placeholder: the site hides it, so guests never see it. The current list is in `docs/placeholders.md`.

- `couple`: names and the hashtag.
- `copy`: every hint, title and button label.
- `events`: `date` (YYYY-MM-DD) and `time` / `endTime` (24-hour) are India time. `map` is the link behind "Get directions"; `dress` is the dress code. The calendar file and Google Calendar link are built from these fields.
- `story`: the four captions on the backs of the stamps.
- `families`: the names in the blessings section.

## Swapping images

1. Export the new frames from Figma into one folder (the files are numbered as in the Figma page).
2. Map each export to its design-doc name in `scripts/asset-map.json`.
3. Run `python3 scripts/process_assets.py <export folder>` (needs Pillow, numpy and scipy). It removes plain backgrounds, trims transparent edges and writes `public/img/<name>.webp`. It also updates `src/asset-sizes.json`, so layout space is reserved before an image loads.

After re-running it, also run `python3 scripts/fix_bulb_glow.py` (smooth glow around the sangeet bulbs) and `python3 scripts/fix_enclosed_bg.py E3_dance_1 E3_dance_2 E3_dance_3` (removes background trapped between arms and legs).

Any image missing from `public/img/` shows as a labelled grey box. Missing and renamed art is listed in `docs/asset-audit.md`. Where a section needs art that does not exist yet, the code uses a fallback until the image is added. `S03_pattern` (the red band behind the names in S03) is cut from `S03_bg`; re-make it if that background changes.

Sounds are placeholders in `public/sound/` (`chime`, `petal`, `dholak`, `trumpet`, `elephant`, `sangeet`). To replace one, drop in a file with the same name.

To retime the car arrival (about 6 s; the page holds still until it ends), edit the `CAR` timings at the top of `sections/e4-wedding.js`.

## Deploy (GitHub Pages)

Every push to `main` builds the site and publishes `dist/` with the workflow in
`.github/workflows/deploy.yml`.

One-time setting: **Settings → Pages → Build and deployment → Source: GitHub Actions**. If it is still set to "Deploy from a branch", GitHub publishes the raw source over the built site and the page loads blank.

The live address is https://ashitataneja.github.io/wedding/. The share preview uses `public/og.jpg`.
