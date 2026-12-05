import * as THREE from "three";
import { NOINK, lam, ctex, rng } from "./rendering";
import type { V3 } from "./StudioCamera";

const _dummy = new THREE.Object3D();

export interface SparkEmitterOpts {
  origin: V3;
  count?: number;
  spread?: number;
  riseHeight?: number;
  speed?: number;
  color?: string;
  hdr?: number;
  size?: number;
  seed?: number;
}

/**
 * Deterministic frame-driven rising embers / sparks using InstancedMesh + HDR glow.
 */
export class SparkEmitter {
  readonly mesh: THREE.InstancedMesh;
  private origin: THREE.Vector3;
  private count: number;
  private spread: number;
  private riseHeight: number;
  private speed: number;
  private size: number;
  private seeds: { ph: number; ang: number; rad: number; freq: number; spd: number }[];

  constructor(parent: THREE.Object3D, opts: SparkEmitterOpts) {
    this.origin = new THREE.Vector3(...opts.origin);
    this.count = opts.count ?? 28;
    this.spread = opts.spread ?? 0.35;
    this.riseHeight = opts.riseHeight ?? 1.8;
    this.speed = opts.speed ?? 0.75;
    this.size = opts.size ?? 0.028;

    const r = rng(opts.seed ?? 42);
    this.seeds = Array.from({ length: this.count }, () => ({
      ph: r(),
      ang: r() * Math.PI * 2,
      rad: 0.2 + r() * 0.8,
      freq: 1.5 + r() * 2.5,
      spd: 0.75 + r() * 0.5,
    }));

    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(opts.color ?? "#ffaa33").multiplyScalar(opts.hdr ?? 3.2),
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), mat, this.count);
    this.mesh.layers.set(NOINK);
    this.mesh.frustumCulled = false;
    parent.add(this.mesh);
  }

  setOrigin(origin: V3): void {
    this.origin.set(...origin);
  }

  update(tSec: number, intensity = 1): void {
    const k = Math.max(0, intensity);
    this.mesh.visible = k > 0.01;
    if (!this.mesh.visible) return;

    for (let i = 0; i < this.count; i++) {
      const s = this.seeds[i];
      const life = (tSec * this.speed * s.spd + s.ph) % 1;
      const curl = s.ang + tSec * s.freq;
      const r = this.spread * s.rad * (0.35 + life * 0.9);
      const x = this.origin.x + Math.cos(curl) * r;
      const y = this.origin.y + life * this.riseHeight;
      const z = this.origin.z + Math.sin(curl) * r;
      const sc = this.size * Math.sin(life * Math.PI) * Math.min(1.2, k);
      _dummy.position.set(x, y, z);
      _dummy.rotation.set(tSec * 2 + i, curl, 0);
      _dummy.scale.setScalar(Math.max(0.0001, sc));
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export interface DustMotesOpts {
  center: V3;
  bounds?: V3;
  count?: number;
  color?: string;
  size?: number;
  seed?: number;
}

/**
 * Deterministic floating atmospheric dust motes inside a 3D volume.
 */
export class DustMotes {
  readonly mesh: THREE.InstancedMesh;
  private mat: THREE.MeshBasicMaterial;
  private center: THREE.Vector3;
  private bounds: THREE.Vector3;
  private count: number;
  private size: number;
  private motes: { bx: number; by: number; bz: number; ph: number; spd: number }[];

  constructor(parent: THREE.Object3D, opts: DustMotesOpts) {
    this.center = new THREE.Vector3(...opts.center);
    this.bounds = new THREE.Vector3(...(opts.bounds ?? [4, 2.5, 4]));
    this.count = opts.count ?? 45;
    this.size = opts.size ?? 0.018;

    const r = rng(opts.seed ?? 107);
    this.motes = Array.from({ length: this.count }, () => ({
      bx: (r() - 0.5) * 2,
      by: (r() - 0.5) * 2,
      bz: (r() - 0.5) * 2,
      ph: r() * Math.PI * 2,
      spd: 0.4 + r() * 0.7,
    }));

    this.mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(opts.color ?? "#ffe8b8").multiplyScalar(1.6),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 6), this.mat, this.count);
    this.mesh.layers.set(NOINK);
    this.mesh.frustumCulled = false;
    parent.add(this.mesh);
  }

  update(tSec: number, opacity = 0.55): void {
    this.mat.opacity = Math.max(0, Math.min(1, opacity));
    this.mesh.visible = this.mat.opacity > 0.01;
    if (!this.mesh.visible) return;

    for (let i = 0; i < this.count; i++) {
      const m = this.motes[i];
      const t = tSec * m.spd + m.ph;
      const x = this.center.x + m.bx * this.bounds.x * 0.5 + Math.sin(t * 0.9) * 0.14;
      const y = this.center.y + m.by * this.bounds.y * 0.5 + Math.cos(t * 0.7) * 0.12;
      const z = this.center.z + m.bz * this.bounds.z * 0.5 + Math.sin(t * 1.1) * 0.14;
      const pulse = 0.65 + 0.35 * Math.sin(t * 1.8);
      _dummy.position.set(x, y, z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(this.size * pulse);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export interface SmokePuffsOpts {
  origin: V3;
  count?: number;
  riseHeight?: number;
  spread?: number;
  speed?: number;
  color?: string;
  maxRadius?: number;
  seed?: number;
}

/**
 * Deterministic stylized cartoon smoke/steam puffs rising and tapering cleanly.
 */
export class SmokePuffs {
  readonly mesh: THREE.InstancedMesh;
  private mat: THREE.MeshBasicMaterial;
  private origin: THREE.Vector3;
  private count: number;
  private riseHeight: number;
  private spread: number;
  private speed: number;
  private maxRadius: number;
  private puffs: { ph: number; ang: number; spd: number }[];

  constructor(parent: THREE.Object3D, opts: SmokePuffsOpts) {
    this.origin = new THREE.Vector3(...opts.origin);
    this.count = opts.count ?? 12;
    this.riseHeight = opts.riseHeight ?? 1.6;
    this.spread = opts.spread ?? 0.25;
    this.speed = opts.speed ?? 0.42;
    this.maxRadius = opts.maxRadius ?? 0.18;

    const r = rng(opts.seed ?? 211);
    this.puffs = Array.from({ length: this.count }, (_, idx) => ({
      ph: idx / this.count,
      ang: r() * Math.PI * 2,
      spd: 0.85 + r() * 0.3,
    }));

    this.mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(opts.color ?? "#e2e8f0"),
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), this.mat, this.count);
    this.mesh.layers.set(NOINK);
    this.mesh.frustumCulled = false;
    parent.add(this.mesh);
  }

  update(tSec: number, intensity = 1): void {
    const k = Math.max(0, intensity);
    this.mat.opacity = 0.42 * Math.min(1, k);
    this.mesh.visible = k > 0.01;
    if (!this.mesh.visible) return;

    for (let i = 0; i < this.count; i++) {
      const p = this.puffs[i];
      const life = (tSec * this.speed * p.spd + p.ph) % 1;
      const sway = Math.sin(life * Math.PI * 2 + p.ang) * this.spread * life;
      const x = this.origin.x + sway;
      const y = this.origin.y + life * this.riseHeight;
      const z = this.origin.z + Math.cos(p.ang + life * 2) * this.spread * 0.5 * life;
      const sc = this.maxRadius * Math.sin(life * Math.PI) * (0.5 + 0.7 * life) * Math.min(1.2, k);
      _dummy.position.set(x, y, z);
      _dummy.rotation.set(life * 1.2, p.ang, 0);
      _dummy.scale.setScalar(Math.max(0.0001, sc));
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export interface DiegeticSignOpts {
  key: string;
  title: string;
  subtitle?: string;
  width?: number;
  height?: number;
  postHeight?: number;
  bgColor?: string;
  borderColor?: string;
  textColor?: string;
  accentColor?: string;
  woodColor?: string;
}

/**
 * Builds a 3D wooden diegetic sign with guaranteed front-facing, non-mirrored
 * UV-mapped canvas typography and solid wooden backing board.
 */
export function createDiegeticSign(opts: DiegeticSignOpts): THREE.Group {
  const w = opts.width ?? 1.25;
  const h = opts.height ?? 0.65;
  const postH = opts.postHeight ?? 1.15;
  const woodCol = opts.woodColor ?? "#6b482e";
  const bg = opts.bgColor ?? "#f5ebd4";
  const border = opts.borderColor ?? "#241726";
  const textCol = opts.textColor ?? "#241726";
  const accent = opts.accentColor ?? "#b83a2d";

  const g = new THREE.Group();

  // Wooden post
  const postMat = lam(`signWood_${woodCol}`, () => ({ color: woodCol }));
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, postH, 0.11), postMat);
  post.position.set(0, postH * 0.5, -0.04);
  post.castShadow = true;
  post.receiveShadow = true;
  g.add(post);

  // Solid wooden backing board (prevents mirrored text from behind)
  const board = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.06), postMat);
  board.position.set(0, postH, 0);
  board.castShadow = true;
  board.receiveShadow = true;
  g.add(board);

  // Front-facing painted canvas placard
  const tex = ctex(`sign|${opts.key}|${opts.title}|${opts.subtitle ?? ""}`, 512, 256, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = border;
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 492, 236);

    ctx.fillStyle = accent;
    ctx.fillRect(24, 24, 464, 16);

    ctx.fillStyle = textCol;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 58px 'Arial Black', Impact, sans-serif";
    ctx.fillText(opts.title, 256, opts.subtitle ? 116 : 136, 440);

    if (opts.subtitle) {
      ctx.fillStyle = accent;
      ctx.font = "800 32px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(opts.subtitle, 256, 188, 430);
    }

    // Corner brass rivets
    ctx.fillStyle = "#b88a3a";
    for (const [rx, ry] of [[32, 54], [480, 54], [32, 222], [480, 222]] as const) {
      ctx.beginPath();
      ctx.arc(rx, ry, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  tex.colorSpace = THREE.SRGBColorSpace;

  const faceMat = lam(`signFace_${opts.key}_${opts.title}`, () => ({ map: tex }));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  face.position.set(0, postH, 0.032);
  face.receiveShadow = true;
  g.add(face);

  return g;
}
