import * as THREE from "three";
import {
  Batch,
  V,
  boxGeo,
  lam,
  twoTone,
  ctex,
  planksHD,
  beamHD,
  brick,
  NOINK,
  StudioLightingRig,
  DustMotes,
  type Kit,
} from "../../studio";

const cafeArtTex = (accent: string, bg: string) =>
  ctex("cafeArt_" + accent, 256, 192, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 192);
    g.fillStyle = accent;
    g.beginPath();
    g.arc(128, 88, 38, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#2b1d19";
    g.fillRect(92, 134, 72, 10);
  });

const chairMesh = (
  woodMat: THREE.Material,
  cushionMat: THREE.Material
): THREE.Group => {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.06, 0.46),
    cushionMat
  );
  seat.position.set(0, 0.46, 0);
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);

  const back = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.52, 0.06),
    woodMat
  );
  back.position.set(0, 0.74, -0.2);
  back.castShadow = true;
  back.receiveShadow = true;
  g.add(back);

  const legGeo = new THREE.BoxGeometry(0.045, 0.44, 0.045);
  for (const lx of [-0.19, 0.19]) {
    for (const lz of [-0.19, 0.19]) {
      const leg = new THREE.Mesh(legGeo, woodMat);
      leg.position.set(lx, 0.22, lz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      g.add(leg);
    }
  }
  return g;
};

export interface NightCafeEnvHandle {
  root: THREE.Group;
  rig: StudioLightingRig;
  setCutleryRattle: (intensity: number, timeSec: number) => void;
  setTomChairSlide: (progress: number) => void;
  setDoorOpenAngle: (angleRad: number) => void;
  update: (timeSec: number) => void;
}

/**
 * Single-location dim evening café environment for "Ten Guys" (episode-017).
 * - Bob seated at (-0.54, 0, -0.58), Jack at (+0.54, 0, -0.58), Tom at (0, 0, +0.62)
 * - Hero table at (0, 0, 0) with mugs, cutlery rattle group, and foreground sugar jar for bokeh
 * - Exit doorway at (+2.85, 0, -2.2) for S25 whip-pan
 */
