// Reusable 3D Sidewalk Café, Street & Park Edge Environment for Bob Explains Episode 1.
// Uses bridge/build.ts (Batch, boxGeo, quad, kitClone), bridge/paint.ts, bridge/shade.ts (twoTone, untone, TONE, CHAR),
// and bridge/lights.ts (LIGHTS, LOOK) so all geometry, foliage, and character cards share one cohesive lighting model.
import * as THREE from "three";
import { Batch, boxGeo, quad, V, Kit } from "../bridge/build";
import { ctex, facadeHD, roofHD, stoneHD, grassHD, cloudHD, CLOUD_DAY, CLOUD_GOLD } from "../bridge/paint";
import { twoTone, untone, TONE, CHAR } from "../bridge/shade";
import { LIGHTS, LOOK, LightPreset } from "../bridge/lights";
import { NOINK } from "../bridge/ink";
import {
  createCafeTable,
  createCafeChair,
  createChalkboardSign,
  createStylizedCar,
  createPlanterBox,
  createMerryGoRound,
  MerryGoRoundHandle,
} from "./props";

export type LightingMood = "day" | "cool" | "golden";

export const SIDEWALK_Y = 0.14;

const COOL_PRESET: LightPreset = {
  ...LIGHTS.day,
  az: 60,
  el: 34,
  lit: [1.32, 1.42, 1.56],
  shade: [0.22, 0.27, 0.42],
  lift: [0.05, 0.08, 0.16],
  charTint: [0.88, 0.93, 1.0],
  charShade: 0.84,
  charGrad: 0.08,
  bodyGrad: 0.22,
  sideTint: [0.84, 0.89, 0.98],
  top: "#224a8c",
  hor: "#8ab3e0",
  fog: "#9ec0e6",
  fogNear: 20,
  fogFar: 260,
  sunCol: "#dceeff",
  sunI: 2.3,
  sky: "#b8d6f5",
  ground: "#6c7a96",
  hemiI: 0.6,
};

const COOL_SKY = {
  c: ["#8ab3e0", "#72a0d6", "#4b7ec4", "#3362ae", "#1d4182"],
  e: [0, 3, 8, 16, 40],
};

const makeTwoTone = (color: string, shininess = 0) =>
  shininess > 0
    ? twoTone(new THREE.MeshPhongMaterial({ color, specular: "#ffe8cc", shininess }), 0.3)
    : twoTone(new THREE.MeshLambertMaterial({ color }));

/** Flagstone sidewalk paving texture. */
const flagstoneTex = () => {
  const t = ctex("cafeFlagstone", 1024, 1024, (g) => {
    g.fillStyle = "#c8bba6";
    g.fillRect(0, 0, 1024, 1024);
    const cols = ["#dfd5c5", "#d6cbb9", "#e5ddd0", "#cfc3af", "#dad0bf"];
    const rows = 8, colsN = 4;
    const rw = 1024 / colsN, rh = 1024 / rows;
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (rw * 0.5);
      for (let c = -1; c <= colsN; c++) {
        const x = c * rw + shift;
        const y = r * rh;
        const idx = (r * 7 + c * 13 + 40) % cols.length;
        g.fillStyle = cols[idx];
        g.fillRect(x + 4, y + 4, rw - 8, rh - 8);
        g.fillStyle = "rgba(255,252,244,0.22)";
        g.fillRect(x + 4, y + 4, rw - 8, 5);
        g.fillStyle = "rgba(80,68,54,0.16)";
        g.fillRect(x + 4, y + rh - 9, rw - 8, 5);
      }
    }
  });
  t.repeat.set(1, 1);
  return t;
};

/** Asphalt street texture with subtle grain. */
const asphaltTex = () => {
  return ctex("cafeAsphalt", 512, 512, (g, r) => {
    g.fillStyle = "#525763";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1600; i++) {
      const x = r() * 512, y = r() * 512;
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(20,22,28,0.14)";
      g.fillRect(x, y, 2 + r() * 2, 2 + r() * 2);
    }
  });
};

