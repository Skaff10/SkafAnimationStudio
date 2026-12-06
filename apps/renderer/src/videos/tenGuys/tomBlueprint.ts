import {
  createCharacterBlueprint,
  type Character3DBlueprint,
} from "../../studio";

export const TOM_BLUEPRINT: Character3DBlueprint = createCharacterBlueprint({
  id: "tom",
  name: "Tom",
  archetype: "short_elderly",
  proportions: {
    overallScale: 0.84,
    torsoW: 0.62,
    torsoH: 0.96,
    torsoD: 0.52,
    legLength: 0.86,
    armLength: 0.9,
    limbDiameter: 0.068,
  },
  skinColor: "#F0C9A8",
  hair: {
    archetype: "long_flow",
    color: "#2B1D19",
    highlightColor: "#4A322B",
  },
  outfit: {
    pattern: "tshirt_stripe",
    baseColor: "#1D6F72",
    undershirtColor: "#F1F5F9",
    accentColor: "#134E4A",
    pantsColor: "#1E293B",
    beltColor: "#241726",
  },
  face: {
    defaultEyes: "dot_neutral",
    defaultMouth: "smirk",
    browThicknessH: 0.045,
    cheekBlushColor: "#F0A69B",
  },
  limbs: {
    color: "#1A1A1F",
    footMode: "sneaker",
    shoeColor: "#F8FAFC",
    soleColor: "#1D6F72",
  },
});
