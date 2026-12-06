import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ChromaticAberrationEffect, NoiseEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect } from "postprocessing";
import { InkPass, LensBlur, GradeEffect, GRADES, GRADE_STRENGTH, studioGradeFor, type StudioGradeMode } from "./rendering";

export interface StudioPostPipelineProps {
  focus: number;
  cInf: number;
  lightMode?: StudioGradeMode;
  bloomIntensity?: number;
  maxCoC?: number;
  enableInk?: boolean;
  enableLens?: boolean;
  enableBloom?: boolean;
  enableGrade?: boolean;
  /** soft lens vignette darkness 0..1 (default 0.32) */
  vignette?: number;
  /** film grain opacity 0..0.2 (default 0.04) */
  grain?: number;
  /** chromatic aberration offset, e.g. 0.0035 pulse on impacts (default 0.0006) */
  aberration?: number;
}

const makeStudioBloom = (intensity: number) => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity,
    luminanceThreshold: 1.0,
    luminanceSmoothing: 0.2,
    mipmapBlur: true,
    levels: 6,
    radius: 0.6,
  });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

/**
 * Reusable reference-grade post-processing chain:
 * InkPass -> LensBlur (pre + main) -> BloomEffect -> ToneMapping (NEUTRAL) -> GradeEffect.
 */
export const StudioPostPipeline: React.FC<StudioPostPipelineProps> = ({
  focus,
  cInf,
  lightMode = "day",
  bloomIntensity = 0.5,
  maxCoC = 24,
  enableInk = true,
  enableLens = true,
  enableBloom = true,
  enableGrade = true,
  vignette = 0.32,
  grain = 0.04,
  aberration = 0.0006,
}) => {
  const { camera, scene } = useThree();

  const fx = useMemo(
    () => ({
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
      lens: new LensBlur({ maxCoC, nearScale: 1.2 }),
      bloom: makeStudioBloom(bloomIntensity),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
      vig: new VignetteEffect({ offset: 0.32, darkness: 0.32 }),
      noise: new NoiseEffect({ blendFunction: BlendFunction.OVERLAY, premultiply: true }),
      ca: new ChromaticAberrationEffect({ offset: new THREE.Vector2(0.0006, 0.0006), radialModulation: true, modulationOffset: 0.35 }),
    }),
    [camera, scene, maxCoC, bloomIntensity]
  );

  useEffect(() => () => fx.ink.dispose(), [fx]);

  fx.lens.focus = Math.max(0.3, focus);
  fx.lens.cInf = cInf;
  studioGradeFor(fx.grade, lightMode);
  fx.vig.darkness = vignette;
  fx.noise.blendMode.opacity.value = grain;
  fx.ca.offset.set(aberration, aberration * 0.8);

  const effects = useMemo(() => {
    const list: React.ReactElement[] = [];
    if (enableInk) list.push(<primitive key="ink" object={fx.ink} dispose={null} />);
    if (enableLens) {
      list.push(<primitive key="pre" object={fx.lens.pre} dispose={null} />);
      list.push(<primitive key="lens" object={fx.lens.main} dispose={null} />);
    }
    if (enableBloom) list.push(<primitive key="bloom" object={fx.bloom} dispose={null} />);
    list.push(<primitive key="tone" object={fx.tone} dispose={null} />);
    if (enableGrade) list.push(<primitive key="grade" object={fx.grade} dispose={null} />);
    list.push(<primitive key="ca" object={fx.ca} dispose={null} />);
    list.push(<primitive key="vig" object={fx.vig} dispose={null} />);
    list.push(<primitive key="noise" object={fx.noise} dispose={null} />);
    return list;
  }, [fx, enableInk, enableLens, enableBloom, enableGrade]);

  return <EffectComposer multisampling={4}>{effects}</EffectComposer>;
};
