import * as THREE from "three";
import { enablePracticalLighting } from "./StudioPracticalTone";
import type { StageLighting } from "./StudioRelight";
import {
  LIGHTS,
  LOOK,
  TONE,
  CHAR,
  NOINK,
  untone,
  ctex,
  cloudHD,
  type LightPreset,
  type StudioGradeMode,
} from "./rendering";

export type StudioMood = "day" | "golden" | "night" | "interior";

export interface StudioLightConfig {
  preset: LightPreset;
  sky: { c: string[]; e: number[] };
  cloud: { lit: string; mid: string; shade: string };
  bounce: [number, number, number];
  sat: number;
  showSun: boolean;
  gradeMode: StudioGradeMode;
}

export const STUDIO_LIGHT_PRESETS: Record<StudioMood, StudioLightConfig> = {
  day: {
    preset: LIGHTS.day,
    sky: LOOK.day.sky,
    cloud: LOOK.day.cloud,
    bounce: LOOK.day.bounce,
    sat: LOOK.day.sat,
    showSun: false,
    gradeMode: "day",
  },
  golden: {
    preset: LIGHTS.golden,
    sky: LOOK.golden.sky,
    cloud: LOOK.golden.cloud,
    bounce: LOOK.golden.bounce,
    sat: LOOK.golden.sat,
    showSun: true,
    gradeMode: "golden",
  },
  night: {
    preset: {
      ...LIGHTS.day,
      az: 55,
      el: 32,
      lit: [0.85, 1.05, 1.38],
      shade: [0.14, 0.17, 0.3],
      lift: [0.05, 0.07, 0.14],
      lambert: 0.35,
      sideK: 0.82,
      term: 0.18,
      charTint: [0.88, 0.93, 1.04],
      charShade: 0.8,
      charGrad: 0.09,
      bodyGrad: 0.22,
      sideTint: [0.8, 0.86, 0.98],
      actorShadow: false,
      top: "#080e1f",
      hor: "#1e3154",
      fog: "#1e3154",
      fogNear: 20,
      fogFar: 220,
      sunCol: "#b8d0ff",
      sunI: 1.65,
      sky: "#3b5998",
      ground: "#141d33",
      hemiI: 0.45,
    },
    sky: {
      c: ["#1e3154", "#172745", "#111e38", "#0c152b", "#080e1f"],
      e: [0, 4, 10, 20, 42],
    },
    cloud: { lit: "#486496", mid: "#2e4470", shade: "#1b2a4a" },
    bounce: [0.02, 0.03, 0.06],
    sat: 1.02,
    showSun: false,
    gradeMode: "night",
  },
  interior: {
    preset: {
      ...LIGHTS.day,
      az: 45,
      el: 52,
      lit: [1.38, 1.32, 1.22],
      shade: [0.34, 0.33, 0.42],
      lift: [0.06, 0.06, 0.1],
      lambert: 0.32,
      sideK: 0.86,
      term: 0.22,
      charTint: [1.0, 0.96, 0.92],
      charShade: 0.86,
      charGrad: 0.07,
      bodyGrad: 0.19,
      sideTint: [0.9, 0.9, 0.96],
      actorShadow: false,
      top: "#262c3a",
      hor: "#262c3a",
      fog: "#262c3a",
      fogNear: 24,
      fogFar: 180,
      sunCol: "#fff2de",
      sunI: 2.3,
      sky: "#d4dce8",
      ground: "#7c7068",
      hemiI: 0.55,
    },
    sky: {
      c: ["#262c3a", "#262c3a", "#222734", "#1c212c", "#161a24"],
      e: [0, 5, 12, 22, 42],
    },
    cloud: { lit: "#e6e8f0", mid: "#b8c0d0", shade: "#8892a8" },
    bounce: [0.03, 0.02, 0.01],
    sat: 1.04,
    showSun: false,
    gradeMode: "interior",
  },
};

export interface StudioLightingRigOptions {
  enableSky?: boolean;
  enableClouds?: boolean;
  shadowMapSize?: number;
  minFrustum?: number;
  maxFrustum?: number;
}

export interface PracticalLightOpts {
  position: [number, number, number];
  color?: string;
  intensity?: number;
  distance?: number;
  decay?: number;
  cone?: { radius?: number; height?: number; opacity?: number; dir?: [number, number, number] };
  groundPool?: { radius?: number; opacity?: number; y?: number };
  bulbRadius?: number;
}

