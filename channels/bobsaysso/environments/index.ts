// Channel-local 3D environment registry for Bob Says So.
// New environments created on the go are saved here and exported for reuse.
export { createCafeEnvironment } from "../../../apps/renderer/src/videos/gravity/cafeEnv";
export {
  createSuburbanLivingRoom,
  type SuburbanLivingRoomEnv,
  type SiegeMood,
} from "./suburbanLivingRoom";
export {
  createCorporateOffice,
  type CorporateOfficeEnv,
  type OfficeMood,
} from "./corporateOffice";
export {
  createGarageLab,
  type GarageLabEnv,
  type GarageMood,
} from "./garageLab";
export {
  createSpaceOrbit,
  type SpaceOrbitEnv,
  type SpaceWorldMood,
} from "./spaceOrbit";
export {
  createModernCity,
  type ModernCityEnv,
  type CityZone,
  type BillboardMode,
  type CityMood,
} from "./modernCity";
export {
  createNightApartment,
  type NightApartmentEnv,
  type ApartmentMood,
} from "./nightApartment";
export {
  createTimeLab,
  type TimeLabEnv,
  type TimeLabMood,
} from "./timeLab";
export {
  createFrozenStreet,
  type FrozenStreetEnv,
  type FrozenStreetMood,
} from "./frozenStreet";
export {
  createResearchFacility,
  type ResearchFacilityEnv,
  type FacilityMood,
  type FacilityState,
} from "./researchFacility";
export {
  createDreamField,
  createWhiteDoor,
  type DreamFieldEnv,
  type DreamFieldMood,
  type DreamFieldState,
  type WhiteDoorHandle,
} from "./dreamField";
export {
  createParkingGarage,
  type ParkingGarageEnv,
  type GarageSceneMood,
} from "./parkingGarage";
export {
  createModernApartment,
  APARTMENT_ANCHORS,
  type ModernApartmentHandle,
} from "./modernApartment";
export {
  createCalLivingRoom,
  CAL_LIVING_ANCHORS,
  CAL_LIVING_CLEARANCE,
  type CalLivingRoomHandle,
} from "./calLivingRoom";
export {
  createFastFoodRestaurant,
  FF_ANCHORS,
  FF_CLEARANCE,
  type FastFoodRestaurantHandle,
} from "./fastFoodRestaurant";
