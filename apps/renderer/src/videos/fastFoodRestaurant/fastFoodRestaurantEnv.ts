import * as THREE from "three";
import { lam, type Kit, type StudioLightingRig } from "../../studio";
import {
  createFastFoodRestaurant,
  FF_ANCHORS,
  type FastFoodRestaurantHandle,
} from "../../../../../channels/bobsaysso/environments/fastFoodRestaurant";
import {
  createCondimentSetProp,
  createNapkinDispenserProp,
} from "../../../../../channels/bobsaysso/props/restaurantProps";
import { createCafeTable } from "../gravity/props";

/**
 * Episode-local composer for the channel's reusable fast-food set.
 * Adds the far background dressing table seen behind Bob/Jack, then hands the
 * shared set + its StudioLightingRig back to the composition.
 */
export type FastFoodRestaurantEnv = FastFoodRestaurantHandle & { rig: StudioLightingRig };

export function createFastFoodRestaurantEnv(kit: Kit): FastFoodRestaurantEnv {
  const env = createFastFoodRestaurant(kit);

  // Far background two-top: adds depth behind the diners in the reverse-angle duo.
  const table = createCafeTable();
  table.position.set(0.55, 0, 3.35);
  env.root.add(table);

  const placematMat = lam("ffrBackgroundPlacemat", () => ({ color: "#b83227" }));
  const placemat = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.006, 20), placematMat);
  placemat.position.set(0.55, 0.755, 3.35);
  placemat.receiveShadow = true;
  env.root.add(placemat);

  const condiments = createCondimentSetProp();
  condiments.position.set(0.5, 0.758, 3.32);
  env.root.add(condiments);

  const napkins = createNapkinDispenserProp();
  napkins.position.set(0.68, 0.758, 3.4);
  env.root.add(napkins);

  // Keep the anchor import referenced for the director's clearance notes.
  void FF_ANCHORS;

  return env;
}
