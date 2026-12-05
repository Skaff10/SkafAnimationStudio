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
  cobbleHD,
  stoneHD,
  grassHD,
  facadeHD,
  roofHD,
  StudioLightingRig,
  type Kit,
} from "../../studio";

export interface JackGirlfriendBetEnvHandle {
  root: THREE.Group;
  rig: StudioLightingRig;
}

/**
 * Starter environment for "The Girlfriend Bet" (episode-013), wired to the shared @skaf/studio visual standard.
 */
export function createJackGirlfriendBetEnv(kit: Kit): JackGirlfriendBetEnvHandle {
  const root = new THREE.Group();
  root.name = "jack-girlfriend-bet-env";

  const rig = new StudioLightingRig(root, {
    enableSky: false,
    enableClouds: false,
    shadowMapSize: 4096,
  });

  const b = new Batch();
  const cobbleMat = lam("jackGirlfriendBetCobble", () => ({ map: cobbleHD() }));
  const stoneMat = lam("jackGirlfriendBetStone", () => ({ map: stoneHD("copeHD") }));
  const grassMat = lam("jackGirlfriendBetGrass", () => ({ map: grassHD() }));
  const facadeMat = lam("jackGirlfriendBetFacade", () => ({
    map: facadeHD("jackGirlfriendBetFac", 8, 8, { wall: "#ecdab2", shutter: "#2f5f6a", door: true }),
  }));
  const roofMat = lam("jackGirlfriendBetRoof", () => ({ map: roofHD("#c9775a"), side: THREE.DoubleSide }));
  const trimMat = twoTone(new THREE.MeshLambertMaterial({ color: "#efe3c8" }));

  // Ground + raised sidewalk + grass verge
  b.add(quad(V(-40, 0, 12), V(40, 0, 12), V(40, 0, -60), V(-40, 0, -60), 10, 9), cobbleMat);
  b.add(boxGeo(V(-10, -0.1, -3.5), V(10, 0.14, 4.0), 2), stoneMat);
  b.add(quad(V(-40, 0.01, -4), V(-10, 0.01, -4), V(-10, 0.01, -60), V(-40, 0.01, -60), 8, 14), grassMat);

  // Starter background building with 3D plinth & cornice relief
  b.add(boxGeo(V(-4.2, 0, -12), V(4.2, 7.6, -5.5)), facadeMat);
  b.add(boxGeo(V(-4.3, -0.05, -12.1), V(4.3, 0.45, -5.4), 2), stoneMat);
  b.add(boxGeo(V(-4.35, 7.1, -5.5), V(4.35, 7.36, -5.32)), trimMat);
  b.add(quad(V(-4.5, 7.4, -5.2), V(4.5, 7.4, -5.2), V(4.5, 10.2, -8.75), V(-4.5, 10.2, -8.75), 3, 2), roofMat);

  // Kenney GLB & smooth cartoon foliage props
  prop(b, kit, "tree_oak", -6.2, 0, -6.5, 7.5, 0.4);
  prop(b, kit, "lantern", 2.4, 0.14, -3.0, 2.9, 0);
  prop(b, kit, "plant_bushDetailed", 2.8, 0.14, -2.5, 1.0, 0.5);

  b.build(root);

  // Near-camera foreground framing prop for thin-lens bokeh
  const fgBush = kitClone(kit, "plant_bushDetailed", 1.1);
  if (fgBush) {
    fgBush.position.set(1.35, 0.14, 2.35);
    fgBush.rotation.y = 0.45;
    root.add(fgBush);
  }

  return { root, rig };
}
