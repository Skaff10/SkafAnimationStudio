import * as THREE from "three";
import {
  Batch,
  V,
  boxGeo,
  quad,
  tri,
  lam,
  prop,
  kitClone,
  twoTone,
  ctex,
  cobbleHD,
  stoneHD,
  grassHD,
  facadeHD,
  roofHD,
  planksHD,
  brick,
  rep,
  StudioLightingRig,
  type Kit,
} from "../../studio";

const SIDEWALK_Y = 0.14;

const bakeryAwningTex = () =>
  ctex("dayBakeryAwning", 512, 256, (g) => {
    const sw = 512 / 10;
    for (let i = 0; i < 10; i++) {
      g.fillStyle = i % 2 === 0 ? "#2f6a43" : "#f7efe0";
      g.fillRect(i * sw, 0, sw, 256);
    }
    g.fillStyle = "rgba(25, 45, 30, 0.18)";
    g.fillRect(0, 214, 512, 42);
  });

const bakerySignTex = () =>
  ctex("dayBakerySign", 1024, 192, (g) => {
    g.fillStyle = "#3a2518";
    g.fillRect(0, 0, 1024, 192);
    g.strokeStyle = "#e6b85c";
    g.lineWidth = 10;
    g.strokeRect(12, 12, 1000, 168);
    g.fillStyle = "#fdf4e3";
    g.font = "bold 82px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("PARK BAKERY", 512, 98);
  });

function addParkTownhouse(
  b: Batch,
  x: number,
  z: number,
  yaw: number,
  w: number,
  d: number,
  h: number,
  style: { wall: string; shutter: string; roof: string; timber?: boolean; brick?: boolean; key: string }
) {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  const hw = w / 2;
  const hd = d / 2;
  const rh = d * 0.42;
  const o = 0.35;

  const frontMat = lam(`dpF_${style.key}_${w}_${h}`, () => ({
    map: facadeHD(`dpF_${style.key}_${w}_${h}`, w, h, { ...style, door: true }),
  }));
  const sideMat = lam(`dpS_${style.key}_${h}`, () => ({
    map: facadeHD(`dpS_${style.key}_${h}`, 8, h, style),
  }));
  const gableMat = lam(`dpG_${style.wall}_${style.brick ? 1 : 0}`, () => ({
    color: style.brick ? "#c8643f" : style.wall,
  }));
  const roofMat = lam(`dpR_${style.roof}`, () => ({
    map: roofHD(style.roof, style.roof === "#7f8a9e"),
    side: THREE.DoubleSide,
  }));
  const trimMat = lam("dpTrim", () => ({ color: "#efe3c8" }));
  const plinthMat = lam("dpPlinth", () => ({ map: stoneHD("copeHD") }));

  b.add(quad(V(-hw, 0, hd), V(hw, 0, hd), V(hw, h, hd), V(-hw, h, hd)), frontMat, m);
  b.add(quad(V(hw, 0, -hd), V(-hw, 0, -hd), V(-hw, h, -hd), V(hw, h, -hd)), sideMat, m);
  b.add(quad(V(-hw, 0, -hd), V(-hw, 0, hd), V(-hw, h, hd), V(-hw, h, -hd)), sideMat, m);
  b.add(quad(V(hw, 0, hd), V(hw, 0, -hd), V(hw, h, -hd), V(hw, h, hd)), sideMat, m);
  b.add(tri(V(-hw, h, -hd), V(-hw, h, hd), V(-hw, h + rh, 0)), gableMat, m);
  b.add(tri(V(hw, h, hd), V(hw, h, -hd), V(hw, h + rh, 0)), gableMat, m);

  const ru = (w + 2 * o) / 4;
  const rv = Math.hypot(hd + o, rh) / 4;
  b.add(
    quad(V(-hw - o, h - 0.25, hd + o), V(hw + o, h - 0.25, hd + o), V(hw + o, h + rh, 0), V(-hw - o, h + rh, 0), ru, rv),
    roofMat,
    m
  );
  b.add(
    quad(V(hw + o, h - 0.25, -hd - o), V(-hw - o, h - 0.25, -hd - o), V(-hw - o, h + rh, 0), V(hw + o, h + rh, 0), ru, rv),
    roofMat,
    m
  );

  b.add(boxGeo(V(-hw - 0.08, -0.05, -hd - 0.08), V(hw + 0.08, 0.45, hd + 0.08), 2), plinthMat, m);
  b.add(boxGeo(V(-hw - 0.14, h - 0.5, hd), V(hw + 0.14, h - 0.24, hd + 0.18)), trimMat, m);

  const floors = Math.max(1, Math.floor(h / 2.8));
  const nWin = Math.max(1, Math.floor(w / 2.2));
  for (let fl = 0; fl < floors; fl++) {
    for (let i = 0; i < nWin; i++) {
      const px = -hw + ((i + 0.5) / nWin) * w;
      const yb = fl * 2.8 + 0.9;
      if (fl === 0 && i === Math.floor(nWin / 2)) {
        b.add(boxGeo(V(px - 0.8, 0, hd), V(px + 0.8, 0.2, hd + 0.48)), plinthMat, m);
        b.add(boxGeo(V(px - 0.76, 2.28, hd), V(px + 0.76, 2.42, hd + 0.34)), trimMat, m);
        continue;
      }
      b.add(boxGeo(V(px - 0.58, yb - 0.18, hd), V(px + 0.58, yb - 0.06, hd + 0.15)), trimMat, m);
      b.add(boxGeo(V(px - 0.54, yb + 1.32, hd), V(px + 0.54, yb + 1.42, hd + 0.1)), trimMat, m);
    }
  }

  const chx = hw * 0.42;
  const cz = -hd * 0.32;
  const top = h + rh + 1.0;
  b.add(
    boxGeo(V(chx - 0.42, h + rh * 0.3, cz - 0.42), V(chx + 0.42, top, cz + 0.42), 2),
    lam("dpChim", () => ({ map: rep(brick(), 1, 1) })),
    m
  );
  b.add(boxGeo(V(chx - 0.52, top, cz - 0.52), V(chx + 0.52, top + 0.16, cz + 0.52)), lam("dpChimCap", () => ({ color: "#9a8778" })), m);
}

