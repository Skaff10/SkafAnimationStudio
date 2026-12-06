import * as THREE from "three";
import { twoTone } from "../rendering";
import type { LimbStyleSpec, ResolvedBodyMetrics } from "./blueprints";

const _dir = new THREE.Vector3();
const _pole = new THREE.Vector3();
const _ortho = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _prevTangent = new THREE.Vector3();
const _normal = new THREE.Vector3();
const _binormal = new THREE.Vector3();
const _rotAxis = new THREE.Vector3();
const _rotQuat = new THREE.Quaternion();
const _upFallback = new THREE.Vector3(0, 1, 0);
const _xFallback = new THREE.Vector3(1, 0, 0);
const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _p2 = new THREE.Vector3();
const _p3 = new THREE.Vector3();
const _p4 = new THREE.Vector3();
const _toeVec = new THREE.Vector3();
const _euler = new THREE.Euler();

/**
 * Analytical 2-bone IK solver writing into pre-allocated `outMid` and `outEnd`.
 * Supports optional rubber-hose stretch up to `maxStretch` (default 1.35x).
 */
export function solveTwoBoneIK(
  root: THREE.Vector3,
  target: THREE.Vector3,
  poleDir: THREE.Vector3,
  l1: number,
  l2: number,
  allowStretch: boolean,
  maxStretch: number,
  outMid: THREE.Vector3,
  outEnd: THREE.Vector3
): void {
  _dir.subVectors(target, root);
  const rawDist = _dir.length();
  const minDist = Math.abs(l1 - l2) + 1e-4;
  const restMax = l1 + l2;
  const maxDist = allowStretch ? restMax * maxStretch : restMax * 0.998;

  if (rawDist < 1e-5) {
    _dir.set(0, -1, 0);
  } else {
    _dir.divideScalar(rawDist);
  }

  const d = Math.max(minDist, Math.min(maxDist, rawDist));
  outEnd.copy(root).addScaledVector(_dir, d);

  let seg1 = l1;
  let seg2 = l2;
  if (allowStretch && d > restMax * 0.998) {
    const scale = d / (restMax * 0.998);
    seg1 *= scale;
    seg2 *= scale;
  }

  // Orthogonalize poleDir against limb direction
  _pole.copy(poleDir);
  if (_pole.lengthSq() < 1e-6) _pole.set(0, 0, 1);
  _pole.normalize();
  _ortho.copy(_pole).addScaledVector(_dir, -_pole.dot(_dir));
  if (_ortho.lengthSq() < 1e-6) {
    _ortho.crossVectors(_dir, Math.abs(_dir.y) < 0.9 ? _upFallback : _xFallback);
  }
  _ortho.normalize();

  const cosA = Math.max(
    -1,
    Math.min(1, (seg1 * seg1 + d * d - seg2 * seg2) / (2 * seg1 * d))
  );
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  outMid
    .copy(root)
    .addScaledVector(_dir, seg1 * cosA)
    .addScaledVector(_ortho, seg1 * sinA);
}

/**
 * Pre-allocate a tube BufferGeometry once; updated in-place every frame with zero GC.
 */
