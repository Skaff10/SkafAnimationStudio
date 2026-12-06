# Skaf Animation Studio — Bob Says So Production Loop

This document defines the end-to-end production workflow for **Bob Says So** (`channels/bobsaysso/`), using **Qwen3-TTS** for voices, **Bob / Jack / Cal** (`channels/bobsaysso/characters/mainCast3D.ts`) + `createCharacterBlueprint` on the **3D Procedural Character System** (`apps/renderer/src/studio/character3d/`), and the upgraded **Studio P0–P3** rendering stack (`apps/renderer/src/studio/`).

---

## Channel Profile

| Field | Standard |
| :--- | :--- |
| **Channel** | **Bob Says So** (`channels/bobsaysso/`) |
| **Format** | Dialogue-driven & situation-based relatable comedy/storytelling (narration optional) |
| **Main Cast (3D)** | **Bob** (`BOB_BLUEPRINT`), **Jack** (`JACK_BLUEPRINT`), **Cal** (`CAL_BLUEPRINT`) (`MAIN_CAST_3D` in `channels/bobsaysso/characters/mainCast3D.ts`), rendered via `Studio3DCharacter` (`apps/renderer/src/studio/character3d/`) |
| **Guest Cast (3D)** | Built with `createCharacterBlueprint(...)` (never hand-coded 300-line drawers) |
| **Voices** | Local **Qwen3-TTS** (`tools/qwen3-tts/`, locked per-character profiles in `channels/bobsaysso/voice_profiles.json`) + `faster-whisper` word alignment |
| **Target Output** | `45–60 s`, `1080×1920` (`9:16`), `30 fps`, mastered to `-15 LUFS` |

---

## The 4-Stage Production Loop

