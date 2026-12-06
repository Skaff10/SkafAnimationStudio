# Character Design & Three.js Replication Specification

## 0. Dataset Scope
* **Core Character System (`video_1`, `video_3`–`video_9`):** All 8 videos share one unified 3D character system—cel-shaded/soft-toon **sphere-head + pill-torso + dark stick-limb** rigs with 2D-projected vector facial expressions and thick black outlines. This specification targets this unified system.
* **Outlier (`video_2`):** `video_2.mp4` uses a completely separate 2D/3D-cel anime style (~7.5-head realistic anatomy, 5-finger articulated hands, angular jawlines, layered samurai armor, cloth physics, grayscale + red palette). Exclude `video_2` from the stick-capsule rig unless building a separate humanoid skinned-mesh pipeline.

---

## 1. Proportions & Body Architecture
All measurements are normalized to **Head Width (`H = 1.0`)**.

| Component | Standard Adult (`video_1`, `3`, `4`, `7`, `8`, `9`) | Tall / Authority (`video_5` Capt., `video_6` Guard) | Short / Elderly (`video_6` Grandma) | Child (`video_4` Crowd) | Wide / Chunky (`video_6` Bunkmate) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Total Height** | `3.25H – 3.50H` | `3.70H – 4.00H` | `2.70H – 2.90H` | `~2.40H` (overall `0.62x` scale) | `3.30H – 3.50H` |
| **Head (W × H × D)** | `1.00H × 0.92H × 0.96H` | `1.00H × 0.92H × 0.96H` | `1.00H × 0.92H × 0.96H` | `1.00H × 0.94H × 0.96H` | `1.00H × 0.92H × 0.96H` |
| **Neck** | `0.00H` (head overlaps torso top by `0.05H–0.08H`) | `0.00H` | `0.00H` | `0.00H` | `0.00H` |
| **Torso (W × H × D)** | `0.72H × 1.25H × 0.58H` | `0.78H × 1.40H × 0.62H` | `0.66H × 0.98H × 0.54H` | `0.65H × 0.90H × 0.55H` (tapered) | `1.18H × 1.35H × 0.72H` |
| **Leg Length (Hip to Floor)** | `1.15H – 1.25H` | `1.38H – 1.55H` | `0.80H – 0.90H` | `0.72H – 0.80H` | `1.10H – 1.20H` |
| **Arm Length** | `1.08H – 1.22H` | `1.25H – 1.35H` | `0.85H – 0.95H` | `0.75H – 0.82H` | `1.15H – 1.25H` |
| **Limb Tube Diameter** | `0.070H – 0.085H` | `0.070H – 0.085H` | `0.068H – 0.078H` | `0.065H – 0.075H` | `0.080H – 0.090H` |

### Structural Rules
* **Head Shape:** Slightly oblate sphere (`scaleY = 0.92`, `scaleZ = 0.96`). Skin base color is warm off-white/cream (`#F3ECE4` to `#FCF6EE`) so pure white sclera (`#FFFFFF`) and teeth remain readable against the face.
* **Torso Shape:** Vertically elongated capsule/pill compressed along the Z-axis (`depth ≈ 0.80 × width`), giving a subtly flattened oval cross-section. Outfits (overalls, pockets, ties, buttons, nameplates, armor plates, belts) are primarily painted onto the torso UV map, supplemented by minimal extruded 3D trim (sashes, straps, aprons, holsters, backpacks).
* **No Pelvis / Separate Waist Mesh:** Legs plug directly into the bottom hemisphere of the torso at `X = ±0.17H`, `Y = torsoBottom + 0.08H`, `Z = 0`.
* **Shoulder Sockets:** Arms plug into the upper-lateral sides of the torso at `X = ±(torsoWidth * 0.47)`, `Y = torsoTop - 0.25H`, `Z = 0`.
* **Feet:** No shoe meshes by default. Each leg tube terminates in a tight rounded `~85°–90°` forward bend forming a stubby foot tip of length `0.17H – 0.22H` with a rounded hemisphere end-cap (splayed outward `15°–22°` in front-facing idle poses).
* **Hands:**
  * **Default (wide/medium shots):** Rounded hemisphere end-cap matching arm radius (or subtle `1.15x` bulbous nub); zero fingers.
  * **Close-up grip shots (`video_1` phone, `video_4` wallet, `video_7` steering wheel):** Swap/scale end-cap to a flattened dark mitten blob (`1.6x–2.2x` tube diameter) with an optional simple thumb nub.

