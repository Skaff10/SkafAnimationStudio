// Reusable 3D props for Bob Says So Episode 2 ("The One-Sock Hostage Siege") & future episodes.
import * as THREE from "three";
import { twoTone } from "../../../apps/renderer/src/videos/bridge/shade";
import { ctex } from "../../../apps/renderer/src/videos/bridge/paint";

const mat = (color: string, shininess = 0) =>
  shininess > 0
    ? twoTone(new THREE.MeshPhongMaterial({ color, specular: "#fff0d6", shininess }), 0.25)
    : twoTone(new THREE.MeshLambertMaterial({ color }));

/**
 * Oversized adult cream-and-navy striped sock (the hero hostage object).
 */
export function createOversizedSock(): THREE.Group {
  const g = new THREE.Group();
  const creamMat = mat("#f6efe0");
  const navyMat = mat("#233b6e");
  const redMat = mat("#c8433b");

  // Ankle tube
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.08, 0.34, 16), creamMat);
  leg.position.set(0, 0.20, 0);
  leg.castShadow = true;
  g.add(leg);

  // Ribbed cuff stripes
  const stripe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.045, 16), navyMat);
  stripe1.position.set(0, 0.33, 0);
  const stripe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.087, 0.087, 0.032, 16), redMat);
  stripe2.position.set(0, 0.27, 0);
  g.add(stripe1, stripe2);

  // Heel
  const heel = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), navyMat);
  heel.position.set(0, 0.04, -0.02);
  heel.castShadow = true;
  g.add(heel);

  // Foot + toe
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.084, 0.28, 16), creamMat);
  foot.rotation.x = Math.PI / 2;
  foot.position.set(0, 0.04, 0.14);
  foot.castShadow = true;
  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), redMat);
  toe.position.set(0, 0.04, 0.28);
  toe.castShadow = true;
  g.add(foot, toe);

  return g;
}

export type SnackKind =
  | "blue_crackers"
  | "apple_triangles"
  | "grapes"
  | "goldfish"
  | "pretzels"
  | "cheese";

/**
 * Stylized 3D ceramic snack bowl filled with specific toddler-negotiated snacks.
 */
export function createSnackBowl(kind: SnackKind): THREE.Group {
  const g = new THREE.Group();
  const bowlMat = mat("#f8fafc", 45);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.085, 0.09, 18), bowlMat);
  bowl.position.y = 0.045;
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  g.add(bowl);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 10, 22), mat("#38bdf8"));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.09;
  g.add(rim);

  if (kind === "blue_crackers") {
    const m = mat("#3b82f6");
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.016, 0.055), m);
      c.position.set(Math.cos(a) * 0.048, 0.085 + (i % 2) * 0.015, Math.sin(a) * 0.048);
      c.rotation.set(0.2 * i, a, 0.15);
      g.add(c);
    }
  } else if (kind === "apple_triangles") {
    const m = mat("#fef3c7");
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const tri = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.075, 3), m);
      tri.position.set(Math.cos(a) * 0.048, 0.095, Math.sin(a) * 0.048);
      tri.rotation.set(Math.PI / 2.6, a, 0);
      g.add(tri);
    }
  } else if (kind === "grapes") {
    const m = mat("#7e22ce", 60);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i < 6 ? 0.055 : 0.018;
      const gr = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), m);
      gr.position.set(Math.cos(a) * r, i < 6 ? 0.09 : 0.12, Math.sin(a) * r);
      g.add(gr);
    }
  } else if (kind === "goldfish") {
    const m = mat("#f97316");
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const gf = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), m);
      gf.scale.set(1.4, 0.55, 0.85);
      gf.position.set(Math.cos(a) * 0.05, 0.09, Math.sin(a) * 0.05);
      gf.rotation.y = a;
      g.add(gf);
    }
  } else if (kind === "pretzels") {
    const m = mat("#92400e", 25);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const pr = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 8, 14), m);
      pr.position.set(Math.cos(a) * 0.048, 0.092, Math.sin(a) * 0.048);
      pr.rotation.set(Math.PI / 2.3, 0, a);
      g.add(pr);
    }
  } else {
    const m = mat("#facc15");
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), m);
      ch.position.set(Math.cos(a) * 0.045, 0.092, Math.sin(a) * 0.045);
      ch.rotation.y = a * 0.7;
      g.add(ch);
    }
  }

  return g;
}

/**
 * Crayon-signed peace treaty on the coffee table ("40 MIN CARTOONS") + chunky red crayon.
 */
export function createCrayonContract(): THREE.Group {
  const g = new THREE.Group();
  const tex = ctex("crayonContract", 512, 640, (ctx) => {
    ctx.fillStyle = "#fffdf5";
    ctx.fillRect(0, 0, 512, 640);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 492, 620);

    // Header
    ctx.fillStyle = "#dc2626";
    ctx.font = "bold 40px 'Comic Sans MS', sans-serif";
    ctx.fillText("TREATY OF THE COUCH", 34, 72);

    // Crayon rules
    ctx.fillStyle = "#1e293b";
    ctx.font = "bold 36px 'Comic Sans MS', sans-serif";
    ctx.fillText("1. 40 MIN CARTOONS", 44, 165);
    ctx.fillText("2. BLUE CRACKERS", 44, 235);
    ctx.fillText("3. NO BEDTIME", 44, 305);

    // Sock doodle
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(350, 355);
    ctx.lineTo(350, 440);
    ctx.lineTo(420, 440);
    ctx.stroke();

    // Signature line
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(44, 540);
    ctx.lineTo(320, 540);
    ctx.stroke();

    ctx.fillStyle = "#dc2626";
    ctx.font = "italic bold 38px 'Comic Sans MS', sans-serif";
    ctx.fillText("X Marguerite", 54, 526);
  });

  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.008, 0.52),
    twoTone(new THREE.MeshLambertMaterial({ map: tex }))
  );
  paper.castShadow = true;
  paper.receiveShadow = true;
  g.add(paper);

  // Red crayon resting on the corner
  const crayon = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 12), mat("#dc2626"));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.04, 12), mat("#b91c1c"));
  tip.position.y = 0.1;
  crayon.add(body, tip);
  crayon.rotation.set(Math.PI / 2, 0.5, 0);
  crayon.position.set(0.18, 0.022, 0.14);
  g.add(crayon);

  return g;
}

/**
 * Stylized dark-navy SWAT tactical van with red/blue roof lightbar for exterior driveway.
 */
export function createTacticalVan(): THREE.Group {
  const g = new THREE.Group();
  const navy = mat("#162033", 45);
  const dark = mat("#0f172a");
  const glass = mat("#7dd3fc", 90);

  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.55, 1.85), navy);
  hull.position.y = 1.05;
  hull.castShadow = true;
  g.add(hull);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.05, 1.8), navy);
  nose.position.set(2.15, 0.8, 0);
  g.add(nose);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.65, 1.55), glass);
  windshield.position.set(1.9, 1.38, 0);
  windshield.rotation.z = 0.2;
  g.add(windshield);

  const lightbar = new THREE.Group();
  const redBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.65), mat("#ef4444", 120));
  redBar.position.z = -0.35;
  const blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.65), mat("#3b82f6", 120));
  blueBar.position.z = 0.35;
  lightbar.add(redBar, blueBar);
  lightbar.position.set(0.7, 1.9, 0);
  g.add(lightbar);

  for (const wx of [-1.2, 1.45]) {
    for (const wz of [-0.92, 0.92]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16), dark);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.42, wz);
      g.add(wheel);
    }
  }

  return g;
}
