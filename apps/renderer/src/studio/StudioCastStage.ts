import * as THREE from "three";
import {
  Pool,
  Actor,
  Fx,
  fxContact,
  fxShadow,
  noInkFallback,
  type Pen,
  type FxPlace,
  type StudioGradeMode,
} from "./rendering";
import { computeActorRelight, relightActorCanvas, type StageLighting } from "./StudioRelight";

/** Reference distance-tiered canvas resolution [width, height, scale from 600x1000]. */
export function tierForDistance(d: number): [number, number, number] {
  if (d < 3.2) return [1800, 3000, 3.0];
  if (d < 6.5) return [1080, 1800, 1.8];
  if (d < 16) return [480, 800, 0.8];
  return [240, 400, 0.4];
}

export interface StudioActorPlacement {
  key: string;
  x: number;
  y: number;
  z: number;
  scale?: number;
  mirror?: boolean;
  yaw?: number;
  roll?: number;
  size?: [number, number, number];
  grounded?: boolean;
  shadowStrength?: number;
  draw: (p: Pen, lightAngle: number) => void;
}

const CONTACT: Record<StudioGradeMode, [number, number, number]> = {
  day: [0.2, 0.21, 0.33],
  golden: [0.24, 0.2, 0.33],
  night: [0.16, 0.19, 0.32],
  interior: [0.22, 0.21, 0.3],
};
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const toSrgb = (v: number) => {
  const c = clamp01(v);
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
};
const hexOf = (c: [number, number, number], k: number) =>
  "#" +
  c
    .map((v) =>
      Math.round(255 * toSrgb(1 - (1 - v) * k))
        .toString(16)
        .padStart(2, "0")
    )
    .join("");

export interface StudioCastStageUpdateOpts {
  actorShadow?: boolean;
  lightMode?: StudioGradeMode;
  extraFx?: FxPlace[];
  frustumCull?: boolean;
  /** Real scene lights (rig.stageLighting()): gives actors directional colour wash, rim light and practical-light shadows. */
  lighting?: StageLighting;
}

/**
 * Reusable actor & grounded contact-shadow stage built on Bridge Pool / Actor / Fx.
 */
export class StudioCastStage {
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private parent: THREE.Object3D;
  private camRight = new THREE.Vector3();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4();
  private v = new THREE.Vector3();
  private sph = new THREE.Sphere();

  constructor(parent: THREE.Object3D) {
    this.parent = parent;
  }

  private actor(i: number): Actor {
    while (this.actors.length <= i) this.actors.push(new Actor(this.parent));
    return this.actors[i];
  }

  private fx(i: number): Fx {
    while (this.fxs.length <= i) this.fxs.push(new Fx(this.parent));
    return this.fxs[i];
  }

