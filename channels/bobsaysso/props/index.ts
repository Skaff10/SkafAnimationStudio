// Channel-local 3D props registry for Bob Says So.
// New props created on the go are saved here and exported for reuse.
export {
  createCoffeeMug,
  createFloatingCoffee,
  createServingTray,
} from "../../../apps/renderer/src/videos/gravity/props";
export {
  createOversizedSock,
  createSnackBowl,
  createCrayonContract,
  createTacticalVan,
  type SnackKind,
} from "./siegeProps";
export {
  createOfficeCopier,
  createOfficeFern,
  createConferenceWhiteboard,
  createMascotTrophy,
} from "./officeProps";
export {
  createGravityMachine,
  createFloatingTools,
  createElectricArcs,
  type GravityMachineHandle,
  type FloatingToolsHandle,
  type ElectricArcsHandle,
} from "./moonProps";
export {
  createHeroPhone,
  createTransmissionWaves,
  createFloatingAlerts,
  type HeroPhoneHandle,
  type TransmissionWavesHandle,
  type FloatingAlertsHandle,
  type PhoneScreenMode,
} from "./futureProps";
export {
  createTimeMachine,
  createFrozenRain,
  createFrozenBirds,
  createFrozenSteamCluster,
  type TimeMachineHandle,
  type TimeMachineState,
  type MachineDisplayMode,
  type FrozenRainHandle,
  type FrozenBirdsHandle,
  type FrozenSteamHandle,
} from "./timeMachineProps";
export * from "./apartmentProps";
export * from "./stonerProps";
export * from "./restaurantProps";