export function createPreallocatedTubeGeometry(
  tubularSegments: number,
  radialSegments: number
): THREE.BufferGeometry {
  const ringVerts = radialSegments + 1;
  const vertCount = (tubularSegments + 1) * ringVerts;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const indices: number[] = [];

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

/**
 * Evaluate Catmull-Rom / quadratic-blended spline points into `outCenters` and
 * update pre-allocated tube vertex & normal buffers in-place via parallel transport.
 */
function updateTubeFromCenters(
  geo: THREE.BufferGeometry,
  centers: THREE.Vector3[],
  tubularSegments: number,
  radialSegments: number,
  radius: number
): void {
  const posAttr = geo.getAttribute("position") as THREE.BufferAttribute;
  const normAttr = geo.getAttribute("normal") as THREE.BufferAttribute;
  const posArr = posAttr.array as Float32Array;
  const normArr = normAttr.array as Float32Array;
  const ringVerts = radialSegments + 1;

  for (let i = 0; i <= tubularSegments; i++) {
    const c = centers[i];
    if (i === 0) {
      _tangent.subVectors(centers[1], centers[0]);
    } else if (i === tubularSegments) {
      _tangent.subVectors(centers[i], centers[i - 1]);
    } else {
      _tangent.subVectors(centers[i + 1], centers[i - 1]);
    }
    if (_tangent.lengthSq() < 1e-8) _tangent.set(0, -1, 0);
    _tangent.normalize();

    if (i === 0) {
      _normal.crossVectors(
        _tangent,
        Math.abs(_tangent.y) < 0.9 ? _upFallback : _xFallback
      );
      _normal.normalize();
    } else {
      _rotAxis.crossVectors(_prevTangent, _tangent);
      const axisLen = _rotAxis.length();
      if (axisLen > 1e-6) {
        _rotAxis.divideScalar(axisLen);
        const angle = Math.acos(
          Math.max(-1, Math.min(1, _prevTangent.dot(_tangent)))
        );
        _rotQuat.setFromAxisAngle(_rotAxis, angle);
        _normal.applyQuaternion(_rotQuat).normalize();
      }
    }
    _prevTangent.copy(_tangent);
    _binormal.crossVectors(_tangent, _normal).normalize();

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const cos = Math.cos(v);
      const sin = Math.sin(v);
      const nx = _normal.x * cos + _binormal.x * sin;
      const ny = _normal.y * cos + _binormal.y * sin;
      const nz = _normal.z * cos + _binormal.z * sin;

      const idx = (i * ringVerts + j) * 3;
      normArr[idx] = nx;
      normArr[idx + 1] = ny;
      normArr[idx + 2] = nz;

      posArr[idx] = c.x + radius * nx;
      posArr[idx + 1] = c.y + radius * ny;
      posArr[idx + 2] = c.z + radius * nz;
    }
  }

  posAttr.needsUpdate = true;
  normAttr.needsUpdate = true;
  geo.computeBoundingSphere();
}

function samplePolyline(
  pts: THREE.Vector3[],
  out: THREE.Vector3[],
  segments: number
): void {
  const n = pts.length - 1;
  for (let i = 0; i <= segments; i++) {
    const u = (i / segments) * n;
    const seg = Math.min(n - 1, Math.floor(u));
    const t = u - seg;
    // Catmull-Rom over clamped neighbors for smooth rounded hinges
    const pm = pts[Math.max(0, seg - 1)];
    const p0 = pts[seg];
    const p1 = pts[seg + 1];
    const p2 = pts[Math.min(n, seg + 2)];
    const t2 = t * t;
    const t3 = t2 * t;
    out[i].set(
      0.5 *
        (2 * p0.x +
          (-pm.x + p1.x) * t +
          (2 * pm.x - 5 * p0.x + 4 * p1.x - p2.x) * t2 +
          (-pm.x + 3 * p0.x - 3 * p1.x + p2.x) * t3),
      0.5 *
        (2 * p0.y +
          (-pm.y + p1.y) * t +
          (2 * pm.y - 5 * p0.y + 4 * p1.y - p2.y) * t2 +
          (-pm.y + 3 * p0.y - 3 * p1.y + p2.y) * t3),
      0.5 *
        (2 * p0.z +
          (-pm.z + p1.z) * t +
          (2 * pm.z - 5 * p0.z + 4 * p1.z - p2.z) * t2 +
          (-pm.z + 3 * p0.z - 3 * p1.z + p2.z) * t3)
    );
  }
}

export class ArmRig3D {
  readonly group = new THREE.Group();
  readonly propSocket = new THREE.Group();
  readonly side: -1 | 1;

