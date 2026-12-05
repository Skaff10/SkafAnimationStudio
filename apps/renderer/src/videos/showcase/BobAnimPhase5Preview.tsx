import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import {
  loadKit,
  StudioCastStage,
  StudioPostPipeline,
  StudioCaptionsOverlay,
  DOF_PRESETS,
  applyCamera,
  clamp01,
  frameSubjects9x16,
  glide,
  blinkOnBeats,
  twoTone,
  lam,
  planksHD,
  type Kit,
  type StudioActorPlacement,
} from "../../studio";
import {
  drawBobRig,
  evaluateBobRig,
  FURNITURE_PRESETS,
  type BobRigRequest,
  type BobView,
  type ExpressionClipId,
  type InteractionClipId,
  type ObjectTarget,
} from "../../../../../channels/bobsaysso/characters/bob-anim";
import { createDaytimePark } from "./daytimeEnv";

const SLOT_FRAMES = 40; // 1.33s per interaction station
export const BOB_ANIM_PHASE5_FRAMES = SLOT_FRAMES * 13; // 520 frames (~17.33s) @ 30fps

const SIDEWALK_Y = 0.14;
const BOB_X = 0.0;
const BOB_Z = -1.0;
const PROP_Z = BOB_Z + 0.05;
const TABLE_H = 0.74;

type PropSetId =
  | "table_box"
  | "floor_box"
  | "door"
  | "dining_table"
  | "mug_stand"
  | "eat_table"
  | "phone_table"
  | "laptop_desk"
  | "sofa_gaming"
  | "throw_ball"
  | "high_shelf";

interface InteractionSlot {
  label: string;
  interaction: InteractionClipId;
  propSet: PropSetId;
  view: BobView;
  sitting?: "dining_chair" | "sofa";
  target?: ObjectTarget;
  expr: ExpressionClipId;
  camCenterX?: number;
}

const SLOTS: readonly InteractionSlot[] = [
  {
    label: "1/13  PICK UP FROM TABLE",
    interaction: "interact_pickup_table",
    propSet: "table_box",
    view: "side",
    target: { dx: 0.44, height: TABLE_H + 0.08, surfaceHeight: TABLE_H },
    expr: "neutral",
    camCenterX: 0.22,
  },
  {
    label: "2/13  PICK UP FROM FLOOR",
    interaction: "interact_pickup_floor",
    propSet: "floor_box",
    view: "side",
    target: { dx: 0.36, height: 0.12 },
    expr: "thinking",
    camCenterX: 0.16,
  },
  {
    label: "3/13  PUT DOWN ON TABLE",
    interaction: "interact_put_on_table",
    propSet: "table_box",
    view: "side",
    target: { dx: 0.44, height: TABLE_H + 0.08, surfaceHeight: TABLE_H },
    expr: "smiling",
    camCenterX: 0.22,
  },
  {
    label: "4/13  OPEN DOOR",
    interaction: "interact_open_door",
    propSet: "door",
    view: "side",
    target: { dx: 0.48, height: 0.96 },
    expr: "neutral",
    camCenterX: 0.36,
  },
  {
    label: "5/13  CLOSE DOOR",
    interaction: "interact_close_door",
    propSet: "door",
    view: "side",
    target: { dx: 0.48, height: 0.96 },
    expr: "neutral",
    camCenterX: 0.36,
  },
  {
    label: "6/13  SIT AT TABLE",
    interaction: "interact_sit_at_table",
    propSet: "dining_table",
    view: "side",
    sitting: "dining_chair",
    target: { dx: 0.38, height: TABLE_H, surfaceHeight: TABLE_H },
    expr: "smiling",
    camCenterX: 0.22,
  },
  {
    label: "7/13  HOLD CUP & DRINK",
    interaction: "interact_drink_cup",
    propSet: "mug_stand",
    view: "side",
    expr: "smiling",
    camCenterX: 0.08,
  },
  {
    label: "8/13  EAT FOOD AT TABLE",
    interaction: "interact_eat_food",
    propSet: "eat_table",
    view: "side",
    sitting: "dining_chair",
    target: { dx: 0.36, height: TABLE_H + 0.05, surfaceHeight: TABLE_H },
    expr: "excited",
    camCenterX: 0.20,
  },
  {
    label: "9/13  PICK UP PHONE",
    interaction: "interact_pickup_phone",
    propSet: "phone_table",
    view: "side",
    target: { dx: 0.42, height: TABLE_H + 0.04, surfaceHeight: TABLE_H },
    expr: "smirking",
    camCenterX: 0.22,
  },
  {
    label: "10/13 USE COMPUTER",
    interaction: "interact_use_computer",
    propSet: "laptop_desk",
    view: "side",
    sitting: "dining_chair",
    target: { dx: 0.38, height: TABLE_H + 0.04, surfaceHeight: TABLE_H },
    expr: "thinking",
    camCenterX: 0.24,
  },
  {
    label: "11/13 HOLD GAME CONTROLLER",
    interaction: "interact_game_controller",
    propSet: "sofa_gaming",
    view: "front",
    sitting: "sofa",
    expr: "excited",
    camCenterX: 0.0,
  },
  {
    label: "12/13 THROW OBJECT",
    interaction: "interact_throw",
    propSet: "throw_ball",
    view: "side",
    expr: "excited",
    camCenterX: 0.28,
  },
  {
    label: "13/13 REACH HIGH SHELF",
    interaction: "interact_reach_height",
    propSet: "high_shelf",
    view: "side",
    target: { dx: 0.48, height: 1.56 },
    expr: "surprised",
    camCenterX: 0.32,
  },
];

