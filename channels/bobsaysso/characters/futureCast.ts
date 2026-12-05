// Reference-grade 2D cast & 2D FX for Bob Says So Episode 005 ("The Day Every Human Received a Message From the Future").
// Built in 600 x 1000 Canvas2D design space (soles at y = 975) matching references/videos (1:2.3 head-to-body ratio, #241726 plum ink).
import { Pen, INK, SKIN, mul } from "../../../apps/renderer/src/videos/bridge/toon";

type P2 = [number, number];
type C3 = [number, number, number];

const WHITE = "#ffffff";
const CREAM_HEAD = "#fff6ec";
const MOUTH_DARK = "#5a1e28";
const TONGUE = "#e86e78";
const SH_SKIN: C3 = [0.95, 0.85, 0.84];
const SH_CLOTH: C3 = [0.72, 0.75, 0.84];

export type FaceMood = "calm" | "amused" | "skeptical" | "confused" | "shocked" | "horrified" | "urgent";
export type Viseme = "closed" | "mid" | "open" | "o" | "wide";

export interface BaseCharOpts {
  mood?: FaceMood;
  blink?: number;
  mouth?: Viseme | number;
  breath?: number;
  lookX?: number;
  lookY?: number;
  headTilt?: number;
  sweat?: boolean;
  shockLines?: boolean;
  screenGlow?: number; // 0..1 cool blue bounce from phone/screen
  phoneAlert?: "none" | "blue" | "red";
  pose?: "stand" | "hold_phone" | "check_phone" | "panic" | "point" | "sit_desk";
}

function resolveViseme(m?: Viseme | number): Viseme {
  if (typeof m === "string") return m;
  if (!m || m < 0.15) return "closed";
  if (m < 0.4) return "mid";
  if (m < 0.72) return "open";
  return "wide";
}

/** Draw a smooth rounded-pill path for torso/clothing. */
function drawTaperedTorso(
  c: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  botY: number,
  topW: number,
  botW: number,
  fill: string,
  shadeFill: string,
  inkW = 6.5
) {
  const rTop = topW * 0.42;
  const rBot = botW * 0.28;
  const trace = () => {
    c.beginPath();
    c.moveTo(cx - topW * 0.5 + rTop, topY);
    c.lineTo(cx + topW * 0.5 - rTop, topY);
    c.quadraticCurveTo(cx + topW * 0.52, topY, cx + botW * 0.5, botY - rBot);
    c.quadraticCurveTo(cx + botW * 0.5, botY, cx + botW * 0.5 - rBot, botY);
    c.lineTo(cx - botW * 0.5 + rBot, botY);
    c.quadraticCurveTo(cx - botW * 0.5, botY, cx - botW * 0.5, botY - rBot);
    c.quadraticCurveTo(cx - topW * 0.52, topY, cx - topW * 0.5 + rTop, topY);
    c.closePath();
  };
  trace();
  c.fillStyle = fill;
  c.fill();

  // Cel-shaded right half
  c.save();
  trace();
  c.clip();
  c.fillStyle = shadeFill;
  c.fillRect(cx + 6, topY - 4, botW, botY - topY + 12);
  c.restore();

  trace();
  c.strokeStyle = INK;
  c.lineWidth = inkW;
  c.lineJoin = "round";
  c.stroke();
}