  private readonly tubeGeo: THREE.BufferGeometry;
  private readonly tubeMesh: THREE.Mesh;
  private readonly nubMesh: THREE.Mesh;
  private readonly mittenMesh: THREE.Mesh;
  private readonly mat: THREE.Material;
  private readonly nubGeo: THREE.BufferGeometry;
  private readonly mittenGeo: THREE.BufferGeometry;
  private readonly wristGroup?: THREE.Group;

  private readonly tubularSegments = 16;
  private readonly radialSegments = 8;
  private readonly centers: THREE.Vector3[];
  private readonly elbow = new THREE.Vector3();
  private readonly hand = new THREE.Vector3();
  private readonly bezierCtrl = new THREE.Vector3();
  private readonly sharpPts: THREE.Vector3[];
  private readonly sharpCenters: THREE.Vector3[];
  private readonly armLength: number;
  private readonly limbRadius: number;

  constructor(
    side: -1 | 1,
    metrics: ResolvedBodyMetrics,
    style: LimbStyleSpec
  ) {
    this.side = side;
    this.armLength = metrics.armLength;
    this.limbRadius = metrics.limbRadius;
    this.group.name = side < 0 ? "LeftArmRig" : "RightArmRig";
    this.propSocket.name = side < 0 ? "PropSocketL" : "PropSocketR";

    this.mat = twoTone(
      new THREE.MeshLambertMaterial({ color: style.color })
    );

    this.tubeGeo = createPreallocatedTubeGeometry(
      this.tubularSegments,
      this.radialSegments
    );
    this.tubeMesh = new THREE.Mesh(this.tubeGeo, this.mat);
    this.tubeMesh.castShadow = true;
    this.tubeMesh.receiveShadow = true;

    this.nubGeo = new THREE.SphereGeometry(this.limbRadius * 1.15, 10, 8);
    this.nubMesh = new THREE.Mesh(this.nubGeo, this.mat);
    this.nubMesh.castShadow = true;

    this.mittenGeo = new THREE.SphereGeometry(this.limbRadius * 1.9, 12, 10);
    this.mittenGeo.scale(1.0, 0.65, 1.25);
    this.mittenMesh = new THREE.Mesh(this.mittenGeo, this.mat);
    this.mittenMesh.visible = false;
    this.mittenMesh.castShadow = true;

    this.group.add(this.tubeMesh, this.nubMesh, this.mittenMesh, this.propSocket);

    if (
      style.wristAccessory &&
      ((side < 0 && style.wristAccessory.side === "left") ||
        (side > 0 && style.wristAccessory.side === "right"))
    ) {
      const wg = new THREE.Group();
      const bandMat = twoTone(
        new THREE.MeshLambertMaterial({ color: style.wristAccessory.bandColor })
      );
      const dialMat = twoTone(
        new THREE.MeshLambertMaterial({ color: style.wristAccessory.dialColor })
      );
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(
          this.limbRadius * 1.32,
          this.limbRadius * 1.32,
          this.limbRadius * 1.1,
          10
        ),
        bandMat
      );
      const dial = new THREE.Mesh(
        new THREE.CylinderGeometry(
          this.limbRadius * 0.9,
          this.limbRadius * 0.9,
          this.limbRadius * 0.4,
          10
        ),
        dialMat
      );
      dial.position.z = this.limbRadius * 1.15;
      dial.rotation.x = Math.PI * 0.5;
      wg.add(band, dial);
      this.group.add(wg);
      this.wristGroup = wg;
    }