interface PropRig {
  group: THREE.Group;
  tableGroup: THREE.Group;
  diningChairGroup: THREE.Group;
  sofaGroup: THREE.Group;
  doorFrameGroup: THREE.Group;
  doorPivot: THREE.Group;
  shelfGroup: THREE.Group;
  laptopGroup: THREE.Group;
  plateGroup: THREE.Group;
  // Dynamic hand-synced props
  boxMesh: THREE.Mesh;
  mugGroup: THREE.Group;
  foodMesh: THREE.Mesh;
  phoneMesh: THREE.Mesh;
  controllerGroup: THREE.Group;
  ballMesh: THREE.Mesh;
  trophyGroup: THREE.Group;
}

/** Builds all P0–P3 cel-shaded 3D props (using twoTone/lam only — zero MeshStandardMaterial). */
function buildPhase5Props(): PropRig {
  const group = new THREE.Group();
  group.position.set(0, SIDEWALK_Y, 0);

  const woodTopMat = lam("p5WoodTop", () => ({ map: planksHD(), color: "#d6a46e" }));
  const woodDarkMat = twoTone(new THREE.MeshLambertMaterial({ color: "#6e472b" }));
  const chairMat = twoTone(new THREE.MeshLambertMaterial({ color: "#9c663d" }));
  const sofaMat = twoTone(new THREE.MeshLambertMaterial({ color: "#4e7c6f" }));
  const sofaDarkMat = twoTone(new THREE.MeshLambertMaterial({ color: "#3b6156" }));
  const doorMat = twoTone(new THREE.MeshLambertMaterial({ color: "#b67c4a" }));
  const brassMat = twoTone(new THREE.MeshPhongMaterial({ color: "#e5b84b", specular: "#fff7d6", shininess: 80 }), 0.25);
  const redBoxMat = twoTone(new THREE.MeshLambertMaterial({ color: "#d94b3d" }));
  const mugMat = twoTone(new THREE.MeshPhongMaterial({ color: "#f8f5ec", specular: "#ffffff", shininess: 65 }), 0.2);
  const coffeeMat = twoTone(new THREE.MeshLambertMaterial({ color: "#4a2c1a" }));
  const plateMat = twoTone(new THREE.MeshPhongMaterial({ color: "#f2efe8", specular: "#ffffff", shininess: 50 }), 0.2);
  const foodMat = twoTone(new THREE.MeshLambertMaterial({ color: "#e59a3c" }));
  const phoneMat = twoTone(new THREE.MeshPhongMaterial({ color: "#252c38", specular: "#8fa8c8", shininess: 90 }), 0.2);
  const laptopMat = twoTone(new THREE.MeshLambertMaterial({ color: "#475569" }));
  const screenMat = twoTone(new THREE.MeshLambertMaterial({ color: "#7dd3fc" }));
  const ctrlMat = twoTone(new THREE.MeshLambertMaterial({ color: "#2b3242" }));
  const btnRedMat = twoTone(new THREE.MeshLambertMaterial({ color: "#ef4444" }));
  const btnBlueMat = twoTone(new THREE.MeshLambertMaterial({ color: "#38bdf8" }));
  const ballMat = twoTone(new THREE.MeshPhongMaterial({ color: "#f97316", specular: "#ffedd5", shininess: 60 }), 0.2);

  const addBox = (parent: THREE.Group, w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // 1. Real 3D Wooden Table (top surface at y = TABLE_H = 0.74m, x = [0.24..1.20], z = [-1.48..-1.04])
  const tableGroup = new THREE.Group();
  addBox(tableGroup, 0.96, 0.06, 0.44, 0.72, TABLE_H - 0.03, -1.26, woodTopMat);
  for (const lx of [0.30, 1.14]) {
    for (const lz of [-1.44, -1.08]) {
      addBox(tableGroup, 0.06, TABLE_H - 0.06, 0.06, lx, (TABLE_H - 0.06) / 2, lz, woodDarkMat);
    }
  }
  group.add(tableGroup);

  // 2. Real 3D Dining Chair (matches FURNITURE_PRESETS.dining_chair: seatHeight = 0.46m, z behind Bob)
  const diningChairGroup = new THREE.Group();
  const seatH = FURNITURE_PRESETS.dining_chair.seatHeight;
  addBox(diningChairGroup, 0.46, 0.05, 0.42, -0.06, seatH - 0.025, -1.25, chairMat);
  addBox(diningChairGroup, 0.06, 0.56, 0.42, -0.26, seatH + 0.28, -1.25, woodDarkMat);
  for (const cx of [-0.25, 0.13]) {
    for (const cz of [-1.42, -1.08]) {
      addBox(diningChairGroup, 0.045, seatH - 0.05, 0.045, cx, (seatH - 0.05) / 2, cz, woodDarkMat);
    }
  }
  group.add(diningChairGroup);

  // 3. Real 3D Front-Facing Sofa (matches FURNITURE_PRESETS.sofa: seatHeight = 0.42m, z = [-1.68..-1.04])
  const sofaGroup = new THREE.Group();
  const sofaH = FURNITURE_PRESETS.sofa.seatHeight;
  addBox(sofaGroup, 1.56, sofaH - 0.08, 0.62, 0, (sofaH - 0.08) / 2, -1.35, sofaDarkMat);
  addBox(sofaGroup, 1.32, 0.14, 0.58, 0, sofaH - 0.07, -1.33, sofaMat);
  addBox(sofaGroup, 1.56, 0.56, 0.18, 0, sofaH + 0.28, -1.58, sofaMat);
  addBox(sofaGroup, 0.16, 0.30, 0.62, -0.72, sofaH + 0.08, -1.35, sofaDarkMat);
  addBox(sofaGroup, 0.16, 0.30, 0.62, 0.72, sofaH + 0.08, -1.35, sofaDarkMat);
  group.add(sofaGroup);

  // 4. Real 3D Framed Door with Pivoting Leaf + Brass Doorknob at (x = 0.48, y = 0.96)
  const doorFrameGroup = new THREE.Group();
  // Frame posts & header (door opening x = [0.46..1.30], left post at x = 0.42 cleanly clear of Bob!)
  addBox(doorFrameGroup, 0.08, 2.06, 0.14, 0.42, 1.03, -1.16, woodDarkMat);
  addBox(doorFrameGroup, 0.08, 2.06, 0.14, 1.34, 1.03, -1.16, woodDarkMat);
  addBox(doorFrameGroup, 1.04, 0.08, 0.16, 0.88, 2.06, -1.16, woodDarkMat);
  // Door leaf pivots around right hinge at (1.30, 0, -1.16)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(1.30, 0, -1.16);
  addBox(doorPivot, 0.84, 1.98, 0.05, -0.42, 0.99, 0, doorMat);
  addBox(doorPivot, 0.60, 0.64, 0.065, -0.42, 1.46, 0, woodDarkMat);
  addBox(doorPivot, 0.60, 0.64, 0.065, -0.42, 0.54, 0, woodDarkMat);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), brassMat);
  knob.position.set(-0.76, 0.96, 0.06);
  knob.castShadow = true;
  doorPivot.add(knob);
  doorFrameGroup.add(doorPivot);
  group.add(doorFrameGroup);

  // 5. Real 3D Open Multi-Tier Bookshelf (left edge x = 0.46 cleanly clear of Bob, top shelf y = 1.48m)
  const shelfGroup = new THREE.Group();
  for (const pxPos of [0.48, 1.08]) {
    for (const pzPos of [-1.42, -1.10]) {
      addBox(shelfGroup, 0.05, 1.50, 0.05, pxPos, 0.75, pzPos, woodDarkMat);
    }
  }
  for (const sy of [0.38, 0.92, 1.48]) {
    addBox(shelfGroup, 0.68, 0.05, 0.40, 0.78, sy, -1.26, woodTopMat);
  }
  group.add(shelfGroup);

  // 6. Real 3D Open Laptop on Desk (keyboard deck at y = TABLE_H + 0.02, screen angled cleanly)
  const laptopGroup = new THREE.Group();
  addBox(laptopGroup, 0.34, 0.025, 0.24, 0.56, TABLE_H + 0.014, -1.18, laptopMat);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.26, 0.24), laptopMat);
  lid.position.set(0.74, TABLE_H + 0.14, -1.18);
  lid.rotation.z = -0.22;
  lid.castShadow = true;
  laptopGroup.add(lid);
  const scr = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.22, 0.21), screenMat);
  scr.position.set(0.725, TABLE_H + 0.14, -1.18);
  scr.rotation.z = -0.22;
  laptopGroup.add(scr);
  group.add(laptopGroup);

  // 7. Real 3D Dinner Plate on Table
  const plateGroup = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.022, 16), plateMat);
  plate.position.set(0.42, TABLE_H + 0.012, -1.14);
  plate.castShadow = true;
  plate.receiveShadow = true;
  plateGroup.add(plate);
  group.add(plateGroup);

  // ---- Dynamic Hand-Synced 3D Props ----
  // A. Red Gift Box (pickup/put-down table & floor)
  const boxMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), redBoxMat);
  boxMesh.castShadow = true;
  boxMesh.receiveShadow = true;
  group.add(boxMesh);

  // B. Coffee Mug (drink cup)
  const mugGroup = new THREE.Group();
  const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.12, 14), mugMat);
  cupBody.castShadow = true;
  mugGroup.add(cupBody);
  const coffeeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.01, 14), coffeeMat);
  coffeeTop.position.y = 0.056;
  mugGroup.add(coffeeTop);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 8, 12, Math.PI), mugMat);
  handle.position.set(-0.052, 0, 0);
  handle.rotation.z = Math.PI / 2;
  mugGroup.add(handle);
  group.add(mugGroup);

  // C. Snack / Burger Bite (eat food)
  const foodMesh = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), foodMat);
  foodMesh.scale.set(1.2, 0.85, 1.0);
  foodMesh.castShadow = true;
  group.add(foodMesh);

  // D. Smartphone (pickup phone)
  const phoneMesh = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.135, 0.016), phoneMat);
  phoneMesh.castShadow = true;
  group.add(phoneMesh);

  // E. Dual-Stick Game Controller (hold game controller)
  const controllerGroup = new THREE.Group();
  addBox(controllerGroup, 0.24, 0.085, 0.055, 0, 0, 0, ctrlMat);
  addBox(controllerGroup, 0.065, 0.11, 0.052, -0.11, -0.035, 0, ctrlMat);
  addBox(controllerGroup, 0.065, 0.11, 0.052, 0.11, -0.035, 0, ctrlMat);
  const btn1 = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), btnRedMat);
  btn1.position.set(0.07, 0.01, 0.032);
  controllerGroup.add(btn1);
  const btn2 = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), btnBlueMat);
  btn2.position.set(0.04, -0.01, 0.032);
  controllerGroup.add(btn2);
  group.add(controllerGroup);

  // F. Bright Orange Ball (throw object)
  const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), ballMat);
  ballMesh.castShadow = true;
  group.add(ballMesh);

  // G. Golden Trophy (high shelf reach)
  const trophyGroup = new THREE.Group();
  const baseCup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.04, 12), woodDarkMat);
  baseCup.position.y = -0.05;
  trophyGroup.add(baseCup);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.03, 0.11, 14), brassMat);
  cup.position.y = 0.02;
  cup.castShadow = true;
  trophyGroup.add(cup);
  group.add(trophyGroup);

  return {
    group,
    tableGroup,
    diningChairGroup,
    sofaGroup,
    doorFrameGroup,
    doorPivot,
    shelfGroup,
    laptopGroup,
    plateGroup,
    boxMesh,
    mugGroup,
    foodMesh,
    phoneMesh,
    controllerGroup,
    ballMesh,
    trophyGroup,
  };
}

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("bobAnimPhase5 kit"));
  useEffect(() => {
    loadKit().then((k) => {
      setKit(k);
      continueRender(handle);
    });
  }, [handle]);
  return kit;
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

