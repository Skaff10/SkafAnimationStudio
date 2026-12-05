import React, { useEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender } from "remotion";
import { Pen } from "../../studio";
import { VIRAL_CAST, drawViralCharacter, type ViralCastId } from "../../../../../channels/bobsaysso/characters/viralCast";

export const VIRAL_CAST_SHEET_W = 2160;
export const VIRAL_CAST_SHEET_H = 2400;

const COLS = 4;
const ROWS = 3;
const HEADER = 120;
const CELL_W = VIRAL_CAST_SHEET_W / COLS;
const CELL_H = (VIRAL_CAST_SHEET_H - HEADER) / ROWS;
const SCALE = 0.7;

const IDS: ViralCastId[] = [
  "king",
  "blacksmith",
  "knight",
  "miner",
  "cowboy",
  "swindler",
  "emperor",
  "general",
  "chef",
  "advisor",
  "townsman",
  "farmer",
];

const LABEL: Record<string, string> = {
  king: "KING",
  blacksmith: "BLACKSMITH",
  knight: "KNIGHT",
  miner: "MINER",
  cowboy: "COWBOY",
  swindler: "SWINDLER",
  emperor: "EMPEROR",
  general: "GENERAL",
  chef: "CHEF",
  advisor: "ADVISOR",
  townsman: "TOWNSMAN",
  farmer: "FARMER",
};

export const ViralCastSheet: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [handle] = useState(() => delayRender("viralCastSheet draw"));

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const g = cv.getContext("2d");
    if (!g) return;
    const p = new Pen(g);

    g.fillStyle = "#f4ecdf";
    g.fillRect(0, 0, VIRAL_CAST_SHEET_W, VIRAL_CAST_SHEET_H);

    g.fillStyle = "#241726";
    g.font = "bold 58px Georgia, serif";
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText("VIRAL CAST — REFERENCE SHEET", 60, 62);
    g.font = "28px Arial, sans-serif";
    g.fillStyle = "#6f5d55";
    g.textAlign = "right";
    g.fillText("white egg head · ink stick limbs · drawViralCharacter() · viralCast.ts", VIRAL_CAST_SHEET_W - 60, 64);

    IDS.forEach((id, i) => {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const x0 = col * CELL_W;
      const y0 = HEADER + row * CELL_H;

      g.strokeStyle = "rgba(36,23,38,0.12)";
      g.lineWidth = 2;
      g.strokeRect(x0 + 1, y0 + 1, CELL_W - 2, CELL_H - 2);

      const dx = x0 + (CELL_W - 600 * SCALE) / 2;
      const dy = y0 + 4;
      g.save();
      g.translate(dx, dy);
      g.scale(SCALE, SCALE);
      g.beginPath();
      g.rect(0, 0, 600, 1000);
      g.clip();
      drawViralCharacter(p, VIRAL_CAST[id], {
        expr: id === "general" || id === "emperor" ? "stern" : id === "swindler" ? "smug" : id === "chef" ? "deadpan" : "smile",
        facing: col % 2 ? 1 : -1,
        light: (-120 * Math.PI) / 180,
        seed: 3 + i * 7,
        phase: 0.2,
      });
      g.restore();

      g.fillStyle = "#241726";
      g.font = "bold 30px Arial, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(LABEL[id] ?? id.toUpperCase(), x0 + CELL_W / 2, y0 + CELL_H - 34);
    });

    continueRender(handle);
  }, [handle]);

  return (
    <AbsoluteFill style={{ background: "#f4ecdf" }}>
      <canvas ref={ref} width={VIRAL_CAST_SHEET_W} height={VIRAL_CAST_SHEET_H} style={{ width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
};