export interface DaytimeParkHandle {
  root: THREE.Group;
  rig: StudioLightingRig;
}

/**
 * Daytime Showcase Environment: Sunlit Park Fountain Courtyard & Bakery Terrace.
 */
export function createDaytimePark(kit: Kit): DaytimeParkHandle {
  const root = new THREE.Group();
  root.name = "showcase-daytime-park";

  const rig = new StudioLightingRig(root, {
    enableSky: true,
    enableClouds: true,
    shadowMapSize: 4096,
  });

  const b = new Batch();
  const cobbleMat = lam("dpCobble", () => ({ map: cobbleHD() }));
  const stoneMat = lam("dpStone", () => ({ map: stoneHD("copeHD") }));
  const grassMat = lam("dpGrass", () => ({ map: grassHD() }));
  const plankMat = lam("dpPlank", () => ({ map: planksHD() }));
  const waterMat = twoTone(new THREE.MeshPhongMaterial({ color: "#2898b8", specular: "#e8fbff", shininess: 90 }), 0.2);

  // Courtyard cobble + raised terrace + park lawn
  b.add(quad(V(-60, 0, 14), V(60, 0, 14), V(60, 0, -90), V(-60, 0, -90), 15, 13), cobbleMat);
  b.add(boxGeo(V(-10, -0.1, -3.5), V(10, SIDEWALK_Y, 4.2), 2), stoneMat);
  b.add(quad(V(-60, 0.01, -4), V(-11, 0.01, -4), V(-11, 0.01, -90), V(-60, 0.01, -90), 12, 22), grassMat);
  b.add(quad(V(11, 0.01, -4), V(60, 0.01, -4), V(60, 0.01, -90), V(11, 0.01, -90), 12, 22), grassMat);

  // Central Tiered Stone Fountain (x = 0, z = -6.8)
  const fx = 0.0;
  const fz = -6.8;
  b.add(new THREE.CylinderGeometry(2.3, 2.45, 0.24, 28).translate(fx, 0.12, fz), stoneMat);
  b.add(new THREE.CylinderGeometry(1.95, 2.05, 0.56, 28).translate(fx, 0.42, fz), stoneMat);
  b.add(new THREE.CylinderGeometry(1.75, 1.75, 0.08, 28).translate(fx, 0.62, fz), waterMat);
  b.add(new THREE.CylinderGeometry(0.32, 0.42, 1.35, 18).translate(fx, 0.9, fz), stoneMat);
  b.add(new THREE.CylinderGeometry(0.85, 0.45, 0.22, 24).translate(fx, 1.56, fz), stoneMat);
  b.add(new THREE.CylinderGeometry(0.22, 0.26, 0.55, 14).translate(fx, 1.85, fz), stoneMat);

  // Parkside Bakery & Townhouses
  addParkTownhouse(b, 5.2, -12.5, -0.18, 8.8, 7.6, 8.4, {
    wall: "#ecdab2",
    shutter: "#2f6a43",
    roof: "#c9775a",
    timber: true,
    key: "bakery",
  });
  const awnMat = lam("dpAwning", () => ({ map: bakeryAwningTex(), side: THREE.DoubleSide }));
  const signMat = lam("dpSign", () => ({ map: bakerySignTex() }));
  const awnM = new THREE.Matrix4()
    .makeRotationY(-0.18)
    .setPosition(5.2, 2.9, -8.3)
    .multiply(new THREE.Matrix4().makeRotationX(0.32));
  b.add(boxGeo(V(-2.7, -0.06, -0.75), V(2.7, 0.06, 0.75)), awnMat, awnM);
  const signM = new THREE.Matrix4().makeRotationY(-0.18).setPosition(5.2, 3.6, -8.7);
  b.add(boxGeo(V(-2.5, -0.28, -0.06), V(2.5, 0.28, 0.06)), signMat, signM);

  addParkTownhouse(b, -6.4, -14.2, 0.28, 8.4, 7.4, 8.8, {
    wall: "#d8a95f",
    shutter: "#3f6fb5",
    roof: "#7f8a9e",
    brick: true,
    key: "leftShop",
  });
  addParkTownhouse(b, -5.8, -26.5, Math.PI / 2, 8.6, 7.2, 9.2, {
    wall: "#e2c49a",
    shutter: "#8c3b4a",
    roof: "#b8644f",
    key: "midL",
  });
  addParkTownhouse(b, 7.4, -24.5, -Math.PI / 2, 8.6, 7.4, 8.6, {
    wall: "#efdcb8",
    shutter: "#2f5f6a",
    roof: "#d27a62",
    timber: true,
    key: "midR",
  });
  addParkTownhouse(b, 0.4, -36.5, 0, 10.6, 7.8, 9.6, {
    wall: "#e3d2b8",
    shutter: "#2f6a43",
    roof: "#7f8a9e",
    brick: true,
    key: "farHall",
  });

  // Distant hills
  const hillGeo = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  b.add(hillGeo, lam("dpHillA", () => ({ color: "#78b257" })), new THREE.Matrix4().compose(V(-110, 0, -170), new THREE.Quaternion(), V(130, 38, 90)));
  b.add(hillGeo, lam("dpHillB", () => ({ color: "#6aa24e" })), new THREE.Matrix4().compose(V(95, 0, -190), new THREE.Quaternion(), V(150, 44, 100)));

  // Wooden park bench on terrace
  b.add(boxGeo(V(1.4, SIDEWALK_Y, -1.6), V(3.0, SIDEWALK_Y + 0.46, -1.15)), plankMat);

  // Kenney GLB & smooth cartoon foliage props
  prop(b, kit, "tree_oak", -7.8, 0, -6.5, 8.2, 0.4);
  prop(b, kit, "tree_detailed", 8.6, 0, -6.2, 8.4, 1.3);
  prop(b, kit, "tree-high-round", -3.8, 0, -19.5, 9.0, 0.2);
  prop(b, kit, "tree_oak", 5.2, 0, -31.5, 8.5, 2.0);
  prop(b, kit, "stall-green", 2.8, 0, -11.4, 2.5, -0.4);
  prop(b, kit, "stall-bench", 1.7, 0, -11.9, 0.85, -0.4);
  prop(b, kit, "lantern", -2.5, 0, -4.6, 2.9, 0);
  prop(b, kit, "lantern", 2.5, 0, -4.6, 2.9, 0);
  prop(b, kit, "hedge", -5.2, 0, -3.9, 1.1, 0);
  prop(b, kit, "plant_bushDetailed", 3.1, SIDEWALK_Y, -2.5, 1.0, 0.6);
  prop(b, kit, "flower_redA", -2.4, SIDEWALK_Y, -2.8, 0.38, 0.2);
  prop(b, kit, "flower_yellowA", -2.0, SIDEWALK_Y, -3.0, 0.36, 0.9);
  prop(b, kit, "flower_purpleA", 2.7, SIDEWALK_Y, -2.9, 0.38, 1.4);

  b.build(root);

  // Foreground framing bush (softly blurred by thin-lens DOF)
  const fgBush = kitClone(kit, "plant_bushDetailed", 1.1);
  if (fgBush) {
    fgBush.position.set(-1.45, SIDEWALK_Y, 2.35);
    fgBush.rotation.y = 0.55;
    root.add(fgBush);
  }

  return { root, rig };
}
