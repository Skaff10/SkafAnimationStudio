# Skaf Animation Studio — Bob Says So Production Loop

This document defines the end-to-end production workflow for **Bob Says So** (`channels/bobsaysso/`), using **Qwen3-TTS** for voices, **Bob / Jack / Cal** (`channels/bobsaysso/characters/mainCast.ts`) as the recurring main cast, and the upgraded **Studio P0–P3** rendering stack (`apps/renderer/src/studio/`).

---

## Channel Profile

| Field | Standard |
| :--- | :--- |
| **Channel** | **Bob Says So** (`channels/bobsaysso/`) |
| **Format** | Dialogue-driven & situation-based relatable comedy/storytelling (narration optional) |
| **Main Cast** | **Bob** (`drawBob`, `1.0`), **Jack** (`drawJack`, `1.0`), **Cal** (`drawCal`, `1.13`) in `channels/bobsaysso/characters/mainCast.ts` |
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
1. **Canonical Visual Templates:** Follow `apps/renderer/src/videos/showcase/UpgradeShowcase.tsx` (`BobUpgradeShowcase`, `renders/showcase/bob_upgrade_10s_1080p.mp4`) and `MainCastShowcase.tsx` (`BobMainCastShowcase`). Do **not** use the old `BridgeShort` composition as a template.
2. **Camera & 9:16 Framing (P0 — `StudioCamera`):**
   - Use `frameSubjects9x16` so characters and signs stay unclipped and cleanly above the ~68% caption band.
   - Use `splineCam`, `orbitCam`, `springPush`, `handheldDrift`, `applyDrift`, `kickAt`, `applyCamera`, and `DOF_PRESETS` (`0`, `6`, `11`, `14`, `16` — never `cInf` in `0.1–3.9`).
3. **Characters, Acting & Lip Sync (P1 — `StudioCastStage` + `mainCast.ts` + `StudioActing` + `bob-anim` library):**
   - Render Bob, Jack, and Cal via `StudioCastStage` using `drawBob`, `drawJack`, `drawCal`, and `MAIN_CAST_SCALES`.
   - **Bob MUST be animated with the reusable Bob Animation Library** (`channels/bobsaysso/characters/bob-anim/`) — see the mandatory section **"Bob Animation Library (Mandatory for Every Episode)"** below. Never hand-roll Bob poses, walk cycles, sit poses, or prop-holding arms.
   - Drive expressive acting with `springStep`, `squashImpulse`, `blinkOnBeats`, `lipSyncFromWords(f, WORD_TIMINGS, speaker)`, and 2D comic `reaction` overlays (for Bob these flow through the library's `lipSync` and `expression` layers).
4. **Lighting, Practicals & Sets (P2 — `StudioLightingRig` + `Batch` + `paint.ts` + Kenney Kit):**
   - Use `StudioLightingRig` (`4096×4096` shadows, `untone()` sky/fog, `updateBlended` for smooth mood arcs, and `addPracticalLight` for local pools/cones/HDR glow).
   - Use `twoTone(...)` / `lam(...)` on all world meshes (never raw `MeshStandardMaterial`), `paint.ts` HD textures, 3D architectural relief, and `loadKit()` + `prop()` + `kitClone()`.
5. **VFX, Signs, Captions & Post (P3 — `StudioVfx` + `StudioCaptionsOverlay` + `StudioPostPipeline`):**
   - Use `SparkEmitter`, `DustMotes`, `SmokePuffs`, and `createDiegeticSign` (front-facing, non-mirrored 3D signs).
   - Use `<StudioCaptionsOverlay mode="dialogue" speakerColors={...} />` and comic `"stamp"` / `"tag"` callouts.
   - Mount `<StudioPostPipeline>` with matching `StudioGradeMode` (`day` / `golden` / `night` / `interior`).

---

## Bob Animation Library (Mandatory for Every Episode)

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
1. Render preview stills (`npx remotion still`) and visually inspect framing, expressions, ground contact, lighting, **and Bob's library-driven contact points (feet on floor, seat/table clearance, hands on props, no clipping)** before full render.
2. **Mandatory Production Render Gate (`render:episode`):** Always render via `npm run render:episode`, which enforces `typecheck`, `check:bridge`, and `check:visual`:
   ```powershell
   Push-Location D:\SkafAnimationStudio\apps\renderer
   npm run render:episode -- <CompositionId> ..\..\renders\bobsaysso\<ep>_1080p.mp4
   Pop-Location
   D:\SkafAnimationStudio\.venv\Scripts\python.exe tools\short_qa.py renders\bobsaysso\<ep>_1080p.mp4 renders\bobsaysso\qa_<ep>
   ```

> **Internal Shader Engine Rule:** `apps/renderer/src/studio/` relies on low-level shaders in `apps/renderer/src/videos/bridge/` under the hood. Never modify files inside `apps/renderer/src/videos/bridge/` without explicit user approval and `node scripts/verify-bridge-integrity.mjs --init-baseline --force-approved`.
