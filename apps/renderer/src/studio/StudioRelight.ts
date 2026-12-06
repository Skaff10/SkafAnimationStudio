import * as THREE from "three";
import type { V3 } from "./StudioCamera";

/**
 * P2+ character relighting.
 *
 * Actors are flat 2D cards, so the 3D lights cannot touch them. This module
 * turns the real scene lights (sun + practicals) into per-actor 2D lighting:
 * a directional colour wash from each light, a coloured rim on the edge that
 * faces it (stronger when backlit), and a cool shadow-side fill. The result is
 * baked into the actor canvas (cached by a quantised signature), so a lantern
 * to Bob's left lights Bob's left edge orange while Maya's right edge stays cool.
 */

export interface StageLightSource {
  pos: V3;
  color: string;
  /** 0..~1.5, already includes flicker / ignition */
  intensity: number;
  /** distance at which the light is at half strength */
  radius: number;
}

export interface StageLighting {
  sunColor: string;
  /** relative sun strength 0..1.2 (night ~0.4, day ~1) */
  sunStrength: number;
  skyColor: string;
  groundColor: string;
  sources: StageLightSource[];
}

export interface ActorLightItem {
  /** canvas angle (radians, y down) pointing TOWARD the light */
  angle: number;
  color: string;
  /** wash strength 0..1.4 */
  k: number;
  /** rim strength 0..1.4 */
  rim: number;
  /** only the primary (sun) light also paints the cool shadow-side fill */
  primary?: boolean;
}

export interface ActorRelight {
  items: ActorLightItem[];
  skyColor: string;
  sig: string;
}

const Q_ANG = Math.PI / 12; // 15 degrees
const qa = (a: number) => Math.round(a / Q_ANG) * Q_ANG;
const qk = (k: number) => Math.round(k * 5) / 5;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

const _r = new THREE.Vector3();
const _u = new THREE.Vector3();
const _f = new THREE.Vector3();
const _v = new THREE.Vector3();

/** Resolve the lights that reach one actor from the camera's point of view. */
export function computeActorRelight(
  lighting: StageLighting,
  center: THREE.Vector3,
  cam: THREE.Camera,
  sunDir: THREE.Vector3,
  mirror: boolean
): ActorRelight {
  _r.setFromMatrixColumn(cam.matrixWorld, 0);
  _u.setFromMatrixColumn(cam.matrixWorld, 1);
  _f.setFromMatrixColumn(cam.matrixWorld, 2).negate();
  const m = mirror ? -1 : 1;

  const items: ActorLightItem[] = [];
  const sx = sunDir.dot(_r) * m;
  const sy = -sunDir.dot(_u);
  const back = sunDir.dot(_f); // + = sun is behind the subject (backlight)
  const sunK = clamp(lighting.sunStrength, 0, 1.3);
  items.push({
    angle: qa(Math.atan2(sy, sx)),
    color: lighting.sunColor,
    k: qk(sunK),
    rim: qk(sunK * clamp(0.28 + 0.95 * Math.max(0, back), 0, 1.25)),
    primary: true,
  });

  const pr: ActorLightItem[] = [];
  for (const s of lighting.sources) {
    _v.set(s.pos[0], s.pos[1], s.pos[2]).sub(center);
    const d = _v.length();
    const q = d / Math.max(0.1, s.radius);
    const k = clamp((s.intensity * 1.25) / (1 + q * q), 0, 1.4);
    if (k < 0.18) continue;
    const px = _v.dot(_r) * m;
    const py = -_v.dot(_u);
    // lights in front of the subject (toward the camera) wash flatter, lights behind rim harder
    const behind = clamp(0.5 + 0.5 * (_v.dot(_f) / Math.max(0.01, d)), 0, 1);
    pr.push({
      angle: qa(Math.atan2(py, px)),
      color: s.color,
      k: qk(k * 0.9),
      rim: qk(k * (0.7 + 0.5 * behind)),
    });
  }
  pr.sort((a, b) => b.k - a.k);
  items.push(...pr.slice(0, 3));

  const sig = items
    .map((i) => `${Math.round((i.angle * 180) / Math.PI)}:${i.color}:${i.k}:${i.rim}`)
    .join("|");
  return { items, skyColor: lighting.skyColor, sig };
}

const rgba = (c: string, a: number) => {
  const col = new THREE.Color(c);
  return `rgba(${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)},${clamp(a, 0, 1)})`;
};

const scratch = (w: number, h: number): HTMLCanvasElement => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

/**
 * Bake the relight into an already-drawn actor canvas (device pixels).
 * Only touches pixels the character already covers.
 */
export function relightActorCanvas(g: CanvasRenderingContext2D, scale: number, rl: ActorRelight): void {
  const cv = g.canvas;
  const w = cv.width;
  const h = cv.height;
  if (!rl.items.length) return;

  const src = scratch(w, h);
  src.getContext("2d")!.drawImage(cv, 0, 0);
  const tmp = scratch(w, h);
  const t = tmp.getContext("2d")!;

  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);

  const masked = (paint: () => void) => {
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.globalCompositeOperation = "source-over";
    t.globalAlpha = 1;
    t.clearRect(0, 0, w, h);
    paint();
    t.globalCompositeOperation = "destination-in";
    t.drawImage(src, 0, 0);
    t.globalCompositeOperation = "source-over";
  };

  // 1) directional colour wash + cool shadow-side fill
  for (const it of rl.items) {
    const dx = Math.cos(it.angle);
    const dy = Math.sin(it.angle);
    const L = Math.abs(dx) * (w / 2) + Math.abs(dy) * (h / 2);
    const cx = w / 2;
    const cy = h / 2;
    masked(() => {
      const gr = t.createLinearGradient(cx + dx * L, cy + dy * L, cx - dx * L, cy - dy * L);
      gr.addColorStop(0, rgba(it.color, it.k * 0.62));
      gr.addColorStop(0.42, rgba(it.color, 0));
      if (it.primary) {
        gr.addColorStop(0.78, rgba(rl.skyColor, 0));
        gr.addColorStop(1, rgba("#1a2250", 0.42 * Math.min(1, it.k)));
      }
      t.fillStyle = gr;
      t.fillRect(0, 0, w, h);
    });
    g.globalCompositeOperation = "soft-light";
    g.globalAlpha = 1;
    g.drawImage(tmp, 0, 0);
  }

  // 2) crescent rim on the edge facing each light
  const reach = Math.max(2, 4.2 * scale);
  for (const it of rl.items) {
    if (it.rim < 0.12) continue;
    const dx = Math.cos(it.angle);
    const dy = Math.sin(it.angle);
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.globalCompositeOperation = "source-over";
    t.clearRect(0, 0, w, h);
    t.drawImage(src, 0, 0);
    t.globalCompositeOperation = "destination-out";
    t.drawImage(src, -dx * reach, -dy * reach);
    t.globalCompositeOperation = "source-in";
    t.fillStyle = rgba(new THREE.Color(it.color).multiplyScalar(1.0).getStyle(), 1);
    t.fillRect(0, 0, w, h);
    t.globalCompositeOperation = "source-over";
    g.globalCompositeOperation = "screen";
    g.globalAlpha = clamp(it.rim * 0.85, 0, 1);
    g.filter = `blur(${Math.max(0.6, reach * 0.22)}px)`;
    g.drawImage(tmp, 0, 0);
    g.filter = "none";
  }

  g.restore();
}