  update(
    places: StudioActorPlacement[],
    cam: THREE.PerspectiveCamera,
    sunDir: THREE.Vector3,
    opts: StudioCastStageUpdateOpts = {}
  ): void {
    const {
      actorShadow = false,
      lightMode = "day",
      extraFx = [],
      frustumCull = false,
      lighting,
    } = opts;

    this.camRight.setFromMatrixColumn(cam.matrixWorld, 0);
    if (frustumCull) {
      this.frustum.setFromProjectionMatrix(
        this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      );
    }

    const hl = Math.hypot(sunDir.x, sunDir.z) || 1;
    const ox = -sunDir.x / hl;
    const oz = -sunDir.z / hl;
    const shadowRot = Math.atan2(-ox, -oz);
    const el = Math.asin(Math.min(0.99, Math.max(0.1, sunDir.y)));

    let ai = 0;
    const usedActors: Actor[] = [];
    const fxQueue: FxPlace[] = [];

    for (const p of places) {
      const sc = p.scale ?? 1;
      if (
        frustumCull &&
        !this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc, p.z), 3.5))
      ) {
        continue;
      }

      const d = cam.position.distanceTo(this.v.set(p.x, p.y + 1.2 * sc, p.z)) / sc;
      const [w, h, k] = p.size ?? tierForDistance(d);
      const sx = sunDir.dot(this.camRight) * (p.mirror ? -1 : 1);
      const sy = -sunDir.y;
      const lightAngle = Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);

      const rl = lighting
        ? computeActorRelight(lighting, this.v.set(p.x, p.y + 0.9 * sc, p.z), cam, sunDir, !!p.mirror)
        : null;

      const a = this.actor(ai++);
      a.r = this.pool.req(`${p.key}|L${Math.round(lightAngle * 100)}${rl ? `|R${rl.sig}` : ""}`, w, h, k, (pen) => {
        p.draw(pen, lightAngle);
        if (rl) relightActorCanvas(pen.g, k, rl);
      });
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(
        0,
        p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z),
        p.roll ?? 0
      );
      a.mesh.scale.set(p.mirror ? -sc : sc, sc, sc);
      a.mesh.castShadow = actorShadow;
      usedActors.push(a);

      if (p.grounded !== false) {
        const sK = p.shadowStrength ?? 1;
        if (!actorShadow) {
          const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc;
          const shH = len + 0.55 * sc;
          const c = 0.3 * shH;
          const tc = hexOf(TAIL, sK);
          fxQueue.push({
            key: `blob|shadow|${tc}`,
            cw: 128,
            ch: 256,
            draw: (pen) => fxShadow(pen, tc),
            x: p.x + ox * c,
            y: p.y + 0.018,
            z: p.z + oz * c,
            w: 0.72 * sc,
            h: shH,
            flat: true,
            rot: shadowRot,
          });
        }
        const cc = hexOf(CONTACT[lightMode], sK);
        // Practical light shadow: the strongest nearby lamp throws its own shadow away from it
        if (!actorShadow && lighting) {
          let best: { dx: number; dz: number; k: number; el: number } | null = null;
          for (const s of lighting.sources) {
            const dx = p.x - s.pos[0];
            const dz = p.z - s.pos[2];
            const dh = Math.hypot(dx, dz) || 0.01;
            const q = dh / Math.max(0.1, s.radius);
            const k2 = Math.min(1, (s.intensity * 1.1) / (1 + q * q));
            if (k2 > 0.3 && (!best || k2 > best.k)) {
              best = { dx: dx / dh, dz: dz / dh, k: k2, el: Math.atan2(Math.max(0.2, s.pos[1] - p.y), dh) };
            }
          }
          if (best) {
            const len2 = Math.min(2.0, Math.max(0.5, 1.5 / Math.tan(best.el))) * sc;
            const shH2 = len2 + 0.5 * sc;
            const c2 = 0.3 * shH2;
            const tc2 = hexOf(TAIL, sK * best.k * 0.8);
            fxQueue.push({
              key: `blob|shadowP|${tc2}`,
              cw: 128,
              ch: 256,
              draw: (pen) => fxShadow(pen, tc2),
              x: p.x + best.dx * c2,
              y: p.y + 0.02,
              z: p.z + best.dz * c2,
              w: 0.66 * sc,
              h: shH2,
              flat: true,
              rot: Math.atan2(-best.dx, -best.dz),
            });
          }
        }
        fxQueue.push({
          key: `blob|contact|${cc}`,
          cw: 128,
          ch: 128,
          draw: (pen) => fxContact(pen, cc),
          x: p.x + ox * 0.03 * sc,
          y: p.y + 0.022,
          z: p.z + oz * 0.03 * sc,
          w: 0.52 * sc,
          h: 0.4 * sc,
          flat: true,
          rot: shadowRot,
        });
      }
    }

    for (let i = ai; i < this.actors.length; i++) {
      this.actors[i].mesh.visible = false;
    }

    for (const fp of extraFx) {
      fxQueue.push(fp);
    }

    let fi = 0;
    const usedFx: Fx[] = [];
    for (const fp of fxQueue) {
      const e = this.fx(fi++);
      e.r = this.pool.req(fp.key, fp.cw, fp.ch, 1, fp.draw);
      e.use(!!fp.soft);
      e.mesh.visible = true;
      e.mesh.position.set(fp.x, fp.y, fp.z);
      if (fp.flat) {
        e.mesh.rotation.set(-Math.PI / 2, 0, fp.rot ?? 0);
      } else {
        e.mesh.quaternion.copy(cam.quaternion);
        e.mesh.rotateZ(fp.rot ?? 0);
      }
      e.mesh.scale.set(fp.w, fp.h, 1);
      usedFx.push(e);
    }

    for (let i = fi; i < this.fxs.length; i++) {
      this.fxs[i].mesh.visible = false;
    }

    this.pool.flush();
    for (const a of usedActors) a.bind();
    for (const e of usedFx) e.bind();
    noInkFallback(this.parent);
  }
}