/** Draw a reference-grade cream-ivory oval head with inner crescent shadow & highlight. */
function drawReferenceHead(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  screenGlow = 0,
  skinColor = CREAM_HEAD
) {
  // Base head oval
  c.beginPath();
  c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = skinColor;
  c.fill();

  // Inner curved crescent shadow (right/bottom edge) + optional cool blue screen bounce
  c.save();
  c.beginPath();
  c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  c.clip();

  c.beginPath();
  c.ellipse(cx - 22, cy - 16, rx * 0.96, ry * 0.96, 0, 0, Math.PI * 2);
  c.rect(cx - rx * 1.4, cy - ry * 1.4, rx * 2.8, ry * 2.8);
  c.fillStyle = screenGlow > 0.25 ? "rgba(56, 189, 248, 0.24)" : "rgba(36, 23, 38, 0.11)";
  c.fill("evenodd");

  if (screenGlow > 0.15) {
    const grad = c.createRadialGradient(cx, cy + ry * 0.75, 10, cx, cy + ry * 0.65, rx * 1.15);
    grad.addColorStop(0, `rgba(56, 189, 248, ${(0.34 * screenGlow).toFixed(3)})`);
    grad.addColorStop(1, "rgba(56, 189, 248, 0)");
    c.fillStyle = grad;
    c.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  }

  // Soft top-left highlight
  c.beginPath();
  c.ellipse(cx - rx * 0.35, cy - ry * 0.42, rx * 0.22, ry * 0.12, -0.45, 0, Math.PI * 2);
  c.fillStyle = "rgba(255, 255, 255, 0.45)";
  c.fill();
  c.restore();

  // Crisp plum ink outline
  c.beginPath();
  c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  c.strokeStyle = INK;
  c.lineWidth = 6.5;
  c.stroke();
}

