import * as THREE from "three";
import { twoTone } from "../rendering";
import {
  STUDIO_PLUM_INK,
  type Character3DBlueprint,
  type OutlineSpec,
  type ResolvedBodyMetrics,
  type TorsoOutfitSpec,
} from "./blueprints";
import { createInvertedHullOutline } from "./hairAndHats";

const OUTFIT_W = 1024;
const OUTFIT_H = 512;

/**
 * Draw crisp lower-hemisphere pants + belt/waistband across the full 360° circumference.
 */
function drawPantsAndBelt(
  ctx: CanvasRenderingContext2D,
  outfit: TorsoOutfitSpec,
  inkColor: string,
  waistY = 368
): void {
  const cx = OUTFIT_W * 0.5;
  const pants = outfit.pantsColor ?? "#283548";
  const belt = outfit.beltColor ?? "#382821";

  // Lower hemisphere pants
  ctx.fillStyle = pants;
  ctx.fillRect(0, waistY, OUTFIT_W, OUTFIT_H - waistY);

  // Subtle vertical trouser crease / fly seam on front (+Z at x = 512)
  ctx.strokeStyle = inkColor;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, waistY + 26);
  ctx.lineTo(cx, waistY + 78);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Belt / waistband
  ctx.fillStyle = belt;
  ctx.fillRect(0, waistY - 12, OUTFIT_W, 24);
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, waistY - 12);
  ctx.lineTo(OUTFIT_W, waistY - 12);
  ctx.moveTo(0, waistY + 12);
  ctx.lineTo(OUTFIT_W, waistY + 12);
  ctx.stroke();

  // Metallic buckle centered at +Z
  ctx.fillStyle = "#D4A84F";
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(cx - 22, waistY - 15, 44, 30, 5);
  ctx.fill();
  ctx.stroke();
}

/**
 * Create a 1024x512 procedural CanvasTexture for the capsule torso UV map.
 * Drawn centered at x = 512 (u = 0.5) so rotating the torso mesh by +PI around Y
 * aligns the front outfit details dead-center on +Z.
 */