    this.centers = Array.from(
      { length: this.tubularSegments + 1 },
      () => new THREE.Vector3()
    );
    this.sharpCenters = Array.from(
      { length: this.tubularSegments + 1 },
      () => new THREE.Vector3()
    );
    this.sharpPts = [
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
    ];
  }

  setHandMode(mode: "nub" | "mitten"): void {
    this.nubMesh.visible = mode === "nub";
    this.mittenMesh.visible = mode === "mitten";
  }

  /**
   * Update arm curve in-place. `sharpness`: 0 = smooth noodle Bezier, 1 = crisp 2-bone IK.
   */
  update(
    shoulderPos: THREE.Vector3,
    targetPos: THREE.Vector3,
    poleDir: THREE.Vector3,
    sharpness = 0.35,
    allowStretch = false
  ): void {
    const half = this.armLength * 0.5;
    solveTwoBoneIK(
      shoulderPos,
      targetPos,
      poleDir,
      half,
      half,
      allowStretch,
      1.35,
      this.elbow,
      this.hand
    );

    // 1. Noodle Quadratic Bezier control point (pushed slightly so midpoint passes near elbow)
    this.bezierCtrl
      .copy(this.elbow)
      .multiplyScalar(2)
      .sub(_p0.addVectors(shoulderPos, this.hand).multiplyScalar(0.5));

    for (let i = 0; i <= this.tubularSegments; i++) {
      const t = i / this.tubularSegments;
      const s = 1 - t;
      this.centers[i].set(
        s * s * shoulderPos.x + 2 * s * t * this.bezierCtrl.x + t * t * this.hand.x,
        s * s * shoulderPos.y + 2 * s * t * this.bezierCtrl.y + t * t * this.hand.y,
        s * s * shoulderPos.z + 2 * s * t * this.bezierCtrl.z + t * t * this.hand.z
      );
    }

    // 2. Articulated IK spline blended by `sharpness`
    const k = Math.max(0, Math.min(1, sharpness));
    if (k > 0.001) {
      this.sharpPts[0].copy(shoulderPos);
      this.sharpPts[1].lerpVectors(shoulderPos, this.elbow, 0.72);
      this.sharpPts[2].copy(this.elbow);
      this.sharpPts[3].lerpVectors(this.elbow, this.hand, 0.28);
      this.sharpPts[4].copy(this.hand);
      samplePolyline(this.sharpPts, this.sharpCenters, this.tubularSegments);
      for (let i = 0; i <= this.tubularSegments; i++) {
        this.centers[i].lerp(this.sharpCenters[i], k);
      }
    }

    updateTubeFromCenters(
      this.tubeGeo,
      this.centers,
      this.tubularSegments,
      this.radialSegments,
      this.limbRadius
    );

    this.nubMesh.position.copy(this.hand);
    this.mittenMesh.position.copy(this.hand);
    this.propSocket.position.copy(this.hand);

    if (this.wristGroup) {
      this.wristGroup.position.lerpVectors(this.elbow, this.hand, 0.82);
    }
  }

  dispose(): void {
    this.tubeGeo.dispose();
    this.nubGeo.dispose();
    this.mittenGeo.dispose();
    this.mat.dispose();
  }
}

export class LegRig3D {
  readonly group = new THREE.Group();
  readonly side: -1 | 1;

  private readonly tubeGeo: THREE.BufferGeometry;
  private readonly tubeMesh: THREE.Mesh;
  private readonly toeCapMesh: THREE.Mesh;
  private readonly sneakerGroup?: THREE.Group;
  private readonly mat: THREE.Material;
  private readonly toeCapGeo: THREE.BufferGeometry;

  private readonly tubularSegments = 20;
  private readonly radialSegments = 8;
  private readonly centers: THREE.Vector3[];
  private readonly knee = new THREE.Vector3();
  private readonly ankle = new THREE.Vector3();
  private readonly toe = new THREE.Vector3();
  private readonly ctrlPts: THREE.Vector3[];
  private readonly legLength: number;
  private readonly limbRadius: number;
  private readonly footLength: number;