/** Organic rounded hair dome (like video_05) — never spiky flat triangles. */
function drawHairDome(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  highlight: string,
  style: "sweep" | "parted" | "bob" | "beanie" | "cap" = "sweep",
  accentColor = "#ef4444"
) {
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";

  if (style === "beanie") {
    c.beginPath();
    c.arc(cx, cy - 28, rx * 0.94, Math.PI * 1.02, Math.PI * 1.98);
    c.closePath();
    c.fillStyle = accentColor;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 6;
    c.stroke();

    // Ribbed cuff
    c.beginPath();
    c.roundRect(cx - rx * 0.96, cy - 42, rx * 1.92, 32, 16);
    c.fillStyle = accentColor;
    c.fill();
    c.stroke();
    c.restore();
    return;
  }

  if (style === "cap") {
    c.beginPath();
    c.arc(cx, cy - 22, rx * 0.96, Math.PI * 1.0, Math.PI * 2.0);
    c.closePath();
    c.fillStyle = accentColor;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 6;
    c.stroke();

    // Cap brim
    c.beginPath();
    c.ellipse(cx + rx * 0.48, cy - 24, rx * 0.65, 16, 0.08, 0, Math.PI * 2);
    c.fillStyle = mul(accentColor, SH_CLOTH);
    c.fill();
    c.stroke();
    c.restore();
    return;
  }

  if (style === "bob") {
    // Side framing locks behind/beside head
    c.beginPath();
    c.ellipse(cx - rx * 0.86, cy + 12, 26, 72, 0.12, 0, Math.PI * 2);
    c.ellipse(cx + rx * 0.86, cy + 12, 26, 72, -0.12, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 6;
    c.stroke();
  }

  // Smooth rounded top dome
  c.beginPath();
  c.moveTo(cx - rx * 0.98, cy - 18);
  c.bezierCurveTo(cx - rx * 1.02, cy - ry * 1.24, cx + rx * 1.02, cy - ry * 1.24, cx + rx * 0.98, cy - 18);
  if (style === "parted") {
    c.quadraticCurveTo(cx + rx * 0.45, cy - 46, cx + 10, cy - 22);
    c.quadraticCurveTo(cx - rx * 0.45, cy - 52, cx - rx * 0.98, cy - 18);
  } else {
    c.bezierCurveTo(cx + rx * 0.45, cy - 58, cx - rx * 0.3, cy - 14, cx - rx * 0.98, cy - 18);
  }
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 6.2;
  c.stroke();

  // Curved gloss streak
  c.beginPath();
  c.arc(cx - 12, cy - ry * 0.34, rx * 0.62, Math.PI * 1.15, Math.PI * 1.62);
  c.strokeStyle = highlight;
  c.lineWidth = 5;
  c.stroke();
  c.restore();
}

/** Expressive reference eyes + floating eyebrows + mouth. */
function drawFace(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  mood: FaceMood,
  blink: number,
  viseme: Viseme,
  lookX = 0,
  lookY = 0,
  glasses = false
) {
  const eyeY = cy + 6;
  const eyeSep = 40;
  const rx = 21;
  const ry = mood === "shocked" || mood === "horrified" || mood === "urgent" ? 26 : 22;

  for (const side of [-1, 1]) {
    const ex = cx + side * eyeSep;
    if (blink > 0.5) {
      c.beginPath();
      c.moveTo(ex - rx, eyeY + 2);
      c.quadraticCurveTo(ex, eyeY + 8, ex + rx, eyeY + 2);
      c.strokeStyle = INK;
      c.lineWidth = 5.5;
      c.lineCap = "round";
      c.stroke();
    } else {
      // Sclera
      c.beginPath();
      c.ellipse(ex, eyeY, rx, ry, 0, 0, Math.PI * 2);
      c.fillStyle = WHITE;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 5;
      c.stroke();

      // Pupil
      const pr = mood === "horrified" || mood === "shocked" ? 5.5 : 7.5;
      c.beginPath();
      c.arc(ex + lookX * 5, eyeY + lookY * 4, pr, 0, Math.PI * 2);
      c.fillStyle = INK;
      c.fill();

      // Tiny eye glint
      c.beginPath();
      c.arc(ex + lookX * 5 - 2.2, eyeY + lookY * 4 - 2.2, 2.2, 0, Math.PI * 2);
      c.fillStyle = WHITE;
      c.fill();

      // Eyelid attitude
      if (mood === "skeptical" || mood === "calm") {
        const lidRatio = mood === "skeptical" ? 0.35 : 0.15;
        c.save();
        c.beginPath();
        c.ellipse(ex, eyeY, rx, ry, 0, 0, Math.PI * 2);
        c.clip();
        c.fillStyle = mul(CREAM_HEAD, SH_SKIN);
        c.fillRect(ex - rx - 2, eyeY - ry - 2, rx * 2 + 4, ry * (1 - lidRatio) + 2);
        c.beginPath();
        c.moveTo(ex - rx, eyeY - ry * lidRatio);
        c.lineTo(ex + rx, eyeY - ry * lidRatio);
        c.strokeStyle = INK;
        c.lineWidth = 4.5;
        c.stroke();
        c.restore();
      }
    }

    // Floating thick eyebrows (#1 emotional driver on phone screens)
    const browY = eyeY - ry - 14;
    c.beginPath();
    if (mood === "horrified" || mood === "shocked" || mood === "urgent") {
      c.moveTo(ex - 18, browY + (side === -1 ? 4 : -4));
      c.quadraticCurveTo(ex, browY - 12, ex + 18, browY + (side === -1 ? -4 : 4));
    } else if (mood === "confused") {
      if (side === -1) {
        c.moveTo(ex - 16, browY + 2);
        c.quadraticCurveTo(ex, browY - 8, ex + 16, browY - 4);
      } else {
        c.moveTo(ex - 16, browY + 6);
        c.quadraticCurveTo(ex, browY + 2, ex + 16, browY + 6);
      }
    } else if (mood === "skeptical") {
      c.moveTo(ex - 17, browY + (side === -1 ? 6 : 2));
      c.lineTo(ex + 17, browY + (side === -1 ? 2 : -4));
    } else {
      c.moveTo(ex - 16, browY + 4);
      c.quadraticCurveTo(ex, browY - 4, ex + 16, browY + 4);
    }
    c.strokeStyle = INK;
    c.lineWidth = 6.5;
    c.lineCap = "round";
    c.stroke();
  }

  if (glasses) {
    c.strokeStyle = INK;
    c.lineWidth = 4.5;
    c.beginPath();
    c.roundRect(cx - eyeSep - 26, eyeY - 24, 52, 46, 12);
    c.roundRect(cx + eyeSep - 26, eyeY - 24, 52, 46, 12);
    c.moveTo(cx - eyeSep + 26, eyeY - 4);
    c.lineTo(cx + eyeSep - 26, eyeY - 4);
    c.stroke();
  }

  // Mouth
  const my = cy + 62;
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";
  if (viseme !== "closed") {
    const mw = viseme === "o" ? 16 : viseme === "mid" ? 20 : 27;
    const mh = viseme === "mid" ? 11 : viseme === "open" ? 19 : viseme === "o" ? 20 : 25;
    c.beginPath();
    c.ellipse(cx, my + 4, mw, mh, 0, 0, Math.PI * 2);
    c.fillStyle = MOUTH_DARK;
    c.fill();
    c.save();
    c.clip();
    c.beginPath();
    c.ellipse(cx, my + mh * 0.75, mw * 0.65, mh * 0.45, 0, 0, Math.PI * 2);
    c.fillStyle = TONGUE;
    c.fill();
    c.restore();
    c.strokeStyle = INK;
    c.lineWidth = 5;
    c.stroke();
  } else if (mood === "amused") {
    c.beginPath();
    c.moveTo(cx - 22, my);
    c.quadraticCurveTo(cx, my + 16, cx + 24, my - 4);
    c.strokeStyle = INK;
    c.lineWidth = 5.5;
    c.stroke();
  } else if (mood === "horrified" || mood === "shocked") {
    c.beginPath();
    c.ellipse(cx, my + 4, 15, 20, 0, 0, Math.PI * 2);
    c.fillStyle = MOUTH_DARK;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 5;
    c.stroke();
  } else if (mood === "confused" || mood === "urgent") {
    c.beginPath();
    c.moveTo(cx - 20, my + 6);
    c.bezierCurveTo(cx - 8, my - 4, cx + 8, my + 12, cx + 22, my + 2);
    c.strokeStyle = INK;
    c.lineWidth = 5.5;
    c.stroke();
  } else if (mood === "skeptical") {
    c.beginPath();
    c.moveTo(cx - 18, my + 4);
    c.quadraticCurveTo(cx + 4, my + 4, cx + 20, my - 4);
    c.strokeStyle = INK;
    c.lineWidth = 5.5;
    c.stroke();
  } else {
    c.beginPath();
    c.moveTo(cx - 16, my + 2);
    c.quadraticCurveTo(cx, my + 8, cx + 16, my + 2);
    c.strokeStyle = INK;
    c.lineWidth = 5.5;
    c.stroke();
  }
  c.restore();
}

/** Draw sweat drop & shock lines micro-reactions. */
function drawReactions(c: CanvasRenderingContext2D, cx: number, cy: number, sweat?: boolean, shockLines?: boolean) {
  if (sweat) {
    const sx = cx + 96;
    const sy = cy - 42;
    c.beginPath();
    c.moveTo(sx, sy - 20);
    c.bezierCurveTo(sx + 16, sy + 4, sx + 14, sy + 20, sx, sy + 20);
    c.bezierCurveTo(sx - 14, sy + 20, sx - 16, sy + 4, sx, sy - 20);
    c.closePath();
    c.fillStyle = "#7dd3fc";
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.stroke();
  }
  if (shockLines) {
    c.strokeStyle = "#facc15";
    c.lineWidth = 6;
    c.lineCap = "round";
    for (const [x0, y0, x1, y1] of [
      [cx - 135, cy - 115, cx - 102, cy - 88],
      [cx - 148, cy - 68, cx - 112, cy - 62],
      [cx + 135, cy - 115, cx + 102, cy - 88],
      [cx + 148, cy - 68, cx + 112, cy - 62],
    ]) {
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
    }
  }
}

/** Draw a detailed glowing smartphone in hand. */
function drawHandPhone(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rot: number,
  alert: "none" | "blue" | "red" = "blue"
) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);

  // Outer glow halo
  if (alert !== "none") {
    c.fillStyle = alert === "red" ? "rgba(239, 68, 68, 0.34)" : "rgba(56, 189, 248, 0.36)";
    c.beginPath();
    c.roundRect(-24, -42, 48, 84, 14);
    c.fill();
  }

  // Phone body
  c.beginPath();
  c.roundRect(-17, -34, 34, 68, 8);
  c.fillStyle = "#0f172a";
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 4.5;
  c.stroke();

  // Screen
  c.beginPath();
  c.roundRect(-13, -27, 26, 54, 4);
  c.fillStyle = alert === "red" ? "#ef4444" : alert === "blue" ? "#38bdf8" : "#334155";
  c.fill();

  // Notification line
  if (alert !== "none") {
    c.fillStyle = "#ffffff";
    c.fillRect(-9, -14, 18, 5);
    c.fillRect(-9, -5, 13, 4);
  }
  c.restore();
}

