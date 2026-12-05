import * as THREE from "three";
import {
  twoTone,
  lam,
  ctex,
  planksHD,
  NOINK,
  type StudioLightingRig,
  type PracticalLightHandle,
} from "../../../apps/renderer/src/studio";

export interface MicrowavePropHandle {
  group: THREE.Group;
  doorPivot: THREE.Group;
  interiorGlowMesh: THREE.Mesh;
  interiorGlowMat: THREE.MeshBasicMaterial;
  turntable: THREE.Mesh;
  displayMat: THREE.MeshBasicMaterial;
  light: PracticalLightHandle | null;
  setDoorOpen: (openFrac: number) => void;
  setRunning: (tSec: number, active: boolean, burning?: number) => void;
  setDisplayMode: (mode: "idle" | "twoMin" | "error" | "off") => void;
}

export interface SmokeDetectorPropHandle {
  group: THREE.Group;
  ledMesh: THREE.Mesh;
  ledMat: THREE.MeshBasicMaterial;
  alarmLight: PracticalLightHandle | null;
  setAlarmState: (tSec: number, active: boolean, intensity?: number) => void;
}

export interface KitchenTowelPropHandle {
  group: THREE.Group;
  segments: THREE.Mesh[];
  setWave: (tSec: number, intensity: number) => void;
}

export interface WallClockPropHandle {
  group: THREE.Group;
  hourHand: THREE.Object3D;
  minuteHand: THREE.Object3D;
  setTime: (hours: number, minutes: number) => void;
}

export interface PopcornBagPropHandle {
  group: THREE.Group;
  bagMesh: THREE.Mesh;
  bagMat: THREE.MeshLambertMaterial;
  setPuffAndChar: (puff: number, charAmount: number) => void;
}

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

