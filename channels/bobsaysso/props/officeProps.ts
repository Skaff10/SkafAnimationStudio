// Reusable 3D office props for Bob Says So Episode 3 ("Rex the Office Intern") & future workplace stories.
import * as THREE from "three";
import { twoTone } from "../../../apps/renderer/src/videos/bridge/shade";
import { ctex } from "../../../apps/renderer/src/videos/bridge/paint";

const mat = (color: string, shininess = 0) =>
  shininess > 0
    ? twoTone(new THREE.MeshPhongMaterial({ color, specular: "#fff5e0", shininess }), 0.25)
    : twoTone(new THREE.MeshLambertMaterial({ color }));

/**
 * Corporate printer/copier with detachable/tilting paperTray child (`userData.paperTray`).
 */
export function createOfficeCopier(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.98, 0.72), mat("#e2e8f0", 30));
  body.position.y = 0.49;
  body.castShadow = true;
  body.receiveShadow = true;

  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.08, 0.74), mat("#94a3b8"));
  lid.position.y = 1.02;

  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.14), mat("#1e293b"));
  panel.position.set(0.24, 1.06, 0.28);
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 12), mat("#22c55e"));
  btn.position.set(0.32, 1.09, 0.28);

  // Side paper tray that Rex's tail obliterates
  const paperTray = new THREE.Group();
  const trayBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.48), mat("#64748b"));
  const paperStack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.42), mat("#ffffff"));
  paperStack.position.y = 0.05;
  paperTray.add(trayBase, paperStack);
  paperTray.position.set(-0.56, 0.56, 0);

  g.add(body, lid, panel, btn, paperTray);
  g.userData.paperTray = paperTray;
  return g;
}

/**
 * Potted office fern (`userData.leaves` toggles visibility when Rex eats it).
 */
export function createOfficeFern(): THREE.Group {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.14, 0.34, 16), mat("#b45309"));
  pot.position.y = 0.17;
  pot.castShadow = true;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16), mat("#451a03"));
  soil.position.y = 0.33;
  g.add(pot, soil);

  const leaves = new THREE.Group();
  const leafMat = mat("#16a34a");
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.44, 6), leafMat);
    frond.position.set(Math.cos(a) * 0.14, 0.48 + (i % 2) * 0.08, Math.sin(a) * 0.14);
    frond.rotation.set(Math.sin(a) * 0.65, a, -Math.cos(a) * 0.65);
    leaves.add(frond);
  }
  g.add(leaves);
  g.userData.leaves = leaves;
  return g;
}

/**
 * Conference room whiteboard with procedural verdict text.
 */
export function createConferenceWhiteboard(): THREE.Group {
  const g = new THREE.Group();
  const tex = ctex("officeWhiteboard", 512, 384, (ctx) => {
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, 512, 384);
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, 500, 372);

    ctx.fillStyle = "#1e293b";
    ctx.font = "bold 36px sans-serif";
    ctx.fillText("3:00 PM REVIEW: REX", 34, 68);

    ctx.fillStyle = "#dc2626";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText("OFFICE WORK:  NO", 44, 155);

    ctx.fillStyle = "#16a34a";
    ctx.font = "bold 40px sans-serif";
    ctx.fillText("MASCOT:  HIRED!", 44, 245);

    ctx.fillStyle = "#64748b";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("QUALIFICATION: EXTINCT", 44, 325);
  });

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 1.05, 0.05),
    twoTone(new THREE.MeshLambertMaterial({ map: tex }))
  );
  board.position.y = 1.48;
  board.castShadow = true;

  const standMat = mat("#334155");
  for (const lx of [-0.62, 0.62]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.45, 10), standMat);
    leg.position.set(lx, 0.72, 0);
    g.add(leg);
  }
  g.add(board);
  return g;
}

/**
 * Gold mascot trophy on dark wood pedestal.
 */
export function createMascotTrophy(): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.28), mat("#451a03"));
  base.position.y = 0.07;
  const gold = mat("#facc15", 90);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.18, 12), gold);
  stem.position.y = 0.22;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.06, 0.24, 14), gold);
  cup.position.y = 0.40;
  g.add(base, stem, cup);
  return g;
}
