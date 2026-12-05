// Word-synced captions (top 68%), countdown HUD (top-right), and diegetic 2D callouts (1,000 MPH / 32 FT/S²).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { WORD_TIMINGS } from "./audioData";
import { countdownAt, shotAt } from "./story";

interface CaptionChunk {
  words: string[];
  speaker: string;
  startFrame: number;
  endFrame: number;
}

/** Group words into punchy 1-3 word chunks for vertical Shorts readability. */
const CHUNKS: CaptionChunk[] = (() => {
  const out: CaptionChunk[] = [];
  let cur: CaptionChunk | null = null;
  for (const w of WORD_TIMINGS) {
    const clean = w.word.trim();
    if (!clean) continue;
    const endsSentence = /[.!?—]$/.test(clean);
    if (
      !cur ||
      cur.speaker !== w.speaker ||
      cur.words.length >= 3 ||
      w.startFrame - cur.endFrame > 6
    ) {
      cur = { words: [clean], speaker: w.speaker, startFrame: w.startFrame, endFrame: w.endFrame };
      out.push(cur);
    } else {
      cur.words.push(clean);
      cur.endFrame = w.endFrame;
    }
    if (endsSentence) cur = null;
  }
  return out;
})();

export const CaptionsOverlay: React.FC = () => {
  const f = useCurrentFrame();
  const shot = shotAt(f);
  const cd = countdownAt(f);

  const activeChunk = CHUNKS.find((c) => f >= c.startFrame && f <= c.endFrame + 2);
  const isCharacterLine = activeChunk && activeChunk.speaker !== "narrator";

  // Pop-in scale over first 2 frames
  const popScale = activeChunk
    ? Math.min(1, 0.88 + 0.12 * Math.min(1, (f - activeChunk.startFrame + 1) / 2))
    : 1;

  const showMph = shot.id === 4 && f >= 278 && f <= 425;
  const showG = shot.id === 10 && f >= 1345 && f <= 1425;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Countdown Timer HUD (top-right safe zone) */}
      {cd !== null && (
        <div
          style={{
            position: "absolute",
            top: "7.5%",
            right: "6.5%",
            padding: "12px 24px",
            borderRadius: 18,
            background: cd <= 0.01 ? "rgba(212, 47, 47, 0.92)" : "rgba(18, 24, 38, 0.82)",
            border: "3px solid rgba(255, 255, 255, 0.88)",
            boxShadow: "0 8px 24px rgba(0, 0, 0, 0.35)",
            fontFamily: "Impact, 'Arial Black', sans-serif",
            fontSize: 44,
            letterSpacing: 2,
            color: cd <= 0.01 ? "#fff7d0" : "#ffffff",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {`00:0${cd.toFixed(1)}`}
        </div>
      )}

      {/* Diegetic Physics Callouts */}
      {showMph && (
        <div
          style={{
            position: "absolute",
            top: "23%",
            left: "50%",
            transform: "translateX(-50%)",
            padding: "10px 26px",
            borderRadius: 14,
            background: "#f0b83a",
            border: "4px solid #241726",
            boxShadow: "0 6px 0 #241726",
            fontFamily: "Impact, 'Arial Black', sans-serif",
            fontSize: 46,
            color: "#241726",
            letterSpacing: 1.5,
          }}
        >
          1,000 MPH TANGENT
        </div>
      )}

      {showG && (
        <div
          style={{
            position: "absolute",
            top: "22%",
            left: "50%",
            transform: "translateX(-50%)",
            padding: "10px 26px",
            borderRadius: 14,
            background: "#ff6b4a",
            border: "4px solid #241726",
            boxShadow: "0 6px 0 #241726",
            fontFamily: "Impact, 'Arial Black', sans-serif",
            fontSize: 48,
            color: "#ffffff",
            letterSpacing: 1.5,
          }}
        >
          g = 32 FT/S²
        </div>
      )}

      {/* Word-Synced Centered Captions (~68% vertical height) */}
      {activeChunk && (
        <div
          style={{
            position: "absolute",
            top: "68%",
            left: "6%",
            right: "6%",
            display: "flex",
            justifyContent: "center",
            transform: `translateY(-50%) scale(${popScale})`,
          }}
        >
          <div
            style={{
              fontFamily: "Impact, 'Arial Black', 'Segoe UI', sans-serif",
              fontSize: 66,
              lineHeight: 1.08,
              textAlign: "center",
              textTransform: "uppercase",
              letterSpacing: 1.5,
              color: isCharacterLine ? "#ffd859" : "#ffffff",
              WebkitTextStroke: "10px #18121e",
              paintOrder: "stroke fill",
              textShadow: "0 6px 14px rgba(0, 0, 0, 0.55)",
            }}
          >
            {activeChunk.words.join(" ")}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
