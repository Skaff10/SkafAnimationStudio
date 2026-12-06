import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { GravityShort, GRAVITY_SHORT_FRAMES } from "./videos/gravity/GravityShort";
import { SockHostageShort, SOCK_HOSTAGE_FRAMES } from "./videos/sockHostage/SockHostageShort";
import { RexInternShort, REX_INTERN_FRAMES } from "./videos/rexIntern/RexInternShort";
import { SecondMoonShort, SECOND_MOON_FRAMES } from "./videos/secondMoon/SecondMoonShort";
import { FutureMessageShort, FUTURE_MESSAGE_FRAMES } from "./videos/futureMessage/FutureMessageShort";
import { TimePauseShort, TIME_PAUSE_FRAMES } from "./videos/timePause/TimePauseShort";
import { Secret25thHourShort, SECRET_25TH_HOUR_FRAMES } from "./videos/secret25thHour/Secret25thHourShort";
import { SharedDoorDreamShort, SHARED_DOOR_DREAM_FRAMES } from "./videos/sharedDoorDream/SharedDoorDreamShort";
import { FutureMirrorsShort, FUTURE_MIRRORS_FRAMES } from "./videos/futureMirrors/FutureMirrorsShort";
import { WreckingBallShort, WRECKING_BALL_FRAMES } from "./videos/wreckingBall/WreckingBallShort";
import { ExpiredSoupShort, EXPIRED_SOUP_FRAMES } from "./videos/expiredSoup/ExpiredSoupShort";
import {
  PerfectCounterfeitShort,
  PERFECT_COUNTERFEIT_FRAMES,
} from "./videos/perfectCounterfeit/PerfectCounterfeitShort";
import { BobBenchmarkShort, BENCHMARK_FRAMES } from "./videos/benchmark/BobBenchmarkShort";
import {
  BobShowcaseDay,
  BobShowcaseNight,
  BobShowcaseInterior,
  SHOWCASE_FRAMES,
} from "./videos/showcase/ShowcaseScenes";
import {
  BobUpgradeShowcase,
  UPGRADE_SHOWCASE_FRAMES,
} from "./videos/showcase/UpgradeShowcase";
import {
  BobMainCastShowcase,
  MAIN_CAST_SHOWCASE_FRAMES,
} from "./videos/showcase/MainCastShowcase";
import {
  BobMainCast3DShowcase,
  MAIN_CAST_3D_SHOWCASE_FRAMES,
} from "./videos/showcase/MainCast3DShowcase";
import {
  Bob3DDemo30s,
  BOB_3D_DEMO_30S_FRAMES,
} from "./videos/showcase/Bob3DDemo30s";
import {
  BobViralCastShowcase,
  VIRAL_CAST_SHOWCASE_FRAMES,
} from "./videos/showcase/ViralCastShowcase";
import {
  ViralCastSheet,
  VIRAL_CAST_SHEET_W,
  VIRAL_CAST_SHEET_H,
} from "./videos/showcase/ViralCastSheet";
import {
  BobAnimPhase1Preview,
  BOB_ANIM_PHASE1_FRAMES,
} from "./videos/showcase/BobAnimPhase1Preview";
import {
  BobAnimPhase2Preview,
  BOB_ANIM_PHASE2_FRAMES,
} from "./videos/showcase/BobAnimPhase2Preview";
import {
  BobAnimPhase3Preview,
  BOB_ANIM_PHASE3_FRAMES,
} from "./videos/showcase/BobAnimPhase3Preview";
import {
  BobAnimPhase3FrontPreview,
  BOB_ANIM_PHASE3_FRONT_FRAMES,
} from "./videos/showcase/BobAnimPhase3FrontPreview";
import {
  BobAnimPhase4Preview,
  BOB_ANIM_PHASE4_FRAMES,
} from "./videos/showcase/BobAnimPhase4Preview";
import {
  BobAnimPhase5Preview,
  BOB_ANIM_PHASE5_FRAMES,
} from "./videos/showcase/BobAnimPhase5Preview";
import {
  FireAlarmEpisode,
  FIRE_ALARM_FRAMES,
} from "./videos/fireAlarm/FireAlarmEpisode";
import { CalSetPreview, CAL_SET_PREVIEW_FRAMES } from "./videos/showcase/CalSetPreview";
import {
  JackGirlfriendBetShort,
  EPISODE_FRAMES as JACK_GIRLFRIEND_FRAMES,
} from "./videos/jackGirlfriendBet/JackGirlfriendBetShort";
import {
  FastFoodRestaurantShort,
  FAST_FOOD_FRAMES,
} from "./videos/fastFoodRestaurant/FastFoodRestaurantShort";
import {
  StopTheWeddingPt1Short,
  STOP_THE_WEDDING_FRAMES,
} from "./videos/stopTheWeddingPt1/StopTheWeddingPt1Short";
import {
  StopTheWeddingPt2Short,
  STOP_THE_WEDDING_PT2_FRAMES,
} from "./videos/stopTheWeddingPt2/StopTheWeddingPt2Short";
import { TomPreview, TOM_PREVIEW_FRAMES } from "./videos/tenGuys/TomPreview";
import { TenGuysShort, TEN_GUYS_FRAMES } from "./videos/tenGuys/TenGuysShort";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="StopTheWeddingPart1"
        component={StopTheWeddingPt1Short}
        durationInFrames={STOP_THE_WEDDING_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="StopTheWeddingPart2"
        component={StopTheWeddingPt2Short}
        durationInFrames={STOP_THE_WEDDING_PT2_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="FastFoodRestaurant"
        component={FastFoodRestaurantShort}
        durationInFrames={FAST_FOOD_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="JackGirlfriendBet"
        component={JackGirlfriendBetShort}
        durationInFrames={JACK_GIRLFRIEND_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="CalSetPreview"
        component={CalSetPreview}
        durationInFrames={CAL_SET_PREVIEW_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="FireAlarmEpisode"
        component={FireAlarmEpisode}
        durationInFrames={FIRE_ALARM_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BobShowcaseDay"
        component={BobShowcaseDay}
        durationInFrames={SHOWCASE_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BobUpgradeShowcase"
        component={BobUpgradeShowcase}
        durationInFrames={UPGRADE_SHOWCASE_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BobMainCastShowcase"
        component={BobMainCastShowcase}
        durationInFrames={MAIN_CAST_SHOWCASE_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BobMainCast3DShowcase"
        component={BobMainCast3DShowcase}
        durationInFrames={MAIN_CAST_3D_SHOWCASE_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Bob3DDemo30s"
        component={Bob3DDemo30s}
        durationInFrames={BOB_3D_DEMO_30S_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BobViralCastShowcase"
        component={BobViralCastShowcase}
        durationInFrames={VIRAL_CAST_SHOWCASE_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BobViralCastSheet"
        component={ViralCastSheet}
        durationInFrames={1}
        fps={30}
        width={VIRAL_CAST_SHEET_W}
        height={VIRAL_CAST_SHEET_H}
      />
      <Composition
        id="BobAnimPhase1Preview"
        component={BobAnimPhase1Preview}
        durationInFrames={BOB_ANIM_PHASE1_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BobAnimPhase2Preview"
        component={BobAnimPhase2Preview}
        durationInFrames={BOB_ANIM_PHASE2_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BobAnimPhase3Preview"
        component={BobAnimPhase3Preview}
        durationInFrames={BOB_ANIM_PHASE3_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BobAnimPhase3FrontPreview"
        component={BobAnimPhase3FrontPreview}
        durationInFrames={BOB_ANIM_PHASE3_FRONT_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BobAnimPhase4Preview"
        component={BobAnimPhase4Preview}
        durationInFrames={BOB_ANIM_PHASE4_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BobAnimPhase5Preview"
        component={BobAnimPhase5Preview}
        durationInFrames={BOB_ANIM_PHASE5_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BobShowcaseNight"
        component={BobShowcaseNight}
        durationInFrames={SHOWCASE_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BobShowcaseInterior"
        component={BobShowcaseInterior}
        durationInFrames={SHOWCASE_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BobBenchmarkShort"
        component={BobBenchmarkShort}
        durationInFrames={BENCHMARK_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="BridgeShort"
        component={BridgeShort}
        durationInFrames={BRIDGE_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="GravityShort"
        component={GravityShort}
        durationInFrames={GRAVITY_SHORT_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SockHostageShort"
        component={SockHostageShort}
        durationInFrames={SOCK_HOSTAGE_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="RexInternShort"
        component={RexInternShort}
        durationInFrames={REX_INTERN_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SecondMoonShort"
        component={SecondMoonShort}
        durationInFrames={SECOND_MOON_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="FutureMessageShort"
        component={FutureMessageShort}
        durationInFrames={FUTURE_MESSAGE_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="TimePauseShort"
        component={TimePauseShort}
        durationInFrames={TIME_PAUSE_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Secret25thHourShort"
        component={Secret25thHourShort}
        durationInFrames={SECRET_25TH_HOUR_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SharedDoorDreamShort"
        component={SharedDoorDreamShort}
        durationInFrames={SHARED_DOOR_DREAM_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="FutureMirrorsShort"
        component={FutureMirrorsShort}
        durationInFrames={FUTURE_MIRRORS_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="WreckingBallShort"
        component={WreckingBallShort}
        durationInFrames={WRECKING_BALL_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ExpiredSoupShort"
        component={ExpiredSoupShort}
        durationInFrames={EXPIRED_SOUP_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="PerfectCounterfeitShort"
        component={PerfectCounterfeitShort}
        durationInFrames={PERFECT_COUNTERFEIT_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="TomPreview"
        component={TomPreview}
        durationInFrames={TOM_PREVIEW_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="TenGuysShort"
        component={TenGuysShort}
        durationInFrames={TEN_GUYS_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
