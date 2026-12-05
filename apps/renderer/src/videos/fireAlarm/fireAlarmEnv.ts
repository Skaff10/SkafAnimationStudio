import * as THREE from "three";
import {
  twoTone,
  lam,
  createDiegeticSign,
  type Kit,
  type StudioLightingRig,
} from "../../studio";
import {
  createModernApartment,
  APARTMENT_ANCHORS,
  type ModernApartmentHandle,
} from "../../../../../channels/bobsaysso/environments/modernApartment";

export interface FireAlarmEnvHandle extends ModernApartmentHandle {
  rig: StudioLightingRig;
}

/**
 * Episode 012 ("The Fire Alarm") set wrapper over the reusable Modern Apartment environment.
 * Adds subtle episode-specific set dressing using Bridge twoTone/lam materials and StudioLightingRig.
 */
export function createFireAlarmEnv(kit: Kit): FireAlarmEnvHandle {
  const apt = createModernApartment(kit);

  // Subtle decorative framed kitchen wall plaque ("HOUSE RULES: NO MICROWAVE EXPERIMENTS")
  const plaqueFrameMat = twoTone(new THREE.MeshLambertMaterial({ color: "#543825" }));
  const plaqueBack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.025), plaqueFrameMat);
  plaqueBack.position.set(1.52, 2.38, -3.50);
  apt.root.add(plaqueBack);

  const badgeMat = lam("fireAlarmPlaqueAccent", () => ({ color: "#b83a2d" }));
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.03), badgeMat);
  badge.position.set(1.52, 2.50, -3.49);
  apt.root.add(badge);

  // Small countertop reminder placard beside microwave
  const miniSign = createDiegeticSign({
    key: "mwNote",
    title: "POPCORN",
    subtitle: "2 MIN MAX",
    width: 0.32,
    height: 0.16,
    postHeight: 0.12,
  });
  miniSign.position.set(2.98, 0.90, -3.22);
  miniSign.rotation.y = -0.22;
  apt.root.add(miniSign);

  return apt;
}

export { APARTMENT_ANCHORS };
