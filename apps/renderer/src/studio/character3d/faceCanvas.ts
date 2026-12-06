import * as THREE from "three";
import {
  STUDIO_PLUM_INK,
  type EyePresetId,
  type FaceFXId,
  type FaceIdentitySpec,
  type MouthPresetId,
} from "./blueprints";

export const FACE_CANVAS_SIZE = 512;

export interface FaceRenderState {
  eyes: EyePresetId;
  mouth: MouthPresetId;
  browLHeight: number;
  browRHeight: number;
  browLAngle: number;
  browRAngle: number;
  lookX: number;
  lookY: number;
  fx: FaceFXId;
  fxPhase: number;
}

const WHITE = "#FFFFFF";
const MOUTH_DARK = "#5A1E28";
const TONGUE_PINK = "#E86E78";
const RAGE_RED = "#FF2A2A";
const HYPNO_TEAL = "#2DD4BF";
const SWEAT_BLUE = "#96D8FF";
const ANGER_RED = "#EF4444";

const rad = (deg: number) => (deg * Math.PI) / 180;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Create a curved front-facing spherical cap UV patch scaled 1.006x outside the head sphere.
 * In Three.js SphereGeometry, phi = PI/2 faces +Z, so phiStart = 0.15*PI, phiLength = 0.70*PI
 * centers the patch cleanly on the front +Z hemisphere.
 */
export function createFacePatchGeometry(
  radiusX: number,
  radiusY: number,
  radiusZ: number
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(
    1,
    28,
    20,
    Math.PI * 0.5 - 0.35 * Math.PI,
    0.7 * Math.PI,
    0.2 * Math.PI,
    0.6 * Math.PI
  );
  geo.scale(radiusX * 1.006, radiusY * 1.006, radiusZ * 1.006);
  return geo;
}

/**
 * Offscreen 512x512 CanvasTexture renderer for 3D character faces.
 * Redraws only when quantized FaceRenderState changes.
 */
