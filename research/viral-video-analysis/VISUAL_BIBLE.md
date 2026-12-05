# Skaf Animation Studio — Visual Bible

**Target Direction:** Stylized 3D environments combined with expressive 2D cartoon characters, integrated into a cohesive cinematic world (`1080×1920` / `9:16` vertical, `30 fps`).  
**Benchmark:** Visual craft observed across the six reference videos (`video_01`–`video_06`).

---

## 1. Character Design Principles

- **Head-to-Body Proportions:** Aim for **`1:2.2` to `1:2.5`** total height (large readable head ~40–45% of character height) so facial expressions remain legible on phone screens even in medium-wide shots.
- **Head & Facial Construction:**
  - Clean, high-contrast light skin/cream-white head fill (`#FFF6EC`–`#FFFFFF` or warm stylized skin tones) with a **consistent dark ink outline** (`4–6 px` at `1080×1920`).
  - **Eyes:** Large sclera/pupil contrast with **upper/lower eyelids** for deadpan, skeptical, and squinting states (avoid permanent wide anime eyes; reserve wide eyes for shock).
  - **Eyebrows:** Thick, dark, floating/detachable strokes above the eyes — these are the **#1 emotional driver** at small screen sizes.
  - **Mouth:** Simple high-contrast dark line/bean shapes with clean interior (`#5A1E28`) and minimal teeth/tongue for emphasis.
- **Body & Limbs:**
  - Simple rounded-pill or bell/tunic torsos with 1–2 costume details (belt, buttons, collar, apron, sash).
  - **Stick-style limbs** with rounded caps, dark ink outline, and simple mitten/ink-dot hands + minimal L-shaped feet.
- **Multi-Character Distinction:** Every character in a scene must be distinguishable in silhouette and palette within 0.2 seconds via **headgear** (crown, chef hat, top hat, helmet, hair bun) + **primary torso color** (crimson vs. teal, yellow vs. purple).

---

## 2. Character Animation Principles

- **Pose-to-Pose Clarity Over Constant Motion:** Hold clear, readable attitude poses for `0.3–0.8 s` instead of continuous floaty sine-wave swaying.
- **Acting & Secondary Beats:**
  - **Blinks:** Asymmetric/timed blinks (`0.18–0.24 s`) on beat transitions, not robotic loops.
  - **Micro-Reactions:** Sweat drops, `Zzz` popups, exasperation squiggles, and head tilts (`±8–15°`) synced to narration punches.
  - **Prop Interaction:** Characters must *hold* 3D/2D props (magnifying glass, pot, blueprint, lever) with clear hand placement and occlusion.
- **Lip Sync:** Use snappy viseme changes for spoken character lines; keep characters silent/reactive during external narration.

---

## 3. Environment Construction & 2D/3D Integration

- **3D World Foundation:** Build full 3D sets (architecture, terrain, vehicles, furniture, hero props) with clean stylized geometry, beveled edges, and readable silhouettes.
- **Depth Layering:** Always compose with **Foreground** (rails, grass, desk edge, bars), **Midground** (characters + hero prop), and **Background** (sky, distant mountains/buildings + atmospheric haze).
- **2D-in-3D Integration Rules (Critical):**
  1. **Directional Ground Contact Shadows:** Every 2D character card must cast/receive a grounded contact shadow + directional shadow matching the scene key light.
  2. **Scene-Matched Card Shading:** Never render 2D characters as flat `MeshBasicMaterial` stickers in dark/colored scenes! Tint and shade 2D cards dynamically from the scene's ambient, directional sun, and warm local point lights (moonlight scenes must cool the character card; forge/candle scenes must warm-rim the card).
  3. **True 3D Occlusion:** Characters must stand *behind* foreground 3D props (anvils, desks, ship railings, jail bars) using proper depth testing.

---

## 4. Materials, Lighting & Atmospheric Rendering

- **Materials:** Matte-to-satin stylized PBR/toon materials (`roughness 0.55–0.85`) for stone/wood/cloth, contrasted with crisp metallic specular (`metalness 0.7–0.9, roughness 0.2–0.35`) on gold, bronze, weapons, and coins.
- **3-State Lighting Design:** Every 60-second short should transition across at least 2–3 distinct lighting moods (e.g., **Crisp Daylight** → **Cool Blue Night/Storm with Warm Practical Lanterns** → **Warm Sunset/Fire Climax**).
- **Volumetrics & Atmosphere:** Use subtle distance fog/haze (`near/far` tuned per shot) to separate background silhouettes, plus localized light cones/god-rays and floating dust/spark particles for hero beats.
- **Post-Processing Stack:**
  - World ink/edge outlines (consistent with 2D character ink weight).
  - Shot-aware **Depth of Field (DOF)** keeping character faces razor-sharp while softening distant mountains/cities.
  - **Emissive-only Bloom** for fire, candles, sparks, glowing buttons, and gold glints.
  - **ACES/Neutral Tone Mapping + Shot Color Grade** (avoiding clipped whites or muddy blacks).

---

## 5. Camera Language, Composition & Editing

- **9:16 Vertical Framing:** Keep primary faces and props in the **upper-middle 25%–62%** of the frame; reserve **65%–75%** for 1–3 word captions and **bottom 15%** clear of critical action (platform UI safe zone).
- **Shot Variety:** Mix **Medium 2-shots** (dialogue/reaction), **Wide/High-Angle Establishing Shots** (army/ship/city scale), **POV/Macro Inserts** (hands, mechanisms, documents, gauges), and **Cutaway/X-Ray Diagrams** (pendulums, cross-sections).
- **Camera Movement:** Use smooth dollies, push-ins, and tracking sweeps to connect locations spatially; reserve hard cuts (`2–4 s` rhythm) for comedic/investigative montage beats.
- **Captions:** Bold white sans-serif, thick black outline + subtle drop shadow, 1–3 words per pop, centered at ~68% vertical height, synced tightly to word timestamps.