/** Café fascia signboard texture ("SUNNY BEAN CAFÉ"). */
const signBoardTex = () =>
  ctex("cafeSignBoard", 1024, 192, (g) => {
    g.fillStyle = "#1f3f36";
    g.fillRect(0, 0, 1024, 192);
    g.strokeStyle = "#e6b85c";
    g.lineWidth = 10;
    g.strokeRect(12, 12, 1000, 168);
    g.fillStyle = "#fdf6e4";
    g.font = "bold 88px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("SUNNY BEAN CAFÉ", 512, 98);
  });

/** Striped red-and-cream café awning texture. */
const awningTex = () =>
  ctex("cafeAwning", 512, 256, (g) => {
    const stripes = 12;
    const sw = 512 / stripes;
    for (let i = 0; i < stripes; i++) {
      g.fillStyle = i % 2 === 0 ? "#c8463c" : "#f7efe0";
      g.fillRect(i * sw, 0, sw, 256);
    }
    // Soft shadow fold along bottom valance
    g.fillStyle = "rgba(45,18,16,0.18)";
    g.fillRect(0, 210, 512, 46);
  });

export interface DynamicPropRecord {
  mesh: THREE.Group;
  restPos: THREE.Vector3;
  restRotY: number;
}

export interface CafeEnvironmentHandle {
  root: THREE.Group;
  heroTablePos: THREE.Vector3;
  carGroup: THREE.Group;
  tables: DynamicPropRecord[];
  chairs: DynamicPropRecord[];
  chalkboard: DynamicPropRecord;
  merryGoRound: MerryGoRoundHandle;
  resetDynamicProps: () => void;
  applyLighting: (mood: LightingMood, camPos: THREE.Vector3, camTarget: THREE.Vector3, scene: THREE.Scene) => void;
}