---

## 2. Hair, Facial Hair & Headgear

### Hair Shell Construction
* **Geometry:** Sculpted 3D cap/helmet shell conforming tightly over the upper hemisphere of the head at `radius = 1.035–1.07 × headRadius` with a solid inward lip (`0.03H` thickness) along the hairline so it casts a crisp contact shadow on the forehead and receives its own outer black toon outline.
* **Back & Side Coverage (`video_8` 00:25.5–00:29):** Wraps smoothly down `45%–55%` of the back of the head and terminates in a clean horizontal/curved hem, leaving the lower back of the cream sphere exposed.
* **Surface Detail:** Flat or softly shaded base color with **2–5 dark etched/painted contour lines** indicating the part and radial hair flow (never individual strand geometry).

### Modular Hair Archetypes
1. **Side-Parted Smooth Cap (`video_3`, `video_8`):** Smooth dome shell with 1 deep diagonal part seam and 1–2 subtle triangular bang notches over the forehead.
2. **Tufted / Quiff Cap (`video_1` New Guy, `video_6` Protagonist):** Base cap plus 1–3 low-poly sculpted central peaks/acorn tufts along the crown.
3. **Asymmetric Pompadour (`video_4` Rival, `video_8` Purple Jacket):** Thick front-swept roll projecting `~0.15H–0.20H` past the forehead with a bright top highlight band.
4. **Bun / Topknot + Pin (`video_1` Navigator, `video_5` Samurai, `video_6` Grandma):** Base cap + separate sphere/cylinder bun mounted at `(0, +0.52H, -0.18H)` + optional skewering cylinder (hairstick/pencil).
5. **Balding / Side Fringe (`video_6` Old Inmate, `video_8` Crowd):** No crown cap; two crescent temple clumps at `(±0.48H, +0.12H, 0)` optionally joined by a thin rear fringe arc.

### Headgear & Facial Hair Rules
* **Headgear Scaling & Tilt:** Hats (caps, chef toques, Stetsons, police caps, helmets) are oversized (`1.10x–1.40x` head width) and pitched **backward `-8° to -15°` around X** so eyebrows and forehead expressions are never occluded from eye-level cameras.
* **Facial Hair:** Mustaches and goatees (`video_5`, `video_6`, `video_7`, `video_9`) are crisp flat/low-extrusion dark shapes layered directly on the front face plane between eyes and mouth; upper lip mustaches lift/deform slightly when shouting mouths activate.

---

## 3. Facial Expression System

### Spatial Layout (Front `+Z` Hemisphere)
* **Nose:** None.
* **Eyes:** Centered vertically at `Y = +0.06H to +0.12H` (just above head equator), horizontal spacing `X = ±0.14H to ±0.17H`.
* **Eyebrows:** Thick rounded-end dark bars (`length = 0.18H–0.22H`, `thickness = 0.038H–0.050H`) positioned `0.12H–0.16H` above eye centers. Independent left/right height (`±0.05H`) and rotation (`±35°`) carry ~70% of the emotional read.
* **Mouth:** Centered at `X = 0`, `Y = -0.14H to -0.22H`.
* **Animation Cadence:** **Discrete snappy swaps** (0–2 frames / instant texture or mesh toggle) rather than slow morph-target interpolation, paired with a quick head micro-bounce (`scaleY: 1.0 -> 1.07 -> 1.0` over `0.15s`) on major emotional beats.