/** Draw articulated stick legs + rounded shoes (soles at y = 975). */
function drawStickLegs(c: CanvasRenderingContext2D, cx: number, hipY: number, pose: BaseCharOpts["pose"], shoeColor = "#1e293b") {
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";

  const leftKnee: P2 = pose === "panic" ? [cx - 46, 835] : [cx - 34, 835];
  const rightKnee: P2 = pose === "panic" ? [cx + 48, 825] : [cx + 34, 835];
  const leftFoot: P2 = pose === "panic" ? [cx - 56, 962] : [cx - 36, 962];
  const rightFoot: P2 = pose === "panic" ? [cx + 58, 956] : [cx + 36, 962];

  c.strokeStyle = INK;
  c.lineWidth = 12;
  for (const [knee, foot] of [
    [leftKnee, leftFoot],
    [rightKnee, rightFoot],
  ]) {
    c.beginPath();
    c.moveTo(cx + (knee[0] < cx ? -26 : 26), hipY);
    c.lineTo(knee[0], knee[1]);
    c.lineTo(foot[0], foot[1]);
    c.stroke();

    c.beginPath();
    c.ellipse(foot[0] + (foot[0] < cx ? -6 : 8), foot[1] + 4, 22, 11, 0, 0, Math.PI * 2);
    c.fillStyle = shoeColor;
    c.fill();
    c.lineWidth = 5;
    c.stroke();
    c.lineWidth = 12;
  }
  c.restore();
}

