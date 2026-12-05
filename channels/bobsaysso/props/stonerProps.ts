// Reusable lounge / smoke-session props for Bob Says So (Cal's living room & future episodes).
// Every prop is authored with measured clearances so hands and knees never clip geometry.
import * as THREE from "three";
import { twoTone, lam, ctex, NOINK } from "../../../apps/renderer/src/studio";

const addShadowBox = (
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material
): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
};

// ---------------------------------------------------------------------------
// Shared paper / ash palettes
// ---------------------------------------------------------------------------
const paperMat = () => lam("stonerPaper", () => ({ color: "#efe7d4" }));
const ashMat = () => twoTone(new THREE.MeshLambertMaterial({ color: "#8f8a80" }));
const emberBasic = (color = "#ff7a1a", mul = 2.6) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(mul), fog: false });

// ---------------------------------------------------------------------------
// 1. Joint (rests in an ashtray or rolls between fingers). Origin at centre.
// ---------------------------------------------------------------------------
export interface JointPropHandle {
  group: THREE.Group;
  emberMat: THREE.MeshBasicMaterial;
  setEmber: (tSec: number, lit: number) => void;
}

export function createJointProp(): JointPropHandle {
  const group = new THREE.Group();
  group.name = "prop-joint";

  // Twisted paper cone lying along local X (length 0.105m, radius 0.006m)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0048, 0.095, 8), paperMat());
  body.rotation.z = Math.PI / 2;
  body.castShadow = true;
  group.add(body);

  // Cardboard crutch at the mouth end
  const crutch = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.022, 8), twoTone(new THREE.MeshLambertMaterial({ color: "#c9a06a" })));
  crutch.rotation.z = Math.PI / 2;
  crutch.position.x = -0.056;
  group.add(crutch);

  // Bent paper tip
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), paperMat());
  tip.position.x = 0.048;
  tip.scale.set(0.55, 0.75, 0.55);
  group.add(tip);

  // Ember (NOINK glow)
  const emberMat = emberBasic();
  const ember = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 8, 6), emberMat);
  ember.position.x = 0.055;
  ember.layers.set(NOINK);
  group.add(ember);

  return {
    group,
    emberMat,
    setEmber(tSec: number, lit: number) {
      const k = Math.max(0, Math.min(1, lit));
      const flick = 0.82 + 0.18 * Math.sin(tSec * 13.7) + 0.08 * Math.sin(tSec * 29.3);
      emberMat.color.set("#ff7a1a").multiplyScalar((1.4 + 2.2 * k) * flick);
      ember.visible = k > 0.02;
      ember.scale.setScalar(0.7 + 0.5 * k);
    },
  };
}

// ---------------------------------------------------------------------------
// 2. Glass ashtray with resting joint + butts. Origin at table contact point.
// ---------------------------------------------------------------------------
export interface AshtrayPropHandle {
  group: THREE.Group;
  joint: JointPropHandle;
  setEmber: (tSec: number, lit: number) => void;
}

