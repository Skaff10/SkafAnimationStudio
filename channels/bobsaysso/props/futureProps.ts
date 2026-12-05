// Hero 3D props for Bob Says So Episode 005 ("The Day Every Human Received a Message From the Future").
import * as THREE from "three";
import { twoTone } from "../../../apps/renderer/src/videos/bridge/shade";

export type PhoneScreenMode = "globalMsg" | "doNotSend" | "timestampZoom" | "transmitting";

export interface HeroPhoneHandle {
  root: THREE.Group;
  setScreen: (mode: PhoneScreenMode, progress: number, frame: number) => void;
}

/**
 * High-detail 3D smartphone with dynamic 512x1024 CanvasTexture UI showing
 * the future timestamp ("TOMORROW · 12:00 PM"), warning text, and transmission state.
 */
export function createHeroPhone(): HeroPhoneHandle {
  const root = new THREE.Group();

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  // Beveled dark metallic chassis
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 1.24, 0.06),
    twoTone(new THREE.MeshPhongMaterial({ color: "#1e293b", specular: "#94a3b8", shininess: 40 }), 0.3)
  );
  body.castShadow = true;
  root.add(body);

  // Cyan/blue glowing side trim
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 1.26, 0.03),
    new THREE.MeshBasicMaterial({ color: "#38bdf8", toneMapped: false })
  );
  root.add(trim);

  // Glass screen plane
  const screenMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 1.14), screenMat);
  screen.position.z = 0.032;
  root.add(screen);

  // Dynamic Island / Speaker notch
  const notch = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.035, 0.01),
    new THREE.MeshBasicMaterial({ color: "#020617" })
  );
  notch.position.set(0, 0.51, 0.036);
  root.add(notch);

  let lastKey = "";
  const setScreen = (mode: PhoneScreenMode, progress: number, frame: number) => {
    const qProg = Math.round(progress * 20) / 20;
    const blinkOn = Math.floor(frame / 8) % 2 === 0;
    const key = `${mode}|${qProg}|${blinkOn ? 1 : 0}`;
    if (key === lastKey) return;
    lastKey = key;

    const w = 512;
    const h = 1024;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#050d1e");
    grad.addColorStop(1, "#0b1936");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle grid lines
    ctx.strokeStyle = "rgba(56, 189, 248, 0.09)";
    ctx.lineWidth = 2;
    for (let y = 80; y < h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Top status bar
    ctx.fillStyle = "#bae6fd";
    ctx.font = "bold 24px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("12:00 PM", 34, 62);
    ctx.textAlign = "right";
    ctx.fillStyle = mode === "transmitting" ? "#ef4444" : "#38bdf8";
    ctx.fillText(mode === "transmitting" ? "5G · SENDING" : "5G · 100%", w - 34, 62);

    // Future Timestamp Pill
    const isTimestampFocus = mode === "timestampZoom";
    const pillY = isTimestampFocus ? 220 : 140;
    const pillH = isTimestampFocus ? 120 : 78;
    ctx.beginPath();
    ctx.roundRect(36, pillY, w - 72, pillH, 22);
    ctx.fillStyle = mode === "transmitting" ? "rgba(239, 68, 68, 0.25)" : "rgba(56, 189, 248, 0.18)";
    ctx.fill();
    ctx.lineWidth = isTimestampFocus ? 6 : 3;
    ctx.strokeStyle = mode === "transmitting" ? "#ef4444" : isTimestampFocus ? "#facc15" : "#38bdf8";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = isTimestampFocus ? "#fde047" : "#7dd3fc";
    ctx.font = `900 ${isTimestampFocus ? 32 : 24}px 'Arial Black', sans-serif`;
    ctx.fillText("SENT: TOMORROW · 12:00 PM", w / 2, pillY + pillH * 0.44);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 20px 'Segoe UI', sans-serif";
    ctx.fillText("+24 HOURS AHEAD", w / 2, pillY + pillH * 0.78);

    // Main Message Card
    const cardY = isTimestampFocus ? 390 : 275;
    ctx.beginPath();
    ctx.roundRect(36, cardY, w - 72, 340, 28);
    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = mode === "transmitting" && blinkOn ? "#ef4444" : "#38bdf8";
    ctx.stroke();

    // Warning dot
    ctx.beginPath();
    ctx.arc(76, cardY + 54, 12, 0, Math.PI * 2);
    ctx.fillStyle = mode === "globalMsg" ? "#38bdf8" : "#ef4444";
    ctx.fill();

    ctx.textAlign = "left";
    ctx.fillStyle = mode === "globalMsg" ? "#7dd3fc" : "#fca5a5";
    ctx.font = "900 22px 'Arial Black', sans-serif";
    ctx.fillText(mode === "globalMsg" ? "GLOBAL BROADCAST" : "PERSONAL WARNING", 104, cardY + 62);

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    if (mode === "globalMsg") {
      ctx.font = "900 38px 'Arial Black', sans-serif";
      ctx.fillText("THE POWER GRID", w / 2, cardY + 165);
      ctx.fillText("FAILS AT 12:00.", w / 2, cardY + 215);
    } else {
      ctx.font = "900 44px 'Arial Black', sans-serif";
      ctx.fillText("DO NOT SEND", w / 2, cardY + 165);
      ctx.fillText("THIS MESSAGE.", w / 2, cardY + 222);
    }

    // Bottom Transmission Bar
    if (mode === "transmitting") {
      ctx.beginPath();
      ctx.roundRect(36, 680, w - 72, 165, 22);
      ctx.fillStyle = "rgba(127, 29, 29, 0.88)";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#ef4444";
      ctx.stroke();

      ctx.fillStyle = "#fecaca";
      ctx.font = "900 24px 'Arial Black', sans-serif";
      ctx.fillText("TRANSMITTING TO ALL", w / 2, 735);
      ctx.fillText("DEVICES ON EARTH...", w / 2, 768);

      ctx.beginPath();
      ctx.roundRect(68, 795, w - 136, 24, 12);
      ctx.fillStyle = "#450a0a";
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(68, 795, Math.max(24, (w - 136) * Math.min(1, progress)), 24, 12);
      ctx.fillStyle = "#38bdf8";
      ctx.fill();
    }

    tex.needsUpdate = true;
  };

  return { root, setScreen };
}