### Eye Preset Catalog
| Preset | Visual Spec | Primary Use |
| :--- | :--- | :--- |
| `dot_neutral` | Solid dark vertical ovals (`0.07H × 0.11H`), `#111114` | Default attentive/listening |
| `half_lid` | Vertical ovals flat-clipped across top `40%–55%` with a bold horizontal upper lid line | Signature deadpan, unimpressed, smug, tired (`video_3`, `4`, `7`, `9`) |
| `happy_arc` | Upward-curving thick black arcs (`^ ^`) | Smiling, laughing, pleased (`video_1`, `3`, `4`) |
| `closed_sleep` | Downward-curving arcs (`u u`) or flat dashes (`- -`) | Sleeping, blinking, calm (`video_3`, `5`, `9`) |
| `wince_chevron` | Inward-pointing chevrons (`> <`) | Exertion, straining, laughing hard (`video_4` 00:00, `video_5` 00:27) |
| `wink` | One `happy_arc` + one `half_lid` or `dot_neutral` | Scheming, confident (`video_3` 00:22, `video_6` 00:40, `video_9` 00:26) |
| `wide_shock` | Large white sclera circles (`0.22H–0.28H` dia, often touching at center bridge), thick black outline, tiny pinprick pupils (`0.035H`) | Panic, shock, realization (`video_1`, `4`, `5`, `7`, `9`) |
| `angry_glare` | `half_lid` or `wide_shock` eyes with brows rotated `-22° to -35°` inward, overlapping upper eye rim | Rage, determination (`video_1` 00:28, `video_6` 00:00, `video_9` 00:14) |
| `glow_rage` | Emissive red (`#FF2A2A`) narrowed slits with additive bloom halo | Extreme fury (`video_7` 00:29–00:30) |
| `hypno_detail` | Oversized outlined sclera containing high-detail glowing iris or reflected graphic | Trance / target fixation (`video_3` 00:27, `video_7` 00:53) |
| `glasses` | Dark opaque lenses or translucent tinted aviators; **eyebrows remain floating above the top rim** | Cool/shady/official characters (`video_6`, `8`) |

### Mouth Preset Catalog
| Preset | Visual Spec | Primary Use |
| :--- | :--- | :--- |
| `flat` | Short horizontal dash (`0.12H–0.15H` wide) | Deadpan, neutral |
| `smirk` | Slight asymmetric upward curve (`0.16H–0.20H`), shifted `+0.03H` X | Confident, sly (`video_3`, `4`, `8`) |
| `grin_teeth` | Wide D-shape (`0.28H–0.36H`), black outline, solid white fill (or dark cavity + white upper bar + pink bottom tongue) | Joy, triumphant (`video_1`, `4`, `6`, `8`) |
| `gritted` | Rounded rectangle (`0.24H–0.30H × 0.11H`), white fill + 1 horizontal midline + 3–5 vertical tooth dividers | Effort, anger, awkward fear (`video_4`, `5`, `6`, `8`, `9`) |
| `shout_open` | Tall dark oval/inverted-U (`0.20H × 0.24H`), white upper/lower teeth strips + pink tongue | Yelling, screaming (`video_1` 00:28, `video_5` 00:14, `video_9` 00:14) |
| `wavy_worry` | Horizontal sine-wave squiggle (`~` / `w`, `0.18H–0.24H` wide) | Nervous, confused, dread (`video_1`, `3`, `4`, `5`) |
| `frown` | Downward-curving arc (`0.16H–0.22H`) | Annoyed, sad (`video_3`, `6`, `8`) |
| `talk_o` | Small dark oval (`0.09H–0.14H`) | Mid-speech vowels, snoring, gasp (`video_3`, `4`, `5`) |
| `puffed_blow` | Tiny pursed center `o` flanked by two vertical cheek-puff arcs `( )` | Blowing air (`video_9` 00:49) |

### Expressive 2D/3D Face FX Overlays
* **Sweat Drop:** Light blue (`#96D8FF`) outlined teardrop with white specular dot anchored at `(±0.36H, +0.26H, +0.35H)`, animating slowly downward `-0.08H` with fade/loop (`video_1`, `4`, `5`, `6`, `9`).
* **Head-Shake Vibration Arcs:** 2–3 concentric dark curved strokes offset `±0.08H–0.16H` outside left/right head silhouette, toggling visibility at `12–15 Hz` (`video_3` 00:19–00:20).
* **Blush:** Soft low-opacity pink circles (`#FF8A9A`, alpha `0.35`) below outer eye corners (`video_5` 00:00).
* **Anger Sparks / Lightning:** Jagged dark-red emissive bolts pulsing around limbs/head (`video_7` 00:29–00:30).

