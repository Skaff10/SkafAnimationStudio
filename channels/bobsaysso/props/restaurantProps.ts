import * as THREE from "three";
import { lam, twoTone, NOINK } from "../../../apps/renderer/src/studio";

/**
 * Fast-food restaurant props for Bob Says So.
 *
 * All props are placed on surfaces (countertops / tabletops); none are ever
 * attached to a character's hand, so a 2D actor card can never clip through one.
 */

const cbox = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

const markNoInk = (o: THREE.Object3D) => {
  o.traverse((c) => c.layers.set(NOINK));
  return o;
};

// ---------------------------------------------------------------------------
// Register / POS with a customer-facing order-name display
// ---------------------------------------------------------------------------
export interface RegisterPropHandle {
  group: THREE.Group;
  setName: (name: string) => void;
}

const drawOrderScreen = (canvas: HTMLCanvasElement, name: string) => {
  const g = canvas.getContext("2d")!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = "#0b1a16";
  g.fillRect(0, 0, canvas.width, canvas.height);

  g.strokeStyle = "#275c4a";
  g.lineWidth = 10;
  g.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  g.fillStyle = "#7dffc4";
  g.font = "800 30px 'Consolas', monospace";
  g.textAlign = "left";
  g.textBaseline = "middle";
  g.fillText("ORDER NAME", 34, 66);

  g.fillStyle = "#b9ffe2";
  g.font = "900 74px 'Arial Black', Impact, sans-serif";
  g.textAlign = "center";
  g.fillText(name || "—", canvas.width / 2, 158);

  g.fillStyle = "#7dffc4";
  g.font = "700 22px 'Consolas', monospace";
  g.textAlign = "center";
  g.fillText("BURGER BARN · COUNTER 1", canvas.width / 2, 222);
};

export function createRegisterProp(): RegisterPropHandle {
  const group = new THREE.Group();
  group.name = "ffr-register";

  const shell = twoTone(new THREE.MeshLambertMaterial({ color: "#2a303a" }), 0.25);
  const trim = twoTone(new THREE.MeshPhongMaterial({ color: "#565f6b", shininess: 55 }), 0.15);
  const keyMat = lam("ffrRegisterKeys", () => ({ color: "#1a1f26" }));

  const base = new THREE.Mesh(cbox(0.46, 0.16, 0.34), shell);
  base.position.y = 0.08;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const tower = new THREE.Mesh(cbox(0.42, 0.26, 0.28), shell);
  tower.position.set(0, 0.28, -0.02);
  tower.castShadow = true;
  group.add(tower);

  // keypad
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const key = new THREE.Mesh(cbox(0.062, 0.024, 0.05), keyMat);
      key.position.set(-0.13 + c * 0.086, 0.185, 0.14 - r * 0.055);
      group.add(key);
    }
  }

  // customer-facing display, tilted toward the dining room (+Z)
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  drawOrderScreen(canvas, "");
  tex.needsUpdate = true;

  const screenMat = new THREE.MeshBasicMaterial({ map: tex });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.15), screenMat);
  screen.position.set(0, 0.47, 0.15);
  screen.rotation.x = -0.18;
  markNoInk(screen);
  group.add(screen);

  const bezel = new THREE.Mesh(cbox(0.34, 0.19, 0.03), trim);
  bezel.position.set(0, 0.47, 0.13);
  bezel.rotation.x = -0.18;
  group.add(bezel);

  let currentName = "";
  const setName = (name: string) => {
    if (name === currentName) return;
    currentName = name;
    drawOrderScreen(canvas, name);
    tex.needsUpdate = true;
  };

  return { group, setName };
}