/** 1. Reusable Modern Microwave with animated door, buttons, turntable, display & interior glow. */
export function createMicrowaveProp(rig?: StudioLightingRig, worldPos?: [number, number, number]): MicrowavePropHandle {
  const group = new THREE.Group();
  group.name = "prop-microwave";

  const bodyMat = twoTone(new THREE.MeshPhongMaterial({ color: "#e5e7eb", specular: "#ffffff", shininess: 65 }), 0.2);
  const darkMetal = twoTone(new THREE.MeshPhongMaterial({ color: "#2b3240", specular: "#94a3b8", shininess: 75 }), 0.2);
  const cavityMat = twoTone(new THREE.MeshLambertMaterial({ color: "#475569" }));
  const glassMat = twoTone(new THREE.MeshPhongMaterial({ color: "#1e293b", specular: "#cbd5e1", shininess: 90, transparent: true, opacity: 0.42 }), 0.15);
  const btnMat = twoTone(new THREE.MeshLambertMaterial({ color: "#cbd5e1" }));
  const startBtnMat = twoTone(new THREE.MeshLambertMaterial({ color: "#22c55e" }));
  const stopBtnMat = twoTone(new THREE.MeshLambertMaterial({ color: "#ef4444" }));

  // Outer shell (0.58m wide, 0.34m tall, 0.40m deep — bottom rests at y = 0)
  // Top, bottom, left, right, back walls creating a real recessed cavity!
  addShadowBox(group, 0.58, 0.035, 0.40, 0, 0.0175, 0, bodyMat); // bottom
  addShadowBox(group, 0.58, 0.035, 0.40, 0, 0.3225, 0, bodyMat); // top
  addShadowBox(group, 0.035, 0.27, 0.40, -0.2725, 0.17, 0, bodyMat); // left wall
  addShadowBox(group, 0.155, 0.27, 0.40, 0.2125, 0.17, 0, bodyMat); // right control housing
  addShadowBox(group, 0.40, 0.27, 0.04, -0.06, 0.17, -0.18, cavityMat); // back cavity wall

  // Rubber feet
  for (const fx of [-0.23, 0.23]) {
    for (const fz of [-0.14, 0.14]) {
      addShadowBox(group, 0.05, 0.016, 0.05, fx, 0.004, fz, darkMetal);
    }
  }

  // Turntable inside cavity
  const turntable = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.014, 18), bodyMat);
  turntable.position.set(-0.065, 0.046, -0.01);
  turntable.receiveShadow = true;
  group.add(turntable);

  // Emissive interior cavity glow backing (NOINK)
  const interiorGlowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#ffbf52").multiplyScalar(1.8),
    transparent: true,
    opacity: 0.0,
    fog: false,
  });
  const interiorGlowMesh = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.23, 0.28), interiorGlowMat);
  interiorGlowMesh.position.set(-0.065, 0.17, -0.02);
  interiorGlowMesh.layers.set(NOINK);
  group.add(interiorGlowMesh);

  // Control panel fascia on right side
  addShadowBox(group, 0.13, 0.25, 0.012, 0.212, 0.17, 0.20, darkMetal);

  // LED Display textures
  const makeDispTex = (label: string, fg: string) => {
    const tex = ctex(`mwDisp_${label}`, 128, 64, (g) => {
      g.fillStyle = "#0b131e";
      g.fillRect(0, 0, 128, 64);
      g.strokeStyle = "#334155";
      g.lineWidth = 4;
      g.strokeRect(2, 2, 124, 60);
      g.fillStyle = fg;
      g.font = "900 34px Consolas, monospace";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(label, 64, 34);
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const dispTextures = {
    idle: makeDispTex("14:30", "#4ade80"),
    twoMin: makeDispTex("02:00", "#4ade80"),
    error: makeDispTex("99:99", "#ff4d4f"),
    off: makeDispTex("--:--", "#64748b"),
  };
  const displayMat = new THREE.MeshBasicMaterial({ map: dispTextures.idle, fog: false });
  const dispMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.052), displayMat);
  dispMesh.position.set(0.212, 0.255, 0.208);
  dispMesh.layers.set(NOINK);
  group.add(dispMesh);

  // 3x3 tactile keypad + START / STOP buttons
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      addShadowBox(group, 0.024, 0.020, 0.012, 0.18 + c * 0.032, 0.20 - r * 0.032, 0.207, btnMat);
    }
  }
  addShadowBox(group, 0.045, 0.028, 0.014, 0.186, 0.088, 0.208, startBtnMat);
  addShadowBox(group, 0.045, 0.028, 0.014, 0.238, 0.088, 0.208, stopBtnMat);

  // Hinged front door (pivots around left edge x = -0.26, z = 0.20)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.26, 0.17, 0.20);
  // Door frame (top, bottom, left, right rails around glass window)
  addShadowBox(doorPivot, 0.40, 0.04, 0.022, 0.20, 0.12, 0, darkMetal);
  addShadowBox(doorPivot, 0.40, 0.04, 0.022, 0.20, -0.12, 0, darkMetal);
  addShadowBox(doorPivot, 0.04, 0.22, 0.022, 0.02, 0, 0, darkMetal);
  addShadowBox(doorPivot, 0.04, 0.22, 0.022, 0.38, 0, 0, darkMetal);
  // Door glass pane
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.20, 0.008), glassMat);
  doorGlass.position.set(0.20, 0, 0);
  doorPivot.add(doorGlass);
  // Vertical brushed handle
  addShadowBox(doorPivot, 0.022, 0.19, 0.032, 0.375, 0, 0.024, bodyMat);
  group.add(doorPivot);

  let light: PracticalLightHandle | null = null;
  if (rig && worldPos) {
    light = rig.addPracticalLight(group, {
      position: [-0.06, 0.18, 0.08],
      color: "#ffaa33",
      intensity: 3.2,
      distance: 4.5,
      decay: 1.8,
      bulbRadius: 0.14,
    });
    light.setIntensity(0);
  }

  let currentDisp: "idle" | "twoMin" | "error" | "off" = "idle";

  return {
    group,
    doorPivot,
    interiorGlowMesh,
    interiorGlowMat,
    turntable,
    displayMat,
    light,
    setDoorOpen(openFrac: number) {
      const k = Math.max(0, Math.min(1, openFrac));
      doorPivot.rotation.y = -k * (Math.PI * 0.56);
    },
    setRunning(tSec: number, active: boolean, burning = 0) {
      if (active) {
        turntable.rotation.y = tSec * 1.4;
        const flick = 0.88 + 0.12 * Math.sin(tSec * 24) + (burning > 0 ? 0.24 * Math.sin(tSec * 41) * burning : 0);
        const col = new THREE.Color("#ffbe4f").lerp(new THREE.Color("#ff421c"), Math.min(1, burning));
        interiorGlowMat.color.copy(col).multiplyScalar(1.7 + burning * 1.4);
        interiorGlowMat.opacity = 0.34 + burning * 0.24;
        if (light) {
          light.pointLight.color.copy(col);
          light.setIntensity(0.95 + burning * 0.85, flick);
        }
      } else {
        interiorGlowMat.opacity = 0;
        if (light) light.setIntensity(0);
      }
    },
    setDisplayMode(mode) {
      if (mode === currentDisp) return;
      currentDisp = mode;
      displayMat.map = dispTextures[mode];
      displayMat.needsUpdate = true;
    },
  };
}