/** Draw articulated stick arms + optional handheld phone. */
function drawStickArms(
  c: CanvasRenderingContext2D,
  cx: number,
  shoulderY: number,
  pose: BaseCharOpts["pose"] = "stand",
  phoneAlert: "none" | "blue" | "red" = "blue",
  skinColor = CREAM_HEAD
) {
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";

  let lElbow: P2 = [cx - 102, shoulderY + 75];
  let lHand: P2 = [cx - 94, shoulderY + 150];
  let rElbow: P2 = [cx + 102, shoulderY + 75];
  let rHand: P2 = [cx + 94, shoulderY + 150];

  if (pose === "hold_phone" || pose === "check_phone") {
    rElbow = [cx + 106, shoulderY + 72];
    rHand = [cx + 82, shoulderY + 26];
    lElbow = [cx - 96, shoulderY + 76];
    lHand = [cx - 72, shoulderY + 132];
  } else if (pose === "panic") {
    lElbow = [cx - 118, shoulderY + 16];
    lHand = [cx - 124, shoulderY - 58];
    rElbow = [cx + 114, shoulderY + 34];
    rHand = [cx + 96, shoulderY - 12];
  } else if (pose === "point") {
    rElbow = [cx + 128, shoulderY + 18];
    rHand = [cx + 188, shoulderY - 12];
    lElbow = [cx - 98, shoulderY + 72];
    lHand = [cx - 72, shoulderY + 30];
  }

  c.strokeStyle = INK;
  c.lineWidth = 11;
  for (const [sx, elbow, hand] of [
    [cx - 66, lElbow, lHand] as const,
    [cx + 66, rElbow, rHand] as const,
  ]) {
    c.beginPath();
    c.moveTo(sx, shoulderY);
    c.lineTo(elbow[0], elbow[1]);
    c.lineTo(hand[0], hand[1]);
    c.stroke();

    c.beginPath();
    c.arc(hand[0], hand[1], 14, 0, Math.PI * 2);
    c.fillStyle = skinColor;
    c.fill();
    c.lineWidth = 5;
    c.stroke();
    c.lineWidth = 11;
  }

  if (pose === "hold_phone" || pose === "check_phone" || pose === "panic") {
    drawHandPhone(c, rHand[0] + 10, rHand[1] - 18, pose === "panic" ? 0.28 : -0.18, phoneAlert);
  }
  c.restore();
}

