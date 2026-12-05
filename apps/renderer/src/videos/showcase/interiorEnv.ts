import * as THREE from "three";
import {
  Batch,
  V,
  boxGeo,
  lam,
  kitClone,
  twoTone,
  ctex,
  planksHD,
  beamHD,
  NOINK,
  StudioLightingRig,
  type Kit,
} from "../../studio";

const rugTex = () =>
  ctex("interiorRug", 512, 512, (g) => {
    g.fillStyle = "#8c3d35";
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "#dfb36c";
    g.lineWidth = 18;
    g.strokeRect(24, 24, 464, 464);
    g.strokeStyle = "#3a4d63";
    g.lineWidth = 8;
    g.strokeRect(48, 48, 416, 416);
    g.fillStyle = "#e8d6b3";
    g.beginPath();
    g.moveTo(256, 120);
    g.lineTo(392, 256);
    g.lineTo(256, 392);
    g.lineTo(120, 256);
    g.closePath();
    g.fill();
  });

const paintingTex = (accent: string) =>
  ctex("interiorPainting_" + accent, 256, 192, (g) => {
    g.fillStyle = "#d9e6f2";
    g.fillRect(0, 0, 256, 192);
    g.fillStyle = accent;
    g.beginPath();
    g.arc(170, 62, 24, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#5c8c54";
    g.beginPath();
    g.moveTo(0, 192);
    g.lineTo(90, 108);
    g.lineTo(180, 148);
    g.lineTo(256, 98);
    g.lineTo(256, 192);
    g.closePath();
    g.fill();
  });

export interface InteriorStudyHandle {
  root: THREE.Group;
  rig: StudioLightingRig;
}

/**
 * Interior Showcase Environment: Cozy Stylized Study & Workshop Room.
 */
export function createInteriorStudy(kit: Kit): InteriorStudyHandle {
  const root = new THREE.Group();
  root.name = "showcase-interior-study";

  const rig = new StudioLightingRig(root, {
    enableSky: false,
    enableClouds: false,
    shadowMapSize: 4096,
    minFrustum: 6,
    maxFrustum: 18,
  });

  const b = new Batch();
  const floorMat = lam("inFloor", () => ({ map: planksHD() }));
  const beamMat = lam("inBeam", () => ({ map: beamHD() }));
  const plasterMat = twoTone(new THREE.MeshLambertMaterial({ color: "#efe4cf" }));
  const wainscotMat = twoTone(new THREE.MeshLambertMaterial({ color: "#6e4b34" }));
  const darkWoodMat = twoTone(new THREE.MeshLambertMaterial({ color: "#543825" }));
  const rugMat = lam("inRug", () => ({ map: rugTex() }));
  const brassMat = twoTone(new THREE.MeshPhongMaterial({ color: "#d8a84e", specular: "#fff4d2", shininess: 70 }), 0.2);
  const fabricMat = twoTone(new THREE.MeshLambertMaterial({ color: "#3d6a62" }));
  const paperMat = twoTone(new THREE.MeshLambertMaterial({ color: "#faf6ec" }));
  const ceramicMat = twoTone(new THREE.MeshPhongMaterial({ color: "#f8f4ea", specular: "#ffffff", shininess: 65 }), 0.2);
  const terraMat = twoTone(new THREE.MeshLambertMaterial({ color: "#b86448" }));

  // Floor + Rug + Walls + Wainscoting + Ceiling Beams
  b.add(boxGeo(V(-5.5, -0.1, -4.5), V(5.5, 0, 5.5), 2), floorMat);
  b.add(boxGeo(V(-2.2, 0.005, -2.5), V(2.2, 0.025, 1.4)), rugMat);
  b.add(boxGeo(V(-5.5, 0, -4.6), V(5.5, 4.2, -4.4)), plasterMat);
  b.add(boxGeo(V(-5.6, 0, -4.5), V(-5.4, 4.2, 5.5)), plasterMat);
  b.add(boxGeo(V(5.4, 0, -4.5), V(5.6, 4.2, 5.5)), plasterMat);
  b.add(boxGeo(V(-5.5, 4.15, -4.5), V(5.5, 4.35, 5.5)), plasterMat);

  // Wainscoting & timber ceiling beams
  b.add(boxGeo(V(-5.4, 0, -4.42), V(5.4, 1.05, -4.34)), wainscotMat);
  b.add(boxGeo(V(-5.42, 0, -4.4), V(-5.34, 1.05, 5.4)), wainscotMat);
  for (const bx of [-3.2, 0, 3.2]) {
    b.add(boxGeo(V(bx - 0.14, 3.92, -4.4), V(bx + 0.14, 4.18, 5.4), 2), beamMat);
  }

  // Mullioned Window Frame on Back Wall (x = 1.6)
  b.add(boxGeo(V(0.45, 1.25, -4.42), V(2.75, 1.38, -4.22)), darkWoodMat);
  b.add(boxGeo(V(0.45, 3.15, -4.42), V(2.75, 3.28, -4.22)), darkWoodMat);
  for (const wx of [0.5, 1.6, 2.7]) {
    b.add(boxGeo(V(wx - 0.06, 1.35, -4.4), V(wx + 0.06, 3.18, -4.26)), darkWoodMat);
  }
  b.add(boxGeo(V(0.5, 2.22, -4.4), V(2.7, 2.3, -4.28)), darkWoodMat);

  // Tall Bookshelf on Left-Back Wall (x = -2.35, z = -3.95)
  b.add(boxGeo(V(-3.4, 0, -4.35), V(-1.3, 3.1, -3.75)), darkWoodMat);
  const bookCols = ["#b84a3c", "#3b6b8c", "#4b8256", "#d49a3a", "#6e4e7c", "#c97448"];
  for (let sh = 0; sh < 4; sh++) {
    const sy = 0.52 + sh * 0.66;
    b.add(boxGeo(V(-3.32, sy - 0.04, -4.3), V(-1.38, sy, -3.72)), beamMat);
    for (let k = 0; k < 11; k++) {
      const bx = -3.2 + k * 0.165;
      const bh = 0.28 + ((k * 7 + sh * 3) % 5) * 0.04;
      const bm = lam("inBook_" + ((k + sh) % bookCols.length), () => ({ color: bookCols[(k + sh) % bookCols.length] }));
      b.add(boxGeo(V(bx, sy, -4.18), V(bx + 0.13, sy + bh, -3.78)), bm);
    }
  }

  // Framed Wall Painting above Armchair
  b.add(boxGeo(V(3.15, 1.85, -4.42), V(4.45, 2.85, -4.34)), darkWoodMat);
  b.add(boxGeo(V(3.25, 1.95, -4.35), V(4.35, 2.75, -4.31)), lam("inArt", () => ({ map: paintingTex("#e89a4a") })));

  // Hero Study Desk (centered at x = 0.0, z = -1.15)
  b.add(boxGeo(V(-1.15, 0.72, -1.65), V(1.15, 0.8, -0.65), 2), beamMat);
  for (const lx of [-1.02, 1.02]) {
    for (const lz of [-1.55, -0.75]) {
      b.add(boxGeo(V(lx - 0.05, 0, lz - 0.05), V(lx + 0.05, 0.72, lz + 0.05)), darkWoodMat);
    }
  }
  // Desk Chair behind desk
  b.add(boxGeo(V(-0.32, 0.44, -2.05), V(0.32, 0.5, -1.48)), fabricMat);
  b.add(boxGeo(V(-0.32, 0.5, -2.08), V(0.32, 1.06, -1.98)), fabricMat);
  for (const cx of [-0.26, 0.26]) {
    for (const cz of [-2.0, -1.54]) {
      b.add(boxGeo(V(cx - 0.03, 0, cz - 0.03), V(cx + 0.03, 0.44, cz + 0.03)), darkWoodMat);
    }
  }

  // Objects on Desk: Open Papers/Folder, Monitor/Laptop, Coffee Mug, Brass Desk Lamp
  b.add(boxGeo(V(-0.28, 0.8, -1.05), V(0.18, 0.82, -0.75)), paperMat);
  b.add(boxGeo(V(-0.85, 0.8, -1.48), V(-0.35, 0.84, -1.15)), darkWoodMat);
  b.add(boxGeo(V(-0.83, 0.84, -1.46), V(-0.37, 1.22, -1.42)), darkWoodMat);
  b.add(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 12).translate(0.38, 0.855, -0.92), ceramicMat);
  b.add(new THREE.CylinderGeometry(0.12, 0.14, 0.035, 14).translate(0.75, 0.818, -1.32), brassMat);
  b.add(new THREE.CylinderGeometry(0.022, 0.025, 0.38, 10).translate(0.75, 1.01, -1.32), brassMat);

  // Cozy Armchair on the right (x = 2.15, z = -1.65)
  b.add(boxGeo(V(1.65, 0, -2.1), V(2.65, 0.44, -1.2)), fabricMat);
  b.add(boxGeo(V(1.65, 0.44, -2.15), V(2.65, 1.05, -1.9)), fabricMat);
  b.add(boxGeo(V(1.55, 0.35, -2.1), V(1.72, 0.68, -1.2)), fabricMat);
  b.add(boxGeo(V(2.58, 0.35, -2.1), V(2.75, 0.68, -1.2)), fabricMat);

  // Terracotta planter pots (one background right, one near-camera foreground left)
  b.add(new THREE.CylinderGeometry(0.24, 0.18, 0.38, 14).translate(2.5, 0.19, -3.25), terraMat);
  b.add(new THREE.CylinderGeometry(0.22, 0.16, 0.34, 14).translate(-1.25, 0.17, 2.05), terraMat);

  b.build(root);

  // Window Daylight Backdrop + Desk Lamp Shade Glow (NOINK)
  const winPane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 1.75),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 1.6, 1.85) })
  );
  winPane.position.set(1.6, 2.25, -4.38);
  winPane.layers.set(NOINK);
  root.add(winPane);

  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.22, 16),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.6, 0.95) })
  );
  lampShade.position.set(0.75, 1.24, -1.32);
  lampShade.layers.set(NOINK);
  root.add(lampShade);

  const deskLight = new THREE.PointLight("#ffd699", 2.8, 7, 1.5);
  deskLight.position.set(0.75, 1.35, -1.15);
  root.add(deskLight);

  // Indoor plants inside the terracotta pots
  const backPlant = kitClone(kit, "plant_bush", 0.72);
  if (backPlant) {
    backPlant.position.set(2.5, 0.34, -3.25);
    root.add(backPlant);
  }
  const fgPlant = kitClone(kit, "plant_bushDetailed", 0.75);
  if (fgPlant) {
    fgPlant.position.set(-1.25, 0.3, 2.05);
    root.add(fgPlant);
  }

  return { root, rig };
}