/** 2. Reusable Ceiling Smoke Detector with flashing HDR red LED + alarm strobe light. */
export function createSmokeDetectorProp(rig?: StudioLightingRig): SmokeDetectorPropHandle {
  const group = new THREE.Group();
  group.name = "prop-smoke-detector";

  const bodyMat = twoTone(new THREE.MeshPhongMaterial({ color: "#f8fafc", specular: "#ffffff", shininess: 50 }), 0.2);
  const ventMat = twoTone(new THREE.MeshLambertMaterial({ color: "#334155" }));

  // Mounted flush on ceiling (top at y = 0, hangs down to y = -0.075m)
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.032, 24), bodyMat);
  basePlate.position.y = -0.016;
  basePlate.castShadow = true;
  group.add(basePlate);

  const ventRing = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.122, 0.022, 24), ventMat);
  ventRing.position.y = -0.042;
  group.add(ventRing);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.102, 0.026, 24), bodyMat);
  cap.position.y = -0.062;
  cap.castShadow = true;
  group.add(cap);

  // Test/silence button + flashing red indicator LED
  const ledMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#22c55e"),
    fog: false,
  });
  const ledMesh = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), ledMat);
  ledMesh.position.set(0.045, -0.075, 0.045);
  ledMesh.layers.set(NOINK);
  group.add(ledMesh);

  let alarmLight: PracticalLightHandle | null = null;
  if (rig) {
    alarmLight = rig.addPracticalLight(group, {
      position: [0, -0.10, 0],
      color: "#ff2432",
      intensity: 11.5,
      distance: 10.5,
      decay: 1.5,
      cone: { radius: 2.4, height: 3.1, opacity: 0.22 },
      groundPool: { radius: 2.8, opacity: 0.34, y: -3.14 },
      bulbRadius: 0.36,
    });
    alarmLight.setIntensity(0);
  }

  return {
    group,
    ledMesh,
    ledMat,
    alarmLight,
    setAlarmState(tSec: number, active: boolean, intensity = 1) {
      if (!active) {
        // Calm idle green standby pulse
        const idlePulse = 0.5 + 0.5 * Math.sin(tSec * 1.6);
        ledMat.color.set("#22c55e").multiplyScalar(0.7 + 0.6 * idlePulse);
        if (alarmLight) alarmLight.setIntensity(0);
        return;
      }
      // Sharp 3-beep alarm strobe pattern (~2.4 Hz)
      const cyc = (tSec * 2.5) % 1;
      const strobe = cyc < 0.42 ? 1.0 : cyc < 0.58 ? 0.25 : 0.08;
      ledMat.color.set("#ff1e2d").multiplyScalar(1.4 + 3.4 * strobe);
      if (alarmLight) {
        alarmLight.setIntensity(strobe * intensity);
      }
    },
  };
}