export interface PracticalLightHandle {
  group: THREE.Group;
  pointLight: THREE.PointLight;
  setIntensity: (k: number, flicker?: number) => void;
  setPosition: (pos: [number, number, number]) => void;
}

const lerpNum = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpTup3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  lerpNum(a[0], b[0], t),
  lerpNum(a[1], b[1], t),
  lerpNum(a[2], b[2], t),
];
const lerpHex = (a: string, b: string, t: number) =>
  "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

const poolTex = () =>
  ctex("studioGroundPool", 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.45, "rgba(255,245,220,0.45)");
    gr.addColorStop(1, "rgba(255,240,200,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });

const coneTex = () =>
  ctex("studioLightCone", 64, 128, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, "rgba(255,255,255,0.85)");
    gr.addColorStop(0.65, "rgba(255,255,255,0.22)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 128);
  });

const discTex = () =>
  ctex("studioSunDisc", 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });

const haloTex = () =>
  ctex("studioSunHalo", 256, 256, (g) => {
    const im = g.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const u = Math.hypot(x - 127.5, y - 127.5) / 128;
        const a =
          (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) *
          (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
        const i = (y * 256 + x) * 4;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
        im.data[i + 3] = Math.round(255 * Math.min(1, a));
      }
    }
    g.putImageData(im, 0, 0);
  });

/**
 * Reusable reference-grade lighting, sky dome, cloud, fog, shadow, and TONE/CHAR uniform rig.
 */
export class StudioLightingRig {
  readonly hemi: THREE.HemisphereLight;
  readonly sun: THREE.DirectionalLight;
  readonly sky: THREE.Mesh | null = null;
  private skyMat: THREE.ShaderMaterial | null = null;
  private sunDisc: THREE.Sprite | null = null;
  private sunHalo: THREE.Sprite | null = null;
  private clouds: THREE.Mesh[] = [];
  private cloudMaps: Record<StudioMood, THREE.Texture[]> | null = null;
  private fog = new THREE.Fog("#b8d0ec", 25, 300);
  private bgColor = new THREE.Color();
  private sunDir = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
  private right = new THREE.Vector3();
  private lastPreset: LightPreset | null = null;
  private practicals: { h: PracticalLightHandle; color: string; base: number; distance: number }[] = [];
  private patched = false;
  private minFrustum: number;
  private maxFrustum: number;
  private enableSky: boolean;