  constructor(
    side: -1 | 1,
    metrics: ResolvedBodyMetrics,
    style: LimbStyleSpec
  ) {
    this.side = side;
    this.legLength = metrics.legLength;
    this.limbRadius = metrics.limbRadius * 1.05;
    this.footLength = metrics.footLength;
    this.group.name = side < 0 ? "LeftLegRig" : "RightLegRig";

    this.mat = twoTone(
      new THREE.MeshLambertMaterial({ color: style.color })
    );

    this.tubeGeo = createPreallocatedTubeGeometry(
      this.tubularSegments,
      this.radialSegments
    );
    this.tubeMesh = new THREE.Mesh(this.tubeGeo, this.mat);
    this.tubeMesh.castShadow = true;
    this.tubeMesh.receiveShadow = true;

    this.toeCapGeo = new THREE.SphereGeometry(this.limbRadius * 1.02, 10, 8);
    this.toeCapMesh = new THREE.Mesh(this.toeCapGeo, this.mat);
    this.toeCapMesh.castShadow = true;
    this.group.add(this.tubeMesh, this.toeCapMesh);

    if (style.footMode === "sneaker" && style.shoeColor) {
      const sg = new THREE.Group();
      const shoeMat = twoTone(
        new THREE.MeshLambertMaterial({ color: style.shoeColor })
      );
      const soleMat = twoTone(
        new THREE.MeshLambertMaterial({ color: style.soleColor ?? "#F8FAFC" })
      );
      const upper = new THREE.Mesh(
        new THREE.CapsuleGeometry(this.limbRadius * 1.4, this.footLength * 0.72, 6, 10),
        shoeMat
      );
      upper.rotation.x = Math.PI * 0.5;
      upper.position.set(0, this.limbRadius * 1.1, this.footLength * 0.42);
      upper.castShadow = true;

      const sole = new THREE.Mesh(
        new THREE.BoxGeometry(
          this.limbRadius * 2.9,
          this.limbRadius * 0.75,
          this.footLength * 1.15
        ),
        soleMat
      );
      sole.position.set(0, this.limbRadius * 0.35, this.footLength * 0.42);
      sole.castShadow = true;
      sg.add(upper, sole);
      this.group.add(sg);
      this.sneakerGroup = sg;
      this.toeCapMesh.visible = false;
    }

    this.centers = Array.from(
      { length: this.tubularSegments + 1 },
      () => new THREE.Vector3()
    );
    this.ctrlPts = Array.from({ length: 7 }, () => new THREE.Vector3());
  }

  update(
    hipPos: THREE.Vector3,
    footPos: THREE.Vector3,
    footYaw = 0,
    footPitch = 0,
    poleDir?: THREE.Vector3
  ): void {
    const half = this.legLength * 0.5;
    _p4.copy(poleDir ?? _p0.set(this.side * 0.15, 0.1, 1.0));
    solveTwoBoneIK(
      hipPos,
      footPos,
      _p4,
      half,
      half,
      false,
      1.0,
      this.knee,
      this.ankle
    );

    _euler.set(footPitch, footYaw, 0, "YXZ");
    _toeVec.set(0, 0, this.footLength).applyEuler(_euler);
    this.toe.copy(this.ankle).add(_toeVec);

    this.ctrlPts[0].copy(hipPos);
    this.ctrlPts[1].lerpVectors(hipPos, this.knee, 0.65);
    this.ctrlPts[2].copy(this.knee);
    this.ctrlPts[3].lerpVectors(this.knee, this.ankle, 0.35);
    this.ctrlPts[4].lerpVectors(this.knee, this.ankle, 0.85);
    this.ctrlPts[5].copy(this.ankle);
    this.ctrlPts[6].copy(this.toe);

    samplePolyline(this.ctrlPts, this.centers, this.tubularSegments);
    updateTubeFromCenters(
      this.tubeGeo,
      this.centers,
      this.tubularSegments,
      this.radialSegments,
      this.limbRadius
    );

    this.toeCapMesh.position.copy(this.toe);
    if (this.sneakerGroup) {
      this.sneakerGroup.position.copy(this.ankle);
      this.sneakerGroup.rotation.set(footPitch, footYaw, 0, "YXZ");
    }
  }

  dispose(): void {
    this.tubeGeo.dispose();
    this.toeCapGeo.dispose();
    this.mat.dispose();
  }
}
