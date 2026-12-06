import {
  createCharacterBlueprint,
  type Character3DBlueprint,
} from "../../../apps/renderer/src/studio";

export const BOB_BLUEPRINT: Character3DBlueprint = createCharacterBlueprint({
  id: "bob",
  name: "Bob",
  archetype: "wide_chunky",
  proportions: {
    torsoW: 0.96,
    torsoH: 1.24,
    torsoD: 0.68,
    legLength: 1.22,
  },
  skinColor: "#FDEBD8",
  hair: {
    archetype: "tousled_sweep",
    color: "#4E3324",
    highlightColor: "#6B4835",
  },
  outfit: {
    pattern: "hoodie_open",
    baseColor: "#3B6E8C",
    undershirtColor: "#F6EFE2",
    accentColor: "#B83A2D",
    pantsColor: "#283548",
    beltColor: "#5C3B28",
  },
  face: {
    defaultEyes: "dot_neutral",
    defaultMouth: "smirk",
    cheekBlushColor: "#F3A89C",
    facialHair: "stubble",
    facialHairColor: "#6B4F3F",
  },
  limbs: {
    color: "#1A1A1F",
    footMode: "sneaker",
    shoeColor: "#B83A2D",
    soleColor: "#F8FAFC",
  },
});

export const JACK_BLUEPRINT: Character3DBlueprint = createCharacterBlueprint({
  id: "jack",
  name: "Jack",
  archetype: "standard",
  proportions: {
    torsoW: 0.64,
    torsoH: 1.22,
    torsoD: 0.54,
    legLength: 1.26,
    limbDiameter: 0.07,
  },
  skinColor: "#C9956B",
  hair: {
    archetype: "fade_puffs",
    color: "#1F1716",
    highlightColor: "#362826",
  },
  outfit: {
    pattern: "bomber_jacket",
    baseColor: "#D6912E",
    undershirtColor: "#2B303A",
    trimColor: "#28242E",
    pantsColor: "#1F222A",
    beltColor: "#28242E",
    hasPocket: true,
  },
  face: {
    defaultEyes: "half_lid",
    defaultMouth: "flat",
    facialHair: "goatee",
    facialHairColor: "#1D1514",
    glasses: {
      style: "rectangular",
      frameColor: "#241726",
      lensOpacity: 0.08,
    },
  },
  limbs: {
    color: "#1A1A1F",
    footMode: "sneaker",
    shoeColor: "#F1F5F9",
    soleColor: "#28242E",
  },
});

export const CAL_BLUEPRINT: Character3DBlueprint = createCharacterBlueprint({
  id: "cal",
  name: "Cal",
  archetype: "tall",
  proportions: {
    torsoW: 0.78,
    torsoH: 1.34,
    torsoD: 0.6,
    legLength: 1.44,
  },
  skinColor: "#ECC7A4",
  hair: {
    archetype: "wavy_undercut",
    color: "#231B1A",
    highlightColor: "#3B2E2C",
  },
  outfit: {
    pattern: "utility_overshirt",
    baseColor: "#3F6B4E",
    undershirtColor: "#C9CFD8",
    pantsColor: "#6E5B45",
    beltColor: "#382821",
    buttons: 4,
    hasPocket: true,
  },
  face: {
    defaultEyes: "half_lid",
    defaultMouth: "flat",
    browThicknessH: 0.048,
    facialHair: "cleft_chin",
  },
  limbs: {
    color: "#1A1A1F",
    footMode: "sneaker",
    shoeColor: "#382821",
    wristAccessory: {
      side: "left",
      bandColor: "#241726",
      dialColor: "#D4A84F",
    },
  },
});

export const MAIN_CAST_3D = {
  bob: BOB_BLUEPRINT,
  jack: JACK_BLUEPRINT,
  cal: CAL_BLUEPRINT,
} as const;