export function createAshtrayProp(): AshtrayPropHandle {
  const group = new THREE.Group();
  group.name = "prop-ashtray";

  const glassMat = twoTone(
    new THREE.MeshPhongMaterial({
      color: "#5f6f74",
      specular: "#dbe6ea",
      shininess: 62,
      transparent: true,
      opacity: 0.4,
    }),
    0.12
  );
  const innerMat = twoTone(new THREE.MeshLambertMaterial({ color: "#2e2a28" }));

  // Thick glass bowl (rim at y = 0.034m)
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.034, 20), glassMat);
  bowl.position.y = 0.017;
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  group.add(bowl);

  // Sooty inner basin
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.099, 0.088, 0.008, 20), innerMat);
  basin.position.y = 0.03;
  group.add(basin);

  // Rounded rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.008, 8, 24), glassMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.034;
  group.add(rim);

  // Three snubbed cigarette butts
  for (let i = 0; i < 3; i++) {
    const butt = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.052, 7), paperMat());
    butt.rotation.z = Math.PI / 2;
    butt.rotation.y = -0.5 + i * 0.55;
    butt.position.set(-0.028 + i * 0.03, 0.038, 0.03 - i * 0.028);
    group.add(butt);
    addShadowBox(group, 0.014, 0.014, 0.014, -0.055 + i * 0.03, 0.038, 0.012 - i * 0.02, ashMat());
  }

  // Joint resting across the rim
  const joint = createJointProp();
  joint.group.position.set(0.012, 0.043, -0.006);
  joint.group.rotation.set(0.12, 0.55, 0.06);
  group.add(joint.group);

  return {
    group,
    joint,
    setEmber(tSec: number, lit: number) {
      joint.setEmber(tSec, lit);
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Disposable lighter (0.032 x 0.074 x 0.013m). Origin at base.
// ---------------------------------------------------------------------------
export interface LighterPropHandle {
  group: THREE.Group;
  flame: THREE.Mesh;
  flameMat: THREE.MeshBasicMaterial;
  setFlame: (openFrac: number) => void;
}

export function createLighterProp(bodyColor = "#d6453a"): LighterPropHandle {
  const group = new THREE.Group();
  group.name = "prop-lighter";

  const bodyMat = twoTone(new THREE.MeshPhongMaterial({ color: bodyColor, specular: "#ffe9d0", shininess: 70 }), 0.2);
  const metalMat = twoTone(new THREE.MeshPhongMaterial({ color: "#c7ced8", specular: "#ffffff", shininess: 95 }), 0.2);
  const darkMat = twoTone(new THREE.MeshLambertMaterial({ color: "#3a3f47" }));

  // Plastic fuel body
  addShadowBox(group, 0.032, 0.056, 0.013, 0, 0.028, 0, bodyMat);
  // Metal collar + wheel
  addShadowBox(group, 0.03, 0.016, 0.014, 0, 0.064, 0, metalMat);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.016, 10), darkMat);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, 0.073, 0);
  group.add(wheel);
  // Spark lever
  addShadowBox(group, 0.012, 0.005, 0.016, 0.011, 0.068, 0, metalMat);

  // Flame (NOINK, scaled by setFlame)
  const flameMat = emberBasic("#ffb02e", 2.2);
  flameMat.transparent = true;
  flameMat.opacity = 0.92;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.035, 10), flameMat);
  flame.position.y = 0.094;
  flame.layers.set(NOINK);
  flame.visible = false;
  group.add(flame);

  return {
    group,
    flame,
    flameMat,
    setFlame(openFrac: number) {
      const k = Math.max(0, Math.min(1, openFrac));
      flame.visible = k > 0.03;
      flame.scale.set(0.6 + 0.4 * k, 0.4 + 0.9 * k, 0.6 + 0.4 * k);
    },
  };
}

// ---------------------------------------------------------------------------
// 4. Rolling papers booklet (0.076 x 0.010 x 0.096m). Origin at base.
// ---------------------------------------------------------------------------
export function createRollingPapersProp(): THREE.Group {
  const group = new THREE.Group();
  group.name = "prop-rolling-papers";

  const tex = ctex("rollingPaperBooklet", 192, 256, (g) => {
    g.fillStyle = "#f2ead8";
    g.fillRect(0, 0, 192, 256);
    g.strokeStyle = "#b83a2d";
    g.lineWidth = 8;
    g.strokeRect(8, 8, 176, 240);
    g.fillStyle = "#2f6b48";
    g.beginPath();
    g.ellipse(96, 96, 34, 52, 0.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#f2ead8";
    g.font = "900 26px 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.fillText("PAPERS", 96, 186);
    g.font = "700 17px sans-serif";
    g.fillText("100 LEAVES", 96, 214);
  });
  tex.colorSpace = THREE.SRGBColorSpace;

  const bookMat = twoTone(new THREE.MeshLambertMaterial({ map: tex }));
  const edgeMat = twoTone(new THREE.MeshLambertMaterial({ color: "#efe7d4" }));

  addShadowBox(group, 0.076, 0.008, 0.096, 0, 0.004, 0, edgeMat);
  const cover = new THREE.Mesh(new THREE.PlaneGeometry(0.074, 0.094), bookMat);
  cover.rotation.x = -Math.PI / 2;
  cover.position.y = 0.0085;
  group.add(cover);
  return group;
}

// ---------------------------------------------------------------------------
// 5. Cash stack of $100 bills. Origin at table contact point.
// ---------------------------------------------------------------------------
export function createCashStackProp(count = 6): THREE.Group {
  const group = new THREE.Group();
  group.name = "prop-cash-stack";

  const billTex = ctex("hundredBill", 256, 128, (g) => {
    g.fillStyle = "#7fa07a";
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = "#3f5c3c";
    g.lineWidth = 6;
    g.strokeRect(4, 4, 248, 120);
    g.fillStyle = "#e9e3ce";
    g.beginPath();
    g.arc(128, 64, 38, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#3f5c3c";
    g.font = "900 40px 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("100", 128, 66);
    g.font = "700 18px sans-serif";
    g.fillText("SAYS SO", 128, 108);
  });
  billTex.colorSpace = THREE.SRGBColorSpace;

  const topMat = lam("hundredBillTop", () => ({ map: billTex }));
  const sideMat = twoTone(new THREE.MeshLambertMaterial({ color: "#6f8a6a" }));

  for (let i = 0; i < count; i++) {
    const stack = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.0022, 0.042), sideMat);
    stack.position.set(i * 0.0012 - 0.004, 0.0011 + i * 0.0022, i * 0.0008 - 0.002);
    stack.rotation.y = (i - count / 2) * 0.014;
    stack.castShadow = true;
    stack.receiveShadow = true;
    group.add(stack);
  }

  const top = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.041), topMat);
  top.rotation.x = -Math.PI / 2;
  top.rotation.z = 0.04;
  top.position.y = 0.0022 * count + 0.0012;
  group.add(top);
  return group;
}

