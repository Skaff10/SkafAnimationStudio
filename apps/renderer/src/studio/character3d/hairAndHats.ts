import * as THREE from "three";
import { twoTone } from "../rendering";
import {
  STUDIO_PLUM_INK,
  type HairSpec,
  type HatSpec,
  type OutlineSpec,
  type ResolvedBodyMetrics,
} from "./blueprints";

/**
 * Create a smooth-normal inverted-hull outline mesh (`THREE.BackSide`).
 * Averages normals across co-located vertices so UV seams never split.
 */
export function createInvertedHullOutline(
  sourceGeo: THREE.BufferGeometry,
  thickness: number,
  color: string,
): THREE.Mesh {
  const geo = sourceGeo.clone();
  const pos = geo.getAttribute("position");
  const norm = geo.getAttribute("normal");

  if (pos && norm) {
    const accum = new Map<string, [number, number, number]>();
    for (let i = 0; i < pos.count; i++) {
      const key = `${Math.round(pos.getX(i) * 1000)},${Math.round(
        pos.getY(i) * 1000,
      )},${Math.round(pos.getZ(i) * 1000)}`;
      let entry = accum.get(key);
      if (!entry) {
        entry = [0, 0, 0];
        accum.set(key, entry);
      }
      entry[0] += norm.getX(i);
      entry[1] += norm.getY(i);
      entry[2] += norm.getZ(i);
    }

    for (let i = 0; i < pos.count; i++) {
      const key = `${Math.round(pos.getX(i) * 1000)},${Math.round(
        pos.getY(i) * 1000,
      )},${Math.round(pos.getZ(i) * 1000)}`;
      const avg = accum.get(key)!;
      const len = Math.hypot(avg[0], avg[1], avg[2]) || 1;
      pos.setXYZ(
        i,
        pos.getX(i) + (avg[0] / len) * thickness,
        pos.getY(i) + (avg[1] / len) * thickness,
        pos.getZ(i) + (avg[2] / len) * thickness,
      );
    }
    pos.needsUpdate = true;
  }

  const mat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.BackSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

/**
 * Reference-matched 512x512 hair texture:
 * - Crisp dark ink hairline border at the bottom edge (v in [0.92, 1.0])
 * - Smooth curved ink part/flow lines (never noisy grid lines)
 * - Glossy curved toon highlight band
 * - Style-specific surface detailing (curl arcs for fade_puffs, wave flow for wavy_undercut)
 */
function createReferenceHairTexture(
  hair: HairSpec,
  inkColor = STUDIO_PLUM_INK,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  // Clean soft vertical toon gradient
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, "#FFFFFF");
  grad.addColorStop(0.68, "#F5F3F7");
  grad.addColorStop(0.91, "#E5E0EC");
  grad.addColorStop(1, "#D2CBD9");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Clean glossy curved highlight arc across upper crown
  if (hair.highlightColor) {
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.34)";
    ctx.lineWidth = 22;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(size * 0.14, size * 0.24);
    ctx.quadraticCurveTo(size * 0.5, size * 0.14, size * 0.86, size * 0.24);
    ctx.stroke();
    ctx.restore();
  }

  // Etched dark ink flow & part lines
  ctx.save();
  ctx.strokeStyle = inkColor;
  ctx.globalAlpha = 0.34;
  ctx.lineCap = "round";

  if (hair.archetype === "fade_puffs") {
    // Soft fade shading at bottom + subtle curved curl-texture arcs on crown
    ctx.lineWidth = 5;
    for (let row = 0; row < 4; row++) {
      const y = 76 + row * 68;
      for (let col = 0; col < 6; col++) {
        const x = 44 + col * 82 + (row % 2) * 34;
        ctx.beginPath();
        ctx.arc(x, y, 20, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      }
    }
  } else if (hair.archetype === "wavy_undercut") {
    // Sleek swept-back wave lines
    ctx.lineWidth = 6;
    for (let i = 0; i < 4; i++) {
      const y = 84 + i * 74;
      ctx.beginPath();
      ctx.moveTo(40, y + 26);
      ctx.bezierCurveTo(180, y - 34, 330, y + 28, 472, y - 16);
      ctx.stroke();
    }
  } else {
    // Classic reference smooth curved part/flow lines radiating from crown
    const lines = Math.min(4, Math.max(2, hair.contourLines ?? 3));
    ctx.lineWidth = 6;
    for (let i = 0; i < lines; i++) {
      const x0 = 110 + i * 110;
      ctx.beginPath();
      ctx.moveTo(x0, 32);
      ctx.quadraticCurveTo(x0 + 36, size * 0.45, x0 + 18, size * 0.86);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Crisp dark plum-ink hairline border along the bottom edge
  ctx.fillStyle = inkColor;
  ctx.fillRect(0, size * 0.935, size, size * 0.065);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createChefToqueTexture(
  inkColor = STUDIO_PLUM_INK,
): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = inkColor;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  for (let i = 1; i < 8; i++) {
    const x = (i / 8) * w;
    ctx.beginPath();
    ctx.moveTo(x, 28);
    ctx.lineTo(x, h - 22);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * High-resolution, smooth vertex-sculpted hair cap with solid inward lip
 * and outward CCW winding (`indices.push(a, d, b, b, d, c)`).
 */
function createReferenceHairCap(
  rx: number,
  ry: number,
  rz: number,
  lipThickness: number,
  hairlineTheta: (phi: number) => number,
  sculpt: (phi: number, theta: number, vNorm: number) => number,
): THREE.BufferGeometry {
  const segU = 48;
  const segV = 20;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const totalRings = segV + 2;
  for (let iv = 0; iv < totalRings; iv++) {
    const isInnerLip = iv === totalRings - 1;
    const vNorm = isInnerLip ? 1 : iv / segV;
    const lipOffset = isInnerLip ? -lipThickness : 0;

    for (let iu = 0; iu <= segU; iu++) {
      const uNorm = iu / segU;
      const phi = uNorm * Math.PI * 2;
      const maxTheta = hairlineTheta(phi);
      const theta = vNorm * maxTheta;
      const disp = isInnerLip ? 0 : sculpt(phi, theta, vNorm);

      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const x = (rx + disp + lipOffset) * sinT * Math.cos(phi);
      const y = (ry + disp + lipOffset) * cosT;
      const z = (rz + disp + lipOffset) * sinT * Math.sin(phi);

      positions.push(x, y, z);
      uvs.push(uNorm, vNorm);
    }
  }

  const row = segU + 1;
  for (let iv = 0; iv < totalRings - 1; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * row + iu;
      const b = (iv + 1) * row + iu;
      const c = (iv + 1) * row + (iu + 1);
      const d = iv * row + (iu + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Create a tapered curved lock for subtle side-swept bangs or rear fringe.
 */
function createTaperedLockGeometry(
  points: THREE.Vector3[],
  rStart: number,
  rMid: number,
  rEnd: number,
  tubularSegments = 14,
  radialSegments = 10,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const pt = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, pt);
    const radius =
      u < 0.5
        ? THREE.MathUtils.lerp(rStart, rMid, u * 2)
        : THREE.MathUtils.lerp(rMid, rEnd, (u - 0.5) * 2);

    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const cos = Math.cos(v);
      const sin = Math.sin(v);
      positions.push(
        pt.x + radius * (cos * N.x + sin * B.x),
        pt.y + radius * (cos * N.y + sin * B.y),
        pt.z + radius * (cos * N.z + sin * B.z),
      );
      uvs.push(j / radialSegments, u);
    }
  }

  const row = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function addOutlinedMesh(
  group: THREE.Group,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  outline: OutlineSpec,
  thickness: number,
  pos?: [number, number, number],
  rot?: [number, number, number],
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (pos) mesh.position.set(pos[0], pos[1], pos[2]);
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);

  const hull = createInvertedHullOutline(geo, thickness, outline.color);
  if (pos) hull.position.set(pos[0], pos[1], pos[2]);
  if (rot) hull.rotation.set(rot[0], rot[1], rot[2]);

  group.add(mesh, hull);
  return mesh;
}

/** Smooth angular distance on [0, 2PI). */
const angDist = (a: number, b: number) => {
  const d = Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  return d;
};

/**
 * Build sleek, reference-matched 3D hair group + inverted-hull outlines on HeadPivot.
 */
export function buildHairGroup(
  hair: HairSpec,
  metrics: ResolvedBodyMetrics,
  outline: OutlineSpec,
): THREE.Group {
  const group = new THREE.Group();
  group.name = "HairGroup";
  if (hair.archetype === "none") return group;

  const H = metrics.H;
  const rx = metrics.headRadiusX * (hair.shellRadiusScale ?? 1.045);
  const ry = metrics.headRadiusY * (hair.shellRadiusScale ?? 1.045);
  const rz = metrics.headRadiusZ * (hair.shellRadiusScale ?? 1.045);
  const lip = (hair.lipThicknessH ?? 0.03) * H;
  const t = metrics.outlineThickness;

  const tex = createReferenceHairTexture(hair, outline.color);
  const hairMat = twoTone(
    new THREE.MeshLambertMaterial({
      color: hair.color,
      map: tex,
    }),
  );

  // Base hairline interpolation helper (phi = PI/2 is +Z front, 3PI/2 is -Z back)
  const makeHairline =
    (
      frontDeg: number,
      sideDeg: number,
      backDeg: number,
      notchPhi?: number,
      notchDepth = 0,
    ) =>
    (phi: number) => {
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);
      const fW = Math.max(0, sinP);
      const bW = Math.max(0, -sinP);
      const sW = Math.abs(cosP) * 0.65;
      const sum = fW + bW + sW;
      const baseDeg =
        (fW * frontDeg + bW * backDeg + sW * sideDeg) / Math.max(1e-4, sum);
      const notch =
        notchPhi !== undefined
          ? notchDepth * Math.exp(-Math.pow(angDist(phi, notchPhi), 2) * 18)
          : 0;
      return THREE.MathUtils.degToRad(baseDeg) - notch;
    };

  switch (hair.archetype) {
    case "tousled_sweep": {
      // Bob: Classic reference side-parted dome with diagonal forehead notch + tousled crown lift
      const hairline = makeHairline(58, 86, 102, Math.PI * 0.5 - 0.34, 0.14);
      const cap = createReferenceHairCap(
        rx,
        ry,
        rz,
        lip,
        hairline,
        (phi, _theta, vNorm) => {
          const crownFade = Math.sin(vNorm * Math.PI * 0.85);
          const sweep = Math.max(0, Math.sin(phi)) * 0.045 * H * crownFade;
          const crownLift = (1 - vNorm) * 0.055 * H;
          return sweep + crownLift;
        },
      );
      addOutlinedMesh(group, cap, hairMat, outline, t);
      break;
    }

    case "fade_puffs": {
      // Jack: Sleek modern high-top fade — tight sides + cohesive rounded high-top crown
      const hairline = makeHairline(52, 70, 88);
      const cap = createReferenceHairCap(
        rx * 0.99,
        ry * 0.99,
        rz * 0.99,
        lip,
        hairline,
        (phi, _theta, vNorm) => {
          // Tight sides, smoothly rising into a rounded high-top dome on top
          const topWeight = Math.pow(Math.max(0, 1 - vNorm * 1.15), 1.3);
          const ripple =
            Math.sin(phi * 6) *
            Math.sin(vNorm * Math.PI) *
            0.012 *
            H *
            topWeight;
          return topWeight * 0.125 * H + ripple;
        },
      );
      addOutlinedMesh(group, cap, hairMat, outline, t);
      break;
    }

    case "wavy_undercut": {
      // Cal: Tight undercut sides & back + sleek sculpted swept-back wave crest
      const hairline = makeHairline(56, 74, 94, Math.PI * 0.5 + 0.38, 0.11);
      const cap = createReferenceHairCap(
        rx * 0.99,
        ry * 0.99,
        rz * 0.99,
        lip,
        hairline,
        (phi, _theta, vNorm) => {
          // Bold swept-back wave ridge concentrated on top-front
          const topMask = Math.pow(Math.max(0, 1 - vNorm * 1.1), 1.2);
          const frontBias = 0.65 + 0.35 * Math.sin(phi);
          return topMask * frontBias * 0.155 * H;
        },
      );
      addOutlinedMesh(group, cap, hairMat, outline, t);
      break;
    }

    case "balding": {
      // Clean sculpted side temple fringes + wrapped rear nape collar
      const rearPts = [
        new THREE.Vector3(-0.43 * H, 0.12 * H, 0.14 * H),
        new THREE.Vector3(-0.48 * H, 0.08 * H, -0.06 * H),
        new THREE.Vector3(-0.34 * H, 0.05 * H, -0.36 * H),
        new THREE.Vector3(0, 0.04 * H, -0.47 * H),
        new THREE.Vector3(0.34 * H, 0.05 * H, -0.36 * H),
        new THREE.Vector3(0.48 * H, 0.08 * H, -0.06 * H),
        new THREE.Vector3(0.43 * H, 0.12 * H, 0.14 * H),
      ];
      addOutlinedMesh(
        group,
        createTaperedLockGeometry(
          rearPts,
          0.04 * H,
          0.072 * H,
          0.04 * H,
          22,
          10,
        ),
        hairMat,
        outline,
        t * 0.85,
      );
      break;
    }

    case "side_part": {
      const hairline = makeHairline(60, 84, 102, Math.PI * 0.5 - 0.32, 0.13);
      const cap = createReferenceHairCap(rx, ry, rz, lip, hairline, () => 0);
      addOutlinedMesh(group, cap, hairMat, outline, t);
      break;
    }

    case "tufted": {
      const hairline = makeHairline(58, 82, 100);
      const cap = createReferenceHairCap(
        rx,
        ry,
        rz,
        lip,
        hairline,
        (phi, _theta, vNorm) => {
          const crown = Math.pow(Math.max(0, 1 - vNorm * 1.4), 1.5);
          return crown * (0.08 * H + 0.04 * H * Math.cos(phi * 3));
        },
      );
      addOutlinedMesh(group, cap, hairMat, outline, t);
      break;
    }

    case "pompadour": {
      const hairline = makeHairline(56, 80, 100);
      const cap = createReferenceHairCap(
        rx,
        ry,
        rz,
        lip,
        hairline,
        (phi, _theta, vNorm) => {
          const frontPeak =
            Math.pow(Math.max(0, Math.sin(phi)), 2) *
            Math.sin(vNorm * Math.PI * 0.9);
          return frontPeak * 0.16 * H;
        },
      );
      addOutlinedMesh(group, cap, hairMat, outline, t);
      break;
    }

    case "bun": {
      const hairline = makeHairline(60, 84, 102, Math.PI * 0.5, 0.1);
      const cap = createReferenceHairCap(rx, ry, rz, lip, hairline, () => 0);
      addOutlinedMesh(group, cap, hairMat, outline, t);
      const bunGeo = new THREE.SphereGeometry(0.18 * H, 18, 14);
      addOutlinedMesh(group, bunGeo, hairMat, outline, t, [
        0,
        0.5 * H,
        -0.16 * H,
      ]);
      if (hair.bunPinColor) {
        const pinMat = twoTone(
          new THREE.MeshLambertMaterial({ color: hair.bunPinColor }),
        );
        const pinGeo = new THREE.CylinderGeometry(
          0.015 * H,
          0.015 * H,
          0.46 * H,
          8,
        );
        addOutlinedMesh(
          group,
          pinGeo,
          pinMat,
          outline,
          t * 0.6,
          [0, 0.5 * H, -0.16 * H],
          [0, 0, Math.PI * 0.32],
        );
      }
      break;
    }

    case "long_flow": {
      const hairline = makeHairline(56, 108, 128, Math.PI * 0.5 - 0.16, 0.14);
      const cap = createReferenceHairCap(
        rx * 1.02,
        ry * 1.02,
        rz * 1.02,
        lip,
        hairline,
        (_phi, _theta, vNorm) => {
          const crownLift = (1 - vNorm) * 0.06 * H;
          const sideVol = Math.sin(vNorm * Math.PI * 0.85) * 0.03 * H;
          return crownLift + sideVol;
        },
      );
      addOutlinedMesh(group, cap, hairMat, outline, t);

      for (const side of [-1, 1] as const) {
        const frontSidePts = [
          new THREE.Vector3(side * 0.44 * H, 0.22 * H, 0.18 * H),
          new THREE.Vector3(side * 0.54 * H, -0.08 * H, 0.14 * H),
          new THREE.Vector3(side * 0.57 * H, -0.36 * H, 0.06 * H),
          new THREE.Vector3(side * 0.52 * H, -0.6 * H, 0.02 * H),
        ];
        addOutlinedMesh(
          group,
          createTaperedLockGeometry(
            frontSidePts,
            0.085 * H,
            0.115 * H,
            0.045 * H,
          ),
          hairMat,
          outline,
          t * 0.9,
        );

        const midSidePts = [
          new THREE.Vector3(side * 0.48 * H, 0.16 * H, -0.08 * H),
          new THREE.Vector3(side * 0.56 * H, -0.14 * H, -0.12 * H),
          new THREE.Vector3(side * 0.56 * H, -0.44 * H, -0.16 * H),
          new THREE.Vector3(side * 0.48 * H, -0.64 * H, -0.18 * H),
        ];
        addOutlinedMesh(
          group,
          createTaperedLockGeometry(midSidePts, 0.09 * H, 0.125 * H, 0.05 * H),
          hairMat,
          outline,
          t * 0.9,
        );
      }

      for (const xFrac of [-0.36, -0.18, 0, 0.18, 0.36]) {
        const rearPts = [
          new THREE.Vector3(xFrac * H, 0.14 * H, -0.34 * H),
          new THREE.Vector3(xFrac * 1.12 * H, -0.16 * H, -0.46 * H),
          new THREE.Vector3(xFrac * 1.15 * H, -0.44 * H, -0.45 * H),
          new THREE.Vector3(xFrac * 1.08 * H, -0.66 * H, -0.4 * H),
        ];
        addOutlinedMesh(
          group,
          createTaperedLockGeometry(rearPts, 0.1 * H, 0.135 * H, 0.065 * H),
          hairMat,
          outline,
          t * 0.9,
        );
      }
      break;
    }
  }

  return group;
}

/**
 * Build oversized modular hat group pitched backward (-10° default) so eyebrows stay legible.
 */
export function buildHatGroup(
  hat: HatSpec,
  metrics: ResolvedBodyMetrics,
  outline: OutlineSpec,
): THREE.Group {
  const group = new THREE.Group();
  group.name = "HatMount";
  if (hat.archetype === "none") return group;

  const H = metrics.H;
  const sc = hat.scale ?? 1.18;
  const t = metrics.outlineThickness;
  group.position.set(0, metrics.headRadiusY * 0.56, -0.04 * H);
  group.rotation.x = THREE.MathUtils.degToRad(hat.pitchDeg ?? -10);
  group.scale.setScalar(sc);

  const mainMat = twoTone(new THREE.MeshLambertMaterial({ color: hat.color }));
  const accentMat = twoTone(
    new THREE.MeshLambertMaterial({ color: hat.accentColor ?? hat.color }),
  );

  switch (hat.archetype) {
    case "cap": {
      const dome = new THREE.SphereGeometry(
        0.45 * H,
        20,
        12,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.5,
      );
      addOutlinedMesh(group, dome, mainMat, outline, t);
      const visor = new THREE.CylinderGeometry(
        0.42 * H,
        0.44 * H,
        0.04 * H,
        16,
        1,
        false,
        -0.9,
        1.8,
      );
      addOutlinedMesh(group, visor, accentMat, outline, t * 0.8, [
        0,
        0.02 * H,
        0.24 * H,
      ]);
      break;
    }

    case "beanie": {
      const dome = new THREE.SphereGeometry(
        0.45 * H,
        20,
        12,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.55,
      );
      addOutlinedMesh(group, dome, mainMat, outline, t);
      const cuff = new THREE.TorusGeometry(0.44 * H, 0.075 * H, 8, 20);
      cuff.rotateX(Math.PI * 0.5);
      addOutlinedMesh(group, cuff, accentMat, outline, t * 0.85, [
        0,
        0.02 * H,
        0,
      ]);
      const pom = new THREE.SphereGeometry(0.11 * H, 12, 10);
      addOutlinedMesh(group, pom, accentMat, outline, t * 0.8, [
        0,
        0.48 * H,
        0,
      ]);
      break;
    }

    case "chef_toque": {
      const band = new THREE.CylinderGeometry(0.41 * H, 0.4 * H, 0.22 * H, 20);
      addOutlinedMesh(group, band, mainMat, outline, t, [0, 0.09 * H, 0]);
      const pleatMat = twoTone(
        new THREE.MeshLambertMaterial({
          color: hat.color,
          map: createChefToqueTexture(outline.color),
        }),
      );
      const puff = new THREE.SphereGeometry(0.48 * H, 24, 14);
      puff.scale(1.04, 0.72, 1.04);
      addOutlinedMesh(group, puff, pleatMat, outline, t, [0, 0.34 * H, 0]);
      break;
    }

    case "stetson": {
      const brim = new THREE.CylinderGeometry(0.74 * H, 0.76 * H, 0.04 * H, 22);
      addOutlinedMesh(group, brim, mainMat, outline, t, [0, 0.02 * H, 0]);
      const crown = new THREE.CylinderGeometry(
        0.34 * H,
        0.42 * H,
        0.36 * H,
        18,
      );
      addOutlinedMesh(group, crown, mainMat, outline, t, [0, 0.2 * H, 0]);
      const band = new THREE.CylinderGeometry(0.43 * H, 0.43 * H, 0.07 * H, 18);
      addOutlinedMesh(group, band, accentMat, outline, t * 0.7, [
        0,
        0.06 * H,
        0,
      ]);
      break;
    }

    case "police_cap": {
      const band = new THREE.CylinderGeometry(0.43 * H, 0.43 * H, 0.14 * H, 18);
      addOutlinedMesh(group, band, accentMat, outline, t, [0, 0.07 * H, 0]);
      const top = new THREE.CylinderGeometry(0.49 * H, 0.43 * H, 0.18 * H, 18);
      addOutlinedMesh(group, top, mainMat, outline, t, [0, 0.22 * H, 0]);
      const visor = new THREE.CylinderGeometry(
        0.42 * H,
        0.44 * H,
        0.03 * H,
        14,
        1,
        false,
        -0.8,
        1.6,
      );
      addOutlinedMesh(group, visor, accentMat, outline, t * 0.8, [
        0,
        0.01 * H,
        0.22 * H,
      ]);
      break;
    }

    case "helmet": {
      const dome = new THREE.SphereGeometry(
        0.48 * H,
        20,
        12,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.56,
      );
      addOutlinedMesh(group, dome, mainMat, outline, t);
      break;
    }
  }

  return group;
}