  constructor(parent: THREE.Object3D, options: StudioLightingRigOptions = {}) {
    const {
      enableSky = true,
      enableClouds = true,
      shadowMapSize = 4096,
      minFrustum = 12,
      maxFrustum = 95,
    } = options;
    this.enableSky = enableSky;
    this.minFrustum = minFrustum;
    this.maxFrustum = maxFrustum;

    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
    this.sun = new THREE.DirectionalLight("#fff3e0", 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(shadowMapSize, shadowMapSize);
    parent.add(this.hemi, this.sun, this.sun.target);

    if (enableSky) {
      this.skyMat = new THREE.ShaderMaterial({
        uniforms: {
          c0: { value: new THREE.Color() },
          c1: { value: new THREE.Color() },
          c2: { value: new THREE.Color() },
          c3: { value: new THREE.Color() },
          c4: { value: new THREE.Color() },
          e: { value: new THREE.Vector4() },
        },
        vertexShader:
          "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
          void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
            vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
            c = mix(c, c2, smoothstep(e.x, e.y, el));
            c = mix(c, c3, smoothstep(e.y, e.z, el));
            c = mix(c, c4, smoothstep(e.z, e.w, el));
            gl_FragColor = vec4(c, 1.0); }`,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      });
      this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
      this.sky.renderOrder = -1;
      this.sky.frustumCulled = false;
      this.sky.layers.set(NOINK);
      parent.add(this.sky);

      this.sunDisc = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: discTex(),
          color: new THREE.Color(6.0, 4.4, 2.4),
          fog: false,
          depthWrite: false,
        })
      );
      this.sunHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: haloTex(),
          color: new THREE.Color(1, 1, 1),
          fog: false,
          depthWrite: false,
          depthTest: true,
          transparent: true,
          blending: THREE.AdditiveBlending,
        })
      );
      this.sunDisc.renderOrder = -0.5;
      this.sunHalo.renderOrder = 5;
      for (const s of [this.sunDisc, this.sunHalo]) {
        s.frustumCulled = false;
        s.visible = false;
        s.layers.set(NOINK);
        parent.add(s);
      }

      if (enableClouds) {
        this.cloudMaps = {
          day: [0, 1, 2, 3].map((k) => cloudHD(k, STUDIO_LIGHT_PRESETS.day.cloud)),
          golden: [0, 1, 2, 3].map((k) => cloudHD(k, STUDIO_LIGHT_PRESETS.golden.cloud)),
          night: [0, 1, 2, 3].map((k) => cloudHD(k, STUDIO_LIGHT_PRESETS.night.cloud)),
          interior: [0, 1, 2, 3].map((k) => cloudHD(k, STUDIO_LIGHT_PRESETS.interior.cloud)),
        };
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2 + 0.3;
          const d = 620 + (i % 3) * 60;
          const m = new THREE.Mesh(
            new THREE.PlaneGeometry(1, 1),
            new THREE.MeshBasicMaterial({
              map: this.cloudMaps.day[i % 4],
              color: new THREE.Color(1.1, 1.1, 1.1),
              transparent: true,
              depthWrite: false,
              fog: false,
            })
          );
          const w = 130 + (i % 4) * 30;
          m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d);
          m.scale.set(w, w / 2, 1);
          m.layers.set(NOINK);
          this.clouds.push(m);
          parent.add(m);
        }
      }
    }
  }

  update(
    mood: StudioMood,
    cam: THREE.PerspectiveCamera,
    target: THREE.Vector3,
    scene: THREE.Scene,
    overrides?: Partial<Pick<LightPreset, "az" | "el" | "fogNear" | "fogFar">>
  ): { sunDir: THREE.Vector3; gradeMode: StudioGradeMode; preset: LightPreset } {
    return this.updateBlended(mood, mood, 0, cam, target, scene, overrides);
  }

  /**
   * Smoothly interpolates all lighting, sky dome, fog, and TONE/CHAR uniforms
   * between two StudioMood presets for t in [0, 1].
   */
  updateBlended(
    moodA: StudioMood,
    moodB: StudioMood,
    tRaw: number,
    cam: THREE.PerspectiveCamera,
    target: THREE.Vector3,
    scene: THREE.Scene,
    overrides?: Partial<Pick<LightPreset, "az" | "el" | "fogNear" | "fogFar">>
  ): { sunDir: THREE.Vector3; gradeMode: StudioGradeMode; preset: LightPreset } {
    const t = Math.max(0, Math.min(1, tRaw));
    const cfgA = STUDIO_LIGHT_PRESETS[moodA];
    const cfgB = STUDIO_LIGHT_PRESETS[moodB];
    const LA = cfgA.preset;
    const LB = cfgB.preset;

    const L: LightPreset = t <= 0 ? LA : t >= 1 ? LB : {
      ...LA,
      az: lerpNum(LA.az, LB.az, t),
      el: lerpNum(LA.el, LB.el, t),
      lit: lerpTup3(LA.lit, LB.lit, t),
      shade: lerpTup3(LA.shade, LB.shade, t),
      lift: lerpTup3(LA.lift, LB.lift, t),
      lambert: lerpNum(LA.lambert, LB.lambert, t),
      sideK: lerpNum(LA.sideK, LB.sideK, t),
      term: lerpNum(LA.term, LB.term, t),
      charTint: lerpTup3(LA.charTint, LB.charTint, t),
      charShade: lerpNum(LA.charShade, LB.charShade, t),
      charGrad: lerpNum(LA.charGrad, LB.charGrad, t),
      bodyGrad: lerpNum(LA.bodyGrad, LB.bodyGrad, t),
      sideTint: lerpTup3(LA.sideTint, LB.sideTint, t),
      actorShadow: t < 0.5 ? LA.actorShadow : LB.actorShadow,
      top: lerpHex(LA.top, LB.top, t),
      hor: lerpHex(LA.hor, LB.hor, t),
      fog: lerpHex(LA.fog, LB.fog, t),
      fogNear: lerpNum(LA.fogNear, LB.fogNear, t),
      fogFar: lerpNum(LA.fogFar, LB.fogFar, t),
      sunCol: lerpHex(LA.sunCol, LB.sunCol, t),
      sunI: lerpNum(LA.sunI, LB.sunI, t),
      sky: lerpHex(LA.sky, LB.sky, t),
      ground: lerpHex(LA.ground, LB.ground, t),
      hemiI: lerpNum(LA.hemiI, LB.hemiI, t),
      sunDisc: lerpHex(LA.sunDisc, LB.sunDisc, t),
    };
    const bounce = lerpTup3(cfgA.bounce, cfgB.bounce, t);
    const sat = lerpNum(cfgA.sat, cfgB.sat, t);
    const skyColors = cfgA.sky.c.map((c, i) => lerpHex(c, cfgB.sky.c[i] ?? c, t));
    const skyElev = cfgA.sky.e.map((e, i) => lerpNum(e, cfgB.sky.e[i] ?? e, t));
    const showSun = (t < 0.5 ? cfgA.showSun : cfgB.showSun) || (cfgA.showSun && cfgB.showSun);
    const gradeMode = t < 0.5 ? cfgA.gradeMode : cfgB.gradeMode;
    const cloudMood = t < 0.5 ? moodA : moodB;

    // Camera-relative sun direction
    const dx = target.x - cam.position.x;
    const dz = target.z - cam.position.z;
    const dn = Math.hypot(dx, dz) || 1;
    const fx = dx / dn;
    const fz = dz / dn;
    const az = THREE.MathUtils.degToRad(overrides?.az ?? L.az);
    const el = THREE.MathUtils.degToRad(overrides?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az);
    const hz = fz * Math.cos(az) + fx * Math.sin(az);
    this.sunDir.set(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();

    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI;
    this.lastPreset = L;
    if (!this.patched) {
      this.patched = true;
      enablePracticalLighting(scene);
    }

    const dist = cam.position.distanceTo(target);
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, this.minFrustum, this.maxFrustum);
    if (moodA === "golden" || moodB === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(target).addScaledVector(this.sunDir, 220);
    this.sun.target.position.copy(target);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr;
    sc.right = Rr;
    sc.top = Rr;
    sc.bottom = -Rr;
    sc.near = 20;
    sc.far = 480;
    sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias;
    this.sun.shadow.normalBias = L.normalBias * (Rr / 12);

    // Sync all 8 TONE uniforms
    TONE.uLitCol.value.set(...L.lit);
    TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK;
    TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...bounce);
    TONE.uSat.value = sat;

    // Sync all 5 CHAR uniforms
    CHAR.uCharTint.value.set(...L.charTint);
    CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(...L.sideTint);

    // Sky dome + untoned fog + clouds + golden sun disc/halo
    untone(L.fog, this.fog.color);
    this.fog.near = overrides?.fogNear ?? L.fogNear;
    this.fog.far = overrides?.fogFar ?? L.fogFar;
    scene.fog = this.fog;

    if (this.enableSky && this.sky && this.skyMat) {
      const su = this.skyMat.uniforms;
      skyColors.forEach((h, i) => untone(h, su["c" + i].value));
      const e = skyElev.map((deg) => THREE.MathUtils.degToRad(deg));
      su.e.value.set(e[1], e[2], e[3], e[4]);
      this.sky.position.copy(cam.position);
      scene.background = null;

      if (this.sunDisc && this.sunHalo) {
        this.sunDisc.visible = this.sunHalo.visible = showSun;
        if (showSun) {
          this.sunDisc.position.copy(cam.position).addScaledVector(this.sunDir, 900);
          this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
          this.sunHalo.position.copy(this.sunDisc.position);
          this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
          (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
        }
      }

      if (this.cloudMaps) {
        for (let i = 0; i < this.clouds.length; i++) {
          const m = this.clouds[i];
          const mat = m.material as THREE.MeshBasicMaterial;
          m.lookAt(cam.position.x, m.position.y, cam.position.z);
          mat.map = this.cloudMaps[cloudMood][i % 4];
        }
      }
    } else {
      untone(L.top, this.bgColor);
      scene.background = this.bgColor;
    }

    return { sunDir: this.sunDir, gradeMode, preset: L };
  }

  /**
   * Adds a localized practical light pool (lantern, candle, lamp) with optional
   * volumetric light cone, warm ground pool disc, and HDR emissive bulb glow.
   */
  addPracticalLight(parent: THREE.Object3D, opts: PracticalLightOpts): PracticalLightHandle {
    const color = opts.color ?? "#ffaa44";
    const baseIntensity = opts.intensity ?? 4.5;
    const distance = opts.distance ?? 10;
    const decay = opts.decay ?? 1.6;

    const group = new THREE.Group();
    group.position.set(...opts.position);
    parent.add(group);

    const pointLight = new THREE.PointLight(color, baseIntensity, distance, decay);
    group.add(pointLight);

    let coneMat: THREE.MeshBasicMaterial | null = null;
    const baseConeOpacity = opts.cone?.opacity ?? 0.16;
    if (opts.cone) {
      const ch = opts.cone.height ?? 2.8;
      const cr = opts.cone.radius ?? 1.3;
      const geo = new THREE.ConeGeometry(cr, ch, 24, 1, true);
      geo.translate(0, -ch * 0.5, 0);
      coneMat = new THREE.MeshBasicMaterial({
        map: coneTex(),
        color: new THREE.Color(color),
        transparent: true,
        opacity: baseConeOpacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      });
      const coneMesh = new THREE.Mesh(geo, coneMat);
      if (opts.cone.dir) {
        const q = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, -1, 0),
          new THREE.Vector3(...opts.cone.dir).normalize()
        );
        coneMesh.quaternion.copy(q);
      }
      coneMesh.layers.set(NOINK);
      group.add(coneMesh);
    }

    let poolMat: THREE.MeshBasicMaterial | null = null;
    const basePoolOpacity = opts.groundPool?.opacity ?? 0.42;
    if (opts.groundPool) {
      const pr = opts.groundPool.radius ?? 2.4;
      const geo = new THREE.CircleGeometry(pr, 32);
      poolMat = new THREE.MeshBasicMaterial({
        map: poolTex(),
        color: new THREE.Color(color),
        transparent: true,
        opacity: basePoolOpacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      });
      const poolMesh = new THREE.Mesh(geo, poolMat);
      poolMesh.rotation.x = -Math.PI / 2;
      poolMesh.position.y = (opts.groundPool.y ?? 0.025) - opts.position[1];
      poolMesh.layers.set(NOINK);
      group.add(poolMesh);
    }

    let bulbMat: THREE.SpriteMaterial | null = null;
    if (opts.bulbRadius !== 0) {
      const br = opts.bulbRadius ?? 0.45;
      bulbMat = new THREE.SpriteMaterial({
        map: haloTex(),
        color: new THREE.Color(color).multiplyScalar(2.4),
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      });
      const bulb = new THREE.Sprite(bulbMat);
      bulb.scale.setScalar(br * 2.6);
      bulb.layers.set(NOINK);
      group.add(bulb);
    }

    const handle: PracticalLightHandle = {
      group,
      pointLight,
      setIntensity: (k: number, flicker = 1) => {
        const m = Math.max(0, k) * flicker;
        pointLight.intensity = baseIntensity * m;
        if (coneMat) coneMat.opacity = baseConeOpacity * Math.min(1.4, m);
        if (poolMat) poolMat.opacity = basePoolOpacity * Math.min(1.4, m);
        if (bulbMat) bulbMat.opacity = Math.min(1, 0.9 * m);
        group.visible = m > 0.002;
      },
      setPosition: (pos: [number, number, number]) => {
        group.position.set(...pos);
      },
    };
    this.practicals.push({ h: handle, color, base: baseIntensity, distance });
    enablePracticalLighting(parent);
    return handle;
  }

  /** Re-scan a subtree for twoTone materials that should receive practical (point) light. */
  refreshPracticalLighting(root: THREE.Object3D): number {
    return enablePracticalLighting(root);
  }

  /**
   * Snapshot of the real scene lights for StudioCastStage so characters get the
   * same sun direction/colour and practical lights (lantern, lamps) as the props.
   * Pass the result as lighting in StudioCastStage.update(...).
   */
  stageLighting(): StageLighting {
    const L = this.lastPreset ?? STUDIO_LIGHT_PRESETS.day.preset;
    const sources = this.practicals
      .filter((p) => p.h.group.visible && p.h.pointLight.intensity > 0.01)
      .map((p) => {
        const v = new THREE.Vector3();
        p.h.group.getWorldPosition(v);
        return {
          pos: [v.x, v.y, v.z] as [number, number, number],
          color: p.color,
          intensity: Math.min(1.5, p.h.pointLight.intensity / Math.max(0.01, p.base)),
          radius: Math.max(1.2, p.distance * 0.3),
        };
      });
    return {
      sunColor: L.sunCol,
      sunStrength: Math.max(0.35, Math.min(1.3, L.sunI / 3.2)),
      skyColor: L.sky,
      groundColor: L.ground,
      sources,
    };
  }

  getSunDirection(): THREE.Vector3 {
    return this.sunDir;
  }

  light2D(cam: THREE.Camera, mirror = false): number {
    this.right.setFromMatrixColumn(cam.matrixWorld, 0);
    const sx = this.sunDir.dot(this.right) * (mirror ? -1 : 1);
    const sy = -this.sunDir.y;
    return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
  }
}
