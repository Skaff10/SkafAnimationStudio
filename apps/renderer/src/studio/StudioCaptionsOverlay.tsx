import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

export interface WordTimingItem {
  line_id: string;
  shot_id: string;
  speaker: string;
  word: string;
  start: number;
  end: number;
  startFrame: number;
  endFrame: number;
}

export interface StudioCalloutItem {
  text: string;
  topPercent?: number;
  visible: boolean;
  accentColor?: string;
  variant?: "stamp" | "tag" | "pill";
}

export interface StudioCaptionsOverlayProps {
  wordTimings: readonly WordTimingItem[];
  mode?: "narration" | "dialogue";
  speakerColors?: Record<string, string>;
  callouts?: readonly StudioCalloutItem[];
  topPercent?: number;
  /** Max words shown per caption pop. Default 3. Use 1 for one-word-at-a-time captions. */
  wordsPerChunk?: number;
  /** Render caption words in lowercase. Default false. */
  lowercase?: boolean;
  /** Caption font size in px at 1080x1920. Default 58. */
  fontSize?: number;
}

interface CaptionChunk {
  words: string[];
  speaker: string;
  startFrame: number;
  endFrame: number;
}

function buildChunks(
  wordTimings: readonly WordTimingItem[],
  wordsPerChunk = 3,
  lowercaseWords = false
): CaptionChunk[] {
  const out: CaptionChunk[] = [];
  let cur: CaptionChunk | null = null;
  for (const w of wordTimings) {
    const raw = w.word.trim();
    if (!raw) continue;
    const clean = lowercaseWords ? raw.toLowerCase() : raw;
    const endsSentence = /[.!?—]$/.test(clean);
    if (
      !cur ||
      cur.speaker !== w.speaker ||
      cur.words.length >= wordsPerChunk ||
      w.startFrame - cur.endFrame > 6
    ) {
      cur = {
        words: [clean],
        speaker: w.speaker,
        startFrame: w.startFrame,
        endFrame: w.endFrame,
      };
      out.push(cur);
    } else {
      cur.words.push(clean);
      cur.endFrame = w.endFrame;
    }
    if (endsSentence) cur = null;
  }
  return out;
}

/**
 * Reference-matched word-synced caption overlay:
 * centered bold white sans-serif with heavy dark outline at ~68% vertical height,
 * 1-3 words per pop, with optional speaker color coding for dialogue channels.
 */
export const StudioCaptionsOverlay: React.FC<StudioCaptionsOverlayProps> = ({
  wordTimings,
  mode = "narration",
  speakerColors = {},
  callouts = [],
  topPercent = 68,
  wordsPerChunk = 3,
  lowercase = false,
  fontSize = 58,
}) => {
  const f = useCurrentFrame();
  const chunks = useMemo(
    () => buildChunks(wordTimings, wordsPerChunk, lowercase),
    [wordTimings, wordsPerChunk, lowercase]
  );
  const active = chunks.find((c) => f >= c.startFrame && f <= c.endFrame + 2);

  const popScale = active
    ? Math.min(1, 0.88 + 0.12 * Math.min(1, (f - active.startFrame + 1) / 2))
    : 1;

  const defaultDialogueColor =
    active && active.speaker !== "narrator" ? "#FFE066" : "#FFFFFF";
  const textColor =
    (active && speakerColors[active.speaker]) ||
    (mode === "dialogue" ? defaultDialogueColor : active && active.speaker !== "narrator" ? "#FFE066" : "#FFFFFF");

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {callouts
        .filter((c) => c.visible)
        .map((c, idx) => {
          const variant = c.variant ?? "stamp";
          const accent = c.accentColor ?? "#B83A2D";
          return (
            <div
              key={`${c.text}-${idx}`}
              style={{
                position: "absolute",
                top: `${c.topPercent ?? 20}%`,
                left: 0,
                right: 0,
                display: "flex",
                justifyContent: "center",
              }}
            >
              {variant === "pill" ? (
                <div
                  style={{
                    padding: "10px 24px",
                    borderRadius: 14,
                    background: "rgba(15, 23, 42, 0.86)",
                    border: `3px solid ${c.accentColor ?? "#FACC15"}`,
                    fontFamily: "'Arial Black', Impact, sans-serif",
                    fontWeight: 900,
                    fontSize: 42,
                    color: c.accentColor ?? "#FACC15",
                    letterSpacing: 1.5,
                    boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
                  }}
                >
                  {c.text}
                </div>
              ) : variant === "tag" ? (
                <div
                  style={{
                    padding: "8px 22px",
                    borderRadius: 6,
                    background: "#FFF7E2",
                    border: "4px solid #241726",
                    fontFamily: "'Arial Black', Impact, sans-serif",
                    fontWeight: 900,
                    fontSize: 44,
                    color: "#241726",
                    letterSpacing: 1,
                    boxShadow: "4px 6px 0px #241726",
                    transform: "rotate(-1.5deg)",
                  }}
                >
                  {c.text}
                </div>
              ) : (
                <div
                  style={{
                    padding: "10px 28px",
                    borderRadius: 8,
                    background: "rgba(255, 248, 232, 0.94)",
                    border: `6px solid ${accent}`,
                    outline: "4px solid #241726",
                    fontFamily: "'Arial Black', Impact, sans-serif",
                    fontWeight: 900,
                    fontSize: 50,
                    color: accent,
                    letterSpacing: 2,
                    textTransform: "uppercase",
                    boxShadow: "0 10px 24px rgba(36, 23, 38, 0.45)",
                    transform: "rotate(-3.5deg)",
                  }}
                >
                  {c.text}
                </div>
              )}
            </div>
          );
        })}

      {active && (
        <div
          style={{
            position: "absolute",
            top: `${topPercent}%`,
            left: 56,
            right: 56,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            transform: `translateY(-50%) scale(${popScale.toFixed(3)})`,
          }}
        >
          <div
            style={{
              fontFamily: "'Arial Black', 'Segoe UI', Impact, sans-serif",
              fontWeight: 900,
              fontSize,
              lineHeight: 1.12,
              textAlign: "center",
              color: textColor,
              WebkitTextStroke: "10px #0F172A",
              paintOrder: "stroke fill",
              textShadow: "0 6px 14px rgba(0, 0, 0, 0.72)",
              letterSpacing: 0.5,
            }}
          >
            {active.words.join(" ")}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