function withCharTransform(c: CanvasRenderingContext2D, breath = 0, headTilt = 0, fn: (headCx: number, headCy: number) => void) {
  c.clearRect(0, 0, 600, 1000);
  c.save();
  const by = breath * 6;
  const cx = 300;
  const headCy = 268 + by;
  fn(cx, headCy);
  void headTilt;
  c.restore();
}

/** Protagonist: lone apartment man in slate-indigo hoodie & dark espresso rounded hair. */
export function drawProtagonist(c: CanvasRenderingContext2D, opts: BaseCharOpts = {}) {
  const {
    mood = "calm",
    blink = 0,
    mouth = 0,
    breath = 0,
    lookX = 0,
    lookY = 0,
    headTilt = 0,
    sweat = false,
    shockLines = false,
    screenGlow = 0.7,
    phoneAlert = "blue",
    pose = "check_phone",
  } = opts;
  const viseme = resolveViseme(mouth);

  withCharTransform(c, breath, headTilt, (cx, headCy) => {
    const by = breath * 6;
    if (pose !== "sit_desk") {
      drawStickLegs(c, cx, 675 + by, pose, "#1e293b");
    }

    // Hoodie torso
    drawTaperedTorso(c, cx, 430 + by, 685 + by, 148, 168, "#334155", "#1e293b");

    // Hoodie drawstrings & front pocket
    c.strokeStyle = "#e2e8f0";
    c.lineWidth = 5;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(cx - 18, 438 + by);
    c.lineTo(cx - 22, 505 + by);
    c.moveTo(cx + 18, 438 + by);
    c.lineTo(cx + 22, 505 + by);
    c.stroke();

    c.beginPath();
    c.roundRect(cx - 46, 575 + by, 92, 66, 12);
    c.fillStyle = "#1e293b";
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 4.5;
    c.stroke();

    drawStickArms(c, cx, 466 + by, pose, phoneAlert);

    c.save();
    c.translate(cx, headCy);
    c.rotate((headTilt * Math.PI) / 180);
    drawReferenceHead(c, 0, 0, 118, 118, screenGlow);
    drawHairDome(c, 0, -2, 120, 116, "#3b2820", "#694d40", "sweep");
    drawFace(c, 0, 0, mood, blink, viseme, lookX, lookY, false);
    drawReactions(c, 0, 0, sweat, shockLines);
    c.restore();
  });
}

/** Skeptical Commuter (video_05 style): warm brown hair, mustard shirt, burgundy tie. */
export function drawCommuter(c: CanvasRenderingContext2D, opts: BaseCharOpts = {}) {
  const {
    mood = "amused",
    blink = 0,
    mouth = 0,
    breath = 0,
    lookX = 0,
    lookY = 0,
    headTilt = 0,
    sweat = false,
    shockLines = false,
    screenGlow = 0.25,
    phoneAlert = "blue",
    pose = "hold_phone",
  } = opts;
  const viseme = resolveViseme(mouth);

  withCharTransform(c, breath, headTilt, (cx, headCy) => {
    const by = breath * 6;
    drawStickLegs(c, cx, 675 + by, pose, "#1f2937");
    drawTaperedTorso(c, cx, 430 + by, 685 + by, 146, 162, "#eab308", "#ca8a04");

    // Collar + tie
    c.beginPath();
    c.moveTo(cx - 28, 430 + by);
    c.lineTo(cx, 468 + by);
    c.lineTo(cx + 28, 430 + by);
    c.fillStyle = "#fef9c3";
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 4.5;
    c.stroke();

    c.beginPath();
    c.moveTo(cx - 10, 456 + by);
    c.lineTo(cx + 10, 456 + by);
    c.lineTo(cx + 14, 588 + by);
    c.lineTo(cx, 608 + by);
    c.lineTo(cx - 14, 588 + by);
    c.closePath();
    c.fillStyle = "#991b1b";
    c.fill();
    c.stroke();

    drawStickArms(c, cx, 466 + by, pose, phoneAlert);

    c.save();
    c.translate(cx, headCy);
    c.rotate((headTilt * Math.PI) / 180);
    drawReferenceHead(c, 0, 0, 118, 118, screenGlow);
    drawHairDome(c, 0, -4, 120, 115, "#5c3420", "#8d5639", "parted");
    drawFace(c, 0, 0, mood, blink, viseme, lookX, lookY, false);
    drawReactions(c, 0, 0, sweat, shockLines);
    c.restore();
  });
}

