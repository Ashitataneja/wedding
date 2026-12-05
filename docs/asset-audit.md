# Figma asset audit (step 1)

Source: Figma page **Wedding Website**, 129 images.

**How the file is set up:** there are no section frames and no named layers.
Each picture is a loose image called "image N" ("Folk Indian Motif Moodboard 1" for the first).
So there were no Figma positions to read. Positions come from the composed scene images
(for example image 17 and image 18 for S01, image 31 and image 32 for S02) and are set in each `sections/*.js` file.

**Backgrounds:** every part sits on a solid light-grey (#F4F4F4) background.
Seven images (4, 25, 80, 83, 102, 106 and 115) have a fake grey checkerboard
"transparency" baked into the pixels. `scripts/process_assets.py` removes both kinds of background.
The full mapping from "image N" to file name is in `scripts/asset-map.json`.

## Missing (no artwork in Figma)

| Expected file | Used in | What the site does for now |
|---|---|---|
| S00_parrot_fly_up, S00_parrot_fly_down | parrot guide, every section | The sitting parrot bobs while it flies. When the two files exist, the 120 ms flap starts on its own. |
| S03_shutter_left / _right closed→open frames | S03 | There is one closed shutter (image 48) and three whole-window pictures with one shutter open (images 47, 49, 50). Step 2 will use the single shutter, mirrored, with a 3D swing. |
| E4_pheras_back | E4 pheras | Not available. A labelled grey placeholder until supplied. |
| S06_elephant_trunk_up | S06 | Not available. A labelled grey placeholder until supplied. |
| The design doc "Website Image Prompt Pack" | copy table, What-moves lists | It was not attached to the message. Copy is placeholder text marked TODO. |

## Named by me (please confirm)

| Figma image | Saved as | Note |
|---|---|---|
| image 10 | S00_border | Five other border strips (images 5–9) are kept as S00_border_alt_1…5. Tell me if you prefer another one. |
| images 14, 15 | S00_parrot_alt_1, _alt_2 | Extra sitting parrots, not used yet |
| image 19 / 20 | S01_bg / S01_bg_alt | Two almost-identical backgrounds |
| image 47, 49, 50 | S03_frame_left_closed, S03_frame_left_open, S03_frame_right_open | Whole jharokha with shutters baked in |
| image 62 | UNKNOWN_rope_bow | A red-and-yellow rope bow. Is it a kalava or gathbandhan knot? |
| image 72 | E1_splash_medium_2 | A second medium splash |
| image 4 | E2_couple_found_alt | A landscape crop of E2_couple_found |
| image 78 | E2_cone | Mehendi cone, not in the brief |
| images 98, 107, 115 | E4_bg_gate, E4_bg_baraat, E4_bg_mandap | The three E4 screens |
| images 2, 3, 121 | design-ref/REF_characters_* | Character sheets, reference only |
| images 17, 18, 31, 32, 63, 74, 84, 97 | design-ref/*_scene* | Composed scenes, used only for positions |

## Sounds

These are placeholders I synthesised myself (no licence issues), made by `scripts/make_placeholder_sounds.py`.
Replace the files in `public/sound/` and keep the same names:
`chime.wav`, `petal.wav`, `dholak.wav`, `trumpet.wav`, `elephant.wav`, `sangeet.wav` (an 8-second loop).