### Stage 1 — Story, Banter & Hook Gate (Before Any Code)
1. Draft the situation / dialogue script with Bob, Jack, and Cal (keeping each character's voice and comedic dynamic distinct).
2. Audit against [STORYTELLING_BIBLE.md](file:///D:/SkafAnimationStudio/research/viral-video-analysis/STORYTELLING_BIBLE.md):
   - **0–3 s Hook:** Opens *in media res* on an immediate relatable situation, tension, or absurd line (no slow intros).
   - **Pacing:** Crisp back-and-forth exchanges (`~210–230 WPM`), alternating setups with punchy reactions and visual beats.
   - **Payoff:** Escalating comedic stakes and a clean visual/dialogue button at the end.
3. Scaffold the episode directory:
   ```powershell
   D:\SkafAnimationStudio\.venv\Scripts\python.exe tools\new_episode.py --channel bobsaysso --episode episode-012 --slug my-slug --title "Episode Title"
   ```

### Stage 2 — Audio-First Pipeline (`Qwen3-TTS` + `-15 LUFS` + `words.json`)
1. Write `channels/bobsaysso/episodes/<ep>/audio/script_lines.json` with per-character `speaker` tags (`bob`, `jack`, `cal`, etc.).
2. Generate TTS clips + word alignment:
   ```powershell
   D:\SkafAnimationStudio\.venv\Scripts\python.exe -u tools\qwen3-tts\generate_episode.py --episode-dir channels\bobsaysso\episodes\<ep>
   ```
3. Pace clips to target runtime (`~1.15–1.20x` `atempo`, preserving comedic pauses):
   ```powershell
   D:\SkafAnimationStudio\.venv\Scripts\python.exe -u tools\qwen3-tts\pace_episode.py --episode-dir channels\bobsaysso\episodes\<ep> --tempo 1.18
   ```
4. Author `audio/sfx_cues.json` and mix to `-15 LUFS`:
   ```powershell
   D:\SkafAnimationStudio\.venv\Scripts\python.exe -u tools\qwen3-tts\mix_episode_audio.py --episode-dir channels\bobsaysso\episodes\<ep>
   ```

### Stage 3 — Upgraded Studio P0–P3 Scene & Character Animation
1. **Canonical Visual Templates:** Follow `apps/renderer/src/videos/showcase/Bob3DDemo30s.tsx` (`Bob3DDemo30s`, `renders/showcase/bob_3d_demo_30s_1080p.mp4`), `MainCast3DShowcase.tsx` (`BobMainCast3DShowcase`), and `UpgradeShowcase.tsx` (`BobUpgradeShowcase`, `renders/showcase/bob_upgrade_10s_1080p.mp4`). Do **not** use the old `BridgeShort` composition as a template.
2. **Camera & 9:16 Framing (P0 — `StudioCamera`):**
   - Use `frameSubjects9x16` so characters and signs stay unclipped and cleanly above the ~68% caption band.
   - Use `splineCam`, `orbitCam`, `springPush`, `handheldDrift`, `applyDrift`, `kickAt`, `applyCamera`, and `DOF_PRESETS` (`0`, `6`, `11`, `14`, `16` — never `cInf` in `0.1–3.9`).
3. **Characters, Acting & Lip Sync (P1 — `Studio3DCharacter` + `mainCast3D.ts`):**
   - For **all new episodes**, instantiate `Studio3DCharacter` with `BOB_BLUEPRINT`, `JACK_BLUEPRINT`, `CAL_BLUEPRINT` (`channels/bobsaysso/characters/mainCast3D.ts`) and `createCharacterBlueprint(...)` for guest characters, driving them via `character.animate(...)` (see **"3D Procedural Character System"** below).
   - Legacy 2D-in-3D episodes use `StudioCastStage` + `mainCast.ts` + `bob-anim/` (documented below for reference).
4. **Lighting, Practicals & Sets (P2 — `StudioLightingRig` + `Batch` + `paint.ts` + Kenney Kit):**
   - Use `StudioLightingRig` (`4096×4096` shadows, `untone()` sky/fog, `updateBlended` for smooth mood arcs, and `addPracticalLight` for local pools/cones/HDR glow).
   - Use `twoTone(...)` / `lam(...)` on all world meshes (never raw `MeshStandardMaterial`), `paint.ts` HD textures, 3D architectural relief, and `loadKit()` + `prop()` + `kitClone()`.
5. **VFX, Signs, Captions & Post (P3 — `StudioVfx` + `StudioCaptionsOverlay` + `StudioPostPipeline`):**
   - Use `SparkEmitter`, `DustMotes`, `SmokePuffs`, and `createDiegeticSign` (front-facing, non-mirrored 3D signs).
   - Use `<StudioCaptionsOverlay mode="dialogue" speakerColors={...} />` and comic `"stamp"` / `"tag"` callouts.
   - Mount `<StudioPostPipeline>` with matching `StudioGradeMode` (`day` / `golden` / `night` / `interior`).

---

## 3D Procedural Character System (Mandatory for All New Episodes)

All new **Bob Says So** episodes must use the 3D procedural character system in `apps/renderer/src/studio/character3d/` (exported from `@skaf/studio`) together with `BOB_BLUEPRINT`, `JACK_BLUEPRINT`, and `CAL_BLUEPRINT` (`MAIN_CAST_3D` in `channels/bobsaysso/characters/mainCast3D.ts`).

### Blueprint Factory for Upcoming / Guest Characters
Never write 300-line custom 2D `Pen` drawers for new episodic characters. Define every guest character as a ~15-line `createCharacterBlueprint(...)` config:
- **Body Archetypes (`BodyArchetypeId`, normalized to Head Width `H = 1.0`):** `standard`, `tall`, `short_elderly`, `child`, `wide_chunky`.
- **Sleek Reference-Matched Hair (`HairArchetypeId`):** `none`, `side_part`, `tufted`, `pompadour`, `bun` (with optional `bunPinColor`), `balding`, `tousled_sweep`, `fade_puffs`, `wavy_undercut`.
- **Pitched Hats (`HatArchetypeId`, default `-10°` X-pitch):** `none`, `cap`, `beanie`, `chef_toque`, `stetson`, `police_cap`, `helmet`.
- **1024×512 Outfits (`OutfitPatternId` + `pantsColor` / `beltColor`):** `hoodie_open`, `bomber_jacket`, `utility_overshirt`, `apron`, `dress` (includes 3D flared skirt trim), `suit_tie`, `overalls`, `uniform`, `tshirt_stripe`, `solid`.
- **Outlines & Shading:** Automatically shaded with `twoTone()` and outlined in plum ink (`#241726`, `includeLimbs: false`) with `noInkFallback(root)` isolation.

### `character.animate(opts)` Capabilities
| Feature | Available Controls |
| :--- | :--- |
| **Locomotion (`state`)** | `IDLE`, `WALK` (Z-roll waddle + 75ms head lag), `RUN` (15% aerial phase), `SNEAK` (`-0.22H` crouch + counter-pitched head), `SIT` (`chair`, `front_splayed`, `lounge`, `ground_lean`, `slumped` + `standToSitProgress`), `CRAWL`, `LADDER`, `ZERO_G` |
| **Gestures (`gesture`)** | `none`, `hands_on_hips`, `arms_crossed`, `point` (`pointTargetLocal`), `arms_up_panic`, `shrug`, `facepalm`, `clap`, `cheer`, `wave` |
| **Face (`face`)** | 17 `Expression3DId` presets (`neutral`, `deadpan`, `happy`, `grin`, `smug`, `wink`, `shock`, `panic`, `angry`, `rage`, `worried`, `nervous`, `wince`, `sleep`, `hypno`, `blowing`, `talking`), 2D FX (`sweat`, `head_shake`, `anger_sparks`, `blush`), deterministic auto-blink, and `7–10 Hz` speech lip-snap (`isSpeaking`) |
| **Physics & Framing** | `headBeatTimeSec` (`1.0 → 1.07 → 1.0` over `0.15s`), `squashImpulseTimeSec` / `squashImpulseAmp`, `cameraWorldPos` (`20%–35%` head camera cheat), `leftArm.propSocket` / `rightArm.propSocket`, and `setHandMode("nub" \| "mitten")` |

### Minimal Per-Frame Template
```ts
// 1. Instantiate once in useMemo & mount under env.root (dispose in cleanup useEffect):
const bob = new Studio3DCharacter(BOB_BLUEPRINT);
env.root.add(bob.root);

// 2. Drive each frame inside the scene component:
bob.animate({
  state: "WALK",
  timeSec: f / 30,
  gesture: "none",
  face: { expression: "talking", isSpeaking: true, timeSec: f / 30, seed: 1 },
  cameraWorldPos: camPosVec3,
});
```

---

## Bob Animation Library (Legacy 2D-in-3D Reference)

Every episode featuring Bob **must** use the permanent animation library in `channels/bobsaysso/characters/bob-anim/` (import from `channels/bobsaysso/characters/bob-anim`, i.e. `index.ts`). Do not recreate animations from scratch, and do not use the legacy `drawBobCharacter` poses for Bob when a library clip exists. (Jack and Cal animations are not built yet — use `drawJack` / `drawCal` until they are added.)

### Entry Points
- `evaluateBobRig(req: BobRigRequest)` → returns `{ pose, rootOffset, sockets, cacheKey }` each frame.
- `drawBobRig(pen, pose, light)` → draws the pose inside a `StudioCastStage` `draw` callback (`key: result.cacheKey`, `mirror: result.pose.mirror`).
- Reference implementations: `BobAnimPhase1Preview` … `BobAnimPhase5Preview` in `apps/renderer/src/videos/showcase/`.

### The 4-Layer Mixer (combine freely)
| Layer | `BobRigRequest` field | Library contents |
| :--- | :--- | :--- |
| **1 — Base body** | `locomotion` **or** `sitting` | 18 locomotion clips (`stand_idle`, `look_around`, `walk_left/right/toward/away`, 4 diagonals, `walk_slow/fast`, `run`, `start_walk`, `stop_walk`, `turn_while_walking_*`, `turn_around`) · sitting clips on 5 furniture presets (`FURNITURE_PRESETS`: `chair`, `dining_chair`, `sofa`, `bed`, `floor`) incl. `stand_to_sit` / `sit_to_stand`, lean, cross-legs, fidget — `side` and `front` views |
| **2 — Arms/hands** | `gesture` **or** `interaction` | 26 gestures (`wave`, `point`, `shrug`, `facepalm`, `clap`, `type_keyboard`, `use_phone`, `talk_gestures`, …) · 11 object interactions (`interact_pickup_table/floor`, `interact_put_on_table`, `interact_open/close_door`, `interact_sit_at_table`, `interact_drink_cup`, `interact_eat_food`, `interact_pickup_phone`, `interact_use_computer`, `interact_game_controller`, `interact_throw`, `interact_reach_height`) |
| **3 — Face** | `expression` (+ `lipSync`) | 21 expressions (`neutral`, `talking`, `smiling`, `laughing`, `crying`, `angry`, `shocked`, `surprised`, `confused`, `worried`, `scared`, `disgusted`, `embarrassed`, `sad`, `excited`, `sleepy`, `suspicious`, `sarcastic`, `eye_rolling`, `smirking`, `thinking`) with `blendFrom` / `blendT` transitions; feed `lipSyncFromWords` output into `lipSync` |
| **4 — Contact** | automatic | Floor lock, seat clearance, 2-bone IK (no stretching), hand `sockets` |

Examples: walking + talking + smiling · sitting + laughing + pointing · standing + angry + arms crossed · seated game controller + excited.

### Rules
1. **Pick clips from the library first.** Every Bob action in the script must map to library clips (locomotion/sitting + gesture/interaction + expression). If a needed action is missing, add a new reviewed clip to the library (`locomotion.ts` / `sitting.ts` / `gestures.ts` / `expressions.ts` / `interactions.ts`), update `types.ts`, preview it, and only then use it — never one-off pose code inside an episode.
2. **Root motion is separate.** Add `result.rootOffset` (meters) to Bob's world position; never slide feet by moving Bob at an arbitrary speed. Use `speed` / `durationFrames` on clips instead.
3. **Blend transitions.** Use `weight` ramps (e.g. `glide(clamp01(localF / 4))`) for gestures/interactions and `blendFrom` / `blendT` for expressions and locomotion — no abrupt pose pops. Use `stand_to_sit` / `sit_to_stand` for every sit/stand change.
4. **Match the view to the camera.** Use `view: "side" | "front" | "threeQuarter" | "back"` consistent with the shot; front sitting uses `view: "front"`.
5. **Props use hand sockets.** Parent props (cup, phone, box, controller, door, ball) to `result.sockets.leftHand/rightHand` (`worldOffset`, `attached`, `propProgress`), exactly as in `BobAnimPhase5Preview`. Build real 3D furniture to the dimensions in `FURNITURE_PRESETS` and place Bob's `z` just in front of the seat/table edge so nothing clips.
6. **Never deform Bob.** Don't scale or squash Bob to hide clipping; proportions are locked in `proportions.ts` (`BOB_PROPORTIONS`).
7. **Scene order of operations:** (a) map script beats → library clips, (b) build the `BobRigRequest` per frame, (c) `evaluateBobRig`, (d) place via `StudioCastStage` with `drawBobRig`, (e) sync props to sockets, (f) preview stills and inspect contact/clipping before the gated render.

### Minimal Per-Frame Template
```ts
const res = evaluateBobRig({
  frame: f,
  view: "side",
  locomotion: { clip: "walk_right", startFrame: beatStart },          // or sitting: { clip, furniture: FURNITURE_PRESETS.sofa, furnitureType: "sofa", view, startFrame }
  interaction: { clip: "interact_drink_cup", startFrame: beatStart, weight },  // or gesture: { clip: "point", hand: "right", weight }
  expression: { clip: "smiling", blendFrom: "neutral", blendT, blink },
  lipSync,                                                              // from lipSyncFromWords(...)
});
places.push({
  key: res.cacheKey, x: bobX + res.rootOffset[0], y: groundY, z: bobZ + res.rootOffset[2],
  mirror: res.pose.mirror, grounded: !isSitting,
  draw: (pen, light) => drawBobRig(pen, res.pose, light),
});
```

---

### Stage 4 — Preview Inspection, Gated Render & QA
1. Render preview stills (`npx remotion still`) and visually inspect 3D character framing, hair/outfit `+Z` alignment, connected limbs, grounded feet, lighting, and prop socket contact before full render.
2. **Mandatory Production Render Gate (`render:episode`):** Always render via `npm run render:episode`, which enforces `typecheck`, `check:bridge`, and `check:visual`:
   ```powershell
   Push-Location D:\SkafAnimationStudio\apps\renderer
   npm run render:episode -- <CompositionId> ..\..\renders\bobsaysso\<ep>_1080p.mp4
   Pop-Location
   D:\SkafAnimationStudio\.venv\Scripts\python.exe tools\short_qa.py renders\bobsaysso\<ep>_1080p.mp4 renders\bobsaysso\qa_<ep>
   ```

> **Internal Shader Engine Rule:** `apps/renderer/src/studio/` relies on low-level shaders in `apps/renderer/src/videos/bridge/` under the hood. Never modify files inside `apps/renderer/src/videos/bridge/` without explicit user approval and `node scripts/verify-bridge-integrity.mjs --init-baseline --force-approved`.