/** 3. Reusable Wooden Dining Chair (seatHeight = 0.46m matching FURNITURE_PRESETS.dining_chair). */
export function createWoodenChairProp(): THREE.Group {
  const g = new THREE.Group();
  g.name = "prop-wooden-chair";

  const woodSeat = lam("propChairSeat", () => ({ map: planksHD(), color: "#c98b54" }));
  const woodDark = twoTone(new THREE.MeshLambertMaterial({ color: "#78492a" }));

  const seatH = 0.46;
  addShadowBox(g, 0.48, 0.048, 0.46, 0, seatH - 0.024, 0, woodSeat);
  // Legs
  for (const lx of [-0.19, 0.19]) {
    for (const lz of [-0.18, 0.18]) {
      addShadowBox(g, 0.044, seatH - 0.04, 0.044, lx, (seatH - 0.04) * 0.5, lz, woodDark);
    }
  }
  // Cross stretchers
  addShadowBox(g, 0.38, 0.03, 0.03, 0, 0.16, -0.18, woodDark);
  addShadowBox(g, 0.38, 0.03, 0.03, 0, 0.16, 0.18, woodDark);
  // Backrest stiles + slats
  addShadowBox(g, 0.044, 0.54, 0.044, -0.19, seatH + 0.27, -0.19, woodDark);
  addShadowBox(g, 0.044, 0.54, 0.044, 0.19, seatH + 0.27, -0.19, woodDark);
  addShadowBox(g, 0.42, 0.08, 0.035, 0, seatH + 0.49, -0.19, woodSeat);
  addShadowBox(g, 0.36, 0.055, 0.028, 0, seatH + 0.31, -0.19, woodDark);
  addShadowBox(g, 0.36, 0.055, 0.028, 0, seatH + 0.16, -0.19, woodDark);
  return g;
}

/** 4. Reusable Household Broom (origin at bottom of bristles, handle extends +Y to 1.48m). */
export function createBroomProp(): THREE.Group {
  const g = new THREE.Group();
  g.name = "prop-broom";

  const handleMat = twoTone(new THREE.MeshLambertMaterial({ color: "#b67e46" }));
  const capMat = twoTone(new THREE.MeshLambertMaterial({ color: "#b83a2d" }));
  const bristleMat = twoTone(new THREE.MeshLambertMaterial({ color: "#e0bd6c" }));
  const bandMat = twoTone(new THREE.MeshLambertMaterial({ color: "#2c3e50" }));

  // Wooden handle (centered at y = 0.86, length 1.24m)
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 1.24, 10), handleMat);
  pole.position.y = 0.86;
  pole.castShadow = true;
  g.add(pole);

  // Red hanging cap at top
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.019, 0.06, 10), capMat);
  cap.position.y = 1.48;
  g.add(cap);

  // Broom shoulder + flared straw bristles (bottom at y = 0)
  addShadowBox(g, 0.26, 0.075, 0.06, 0, 0.24, 0, bandMat);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.065), bristleMat);
  head.position.y = 0.11;
  head.castShadow = true;
  g.add(head);
  // Stitched twine stripes across bristles
  addShadowBox(g, 0.33, 0.016, 0.072, 0, 0.16, 0, capMat);
  addShadowBox(g, 0.33, 0.016, 0.072, 0, 0.11, 0, capMat);
  return g;
}

