import * as THREE from "three";
import { noInkFallback, twoTone } from "../rendering";
import {
  resolveBodyMetrics,
  type Character3DBlueprint,
  type ResolvedBodyMetrics,
} from "./blueprints";
import { createFacePatchGeometry, FaceCanvasRenderer } from "./faceCanvas";
import {
  evalHeadMicroBounce,
  resolveFaceState,
  type ResolveFaceOpts,
} from "./faceController";
import {
  buildHairGroup,
  buildHatGroup,
  createInvertedHullOutline,
} from "./hairAndHats";
import { ArmRig3D, LegRig3D } from "./limbSolver";
import {
  evaluateCharacter3DAnimation,
  type Character3DAnimateOpts,
} from "./locomotion3D";
import {
  buildTorsoTrimGroup,
  createTorsoOutfitTexture,
} from "./outfitTextures";

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _vD = new THREE.Vector3();
const _qA = new THREE.Quaternion();

export interface LimbUpdateTargets {
  leftHand?: THREE.Vector3;
  rightHand?: THREE.Vector3;
  leftArmPole?: THREE.Vector3;
  rightArmPole?: THREE.Vector3;
  armSharpness?: number;
  allowArmStretch?: boolean;
  leftFoot?: THREE.Vector3;
  rightFoot?: THREE.Vector3;
  leftFootYaw?: number;
  rightFootYaw?: number;
  leftFootPitch?: number;
  rightFootPitch?: number;
  leftLegPole?: THREE.Vector3;
  rightLegPole?: THREE.Vector3;
}

/**
 * Full 3D procedural toon character rig following `character_design_specification.md` (§7)
 * and aligned with Bob Says So's `twoTone()` cel shading and plum-ink outlines.
 */
export class Studio3DCharacter {
  readonly blueprint: Character3DBlueprint;
  readonly metrics: ResolvedBodyMetrics;

  readonly root = new THREE.Group();
  readonly bodyPivot = new THREE.Group();
  readonly torsoMesh: THREE.Mesh;
  readonly torsoOutline: THREE.Mesh;
  readonly torsoPropsMount = new THREE.Group();

  readonly headPivot = new THREE.Group();
  readonly headMesh: THREE.Mesh;
  readonly headOutline: THREE.Mesh;
  readonly faceOverlayMesh: THREE.Mesh;
  readonly faceRenderer: FaceCanvasRenderer;
  readonly hairGroup: THREE.Group;
  readonly hatMount: THREE.Group;
  readonly faceFXGroup = new THREE.Group();

  readonly leftArm: ArmRig3D;
  readonly rightArm: ArmRig3D;
  readonly leftLeg: LegRig3D;
  readonly rightLeg: LegRig3D;

  private readonly torsoTexture: THREE.CanvasTexture;
  private readonly torsoMat: THREE.Material;
  private readonly headMat: THREE.Material;
  private readonly faceOverlayMat: THREE.MeshBasicMaterial;
  private readonly torsoGeo: THREE.BufferGeometry;
  private readonly headGeo: THREE.BufferGeometry;
  private readonly facePatchGeo: THREE.BufferGeometry;

  private readonly defaultArmPoleL = new THREE.Vector3(-0.8, -0.2, -0.5);
  private readonly defaultArmPoleR = new THREE.Vector3(0.8, -0.2, -0.5);
  private readonly defaultLegPoleL = new THREE.Vector3(-0.15, 0.1, 1.0);
  private readonly defaultLegPoleR = new THREE.Vector3(0.15, 0.1, 1.0);