/** Build the reusable Sidewalk Café, Adjacent Street & Park Edge 3D world. */
export const createCafeEnvironment = (kit: Kit): CafeEnvironmentHandle => {
  const root = new THREE.Group();
  root.name = "cafe-environment";

  // ---- Sky Dome ----
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      c0: { value: new THREE.Color() },
      c1: { value: new THREE.Color() },
      c2: { value: new THREE.Color() },
      c3: { value: new THREE.Color() },
      c4: { value: new THREE.Color() },
      e: { value: new THREE.Vector4() },
    },
    vertexShader:
      "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
      void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
        vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
        c = mix(c, c2, smoothstep(e.x, e.y, el));
        c = mix(c, c3, smoothstep(e.y, e.z, el));
        c = mix(c, c4, smoothstep(e.z, e.w, el));
        gl_FragColor = vec4(c, 1.0); }`,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 20), skyMat);
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  sky.layers.set(NOINK);
  root.add(sky);

  // ---- Clouds ----
  const cloudMapsDay = [0, 1, 2, 3].map((k) => cloudHD(k, CLOUD_DAY));
  const cloudMapsGold = [0, 1, 2, 3].map((k) => cloudHD(k, CLOUD_GOLD));
  const clouds: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.25;
    const d = 420 + (i % 3) * 60;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: cloudMapsDay[i % 4],
        color: new THREE.Color(1.08, 1.08, 1.08),
        transparent: true,
        depthWrite: false,
        fog: false,
      })
    );
    const w = 100 + (i % 3) * 28;
    m.position.set(Math.cos(a) * d, 95 + (i % 3) * 28, Math.sin(a) * d);
    m.scale.set(w, w * 0.5, 1);
    m.layers.set(NOINK);
    clouds.push(m);
    root.add(m);
  }

  // ---- Lights ----
  const hemi = new THREE.HemisphereLight("#cfe6ff", "#7b6c88", 0.9);
  const sun = new THREE.DirectionalLight("#fff0d6", 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 90;
  sun.shadow.camera.left = -22;
  sun.shadow.camera.right = 22;
  sun.shadow.camera.top = 22;
  sun.shadow.camera.bottom = -22;
  root.add(hemi, sun, sun.target);

  // ---- Static Ground, Sidewalks, Street & Buildings (Batch) ----
  const b = new Batch();
  const flagMat = twoTone(new THREE.MeshLambertMaterial({ map: flagstoneTex() }));
  const curbMat = twoTone(new THREE.MeshLambertMaterial({ map: stoneHD("copeHD") }));
  const asphaltMat = twoTone(new THREE.MeshLambertMaterial({ map: asphaltTex() }));
  const grassMat = twoTone(new THREE.MeshLambertMaterial({ map: grassHD() }));
  const stripeMat = makeTwoTone("#f4efe2");
  const woodDarkMat = makeTwoTone("#7d5438", 12);
  const creamWallMat = makeTwoTone("#f6ead4");
  const ironMat = makeTwoTone("#2a2d36", 30);
  const brassMat = makeTwoTone("#d8ab4e", 65);
  const awningMat = twoTone(new THREE.MeshLambertMaterial({ map: awningTex(), side: THREE.DoubleSide }));
  const signMat = twoTone(new THREE.MeshLambertMaterial({ map: signBoardTex() }));
  const roofTerracotta = twoTone(new THREE.MeshLambertMaterial({ map: roofHD("#b85a43") }));
  const roofSlate = twoTone(new THREE.MeshLambertMaterial({ map: roofHD("#556072", true) }));
  const glassWarmMat = twoTone(
    new THREE.MeshPhongMaterial({ color: "#7ba0c4", specular: "#ffffff", shininess: 95 }),
    0.2
  );
  const interiorGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.35, 1.05, 0.65) });

  // 1. Sidewalk patio (z = -4.2 to +1.8, y = SIDEWALK_Y)
  b.add(boxGeo(V(-32, -0.2, -4.2), V(32, SIDEWALK_Y, 1.8), 2.5), flagMat);
  // Curb edge
  b.add(boxGeo(V(-32, 0.0, 1.72), V(32, SIDEWALK_Y + 0.015, 1.86), 1.5), curbMat);

  // 2. Street asphalt (z = 1.8 to 8.8, y = 0)
  b.add(quad(V(-60, 0, 8.8), V(60, 0, 8.8), V(60, 0, 1.8), V(-60, 0, 1.8), 16, 2), asphaltMat);
  // Crosswalk stripes at x = -4.2
  for (let i = 0; i < 6; i++) {
    const cz = 2.4 + i * 1.05;
    b.add(boxGeo(V(-5.2, 0.002, cz), V(-3.1, 0.014, cz + 0.5)), stripeMat);
  }
  // Dashed center line
  for (let x = -28; x <= 28; x += 3.6) {
    if (x > -6 && x < -2.5) continue;
    b.add(boxGeo(V(x, 0.002, 5.22), V(x + 1.8, 0.012, 5.38)), makeTwoTone("#f0c44d"));
  }
  // Speed bump at x = +3.5
  b.add(boxGeo(V(3.2, 0, 2.0), V(3.8, 0.06, 8.6)), makeTwoTone("#d4a438"));

  // 3. Opposite park sidewalk & grass (z = 8.8 to 90)
  b.add(boxGeo(V(-60, -0.2, 8.8), V(60, SIDEWALK_Y, 11.4), 2.5), flagMat);
  b.add(boxGeo(V(-60, 0.0, 8.75), V(60, SIDEWALK_Y + 0.015, 8.92), 1.5), curbMat);
  b.add(quad(V(-120, SIDEWALK_Y - 0.02, 120), V(120, SIDEWALK_Y - 0.02, 120), V(120, SIDEWALK_Y - 0.02, 11.4), V(-120, SIDEWALK_Y - 0.02, 11.4), 40, 35), grassMat);

  // 4. Café Building ("SUNNY BEAN CAFÉ") centered at x = 0, z = -3.8..-10.5
  const cafeW = 9.4;
  const cafeD = 6.5;
  const zFront = -3.8;
  const zBack = zFront - cafeD;

  // Ground floor main structure
  b.add(boxGeo(V(-cafeW / 2, SIDEWALK_Y, zBack), V(cafeW / 2, SIDEWALK_Y + 3.4, zFront)), creamWallMat);
  // Dark wood wainscot & pilasters
  b.add(boxGeo(V(-cafeW / 2 - 0.04, SIDEWALK_Y, zFront - 0.1), V(cafeW / 2 + 0.04, SIDEWALK_Y + 0.95, zFront + 0.06)), woodDarkMat);
  for (const px of [-4.6, -1.6, 1.6, 4.6]) {
    b.add(boxGeo(V(px - 0.16, SIDEWALK_Y, zFront - 0.08), V(px + 0.16, SIDEWALK_Y + 3.45, zFront + 0.1)), woodDarkMat);
  }
  // Upper floor (facadeHD painted windows + shutters)
  const upperFacade = twoTone(
    new THREE.MeshLambertMaterial({
      map: facadeHD("cafeUpper", cafeW, 3.3, { wall: "#f4e6cf", shutter: "#356e5c" }),
    })
  );
  b.add(
    quad(
      V(-cafeW / 2, SIDEWALK_Y + 3.4, zFront + 0.02),
      V(cafeW / 2, SIDEWALK_Y + 3.4, zFront + 0.02),
      V(cafeW / 2, SIDEWALK_Y + 6.7, zFront + 0.02),
      V(-cafeW / 2, SIDEWALK_Y + 6.7, zFront + 0.02),
      1,
      1
    ),
    upperFacade
  );
  // Side walls & back of upper floor
  b.add(boxGeo(V(-cafeW / 2, SIDEWALK_Y + 3.4, zBack), V(cafeW / 2, SIDEWALK_Y + 6.7, zFront)), creamWallMat);
  // Cornice & pitched terracotta roof
  b.add(boxGeo(V(-cafeW / 2 - 0.25, SIDEWALK_Y + 6.7, zBack - 0.2), V(cafeW / 2 + 0.25, SIDEWALK_Y + 6.95, zFront + 0.25)), curbMat);
  b.add(boxGeo(V(-cafeW / 2 - 0.3, SIDEWALK_Y + 6.95, zBack - 0.2), V(cafeW / 2 + 0.3, SIDEWALK_Y + 8.3, zFront + 0.2), 4), roofTerracotta);

  // Café front display windows (left & right bays) + central door
  for (const wx of [-3.1, 3.1]) {
    // Window frame
    b.add(boxGeo(V(wx - 1.25, SIDEWALK_Y + 0.95, zFront - 0.04), V(wx + 1.25, SIDEWALK_Y + 2.8, zFront + 0.08)), woodDarkMat);
    // Warm interior recess + glass pane
    b.add(
      quad(
        V(wx - 1.12, SIDEWALK_Y + 1.05, zFront + 0.09),
        V(wx + 1.12, SIDEWALK_Y + 1.05, zFront + 0.09),
        V(wx + 1.12, SIDEWALK_Y + 2.68, zFront + 0.09),
        V(wx - 1.12, SIDEWALK_Y + 2.68, zFront + 0.09)
      ),
      glassWarmMat
    );
    // Window mullions
    b.add(boxGeo(V(wx - 0.03, SIDEWALK_Y + 1.05, zFront + 0.08), V(wx + 0.03, SIDEWALK_Y + 2.68, zFront + 0.12)), woodDarkMat);
    b.add(boxGeo(V(wx - 1.12, SIDEWALK_Y + 1.85, zFront + 0.08), V(wx + 1.12, SIDEWALK_Y + 1.91, zFront + 0.12)), woodDarkMat);
  }
  // Central recessed door
  b.add(boxGeo(V(-0.78, SIDEWALK_Y, zFront - 0.06), V(0.78, SIDEWALK_Y + 2.75, zFront + 0.07)), woodDarkMat);
  b.add(
    quad(
      V(-0.55, SIDEWALK_Y + 1.05, zFront + 0.08),
      V(0.55, SIDEWALK_Y + 1.05, zFront + 0.08),
      V(0.55, SIDEWALK_Y + 2.55, zFront + 0.08),
      V(-0.55, SIDEWALK_Y + 2.55, zFront + 0.08)
    ),
    interiorGlowMat
  );
  b.add(boxGeo(V(0.45, SIDEWALK_Y + 1.02, zFront + 0.08), V(0.53, SIDEWALK_Y + 1.32, zFront + 0.14)), brassMat);

  // Café Signboard above awning
  b.add(boxGeo(V(-3.4, SIDEWALK_Y + 3.45, zFront - 0.05), V(3.4, SIDEWALK_Y + 4.25, zFront + 0.18)), woodDarkMat);
  b.add(
    quad(
      V(-3.25, SIDEWALK_Y + 3.52, zFront + 0.19),
      V(3.25, SIDEWALK_Y + 3.52, zFront + 0.19),
      V(3.25, SIDEWALK_Y + 4.18, zFront + 0.19),
      V(-3.25, SIDEWALK_Y + 4.18, zFront + 0.19)
    ),
    signMat
  );

  // Striped Café Awning (sloped canopy + front valance + iron support arms)
  b.add(
    quad(
      V(-4.4, SIDEWALK_Y + 2.65, zFront + 1.55),
      V(4.4, SIDEWALK_Y + 2.65, zFront + 1.55),
      V(4.4, SIDEWALK_Y + 3.35, zFront + 0.04),
      V(-4.4, SIDEWALK_Y + 3.35, zFront + 0.04)
    ),
    awningMat
  );
  b.add(
    quad(
      V(-4.4, SIDEWALK_Y + 2.40, zFront + 1.55),
      V(4.4, SIDEWALK_Y + 2.40, zFront + 1.55),
      V(4.4, SIDEWALK_Y + 2.65, zFront + 1.55),
      V(-4.4, SIDEWALK_Y + 2.65, zFront + 1.55)
    ),
    awningMat
  );
  for (const ax of [-4.2, -1.6, 1.6, 4.2]) {
    b.add(boxGeo(V(ax - 0.03, SIDEWALK_Y + 2.62, zFront + 0.02), V(ax + 0.03, SIDEWALK_Y + 2.68, zFront + 1.52)), ironMat);
  }

  // Brass wall sconces (emissive bulbs for bloom in golden/evening shots)
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.9, 0.9) });
  for (const sx of [-1.6, 1.6]) {
    b.add(boxGeo(V(sx - 0.08, SIDEWALK_Y + 2.25, zFront + 0.08), V(sx + 0.08, SIDEWALK_Y + 2.55, zFront + 0.26)), brassMat);
    const bulb = new THREE.SphereGeometry(0.08, 10, 8);
    b.add(bulb, bulbMat, new THREE.Matrix4().makeTranslation(sx, SIDEWALK_Y + 2.38, zFront + 0.22));
  }

  // 5. Wrought-iron patio railing along z = +1.35 (with central entrance gap)
  const zRail = 1.35;
  for (const [x0, x1] of [[-4.5, -1.05], [1.05, 4.5]]) {
    b.add(boxGeo(V(x0, SIDEWALK_Y + 0.72, zRail - 0.03), V(x1, SIDEWALK_Y + 0.78, zRail + 0.03)), ironMat);
    b.add(boxGeo(V(x0, SIDEWALK_Y + 0.15, zRail - 0.02), V(x1, SIDEWALK_Y + 0.20, zRail + 0.02)), ironMat);
    const nBars = Math.floor((x1 - x0) / 0.35);
    for (let i = 0; i <= nBars; i++) {
      const bx = x0 + (i / nBars) * (x1 - x0);
      const thick = i === 0 || i === nBars ? 0.04 : 0.018;
      b.add(boxGeo(V(bx - thick, SIDEWALK_Y, zRail - thick), V(bx + thick, SIDEWALK_Y + 0.78, zRail + thick)), ironMat);
    }
  }

  // 6. Flanking neighbor buildings (brick & pastel town context so wide shots have full streetscape)
  const leftFac = twoTone(
    new THREE.MeshLambertMaterial({
      map: facadeHD("cafeNeighborL", 9.0, 8.2, { wall: "#c0583a", shutter: "#2b4d5a", brick: true, door: true }),
    })
  );
  b.add(boxGeo(V(-14.2, SIDEWALK_Y, zBack - 0.5), V(-4.72, SIDEWALK_Y + 8.2, zFront)), makeTwoTone("#b5583c"));
  b.add(
    quad(
      V(-14.2, SIDEWALK_Y, zFront + 0.02),
      V(-4.72, SIDEWALK_Y, zFront + 0.02),
      V(-4.72, SIDEWALK_Y + 8.2, zFront + 0.02),
      V(-14.2, SIDEWALK_Y + 8.2, zFront + 0.02)
    ),
    leftFac
  );
  b.add(boxGeo(V(-14.4, SIDEWALK_Y + 8.2, zBack - 0.6), V(-4.6, SIDEWALK_Y + 9.4, zFront + 0.2), 4), roofSlate);

  const rightFac = twoTone(
    new THREE.MeshLambertMaterial({
      map: facadeHD("cafeNeighborR", 9.5, 7.6, { wall: "#e3cfa8", shutter: "#5c6d4a", door: true }),
    })
  );
  b.add(boxGeo(V(4.72, SIDEWALK_Y, zBack - 0.4), V(14.5, SIDEWALK_Y + 7.6, zFront)), makeTwoTone("#dcc69e"));
  b.add(
    quad(
      V(4.72, SIDEWALK_Y, zFront + 0.02),
      V(14.5, SIDEWALK_Y, zFront + 0.02),
      V(14.5, SIDEWALK_Y + 7.6, zFront + 0.02),
      V(4.72, SIDEWALK_Y + 7.6, zFront + 0.02)
    ),
    rightFac
  );
  b.add(boxGeo(V(4.6, SIDEWALK_Y + 7.6, zBack - 0.5), V(14.7, SIDEWALK_Y + 8.8, zFront + 0.2), 4), roofTerracotta);

  // 7. Kenney CC0 trees, bushes, bench & streetlamps along opposite park edge & sidewalk
  const placeKenney = (name: string, x: number, y: number, z: number, scale: number, rotY = 0) => {
    const src = kit[name];
    if (!src) return;
    const obj = src.clone();
    b.addObject(
      obj,
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY),
        new THREE.Vector3(scale, scale, scale)
      )
    );
  };

  placeKenney("tree_oak", -7.5, SIDEWALK_Y, 12.2, 2.2, 0.4);
  placeKenney("tree_detailed", 0.5, SIDEWALK_Y, 13.0, 2.4, 1.2);
  placeKenney("tree_fat", 7.8, SIDEWALK_Y, 12.5, 2.3, 2.1);
  placeKenney("tree_default", -13.0, SIDEWALK_Y, 14.5, 2.1, 0.8);
  placeKenney("tree_oak", 13.5, SIDEWALK_Y, 15.0, 2.2, 1.8);
  placeKenney("hedge", -3.8, SIDEWALK_Y, 11.8, 1.3, 0);
  placeKenney("hedge", 4.2, SIDEWALK_Y, 11.8, 1.3, 0);
  placeKenney("plant_bushLarge", -9.5, SIDEWALK_Y, 11.4, 1.2, 0.5);
  placeKenney("stall-bench", -1.8, SIDEWALK_Y, 10.6, 1.3, Math.PI);
  placeKenney("lantern", -5.8, SIDEWALK_Y, 1.5, 1.35, 0);
  placeKenney("lantern", 5.8, SIDEWALK_Y, 1.5, 1.35, 0);

  b.build(root, true);

  // ---- Overhead Patio String Lights (emissive bulbs + thin wire) ----
  const stringWire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 8.6, 6), ironMat);
  stringWire.rotation.z = Math.PI / 2;
  stringWire.position.set(0, SIDEWALK_Y + 2.58, zFront + 1.55);
  root.add(stringWire);
  for (let i = -4; i <= 4; i++) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), bulbMat);
    bulb.position.set(i * 0.95, SIDEWALK_Y + 2.52, zFront + 1.55);
    root.add(bulb);
  }

  // ---- Patio Furniture, Planters & Chalkboard Sign ----
  const heroTablePos = new THREE.Vector3(1.15, SIDEWALK_Y, -0.55);
  const tables: DynamicPropRecord[] = [];
  const chairs: DynamicPropRecord[] = [];

  const addTableSet = (tx: number, tz: number, chairRotOffset = 0) => {
    const tbl = createCafeTable();
    tbl.position.set(tx, SIDEWALK_Y, tz);
    root.add(tbl);
    tables.push({ mesh: tbl, restPos: tbl.position.clone(), restRotY: 0 });

    const cL = createCafeChair();
    cL.position.set(tx - 0.62, SIDEWALK_Y, tz + 0.06);
    cL.rotation.y = Math.PI * 0.5 + chairRotOffset;
    root.add(cL);
    chairs.push({ mesh: cL, restPos: cL.position.clone(), restRotY: cL.rotation.y });

    const cR = createCafeChair();
    cR.position.set(tx + 0.62, SIDEWALK_Y, tz - 0.04);
    cR.rotation.y = -Math.PI * 0.5 - chairRotOffset;
    root.add(cR);
    chairs.push({ mesh: cR, restPos: cR.position.clone(), restRotY: cR.rotation.y });
  };

  addTableSet(-2.35, -0.55, 0.12);
  addTableSet(heroTablePos.x, heroTablePos.z, -0.08);
  addTableSet(4.1, -0.75, 0.2);

  const chalkMesh = createChalkboardSign();
  chalkMesh.position.set(-0.95, SIDEWALK_Y, 0.65);
  chalkMesh.rotation.y = 0.28;
  root.add(chalkMesh);
  const chalkboard: DynamicPropRecord = {
    mesh: chalkMesh,
    restPos: chalkMesh.position.clone(),
    restRotY: chalkMesh.rotation.y,
  };

  for (const [px, pz, seed] of [[-4.1, 0.95, 0], [4.1, 0.95, 1]] as const) {
    const pb = createPlanterBox(kit, seed);
    pb.position.set(px, SIDEWALK_Y, pz);
    root.add(pb);
  }

  // ---- Stylized Parked Car on Street ----
  const carGroup = createStylizedCar("#3b6ea5");
  carGroup.position.set(2.9, 0, 3.4);
  carGroup.rotation.y = Math.PI;
  root.add(carGroup);

  // ---- Isolated Park Merry-Go-Round Pad (for Shot 4 Metaphor) ----
  const merryGoRound = createMerryGoRound();
  merryGoRound.group.position.set(-42, SIDEWALK_Y, 24);
  root.add(merryGoRound.group);

  const resetDynamicProps = () => {
    tables.forEach((r) => {
      r.mesh.position.copy(r.restPos);
      r.mesh.rotation.set(0, r.restRotY, 0);
    });
    chairs.forEach((r) => {
      r.mesh.position.copy(r.restPos);
      r.mesh.rotation.set(0, r.restRotY, 0);
    });
    chalkboard.mesh.position.copy(chalkboard.restPos);
    chalkboard.mesh.rotation.set(0, chalkboard.restRotY, 0);
    carGroup.position.set(2.9, 0, 3.4);
    carGroup.rotation.set(0, Math.PI, 0);
  };

  // ---- Lighting Mood Controller ----
  const applyLighting = (
    mood: LightingMood,
    camPos: THREE.Vector3,
    camTarget: THREE.Vector3,
    scene: THREE.Scene
  ) => {
    const P: LightPreset =
      mood === "golden"
        ? { ...LIGHTS.golden, az: 118, el: 18 }
        : mood === "cool"
        ? COOL_PRESET
        : LIGHTS.day;
    const skyStops = mood === "golden" ? LOOK.golden.sky : mood === "cool" ? COOL_SKY : LOOK.day.sky;
    const bounce = mood === "golden" ? LOOK.golden.bounce : [0, 0, 0];
    const sat = mood === "golden" ? LOOK.golden.sat : 1.06;

    // Camera-relative sun direction
    const fwd = new THREE.Vector3().subVectors(camTarget, camPos).setY(0).normalize();
    if (fwd.lengthSq() < 1e-4) fwd.set(0, 0, -1);
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const azR = (P.az * Math.PI) / 180;
    const elR = (P.el * Math.PI) / 180;
    const sunDir = new THREE.Vector3()
      .addScaledVector(fwd, Math.cos(azR) * Math.cos(elR))
      .addScaledVector(right, Math.sin(azR) * Math.cos(elR))
      .addScaledVector(new THREE.Vector3(0, 1, 0), Math.sin(elR))
      .normalize();

    sun.position.copy(camTarget).addScaledVector(sunDir, 36);
    sun.target.position.copy(camTarget);
    sun.target.updateMatrixWorld();
    sun.color.set(P.sunCol);
    sun.intensity = P.sunI;
    sun.shadow.bias = P.bias;
    sun.shadow.normalBias = P.normalBias;

    hemi.color.set(P.sky);
    hemi.groundColor.set(P.ground);
    hemi.intensity = P.hemiI;

    // Update TONE uniforms (used by all twoTone world & prop materials)
    TONE.uLitCol.value.set(...P.lit);
    TONE.uShadeCol.value.set(...P.shade);
    TONE.uShadeLift.value.set(...P.lift);
    TONE.uLambert.value = P.lambert;
    TONE.uSideK.value = P.sideK;
    TONE.uTerm.value = P.term;
    TONE.uBounce.value.set(bounce[0], bounce[1], bounce[2]);
    TONE.uSat.value = sat;

    // Update CHAR uniforms (used by cardShade 2D character cards)
    CHAR.uCharTint.value.set(...P.charTint);
    CHAR.uCharShade.value = P.charShade;
    CHAR.uGrad.value = P.charGrad;
    CHAR.uBodyGrad.value = P.bodyGrad;
    CHAR.uSideTint.value.set(...P.sideTint);

    // Update sky gradient & clouds
    const stops = skyStops.c.map((hex) => untone(hex));
    skyMat.uniforms.c0.value.copy(stops[0]);
    skyMat.uniforms.c1.value.copy(stops[1]);
    skyMat.uniforms.c2.value.copy(stops[2]);
    skyMat.uniforms.c3.value.copy(stops[3]);
    skyMat.uniforms.c4.value.copy(stops[4]);
    skyMat.uniforms.e.value.set(
      (skyStops.e[1] * Math.PI) / 180,
      (skyStops.e[2] * Math.PI) / 180,
      (skyStops.e[3] * Math.PI) / 180,
      (skyStops.e[4] * Math.PI) / 180
    );

    const cMaps = mood === "golden" ? cloudMapsGold : cloudMapsDay;
    clouds.forEach((m, i) => {
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.map = cMaps[i % 4];
      m.lookAt(camPos);
    });

    scene.fog = new THREE.Fog(untone(P.fog), P.fogNear, P.fogFar);
  };

  return {
    root,
    heroTablePos,
    carGroup,
    tables,
    chairs,
    chalkboard,
    merryGoRound,
    resetDynamicProps,
    applyLighting,
  };
};