export function createNightCafeEnv(_kit: Kit): NightCafeEnvHandle {
  const root = new THREE.Group();
  root.name = "ten-guys-night-cafe";

  const rig = new StudioLightingRig(root, {
    enableSky: false,
    enableClouds: false,
    shadowMapSize: 4096,
    minFrustum: 4,
    maxFrustum: 14,
  });

  const b = new Batch();
  const floorMat = lam("cafeFloor", () => ({ map: planksHD(), color: "#5e4638" }));
  const beamMat = lam("cafeBeam", () => ({ map: beamHD(), color: "#4d3526" }));
  const brickMat = lam("cafeBrick", () => ({ map: brick(), color: "#684239" }));
  const wallMat = twoTone(new THREE.MeshLambertMaterial({ color: "#3d3330" }));
  const wainscotMat = twoTone(new THREE.MeshLambertMaterial({ color: "#3a261d" }));
  const darkWoodMat = twoTone(new THREE.MeshLambertMaterial({ color: "#2d1d15" }));
  const tableTopMat = twoTone(new THREE.MeshLambertMaterial({ color: "#6c4732" }));
  const cushionMat = twoTone(new THREE.MeshLambertMaterial({ color: "#5f2c2c" }));
  const nightGlassMat = twoTone(
    new THREE.MeshPhongMaterial({
      color: "#162442",
      specular: "#5a7ab8",
      shininess: 65,
    }),
    0.25
  );
  const ceramicMat = twoTone(
    new THREE.MeshPhongMaterial({
      color: "#ede7da",
      specular: "#ffffff",
      shininess: 60,
    }),
    0.2
  );
  const sugarJarMat = twoTone(
    new THREE.MeshPhongMaterial({
      color: "#dbe8ee",
      specular: "#ffffff",
      shininess: 95,
    }),
    0.15
  );
  const silverMat = twoTone(
    new THREE.MeshPhongMaterial({
      color: "#cbd5e1",
      specular: "#ffffff",
      shininess: 85,
    }),
    0.2
  );
  const brassMat = twoTone(
    new THREE.MeshPhongMaterial({
      color: "#d4a44a",
      specular: "#fff3d1",
      shininess: 75,
    }),
    0.2
  );
  const coffeeMat = twoTone(new THREE.MeshLambertMaterial({ color: "#2b1911" }));

  // Room shell: Floor, Back/Side Walls (split around exit doorway at x = 2.22..3.48), Ceiling, Wainscoting, Ceiling Beams
  b.add(boxGeo(V(-4.8, -0.1, -3.6), V(4.8, 0, 4.2), 2), floorMat);
  b.add(boxGeo(V(-4.8, 0, -3.7), V(2.22, 3.8, -3.5)), brickMat);
  b.add(boxGeo(V(3.48, 0, -3.7), V(4.8, 3.8, -3.5)), brickMat);
  b.add(boxGeo(V(2.22, 2.38, -3.7), V(3.48, 3.8, -3.5)), brickMat);
  b.add(boxGeo(V(-4.9, 0, -3.6), V(-4.7, 3.8, 4.2)), wallMat);
  b.add(boxGeo(V(4.7, 0, -3.6), V(4.9, 3.8, 4.2)), wallMat);
  b.add(boxGeo(V(-4.8, 3.7, -3.6), V(4.8, 3.9, 4.2)), wallMat);

  b.add(boxGeo(V(-4.7, 0, -3.52), V(2.22, 0.95, -3.44)), wainscotMat);
  b.add(boxGeo(V(3.48, 0, -3.52), V(4.7, 0.95, -3.44)), wainscotMat);
  b.add(boxGeo(V(-4.72, 0, -3.5), V(-4.64, 0.95, 4.1)), wainscotMat);
  b.add(boxGeo(V(4.64, 0, -3.5), V(4.72, 0.95, 4.1)), wainscotMat);

  for (const bx of [-2.4, 0, 2.4]) {
    b.add(boxGeo(V(bx - 0.12, 3.5, -3.5), V(bx + 0.12, 3.72, 4.1), 2), beamMat);
  }

  // Night Window on Back-Left Wall
  b.add(boxGeo(V(-3.4, 1.25, -3.52), V(-1.4, 2.95, -3.38)), darkWoodMat);
  b.add(boxGeo(V(-3.26, 1.38, -3.48), V(-1.54, 2.82, -3.42)), nightGlassMat);
  b.add(boxGeo(V(-2.44, 1.38, -3.44), V(-2.36, 2.82, -3.36)), darkWoodMat);
  b.add(boxGeo(V(-3.26, 2.06, -3.44), V(-1.54, 2.14, -3.36)), darkWoodMat);

  // Framed Café Art on Back-Center Wall (behind Bob & Jack)
  b.add(boxGeo(V(-0.65, 1.58, -3.52), V(0.65, 2.52, -3.44)), darkWoodMat);
  b.add(
    boxGeo(V(-0.56, 1.66, -3.46), V(0.56, 2.44, -3.41)),
    lam("cafeArtFrame", () => ({ map: cafeArtTex("#d97736", "#efe1c8") }))
  );

  // Exit Doorway Frame on Right-Back Wall (opening x = 2.34..3.36, y = 0..2.32)
  b.add(boxGeo(V(2.2, 0, -3.55), V(2.34, 2.45, -3.35)), darkWoodMat);
  b.add(boxGeo(V(3.36, 0, -3.55), V(3.5, 2.45, -3.35)), darkWoodMat);
  b.add(boxGeo(V(2.2, 2.32, -3.55), V(3.5, 2.45, -3.35)), darkWoodMat);

  // Dark night exterior backing behind doorway
  const nightExterior = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 3.6),
    new THREE.MeshBasicMaterial({ color: "#0c1428" })
  );
  nightExterior.position.set(2.85, 1.8, -4.6);
  nightExterior.layers.set(NOINK);
  root.add(nightExterior);

  // Hinged 3D Door Pivot at left jamb (2.34, 0, -3.42) swinging outward into -Z
  const doorPivot = new THREE.Group();
  doorPivot.position.set(2.34, 0, -3.42);
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.30, 0.06), wainscotMat);
  doorLeaf.position.set(0.51, 1.15, 0);
  doorLeaf.castShadow = true;
  doorLeaf.receiveShadow = true;
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.82, 0.07), nightGlassMat);
  doorGlass.position.set(0.51, 1.65, 0.005);
  const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.09, 0.09), brassMat);
  doorHandle.position.set(0.88, 1.02, 0.03);
  doorPivot.add(doorLeaf, doorGlass, doorHandle);
  root.add(doorPivot);

  // Background Café Counter on Far Left
  b.add(boxGeo(V(-4.55, 0, -2.6), V(-3.75, 0.96, -0.4)), darkWoodMat);
  b.add(boxGeo(V(-4.6, 0.96, -2.65), V(-3.7, 1.02, -0.35)), tableTopMat);

  // Hero Café Table centered at (0, 0, 0)
  b.add(boxGeo(V(-0.78, 0.68, -0.46), V(0.78, 0.74, 0.46), 2), tableTopMat);
  // Central table pedestal + base
  b.add(
    new THREE.CylinderGeometry(0.08, 0.1, 0.68, 12).translate(0, 0.34, 0),
    darkWoodMat
  );
  b.add(boxGeo(V(-0.36, 0, -0.26), V(0.36, 0.04, 0.26)), darkWoodMat);

  // Static Bob & Jack Chairs
  const bobChair = chairMesh(darkWoodMat, cushionMat);
  bobChair.position.set(-0.54, 0, -0.62);
  root.add(bobChair);

  const jackChair = chairMesh(darkWoodMat, cushionMat);
  jackChair.position.set(0.54, 0, -0.62);
  root.add(jackChair);

  // Movable Tom Chair (slides back on S23 when Tom stands)
  const tomChairGroup = new THREE.Group();
  const tomChair = chairMesh(darkWoodMat, cushionMat);
  tomChair.rotation.y = Math.PI;
  tomChairGroup.add(tomChair);
  tomChairGroup.position.set(0, 0, 0.64);
  root.add(tomChairGroup);

  // Coffee Mugs on Table (3 seats)
  const mugPositions: Array<[number, number]> = [
    [-0.44, -0.22],
    [0.44, -0.22],
    [0.0, 0.24],
  ];
  for (const [mx, mz] of mugPositions) {
    b.add(
      new THREE.CylinderGeometry(0.048, 0.042, 0.095, 12).translate(mx, 0.788, mz),
      ceramicMat
    );
    b.add(
      new THREE.CylinderGeometry(0.04, 0.04, 0.01, 10).translate(mx, 0.832, mz),
      coffeeMat
    );
  }

  // Foreground Sugar Jar for Close-up Bokeh (near front-right table edge)
  b.add(
    new THREE.CylinderGeometry(0.062, 0.068, 0.15, 14).translate(0.24, 0.815, 0.32),
    sugarJarMat
  );
  b.add(
    new THREE.CylinderGeometry(0.056, 0.064, 0.035, 12).translate(0.24, 0.895, 0.32),
    silverMat
  );

  // Cutlery & Small Plates Group (animated rattle on table slap)
  const cutleryGroup = new THREE.Group();
  const cutleryBasePositions: Array<{ mesh: THREE.Object3D; x: number; y: number; z: number; ry: number }> = [];
  for (const [px, pz, ry] of [
    [-0.28, -0.18, 0.1],
    [0.28, -0.18, -0.12],
    [-0.18, 0.22, 0.2],
  ] as const) {
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.09, 0.016, 16),
      ceramicMat
    );
    plate.position.set(px, 0.748, pz);
    plate.receiveShadow = true;
    b.add(plate.geometry.clone().translate(px, 0.748, pz), ceramicMat);

    const spoon = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.008, 0.14),
      silverMat
    );
    spoon.position.set(px + 0.13, 0.745, pz);
    spoon.rotation.y = ry;
    spoon.castShadow = true;
    cutleryGroup.add(spoon);
    cutleryBasePositions.push({ mesh: spoon, x: px + 0.13, y: 0.745, z: pz, ry });
  }
  root.add(cutleryGroup);

  // Overhead Pendant Lamp Shade + Cord
  b.add(
    new THREE.CylinderGeometry(0.012, 0.012, 1.85, 8).translate(0, 2.82, 0),
    darkWoodMat
  );
  b.add(
    new THREE.ConeGeometry(0.28, 0.22, 18, 1, true).translate(0, 1.94, 0),
    brassMat
  );
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.8, 1.0) });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), bulbMat);
  bulb.position.set(0, 1.88, 0);
  bulb.layers.set(NOINK);
  root.add(bulb);

  b.build(root);

  // Practical Light: warm overhead table pool only (no harsh doorway light)
  rig.addPracticalLight(root, {
    position: [0, 1.84, 0],
    color: "#ffbe73",
    intensity: 2.8,
    distance: 5.5,
    groundPool: { radius: 1.5, y: 0.745, opacity: 0.24 },
    cone: { height: 1.12, radius: 1.05, opacity: 0.07 },
  });

  const dust = new DustMotes(root, {
    center: [0, 1.35, 0],
    bounds: [2.8, 1.4, 2.4],
    count: 26,
    color: "#ffe3b8",
    size: 0.018,
    seed: 1707,
  });

  return {
    root,
    rig,
    setCutleryRattle(intensity: number, timeSec: number) {
      const amp = Math.max(0, Math.min(1, intensity));
      for (let i = 0; i < cutleryBasePositions.length; i++) {
        const item = cutleryBasePositions[i];
        const j = Math.sin(timeSec * 58 + i * 2.1);
        item.mesh.position.set(
          item.x + j * 0.008 * amp,
          item.y + Math.abs(j) * 0.018 * amp,
          item.z
        );
        item.mesh.rotation.z = j * 0.16 * amp;
        item.mesh.rotation.y = item.ry + j * 0.12 * amp;
      }
    },
    setTomChairSlide(progress: number) {
      const p = Math.max(0, Math.min(1, progress));
      tomChairGroup.position.set(0.08 * p, 0, 0.64 + 0.38 * p);
      tomChairGroup.rotation.y = 0.28 * p;
    },
    setDoorOpenAngle(angleRad: number) {
      doorPivot.rotation.y = angleRad;
    },
    update(timeSec: number) {
      dust.update(timeSec);
    },
  };
}