/** 5. Reusable Plump Sofa Pillow (origin at center, ~0.44m x 0.38m x 0.16m). */
export function createPillowProp(color = "#d97742", stripe = "#f6e7cb"): THREE.Group {
  const g = new THREE.Group();
  g.name = "prop-sofa-pillow";

  const tex = ctex(`pillow_${color}_${stripe}`, 256, 256, (ctx) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = stripe;
    ctx.fillRect(0, 92, 256, 24);
    ctx.fillRect(0, 140, 256, 24);
    ctx.strokeStyle = "rgba(36,23,38,0.22)";
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 240);
  });
  tex.colorSpace = THREE.SRGBColorSpace;

  const pillowMat = lam(`pillowMat_${color}`, () => ({ map: tex }));
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), pillowMat);
  body.scale.set(1.02, 0.88, 0.42);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Subtle corner tassels
  const cornerMat = twoTone(new THREE.MeshLambertMaterial({ color: stripe }));
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), cornerMat);
      c.position.set(sx * 0.20, sy * 0.17, 0);
      g.add(c);
    }
  }
  return g;
}

/** 6. Reusable Smartphone with lit screen. */
export function createSmartphoneProp(screenColor = "#7dd3fc"): THREE.Group {
  const g = new THREE.Group();
  g.name = "prop-smartphone";

  const bodyMat = twoTone(new THREE.MeshPhongMaterial({ color: "#1e293b", specular: "#94a3b8", shininess: 90 }), 0.2);
  addShadowBox(g, 0.082, 0.155, 0.014, 0, 0, 0, bodyMat);

  const scrMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(screenColor).multiplyScalar(1.35),
    fog: false,
  });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.070, 0.136), scrMat);
  scr.position.z = 0.008;
  scr.layers.set(NOINK);
  g.add(scr);
  return g;
}

/** 7. Reusable Kitchen Towel with procedural waving cloth segments. */
export function createKitchenTowelProp(): KitchenTowelPropHandle {
  const group = new THREE.Group();
  group.name = "prop-kitchen-towel";

  const tex = ctex("kitchenTowelTex", 128, 256, (ctx) => {
    ctx.fillStyle = "#faf6ec";
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = "#d9534f";
    for (let y = 16; y < 256; y += 36) {
      ctx.fillRect(0, y, 128, 12);
    }
    ctx.fillStyle = "#3b6e8c";
    ctx.fillRect(14, 0, 8, 256);
    ctx.fillRect(106, 0, 8, 256);
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  const clothMat = lam("kitchenTowelMat", () => ({ map: tex, side: THREE.DoubleSide }));

  const segments: THREE.Mesh[] = [];
  const segCount = 4;
  const segLen = 0.13;
  for (let i = 0; i < segCount; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.26, segLen, 0.014), clothMat);
    m.position.set(0, -segLen * (i + 0.5), 0);
    m.castShadow = true;
    group.add(m);
    segments.push(m);
  }

  return {
    group,
    segments,
    setWave(tSec: number, intensity: number) {
      for (let i = 0; i < segments.length; i++) {
        const m = segments[i];
        const phase = tSec * 16 - i * 0.9;
        const amp = intensity * (i + 1) * 0.045;
        m.position.x = Math.sin(phase) * amp;
        m.position.z = Math.cos(phase * 0.8) * amp * 0.6;
        m.rotation.z = Math.cos(phase) * intensity * 0.25 * (i + 1);
      }
    },
  };
}

