import * as THREE from "three";

/**
 * Bridge's two-tone shader overwrites `reflectedLight.directDiffuse` with the
 * sun term only, so scene PointLights (lanterns, lamps, candles) never light
 * props. This patch (applied on top of twoTone, without touching bridge/)
 * adds a toon-banded point-light term: a lantern now lights the side of the
 * pedestal, bricks and signs that FACE it, with a crisp terminator, and the
 * far side stays in sun/shade tone.
 */
const PRACTICAL_GLSL = /* glsl */ `
#if NUM_POINT_LIGHTS > 0
{
  vec3 pAcc = vec3( 0.0 );
  for ( int pi = 0; pi < NUM_POINT_LIGHTS; pi ++ ) {
    PointLight pl = pointLights[ pi ];
    vec3 lv = pl.position - geometryPosition;
    float ld = length( lv );
    vec3 ldir = lv / max( ld, 1e-4 );
    float att = getDistanceAttenuation( ld, pl.distance, pl.decay );
    float nd = dot( geometryNormal, ldir );
    float band = smoothstep( -0.04, 0.2, nd );
    float soft = 0.55 + 0.45 * clamp( nd, 0.0, 1.0 );
    pAcc += pl.color * att * band * soft;
  }
  reflectedLight.directDiffuse += diffuseColor.rgb * pAcc * 0.62;
}
#endif
`;

const FLAG = "__studioPractical";

function patchMaterial(m: THREE.Material): void {
  const mm = m as THREE.Material & { onBeforeCompile: (s: any, r: any) => void; customProgramCacheKey: () => string };
  if ((mm as any)[FLAG]) return;
  if (!(m instanceof THREE.MeshLambertMaterial) && !(m instanceof THREE.MeshPhongMaterial)) return;
  (mm as any)[FLAG] = true;
  const prev = mm.onBeforeCompile;
  const prevKey = mm.customProgramCacheKey;
  mm.onBeforeCompile = (sh, r) => {
    prev?.call(mm, sh, r);
    const fs: string = sh.fragmentShader;
    const marker = "reflectedLight.indirectDiffuse = vec3( 0.0 );";
    const i = fs.indexOf(marker);
    if (i < 0) return; // not a twoTone material
    const e = fs.indexOf("#endif", i);
    if (e < 0) return;
    const at = e + "#endif".length;
    sh.fragmentShader = fs.slice(0, at) + "\n" + PRACTICAL_GLSL + fs.slice(at);
  };
  mm.customProgramCacheKey = () => (prevKey ? prevKey.call(mm) : "") + "|practical1";
  mm.needsUpdate = true;
}

/** Patch every twoTone Lambert/Phong material under `root` (idempotent). */
export function enablePracticalLighting(root: THREE.Object3D): number {
  let n = 0;
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh && !(o as THREE.InstancedMesh).isInstancedMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (mat && !(mat as any)[FLAG]) {
        patchMaterial(mat);
        n++;
      }
    }
  });
  return n;
}