// ---------------------------------------------------------------------------
// 6. Soda cans (plain, unbranded). Origin at base.
// ---------------------------------------------------------------------------
export function createSodaCanProp(color = "#3b6e8c", accent = "#e8e3d5"): THREE.Group {
  const group = new THREE.Group();
  group.name = "prop-soda-can";

  const canMat = twoTone(new THREE.MeshPhongMaterial({ color, specular: "#ffffff", shininess: 85 }), 0.16);
  const metalMat = twoTone(new THREE.MeshPhongMaterial({ color: "#d5dbe3", specular: "#ffffff", shininess: 100 }), 0.16);
  const accentMat = twoTone(new THREE.MeshLambertMaterial({ color: accent }));

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.108, 18), canMat);
  body.position.y = 0.056;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0332, 0.0332, 0.03, 18), accentMat);
  band.position.y = 0.062;
  group.add(band);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.033, 0.008, 18), metalMat);
  top.position.y = 0.114;
  group.add(top);
  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.028, 0.008, 18), metalMat);
  bottom.position.y = 0.004;
  group.add(bottom);
  return group;
}

// ---------------------------------------------------------------------------
// 7. Phone that buzzes with a "Babe" notification (episode button prop).
// ---------------------------------------------------------------------------
export type BuzzPhoneMode = "off" | "buzz" | "lit";

export interface BuzzPhonePropHandle {
  group: THREE.Group;
  screenMat: THREE.MeshBasicMaterial;
  haloMat: THREE.SpriteMaterial;
  setMode: (mode: BuzzPhoneMode) => void;
  update: (tSec: number, buzz: number) => void;
}

const drawHeart = (g: CanvasRenderingContext2D, cx: number, cy: number, s: number, fill: string) => {
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(cx, cy + s * 0.75);
  g.bezierCurveTo(cx - s * 1.3, cy - s * 0.15, cx - s * 0.55, cy - s * 0.95, cx, cy - s * 0.3);
  g.bezierCurveTo(cx + s * 0.55, cy - s * 0.95, cx + s * 1.3, cy - s * 0.15, cx, cy + s * 0.75);
  g.fill();
};