  constructor(blueprint: Character3DBlueprint) {
    this.blueprint = blueprint;
    this.metrics = resolveBodyMetrics(blueprint);
    const m = this.metrics;

    this.root.name = `CharacterRoot_${blueprint.id}`;
    this.bodyPivot.name = "BodyPivot";
    this.torsoPropsMount.name = "TorsoPropsMount";
    this.headPivot.name = "HeadPivot";
    this.faceFXGroup.name = "FaceFXGroup";

    // 1. Torso capsule (rotated PI around Y so UV center u=0.5 faces dead-center +Z front)
    const torsoRadius = m.torsoW * 0.5;
    const torsoCylLen = Math.max(0.05 * m.H, m.torsoH - m.torsoW);
    this.torsoGeo = new THREE.CapsuleGeometry(torsoRadius, torsoCylLen, 8, 24);
    this.torsoGeo.scale(1, 1, m.torsoD / m.torsoW);
    this.torsoGeo.rotateY(Math.PI);

    this.torsoTexture = createTorsoOutfitTexture(
      blueprint.outfit,
      blueprint.outline.color
    );
    this.torsoMat = twoTone(
      new THREE.MeshLambertMaterial({ map: this.torsoTexture })
    );
    this.torsoMesh = new THREE.Mesh(this.torsoGeo, this.torsoMat);
    this.torsoMesh.name = "TorsoMesh";
    this.torsoMesh.position.y = m.torsoBottomY + m.torsoH * 0.5;
    this.torsoMesh.castShadow = true;
    this.torsoMesh.receiveShadow = true;

    this.torsoOutline = createInvertedHullOutline(
      this.torsoGeo,
      m.outlineThickness,
      blueprint.outline.color
    );
    this.torsoOutline.position.copy(this.torsoMesh.position);
    this.torsoPropsMount.position.copy(this.torsoMesh.position);
    this.torsoPropsMount.add(
      buildTorsoTrimGroup(blueprint, m, blueprint.outline)
    );

    // 2. Head sphere + inverted-hull outline + 512x512 curved face patch
    this.headGeo = new THREE.SphereGeometry(1, 24, 18);
    this.headGeo.scale(m.headRadiusX, m.headRadiusY, m.headRadiusZ);

    this.headMat = twoTone(
      new THREE.MeshLambertMaterial({ color: blueprint.skinColor })
    );
    this.headMesh = new THREE.Mesh(this.headGeo, this.headMat);
    this.headMesh.name = "HeadMesh";
    this.headMesh.castShadow = true;
    this.headMesh.receiveShadow = true;

    this.headOutline = createInvertedHullOutline(
      this.headGeo,
      m.outlineThickness,
      blueprint.outline.color
    );

    this.faceRenderer = new FaceCanvasRenderer(
      blueprint.face,
      blueprint.outline.color
    );
    this.facePatchGeo = createFacePatchGeometry(
      m.headRadiusX,
      m.headRadiusY,
      m.headRadiusZ
    );
    this.faceOverlayMat = new THREE.MeshBasicMaterial({
      map: this.faceRenderer.texture,
      transparent: true,
      depthWrite: false,
    });
    this.faceOverlayMesh = new THREE.Mesh(
      this.facePatchGeo,
      this.faceOverlayMat
    );
    this.faceOverlayMesh.name = "FaceOverlayMesh";

    this.hairGroup = buildHairGroup(blueprint.hair, m, blueprint.outline);
    this.hatMount = buildHatGroup(blueprint.hat, m, blueprint.outline);

    this.headPivot.position.set(0, m.headCenterY, 0);
    this.headPivot.add(
      this.headMesh,
      this.headOutline,
      this.faceOverlayMesh,
      this.hairGroup,
      this.hatMount,
      this.faceFXGroup
    );

    // 3. Limbs
    this.leftArm = new ArmRig3D(-1, m, blueprint.limbs);
    this.rightArm = new ArmRig3D(1, m, blueprint.limbs);
    this.leftLeg = new LegRig3D(-1, m, blueprint.limbs);
    this.rightLeg = new LegRig3D(1, m, blueprint.limbs);

    this.bodyPivot.add(
      this.torsoMesh,
      this.torsoOutline,
      this.torsoPropsMount,
      this.headPivot,
      this.leftArm.group,
      this.rightArm.group
    );
    this.root.add(this.bodyPivot, this.leftLeg.group, this.rightLeg.group);

    // Prevent world InkPass from double-lining or boxing the face patch
    noInkFallback(this.root);

    this.setFace({ expression: "neutral", autoBlink: false });
    this.resetToIdlePose();
  }

  /**
   * Update the 512x512 face CanvasTexture (redraws only when state changes).
   */
  setFace(opts: Omit<ResolveFaceOpts, "identity">): void {
    const state = resolveFaceState({
      identity: this.blueprint.face,
      ...opts,
    });
    this.faceRenderer.update(state);
  }

  /**
   * Apply snappy head micro-bounce (`scaleY: 1 -> 1.07 -> 1` over `0.15s`).
   */
  setHeadMicroBounce(timeSinceBeatSec: number): void {
    const { scaleX, scaleY, scaleZ } = evalHeadMicroBounce(timeSinceBeatSec);
    this.headPivot.scale.set(scaleX, scaleY, scaleZ);
  }

  /**
   * Volume-preserving squash & stretch on BodyPivot.
   */
  setBodySquash(scaleY: number): void {
    const sy = Math.max(0.65, Math.min(1.4, scaleY));
    const sxz = 1 / Math.sqrt(sy);
    this.bodyPivot.scale.set(sxz, sy, sxz);
  }

