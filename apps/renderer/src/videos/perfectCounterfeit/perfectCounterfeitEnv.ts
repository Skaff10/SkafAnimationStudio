import * as THREE from "three";
import {
  Batch,
  V,
  boxGeo,
  quad,
  lam,
  prop,
  kitClone,
  twoTone,
  ctex,
  planksHD,
  NOINK,
  noInkFallback,
  StudioLightingRig,
  type Kit,
} from "../../studio";

export interface CounterfeitUpdateParams {
  /** Hand-crank press wheel angle (radians). */
  pressWheel: number;
  /** Printed bill count on the press tray 0..1. */
  paperCount: number;
  /** Hero bill lift off the desk 0..1 (rotation + height). */
  billLift: number;
  /** Banker's lamp glow 0..1. */
  lampGlow: number;
  /** Vault door swing 0..1. */
  vaultOpen: number;
  /** Night dimming 0..1. */
  nightBlend: number;
  /** Rubber stamp press 0..1 (1 = slammed down). */
  stampPress: number;
  /** Time in seconds for secondary motion. */
  timeSec: number;
}

export interface CounterfeitWorldHandle {
  root: THREE.Group;
  rig: StudioLightingRig;
  update: (p: CounterfeitUpdateParams) => void;
}

const cbox = (w: number, h: number, d: number) =>
  boxGeo(V(-w / 2, -h / 2, -d / 2), V(w / 2, h / 2, d / 2), 0, true);

const markNoInk = (obj: THREE.Object3D) => {
  obj.traverse((c) => {
    c.layers.set(NOINK);
    noInkFallback(c);
  });
};

const SERIAL = "DK 48151623";

/** Stylised $100 note. Deliberately not a reproduction — cartoon engraving. */
const billTex = () =>
  ctex("cf_bill100", 1024, 512, (g) => {
    g.fillStyle = "#e9e2c8";
    g.fillRect(0, 0, 1024, 512);
    g.fillStyle = "#d8cfae";
    g.fillRect(0, 0, 1024, 74);
    g.fillRect(0, 438, 1024, 74);
    g.strokeStyle = "#5b6b52";
    g.lineWidth = 10;
    g.strokeRect(18, 18, 988, 476);
    g.strokeStyle = "#8b9476";
    g.lineWidth = 3;
    g.strokeRect(42, 42, 940, 428);

    // guilloche rosettes
    g.strokeStyle = "#9aa382";
    for (let k = 0; k < 5; k++) {
      g.beginPath();
      g.ellipse(512, 256, 150 - k * 22, 96 - k * 12, k * 0.4, 0, Math.PI * 2);
      g.stroke();
    }
    // portrait medallion
    g.fillStyle = "#c8c2a2";
    g.beginPath();
    g.arc(250, 256, 112, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#5b6b52";
    g.lineWidth = 6;
    g.stroke();
    g.fillStyle = "#8a8b74";
    g.beginPath();
    g.arc(250, 226, 42, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(250, 338, 66, 58, 0, Math.PI, Math.PI * 2);
    g.fill();
    // denomination
    g.fillStyle = "#42584a";
    g.font = "bold 190px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("100", 700, 210);
    g.font = "bold 46px Georgia, serif";
    g.fillText("ONE HUNDRED DOLLARS", 700, 330);
    g.font = "bold 24px Arial, sans-serif";
    g.fillText("TREASURY NOTE", 700, 384);
    // serials — plot-critical, identical on both notes
    g.fillStyle = "#2f3a30";
    g.font = "bold 34px 'Courier New', monospace";
    g.textAlign = "left";
    g.fillText(SERIAL, 70, 92);
    g.textAlign = "right";
    g.fillText(SERIAL, 954, 452);
    g.textAlign = "center";
    g.font = "bold 20px Arial, sans-serif";
    g.fillText("THIS NOTE IS A CARTOON", 512, 400);
  });

/** Cinema tickets with the same seat number — the everyday metaphor prop. */
const ticketTex = (seat: string, key: string) =>
  ctex(key, 512, 224, (g) => {
    g.fillStyle = "#b8323c";
    g.fillRect(0, 0, 512, 224);
    g.fillStyle = "#f6ead2";
    g.fillRect(14, 14, 484, 196);
    g.fillStyle = "#b8323c";
    g.font = "bold 46px 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("CINEMA ROYAL", 256, 62);
    g.fillStyle = "#241726";
    g.font = "bold 40px 'Arial Black', sans-serif";
    g.fillText("ADMIT ONE", 256, 116);
    g.font = "bold 30px Arial, sans-serif";
    g.fillText(`ROW H · SEAT ${seat}`, 256, 168);
  });

const evidenceTagTex = () =>
  ctex("cf_evidenceTag", 512, 256, (g) => {
    g.fillStyle = "#e8ddc6";
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = "#6b5a43";
    g.lineWidth = 10;
    g.strokeRect(10, 10, 492, 236);
    g.fillStyle = "#6b5a43";
    g.font = "bold 40px 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("EVIDENCE", 256, 70);
    g.font = "bold 26px Arial, sans-serif";
    g.fillText("CASE 012 · SERIAL VERIFICATION", 256, 128);
    g.font = "bold 24px 'Courier New', monospace";
    g.fillText(SERIAL, 256, 178);
  });

const stampTex = () =>
  ctex("cf_stampText", 1024, 384, (g) => {
    g.clearRect(0, 0, 1024, 384);
    g.strokeStyle = "#9b2c2c";
    g.lineWidth = 18;
    g.strokeRect(20, 20, 984, 344);
    g.fillStyle = "#9b2c2c";
    g.font = "bold 118px 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("3 MONTHS", 512, 132);
    g.fillText("LATER", 512, 262);
  });

const cashBrickTex = () =>
  ctex("cf_cashBrick", 512, 256, (g) => {
    g.fillStyle = "#d7cfb2";
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i % 2 ? "#cfc6a6" : "#e2dabd";
      g.fillRect(0, i * 28, 512, 22);
    }
    g.fillStyle = "#2f6b4f";
    g.fillRect(0, 96, 512, 70);
    g.fillStyle = "#efe6c9";
    g.font = "bold 30px 'Courier New', monospace";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(SERIAL, 256, 131);
  });

const labelTex = (key: string, text: string, bg = "#efe6d2", fg = "#3b2c22") =>
  ctex(key, 512, 160, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 160);
    g.strokeStyle = fg;
    g.lineWidth = 8;
    g.strokeRect(6, 6, 500, 148);
    g.fillStyle = fg;
    g.font = "bold 44px 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 256, 82);
  });

