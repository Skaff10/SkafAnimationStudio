import {
  drawBobCharacter,
  type BobCharOpts,
  type BobOutfit,
  type Pen,
} from "../../../apps/renderer/src/studio";

/**
 * Episodic guest cast for the fast-food restaurant set (episode-014).
 * Built on the shared Pen character renderer so the cards match the main cast's
 * 2D-in-3D ink style.
 */

export const CASHIER_OUTFIT: BobOutfit = {
  top: "#2f7b8c",
  apron: "#b83227",
  pants: "#252b33",
  shoes: "#191c21",
  skin: "#F2D3B4",
  hair: "cap",
  hatColor: "#b83227",
  badge: true,
  build: "adult",
};

export const DINER_OUTFITS: BobOutfit[] = [
  {
    top: "#8c3b4a",
    pants: "#2d3748",
    shoes: "#241f24",
    hair: "short",
    hairColor: "#3b231a",
    skin: "#e8c2a0",
    build: "adult",
  },
  {
    top: "#6b8e6e",
    pants: "#3b3f4a",
    shoes: "#1e1b20",
    hair: "bob",
    hairColor: "#2c1d18",
    glasses: true,
    skin: "#d9a97f",
    build: "adult",
  },
  {
    top: "#c9a227",
    pants: "#2f3542",
    shoes: "#201c22",
    hair: "short",
    hairColor: "#241b18",
    facialHair: "stubble",
    skin: "#c9956b",
    build: "stout",
  },
  {
    top: "#4c6a8c",
    pants: "#333a44",
    shoes: "#1b1f26",
    hair: "messy",
    hairColor: "#4a3327",
    skin: "#FDEBD8",
    build: "adult",
  },
];

export const FAST_FOOD_DINER_COUNT = DINER_OUTFITS.length;

export function drawCashier(p: Pen, opts: BobCharOpts = {}): void {
  drawBobCharacter(p, CASHIER_OUTFIT, opts);
}

export function drawDiner(p: Pen, index: number, opts: BobCharOpts = {}): void {
  drawBobCharacter(p, DINER_OUTFITS[index % DINER_OUTFITS.length], opts);
}