// ---------------------------------------------------------------------------
// Food
// ---------------------------------------------------------------------------
export function createBurgerProp(): THREE.Group {
  const g = new THREE.Group();
  g.name = "ffr-burger";

  const bun = twoTone(new THREE.MeshLambertMaterial({ color: "#d99a4e" }), 10);
  const bunDome = twoTone(new THREE.MeshLambertMaterial({ color: "#e2aa5c" }), 12);
  const patty = lam("ffrPatty", () => ({ color: "#5b3524" }));
  const cheese = lam("ffrCheese", () => ({ color: "#f2b52e" }));
  const lettuce = lam("ffrLettuce", () => ({ color: "#6fa83a" }));

  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.025, 18), bun);
  bottom.position.y = 0.0125;
  g.add(bottom);

  const meat = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.026, 18), patty);
  meat.position.y = 0.038;
  g.add(meat);

  const ch = new THREE.Mesh(cbox(0.13, 0.008, 0.13), cheese);
  ch.position.y = 0.055;
  ch.rotation.y = 0.6;
  g.add(ch);

  const let1 = new THREE.Mesh(cbox(0.15, 0.008, 0.14), lettuce);
  let1.position.y = 0.065;
  let1.rotation.y = -0.35;
  g.add(let1);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.077, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), bunDome);
  dome.position.y = 0.074;
  dome.scale.y = 0.72;
  g.add(dome);

  // sesame specks
  const seedMat = lam("ffrSesame", () => ({ color: "#f6e6c6" }));
  for (let i = 0; i < 7; i++) {
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 4), seedMat);
    const a = i * 1.7;
    seed.position.set(Math.cos(a) * 0.04, 0.118, Math.sin(a) * 0.04);
    seed.scale.set(1, 0.45, 0.7);
    g.add(seed);
  }

  return g;
}

export function createFriesCartonProp(): THREE.Group {
  const g = new THREE.Group();
  g.name = "ffr-fries";

  const cartonMat = twoTone(
    new THREE.MeshLambertMaterial({ color: "#c8342a", side: THREE.DoubleSide }),
    8
  );
  const fryMat = lam("ffrFry", () => ({ color: "#f0c04a" }));

  const carton = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.035, 0.11, 4, 1, true), cartonMat);
  carton.rotation.y = Math.PI / 4;
  carton.position.y = 0.055;
  g.add(carton);

  for (let i = 0; i < 9; i++) {
    const fry = new THREE.Mesh(cbox(0.012, 0.075, 0.012), fryMat);
    fry.position.set(
      -0.025 + (i % 3) * 0.025,
      0.125 + (i % 2) * 0.012,
      -0.02 + Math.floor(i / 3) * 0.02
    );
    fry.rotation.z = (i % 3 - 1) * 0.15;
    g.add(fry);
  }

  return g;
}

export function createDrinkCupProp(kind: "cola" | "water" = "cola", lid = true): THREE.Group {
  const g = new THREE.Group();
  g.name = `ffr-cup-${kind}`;

  const bodyCol = kind === "cola" ? "#f2efe6" : "#dff2ff";
  const bandCol = kind === "cola" ? "#c8342a" : "#4c8fc9";
  const bodyMat = twoTone(new THREE.MeshLambertMaterial({ color: bodyCol }), 10);
  const bandMat = lam(`ffrCupBand_${kind}`, () => ({ color: bandCol }));
  const lidMat = twoTone(new THREE.MeshLambertMaterial({ color: lid ? "#f7f5ef" : "#e8e4dc" }), 12);
  const strawMat = lam("ffrStraw", () => ({ color: kind === "cola" ? "#c8342a" : "#5aa9d6" }));

  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.13, 16), bodyMat);
  cup.position.y = 0.065;
  cup.castShadow = true;
  g.add(cup);

  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0425, 0.0405, 0.036, 16), bandMat);
  band.position.y = 0.07;
  g.add(band);

  if (lid) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.012, 16), lidMat);
    cap.position.y = 0.134;
    g.add(cap);
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.13, 8), strawMat);
    straw.position.set(0.008, 0.19, 0);
    straw.rotation.z = 0.12;
    g.add(straw);
  }

  return g;
}

