---
trigger: always_on
---

# Visual Quality Standard (SkafAnimationStudio — Bob Says So)

All new **Bob Says So** episodes MUST use the upgraded `apps/renderer/src/studio/` P0–P3 system and permanent main cast (**Bob**, **Jack**, **Cal** in `channels/bobsaysso/characters/mainCast.ts`), matching `renders/showcase/bob_upgrade_10s_1080p.mp4` and `renders/showcase/main_cast_{lineup,closeup}.png`. Do **not** use the old `BridgeShort` composition as a creative template.

- **Characters & Acting (P1):** Use `StudioCastStage` (for automatic `tierForDistance` + `fxContact`/`fxShadow` grounding) with `drawBob`, `drawJack`, `drawCal` (`MAIN_CAST_SCALES` from `channels/bobsaysso/characters/mainCast.ts`) — or `drawBobCharacter` / Bridge `Pen` craft (`shadedFill` + `inkRing` + `thickAngle`) for guest characters. Drive acting with continuous `armL`/`armR`, `lean`, `squash`, `hatTilt`, 2D `reaction` FX, and `StudioActing` (`springStep`, `squashImpulse`, `blinkOnBeats`, `lipSyncFromWords`).
- **Camera & DOF (P0):** Use `StudioCamera` (`frameSubjects9x16`, `splineCam`, `orbitCam`, `springPush`, `handheldDrift`, `applyCamera`, `kickAt`) and `DOF_PRESETS` (`0`, `6`, `11`, `14`, `16`). Never set `cInf` in `(0.1, 3.9)`.
- **Lighting & Environments (P2):** Use `StudioLightingRig` (`4096×4096` shadows, `untone()` sky/fog, `updateBlended`, and `addPracticalLight` for warm/colored local pools & cones), `Batch`, `twoTone`/`lam` (never raw `MeshStandardMaterial`), `paint.ts` HD textures, 3D relief, and `loadKit()` + `prop()` + `kitClone()`.
- **VFX, Signs, Captions & Post (P3):** Use `StudioVfx` (`SparkEmitter`, `DustMotes`, `SmokePuffs`, `createDiegeticSign`), `<StudioCaptionsOverlay>` (`mode="dialogue"` + `speakerColors`, comic `"stamp"`/`"tag"` callouts), and `<StudioPostPipeline>` with matching `StudioGradeMode` (`day` | `golden` | `night` | `interior`).
- **Pre-Render Gate:** Always render via `npm run render:episode -- <CompositionId> <outMp4>` in `apps/renderer/` (runs `typecheck`, `check:bridge`, and auto-discovered `check:visual`). Leave internal shader files in `apps/renderer/src/videos/bridge/` untouched (only `src/studio/` imports them under the hood).