/** 8. Reusable Striped Ceramic Popcorn Bowl with mounded kernels. */
export function createPopcornBowlProp(): THREE.Group {
  const g = new THREE.Group();
  g.name = "prop-popcorn-bowl";

  const bowlMat = twoTone(new THREE.MeshPhongMaterial({ color: "#d6453a", specular: "#ffffff", shininess: 60 }), 0.2);
  const rimMat = twoTone(new THREE.MeshLambertMaterial({ color: "#faf5e8" }));
  const kernelMat = twoTone(new THREE.MeshLambertMaterial({ color: "#fef08a" }));

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.095, 0.13, 18), bowlMat);
  bowl.position.y = 0.065;
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  g.add(bowl);

  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.128, 0.032, 18), rimMat);
  stripe.position.y = 0.088;
  g.add(stripe);

  const offsets: Array<[number, number, number, number]> = [
    [0, 0.145, 0, 0.044],
    [-0.06, 0.135, 0.04, 0.038],
    [0.065, 0.138, 0.03, 0.040],
    [-0.04, 0.135, -0.055, 0.036],
    [0.05, 0.136, -0.05, 0.037],
    [0.01, 0.165, -0.01, 0.034],
  ];
  for (const [kx, ky, kz, kr] of offsets) {
    const k = new THREE.Mesh(new THREE.IcosahedronGeometry(kr, 1), kernelMat);
    k.position.set(kx, ky, kz);
    k.castShadow = true;
    g.add(k);
  }
  return g;
}

/** 9. Reusable Microwave Popcorn Bag (expands & chars inside microwave). */
export function createPopcornBagProp(): PopcornBagPropHandle {
  const group = new THREE.Group();
  group.name = "prop-popcorn-bag";

  const tex = ctex("popcornBagTex", 256, 256, (ctx) => {
    ctx.fillStyle = "#f7eed8";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#c93b2b";
    ctx.fillRect(0, 0, 256, 56);
    ctx.fillRect(0, 200, 256, 56);
    ctx.fillStyle = "#facc15";
    ctx.font = "900 38px 'Arial Black', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("POPCORN", 128, 138);
  });
  tex.colorSpace = THREE.SRGBColorSpace;

  const bagMat = twoTone(new THREE.MeshLambertMaterial({ map: tex, color: "#ffffff" }));
  const bagMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.13), bagMat);
  bagMesh.position.y = 0.03;
  bagMesh.castShadow = true;
  group.add(bagMesh);

  return {
    group,
    bagMesh,
    bagMat,
    setPuffAndChar(puff: number, charAmount: number) {
      const p = Math.max(0, Math.min(1, puff));
      const c = Math.max(0, Math.min(1, charAmount));
      bagMesh.scale.set(1 + 0.18 * p, 1 + 1.35 * p, 1 + 0.16 * p);
      bagMesh.position.y = 0.03 + 0.035 * p;
      bagMat.color.set("#ffffff").lerp(new THREE.Color("#2a221d"), c);
    },
  };
}

/** 10. Reusable Pizza Box (classic pizzeria cardboard box). */
export function createPizzaBoxProp(): THREE.Group {
  const g = new THREE.Group();
  g.name = "prop-pizza-box";

  const tex = ctex("pizzaBoxTex", 256, 256, (ctx) => {
    ctx.fillStyle = "#e2c290";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#b83a2d";
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, 220, 220);
    ctx.fillStyle = "#b83a2d";
    ctx.font = "900 34px 'Arial Black', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("HOT PIZZA", 128, 120);
    ctx.fillStyle = "#2f6b48";
    ctx.font = "800 22px sans-serif";
    ctx.fillText("30 MIN OR FREE", 128, 162);
  });
  tex.colorSpace = THREE.SRGBColorSpace;

  const topMat = lam("pizzaBoxTop", () => ({ map: tex }));
  const sideMat = twoTone(new THREE.MeshLambertMaterial({ color: "#d4b07c" }));
  addShadowBox(g, 0.40, 0.052, 0.40, 0, 0.026, 0, sideMat);
  const lid = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.39), topMat);
  lid.rotation.x = -Math.PI / 2;
  lid.position.y = 0.053;
  g.add(lid);
  return g;
}

