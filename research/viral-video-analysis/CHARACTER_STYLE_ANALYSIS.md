# Character Style Analysis — Viral Reference Cast

Source: all 20 `contact_sheets/*.jpg` (videos 01–06, 1 fps sheets + cut sheets) and the
full-resolution `extracted_frames/<video>/hook_*.jpg` frames. This document converts what the
frames show into the reusable builder `channels/bobsaysso/characters/viralCast.ts`.

## 1. What the frames show

- **One art family across all six videos.** Every character — king, blacksmith, knight, miner,
  cowboy, swindler, emperor, general, chef, advisor, townsman, farmer — is the same base puppet
  with a costume swap. No character has a rendered 3D body: the "3D" comes from the set,
  lighting, contact shadow and card tint.
- **Head/body ratio.** King close-up (`video_01/hook_03.0s.jpg`, 720×1280): head ≈ 115 × 155 px,
  total figure ≈ 835 px including crown. Head ≈ 22–26 % of body height. Head is an egg:
  width : height ≈ 1 : 1.28, flat-ish crown, tapered chin, no neck.
- **Facial features are small.** Eye width ≈ 8 % of head width, eyes spaced ≈ 30 % of head width
  apart, eyebrows are thin floating arcs 3.5–4 % of head width, mouth is a single small stroke
  below centre. No nose, no blush, no rendered eye whites except in shock.
- **Ink.** Warm-black outline, not pure black, ~3.5–4.5 % of head width, varying width with the
  light (thicker on the shadow side and under the jaw). Limbs are uniform thin ink strokes;
  hands are cream-white mitten ovals.
- **Costumes are one silhouette each.** Distinct in 0.2 s via headgear + one torso colour:
  crown/red robe, brown apron, steel helmet/teal tunic, yellow hard hat/green shirt, brown
  cowboy hat/red shirt, black top hat + dotted waistcoat, flat emperor board/blue robe,
  red general helmet + armour lames, white chef hat, peaked cap/blue coat, bowler/green coat.
- **Shading.** Flat fills, a soft crescent shadow on the side away from the key light, and a
  weak vertical gradient on cloth. The reference never uses full PBR shading on characters.

## 2. Mapping to the builder

`drawViralCharacter(p, outfit, opts)` draws in the 600 × 1000 card design space used by
`StudioCastStage`:

| Reference measurement | Implementation |
| :--- | :--- |
| Head egg 1 : 1.28, flat crown, taper chin | `HA = 82`, `HB = 104`, `headShape()` superellipse (`nTop 2.35`, `nBot 2.12`, `egg -0.085`) |
| Head 22–26 % of figure | sole `975`, legs `104`, torso `405`, head `208` → 27 % |
| No neck, head on shoulders | torso profile starts above `chin`; head drawn after the tunic |
| Rounded shoulders, slight waist, flared hem | Catmull-Rom `profile` in `drawViralCharacter` |
| Ink weight 3.5–4.5 % head width | `ow = 4.4 * u`, `p.inkRing(..., 0.34)` |
| Crescent head shading | `p.shadedFill(hp, "#fffdf8", shadow, light, H.a, 0.32, 0.86, 1.18)` |
| Cloth gradient | `p.gradFill(tp, cloth, mul(cloth, SH_CLOTH), light)` |
| Colour families | `VIRAL_CAST` presets (red/gold, brown, teal/steel, yellow/green, …) |

Expression set: `neutral`, `deadpan`, `smile`, `grin`, `laugh`, `shock`, `stern`, `worried`,
`smug`, `talking`, `closed`.
Pose set: `stand`, `point`, `hold`, `wave`, `think`, `shrug`, `walk`.
Reaction overlays: `sweat`, `anger`, `shockLines`, `question`, `sparkle`, `zzz`, `idea`.

## 3. Usage

```ts
import { drawViralCharacter, drawViralCast, VIRAL_CAST } from
  "../../channels/bobsaysso/characters/viralCast";

// through StudioCastStage
draw: (pen, light) =>
  drawViralCast("king", pen, { expr: "laugh", facing: 1, light, headTilt: -2, reaction: "sparkle" }),

// or a custom guest costume
drawViralCharacter(pen, { top: "#7a4fa8", hat: "tophat", trim: "#e6dcc2" }, { expr: "smug", light }),
```

## 4. Preview assets

- `renders/showcase/viral_cast_10.jpg` — 3-character lineup in the park set.
- `renders/showcase/viral_cast_45.jpg` / `_75.jpg` — close-ups (king, blacksmith).
- `renders/showcase/viral_cast_sheet_full_0.jpg` — 12-costume reference sheet (2160 × 2400).
- `renders/showcase/bob_viral_cast_showcase.mp4` — 3 s lineup → close-up preview.

Compositions:

- `BobViralCastShowcase` — 1080 × 1920, 90 frames, `StudioCastStage` + `StudioLightingRig` daytime.
- `BobViralCastSheet` — 2160 × 2400, 1 frame, pure 2D Pen sheet.

Re-render:

```bash
cd apps/renderer
npm run render:episode -- BobViralCastShowcase ../../renders/showcase/bob_viral_cast_showcase.mp4
BRIDGE_COMP=BobViralCastSheet node scripts/bridge-stills.mjs ../../renders/showcase/viral_cast_sheet_full_ 0 1
```
