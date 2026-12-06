// Channel-local character registry for Bob Says So.
// New episodic characters created on the go are saved here and exported for reuse.
export {
  drawBob,
  drawJack,
  drawCal,
  MAIN_CAST_SCALES,
  type MainCastOpts,
} from "./mainCast";
export {
  BOB_BLUEPRINT,
  JACK_BLUEPRINT,
  CAL_BLUEPRINT,
  MAIN_CAST_3D,
} from "./mainCast3D";
export * from "./bob-anim";
export * from "../../../apps/renderer/src/videos/gravity/characters";
export {
  drawToddlerBoss,
  drawMarguerite,
  drawSwatOfficer,
  type ToddlerOpts,
  type MargueriteOpts,
  type SwatOpts,
} from "./siegeCast";
export {
  drawRexIntern,
  drawHrManager,
  drawOfficeCoworker,
  type RexOpts,
  type HrOpts,
  type CoworkerOpts,
} from "./officeCast";
export {
  drawInventor,
  drawAstronomer,
  drawNewsAnchor,
  drawSkyWatcher,
  drawLightningBurst,
  drawShockLines,
  type InventorOpts,
  type AstronomerOpts,
  type NewsAnchorOpts,
} from "./moonCast";
export {
  drawProtagonist,
  drawCommuter,
  drawOfficeWorker,
  drawCrowdCitizen,
  drawBreakingAnchor,
  drawNotificationBubble,
  type BaseCharOpts,
  type CrowdOpts,
  type FaceMood,
  type Viseme,
} from "./futureCast";
export {
  drawScientist,
  drawFrozenCommuter,
  drawFrozenCafePatron,
  drawFrozenCourier,
  type ScientistOpts,
  type ScientistPose,
  type ScientistMood,
} from "./timeCast";
export {
  drawNightGuard,
  drawFrozenUmbrellaWoman,
  drawWatcherFigure,
  type NightGuardOpts,
  type GuardPose,
  type GuardMood,
  type WatcherOpts,
} from "./nightGuardCast";
export {
  drawSleeper,
  drawDreamer,
  drawPhoneReactor,
  type SleeperOpts,
  type DreamerOpts,
  type DreamerPose,
  type PhoneReactorOpts,
  type ReactorProp,
  type ReactorMood,
} from "./dreamCast";
export {
  CASHIER_OUTFIT,
  DINER_OUTFITS,
  FAST_FOOD_DINER_COUNT,
  drawCashier,
  drawDiner,
} from "./fastFoodCast";
export {
  drawViralCharacter,
  drawViralCast,
  drawBobCharacter,
  VIRAL_CAST,
  type ViralCastId,
  type ViralCastSpec,
  type ViralOutfit,
  type ViralOpts,
  type ViralHat,
  type ViralExpr,
  type ViralPose,
  type ViralArmPose,
  type ViralReaction,
} from "./viralCast";
