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
  facadeHD,
  roofHD,
  brick,
  rep,
  NOINK,
  StudioLightingRig,
  type Kit,
} from "../../studio";

const SIDEWALK_Y = 0.14;

const dinerSignTex = () =>
  ctex("nightDinerSign", 1024, 192, (g) => {
    g.fillStyle = "#161b2e";
    g.fillRect(0, 0, 1024, 192);
    g.strokeStyle = "#ffb84d";
    g.lineWidth = 10;
    g.strokeRect(14, 14, 996, 164);
    g.fillStyle = "#ffe8b3";
    g.font = "bold 80px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("NIGHT OWL DINER", 512, 98);
  });

function addNightTownhouse(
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

  const frontMat = lam(`ntF_${style.key}_${w}_${h}`, () => ({
    map: facadeHD(`ntF_${style.key}_${w}_${h}`, w, h, { ...style, door: true }),
  }));
  const sideMat = lam(`ntS_${style.key}_${h}`, () => ({
    map: facadeHD(`ntS_${style.key}_${h}`, 8, h, style),
  }));
  const gableMat = lam(`ntG_${style.wall}_${style.brick ? 1 : 0}`, () => ({
    color: style.brick ? "#b85c42" : style.wall,
  }));
  const roofMat = lam(`ntR_${style.roof}`, () => ({
    map: roofHD(style.roof, style.roof === "#6f7b92"),
    side: THREE.DoubleSide,
  }));
  const trimMat = lam("ntTrim", () => ({ color: "#dcd2be" }));
  const plinthMat = lam("ntPlinth", () => ({ map: stoneHD("wallHD") }));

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
    lam("ntChim", () => ({ map: rep(brick(), 1, 1) })),
    m
  );
  b.add(boxGeo(V(chx - 0.52, top, cz - 0.52), V(chx + 0.52, top + 0.16, cz + 0.52)), lam("ntChimCap", () => ({ color: "#88796c" })), m);
}

export interface NighttimeStreetHandle {
  root: THREE.Group;
  rig: StudioLightingRig;
}

/**
 * Nighttime Showcase Environment: Moonlit Cobblestone Alley & Warm 24-Hour Diner Front.
 */