const drawPhoneScreen = (mode: BuzzPhoneMode) =>
  ctex(`buzzPhone_${mode}`, 256, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, mode === "buzz" ? "#1c2740" : "#0c1018");
    gr.addColorStop(1, mode === "buzz" ? "#111a2c" : "#070a10");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 512);

    if (mode !== "buzz") {
      g.fillStyle = "#1e2433";
      g.fillRect(80, 470, 96, 4);
      return;
    }

    // Status bar
    g.fillStyle = "#e8eefc";
    g.font = "700 20px sans-serif";
    g.textAlign = "left";
    g.fillText("9:41", 20, 34);
    g.textAlign = "right";
    g.fillStyle = "#93a4c4";
    g.font = "700 18px sans-serif";
    g.fillText("5G", 238, 34);

    // Lock-screen clock
    g.textAlign = "center";
    g.fillStyle = "#f4f7ff";
    g.font = "900 64px 'Arial Black', sans-serif";
    g.fillText("9:41", 128, 122);
    g.fillStyle = "#93a4c4";
    g.font = "700 22px sans-serif";
    g.fillText("Tuesday", 128, 154);

    // Notification card — sized for readability in a 1080p phone close-up
    g.fillStyle = "rgba(240,245,255,0.94)";
    g.beginPath();
    g.roundRect(14, 182, 228, 148, 24);
    g.fill();

    // App icon with heart
    g.fillStyle = "#ff4f7d";
    g.beginPath();
    g.roundRect(28, 198, 54, 54, 14);
    g.fill();
    drawHeart(g, 55, 225, 14, "#ffffff");

    g.textAlign = "left";
    g.fillStyle = "#12182a";
    g.font = "900 38px sans-serif";
    g.fillText("Babe", 96, 226);
    g.fillStyle = "#3d4657";
    g.font = "700 27px sans-serif";
    g.fillText("I'm outside", 96, 266);
    drawHeart(g, 210, 258, 9, "#ff4f7d");
    g.fillStyle = "#6b7688";
    g.font = "600 22px sans-serif";
    g.fillText("2m ago", 96, 304);

    // Lock hint
    g.fillStyle = "#93a4c4";
    g.textAlign = "center";
    g.font = "600 20px sans-serif";
    g.fillText("Swipe up to open", 128, 404);
  });

/** Phone screen is deliberately a dense 256x512 canvas so "Babe" reads in close-ups. */
export function createBuzzPhoneProp(caseColor = "#1f2430"): BuzzPhonePropHandle {
  const group = new THREE.Group();
  group.name = "prop-buzz-phone";

  const bodyMat = twoTone(new THREE.MeshPhongMaterial({ color: caseColor, specular: "#9aa7bd", shininess: 85 }), 0.18);
  addShadowBox(group, 0.082, 0.162, 0.013, 0, 0.081, 0, bodyMat);

  const textures: Record<BuzzPhoneMode, THREE.Texture> = {
    off: drawPhoneScreen("off"),
    buzz: drawPhoneScreen("buzz"),
    lit: drawPhoneScreen("buzz"),
  };
  textures.off.colorSpace = THREE.SRGBColorSpace;
  textures.buzz.colorSpace = THREE.SRGBColorSpace;
  textures.lit.colorSpace = THREE.SRGBColorSpace;

  const screenMat = new THREE.MeshBasicMaterial({ map: textures.off, fog: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.072, 0.146), screenMat);
  screen.position.set(0, 0.081, 0.0068);
  screen.layers.set(NOINK);
  group.add(screen);

  // Soft HDR halo so the buzz reads even in a wide shot
  const haloMat = new THREE.SpriteMaterial({
    map: ctex("phoneHalo", 128, 128, (g) => {
      const rg = g.createRadialGradient(64, 64, 4, 64, 64, 62);
      rg.addColorStop(0, "rgba(190,220,255,0.95)");
      rg.addColorStop(0.4, "rgba(120,170,255,0.35)");
      rg.addColorStop(1, "rgba(80,120,220,0)");
      g.fillStyle = rg;
      g.fillRect(0, 0, 128, 128);
    }),
    color: new THREE.Color("#b8d4ff"),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.setScalar(0.34);
  halo.position.set(0, 0.081, 0.006);
  halo.layers.set(NOINK);
  group.add(halo);

  let mode: BuzzPhoneMode = "off";
  const setMode = (next: BuzzPhoneMode) => {
    mode = next;
    screenMat.map = textures[next];
    screenMat.needsUpdate = true;
  };

  const basePos = new THREE.Vector3();
  let captured = false;

  return {
    group,
    screenMat,
    haloMat,
    setMode,
    update(tSec: number, buzz: number) {
      if (!captured) {
        basePos.copy(group.position);
        captured = true;
      }
      const b = Math.max(0, Math.min(1, buzz));
      if (mode === "buzz") {
        // Sharp phone-on-table rattle, alternating X/Z (no Y lift so it never clips the table)
        group.position.x = basePos.x + Math.sin(tSec * 62) * 0.0022 * b;
        group.position.z = basePos.z + Math.cos(tSec * 57) * 0.0016 * b;
        group.rotation.z = Math.sin(tSec * 62) * 0.004 * b;
        haloMat.opacity = (0.55 + 0.35 * Math.sin(tSec * 9)) * b;
      } else {
        group.position.x = basePos.x;
        group.position.z = basePos.z;
        group.rotation.z = 0;
        haloMat.opacity = mode === "lit" ? 0.14 : 0;
      }
    },
  };
}