---

## 4. Hand & Leg Movement Kinematics

### Dual-Mode Limb Deformation
Observed across all 8 videos, arms and legs switch seamlessly between two visual bend profiles—replicated cleanly in Three.js via a **3-point Quadratic Bezier (`TubeGeometry`)** or **3-segment Catmull-Rom spline with adjustable knee/elbow sharpness**:
1. **Smooth Noodle Arc (Relaxed / Idle / Expressive):** Mid control point pushed gently outward along the elbow/knee pole vector, producing a fluid continuous C-curve (hanging arms, hands on hips, crossed arms, seated dangling legs).
2. **Articulated 2-Bone IK Bend (Locomotion / Sitting / Gripping):** Tight rounded corner at the midpoint (`50%` limb length) behaving like a crisp elbow/knee hinge while keeping rounded continuity (walking, running, sitting knees, holding tools).

### Hand & Arm Pose Patterns
* **Idle Relaxed:** Arms hang beside torso with slight outward convex arc (`elbowOffsetX = ±0.08H`), hands resting near lower torso height; subtle breathing oscillation (`±0.015H` vertical).
* **Hands-on-Hips (`video_1` 00:00, `video_4` 00:04, `video_6` 00:29):** Hand targets lock to torso flanks `(±0.35H, torsoMid - 0.15H, 0.05H)`; elbows flare sharply out to `±0.58H`.
* **Arms Crossed (`video_1` 00:35, `video_5` 00:58):** Both arm curves wrap tightly across the front chest (`Z = +torsoDepth/2 + 0.04H`), overlapping horizontally.
* **Pointing / Explaining (`video_1` 00:06, `video_4` 00:08, 00:20):** Active arm extends `85%–100%` straight toward target/camera with slight upward lift; secondary arm remains on hip or relaxed.
* **Arms-Up Panic / Victory (`video_1` 00:27, `video_4` 00:33, `video_5` 00:14):** Both arms swing upward to `135°–165°` in a wide U/V arc with high-frequency jitter (`6–10 Hz`, `±0.03H`) during shouting/panic.
* **Reaching & Rubber-Hose Stretch (`video_3` 00:07.5–00:08.5):** Arm length may dynamically stretch up to `1.20x–1.35x` rest length when reaching distant props so the torso stays cleanly framed without awkward leaning.
* **Prop Parenting:** Props (cups, phones, flashlights, hammers, swords, steering wheels) attach directly to the hand end-cap transform; two-handed props expose `leftGrip` and `rightGrip` sockets that drive both arm IK targets while the torso counter-tilts `5°–12°`.

---

## 5. Locomotion Cycles (0.5s Frame-by-Frame Analysis)

### A. Walking (`video_1` 00:05, `video_6` 00:45–00:52, `video_8` 00:25–00:29)
* **Cycle Frequency:** `0.9s – 1.2s` per full 2-step cycle (`~1.7 – 2.2 steps/sec`).
* **Stride Length:** `0.65H – 0.90H` horizontal spread between contact and rear foot.
* **Torso Motion:**
  * Vertical hip bob: `±0.06H – 0.09H` at `2×` stride frequency (lowest at contact/passing-down, highest at mid-stance).
  * Forward pitch lean: `5° – 10°`.
  * Lateral Z-roll waddle: `±4° – 7°` tilting slightly away from the lifted swing leg.
* **Leg Mechanics:**
  * **Stance leg:** Straight to lightly flexed (`5°–15°` knee bend) sweeping backward from `+0.35H` to `-0.40H` in local Z.
  * **Swing leg:** Knee flexes forward `45° – 75°`, lifting foot `0.18H – 0.28H` off ground; foot L-tip stays aligned with travel heading (slight `10°` toe-down drop at apex).
  * **Back View (`video_8` 00:26–00:28.5):** Feet track cleanly along parallel rails at `X = ±0.16H` with tiny outward swing clearance (`+0.03H`) to avoid leg intersection.