/** 11. Reusable Coffee Mug. */
export function createCoffeeMugProp(color = "#f6f2e8"): THREE.Group {
  const g = new THREE.Group();
  g.name = "prop-coffee-mug";

  const mugMat = twoTone(new THREE.MeshPhongMaterial({ color, specular: "#ffffff", shininess: 65 }), 0.2);
  const coffeeMat = twoTone(new THREE.MeshLambertMaterial({ color: "#4a2c1a" }));

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.105, 14), mugMat);
  body.position.y = 0.0525;
  body.castShadow = true;
  g.add(body);

  const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.008, 14), coffeeMat);
  coffee.position.y = 0.098;
  g.add(coffee);

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 8, 12, Math.PI), mugMat);
  handle.position.set(0.046, 0.054, 0);
  handle.rotation.z = -Math.PI / 2;
  g.add(handle);
  return g;
}

/** 12. Reusable Television Remote. */
export function createTvRemoteProp(): THREE.Group {
  const g = new THREE.Group();
  g.name = "prop-tv-remote";

  const bodyMat = twoTone(new THREE.MeshLambertMaterial({ color: "#232834" }));
  const pwrMat = twoTone(new THREE.MeshLambertMaterial({ color: "#ef4444" }));
  const btnMat = twoTone(new THREE.MeshLambertMaterial({ color: "#94a3b8" }));

  addShadowBox(g, 0.052, 0.018, 0.18, 0, 0.009, 0, bodyMat);
  addShadowBox(g, 0.014, 0.008, 0.014, -0.012, 0.020, -0.068, pwrMat);
  for (let r = 0; r < 4; r++) {
    for (let c = -1; c <= 1; c++) {
      addShadowBox(g, 0.010, 0.006, 0.010, c * 0.014, 0.020, -0.03 + r * 0.024, btnMat);
    }
  }
  return g;
}

/** 13. Reusable Sofa Accent Cushion. */
export function createSofaCushionProp(color = "#e0a94f"): THREE.Group {
  const g = new THREE.Group();
  g.name = "prop-sofa-cushion";

  const mat = twoTone(new THREE.MeshLambertMaterial({ color }));
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.13), mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

/** 14. Reusable Analog Wall Clock with animated hour & minute hands. */
export function createWallClockProp(): WallClockPropHandle {
  const group = new THREE.Group();
  group.name = "prop-wall-clock";

  const rimMat = twoTone(new THREE.MeshPhongMaterial({ color: "#4e3324", specular: "#9c6b48", shininess: 45 }), 0.25);
  const faceTex = ctex("wallClockFace", 256, 256, (ctx) => {
    ctx.fillStyle = "#faf5e8";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#241726";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.lineWidth = i % 3 === 0 ? 8 : 4;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88);
      ctx.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108);
      ctx.stroke();
    }
  });
  faceTex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = lam("wallClockFaceMat", () => ({ map: faceTex }));
  const handMat = twoTone(new THREE.MeshLambertMaterial({ color: "#241726" }));
  const pinMat = twoTone(new THREE.MeshLambertMaterial({ color: "#d49b38" }));

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.045, 24), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.castShadow = true;
  group.add(rim);

  const face = new THREE.Mesh(new THREE.CircleGeometry(0.20, 24), faceMat);
  face.position.z = 0.025;
  group.add(face);

  const hourHand = new THREE.Group();
  hourHand.position.z = 0.032;
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.11, 0.008), handMat);
  hBar.position.y = 0.045;
  hourHand.add(hBar);
  group.add(hourHand);

  const minuteHand = new THREE.Group();
  minuteHand.position.z = 0.038;
  const mBar = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.155, 0.008), handMat);
  mBar.position.y = 0.068;
  minuteHand.add(mBar);
  group.add(minuteHand);

  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 12), pinMat);
  pin.rotation.x = Math.PI / 2;
  pin.position.z = 0.042;
  group.add(pin);

  const setTime = (hours: number, minutes: number) => {
    hourHand.rotation.z = -((hours % 12) + minutes / 60) * ((Math.PI * 2) / 12);
    minuteHand.rotation.z = -(minutes / 60) * Math.PI * 2;
  };
  setTime(14, 30);

  return { group, hourHand, minuteHand, setTime };
}