/** Office Worker: teal cardigan, cream blouse, neat dark bob, round glasses. */
export function drawOfficeWorker(c: CanvasRenderingContext2D, opts: BaseCharOpts = {}) {
  const {
    mood = "calm",
    blink = 0,
    mouth = 0,
    breath = 0,
    lookX = 0,
    lookY = 0,
    headTilt = 0,
    sweat = false,
    shockLines = false,
    screenGlow = 0.3,
    phoneAlert = "blue",
    pose = "hold_phone",
  } = opts;
  const viseme = resolveViseme(mouth);

  withCharTransform(c, breath, headTilt, (cx, headCy) => {
    const by = breath * 6;
    drawStickLegs(c, cx, 675 + by, pose, "#0f172a");
    drawTaperedTorso(c, cx, 430 + by, 685 + by, 140, 156, "#0d9488", "#0f766e");

    // Cream inner V-neck
    c.beginPath();
    c.moveTo(cx - 26, 430 + by);
    c.lineTo(cx, 510 + by);
    c.lineTo(cx + 26, 430 + by);
    c.closePath();
    c.fillStyle = "#fef3c7";
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 4.5;
    c.stroke();

    drawStickArms(c, cx, 466 + by, pose, phoneAlert);

    c.save();
    c.translate(cx, headCy);
    c.rotate((headTilt * Math.PI) / 180);
    drawReferenceHead(c, 0, 0, 115, 116, screenGlow);
    drawHairDome(c, 0, -2, 117, 114, "#1e1b2e", "#433d60", "bob");
    drawFace(c, 0, 0, mood, blink, viseme, lookX, lookY, true);
    drawReactions(c, 0, 0, sweat, shockLines);
    c.restore();
  });
}

export interface CrowdOpts extends BaseCharOpts {
  variant?: 0 | 1 | 2 | 3;
}

const CROWD_PALETTES = [
  { torso: "#dc2626", shade: "#991b1b", hair: "#292524", style: "beanie" as const, accent: "#f59e0b", glasses: false },
  { torso: "#2563eb", shade: "#1d4ed8", hair: "#4a2c18", style: "cap" as const, accent: "#0f172a", glasses: false },
  { torso: "#7c3aed", shade: "#5b21b6", hair: "#1f2937", style: "bob" as const, accent: "#38bdf8", glasses: true },
  { torso: "#059669", shade: "#047857", hair: "#6b3e26", style: "parted" as const, accent: "#ef4444", glasses: false },
];