* **Arm Counter-Swing:** Opposite phase to legs, `±25° – 40°` shoulder swing with `15° – 30°` relaxed elbow bend (overridden whenever holding props).
* **Head Follow:** Inherits torso bob with `~60–90ms` secondary spring lag; commonly **cheated 20°–35° toward the camera** (`3/4` view) so facial expressions stay legible while moving laterally.

### B. Running / Jogging (`video_5` 00:00, 00:19, `video_7` 00:24.5–00:25)
* **Cycle Frequency:** `0.50s – 0.65s` per full 2-step cycle (`~3.1 – 4.0 steps/sec`).
* **Stride Length:** Wide scissor spread of `1.10H – 1.45H`.
* **Torso Lean:**
  * Casual jog (`video_7` 00:24.5): `12° – 18°` forward X-pitch.
  * Urgent sprint/dash (`video_5` 00:00, 00:19): `25° – 38°` forward X-pitch.
* **Vertical Bounce & Flight Phase:** `±0.10H – 0.14H` vertical arc with a brief **aerial phase** (~15% of cycle) where both feet clear the ground by `0.08H – 0.15H`.
* **Leg Mechanics:**
  * Front leg reaches strongly ahead of torso with knee bent `40° – 60°`.
  * Rear push-off leg kicks far behind torso with sharp `65° – 100°` knee flexion (`video_5` 00:19, `video_7` 00:24.5).
* **Arm Pump:** Elbows lock to crisp `75° – 105°` L-bends swinging vigorously `±55° – 75°` front-to-back in strict counter-phase to legs.

### C. Sitting & Stand-to-Sit (`video_1`, `video_3`, `video_4`, `video_5`, `video_6`, `video_7`, `video_8`)
* **Torso Anchor:** Bottom dome of torso capsule rests directly tangent to the seat plane (`torsoBottomY = seatSurfaceY`).
* **Stand-to-Sit Transition (`video_3` 00:04.5–00:06.5):** `0.7s – 1.0s` cubic ease-in-out descent of torso onto seat while knee pole vectors push smoothly forward (`Z+`) to transition straight legs into a `90°` seated bend; finishes with a subtle `0.04H` squash-settle bounce upon seat contact.
* **Seated Pose Variants:**
  * **Standard Chair / Stool / Bench (Side View — `video_3` 00:12–00:17, `video_6` 00:36):** Thighs project horizontally forward (`0.45H – 0.55H`) from lower-front torso, bend cleanly `90°` downward at knees, shins drop vertically (`0.60H – 0.70H`) to floor or footrest ring (`video_8` 00:14).
  * **Front View (`video_1` 00:10, `video_3` 00:06, `video_5` 00:20, `video_7` 00:20):** Knees splay outward (`X = ±0.24H to ±0.32H`) to keep foreshortened legs readable; feet either plant flat on ground or dangle/swing slowly (`±8°`) when seated on elevated bunks/benches (`video_1` 00:10, `video_6` 00:22).
  * **Lounge / Folding Chair (`video_4` 00:22, `video_7` 00:20, 00:34):** Torso reclines `-8° to -15°` backward; arms rest along armrests (`elbow bent 85°–100°`).
  * **Ground Sit / Tree Lean (`video_7` 00:01–00:04):** Torso reclines `-25° to -35°`; legs extend casually forward along ground with asymmetric knee flex (`~30°` and `~65°`).
  * **Asleep / Slumped (`video_3` 00:00–00:02, `video_5` 00:18):** Head pitches forward/sideways `12°–20°`, arms hang dead-straight vertically downward or fold loosely across stomach.

### D. Secondary Locomotion States
* **Sneaking / Tiptoeing (`video_4` 00:22.5, `video_5` 00:18–00:18.5):** Torso drops `-0.22H` vertically and hunches forward `20°–30°`; head counter-pitches `-18°` to keep eyes level; knees remain deeply bent (`60°–95°`) throughout a slower (`0.7x` walk speed) high-stepping tiptoe cycle with front foot toe pointed down.
* **Crawling (`video_6` 00:03, 00:47.5–00:48.5):** Torso pitches `80°–88°` horizontal; head counter-pitches `-70°` forward; front arm reaches/pulls rhythmically while rear legs trail in alternating bent frog-kicks.
* **Ladder Climbing (`video_7` 00:12–00:15):** Torso upright facing ladder; contralateral hand/foot IK targets step sequentially between fixed rung coordinates.
* **Zero-G Floating (`video_1` 00:16–00:23):** Root floats on low-frequency sine bob (`±0.12H`, `0.3 Hz`) + Z-roll drift (`±10°`); all 4 limb end-targets drift independently on phase-offset sine waves.