export function createNighttimeStreet(kit: Kit): NighttimeStreetHandle {
  const root = new THREE.Group();
  root.name = "showcase-nighttime-street";

  const rig = new StudioLightingRig(root, {
    enableSky: true,
    enableClouds: true,
    shadowMapSize: 4096,
  });

  const b = new Batch();
  const cobbleMat = lam("ntCobble", () => ({ map: cobbleHD() }));
  const stoneMat = lam("ntStone", () => ({ map: stoneHD("wallHD") }));
  const ironMat = twoTone(new THREE.MeshPhongMaterial({ color: "#1e2430", specular: "#94a3b8", shininess: 50 }), 0.2);

  // Cobblestone alley + raised sidewalks
  b.add(quad(V(-40, 0, 14), V(40, 0, 14), V(40, 0, -90), V(-40, 0, -90), 10, 13), cobbleMat);
  b.add(boxGeo(V(-12, -0.1, -3.5), V(-2.2, SIDEWALK_Y, 5.0), 2), stoneMat);
  b.add(boxGeo(V(2.2, -0.1, -3.5), V(12, SIDEWALK_Y, 5.0), 2), stoneMat);
  b.add(boxGeo(V(-12, -0.1, -40), V(-2.8, SIDEWALK_Y, -3.5), 2), stoneMat);
  b.add(boxGeo(V(2.8, -0.1, -40), V(12, SIDEWALK_Y, -3.5), 2), stoneMat);

  // Flanking townhouses along the receding alley
  addNightTownhouse(b, -7.2, -6.5, Math.PI / 2, 8.6, 7.4, 8.6, {
    wall: "#c47a5c",
    shutter: "#2f5f6a",
    roof: "#6f7b92",
    brick: true,
    key: "diner",
  });
  addNightTownhouse(b, -7.2, -16.5, Math.PI / 2, 8.4, 7.2, 9.2, {
    wall: "#d4b68c",
    shutter: "#3f6fb5",
    roof: "#6f7b92",
    timber: true,
    key: "alleyL2",
  });
  addNightTownhouse(b, -7.2, -26.5, Math.PI / 2, 8.2, 7.2, 8.2, {
    wall: "#c47a5c",
    shutter: "#8c3b4a",
    roof: "#9e5a48",
    key: "alleyL3",
  });
  addNightTownhouse(b, 7.2, -7.2, -Math.PI / 2, 8.4, 7.4, 8.8, {
    wall: "#d8a95f",
    shutter: "#2f6a43",
    roof: "#6f7b92",
    key: "alleyR1",
  });
  addNightTownhouse(b, 7.2, -17.4, -Math.PI / 2, 8.8, 7.4, 9.4, {
    wall: "#c47a5c",
    shutter: "#2f5f6a",
    roof: "#9e5a48",
    brick: true,
    key: "alleyR2",
  });
  addNightTownhouse(b, 0, -37.0, 0, 11.2, 7.8, 10.0, {
    wall: "#d4b68c",
    shutter: "#3f6fb5",
    roof: "#6f7b92",
    key: "alleyEnd",
  });

  // Wrought-iron streetlamp poles (base geometry; glowing globes added separately on NOINK)
  const lampSpots: [number, number, number][] = [
    [-2.55, SIDEWALK_Y, -1.8],
    [2.65, SIDEWALK_Y, -5.8],
    [-2.95, SIDEWALK_Y, -13.5],
  ];
  for (const [lx, ly, lz] of lampSpots) {
    b.add(new THREE.CylinderGeometry(0.05, 0.085, 3.2, 10).translate(lx, ly + 1.6, lz), ironMat);
    b.add(new THREE.CylinderGeometry(0.18, 0.14, 0.06, 8).translate(lx, ly + 3.45, lz), ironMat);
  }

  // Kenney props
  prop(b, kit, "cart", 3.1, SIDEWALK_Y, -8.8, 1.1, -0.5);
  prop(b, kit, "stall-red", -3.4, SIDEWALK_Y, -11.4, 2.4, Math.PI / 2);
  prop(b, kit, "tree_oak", 4.6, 0, -24.5, 8.2, 0.8);
  prop(b, kit, "hedge", 3.6, SIDEWALK_Y, -2.6, 1.1, Math.PI / 2);

  b.build(root);

  // HDR Warm Glowing Streetlamp Globes (NOINK layer for clean bloom without ink outlines)
  const globeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.85, 0.95) });
  for (const [lx, ly, lz] of lampSpots) {
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), globeMat);
    globe.position.set(lx, ly + 3.26, lz);
    globe.layers.set(NOINK);
    root.add(globe);
  }

  // Glowing Diner Storefront Windows + "NIGHT OWL DINER" HDR Sign
  const winGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.75, 1.25, 0.68) });
  for (const wz of [-4.6, -8.2]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.45), winGlowMat);
    win.rotation.y = Math.PI / 2;
    win.position.set(-3.45, 1.55, wz);
    win.layers.set(NOINK);
    root.add(win);
  }

  const signMat = new THREE.MeshBasicMaterial({
    map: dinerSignTex(),
    color: new THREE.Color(1.45, 1.32, 1.12),
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.6), signMat);
  sign.rotation.y = Math.PI / 2;
  sign.position.set(-3.42, 3.05, -6.4);
  sign.layers.set(NOINK);
  root.add(sign);

  // Distant upstairs warm lit windows for bokeh depth
  const farWinMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.2, 0.72) });
  for (const [wx, wy, wz, ry] of [
    [-3.55, 4.4, -15.2, Math.PI / 2],
    [3.45, 4.6, -16.8, -Math.PI / 2],
    [-1.6, 4.8, -33.0, 0],
    [1.6, 4.8, -33.0, 0],
  ]) {
    const fw = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.25), farWinMat);
    fw.position.set(wx, wy, wz);
    fw.rotation.y = ry;
    fw.layers.set(NOINK);
    root.add(fw);
  }

  // Practical warm PointLights near the hero streetlamp & diner window
  const heroLampLight = new THREE.PointLight("#ffbe73", 4.2, 11, 1.6);
  heroLampLight.position.set(-2.2, 3.1, -1.8);
  const dinerWarmLight = new THREE.PointLight("#ffb35c", 3.4, 9, 1.6);
  dinerWarmLight.position.set(-2.6, 1.8, -6.2);
  root.add(heroLampLight, dinerWarmLight);

  // Foreground framing bush
  const fgBush = kitClone(kit, "plant_bushDetailed", 1.1);
  if (fgBush) {
    fgBush.position.set(1.38, SIDEWALK_Y, 2.45);
    fgBush.rotation.y = 0.4;
    root.add(fgBush);
  }

  return { root, rig };
}