export function createServingTrayProp(): THREE.Group {
  const g = new THREE.Group();
  g.name = "ffr-tray";

  const metal = twoTone(new THREE.MeshPhongMaterial({ color: "#c8d0da", shininess: 70 }), 0.18);
  const tray = new THREE.Mesh(cbox(0.52, 0.024, 0.38), metal);
  tray.position.y = 0.012;
  tray.castShadow = true;
  tray.receiveShadow = true;
  g.add(tray);

  // rims
  for (const [x, z, w, d] of [
    [0, -0.19, 0.52, 0.018],
    [0, 0.19, 0.52, 0.018],
    [-0.26, 0, 0.018, 0.38],
    [0.26, 0, 0.018, 0.38],
  ] as const) {
    const rim = new THREE.Mesh(cbox(w, 0.035, d), metal);
    rim.position.set(x, 0.026, z);
    g.add(rim);
  }

  // 2 burgers + 2 cups + fries
  const burgerA = createBurgerProp();
  burgerA.position.set(-0.13, 0.024, 0.06);
  g.add(burgerA);

  const burgerB = createBurgerProp();
  burgerB.position.set(-0.13, 0.024, -0.07);
  burgerB.rotation.y = 0.7;
  g.add(burgerB);

  const cupA = createDrinkCupProp("cola", true);
  cupA.position.set(0.13, 0.024, 0.09);
  g.add(cupA);

  const cupB = createDrinkCupProp("water", true);
  cupB.position.set(0.22, 0.024, -0.05);
  g.add(cupB);

  const fries = createFriesCartonProp();
  fries.position.set(0.04, 0.024, -0.13);
  g.add(fries);

  return g;
}

// ---------------------------------------------------------------------------
// Table dressing
// ---------------------------------------------------------------------------
export function createCondimentSetProp(): THREE.Group {
  const g = new THREE.Group();
  g.name = "ffr-condiments";

  const red = twoTone(new THREE.MeshLambertMaterial({ color: "#b83227" }), 12);
  const yellow = twoTone(new THREE.MeshLambertMaterial({ color: "#e0a92e" }), 12);
  const cap = lam("ffrCondimentCap", () => ({ color: "#f4f1e8" }));

  const ketchup = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.13, 12), red);
  ketchup.position.set(-0.045, 0.065, 0);
  g.add(ketchup);

  const mustard = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.13, 12), yellow);
  mustard.position.set(0.02, 0.065, 0.01);
  g.add(mustard);

  for (const [x, col] of [[-0.045, red], [0.02, yellow]] as const) {
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.022, 12), cap);
    lid.position.set(x, 0.14, x === -0.045 ? 0 : 0.01);
    g.add(lid);
  }

  return g;
}

export function createNapkinDispenserProp(): THREE.Group {
  const g = new THREE.Group();
  g.name = "ffr-napkins";

  const body = twoTone(new THREE.MeshLambertMaterial({ color: "#9aa3ad" }), 18);
  const paper = lam("ffrNapkinPaper", () => ({ color: "#fbf9f3" }));

  const box = new THREE.Mesh(cbox(0.11, 0.11, 0.11), body);
  box.position.y = 0.055;
  box.castShadow = true;
  g.add(box);

  for (let i = 0; i < 4; i++) {
    const sheet = new THREE.Mesh(cbox(0.085, 0.002, 0.07), paper);
    sheet.position.set(0, 0.094 + i * 0.002, 0);
    sheet.rotation.y = (i - 1.5) * 0.05;
    g.add(sheet);
  }

  return g;
}

export function createTableTentProp(): THREE.Group {
  const g = new THREE.Group();
  g.name = "ffr-table-tent";

  const board = lam("ffrTableTent", () => ({ color: "#f4e6c8" }));
  const ink = lam("ffrTableTentInk", () => ({ color: "#b83227" }));

  for (const rz of [-0.06, 0.06]) {
    const face = new THREE.Mesh(cbox(0.16, 0.10, 0.004), board);
    face.position.set(0, 0.05, rz);
    face.rotation.x = rz < 0 ? -0.25 : 0.25;
    g.add(face);
  }

  const stripe = new THREE.Mesh(cbox(0.10, 0.012, 0.004), ink);
  stripe.position.set(0, 0.095, 0.062);
  stripe.rotation.x = 0.25;
  g.add(stripe);

  return g;
}
