# Skaf Animation Studio — Technical Production Blueprint

**Target Stack:** Windows 11 · RTX 3060 12GB · 16GB RAM · Remotion (`4.0.290`) · React 19 · Three.js (`0.175`) · React Three Fiber · Python 3.11 · FFmpeg  
**Packages Audited:** `packages/engine-core`, `packages/engine-2d`, `packages/engine-3d`, `apps/renderer/src/demos/HybridCharacterDemo.tsx`, `apps/renderer/src/videos/bridge/*`  
**Constraint:** 100% programmatic / code-based visual generation (no AI image or AI video generation).

---

## 1. Current Engine Capability Audit (Code-Verified)

| System | What Exists Today | Gap vs. Reference Benchmark | Action |
| :--- | :--- | :--- | :--- |
| **Timeline & Schema (`engine-core`)** | `EpisodeDefinition`, `SceneDefinition`, `ShotDefinition`, `CameraInstruction`, `DialogueLine`, `AudioCue` | Solid foundation; lacks per-shot **lighting mood**, **DOF focus target**, and **caption track** schema fields | **Extend** `ShotDefinition` & `EpisodeDefinition` |
| **2D Character Design (`engine-2d`)** | `FaceRenderer` (5 head shapes, eyes, brows, noses, mouths, hair, blush, freckles) + `CharacterCanvasRenderer` (capsule limbs, rounded-rect torso) | Current `HybridCharacterDemo` ("Milo") looks like a generic geometric stick/capsule test figure; lacks expressive **lidded deadpan eyes**, **thick-thin ink weighting**, **tunic/costume silhouettes**, and **prop attachment sockets**. Notably, `apps/renderer/src/videos/bridge/toon.ts` already implements superior superellipse heads, plum ink outlines, and deadpan eyelids! | **Redesign / Port** `toon.ts` craft into `engine-2d` |
| **2D Animation (`engine-2d`)** | `IDLE_CLIP`, `WALK_CLIP`, `TALK_CLIP`, `ARM_GESTURE_CLIP`, `evaluateBlink`, `evaluateMouthAnimation` | Missing **pose-hold / snappy attitude curves**, **micro-reaction overlays** (sweat drops, `Zzz`, exasperation squiggles), and **2D-to-3D prop hand sockets** | **Add** reaction overlays & pose-hold presets |
| **2D-in-3D Card Shading (`engine-3d`)** | `CharacterObject.ts` uses `MeshBasicMaterial` + flat `CircleGeometry` contact shadow! | `MeshBasicMaterial` ignores scene lighting, making characters look pasted-on in night/warm/storm scenes. Meanwhile, `bridge/cardshade.ts` already has a custom GLSL `MeshLambertMaterial` shader (`cardShade`) with scene tint, sun-side gradient, and warm rim light! | **Replace** `MeshBasicMaterial` in `CharacterObject.ts` with `cardShade` shader |
| **3D World & Props (`engine-3d`)** | `WorldScene.ts` + `primitives.ts` (basic box/cylinder procedural room, 4 `LIGHTING_PRESETS`) | Only builds a single dark studio room. Needs **modular 3D environment kits** (Kenney CC0 GLBs + procedural terrain/water/architecture) and **3-state lighting transitions** | **Expand** `engine-3d` world builders & asset loaders |
| **Post-Processing** | Absent from `packages/engine-3d`; **present** in `apps/renderer/src/videos/bridge/` (`InkPass`, `LensBlur`, `BloomEffect`, `GradeEffect`, `ToneMappingMode.NEUTRAL`) | Reference quality depends on ink outlines, shot-aware DOF, emissive bloom, and color grading — currently locked inside `videos/bridge/` | **Extract** `bridge/` post-chain into `engine-3d` |
| **Captions & Overlays** | Not yet in `engine-core` / `renderer` | All 6 references use word-synced, bold outlined captions at ~68% height + 2D callouts (`10 FT`, `$1`, stamps) | **Build** Remotion `<CaptionTrack>` + 2D callout layer |
| **Audio & QA (`tools/`)** | `mix.py` (`-15 LUFS`), `short_qa.py`, `faster-whisper` in `.venv` | `faster-whisper` works on CPU `int8` (CUDA needs `cublas64_12.dll`). Needs word-timing export wired to `<CaptionTrack>` and visemes | **Wire** `faster-whisper` / TTS timings into `engine-audio` |