export class FaceCanvasRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly texture: THREE.CanvasTexture;
  private readonly identity: FaceIdentitySpec;
  private readonly inkColor: string;
  private lastKey = "";

  constructor(identity: FaceIdentitySpec, inkColor = STUDIO_PLUM_INK) {
    this.identity = identity;
    this.inkColor = inkColor;

    this.canvas = document.createElement("canvas");
    this.canvas.width = FACE_CANVAS_SIZE;
    this.canvas.height = FACE_CANVAS_SIZE;
    const ctx = this.canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Failed to acquire 2D context for FaceCanvasRenderer");
    }
    this.ctx = ctx;

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
  }

  /**
   * Update canvas & texture if state changed. Returns true when redrawn.
   */
  update(state: FaceRenderState): boolean {
    const qPhase = Math.round(state.fxPhase * 24);
    const key = [
      state.eyes,
      state.mouth,
      state.browLHeight.toFixed(3),
      state.browRHeight.toFixed(3),
      state.browLAngle.toFixed(2),
      state.browRAngle.toFixed(2),
      state.lookX.toFixed(3),
      state.lookY.toFixed(3),
      state.fx,
      state.fx === "none" ? 0 : qPhase,
    ].join("|");

    if (key === this.lastKey) return false;
    this.lastKey = key;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, FACE_CANVAS_SIZE, FACE_CANVAS_SIZE);

    ctx.save();
    // Scale facial features ~1.12x around (256, 256) for bold reference readability
    ctx.translate(256, 256);
    ctx.scale(1.12, 1.12);
    ctx.translate(-256, -256);

    this.drawBlush(ctx, state);
    this.drawEyes(ctx, state);
    this.drawGlasses(ctx);
    this.drawBrows(ctx, state);
    this.drawMouth(ctx, state);
    this.drawFacialHair(ctx, state);
    this.drawFaceFX(ctx, state);
    ctx.restore();

    this.texture.needsUpdate = true;
    return true;
  }

  private drawBlush(ctx: CanvasRenderingContext2D, state: FaceRenderState): void {
    const baseColor = this.identity.cheekBlushColor;
    const showFxBlush = state.fx === "blush";
    if (!baseColor && !showFxBlush) return;

    const color = baseColor ?? "#FF8A9A";
    const alpha = showFxBlush ? 0.55 : 0.32;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      ctx.ellipse(256 + side * 108, 286, 26, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawEyes(ctx: CanvasRenderingContext2D, state: FaceRenderState): void {
    const scale = this.identity.eyeScale ?? 1;
    const ey = 234;
    const lx = clamp(state.lookX, -1, 1) * 14;
    const ly = clamp(state.lookY, -1, 1) * 10;

    for (const side of [-1, 1] as const) {
      const ex = 256 + side * 72;
      let preset = state.eyes;
      if (preset === "wink") {
        preset = side < 0 ? "happy_arc" : "half_lid";
      }
      this.drawSingleEye(ctx, preset, ex, ey, lx, ly, side, scale);
    }
  }

  private drawSingleEye(
    ctx: CanvasRenderingContext2D,
    preset: EyePresetId,
    ex: number,
    ey: number,
    lx: number,
    ly: number,
    side: -1 | 1,
    scale: number
  ): void {
    const ink = this.inkColor;
    ctx.save();
    ctx.translate(ex, ey);
    ctx.scale(scale, scale);

    switch (preset) {
      case "dot_neutral": {
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 18, 28, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case "half_lid":
      case "angry_glare": {
        const lidDrop = preset === "angry_glare" ? 4 : -2;
        ctx.save();
        ctx.beginPath();
        ctx.rect(-36, lidDrop, 72, 48);
        ctx.clip();
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 19, 28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = ink;
        ctx.lineWidth = 10;
        ctx.lineCap = "round";
        ctx.beginPath();
        const tilt = preset === "angry_glare" ? side * -6 : 0;
        ctx.moveTo(-28, lidDrop - tilt);
        ctx.lineTo(28, lidDrop + tilt);
        ctx.stroke();
        break;
      }

      case "happy_arc": {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 11;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(0, 12, 24, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        break;
      }

      case "closed_sleep": {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 10;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(0, -6, 22, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
        break;
      }

      case "wince_chevron": {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 11;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        if (side < 0) {
          ctx.moveTo(-18, -16);
          ctx.lineTo(14, 0);
          ctx.lineTo(-18, 16);
        } else {
          ctx.moveTo(18, -16);
          ctx.lineTo(-14, 0);
          ctx.lineTo(18, 16);
        }
        ctx.stroke();
        break;
      }

      case "wide_shock": {
        ctx.fillStyle = WHITE;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(0, 0, 48, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(lx * 0.7, ly * 0.7, 8, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case "glow_rage": {
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 42);
        grad.addColorStop(0, "rgba(255, 42, 42, 0.85)");
        grad.addColorStop(1, "rgba(255, 42, 42, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 42, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = RAGE_RED;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 26, 9, side * 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case "hypno_detail": {
        ctx.fillStyle = WHITE;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(0, 0, 46, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = HYPNO_TEAL;
        ctx.lineWidth = 5;
        for (const r of [32, 20, 9]) {
          ctx.beginPath();
          ctx.arc(lx * 0.3, ly * 0.3, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = WHITE;
        ctx.beginPath();
        ctx.arc(-12, -12, 6, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      default:
        break;
    }

    ctx.restore();
  }

  private drawGlasses(ctx: CanvasRenderingContext2D): void {
    const g = this.identity.glasses;
    if (!g || g.style === "none") return;

    const frameColor = g.frameColor ?? this.inkColor;
    const lensColor = g.lensColor ?? "#1E293B";
    const lensOpacity = g.lensOpacity ?? 0.12;
    const ey = 234;

    ctx.save();
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 9;
    ctx.lineJoin = "round";

    for (const side of [-1, 1] as const) {
      const ex = 256 + side * 72;
      ctx.beginPath();
      if (g.style === "round") {
        ctx.arc(ex, ey, 46, 0, Math.PI * 2);
      } else if (g.style === "aviator") {
        ctx.moveTo(ex - 44, ey - 28);
        ctx.lineTo(ex + 44, ey - 28);
        ctx.quadraticCurveTo(ex + 48, ey + 36, ex + 8, ey + 42);
        ctx.quadraticCurveTo(ex - 42, ey + 36, ex - 44, ey - 28);
        ctx.closePath();
      } else {
        ctx.roundRect(ex - 46, ey - 32, 92, 66, 10);
      }

      if (lensOpacity > 0) {
        ctx.save();
        ctx.globalAlpha = lensOpacity;
        ctx.fillStyle = lensColor;
        ctx.fill();
        ctx.restore();
      }
      ctx.stroke();

      // Specular corner glint
      ctx.save();
      ctx.strokeStyle = WHITE;
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.moveTo(ex - 32, ey - 20);
      ctx.lineTo(ex - 16, ey - 20);
      ctx.stroke();
      ctx.restore();
    }

    // Bridge
    ctx.beginPath();
    ctx.moveTo(256 - 26, ey - 8);
    ctx.lineTo(256 + 26, ey - 8);
    ctx.stroke();
    ctx.restore();
  }

  private drawBrows(ctx: CanvasRenderingContext2D, state: FaceRenderState): void {
    const thickness = clamp((this.identity.browThicknessH ?? 0.044) * 340, 10, 24);
    const halfLen = 40;
    const baseY = 166;
    const isAngry = state.eyes === "angry_glare" || state.eyes === "glow_rage";

    ctx.save();
    ctx.strokeStyle = this.inkColor;
    ctx.lineWidth = thickness;
    ctx.lineCap = "round";

    for (const side of [-1, 1] as const) {
      const bx = 256 + side * 72;
      const hOffset = side < 0 ? state.browLHeight : state.browRHeight;
      const baseAngle = side < 0 ? state.browLAngle : state.browRAngle;
      const angryBias = isAngry ? side * 14 : 0;
      const angle = rad(baseAngle + angryBias);
      const by = baseY + clamp(hOffset, -1, 1) * 26;

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(-halfLen, 0);
      ctx.lineTo(halfLen, 0);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawMouth(ctx: CanvasRenderingContext2D, state: FaceRenderState): void {
    const mx = 256;
    const my = 338;
    const ink = this.inkColor;

    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    switch (state.mouth) {
      case "flat": {
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(mx - 32, my);
        ctx.lineTo(mx + 32, my);
        ctx.stroke();
        break;
      }

      case "smirk": {
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.arc(mx + 10, my - 12, 34, Math.PI * 0.12, Math.PI * 0.68);
        ctx.stroke();
        break;
      }

      case "frown": {
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.arc(mx, my + 24, 34, Math.PI * 1.18, Math.PI * 1.82);
        ctx.stroke();
        break;
      }

      case "wavy_worry": {
        ctx.lineWidth = 10;
        ctx.beginPath();
        for (let i = 0; i <= 16; i++) {
          const t = i / 16;
          const x = mx - 48 + t * 96;
          const y = my + Math.sin(t * Math.PI * 3) * 8;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        break;
      }

      case "talk_o": {
        ctx.fillStyle = MOUTH_DARK;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.ellipse(mx, my + 4, 22, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case "puffed_blow": {
        ctx.fillStyle = MOUTH_DARK;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(mx, my + 2, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Flanking cheek-puff arcs "( )"
        for (const side of [-1, 1] as const) {
          ctx.beginPath();
          if (side < 0) {
            ctx.arc(mx - 42, my, 24, Math.PI * 0.72, Math.PI * 1.28);
          } else {
            ctx.arc(mx + 42, my, 24, -Math.PI * 0.28, Math.PI * 0.28);
          }
          ctx.stroke();
        }
        break;
      }

      case "grin_teeth": {
        const w = 74;
        const h = 52;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(mx - w, my - 10);
        ctx.lineTo(mx + w, my - 10);
        ctx.quadraticCurveTo(mx + w, my + h, mx, my + h);
        ctx.quadraticCurveTo(mx - w, my + h, mx - w, my - 10);
        ctx.closePath();

        ctx.fillStyle = MOUTH_DARK;
        ctx.fill();

        ctx.save();
        ctx.clip();
        // Upper white teeth strip
        ctx.fillStyle = WHITE;
        ctx.fillRect(mx - w, my - 10, w * 2, 20);
        // Pink tongue
        ctx.fillStyle = TONGUE_PINK;
        ctx.beginPath();
        ctx.ellipse(mx + 6, my + h - 4, 34, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.lineWidth = 9;
        ctx.stroke();
        ctx.restore();
        break;
      }

      case "gritted": {
        const rx = mx - 64;
        const ry = my - 22;
        const rw = 128;
        const rh = 46;
        ctx.fillStyle = WHITE;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, rh, 14);
        ctx.fill();
        ctx.stroke();

        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(rx + 4, my + 1);
        ctx.lineTo(rx + rw - 4, my + 1);
        for (let i = 1; i <= 4; i++) {
          const dx = rx + (rw * i) / 5;
          ctx.moveTo(dx, ry + 3);
          ctx.lineTo(dx, ry + rh - 3);
        }
        ctx.stroke();
        break;
      }

      case "shout_open": {
        const w = 48;
        const top = my - 28;
        const bot = my + 60;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(mx - w, bot - 18);
        ctx.quadraticCurveTo(mx - w, top, mx, top);
        ctx.quadraticCurveTo(mx + w, top, mx + w, bot - 18);
        ctx.quadraticCurveTo(mx + w, bot, mx, bot);
        ctx.quadraticCurveTo(mx - w, bot, mx - w, bot - 18);
        ctx.closePath();

        ctx.fillStyle = MOUTH_DARK;
        ctx.fill();

        ctx.save();
        ctx.clip();
        ctx.fillStyle = WHITE;
        ctx.fillRect(mx - w, top, w * 2, 16);
        ctx.fillRect(mx - w, bot - 14, w * 2, 14);
        ctx.fillStyle = TONGUE_PINK;
        ctx.beginPath();
        ctx.ellipse(mx, bot - 16, 28, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.lineWidth = 9;
        ctx.stroke();
        ctx.restore();
        break;
      }
    }

    ctx.restore();
  }

  private drawFacialHair(ctx: CanvasRenderingContext2D, state: FaceRenderState): void {
    const kind = this.identity.facialHair ?? "none";
    if (kind === "none") return;

    const color = this.identity.facialHairColor ?? this.inkColor;
    const mx = 256;

    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;

    switch (kind) {
      case "stubble": {
        const pts: [number, number][] = [
          [-34, 386],
          [0, 396],
          [34, 386],
          [-18, 404],
          [18, 404],
        ];
        for (const [ox, py] of pts) {
          ctx.beginPath();
          ctx.arc(mx + ox, py, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case "goatee": {
        ctx.beginPath();
        ctx.moveTo(mx - 22, 376);
        ctx.lineTo(mx + 22, 376);
        ctx.lineTo(mx + 10, 418);
        ctx.lineTo(mx - 10, 418);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case "mustache": {
        const lift = state.mouth === "shout_open" || state.mouth === "grin_teeth" ? -10 : 0;
        const y = 314 + lift;
        ctx.beginPath();
        ctx.moveTo(mx, y - 6);
        ctx.quadraticCurveTo(mx - 32, y - 16, mx - 54, y + 10);
        ctx.quadraticCurveTo(mx - 24, y + 12, mx, y + 2);
        ctx.quadraticCurveTo(mx + 24, y + 12, mx + 54, y + 10);
        ctx.quadraticCurveTo(mx + 32, y - 16, mx, y - 6);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case "cleft_chin": {
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(mx, 390);
        ctx.lineTo(mx, 410);
        ctx.stroke();
        break;
      }
    }

    ctx.restore();
  }

  private drawFaceFX(ctx: CanvasRenderingContext2D, state: FaceRenderState): void {
    switch (state.fx) {
      case "sweat": {
        const dropOffset = (state.fxPhase % 1) * 38;
        const sx = 418;
        const sy = 148 + dropOffset;

        ctx.save();
        ctx.fillStyle = SWEAT_BLUE;
        ctx.strokeStyle = this.inkColor;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 26);
        ctx.quadraticCurveTo(sx + 20, sy + 6, sx + 16, sy + 20);
        ctx.arc(sx, sy + 20, 16, 0, Math.PI);
        ctx.quadraticCurveTo(sx - 20, sy + 6, sx, sy - 26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // White specular dot
        ctx.fillStyle = WHITE;
        ctx.beginPath();
        ctx.arc(sx - 5, sy + 14, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }

      case "head_shake": {
        // 14 Hz discrete visibility toggle for vibration arcs
        if (Math.floor(state.fxPhase * 14) % 2 !== 0) break;
        ctx.save();
        ctx.strokeStyle = this.inkColor;
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        for (const side of [-1, 1] as const) {
          for (const offset of [0, 16]) {
            const cx = side < 0 ? 54 - offset : 458 + offset;
            ctx.beginPath();
            if (side < 0) {
              ctx.arc(cx + 46, 256, 70, Math.PI * 0.75, Math.PI * 1.25);
            } else {
              ctx.arc(cx - 46, 256, 70, -Math.PI * 0.25, Math.PI * 0.25);
            }
            ctx.stroke();
          }
        }
        ctx.restore();
        break;
      }

      case "anger_sparks": {
        const pulse = 1 + 0.14 * Math.sin(state.fxPhase * Math.PI * 6);
        const ax = 398;
        const ay = 128;
        const s = 18 * pulse;
        ctx.save();
        ctx.strokeStyle = ANGER_RED;
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (const [sx, sy] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ] as const) {
          ctx.beginPath();
          ctx.moveTo(ax + sx * s, ay + sy * 5);
          ctx.lineTo(ax + sx * 6, ay + sy * 6);
          ctx.lineTo(ax + sx * 5, ay + sy * s);
          ctx.stroke();
        }
        ctx.restore();
        break;
      }

      default:
        break;
    }
  }

  dispose(): void {
    this.texture.dispose();
  }
}