  /**
   * Blend HeadPivot Y rotation 20%-35% toward the active camera so faces stay legible.
   */
  setHeadCameraCheat(cameraWorldPos: THREE.Vector3, weight = 0.28): void {
    this.root.getWorldPosition(_vA);
    this.root.getWorldQuaternion(_qA);
    const dx = cameraWorldPos.x - _vA.x;
    const dz = cameraWorldPos.z - _vA.z;
    const worldAngleToCam = Math.atan2(dx, dz);
    _vB.set(0, 0, 1).applyQuaternion(_qA);
    const rootYaw = Math.atan2(_vB.x, _vB.z);
    let delta = worldAngleToCam - rootYaw;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    this.headPivot.rotation.y = Math.max(-0.65, Math.min(0.65, delta * weight));
  }

  /**
   * Update arm & leg IK targets.
   * Arm targets are in `bodyPivot` local space; leg targets are in `CharacterRoot` space.
   */
  updateLimbs(targets: LimbUpdateTargets): void {
    const m = this.metrics;
    const sharp = targets.armSharpness ?? 0.25;
    const stretch = targets.allowArmStretch ?? false;
    const shoulderX = m.torsoW * 0.43;

    // Arms live inside bodyPivot, so their shoulders are directly at (∓shoulderX, m.shoulderY, 0)
    if (targets.leftHand) {
      _vA.set(-shoulderX, m.shoulderY, 0);
      this.leftArm.update(
        _vA,
        targets.leftHand,
        targets.leftArmPole ?? this.defaultArmPoleL,
        sharp,
        stretch
      );
    }
    if (targets.rightHand) {
      _vA.set(shoulderX, m.shoulderY, 0);
      this.rightArm.update(
        _vA,
        targets.rightHand,
        targets.rightArmPole ?? this.defaultArmPoleR,
        sharp,
        stretch
      );
    }

    // Legs live in root space, so transform hip sockets through bodyPivot's matrix
    this.bodyPivot.updateMatrix();
    const hipLocalY = m.hipY + 0.04 * m.H;
    if (targets.leftFoot) {
      _vB.set(-m.hipOffsetX, hipLocalY, 0).applyMatrix4(this.bodyPivot.matrix);
      this.leftLeg.update(
        _vB,
        targets.leftFoot,
        targets.leftFootYaw ?? 0.28,
        targets.leftFootPitch ?? 0,
        targets.leftLegPole ?? this.defaultLegPoleL
      );
    }
    if (targets.rightFoot) {
      _vB.set(m.hipOffsetX, hipLocalY, 0).applyMatrix4(this.bodyPivot.matrix);
      this.rightLeg.update(
        _vB,
        targets.rightFoot,
        targets.rightFootYaw ?? -0.28,
        targets.rightFootPitch ?? 0,
        targets.rightLegPole ?? this.defaultLegPoleR
      );
    }
  }

  /**
   * Drive full procedural locomotion, sitting, gestures, squash impulse, and face state.
   */
  animate(opts: Character3DAnimateOpts): void {
    evaluateCharacter3DAnimation(this, opts);
  }

  /**
   * Reset character into a relaxed standing idle pose with splayed feet.
   */
  resetToIdlePose(): void {
    const m = this.metrics;
    this.bodyPivot.position.set(0, 0, 0);
    this.bodyPivot.rotation.set(0, 0, 0);
    this.bodyPivot.scale.set(1, 1, 1);
    this.headPivot.rotation.set(0, 0, 0);
    this.headPivot.scale.set(1, 1, 1);

    const handY = Math.max(0.1 * m.H, m.shoulderY - m.armLength * 0.92);
    const handX = m.shoulderOffsetX + 0.1 * m.H;
    _vC.set(-handX, handY, 0.04 * m.H);
    _vD.set(handX, handY, 0.04 * m.H);

    this.leftArm.update(
      _vA.set(-m.shoulderOffsetX, m.shoulderY, 0),
      _vC,
      this.defaultArmPoleL,
      0.15,
      false
    );
    this.rightArm.update(
      _vA.set(m.shoulderOffsetX, m.shoulderY, 0),
      _vD,
      this.defaultArmPoleR,
      0.15,
      false
    );

    this.leftLeg.update(
      _vA.set(-m.hipOffsetX, m.hipY, 0),
      _vC.set(-m.hipOffsetX * 1.05, 0, 0),
      0.3,
      0,
      this.defaultLegPoleL
    );
    this.rightLeg.update(
      _vA.set(m.hipOffsetX, m.hipY, 0),
      _vD.set(m.hipOffsetX * 1.05, 0, 0),
      -0.3,
      0,
      this.defaultLegPoleR
    );
  }

  dispose(): void {
    this.torsoGeo.dispose();
    this.headGeo.dispose();
    this.facePatchGeo.dispose();
    this.torsoTexture.dispose();
    this.torsoMat.dispose();
    this.headMat.dispose();
    this.faceOverlayMat.dispose();
    this.faceRenderer.dispose();
    this.leftArm.dispose();
    this.rightArm.dispose();
    this.leftLeg.dispose();
    this.rightLeg.dispose();
  }
}