---

## 2. Reproducing Key Reference Visual Techniques in Code

1. **2D-in-3D Lighting & Occlusion:** Port `bridge/cardshade.ts` (`cardShade` on `MeshLambertMaterial`) into `packages/engine-3d/src/character/CharacterObject.ts`, enable `castShadow`/`receiveShadow` on 3D props, and set `depthWrite: true` with `alphaTest: 0.5` on character cards so foreground 3D props (desks, anvils, bars, railings) occlude characters cleanly.
2. **Expressive 2D Characters:** Unify `apps/renderer/src/videos/bridge/toon.ts` (superellipse heads, thick-thin ink outlines, deadpan lidded eyes, painted shadow crescents, tunic/hat silhouettes) with `engine-2d`'s parametric rig & expression system.
3. **3D Environments Without Modeling From Scratch:** Combine **CC0 GLB kits** (e.g., Kenney kits already in `public/bridge/kenney/`) with **Three.js procedural builders** (extruded stone walls, spline rivers/roads, `InstancedMesh` crowds/grass/arrows, custom vertex-shader stylized ocean waves and glowing spark/particle trails).
4. **Cinematic Post-Processing:** Package `InkPass`, `LensBlur` (thin-lens DOF driven by `ShotDefinition` focus target), emissive-only `BloomEffect`, `NEUTRAL` tone mapping, and `GradeEffect` into a reusable `@skaf/engine-3d` `<PostPipeline>` component.
5. **Word-Synced Captions & 2D Callouts:** Render a Remotion HTML/CSS/SVG overlay above `<ThreeCanvas>` driven by `words.json` (1–3 words per pop, bold white sans-serif, `-webkit-text-stroke` + shadow, `top: 68%`).

---

## 3. Performance & Memory Budget (RTX 3060 12GB + 16GB RAM)

- **16GB System RAM Constraint:** Remotion + Chrome ANGLE + Node bundler can hit OOM if multiple high-res `<ThreeCanvas>` instances mount simultaneously during crossfades.
  - **Rule:** Keep **at most 1 `<ThreeCanvas>`** active per shot (render transitions via single-scene camera/lighting interpolation or post-shader crossfade, or cap concurrent canvas DPR at `1.0` during `1080×1920` renders).
  - **Texture Budget:** Cap character `CanvasTexture` at `512×768` (`~1.5 MB` each) and reuse canvases via `CharacterCanvasRenderer` state-key caching.
  - **Instancing:** Use `THREE.InstancedMesh` for armies, trees, grass, and 82-arrow/coin grids (1 draw call instead of 500+).
  - **Shadow Maps:** `1024×1024` or `2048×2048` on key directional light only; disable shadow casting on distant background props.

---

## 4. Prioritized Implementation Roadmap

1. **P0 — Unify Character Craft & Card Shading:** Port `toon.ts` character aesthetics into `engine-2d` and `cardshade.ts` into `engine-3d` `CharacterObject.ts` (eliminates the "pasted-on test character" look).
2. **P1 — Extract Reusable Post-Processing & 3-State Lighting:** Move `InkPass`, `LensBlur`, `BloomEffect`, and `GradeEffect` from `videos/bridge/` into `packages/engine-3d` with shot-level DOF & lighting presets.
3. **P2 — Remotion `<CaptionTrack>` & Audio Word-Timing Pipeline:** Connect `words.json` (from TTS or `faster-whisper`) to both `<CaptionTrack>` (68% height, 1–3 words) and `evaluateMouthAnimation` lip sync.
4. **P3 — Micro-Reactions & Prop Sockets:** Add `sweat`, `zzz`, `squiggle`, `stamp`, and `callout` overlays plus hand-prop attachment points to `engine-2d`.
5. **P4 — Reusable 3D Set & Instancing Builders:** Build `InstancedMesh` crowd/grid helpers, stylized water/rain/particle effects, and modular exterior/interior scene templates in `engine-3d`.
