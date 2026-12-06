import * as THREE from "three";
import { NOINK, rng } from "./rendering";
import type { V3 } from "./StudioCamera";

const _d = new THREE.Object3D();

export interface ImpactBurstOpts {
  origin: V3;
  /** world radius the shockwave ring reaches */
  radius?: number;
  shards?: number;
  color?: string;
  hdr?: number;
  size?: number;
  /** seconds the burst lives */
  life?: number;
  seed?: number;
}

/**
 * Deterministic comic impact: a billboarded expanding shockwave ring + flash
 * disc + ballistic debris shards. Fully frame-driven (no state, no timers),
 * all on the NOINK layer with HDR color so bloom catches it.
 */
export class ImpactBurst {
  readonly group = new THREE.Group();
  private ring: THREE.Mesh;
  private flash: THREE.Mesh;
  private shardMesh: THREE.InstancedMesh;
  private ringMat: THREE.MeshBasicMaterial;
  private flashMat: THREE.MeshBasicMaterial;
  private shardMat: THREE.MeshBasicMaterial;
  private radius: number;
  private life: number;
  private size: number;
  private seeds: { dir: THREE.Vector3; spd: number; spin: number; sz: number }[];

  constructor(parent: THREE.Object3D, opts: ImpactBurstOpts) {
    this.radius = opts.radius ?? 0.9;
    this.life = opts.life ?? 0.6;
    this.size = opts.size ?? 0.05;
    const col = new THREE.Color(opts.color ?? "#fff1c2").multiplyScalar(opts.hdr ?? 2.6);
    const mk = (opacity: number) =>
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
        fog: false,
      });
    this.ringMat = mk(1);
    this.flashMat = mk(1);
    this.shardMat = mk(1);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), this.ringMat);
    this.flash = new THREE.Mesh(new THREE.CircleGeometry(1, 28), this.flashMat);
    const n = opts.shards ?? 22;
    const r = rng(opts.seed ?? 77);
    this.seeds = Array.from({ length: n }, () => {
      const a = r() * Math.PI * 2;
      const e = (r() - 0.25) * 1.3;
      return {
        dir: new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).normalize(),
        spd: 0.8 + r() * 1.6,
        spin: (r() - 0.5) * 18,
        sz: 0.5 + r() * 0.9,
      };
    });
    this.shardMesh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1, 0), this.shardMat, n);
    this.shardMesh.frustumCulled = false;
    for (const o of [this.ring, this.flash, this.shardMesh]) {
      o.layers.set(NOINK);
      o.renderOrder = 50;
      this.group.add(o);
    }
    this.group.position.set(...opts.origin);
    this.group.visible = false;
    parent.add(this.group);
  }

  setOrigin(o: V3): void {
    this.group.position.set(...o);
  }

  /** f = current frame, f0 = trigger frame. Pass the camera to billboard the ring. */
  update(f: number, f0: number, camera?: THREE.Camera, fps = 30): void {
    const age = (f - f0) / fps;
    const u = age / this.life;
    this.group.visible = u >= 0 && u < 1;
    if (!this.group.visible) return;

    const out = 1 - Math.pow(1 - u, 3); // ease-out expansion
    const fade = Math.pow(1 - u, 1.6);
    if (camera) {
      this.ring.quaternion.copy(camera.quaternion);
      this.flash.quaternion.copy(camera.quaternion);
    }
    this.ring.scale.setScalar(Math.max(0.001, this.radius * out));
    this.ringMat.opacity = fade;
    const fu = Math.min(1, u / 0.28);
    this.flash.scale.setScalar(Math.max(0.001, this.radius * 0.55 * (0.4 + 0.6 * Math.sin(fu * Math.PI * 0.5))));
    this.flashMat.opacity = Math.max(0, 1 - fu) * 0.9;

    this.shardMat.opacity = fade;
    for (let i = 0; i < this.seeds.length; i++) {
      const s = this.seeds[i];
      const d = s.spd * this.radius * out * 1.25;
      _d.position.set(s.dir.x * d, s.dir.y * d - 0.9 * age * age, s.dir.z * d);
      _d.rotation.set(age * s.spin, age * s.spin * 0.7, 0);
      _d.scale.setScalar(Math.max(0.0001, this.size * s.sz * (1 - u * 0.8)));
      _d.updateMatrix();
      this.shardMesh.setMatrixAt(i, _d.matrix);
    }
    this.shardMesh.instanceMatrix.needsUpdate = true;
  }
}

/**
 * Deterministic light-intensity multipliers for practicals (~1.0 average).
 * candle/torch = irregular wind-driven flutter, neon = buzz with rare drop-outs,
 * fluorescent = startup stutter then steady hum, strobe = hard on/off.
 */
export function lightFlicker(
  tSec: number,
  style: "candle" | "torch" | "neon" | "fluorescent" | "strobe" = "candle",
  seed = 0
): number {
  const s = seed * 1.7;
  switch (style) {
    case "candle":
      return 1 + 0.07 * Math.sin(tSec * 13.1 + s) + 0.05 * Math.sin(tSec * 23.7 + s * 2) + 0.03 * Math.sin(tSec * 41 + s * 3);
    case "torch": {
      const gust = Math.max(0, Math.sin(tSec * 2.3 + s)) ** 6;
      return 1 + 0.12 * Math.sin(tSec * 17 + s) + 0.07 * Math.sin(tSec * 31 + s * 2) - 0.22 * gust;
    }
    case "neon": {
      const drop = Math.sin(tSec * 3.1 + s) > 0.985 ? 0.35 : 1;
      return (1 + 0.03 * Math.sin(tSec * 120 + s)) * drop;
    }
    case "fluorescent": {
      if (tSec < 0.5) return Math.sin(tSec * 60 + s) > 0.2 ? 1 : 0.15;
      return 1 + 0.015 * Math.sin(tSec * 100 + s);
    }
    case "strobe":
      return Math.sin(tSec * 40 + s) > 0 ? 1.6 : 0.05;
  }
}