---

## 6. Materials, Lighting & Toon Outline Rendering

* **Shading Model:** Soft stylized cel/toon shading (NOT hard 1-bit binary anime shadows). Uses 2–3 softly blended tonal bands (or stylized matte PBR with `roughness: 0.85–0.92`, `metalness: 0.0`, softened diffuse ramp) + warm/cool `HemisphereLight` + directional key light casting soft shadows + subtle rim highlight on silhouette edges.
* **Contact Shadows / AO:** Noticeable soft dark shading immediately under the head sphere onto the upper chest, and directly beneath the hair cap onto the forehead.
* **Limb Material:** Dark charcoal (`#1A1A1F`, `roughness: 0.85`)—slightly lifted above pure black so limbs retain faint directional lighting and never crush completely in dark scenes.
* **Toon Outlines:**
  * **Method:** Inverted-hull outline mesh (`THREE.BackSide`, unlit `#111114`, vertex-displaced along averaged smooth normals by `thickness ≈ 0.025H – 0.035H`, optionally distance-scaled in vertex shader for consistent screen-space thickness).
  * **Selective Application:** Apply inverted-hull outlines to **Head, Torso, Hair, Hats, Accessories, and Props**. Do **NOT** apply thick outlines to the dark stick limbs (they already read as dark ink strokes).
  * **Intersection Separation:** Rendering Head, Torso, and Hair as separate outlined sub-meshes automatically produces the signature crisp black separating line between chin/chest and hairline/forehead.

---

## 7. Three.js Implementation Blueprint (Agent-Ready)

### Scene Graph Hierarchy
```text
CharacterRoot (Group) — world position & heading Y-rotation
├── BodyPivot (Group) — handles walk bob, jump, squash-and-stretch, lean pitch/roll
│   ├── TorsoMesh (CapsuleGeometry / scaled LatheGeometry + InvertedHullOutline)
│   │   └── TorsoPropsMount (Group — backpacks, sashes, straps)
│   ├── HeadPivot (Group @ y = torsoTop - 0.06H) — head nod, tilt, 3/4 camera cheat
│   │   ├── HeadMesh (SphereGeometry scaled [1.0, 0.92, 0.96] + InvertedHullOutline)
│   │   ├── FaceOverlayMesh (curved front sphere patch @ r = 1.006, alpha CanvasTexture)
│   │   ├── HairGroup (sculpted cap mesh + optional bun/tufts + InvertedHullOutline)
│   │   ├── HatMount (Group pitched -10° X + InvertedHullOutline)
│   │   └── FaceFXGroup (sweat drop, vibration arcs, blush, rage glow)
│   ├── LeftArmRig  (dynamic TubeGeometry + HandCap + PropSocketL)
│   └── RightArmRig (dynamic TubeGeometry + HandCap + PropSocketR)
├── LeftLegRig  (dynamic TubeGeometry + L-bent FootSegment)
└── RightLegRig (dynamic TubeGeometry + L-bent FootSegment)
```

### Procedural Limb Solver (Exact Geometry Recipe)
* **Arms (`updateArm(side, targetPos, poleOffset, sharpness)`):**
  1. Compute `shoulderPos` in `CharacterRoot` space.
  2. Solve 2-bone analytical IK for `elbowPos` using `L1 = L2 = armLength * 0.5` (clamping or allowing up to `1.3x` stretch if `allowStretch = true`) pushed toward `poleVector` (default outward-back `[±0.8, -0.2, -0.5]`).
  3. Build a smooth curve:
     * **Noodle mode (`sharpness = 0`):** `QuadraticBezierCurve3(shoulderPos, elbowPos, handPos)`.
     * **Articulated IK mode (`sharpness = 1`):** `CatmullRomCurve3([shoulderPos, lerp(shoulderPos, elbowPos, 0.72), elbowPos, lerp(elbowPos, handPos, 0.28), handPos])` (rounded hinge corner without sharp kinks).
  4. Update pre-allocated tube vertex buffer (`radialSegments = 8`, `tubularSegments = 16`, `radius = 0.038H`) in-place every frame (avoid recreating `BufferGeometry` per frame to prevent GC stutter) and position hemisphere cap at `handPos`.