/** Distinct panicked city crowd citizens. */
export function drawCrowdCitizen(c: CanvasRenderingContext2D, opts: CrowdOpts = {}) {
  const {
    variant = 0,
    mood = "shocked",
    blink = 0,
    mouth = 0,
    breath = 0,
    lookX = 0,
    lookY = 0,
    headTilt = 0,
    sweat = true,
    shockLines = false,
    screenGlow = 0.55,
    phoneAlert = "red",
    pose = "panic",
  } = opts;
  const pal = CROWD_PALETTES[variant % CROWD_PALETTES.length];
  const viseme = resolveViseme(mouth);

  withCharTransform(c, breath, headTilt, (cx, headCy) => {
    const by = breath * 6;
    drawStickLegs(c, cx, 675 + by, pose, "#111827");
    drawTaperedTorso(c, cx, 430 + by, 685 + by, 144, 162, pal.torso, pal.shade);
    drawStickArms(c, cx, 466 + by, pose, phoneAlert);

    c.save();
    c.translate(cx, headCy);
    c.rotate((headTilt * Math.PI) / 180);
    drawReferenceHead(c, 0, 0, 116, 116, screenGlow);
    drawHairDome(c, 0, -2, 118, 114, pal.hair, "#6b7280", pal.style, pal.accent);
    drawFace(c, 0, 0, mood, blink, viseme, lookX, lookY, pal.glasses);
    drawReactions(c, 0, 0, sweat, shockLines);
    c.restore();
  });
}

/** Breaking News Anchor in crisp red blazer + headset mic. */
export function drawBreakingAnchor(c: CanvasRenderingContext2D, opts: BaseCharOpts = {}) {
  const {
    mood = "urgent",
    blink = 0,
    mouth = 0,
    breath = 0,
    lookX = 0,
    lookY = 0,
    sweat = false,
  } = opts;
  const viseme = resolveViseme(mouth);

  withCharTransform(c, breath, 0, (cx, headCy) => {
    const by = breath * 4;
    drawTaperedTorso(c, cx, 435 + by, 720 + by, 152, 174, "#dc2626", "#991b1b");

    // White blouse V
    c.beginPath();
    c.moveTo(cx - 28, 435 + by);
    c.lineTo(cx, 530 + by);
    c.lineTo(cx + 28, 435 + by);
    c.closePath();
    c.fillStyle = WHITE;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 4.5;
    c.stroke();

    c.save();
    c.translate(cx, headCy);
    drawReferenceHead(c, 0, 0, 118, 118, 0.2);
    drawHairDome(c, 0, -2, 120, 116, "#271c19", "#5c4138", "bob");
    drawFace(c, 0, 0, mood, blink, viseme, lookX, lookY, false);

    // Headset mic
    c.strokeStyle = "#334155";
    c.lineWidth = 5.5;
    c.beginPath();
    c.moveTo(-114, 18);
    c.quadraticCurveTo(-78, 66, -24, 68);
    c.stroke();
    c.beginPath();
    c.arc(-20, 68, 8, 0, Math.PI * 2);
    c.fillStyle = "#0f172a";
    c.fill();
    c.stroke();

    drawReactions(c, 0, 0, sweat, false);
    c.restore();
  });
}

/** Crisp 2D notification/warning speech card for Fx billboards. */
export function drawNotificationBubble(
  c: CanvasRenderingContext2D,
  opts: { title: string; subtitle: string; tone?: "blue" | "red" }
) {
  const { title, subtitle, tone = "blue" } = opts;
  const w = c.canvas.width;
  const h = c.canvas.height;
  c.clearRect(0, 0, w, h);

  const bg = tone === "red" ? "#450a0a" : "#09152b";
  const border = tone === "red" ? "#ef4444" : "#38bdf8";
  const tagBg = tone === "red" ? "#dc2626" : "#0284c7";

  c.save();
  c.beginPath();
  c.roundRect(16, 16, w - 32, h - 32, 26);
  c.fillStyle = bg;
  c.fill();
  c.lineWidth = 8;
  c.strokeStyle = border;
  c.stroke();

  // Top timestamp pill
  c.beginPath();
  c.roundRect(38, 36, w - 76, 46, 14);
  c.fillStyle = tagBg;
  c.fill();

  c.fillStyle = WHITE;
  c.font = "900 28px 'Arial Black', Impact, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(subtitle, w / 2, 60);

  c.fillStyle = tone === "red" ? "#fecaca" : "#e0f2fe";
  c.font = "900 42px 'Arial Black', Impact, sans-serif";
  c.fillText(title, w / 2, h * 0.65);
  c.restore();
  void Pen;
}