// Uses bob-anim/renderer.ts (Bridge Pen shadedFill + inkRing craft, matching drawBobCharacter)
const BobAnimPhase5Inner: React.FC<{ kit: Kit }> = ({ kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();

  const world = useMemo(() => {
    const env = createDaytimePark(kit);
    const props = buildPhase5Props();
    env.root.add(props.group);
    const stage = new StudioCastStage(env.root);
    return { env, props, stage };
  }, [kit]);

  const slotIdx = Math.min(SLOTS.length - 1, Math.floor(f / SLOT_FRAMES));
  const startFrame = slotIdx * SLOT_FRAMES;
  const localF = f - startFrame;
  const slot = SLOTS[slotIdx];
  const blink = blinkOnBeats(f, [34, 154, 274, 394, 474], 120, 4);

  const req: BobRigRequest = {
    frame: f,
    view: slot.view,
    ...(slot.sitting
      ? {
          sitting: {
            clip: slot.sitting === "sofa" ? "sit_sofa" : "sit_dining_chair",
            furniture: FURNITURE_PRESETS[slot.sitting],
            furnitureType: slot.sitting,
            view: slot.view,
            startFrame,
          },
        }
      : {
          locomotion: { clip: "stand_idle" },
        }),
    interaction: {
      clip: slot.interaction,
      target: slot.target,
      startFrame,
      durationFrames: SLOT_FRAMES - 4,
      weight: glide(clamp01(localF / 4)),
    },
    expression: {
      clip: slot.expr,
      blink,
    },
  };

  const evalRes = evaluateBobRig(req);
  const { leftHand, rightHand, propProgress } = evalRes.sockets;

  // Toggle visibility & lock dynamic 3D props cleanly onto Bob's solved hand sockets!
  const p = world.props;
  const ps = slot.propSet;
  p.tableGroup.visible =
    ps === "table_box" || ps === "dining_table" || ps === "eat_table" || ps === "phone_table" || ps === "laptop_desk";
  p.diningChairGroup.visible = ps === "dining_table" || ps === "eat_table" || ps === "laptop_desk";
  p.sofaGroup.visible = ps === "sofa_gaming";
  p.doorFrameGroup.visible = ps === "door";
  p.shelfGroup.visible = ps === "high_shelf";
  p.laptopGroup.visible = ps === "laptop_desk";
  p.plateGroup.visible = ps === "eat_table";

  p.boxMesh.visible = ps === "table_box" || ps === "floor_box";
  p.mugGroup.visible = ps === "mug_stand";
  p.foodMesh.visible = ps === "eat_table";
  p.phoneMesh.visible = ps === "phone_table";
  p.controllerGroup.visible = ps === "sofa_gaming";
  p.ballMesh.visible = ps === "throw_ball";
  p.trophyGroup.visible = ps === "high_shelf";

  // Position active props using exact hand sockets or surface rest coordinates
  if (ps === "table_box" && slot.target) {
    if (rightHand.attached) {
      p.boxMesh.position.set(BOB_X + rightHand.worldOffset[0], rightHand.worldOffset[1], PROP_Z);
    } else {
      p.boxMesh.position.set(BOB_X + slot.target.dx, TABLE_H + 0.08, PROP_Z);
    }
  } else if (ps === "floor_box" && slot.target) {
    if (rightHand.attached) {
      p.boxMesh.position.set(BOB_X + rightHand.worldOffset[0], rightHand.worldOffset[1], PROP_Z);
    } else {
      p.boxMesh.position.set(BOB_X + slot.target.dx, 0.08, PROP_Z);
    }
  } else if (ps === "door") {
    // Swing door leaf inward 36 deg in exact lockstep with Bob's gripping hand on the brass knob!
    p.doorPivot.rotation.y = propProgress * ((36 * Math.PI) / 180);
  } else if (ps === "mug_stand") {
    p.mugGroup.position.set(BOB_X + rightHand.worldOffset[0] + 0.03, rightHand.worldOffset[1], PROP_Z);
    p.mugGroup.rotation.z = propProgress * 0.72;
  } else if (ps === "eat_table") {
    p.foodMesh.position.set(BOB_X + rightHand.worldOffset[0] + 0.015, rightHand.worldOffset[1] + 0.015, PROP_Z);
  } else if (ps === "phone_table" && slot.target) {
    if (leftHand.attached) {
      p.phoneMesh.position.set(BOB_X + leftHand.worldOffset[0] + 0.02, leftHand.worldOffset[1] + 0.02, PROP_Z);
      p.phoneMesh.rotation.set(0, 0, -0.25);
    } else {
      p.phoneMesh.position.set(BOB_X + slot.target.dx, TABLE_H + 0.012, PROP_Z);
      p.phoneMesh.rotation.set(Math.PI / 2, 0, 0);
    }
  } else if (ps === "sofa_gaming") {
    const mx = BOB_X + (leftHand.worldOffset[0] + rightHand.worldOffset[0]) * 0.5;
    const my = (leftHand.worldOffset[1] + rightHand.worldOffset[1]) * 0.5;
    const tilt = Math.atan2(
      rightHand.worldOffset[1] - leftHand.worldOffset[1],
      Math.max(0.08, rightHand.worldOffset[0] - leftHand.worldOffset[0])
    );
    p.controllerGroup.position.set(mx, my, PROP_Z);
    p.controllerGroup.rotation.set(0, 0, tilt);
  } else if (ps === "throw_ball") {
    if (rightHand.attached) {
      p.ballMesh.position.set(BOB_X + rightHand.worldOffset[0], rightHand.worldOffset[1], PROP_Z);
    } else {
      // Launch cleanly from exact release point along parabolic trajectory!
      const tFly = propProgress;
      const launchX = BOB_X + 0.36;
      const launchY = 1.24;
      p.ballMesh.position.set(launchX + tFly * 2.15, launchY + tFly * 0.75 - tFly * tFly * 1.05, PROP_Z);
    }
  } else if (ps === "high_shelf" && slot.target) {
    if (rightHand.attached) {
      p.trophyGroup.position.set(BOB_X + rightHand.worldOffset[0], rightHand.worldOffset[1] + 0.02, PROP_Z);
    } else {
      p.trophyGroup.position.set(BOB_X + slot.target.dx, 1.56, PROP_Z);
    }
  }

  const camCx = slot.camCenterX ?? 0.2;
  const camPose = frameSubjects9x16(
    [{ pos: [camCx, SIDEWALK_Y, BOB_Z], radius: 0.96, height: 2.18 }],
    { fov: 38, horizontalFill: 0.76, verticalCenter: 0.48, elevationDeg: 2.5 }
  );

  const cam = camera as THREE.PerspectiveCamera;
  const { focusDistance, target } = applyCamera(cam, {
    pos: camPose.pos,
    look: camPose.look,
    fov: camPose.fov,
    focusPoint: [camCx, SIDEWALK_Y + 0.95, BOB_Z],
  });

  const { sunDir, gradeMode, preset } = world.env.rig.update("day", cam, target, scene, {
    az: 64,
    el: 48,
  });

  const places: StudioActorPlacement[] = [
    {
      key: evalRes.cacheKey,
      x: BOB_X,
      y: SIDEWALK_Y,
      z: BOB_Z,
      mirror: evalRes.pose.mirror,
      grounded: !slot.sitting,
      draw: (pen, light) => drawBobRig(pen, evalRes.pose, light),
    },
  ];

  world.stage.update(places, cam, sunDir, {
    actorShadow: preset.actorShadow,
    lightMode: gradeMode,
  });

  return (
    <>
      <primitive object={world.env.root} dispose={null} />
      <StudioPostPipeline focus={focusDistance} cInf={DOF_PRESETS.MILD} lightMode={gradeMode} />
    </>
  );
};

export const BobAnimPhase5Preview: React.FC = () => {
  const kit = useKit();
  const f = useCurrentFrame();
  if (!kit) return null;

  const slotIdx = Math.min(SLOTS.length - 1, Math.floor(f / SLOT_FRAMES));
  const callouts = [
    { text: SLOTS[slotIdx].label, visible: true, topPercent: 11, variant: "tag" as const },
  ];

  return (
    <AbsoluteFill style={{ background: "#b8d0ec" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        {...(dprOverride() ? { dpr: dprOverride() } : {})}
        shadows
        gl={{
          antialias: false,
          stencil: false,
          powerPreference: "high-performance",
          toneMappingExposure: 1.0,
        }}
        camera={{ fov: 38, near: 0.2, far: 1500 }}
      >
        <BobAnimPhase5Inner kit={kit} />
      </ThreeCanvas>
      <StudioCaptionsOverlay wordTimings={[]} callouts={callouts} />
    </AbsoluteFill>
  );
};