* **Legs (`updateLeg(side, footPos, footYaw, footPitch, poleDir)`):**
  1. Compute `hipPos` at `(±0.17H, torsoBottom + 0.08H, 0)` in `CharacterRoot` space.
  2. Solve 2-bone analytical IK for `kneePos` with `L1 = L2 = legLength * 0.5` and forward pole vector `(±0.15, 0.1, +1.0)`.
  3. Append 1 extra control point for the L-bent foot tip: `toePos = footPos + rotate(vec3(0, 0, 0.19H), footYaw, footPitch)`.
  4. Build `CatmullRomCurve3([hipPos, preKnee, kneePos, postKnee, anklePre, footPos, toePos])` into the pre-allocated leg `TubeGeometry` buffer (`tubularSegments = 20`, `radialSegments = 8`, `radius = 0.040H`), capped with a hemisphere at `toePos`.

### Procedural Face Canvas System
* Render facial layers onto an offscreen `512 × 512` `HTMLCanvasElement` bound to a `THREE.CanvasTexture` (`anisotropy = 4`, `colorSpace = SRGBColorSpace`), re-drawing only when state changes (expression preset, blink tick, gaze `(lookX, lookY)` shift, or talk frame).
* **UV Patch Geometry:** Slice a front-facing spherical cap (`phiStart = -0.35*PI`, `phiLength = 0.70*PI`, `thetaStart = 0.20*PI`, `thetaLength = 0.60*PI`) scaled `1.006x` of `HeadMesh` so 2D vector drawings conform perfectly to the 3D sphere curvature with zero clipping or Z-fighting.
* **Auto-Blink & Lip-Snap Timers:**
  * Blink: Every `2.8s – 4.5s`, snap eyes to `closed_sleep` for `0.11s`.
  * Speech: While `isSpeaking = true`, cycle discrete mouth presets (`flat`, `talk_o`, `grin_teeth`, `smirk`) at `7–10 Hz` (stepped, never smoothed).

### Procedural Animation Controller Parameters
| State | `cycleHz` | `bodyBobY` | `torsoPitchX` | `torsoRollZ` | `strideZ` | `footLiftY` | `armSwingX` | `elbowBend` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `IDLE` | `0.45` | `±0.015H` | `0°` | `±1.5°` | `0` | `0` | `±3°` | `15°` (noodle) |
| `WALK` | `1.0` (2 steps/s) | `±0.075H` | `+7°` | `±5.5°` | `0.78H` | `0.22H` | `±32°` | `25°` (mixed) |
| `RUN` | `1.75` (3.5 steps/s) | `±0.12H` | `+24°` | `±6°` | `1.28H` | `0.38H` | `±65°` | `90°` (sharp IK) |
| `SNEAK` | `0.75` | `-0.22H ±0.04H` | `+25°` | `±7°` | `0.62H` | `0.30H` | `±18°` | `70°` (sharp IK) |
| `SIT` | `0.35` | `seatY` | `-4°` to `-12°` | `±1°` | `kneeZ=+0.50H` | `0` | `0°` | `40°–90°` |

* **Squash & Stretch Impulse:** Trigger a damped spring on `BodyPivot.scale` (`scaleY = 1 + amp * exp(-10t) * sin(24t)`, `scaleX = scaleZ = 1 / sqrt(scaleY)`) with `amp = -0.10` on jump landings/seat drops and `amp = +0.08` on startled reactions or expression pops.
* **Camera Framing Cheat:** When the character stands or walks perpendicular to the camera, blend `HeadPivot.rotation.y` `20%–35%` toward `camera.position` so both eyes and brows remain clearly visible.