export interface TransmissionWavesHandle {
  root: THREE.Group;
  updateWaves: (t: number, active: boolean, origin: [number, number, number], maxScale?: number) => void;
}

/** Expanding glowing cyan/blue 3D signal rings for the phone & city broadcast tower. */
export function createTransmissionWaves(): TransmissionWavesHandle {
  const root = new THREE.Group();
  const rings: THREE.Mesh[] = [];

  for (let i = 0; i < 8; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.045, 8, 36),
      new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? "#ef4444" : "#38bdf8",
        transparent: true,
        opacity: 0.85,
        toneMapped: false,
      })
    );
    ring.visible = false;
    root.add(ring);
    rings.push(ring);
  }

  const updateWaves = (t: number, active: boolean, origin: [number, number, number], maxScale = 7) => {
    root.visible = active;
    if (!active) return;
    root.position.set(...origin);
    rings.forEach((ring, i) => {
      const phase = ((t * 1.15 + i / rings.length) % 1 + 1) % 1;
      const sc = 0.25 + phase * maxScale;
      ring.visible = true;
      ring.scale.setScalar(sc);
      ring.rotation.set(Math.sin(i) * 0.25, Math.cos(i) * 0.25, 0);
      const mat = ring.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, (1 - phase) * 0.85);
    });
  };

  return { root, updateWaves };
}

export interface FloatingAlertsHandle {
  root: THREE.Group;
  updateAlerts: (t: number, active: boolean) => void;
}

/** 6 angled glowing 3D warning panels hovering over panicked city crowds. */
export function createFloatingAlerts(): FloatingAlertsHandle {
  const root = new THREE.Group();
  const labels = [
    "DON'T BOARD THAT TRAIN",
    "PULL OVER NOW",
    "DON'T OPEN THAT DOOR",
    "EVACUATE BRIDGE",
    "TOMORROW · 12:00 PM",
    "SOURCE UNKNOWN",
  ];
  const panels: THREE.Mesh[] = [];

  labels.forEach((txt, i) => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 160;
    const g = c.getContext("2d")!;
    const isRed = i % 2 === 0;
    g.fillStyle = isRed ? "#450a0a" : "#082f49";
    g.fillRect(0, 0, 512, 160);
    g.strokeStyle = isRed ? "#ef4444" : "#38bdf8";
    g.lineWidth = 10;
    g.strokeRect(5, 5, 502, 150);
    g.fillStyle = "#ffffff";
    g.font = "900 34px 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(txt, 256, 84);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.55),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.94, toneMapped: false })
    );
    mesh.position.set(
      (i % 2 === 0 ? -1 : 1) * (1.2 + (i % 3) * 0.45),
      2.25 + (i % 3) * 0.68,
      -0.8 - i * 0.65
    );
    mesh.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.16;
    root.add(mesh);
    panels.push(mesh);
  });

  const updateAlerts = (t: number, active: boolean) => {
    root.visible = active;
    if (!active) return;
    panels.forEach((p, i) => {
      p.position.y = 2.15 + (i % 3) * 0.62 + Math.sin(t * 3.2 + i * 1.4) * 0.08;
    });
  };

  return { root, updateAlerts };
}