export function createTorsoOutfitTexture(
  outfit: TorsoOutfitSpec,
  inkColor = STUDIO_PLUM_INK
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = OUTFIT_W;
  canvas.height = OUTFIT_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Failed to acquire 2D context for createTorsoOutfitTexture");
  }

  const W = OUTFIT_W;
  const H = OUTFIT_H;
  const cx = W * 0.5;

  // Base fabric fill + subtle vertical shading for depth
  const baseGrad = ctx.createLinearGradient(0, 0, 0, H);
  baseGrad.addColorStop(0, outfit.baseColor);
  baseGrad.addColorStop(0.75, outfit.baseColor);
  baseGrad.addColorStop(1, outfit.baseColor);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  const under = outfit.undershirtColor ?? "#F6EFE2";
  const accent = outfit.accentColor ?? "#B83A2D";
  const trim = outfit.trimColor ?? "#28242E";

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  switch (outfit.pattern) {
    case "solid": {
      drawPantsAndBelt(ctx, outfit, inkColor, 368);
      ctx.fillStyle = under;
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(cx, 114, 48, 28, 0, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case "hoodie_open": {
      // Bob: Clean open zip-up hoodie + curved crew-neck cream tee + brick-red stripe + drawstrings + pockets + jeans
      drawPantsAndBelt(ctx, outfit, inkColor, 372);

      // Ribbed hoodie bottom hem
      ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
      ctx.fillRect(0, 336, W, 24);
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 336);
      ctx.lineTo(W, 336);
      ctx.stroke();

      // Clean open undershirt panel with curved crew-neck top
      ctx.fillStyle = under;
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx - 42, 118);
      ctx.quadraticCurveTo(cx, 136, cx + 42, 118);
      ctx.lineTo(cx + 34, 356);
      ctx.lineTo(cx - 34, 356);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Brick-red chest stripe across tee
      ctx.fillStyle = accent;
      ctx.fillRect(cx - 39, 204, 78, 24);
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 3;
      ctx.strokeRect(cx - 39, 204, 78, 24);

      // Clean zipper tracks on hoodie lapel edges
      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(cx - 44, 132);
      ctx.lineTo(cx - 36, 352);
      ctx.moveTo(cx + 44, 132);
      ctx.lineTo(cx + 36, 352);
      ctx.stroke();
      ctx.setLineDash([]);

      // Symmetrical hoodie grommets & drawstrings with aglets
      for (const side of [-1, 1] as const) {
        const gx = cx + side * 36;
        ctx.fillStyle = inkColor;
        ctx.beginPath();
        ctx.arc(gx, 134, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = under;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(gx, 136);
        ctx.lineTo(gx, 204);
        ctx.stroke();

        ctx.strokeStyle = inkColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(gx, 202);
        ctx.lineTo(gx, 210);
        ctx.stroke();
      }

      // Symmetrical stitched kangaroo pockets on both flanks
      ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 4;
      for (const side of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(cx + side * 42, 274);
        ctx.lineTo(cx + side * 116, 294);
        ctx.lineTo(cx + side * 116, 332);
        ctx.lineTo(cx + side * 38, 332);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case "bomber_jacket": {
      // Jack: Mustard bomber jacket + charcoal collar/hem + zipper + chest flap + welt pockets + charcoal pants
      drawPantsAndBelt(ctx, outfit, inkColor, 376);

      // Ribbed charcoal bomber hem
      ctx.fillStyle = trim;
      ctx.fillRect(0, 340, W, 32);
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 340);
      ctx.lineTo(W, 340);
      ctx.stroke();

      // Charcoal varsity collar + inner tee
      ctx.fillStyle = under;
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 56, 98);
      ctx.lineTo(cx + 56, 98);
      ctx.lineTo(cx + 28, 170);
      ctx.lineTo(cx - 28, 170);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Center metal zipper + pull tab
      ctx.strokeStyle = trim;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(cx, 170);
      ctx.lineTo(cx, 368);
      ctx.stroke();

      ctx.fillStyle = "#E2E8F0";
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(cx - 7, 178, 14, 22, 3);
      ctx.fill();
      ctx.stroke();

      // Buttoned chest flap pocket
      if (outfit.hasPocket) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
        ctx.strokeStyle = inkColor;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(cx + 46, 198, 56, 56, 8);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + 46, 216);
        ctx.lineTo(cx + 102, 216);
        ctx.stroke();
      }

      // Angled side welt pockets
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 5;
      for (const side of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(cx + side * 66, 290);
        ctx.lineTo(cx + side * 124, 316);
        ctx.stroke();
      }
      break;
    }

    case "utility_overshirt": {
      // Cal: Forest-olive utility overshirt + folded collar lapels + 4 buttons + dual pockets + pen + khaki chinos
      drawPantsAndBelt(ctx, outfit, inkColor, 376);

      // Undershirt V-neck
      ctx.fillStyle = under;
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 52, 98);
      ctx.lineTo(cx + 52, 98);
      ctx.lineTo(cx, 194);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Folded collar lapels
      ctx.fillStyle = outfit.baseColor;
      for (const side of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(cx + side * 52, 98);
        ctx.lineTo(cx + side * 78, 140);
        ctx.lineTo(cx + side * 16, 178);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Button placket
      ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
      ctx.fillRect(cx - 14, 194, 28, 176);
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 14, 194);
      ctx.lineTo(cx - 14, 368);
      ctx.moveTo(cx + 14, 194);
      ctx.lineTo(cx + 14, 368);
      ctx.stroke();

      const btnCount = outfit.buttons ?? 4;
      for (let i = 0; i < btnCount; i++) {
        ctx.fillStyle = "#F1F5F9";
        ctx.strokeStyle = inkColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, 214 + i * 42, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Dual buttoned chest utility pockets + pen in left pocket
      if (outfit.hasPocket) {
        for (const side of [-1, 1] as const) {
          const px = side < 0 ? cx - 108 : cx + 48;
          ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
          ctx.strokeStyle = inkColor;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(px, 206, 60, 62, 8);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(px, 224);
          ctx.lineTo(px + 60, 224);
          ctx.stroke();
        }
        // Pen clipped in left chest pocket
        ctx.fillStyle = "#FBBF24";
        ctx.strokeStyle = inkColor;
        ctx.lineWidth = 3;
        ctx.fillRect(cx - 68, 188, 9, 24);
        ctx.strokeRect(cx - 68, 188, 9, 24);
      }
      break;
    }

    case "apron": {
      // Guest Chef: Crisp white apron + neck strap + waist ties + front pocket over dark slate pants
      drawPantsAndBelt(ctx, { ...outfit, pantsColor: outfit.pantsColor ?? "#334155" }, inkColor, 384);

      // Waist tie band wrapping 360°
      ctx.fillStyle = accent;
      ctx.fillRect(0, 276, W, 20);
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 276);
      ctx.lineTo(W, 276);
      ctx.moveTo(0, 296);
      ctx.lineTo(W, 296);
      ctx.stroke();

      // Apron bib + skirt
      ctx.fillStyle = accent;
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(cx - 102, 152, 204, 248, 14);
      ctx.fill();
      ctx.stroke();

      // Neck straps
      ctx.lineWidth = 10;
      ctx.strokeStyle = accent;
      ctx.beginPath();
      ctx.moveTo(cx - 72, 152);
      ctx.lineTo(cx - 56, 98);
      ctx.moveTo(cx + 72, 152);
      ctx.lineTo(cx + 56, 98);
      ctx.stroke();

      // Front apron pocket
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(cx - 62, 308, 124, 60, 8);
      ctx.stroke();
      break;
    }

    case "dress": {
      // Detailed dress: collared/V-neck bodice + cinched waist ribbon + pleated skirt + hem trim
      ctx.fillStyle = outfit.baseColor;
      ctx.fillRect(0, 0, W, H);

      // Undershirt / collar trim
      ctx.fillStyle = under;
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 54, 98);
      ctx.lineTo(cx + 54, 98);
      ctx.lineTo(cx, 178);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cinched waist ribbon + bow/buckle
      const ribbon = accent;
      ctx.fillStyle = ribbon;
      ctx.fillRect(0, 256, W, 28);
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 256);
      ctx.lineTo(W, 256);
      ctx.moveTo(0, 284);
      ctx.lineTo(W, 284);
      ctx.stroke();

      // Center ribbon bow
      ctx.fillStyle = ribbon;
      ctx.beginPath();
      ctx.ellipse(cx - 22, 270, 20, 12, -0.2, 0, Math.PI * 2);
      ctx.ellipse(cx + 22, 270, 20, 12, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pleated skirt lines
      ctx.strokeStyle = inkColor;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 4;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 38, 288);
        ctx.lineTo(cx + i * 48, 412);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Hem trim band
      ctx.fillStyle = trim;
      ctx.fillRect(0, 392, W, 24);
      break;
    }

    case "suit_tie": {
      drawPantsAndBelt(ctx, outfit, inkColor, 376);
      ctx.fillStyle = under;
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 58, 98);
      ctx.lineTo(cx + 58, 98);
      ctx.lineTo(cx, 256);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(cx - 14, 124);
      ctx.lineTo(cx + 14, 124);
      ctx.lineTo(cx + 22, 298);
      ctx.lineTo(cx, 330);
      ctx.lineTo(cx - 22, 298);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case "overalls": {
      ctx.fillStyle = under;
      ctx.fillRect(0, 0, W, 232);
      ctx.fillStyle = outfit.baseColor;
      ctx.fillRect(0, 232, W, H - 232);
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.rect(cx - 92, 166, 184, 72);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(cx - 92, 102, 28, 68);
      ctx.strokeRect(cx - 92, 102, 28, 68);
      ctx.fillRect(cx + 64, 102, 28, 68);
      ctx.strokeRect(cx + 64, 102, 28, 68);

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(cx - 78, 182, 8, 0, Math.PI * 2);
      ctx.arc(cx + 78, 182, 8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case "uniform": {
      drawPantsAndBelt(ctx, outfit, inkColor, 368);
      ctx.strokeStyle = inkColor;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, 120);
      ctx.lineTo(cx, 356);
      ctx.stroke();
      ctx.globalAlpha = 1;

      if (outfit.badgeLabel || outfit.hasPocket) {
        ctx.fillStyle = accent;
        ctx.strokeStyle = inkColor;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(cx + 44, 188, 56, 32, 6);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case "tshirt_stripe": {
      drawPantsAndBelt(ctx, outfit, inkColor, 376);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 198, W, 48);
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 198);
      ctx.lineTo(W, 198);
      ctx.moveTo(0, 246);
      ctx.lineTo(W, 246);
      ctx.stroke();
      break;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Subtle 3D clothing trim mounted on TorsoPropsMount (e.g. Bob's draped hood collar, dress skirt flare).
 */
export function buildTorsoTrimGroup(
  blueprint: Character3DBlueprint,
  metrics: ResolvedBodyMetrics,
  outline: OutlineSpec
): THREE.Group {
  const group = new THREE.Group();
  group.name = "TorsoTrimGroup";
  const H = metrics.H;
  const t = metrics.outlineThickness * 0.8;

  if (blueprint.outfit.pattern === "hoodie_open") {
    // Symmetrical rear-only draped hood collar strictly behind neck (-Z)
    const hoodGeo = new THREE.TorusGeometry(metrics.torsoW * 0.32, 0.065 * H, 10, 18, Math.PI);
    hoodGeo.rotateX(Math.PI * 0.45);
    hoodGeo.rotateZ(Math.PI);
    const hoodMat = twoTone(
      new THREE.MeshLambertMaterial({ color: blueprint.outfit.baseColor })
    );
    const hood = new THREE.Mesh(hoodGeo, hoodMat);
    hood.position.set(0, metrics.torsoH * 0.36, -metrics.torsoD * 0.28);
    hood.castShadow = true;
    hood.receiveShadow = true;
    const hull = createInvertedHullOutline(hoodGeo, t, outline.color);
    hull.position.copy(hood.position);
    group.add(hood, hull);
  } else if (blueprint.outfit.pattern === "dress") {
    // Flared skirt silhouette around lower torso
    const skirtGeo = new THREE.CylinderGeometry(
      metrics.torsoW * 0.44,
      metrics.torsoW * 0.62,
      metrics.torsoH * 0.42,
      20
    );
    skirtGeo.scale(1, 1, metrics.torsoD / metrics.torsoW);
    const skirtMat = twoTone(
      new THREE.MeshLambertMaterial({ color: blueprint.outfit.baseColor })
    );
    const skirt = new THREE.Mesh(skirtGeo, skirtMat);
    skirt.position.set(0, -metrics.torsoH * 0.24, 0);
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    const hull = createInvertedHullOutline(skirtGeo, t, outline.color);
    hull.position.copy(skirt.position);
    group.add(skirt, hull);
  }

  return group;
}