export function createPerfectCounterfeitEnv(kit: Kit): CounterfeitWorldHandle {
  const root = new THREE.Group();
  root.name = "treasury-evidence-room";

  const rig = new StudioLightingRig(root, {
    enableSky: false,
    enableClouds: false,
    shadowMapSize: 4096,
    minFrustum: 5,
    maxFrustum: 16,
  });

  const b = new Batch();

  const floorMat = lam("cf_floor", () => ({ map: planksHD() }));
  const wallMat = lam("cf_wall", () => ({ color: "#ddd1b8" }));
  const wainscotMat = lam("cf_wainscot", () => ({ map: planksHD(), color: "#a98a62" }));
  const beamMat = lam("cf_beam", () => ({ color: "#5c4330" }));
  const deskMat = lam("cf_desk", () => ({ color: "#6b4a30" }));
  const deskTopMat = lam("cf_deskTop", () => ({ color: "#7d5a3a" }));
  const steelMat = twoTone(new THREE.MeshPhongMaterial({ color: "#8d99a6", specular: "#eef6ff", shininess: 55 }), 0.28);
  const darkSteelMat = lam("cf_darkSteel", () => ({ color: "#3c4550" }));
  const brassMat = twoTone(new THREE.MeshPhongMaterial({ color: "#c99b44", specular: "#fff1c2", shininess: 80 }), 0.24);
  const paperMat = lam("cf_paper", () => ({ color: "#f4eedd" }));
  const feltMat = lam("cf_felt", () => ({ color: "#2e5a44" }));
  const billMat = lam("cf_bill", () => ({ map: billTex(), side: THREE.DoubleSide }));
  const ticketAMat = lam("cf_ticketA", () => ({ map: ticketTex("12", "cf_ticketA"), side: THREE.DoubleSide }));
  const ticketBMat = lam("cf_ticketB", () => ({ map: ticketTex("12", "cf_ticketB"), side: THREE.DoubleSide }));
  const tagMat = lam("cf_tag", () => ({ map: evidenceTagTex() }));
  const brickMat = lam("cf_brick", () => ({ map: cashBrickTex() }));
  const manilaMat = lam("cf_manila", () => ({ color: "#d8b46a" }));

  // -----------------------------------------------------------------------
  // Room shell
  // -----------------------------------------------------------------------
  b.add(quad(V(-6, 0, 9), V(6, 0, 9), V(6, 0, -5), V(-6, 0, -5)), floorMat);
  b.add(boxGeo(V(-6.2, 0, -5.2), V(6.2, 4.2, -5.0)), wallMat);
  b.add(boxGeo(V(-6.2, 0, -5.0), V(-6.0, 4.2, 9.0)), wallMat);
  b.add(boxGeo(V(6.0, 0, -5.0), V(6.2, 4.2, 9.0)), wallMat);
  b.add(boxGeo(V(-6.2, 4.1, -5.0), V(6.2, 4.3, 9.0)), wallMat);

  // wainscot + chair rail
  for (const [x0, x1, z0, z1] of [
    [-6.0, 6.0, -5.0, -4.9],
    [-6.0, -5.9, -5.0, 9.0],
    [5.9, 6.0, -5.0, 9.0],
  ]) {
    b.add(boxGeo(V(x0, 0, z0), V(x1, 1.1, z1)), wainscotMat);
  }
  b.add(boxGeo(V(-6.0, 1.08, -5.0), V(6.0, 1.16, -4.88)), beamMat);
  b.add(boxGeo(V(-6.0, 1.08, -5.0), V(-5.88, 1.16, 9.0)), beamMat);
  b.add(boxGeo(V(5.88, 1.08, -5.0), V(6.0, 1.16, 9.0)), beamMat);

  // ceiling beams
  for (const bx of [-3.6, 0, 3.6]) {
    b.add(boxGeo(V(bx - 0.14, 3.95, -5.0), V(bx + 0.14, 4.2, 9.0)), beamMat);
  }

  // Evidence board behind the inspection desk
  b.add(boxGeo(V(-1.65, 1.65, -4.98), V(0.85, 2.95, -4.9)), beamMat);
  b.add(boxGeo(V(-1.55, 1.72, -4.93), V(0.75, 2.88, -4.9)), lam("cf_cork", () => ({ color: "#b48a5c" })));
  for (let i = 0; i < 4; i++) {
    const px = -1.35 + i * 0.55;
    b.add(
      boxGeo(V(px - 0.18, 2.18 + (i % 2) * 0.14, -4.91), V(px + 0.18, 2.58 + (i % 2) * 0.14, -4.89)),
      paperMat
    );
    b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 8).rotateX(Math.PI / 2).translate(px, 2.55 + (i % 2) * 0.14, -4.88), brassMat);
  }
  for (let i = 0; i < 3; i++) {
    b.add(
      boxGeo(V(-1.3 + i * 0.55, 2.4, -4.895), V(-0.85 + i * 0.55, 2.415, -4.885)),
      lam("cf_string", () => ({ color: "#a83b32" }))
    );
  }

  // barred high window (cool fill motivation), left wall
  b.add(boxGeo(V(-5.99, 2.5, -1.6), V(-5.88, 3.5, 0.8)), darkSteelMat);
  const windowGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.86),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.62, 0.78, 0.95) })
  );
  windowGlow.position.set(-5.86, 3.0, -0.4);
  windowGlow.rotation.y = Math.PI / 2;
  markNoInk(windowGlow);
  root.add(windowGlow);
  for (let i = -2; i <= 2; i++) {
    b.add(boxGeo(V(-5.87, 2.52, i * 0.42 - 0.4 + 0.1), V(-5.8, 3.48, i * 0.42 - 0.32 + 0.1)), darkSteelMat);
  }

  // -----------------------------------------------------------------------
  // Vault door (back wall, x = 1.9)
  // -----------------------------------------------------------------------
  const vaultHinge = new THREE.Group();
  vaultHinge.position.set(0.95, 0, -4.86);
  root.add(vaultHinge);

  const vaultDoor = new THREE.Group();
  vaultDoor.position.set(0.95, 1.35, 0);
  vaultHinge.add(vaultDoor);

  const doorBody = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.34, 32), steelMat);
  doorBody.rotation.x = Math.PI / 2;
  doorBody.castShadow = true;
  doorBody.receiveShadow = true;
  vaultDoor.add(doorBody);

  const doorRim = new THREE.Mesh(new THREE.TorusGeometry(1.03, 0.09, 10, 32), darkSteelMat);
  doorRim.position.z = 0.16;
  vaultDoor.add(doorRim);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 8), steelMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0.2);
    vaultDoor.add(bolt);
  }

  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 8, 24), brassMat);
  wheel.position.z = 0.3;
  vaultDoor.add(wheel);
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.66, 8), brassMat);
    spoke.rotation.z = (i / 4) * Math.PI;
    spoke.position.z = 0.3;
    vaultDoor.add(spoke);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 12), brassMat);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 0.34;
  vaultDoor.add(hub);

  // vault frame + warning label
  b.add(boxGeo(V(0.86, 0.2, -4.98), V(2.94, 0.34, -4.8)), darkSteelMat);
  b.add(boxGeo(V(0.86, 2.5, -4.98), V(2.94, 2.62, -4.8)), darkSteelMat);
  b.add(
    boxGeo(V(1.55, 2.68, -4.97), V(2.25, 2.94, -4.9)),
    lam("cf_vaultLabel", () => ({ map: labelTex("cf_vaultLabel", "VAULT 012", "#f0e5cc", "#7a2a24") }))
  );

  // -----------------------------------------------------------------------
  // Evidence shelving (right wall) with cash bricks
  // -----------------------------------------------------------------------
  for (let s = 0; s < 3; s++) {
    const sy = 0.5 + s * 0.85;
    b.add(boxGeo(V(4.5, sy, -4.6), V(5.8, sy + 0.07, 3.6)), darkSteelMat);
    for (let i = 0; i < 8; i++) {
      const z = -3.9 + i * 0.95;
      b.add(boxGeo(V(4.75, sy + 0.07, z), V(5.55, sy + 0.4, z + 0.62)), brickMat);
    }
  }
  for (const z of [-4.4, 3.4]) {
    b.add(boxGeo(V(4.55, 0, z), V(4.75, 3.2, z + 0.12)), darkSteelMat);
  }

  // evidence tags hanging on shelf edge
  for (let i = 0; i < 4; i++) {
    b.add(
      quad(V(4.45, -0.16, 0), V(4.45, 0.16, 0), V(4.45, 0.16, 0.4), V(4.45, -0.16, 0.4)),
      tagMat,
      new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(4.45, 1.3 + i * 0.6, -2.4 + i * 1.2)
    );
  }

  // -----------------------------------------------------------------------
  // Inspection desk (centre-left)
  // -----------------------------------------------------------------------
  const deskX = -0.4;
  const deskZ = 0.25;
  b.add(boxGeo(V(deskX - 1.25, 0.92, deskZ - 0.62), V(deskX + 1.25, 1.0, deskZ + 0.62)), deskTopMat);
  b.add(boxGeo(V(deskX - 1.2, 0.2, deskZ - 0.58), V(deskX + 1.2, 0.9, deskZ - 0.05)), deskMat);
  b.add(boxGeo(V(deskX - 1.2, 0.2, deskZ + 0.05), V(deskX + 1.2, 0.9, deskZ + 0.58)), deskMat);
  for (const lx of [-1.15, 1.15]) {
    for (const lz of [-0.55, 0.55]) {
      b.add(boxGeo(V(deskX + lx - 0.06, 0, deskZ + lz - 0.06), V(deskX + lx + 0.06, 0.92, deskZ + lz + 0.06)), beamMat);
    }
  }
  // drawer handles
  for (const dz of [-0.4, 0.4]) {
    b.add(boxGeo(V(deskX - 0.16, 0.62, deskZ + dz - 0.02), V(deskX + 0.16, 0.66, deskZ + dz + 0.02)), brassMat);
  }

  // felt inspection pad, two identical notes, tickets, folder
  b.add(boxGeo(V(deskX - 0.42, 1.0, deskZ - 0.3), V(deskX + 0.42, 1.015, deskZ + 0.24)), feltMat);
  b.add(
    quad(V(-0.17, -0.075, 0), V(0.17, -0.075, 0), V(0.17, 0.075, 0), V(-0.17, 0.075, 0)),
    billMat,
    new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(deskX - 0.2, 1.022, deskZ - 0.08)
  );
  const heroBill = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.15), billMat);
  heroBill.rotation.x = -Math.PI / 2;
  heroBill.position.set(deskX + 0.16, 1.022, deskZ - 0.16);
  heroBill.castShadow = true;
  root.add(heroBill);

  b.add(
    quad(V(-0.2, -0.09, 0), V(0.2, -0.09, 0), V(0.2, 0.09, 0), V(-0.2, 0.09, 0)),
    ticketAMat,
    new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(deskX - 0.35, 1.024, deskZ + 0.12)
  );
  b.add(
    quad(V(-0.2, -0.09, 0), V(0.2, -0.09, 0), V(0.2, 0.09, 0), V(-0.2, 0.09, 0)),
    ticketBMat,
    new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(deskX - 0.35, 1.03, deskZ + 0.31)
  );
  b.add(boxGeo(V(deskX + 0.55, 1.0, deskZ - 0.35), V(deskX + 1.05, 1.05, deskZ - 0.05)), manilaMat);
  b.add(
    quad(V(-0.18, -0.07, 0), V(0.18, -0.07, 0), V(0.18, 0.07, 0), V(-0.18, 0.07, 0)),
    lam("cf_denverFile", () => ({ map: labelTex("cf_denverFile", "DENVER VAULT", "#e8d8ac", "#4a3424") })),
    new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(deskX + 0.8, 1.055, deskZ - 0.2)
  );

  // phone (hook + bookend) and wallet (final tracer)
  const phone = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.26), darkSteelMat);
  phone.position.set(deskX + 0.02, 1.012, deskZ + 0.5);
  phone.rotation.y = -0.18;
  phone.castShadow = true;
  root.add(phone);
  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.115, 0.225),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.5, 1.8) })
  );
  phoneScreen.rotation.x = -Math.PI / 2;
  phoneScreen.rotation.z = -0.18;
  phoneScreen.position.set(deskX + 0.02, 1.023, deskZ + 0.5);
  markNoInk(phoneScreen);
  root.add(phoneScreen);

  const wallet = new THREE.Group();
  const walletBody = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.035, 0.17), lam("cf_wallet", () => ({ color: "#5b3a24" })));
  walletBody.castShadow = true;
  wallet.add(walletBody);
  for (let i = 0; i < 3; i++) {
    const note = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.13), billMat);
    note.rotation.x = -Math.PI / 2;
    note.rotation.z = (i - 1) * 0.12;
    note.position.set(0, 0.022 + i * 0.003, 0);
    wallet.add(note);
  }
  wallet.position.set(deskX + 0.9, 1.02, deskZ + 0.55);
  wallet.rotation.y = 0.2;
  root.add(wallet);

  // loupe
  const loupeRim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 8, 20), brassMat);
  loupeRim.rotation.x = -Math.PI / 2;
  loupeRim.position.set(deskX + 0.92, 1.045, deskZ + 0.32);
  root.add(loupeRim);
  const loupeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.18, 8), darkSteelMat);
  loupeHandle.rotation.z = Math.PI / 2;
  loupeHandle.position.set(deskX + 1.08, 1.04, deskZ + 0.32);
  root.add(loupeHandle);

  // small badge tray (kept low so it never crosses a face)
  b.add(boxGeo(V(deskX + 0.72, 1.0, deskZ + 0.36), V(deskX + 0.92, 1.06, deskZ + 0.54)), brassMat);

  // banker's lamp at the front-right corner
  b.add(new THREE.CylinderGeometry(0.12, 0.15, 0.05, 18).translate(deskX + 1.02, 1.03, deskZ + 0.5), brassMat);
  b.add(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8).translate(deskX + 1.02, 1.2, deskZ + 0.5), brassMat);
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.09, 0.14, 20, 1, true),
    new THREE.MeshPhongMaterial({
      color: "#2f6b45",
      specular: "#bff3cf",
      shininess: 70,
      emissive: new THREE.Color("#173a24"),
      emissiveIntensity: 1,
      side: THREE.DoubleSide,
    })
  );
  lampShade.position.set(deskX + 1.02, 1.38, deskZ + 0.5);
  root.add(lampShade);
  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 12, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 0.9) })
  );
  lampBulb.position.set(deskX + 1.02, 1.32, deskZ + 0.5);
  markNoInk(lampBulb);
  root.add(lampBulb);

  // -----------------------------------------------------------------------
  // Hand-crank printing press (left corner)
  // -----------------------------------------------------------------------
  const pressX = -4.4;
  const pressZ = -1.4;
  b.add(boxGeo(V(pressX - 0.9, 0, pressZ - 0.7), V(pressX + 0.9, 0.22, pressZ + 0.7)), darkSteelMat);
  for (const sx of [-0.78, 0.78]) {
    b.add(boxGeo(V(pressX + sx - 0.1, 0.22, pressZ - 0.55), V(pressX + sx + 0.1, 2.0, pressZ + 0.55)), darkSteelMat);
  }
  b.add(boxGeo(V(pressX - 0.9, 1.85, pressZ - 0.55), V(pressX + 0.9, 2.05, pressZ + 0.55)), steelMat);
  b.add(boxGeo(V(pressX - 0.75, 0.72, pressZ - 0.5), V(pressX + 0.75, 0.82, pressZ + 0.5)), steelMat);
  b.add(new THREE.CylinderGeometry(0.16, 0.16, 1.1, 14).rotateZ(Math.PI / 2).translate(pressX, 1.25, pressZ + 0.1), darkSteelMat);
  b.add(new THREE.CylinderGeometry(0.13, 0.13, 1.15, 14).rotateZ(Math.PI / 2).translate(pressX, 1.62, pressZ + 0.1), brassMat);

  const flyWheel = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.07, 10, 30), darkSteelMat);
  flyWheel.position.set(pressX + 1.05, 1.25, pressZ + 0.1);
  root.add(flyWheel);
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 8), darkSteelMat);
    spoke.position.set(pressX + 1.05, 1.25, pressZ + 0.1);
    spoke.rotation.z = (i / 4) * Math.PI;
    root.add(spoke);
  }
  const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 8), brassMat);
  crank.rotation.x = Math.PI / 2;
  crank.position.set(pressX + 1.05, 1.25, pressZ + 0.8);
  root.add(crank);

  // paper stack on the tray
  const paperStack = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.012, 0.34), paperMat);
    sheet.position.set(pressX + 0.05, 0.85 + i * 0.014, pressZ + 0.5);
    sheet.castShadow = true;
    sheet.receiveShadow = true;
    paperStack.add(sheet);
  }
  root.add(paperStack);

  // printed bill pile
  const printPile = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const note = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.15), billMat);
    note.rotation.x = -Math.PI / 2;
    note.rotation.z = (i % 3) * 0.06;
    note.position.set(pressX - 0.45 + (i % 2) * 0.03, 0.23 + i * 0.004, pressZ + 0.35 + i * 0.01);
    printPile.add(note);
  }
  root.add(printPile);

  // press label
  b.add(
    quad(V(-0.34, -0.11, 0), V(0.34, -0.11, 0), V(0.34, 0.11, 0), V(-0.34, 0.11, 0)),
    lam("cf_pressLabel", () => ({ map: labelTex("cf_pressLabel", "PRESS · MINT 1914", "#2d333c", "#d9b25a") })),
    new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(pressX - 0.92, 1.55, pressZ + 0.1)
  );

  // -----------------------------------------------------------------------
  // Time-skip evidence bag + stamp (desk right)
  // -----------------------------------------------------------------------
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.4), new THREE.MeshLambertMaterial({ color: "#cfc3a4" }));
  bag.position.set(deskX + 0.35, 1.04, deskZ + 0.6);
  bag.castShadow = true;
  bag.receiveShadow = true;
  root.add(bag);

  const stampTextMat = new THREE.MeshBasicMaterial({
    map: stampTex(),
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const stampMark = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.19), stampTextMat);
  stampMark.rotation.x = -Math.PI / 2;
  stampMark.position.set(deskX + 0.35, 1.075, deskZ + 0.6);
  markNoInk(stampMark);
  root.add(stampMark);

  const stampGroup = new THREE.Group();
  stampGroup.position.set(deskX + 0.35, 1.46, deskZ + 0.6);
  const stampHead = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.2), darkSteelMat);
  stampHead.position.y = -0.32;
  const stampHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.26, 10), beamMat);
  stampHandle.position.y = -0.15;
  stampGroup.add(stampHead, stampHandle);
  root.add(stampGroup);

  // -----------------------------------------------------------------------
  // Foreground cart for bokeh framing
  // -----------------------------------------------------------------------
  const cart = new THREE.Group();
  const cartTop = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.7), darkSteelMat);
  cartTop.position.y = 0.9;
  cart.add(cartTop);
  for (const sx of [-0.65, 0.65]) {
    for (const sz of [-0.28, 0.28]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8), darkSteelMat);
      leg.position.set(sx, 0.45, sz);
      cart.add(leg);
    }
  }
  cart.position.set(2.4, 0, 2.9);
  cart.rotation.y = -0.22;
  cart.traverse((o) => {
    o.castShadow = true;
    o.receiveShadow = true;
  });
  root.add(cart);

  const shelfProp = kitClone(kit, "plant_bushDetailed", 0.55);
  if (shelfProp) {
    shelfProp.position.set(5.2, 3.1, 1.2);
    shelfProp.rotation.y = 0.8;
    root.add(shelfProp);
  }

  b.build(root);

  // -----------------------------------------------------------------------
  // Practicals
  // -----------------------------------------------------------------------
  const deskLamp = rig.addPracticalLight(root, {
    position: [deskX + 1.02, 1.42, deskZ + 0.5],
    color: "#ffc36a",
    intensity: 7,
    distance: 7,
    decay: 1.5,
    cone: { radius: 0.7, height: 1.6, opacity: 0.1 },
    groundPool: { radius: 1.6, opacity: 0.28, y: 1.0 },
    bulbRadius: 0.06,
  });
  const pressLamp = rig.addPracticalLight(root, {
    position: [pressX + 0.2, 2.5, pressZ + 1.3],
    color: "#ffd79a",
    intensity: 4.2,
    distance: 6,
    decay: 1.6,
    cone: { radius: 1.0, height: 2.4, opacity: 0.08 },
    bulbRadius: 0.05,
  });
  const vaultGlow = rig.addPracticalLight(root, {
    position: [1.9, 1.5, -3.9],
    color: "#9fc4ef",
    intensity: 1.6,
    distance: 4,
    decay: 1.8,
    groundPool: { radius: 1.2, opacity: 0.18, y: 0.01 },
  });

  function update(p: CounterfeitUpdateParams) {
    // press motion
    flyWheel.rotation.z = -p.pressWheel;
    paperStack.visible = p.paperCount > 0.02;
    printPile.visible = p.paperCount > 0.35;

    // hero bill lifts / rotates toward camera
    heroBill.position.y = 1.022 + p.billLift * 0.22;
    heroBill.rotation.z = p.billLift * Math.PI;
    heroBill.rotation.x = -Math.PI / 2 + p.billLift * 0.25;

    // lamp
    lampBulb.visible = p.lampGlow > 0.05;
    (lampShade.material as THREE.MeshPhongMaterial).emissiveIntensity = 0.4 + p.lampGlow * 2.2;
    deskLamp.setIntensity(0.15 + p.lampGlow * 0.85, 0.04);
    pressLamp.setIntensity(0.2 + (1 - p.nightBlend) * 0.8, 0.02);

    // vault
    vaultHinge.rotation.y = p.vaultOpen * -1.75;
    vaultGlow.setIntensity(0.4 + p.vaultOpen * 1.4 + p.nightBlend * 0.3, 0.03);

    // time-skip stamp
    stampGroup.position.y = 1.46 - p.stampPress * 0.06;
    stampTextMat.opacity = Math.max(0, (p.stampPress - 0.82) / 0.18);

    // window dims at night
    (windowGlow.material as THREE.MeshBasicMaterial).color.setRGB(
      0.62 - 0.5 * p.nightBlend,
      0.78 - 0.62 * p.nightBlend,
      0.95 - 0.7 * p.nightBlend
    );

    // subtle idling press vibration
    printPile.rotation.y = Math.sin(p.timeSec * 0.8) * 0.02;
  }

  return { root, rig, update };
}
