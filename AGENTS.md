# SkafAnimationStudio — Visual Quality Standard (Mandatory)

This workspace is dedicated exclusively to **Bob Says So**. Every new episode and 2D-in-3D animation MUST use the upgraded **Studio P0–P3 production stack** (`apps/renderer/src/studio/`) and permanent main cast (**Bob**, **Jack**, **Cal** in `channels/bobsaysso/characters/mainCast.ts`), matching the visual quality of `renders/showcase/bob_upgrade_10s_1080p.mp4` and `renders/showcase/main_cast_{lineup,closeup}.png`.

> **Do NOT use the old `BridgeShort` composition or legacy `bridge/toon.ts` townsfolk as a creative template.** Keep `apps/renderer/src/videos/bridge/` untouched on disk only as the internal low-level shader/rendering dependency imported by `apps/renderer/src/studio/`.

## Canonical Templates

Use these as the structural and visual baseline for all new episodes:
- **Upgraded Full Pipeline (P0–P3):** `apps/renderer/src/videos/showcase/UpgradeShowcase.tsx` (`BobUpgradeShowcase`)
- **Main Cast Lineup (Bob, Jack, Cal):** `apps/renderer/src/videos/showcase/MainCastShowcase.tsx` (`BobMainCastShowcase`)
- **Environment Builders:** `apps/renderer/src/videos/showcase/{daytimeEnv,nighttimeEnv,interiorEnv}.ts`

## Non-Negotiable Production Rules

1. **Lighting, Practicals, Sky & Shadows (`StudioLightingRig` — P2):**
   - Always instantiate `StudioLightingRig` from `apps/renderer/src/studio` (`day`, `golden`, `night`, or `interior`).
   - Use `4096×4096` shadow maps (never `1024×1024` or `512×512`) and dynamic camera-relative sun positioning.
   - Use `updateBlended(moodA, moodB, t, ...)` for smooth time-of-day / mood transitions and `addPracticalLight(...)` for localized warm/colored light pools, volumetric cones, ground pools, and HDR bulb glow in night/interior scenes.
   - Never hand-roll partial `TONE` uniform updates or flat `scene.background` on outdoor scenes — `StudioLightingRig` handles all 8 `TONE` uniforms, all 5 `CHAR` uniforms, `untone()` sky/fog, and `cloudHD` layers.

2. **Characters, Acting & Grounding (`StudioCastStage` + `mainCast.ts` + `StudioActing` — P1):**
   - Always render characters through `StudioCastStage` so they automatically receive distance-tiered canvas resolution (`tierForDistance`) and 2-part multiply grounding shadows (`fxContact` + `fxShadow`). Characters must never float.
   - For recurring cast scenes, use **`drawBob`**, **`drawJack`**, and **`drawCal`** with `MAIN_CAST_SCALES` from `channels/bobsaysso/characters/mainCast.ts` (and `bob-anim/` templates as added). For one-off background/guest characters, use `drawBobCharacter` or custom `Pen` drawings (`headBlob`, `blobPts`, `shadedFill`, `gradFill`, `inkRing(..., thickAngle(light))` in `#241726` plum ink). Never draw flat uniform-stroke polygons.
   - Use continuous acting (`armL`/`armR`, `lean`, `squash`, `bounce`, `hatTilt`), 2D comic `reaction` overlays (`sweat`, `anger`, `shockLines`, `question`, `sparkle`, `zzz`, `idea`), and `StudioActing` helpers (`springStep`, `squashImpulse`, `blinkOnBeats`, `lipSyncFromWords`) instead of abrupt discrete pose toggling.

3. **Camera, 9:16 Framing & Depth of Field (`StudioCamera` + `DOF_PRESETS` — P0):**
   - Always use `frameSubjects9x16` to prevent clipped characters/signs on `9:16` screens, alongside `splineCam`, `orbitCam`, `springPush`, `handheldDrift`, `applyDrift`, `applyCamera`, `pushK`, `glide`, `dolly`, `zoom`, and `kickAt` from `StudioCamera`.
   - Always use `DOF_PRESETS` (`WIDE = 0`, `MILD = 6`, `MEDIUM = 11`, `CLOSEUP = 14`, `EXTREME = 16`).
   - **NEVER set `cInf` between `0.1` and `3.9`** — `LensBlur` expects pixel radii at `1080×1920`, so values like `0.5` or `1.0` silently disable depth of field.

4. **VFX, Diegetic Signs, Captions & Post-Processing (`StudioVfx` + `StudioCaptionsOverlay` + `StudioPostPipeline` — P3):**
   - Use deterministic `StudioVfx` (`SparkEmitter`, `DustMotes`, `SmokePuffs`) for environmental motion and `createDiegeticSign(...)` for guaranteed front-facing, non-mirrored 3D signage.
   - Use `<StudioCaptionsOverlay>` (`mode="dialogue"` with `speakerColors` for dialogue-driven episodes, and `variant="stamp"` or `"tag"` for comic callouts instead of web-app toast pills).
   - Always mount `<StudioPostPipeline focus={focusDistance} cInf={...} lightMode={gradeMode} />` with the matching `StudioGradeMode` (`"day" | "golden" | "night" | "interior"`). Never hardcode `"day"` grading on `"night"` or `"interior"` scenes.

5. **3D Environments, Materials & Assets:**
   - Every world material must use `twoTone(...)` or `lam(...)` — **never raw `MeshStandardMaterial`**.
   - Use `Batch`, `paint.ts` HD procedural textures (`cobbleHD`, `stoneHD`, `planksHD`, `beamHD`, `grassHD`, `facadeHD`, `roofHD`, `brick`), and 3D architectural relief (plinths, cornices, window sills, lintel hoods, door steps, chimneys).
   - Load and place Kenney `.glb` / smooth cartoon vegetation props via `loadKit()`, `prop()`, and `kitClone()`, including near-camera foreground framing props for bokeh depth.
   - Put emissive/HDR glow meshes, VFX particles, sky domes, clouds, and character/effect cards on the `NOINK` layer (`noInkFallback`).

6. **Protection & Pre-Render Gate:**
   - **Never delete, bypass, or rewrite** internal shader files in `apps/renderer/src/videos/bridge/`. Its SHA-256 baseline (`apps/renderer/scripts/bridge-integrity.json`) is verified automatically before every render. Intentional updates require explicit user approval followed by `node scripts/verify-bridge-integrity.mjs --init-baseline --force-approved`.
   - Always render production episodes through `npm run render:episode -- <CompositionId> <outMp4>` inside `apps/renderer/`, which blocks rendering if `typecheck`, `check:bridge`, or `check:visual` fails.
