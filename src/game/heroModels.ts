import * as THREE from 'three';
import { HeroClassId, Team } from './types';
import type { AnimatedModelParts } from './models';

// Cached procedural micro-detail maps so every hero gets crisp surface sheen with zero overhead
let cachedMetalBump: THREE.CanvasTexture | null = null;
let cachedClothBump: THREE.CanvasTexture | null = null;

function getMetalBumpMap(): THREE.CanvasTexture {
  if (cachedMetalBump) return cachedMetalBump;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 650; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * size;
    const py = Math.abs(y) * size;
    const len = 10 + (i % 24);
    const v = 108 + (i % 48);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(px, py, len, 1.2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cachedMetalBump = tex;
  return tex;
}

let cachedWc3Paint: THREE.CanvasTexture | null = null;

// Shared hand-painted Warcraft 3 Classic brush/vignette diffuse texture (cached once for all characters)
export function getWc3PaintMap(): THREE.CanvasTexture {
  if (cachedWc3Paint) return cachedWc3Paint;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Soft warm-lit vertical painterly gradient (top lighter, lower edge richer shadow)
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0.0, '#fbf6ec');
  grad.addColorStop(0.55, '#e8e0d2');
  grad.addColorStop(1.0, '#bfb4a2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Broad hand-painted dabs/brushstrokes reminiscent of WC3 Classic textures
  for (let i = 0; i < 190; i++) {
    const rx = Math.abs(Math.sin(i * 12.9898 + 1.1) * 43758.5453) % 1;
    const ry = Math.abs(Math.sin(i * 78.233 + 2.3) * 43758.5453) % 1;
    const rw = 10 + (i % 18);
    const rh = 4 + (i % 9);
    const light = i % 3 === 0;
    ctx.fillStyle = light ? 'rgba(255,248,232,0.16)' : 'rgba(64,50,38,0.13)';
    ctx.beginPath();
    ctx.ellipse(rx * size, ry * size, rw * 0.5, rh * 0.5, (rx - 0.5) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle painted panel edge wear along borders for crisp low-poly bevel readability
  ctx.strokeStyle = 'rgba(255,246,220,0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, size - 8, size - 8);
  ctx.strokeStyle = 'rgba(38,28,20,0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, size - 3, size - 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cachedWc3Paint = tex;
  return tex;
}

function getClothBumpMap(): THREE.CanvasTexture {
  if (cachedClothBump) return cachedClothBump;
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#787878';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? '#949494' : '#646464';
    ctx.fillRect(0, y, size, 1.5);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(200,200,200,0.22)' : 'rgba(60,60,60,0.22)';
    ctx.fillRect(x, 0, 1.5, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  cachedClothBump = tex;
  return tex;
}

function makeContactShadow(tex: THREE.CanvasTexture, radius: number): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.5, radius * 2.5), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.04;
  return mesh;
}

function makeTaperedTube(
  points: THREE.Vector3[],
  rStart: number,
  rEnd: number,
  tubularSegs = 6,
  radialSegs = 4,
): THREE.BufferGeometry {
  tubularSegs = Math.min(tubularSegs, 6);
  radialSegs = Math.min(radialSegs, 4);
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegs, 1, radialSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const ringVerts = radialSegs + 1;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const r = THREE.MathUtils.lerp(rStart, rEnd, t);
    curve.getPointAt(t, center);
    for (let j = 0; j < ringVerts; j++) {
      const idx = i * ringVerts + j;
      v.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(r).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function makeExtrudedCentered(
  shape: THREE.Shape,
  depth: number,
  bevelSize = 0.025,
  bevelThickness = 0.025,
): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 2,
    steps: 1,
    bevelSize,
    bevelThickness,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function makeSculptedCape(
  topW: number,
  botW: number,
  len: number,
  notchDepth: number,
  mat: THREE.Material,
  trimMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(-topW * 0.5, 0);
  s.lineTo(topW * 0.5, 0);
  s.quadraticCurveTo(botW * 0.52, -len * 0.55, botW * 0.5, -len);
  if (notchDepth > 0) {
    s.lineTo(botW * 0.18, -len + notchDepth * 0.55);
    s.lineTo(0, -len + notchDepth);
    s.lineTo(-botW * 0.18, -len + notchDepth * 0.55);
  } else {
    s.quadraticCurveTo(0, -len - 0.14, -botW * 0.5, -len);
  }
  s.lineTo(-botW * 0.5, -len);
  s.quadraticCurveTo(-botW * 0.52, -len * 0.55, -topW * 0.5, 0);
  const capeGeo = makeExtrudedCentered(s, 0.055, 0.015, 0.015);
  const capeMesh = new THREE.Mesh(capeGeo, mat);
  capeMesh.rotation.x = 0.16;
  capeMesh.castShadow = true;
  g.add(capeMesh);

  // Sculpted shoulder clasp & upper mantle ridge
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(topW * 1.06, 0.14, 0.16), trimMat);
  clasp.position.set(0, -0.02, 0.02);
  g.add(clasp);

  // Lower trim accent chevron
  const trimBar = new THREE.Mesh(new THREE.BoxGeometry(botW * 0.88, 0.1, 0.09), trimMat);
  trimBar.position.set(0, -len * 0.82, -len * 0.13);
  trimBar.rotation.x = 0.16;
  g.add(trimBar);
  return g;
}

function makeGearGeometry(outerR: number, innerR: number, teeth: number, thickness: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.5;
    const a3 = a0 + step * 0.72;
    const p0x = Math.cos(a0) * innerR;
    const p0y = Math.sin(a0) * innerR;
    if (i === 0) s.moveTo(p0x, p0y);
    else s.lineTo(p0x, p0y);
    s.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    s.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    s.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
  }
  s.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR * 0.42, 0, Math.PI * 2, true);
  s.holes.push(hole);
  return makeExtrudedCentered(s, thickness, 0.015, 0.015);
}

function makeHeaterShieldGeo(w: number, h: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.5, h * 0.42);
  s.quadraticCurveTo(0, h * 0.56, w * 0.5, h * 0.42);
  s.lineTo(w * 0.48, -h * 0.02);
  s.quadraticCurveTo(w * 0.36, -h * 0.36, 0, -h * 0.56);
  s.quadraticCurveTo(-w * 0.36, -h * 0.36, -w * 0.48, -h * 0.02);
  s.closePath();
  return makeExtrudedCentered(s, 0.1, 0.03, 0.03);
}

function makeWingBladeGeo(len: number, width: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(width * 0.9, len * 0.28, width * 1.1, len * 0.72);
  s.lineTo(width * 0.45, len);
  s.lineTo(width * 0.5, len * 0.68);
  s.lineTo(width * 0.1, len * 0.85);
  s.lineTo(0.08, len * 0.42);
  s.lineTo(-width * 0.14, len * 0.22);
  s.closePath();
  return makeExtrudedCentered(s, 0.06, 0.015, 0.015);
}

interface HeroPalette {
  armor: THREE.MeshLambertMaterial;
  armorDark: THREE.MeshLambertMaterial;
  trim: THREE.MeshLambertMaterial;
  blade: THREE.MeshLambertMaterial;
  leather: THREE.MeshLambertMaterial;
  cloth: THREE.MeshLambertMaterial;
  skin: THREE.MeshLambertMaterial;
  glow: THREE.MeshLambertMaterial;
  fur: THREE.MeshLambertMaterial;
  teamColor: number;
  glowColor: number;
}

function buildPalette(classId: HeroClassId, team: Team): HeroPalette {
  const isRad = team === 'radiant';
  const teamColor = isRad ? 0x22c55e : 0xef4444;

  const cfg: Record<
    HeroClassId,
    {
      armor: number;
      armorDark: number;
      trim: number;
      cloth: number;
      leather: number;
      skin: number;
      glow: number;
      fur: number;
    }
  > = {
    paladin: {
      armor: isRad ? 0xedf2f7 : 0x3b333a,
      armorDark: isRad ? 0x475569 : 0x1e191e,
      trim: isRad ? 0xf5c542 : 0xea580c,
      cloth: isRad ? 0x0f766e : 0x991b1b,
      leather: isRad ? 0x5c3d28 : 0x2d1f1d,
      skin: isRad ? 0xecc7a8 : 0x9ca3af,
      glow: isRad ? 0xffe88c : 0xff6a35,
      fur: isRad ? 0xf8fafc : 0x44403c,
    },
    mage: {
      armor: isRad ? 0x1e40af : 0x581c87,
      armorDark: isRad ? 0x172554 : 0x2e1065,
      trim: isRad ? 0xfacc15 : 0xfb7185,
      cloth: isRad ? 0x0284c7 : 0xbe123c,
      leather: 0x3f2d24,
      skin: isRad ? 0xedd2b8 : 0xb3b0c4,
      glow: isRad ? 0x38bdf8 : 0xf43f5e,
      fur: isRad ? 0xe0f2fe : 0x4c1d95,
    },
    ranger: {
      armor: isRad ? 0x15803d : 0x7f1d1d,
      armorDark: isRad ? 0x14532d : 0x450a0a,
      trim: isRad ? 0xd9b35c : 0xf97316,
      cloth: isRad ? 0x166534 : 0x991b1b,
      leather: 0x5c3b23,
      skin: isRad ? 0xe8c3a5 : 0xa3a3b0,
      glow: isRad ? 0x4ade80 : 0xfb923c,
      fur: isRad ? 0xd6d3d1 : 0x44403c,
    },
    berserker: {
      armor: isRad ? 0x7c2d12 : 0x451414,
      armorDark: 0x292524,
      trim: isRad ? 0xcbd5e1 : 0xd97706,
      cloth: isRad ? 0xb91c1c : 0x7f1d1d,
      leather: 0x4a2c1c,
      skin: isRad ? 0xc98a63 : 0x7b6d6d,
      glow: isRad ? 0xff6b4a : 0xff4500,
      fur: 0x574c45,
    },
    assassin: {
      armor: isRad ? 0x312e81 : 0x2e1065,
      armorDark: 0x13111c,
      trim: 0xc084fc,
      cloth: isRad ? 0x4338ca : 0x6b21a8,
      leather: 0x272030,
      skin: isRad ? 0xd8c3b8 : 0x8f8ea3,
      glow: 0xe879f9,
      fur: 0x3b0764,
    },
    engineer: {
      armor: isRad ? 0x0f766e : 0x3f2e4d,
      armorDark: 0x292524,
      trim: 0xf59e0b,
      cloth: isRad ? 0x115e59 : 0x581c87,
      leather: 0x6b4226,
      skin: 0xdcc3a6,
      glow: 0x2dd4bf,
      fur: 0x78716c,
    },
    titan: {
      armor: isRad ? 0x373432 : 0x1c1917,
      armorDark: 0x141211,
      trim: 0xf97316,
      cloth: 0x7c2d12,
      leather: 0x292524,
      skin: 0x44403c,
      glow: 0xff8a2b,
      fur: 0x292524,
    },
    viper: {
      armor: isRad ? 0x365314 : 0x14532d,
      armorDark: 0x1a2e05,
      trim: 0x84cc16,
      cloth: isRad ? 0x4d7c0f : 0x15803d,
      leather: 0x2f3618,
      skin: 0x65a30d,
      glow: 0xbef264,
      fur: 0x3f6212,
    },
    chronomancer: {
      armor: isRad ? 0x312e81 : 0x4c1d95,
      armorDark: 0x1e1b4b,
      trim: 0xfacc15,
      cloth: isRad ? 0x6d28d9 : 0x86198f,
      leather: 0x2e1065,
      skin: 0xe2cfff,
      glow: 0xf0abfc,
      fur: 0xe9d5ff,
    },
    chaos_knight: {
      armor: isRad ? 0x3b181c : 0x1f0b0f,
      armorDark: 0x110709,
      trim: 0xd97706,
      cloth: 0x991b1b,
      leather: 0x291713,
      skin: 0x2d1b1b,
      glow: 0xff3d1f,
      fur: 0x450a0a,
    },
    tiny: {
      armor: isRad ? 0x7e858c : 0x52525b,
      armorDark: 0x3f4347,
      trim: 0x22c55e,
      cloth: 0x15803d,
      leather: 0x5c3d28,
      skin: 0x9aa2aa,
      glow: 0x67e8f9,
      fur: 0x16a34a,
    },
    naga_siren: {
      armor: isRad ? 0x0e7490 : 0x155e75,
      armorDark: 0x083344,
      trim: 0xf5c542,
      cloth: isRad ? 0x06b6d4 : 0x0891b2,
      leather: 0x164e63,
      skin: isRad ? 0x5eead4 : 0x2dd4bf,
      glow: 0x67e8f9,
      fur: 0xa5f3fc,
    },
    broodmother: {
      armor: isRad ? 0x43202d : 0x361420,
      armorDark: 0x200d15,
      trim: isRad ? 0xf59e6b : 0xf43f5e,
      cloth: 0x7f1d38,
      leather: 0x5c2636,
      skin: 0x2e1720,
      glow: 0xff2e5f,
      fur: 0xb91c48,
    },
    furion: {
      armor: isRad ? 0x4e3520 : 0x3b2a1e,
      armorDark: isRad ? 0x2a1d12 : 0x1f1610,
      trim: isRad ? 0xd9a84e : 0xd97706,
      cloth: isRad ? 0x1a6b35 : 0x3b5919,
      leather: isRad ? 0x5c3c22 : 0x3f2818,
      skin: isRad ? 0x8a603e : 0x6b4e38,
      glow: isRad ? 0x5ef268 : 0xa3e635,
      fur: isRad ? 0x2a853c : 0x4d7c0f,
    },
    storm_spirit: {
      armor: isRad ? 0x13325c : 0x1d2d52,
      armorDark: isRad ? 0x0b1c36 : 0x101933,
      trim: isRad ? 0xf5c84b : 0xf59e0b,
      cloth: isRad ? 0x0c63b8 : 0x2563eb,
      leather: isRad ? 0x1e3a5f : 0x1e293b,
      skin: isRad ? 0xdca97e : 0xa5b4fc,
      glow: isRad ? 0x4ee8ff : 0x7dd3fc,
      fur: isRad ? 0xeef8ff : 0xe0f2fe,
    },
    ember_spirit: {
      armor: isRad ? 0x6b1812 : 0x4a1210,
      armorDark: isRad ? 0x1f1110 : 0x170c0d,
      trim: isRad ? 0xf5b942 : 0xfbbf24,
      cloth: isRad ? 0xdc2626 : 0xb91c1c,
      leather: isRad ? 0x3b180e : 0x2b110a,
      skin: isRad ? 0x472a22 : 0x36201c,
      glow: isRad ? 0xff6b1a : 0xff4d1f,
      fur: isRad ? 0xffe57f : 0xfde047,
    },
    shadow_fiend: {
      armor: isRad ? 0x1b0a14 : 0x140710,
      armorDark: isRad ? 0x090408 : 0x070306,
      trim: isRad ? 0xbe123c : 0x9f1239,
      cloth: isRad ? 0x2b0816 : 0x200511,
      leather: isRad ? 0x1c0b12 : 0x15080d,
      skin: isRad ? 0x141016 : 0x0f0c12,
      glow: isRad ? 0xf43f5e : 0xfb7185,
      fur: isRad ? 0xfda4af : 0xffcdd2,
    },
    ogre_magi: {
      armor: isRad ? 0x3b608c : 0x5c3e73,
      armorDark: isRad ? 0x243652 : 0x352242,
      trim: isRad ? 0xf5b942 : 0xf97316,
      cloth: isRad ? 0xb91c1c : 0x7f1d1d,
      leather: 0x5c3a21,
      skin: isRad ? 0x5f8ec4 : 0x7a5c94,
      glow: isRad ? 0xfbbf24 : 0xf97316,
      fur: isRad ? 0x78350f : 0x451a03,
    },
    arc_warden: {
      armor: isRad ? 0x264270 : 0x2f1e54,
      armorDark: isRad ? 0x13203b : 0x1a1033,
      trim: isRad ? 0x67e8f9 : 0x38bdf8,
      cloth: isRad ? 0x0e7490 : 0x4c1d95,
      leather: 0x1e293b,
      skin: 0xbae6fd,
      glow: isRad ? 0x22d3ee : 0x7dd3fc,
      fur: 0xe0f2fe,
    },
    necrophos: {
      armor: isRad ? 0x1f5c39 : 0x2c4220,
      armorDark: isRad ? 0x102e1d : 0x172110,
      trim: isRad ? 0xd4a442 : 0xb48a34,
      cloth: isRad ? 0x15472b : 0x223316,
      leather: 0x38281d,
      skin: isRad ? 0x7ea882 : 0x8a9c72,
      glow: isRad ? 0x4ade80 : 0xa3e635,
      fur: isRad ? 0x86efac : 0xd9f99d,
    },
    shadow_demon: {
      armor: isRad ? 0x6b122c : 0x560e26,
      armorDark: 0x260824,
      trim: 0xc026d3,
      cloth: 0x7f1232,
      leather: 0x3b0b28,
      skin: 0x4b1240,
      glow: 0xf43f5e,
      fur: 0xd946ef,
    },
    spectre: {
      armor: isRad ? 0x2e104d : 0x240b3d,
      armorDark: 0x0f061f,
      trim: 0xc084fc,
      cloth: 0x3b1263,
      leather: 0x1e0b38,
      skin: 0x4c1d95,
      glow: 0xe879f9,
      fur: 0xa855f7,
    },
    earth_spirit: {
      armor: isRad ? 0x2a6d52 : 0x1f523e,
      armorDark: isRad ? 0x1a382c : 0x132920,
      trim: isRad ? 0xd9a441 : 0xb8862f,
      cloth: isRad ? 0x7c3f26 : 0x5c2e1c,
      leather: 0x3d281a,
      skin: isRad ? 0x509978 : 0x407a60,
      glow: isRad ? 0x34d399 : 0x6ee7b7,
      fur: 0x1f2933,
    },
  };

  const c = cfg[classId];
  const paintMap = getWc3PaintMap();
  // Warcraft 3 Classic painterly materials: faceted flatShading, shared hand-painted brushstroke map,
  // warm satin-matte steel/gold instead of dark mirror-chrome PBR, plus gentle self-illumination lift.
  const armorCol = new THREE.Color(c.armor);
  const armorDarkCol = new THREE.Color(c.armorDark);
  const trimCol = new THREE.Color(c.trim);
  const clothCol = new THREE.Color(c.cloth);
  const skinCol = new THREE.Color(c.skin);
  return {
    teamColor,
    glowColor: c.glow,
    armor: new THREE.MeshLambertMaterial({
      color: c.armor,
      map: paintMap,
      emissive: armorCol,
      emissiveIntensity: 0.08,
      flatShading: true,
    }),
    armorDark: new THREE.MeshLambertMaterial({
      color: c.armorDark,
      map: paintMap,
      emissive: armorDarkCol,
      emissiveIntensity: 0.09,
      flatShading: true,
    }),
    trim: new THREE.MeshLambertMaterial({
      color: c.trim,
      map: paintMap,
      emissive: trimCol,
      emissiveIntensity: 0.14,
      flatShading: true,
    }),
    blade: new THREE.MeshLambertMaterial({
      color: 0xf4efe4,
      map: paintMap,
      emissive: 0xd9e0e8,
      emissiveIntensity: 0.08,
      flatShading: true,
    }),
    leather: new THREE.MeshLambertMaterial({
      color: c.leather,
      map: paintMap,
      flatShading: true,
    }),
    cloth: new THREE.MeshLambertMaterial({
      color: c.cloth,
      map: paintMap,
      emissive: clothCol,
      emissiveIntensity: 0.09,
      flatShading: true,
      side: THREE.DoubleSide,
    }),
    skin: new THREE.MeshLambertMaterial({
      color: c.skin,
      map: paintMap,
      emissive: skinCol,
      emissiveIntensity: 0.06,
      flatShading: true,
    }),
    fur: new THREE.MeshLambertMaterial({
      color: c.fur,
      map: paintMap,
      flatShading: true,
    }),
    glow: new THREE.MeshLambertMaterial({
      color: c.glow,
      emissive: c.glow,
      emissiveIntensity: 1.05,
      flatShading: true,
    }),
  };
}

function buildSculptedLeg(
  pal: HeroPalette,
  hipX: number,
  legLen: number,
  bulk: number,
  style: 'plate' | 'robe' | 'agile' | 'titan' | 'clock',
  side: -1 | 1,
): THREE.Group {
  const leg = new THREE.Group();
  leg.position.set(hipX * side, legLen, 0);

  // Thigh using LatheGeometry for athletic muscular taper
  const thighPts = [
    new THREE.Vector2(0.08 * bulk, -legLen * 0.52),
    new THREE.Vector2(0.145 * bulk, -legLen * 0.42),
    new THREE.Vector2(0.185 * bulk, -legLen * 0.14),
    new THREE.Vector2(0.16 * bulk, 0.02),
  ];
  const thigh = new THREE.Mesh(
    new THREE.LatheGeometry(thighPts, 5),
    style === 'agile' ? pal.leather : pal.armorDark,
  );
  thigh.castShadow = true;
  leg.add(thigh);

  // Layered thigh plate guard
  if (style === 'plate' || style === 'titan') {
    const cuisse = new THREE.Mesh(
      new THREE.CylinderGeometry(0.175 * bulk, 0.145 * bulk, legLen * 0.36, 5, 1, false, -0.9, 1.8),
      pal.armor,
    );
    cuisse.position.set(0, -legLen * 0.24, 0.02);
    cuisse.castShadow = true;
    leg.add(cuisse);
  }

  // Sculpted Knee Cop
  const knee = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.125 * bulk, 0),
    style === 'plate' || style === 'clock' ? pal.trim : style === 'titan' ? pal.glow : pal.armor,
  );
  knee.scale.set(1.05, 0.95, 1.2);
  knee.position.set(0, -legLen * 0.5, 0.095 * bulk);
  knee.castShadow = true;
  leg.add(knee);

  // Flared Greave / Shin Armor via LatheGeometry
  const shinPts = [
    new THREE.Vector2(0.11 * bulk, -legLen + 0.18),
    new THREE.Vector2(0.14 * bulk, -legLen * 0.78),
    new THREE.Vector2(0.165 * bulk, -legLen * 0.58),
    new THREE.Vector2(0.12 * bulk, -legLen * 0.5),
  ];
  const shin = new THREE.Mesh(
    new THREE.LatheGeometry(shinPts, 5),
    style === 'plate' || style === 'clock' ? pal.armor : style === 'titan' ? pal.armor : pal.armorDark,
  );
  shin.castShadow = true;
  leg.add(shin);

  // Boot Cuff Trim
  const cuff = new THREE.Mesh(
    new THREE.TorusGeometry(0.14 * bulk, 0.03 * bulk, 3, 6),
    pal.trim,
  );
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(0, -legLen * 0.62, 0);
  leg.add(cuff);

  // Grounded sculpted armored boot with pointed toe cap
  const bootBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.24 * bulk, 0.17, 0.36 * bulk),
    style === 'agile' ? pal.leather : pal.armorDark,
  );
  bootBody.position.set(0, -legLen + 0.085, 0.06);
  bootBody.castShadow = true;
  const toeCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.125 * bulk, 5, 3, 0, Math.PI * 2, 0, Math.PI * 0.5),
    pal.trim,
  );
  toeCap.scale.set(0.95, 0.85, 1.35);
  toeCap.position.set(0, -legLen + 0.04, 0.2 * bulk);
  leg.add(bootBody, toeCap);

  return leg;
}

function buildSculptedArm(
  parent: THREE.Group,
  pal: HeroPalette,
  px: number,
  py: number,
  bulk: number,
  len: number,
  bareUpper = false,
): void {
  parent.position.set(px, py, 0);
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.16 * bulk, 5, 3), bareUpper ? pal.skin : pal.armorDark);
  shoulder.castShadow = true;
  parent.add(shoulder);

  const upperPts = [
    new THREE.Vector2(0.11 * bulk, -len * 0.48),
    new THREE.Vector2(0.145 * bulk, -len * 0.22),
    new THREE.Vector2(0.135 * bulk, 0),
  ];
  const upper = new THREE.Mesh(new THREE.LatheGeometry(upperPts, 5), bareUpper ? pal.skin : pal.armor);
  upper.castShadow = true;
  parent.add(upper);

  const elbow = new THREE.Mesh(new THREE.OctahedronGeometry(0.11 * bulk, 0), pal.trim);
  elbow.position.set(0, -len * 0.48, -0.02);
  parent.add(elbow);

  const forePts = [
    new THREE.Vector2(0.105 * bulk, -len * 0.86),
    new THREE.Vector2(0.135 * bulk, -len * 0.62),
    new THREE.Vector2(0.115 * bulk, -len * 0.48),
  ];
  const bracer = new THREE.Mesh(new THREE.LatheGeometry(forePts, 5), pal.armor);
  bracer.position.set(0, -0.02, 0.04);
  bracer.rotation.x = -0.32;
  bracer.castShadow = true;
  parent.add(bracer);

  const gauntlet = new THREE.Mesh(new THREE.TorusGeometry(0.11 * bulk, 0.028 * bulk, 3, 6), pal.trim);
  gauntlet.rotation.x = Math.PI / 2 - 0.32;
  gauntlet.position.set(0, -len * 0.72, 0.14);
  parent.add(gauntlet);

  const hand = new THREE.Mesh(new THREE.OctahedronGeometry(0.115 * bulk, 0), bareUpper ? pal.skin : pal.armorDark);
  hand.position.set(0, -len * 0.84, 0.18);
  parent.add(hand);
}

function buildSculptedTorso(
  body: THREE.Group,
  pal: HeroPalette,
  chestW: number,
  waistW: number,
  hipW: number,
  baseY: number,
  height: number,
  mat?: THREE.Material,
): void {
  const pts = [
    new THREE.Vector2(hipW, 0),
    new THREE.Vector2(waistW, height * 0.34),
    new THREE.Vector2(chestW * 0.96, height * 0.74),
    new THREE.Vector2(chestW, height * 0.88),
    new THREE.Vector2(chestW * 0.56, height),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(pts, 5), mat ?? pal.armor);
  torso.scale.set(1.06, 1.0, 0.78);
  torso.position.y = baseY;
  torso.castShadow = true;
  torso.receiveShadow = false;
  body.add(torso);
}

function addHipTassets(body: THREE.Group, pal: HeroPalette, y: number, spread: number, len = 0.58): void {
  [-1, 1].forEach((side) => {
    const s = new THREE.Shape();
    s.moveTo(-0.19, 0);
    s.lineTo(0.19, 0);
    s.lineTo(0.24, -len);
    s.lineTo(0, -len - 0.1);
    s.lineTo(-0.24, -len);
    s.closePath();
    const plate = new THREE.Mesh(makeExtrudedCentered(s, 0.055, 0.015, 0.015), pal.armor);
    plate.position.set(side * spread, y, 0.04);
    plate.rotation.y = side * Math.PI * 0.45;
    plate.rotation.z = side * 0.16;
    plate.castShadow = true;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.09), pal.trim);
    rim.position.set(0, -len * 0.9, 0);
    plate.add(rim);
    body.add(plate);
  });
}

// High-Craft Composite Hero 3D Models (25–45 sculpted PBR parts per hero, grounded bottom-center pivot)
export function buildHeroModel(
  classId: HeroClassId,
  team: Team,
  shadowTex: THREE.CanvasTexture,
  isPlayer: boolean,
): AnimatedModelParts {
  const root = new THREE.Group();
  const pal = buildPalette(classId, team);

  // Subtle class scale hierarchy so Titan towers over Agile heroes cleanly
  const heroScale =
    classId === 'titan'
      ? 1.15
      : classId === 'chaos_knight'
        ? 1.06
        : classId === 'tiny'
          ? 1.08
          : classId === 'berserker'
            ? 1.07
            : classId === 'paladin'
              ? 1.03
              : classId === 'assassin' || classId === 'ranger' || classId === 'naga_siren'
                ? 0.98
                : classId === 'engineer'
                  ? 0.94
                  : classId === 'furion' || classId === 'storm_spirit'
                    ? 1.02
                    : 1.0;

  // Ground contact shadow & faction/player selection ring
  root.add(makeContactShadow(shadowTex, 1.08 * heroScale));
  const ringMat = new THREE.MeshBasicMaterial({
    color: isPlayer ? 0xfacc15 : pal.teamColor,
    transparent: true,
    opacity: isPlayer ? 0.65 : 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.04, isPlayer ? 1.3 : 1.18, 12), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  root.add(ring);

  const body = new THREE.Group();
  body.scale.setScalar(heroScale);
  root.add(body);

  const leftArmPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  const headPivot = new THREE.Group();
  const weaponPivot = new THREE.Group();
  rightArmPivot.add(weaponPivot);
  body.add(leftArmPivot, rightArmPivot, headPivot);

  let floatingHalo: THREE.Object3D | undefined;
  let floatingSigil: THREE.Object3D | undefined;
  let floatingCrystal: THREE.Object3D | undefined;
  let backSpin: THREE.Object3D | undefined;
  let cape: THREE.Object3D | undefined;
  let rearLeftLeg: THREE.Object3D | undefined;
  let rearRightLeg: THREE.Object3D | undefined;
  let spiderLegs: THREE.Object3D[] | undefined;
  let spiderAbdomen: THREE.Object3D | undefined;

  const isBulky =
    classId === 'paladin' || classId === 'berserker' || classId === 'titan' || classId === 'tiny' || classId === 'ogre_magi' || classId === 'earth_spirit';
  const isRobed =
    classId === 'mage' || classId === 'chronomancer' || classId === 'furion' || classId === 'storm_spirit' || classId === 'necrophos' || classId === 'spectre';
  const hasCustomLowerBody = classId === 'chaos_knight' || classId === 'naga_siren' || classId === 'broodmother';
  const legLen = classId === 'tiny' || classId === 'ogre_magi' ? 0.74 : isRobed ? 0.74 : 0.9;
  const hipX = classId === 'titan' || classId === 'tiny' ? 0.38 : isBulky ? 0.3 : 0.24;
  const legBulk = classId === 'titan' || classId === 'tiny' ? 1.38 : classId === 'berserker' ? 1.18 : classId === 'paladin' ? 1.1 : 0.94;
  const legStyle =
    classId === 'titan' || classId === 'tiny'
      ? 'titan'
      : classId === 'engineer'
        ? 'clock'
        : isBulky
          ? 'plate'
          : isRobed
            ? 'robe'
            : 'agile';

  const leftLeg = hasCustomLowerBody ? new THREE.Group() : buildSculptedLeg(pal, hipX, legLen, legBulk, legStyle, -1);
  const rightLeg = hasCustomLowerBody ? new THREE.Group() : buildSculptedLeg(pal, hipX, legLen, legBulk, legStyle, 1);
  if (!hasCustomLowerBody) {
    body.add(leftLeg, rightLeg);
  }

  // ============================================================================================
  // 1. PALADIN — Radiant / Ashen Vanguard (Winged Greathelm, Fluted Cuirass, Kite Shield, Greatsword)
  // ============================================================================================
  if (classId === 'paladin') {
    buildSculptedTorso(body, pal, 0.56, 0.36, 0.42, 0.92, 1.08);
    // Layered front breastplate crest & radiant solar core
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.26), pal.trim);
    chest.position.set(0, 1.62, 0.34);
    chest.castShadow = true;
    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), pal.glow);
    emblem.position.set(0, 1.66, 0.49);
    const gorget = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.085, 3, 6), pal.trim);
    gorget.rotation.x = Math.PI / 2;
    gorget.position.set(0, 2.0, 0.04);
    body.add(chest, emblem, gorget);

    // Belt + front/rear cloth tabard + armored tassets
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.16, 5), pal.leather);
    belt.position.set(0, 0.98, 0);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.12), pal.trim);
    buckle.position.set(0, 0.98, 0.4);
    const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.72, 0.06), pal.cloth);
    tabard.position.set(0, 0.64, 0.38);
    const tabardTrim = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.08), pal.trim);
    tabardTrim.position.set(0, 0.32, 0.39);
    body.add(belt, buckle, tabard, tabardTrim);
    addHipTassets(body, pal, 0.96, 0.44, 0.48);

    // Sculpted Winged Pauldrons + Glowing Mantle Wings
    const wingGeo = makeWingBladeGeo(0.95, 0.5);
    [-1, 1].forEach((side) => {
      const pOuter = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 5, 3, 0, Math.PI * 2, 0, Math.PI * 0.6),
        pal.armor,
      );
      pOuter.position.set(side * 0.68, 1.9, 0);
      pOuter.rotation.z = -side * 0.28;
      pOuter.castShadow = true;
      const pTrim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 3, 6), pal.trim);
      pTrim.rotation.x = Math.PI / 2;
      pTrim.rotation.y = side * 0.28;
      pTrim.position.set(side * 0.68, 1.88, 0);
      const wing = new THREE.Mesh(wingGeo, pal.glow);
      wing.scale.x = side;
      wing.position.set(side * 0.48, 1.92, -0.34);
      wing.rotation.z = -side * 0.28;
      wing.rotation.x = -0.22;
      wing.rotation.y = -side * 0.24;
      body.add(pOuter, pTrim, wing);

      // Boot ankle wing
      const l = side === -1 ? leftLeg : rightLeg;
      const aw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.32), pal.trim);
      aw.position.set(side * 0.17, -legLen + 0.24, -0.1);
      aw.rotation.x = 0.36;
      l.add(aw);
    });

    // Sculpted Notched Banner Cape
    cape = makeSculptedCape(1.08, 1.38, 1.56, 0.28, pal.cloth, pal.trim);
    cape.position.set(0, 1.98, -0.38);
    body.add(cape);

    // Greathelm with visored brow, glowing T-visor, crown & flowing curved plume
    headPivot.position.set(0, 2.08, 0.02);
    const helmPts = [
      new THREE.Vector2(0.32, 0),
      new THREE.Vector2(0.34, 0.32),
      new THREE.Vector2(0.28, 0.56),
      new THREE.Vector2(0.08, 0.64),
    ];
    const helm = new THREE.Mesh(new THREE.LatheGeometry(helmPts, 5), pal.armor);
    helm.castShadow = true;
    const facePlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.22), pal.trim);
    facePlate.position.set(0, 0.24, 0.22);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.08), pal.glow);
    visor.position.set(0, 0.32, 0.31);
    const visorVert = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.08), pal.glow);
    visorVert.position.set(0, 0.22, 0.31);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.26), pal.trim);
    brow.position.set(0, 0.4, 0.22);
    const plumeGeo = makeTaperedTube(
      [
        new THREE.Vector3(0, 0.62, 0.08),
        new THREE.Vector3(0, 0.88, -0.1),
        new THREE.Vector3(0, 0.78, -0.44),
        new THREE.Vector3(0, 0.46, -0.62),
      ],
      0.11,
      0.03,
      12,
      7,
    );
    const plume = new THREE.Mesh(plumeGeo, pal.cloth);
    plume.castShadow = true;
    headPivot.add(helm, facePlate, visor, visorVert, brow, plume);

    // Left Arm + Sculpted Heraldic Heater Shield
    buildSculptedArm(leftArmPivot, pal, -0.66, 1.84, 1.08, 0.7);
    const shieldBody = new THREE.Mesh(makeHeaterShieldGeo(0.88, 1.28), pal.armor);
    shieldBody.position.set(-0.22, -0.42, 0.36);
    shieldBody.rotation.y = Math.PI * 0.42;
    shieldBody.castShadow = true;
    const shieldRim = new THREE.Mesh(makeHeaterShieldGeo(0.98, 1.38), pal.trim);
    shieldRim.scale.z = 0.65;
    shieldRim.position.set(-0.18, -0.42, 0.34);
    shieldRim.rotation.y = Math.PI * 0.42;
    const shieldSun = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), pal.glow);
    shieldSun.position.set(-0.34, -0.36, 0.38);
    leftArmPivot.add(shieldRim, shieldBody, shieldSun);

    // Right Arm + Beveled Winged Radiant Greatsword
    buildSculptedArm(rightArmPivot, pal, 0.66, 1.84, 1.08, 0.7);
    weaponPivot.position.set(0.06, -0.5, 0.22);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.64, 5), pal.leather);
    grip.rotation.x = Math.PI / 2;
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), pal.trim);
    pommel.position.z = -0.34;
    const gShape = new THREE.Shape();
    gShape.moveTo(-0.46, 0.12);
    gShape.quadraticCurveTo(0, -0.06, 0.46, 0.12);
    gShape.lineTo(0.32, -0.06);
    gShape.lineTo(0, -0.14);
    gShape.lineTo(-0.32, -0.06);
    gShape.closePath();
    const guard = new THREE.Mesh(makeExtrudedCentered(gShape, 0.14, 0.02, 0.02), pal.trim);
    guard.rotation.x = Math.PI / 2;
    guard.position.set(0, 0, 0.3);
    const bShape = new THREE.Shape();
    bShape.moveTo(-0.14, 0);
    bShape.lineTo(0.14, 0);
    bShape.lineTo(0.1, 1.55);
    bShape.lineTo(0, 2.02);
    bShape.lineTo(-0.1, 1.55);
    bShape.closePath();
    const blade = new THREE.Mesh(makeExtrudedCentered(bShape, 0.075, 0.02, 0.02), pal.blade);
    blade.rotation.x = Math.PI / 2;
    blade.position.set(0, 0, 0.34);
    blade.castShadow = true;
    const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 1.38), pal.glow);
    fuller.position.set(0, 0, 1.05);
    weaponPivot.add(pommel, grip, guard, blade, fuller);
  }
  // ============================================================================================
  // 2. MAGE — Arcane Archmage (Bell Robes, Curled Wizard Hat, Floating Orbs, Gyroscopic Staff)
  // ============================================================================================
  else if (classId === 'mage') {
    const skirtPts = [
      new THREE.Vector2(0.76, 0.14),
      new THREE.Vector2(0.58, 0.56),
      new THREE.Vector2(0.36, 1.04),
    ];
    const robeSkirt = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 5), pal.armor);
    robeSkirt.castShadow = true;
    body.add(robeSkirt);

    const hemRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 3, 6), pal.trim);
    hemRing.rotation.x = Math.PI / 2;
    hemRing.position.y = 0.15;
    body.add(hemRing);

    buildSculptedTorso(body, pal, 0.44, 0.31, 0.38, 1.0, 0.96, pal.armor);
    const stole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.52, 0.07), pal.cloth);
    stole.position.set(0, 1.12, 0.38);
    stole.rotation.x = -0.14;
    const stoleEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), pal.glow);
    stoleEmblem.position.set(0, 1.48, 0.4);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 3, 6), pal.trim);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 1.05;
    body.add(stole, stoleEmblem, belt);

    // Swept-back High Arcane Collar Mantle
    const collarGeo = new THREE.CylinderGeometry(0.52, 0.38, 0.42, 5, 1, true, Math.PI * 0.2, Math.PI * 1.6);
    const collar = new THREE.Mesh(collarGeo, pal.cloth);
    collar.position.set(0, 2.02, -0.04);
    const collarRim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.055, 3, 6, Math.PI * 1.5), pal.trim);
    collarRim.rotation.x = Math.PI / 2;
    collarRim.rotation.z = Math.PI * 0.75;
    collarRim.position.set(0, 2.22, -0.04);
    body.add(collar, collarRim);

    // Floating Crystalline Shoulder Foci
    [-0.68, 0.68].forEach((sx) => {
      const fOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), pal.glow);
      fOrb.position.set(sx, 2.2, 0);
      const fRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 3, 6), pal.trim);
      fRing.rotation.x = Math.PI / 3;
      fOrb.add(fRing);
      body.add(fOrb);
    });

    // Hovering Arcane Sigil Circle under feet
    const sigil = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 0.94, 12),
      new THREE.MeshBasicMaterial({
        color: pal.glowColor,
        transparent: true,
        opacity: 0.56,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    sigil.rotation.x = -Math.PI / 2;
    sigil.position.y = 0.14;
    root.add(sigil);
    floatingSigil = sigil;

    cape = makeSculptedCape(0.92, 1.24, 1.52, 0.22, pal.cloth, pal.trim);
    cape.position.set(0, 1.96, -0.34);
    body.add(cape);

    // Head + Pointed Curled Archmage Hat with Star Gem
    headPivot.position.set(0, 2.08, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 5, 3), pal.skin);
    head.position.y = 0.24;
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.12), pal.glow);
    eyes.position.set(0, 0.25, 0.24);
    const brimPts = [
      new THREE.Vector2(0.28, 0.42),
      new THREE.Vector2(0.68, 0.38),
      new THREE.Vector2(0.62, 0.46),
      new THREE.Vector2(0.32, 0.52),
    ];
    const brim = new THREE.Mesh(new THREE.LatheGeometry(brimPts, 5), pal.armor);
    const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 3, 6), pal.trim);
    hatBand.rotation.x = Math.PI / 2;
    hatBand.position.y = 0.52;
    const hatGeo = makeTaperedTube(
      [
        new THREE.Vector3(0, 0.48, 0),
        new THREE.Vector3(0, 0.92, -0.06),
        new THREE.Vector3(0.08, 1.26, -0.28),
        new THREE.Vector3(0.14, 1.12, -0.56),
      ],
      0.34,
      0.04,
      14,
      10,
    );
    const hat = new THREE.Mesh(hatGeo, pal.cloth);
    hat.castShadow = true;
    const hatGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), pal.glow);
    hatGem.position.set(0, 0.58, 0.35);
    headPivot.add(head, eyes, brim, hatBand, hat, hatGem);

    // Arms + Twisted Arcane Staff with Gyroscopic Double Ring & Floating Crystal
    buildSculptedArm(leftArmPivot, pal, -0.54, 1.82, 0.88, 0.64);
    buildSculptedArm(rightArmPivot, pal, 0.54, 1.82, 0.88, 0.64);
    weaponPivot.position.set(0.14, -0.3, 0.24);
    const shaftGeo = makeTaperedTube(
      [
        new THREE.Vector3(0, -1.05, 0.08),
        new THREE.Vector3(0.06, 0.15, 0.1),
        new THREE.Vector3(-0.08, 1.05, 0.1),
        new THREE.Vector3(0, 1.48, 0.1),
      ],
      0.075,
      0.055,
      14,
      7,
    );
    const shaft = new THREE.Mesh(shaftGeo, pal.trim);
    shaft.castShadow = true;
    const haloGrp = new THREE.Group();
    haloGrp.position.set(0, 1.78, 0.1);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.045, 3, 6), pal.trim);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.032, 3, 6), pal.glow);
    r2.rotation.y = Math.PI / 2;
    haloGrp.add(r1, r2);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), pal.glow);
    crystal.position.set(0, 1.78, 0.1);
    weaponPivot.add(shaft, haloGrp, crystal);
    floatingHalo = haloGrp;
    floatingCrystal = crystal;
  }
  // ============================================================================================
  // 3. RANGER — Forest Sentinel (Cinched Brigandine, Fur Mantle, Quiver of Arrows, Recurve Bow)
  // ============================================================================================
  else if (classId === 'ranger') {
    buildSculptedTorso(body, pal, 0.45, 0.29, 0.36, 0.94, 0.98, pal.armor);
    const tunicPts = [
      new THREE.Vector2(0.48, 0.56),
      new THREE.Vector2(0.36, 0.98),
    ];
    const tunicSkirt = new THREE.Mesh(new THREE.LatheGeometry(tunicPts, 5), pal.cloth);
    tunicSkirt.castShadow = true;
    body.add(tunicSkirt);

    // Crossed leather harness + belt pouches
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.35, 0.16, 5), pal.leather);
    belt.position.y = 0.96;
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.04, 0.68), pal.leather);
    sash.rotation.z = 0.56;
    sash.position.set(0, 1.44, 0.02);
    const furMantle = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.13, 3, 6), pal.fur);
    furMantle.rotation.x = Math.PI / 2;
    furMantle.position.set(0, 1.9, -0.02);
    const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), pal.glow);
    brooch.position.set(-0.18, 1.84, 0.42);
    body.add(belt, sash, furMantle, brooch);

    // Quiver packed with 5 fletched arrows
    const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.92, 5), pal.leather);
    quiver.position.set(0.24, 1.66, -0.44);
    quiver.rotation.z = -0.38;
    const qRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 3, 6), pal.trim);
    qRim.position.set(0.4, 2.08, -0.44);
    qRim.rotation.x = Math.PI / 2;
    qRim.rotation.y = 0.38;
    body.add(quiver, qRim);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const arr = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 4), pal.glow);
      arr.position.set(0.42 + Math.cos(a) * 0.08, 2.22, -0.44 + Math.sin(a) * 0.08);
      arr.rotation.z = -0.38;
      body.add(arr);
    }

    cape = makeSculptedCape(0.84, 1.12, 1.38, 0.34, pal.cloth, pal.trim);
    cape.position.set(0, 1.92, -0.34);
    body.add(cape);

    // Head + Pointed Deep Hood + Silver Circlet + Glowing Eyes
    headPivot.position.set(0, 2.02, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 5, 3), pal.skin);
    head.position.y = 0.22;
    const hoodGeo = new THREE.SphereGeometry(0.36, 5, 3, 0, Math.PI * 2, 0, Math.PI * 0.68);
    const hood = new THREE.Mesh(hoodGeo, pal.cloth);
    hood.position.set(0, 0.26, -0.04);
    hood.rotation.x = -0.24;
    hood.castShadow = true;
    const hoodTail = new THREE.Mesh(
      makeTaperedTube(
        [new THREE.Vector3(0, 0.42, -0.26), new THREE.Vector3(0, 0.34, -0.58), new THREE.Vector3(0, 0.14, -0.78)],
        0.16,
        0.04,
        8,
        6,
      ),
      pal.cloth,
    );
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.032, 3, 6), pal.trim);
    circlet.rotation.x = Math.PI / 2;
    circlet.position.set(0, 0.36, 0.03);
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.12), pal.glow);
    eyes.position.set(0, 0.22, 0.23);
    headPivot.add(head, hood, hoodTail, circlet, eyes);

    // Arms + Sculpted Composite Recurve Bow via TubeGeometry + Glowing Arrow
    buildSculptedArm(leftArmPivot, pal, -0.52, 1.78, 0.88, 0.64);
    buildSculptedArm(rightArmPivot, pal, 0.52, 1.78, 0.88, 0.64);
    weaponPivot.position.set(0.06, -0.34, 0.42);
    const bowPts = [
      new THREE.Vector3(0, 0.92, -0.26),
      new THREE.Vector3(0, 0.68, 0.12),
      new THREE.Vector3(0, 0.26, 0.28),
      new THREE.Vector3(0, 0, 0.22),
      new THREE.Vector3(0, -0.26, 0.28),
      new THREE.Vector3(0, -0.68, 0.12),
      new THREE.Vector3(0, -0.92, -0.26),
    ];
    const bowLimbs = new THREE.Mesh(makeTaperedTube(bowPts, 0.04, 0.04, 20, 7), pal.trim);
    bowLimbs.castShadow = true;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.32, 5), pal.leather);
    grip.position.set(0, 0, 0.22);
    const bowString = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.82, 4), pal.glow);
    bowString.position.set(0, 0, -0.25);
    const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.24, 5), pal.blade);
    arrowShaft.rotation.x = Math.PI / 2;
    arrowShaft.position.set(0, 0.05, 0.34);
    const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 4), pal.glow);
    arrowTip.rotation.x = Math.PI / 2;
    arrowTip.position.set(0, 0.05, 1.02);
    weaponPivot.add(bowLimbs, grip, bowString, arrowShaft, arrowTip);
  }
  // ============================================================================================
  // 4. BERSERKER — Crimson Juggernaut (Curved Horns, Fur Pelt, Massive Double-Crescent Battleaxe)
  // ============================================================================================
  else if (classId === 'berserker') {
    buildSculptedTorso(body, pal, 0.66, 0.42, 0.48, 0.94, 1.14, pal.armor);
    // Crossed spiked war harness & skull belt
    const strap1 = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.14, 0.88), pal.leather);
    strap1.position.set(0, 1.56, 0.04);
    strap1.rotation.z = 0.5;
    const strap2 = strap1.clone();
    strap2.rotation.z = -0.5;
    const warBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.54, 0.26, 5), pal.trim);
    warBelt.position.y = 0.94;
    const skullBuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), pal.blade);
    skullBuckle.position.set(0, 0.94, 0.48);
    const furCollar = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.17, 3, 6), pal.fur);
    furCollar.rotation.x = Math.PI / 2;
    furCollar.position.set(0, 2.04, -0.06);
    body.add(strap1, strap2, warBelt, skullBuckle, furCollar);
    addHipTassets(body, pal, 0.92, 0.5, 0.52);

    // Massive Spiked Pauldrons
    [-1, 1].forEach((side) => {
      const p = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), pal.armor);
      p.position.set(side * 0.82, 1.98, 0);
      p.castShadow = true;
      const pBand = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.06, 3, 6), pal.trim);
      pBand.rotation.x = Math.PI / 2;
      pBand.position.set(side * 0.82, 1.9, 0);
      const sp1 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.68, 4), pal.glow);
      sp1.position.set(side * 1.04, 2.4, 0);
      sp1.rotation.z = -side * 0.52;
      const sp2 = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.48, 4), pal.blade);
      sp2.position.set(side * 0.92, 2.34, -0.24);
      sp2.rotation.x = -0.45;
      body.add(p, pBand, sp1, sp2);

      // Knee spike
      const l = side === -1 ? leftLeg : rightLeg;
      const ks = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.3, 4), pal.glow);
      ks.position.set(0, -legLen * 0.48, 0.24);
      ks.rotation.x = 0.52;
      l.add(ks);
    });

    cape = makeSculptedCape(1.16, 1.44, 1.46, 0.32, pal.fur, pal.trim);
    cape.position.set(0, 2.02, -0.38);
    body.add(cape);

    // Horned Iron Warhelm with Massive Curved Bull Horns
    headPivot.position.set(0, 2.12, 0);
    const helm = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), pal.armor);
    helm.scale.set(1.0, 1.12, 1.0);
    helm.position.y = 0.28;
    helm.castShadow = true;
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.36), pal.trim);
    jaw.position.set(0, 0.08, 0.18);
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.14), pal.glow);
    eyes.position.set(0, 0.32, 0.3);
    [-1, 1].forEach((side) => {
      const hGeo = makeTaperedTube(
        [
          new THREE.Vector3(side * 0.28, 0.46, 0.02),
          new THREE.Vector3(side * 0.58, 0.62, 0.08),
          new THREE.Vector3(side * 0.72, 0.92, 0.22),
          new THREE.Vector3(side * 0.52, 1.12, 0.36),
        ],
        0.12,
        0.025,
        12,
        7,
      );
      const horn = new THREE.Mesh(hGeo, pal.blade);
      horn.castShadow = true;
      headPivot.add(horn);
    });
    headPivot.add(helm, jaw, eyes);

    // Bare muscular left arm + spiked iron fist shield-guard
    buildSculptedArm(leftArmPivot, pal, -0.78, 1.88, 1.24, 0.76, true);
    const fistSpike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 4), pal.glow);
    fistSpike.rotation.x = Math.PI / 2;
    fistSpike.position.set(-0.08, -0.6, 0.44);
    leftArmPivot.add(fistSpike);

    // Right Arm + Colossal Beveled Double-Crescent Battleaxe
    buildSculptedArm(rightArmPivot, pal, 0.78, 1.88, 1.24, 0.76, true);
    weaponPivot.position.set(0.14, -0.44, 0.2);
    const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 2.85, 5), pal.leather);
    haft.rotation.x = Math.PI / 2.2;
    haft.position.set(0, 0.12, 0.96);
    haft.castShadow = true;
    const headCollar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.46), pal.trim);
    headCollar.position.set(0, 0.28, 2.02);

    const axeShape = new THREE.Shape();
    axeShape.moveTo(0, -0.26);
    axeShape.quadraticCurveTo(0.45, -0.64, 0.68, -0.46);
    axeShape.quadraticCurveTo(0.84, 0, 0.68, 0.46);
    axeShape.quadraticCurveTo(0.45, 0.64, 0, 0.26);
    axeShape.closePath();
    const axeBladeGeo = makeExtrudedCentered(axeShape, 0.09, 0.025, 0.025);
    const bladeR = new THREE.Mesh(axeBladeGeo, pal.blade);
    bladeR.position.set(0.04, 0.28, 2.02);
    bladeR.rotation.y = Math.PI / 2;
    bladeR.castShadow = true;
    const bladeL = bladeR.clone();
    bladeL.scale.x = -1;
    bladeL.position.x = -0.04;
    const edgeGlowL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.96, 0.14), pal.glow);
    edgeGlowL.position.set(-0.08, 0.28, 2.66);
    const edgeGlowR = edgeGlowL.clone();
    edgeGlowR.position.x = 0.08;
    const axeTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 4), pal.blade);
    axeTip.rotation.x = Math.PI / 2;
    axeTip.position.set(0, 0.28, 2.52);
    weaponPivot.add(haft, headCollar, bladeR, bladeL, edgeGlowL, edgeGlowR, axeTip);
  }
  // ============================================================================================
  // 5. ASSASSIN — Shadow Blade (Dual-Tail Scarf, Poison Vials, Kitsune Horns, Curved Scimitars)
  // ============================================================================================
  else if (classId === 'assassin') {
    buildSculptedTorso(body, pal, 0.44, 0.28, 0.34, 0.92, 1.0, pal.armor);
    const chestSigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), pal.glow);
    chestSigil.position.set(0, 1.56, 0.32);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.14, 3, 6), pal.cloth);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.92;
    body.add(chestSigil, scarf);

    // Waist belt + glowing venom vials
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.15, 5), pal.leather);
    belt.position.y = 0.94;
    body.add(belt);
    [-1, 1].forEach((side) => {
      const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.28, 5), pal.glow);
      vial.position.set(side * 0.36, 0.92, 0.18);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.07, 5), pal.trim);
      cap.position.set(side * 0.36, 1.08, 0.18);
      const shBlade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.56, 4), pal.armor);
      shBlade.position.set(side * 0.52, 1.96, 0);
      shBlade.rotation.z = -side * 0.62;
      body.add(vial, cap, shBlade);

      const l = side === -1 ? leftLeg : rightLeg;
      const ab = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.38, 4), pal.glow);
      ab.position.set(side * 0.16, -legLen + 0.22, -0.08);
      ab.rotation.x = -Math.PI * 0.58;
      l.add(ab);
    });

    // Billowing Dual-Tail Ninja Scarf
    const scarfGroup = new THREE.Group();
    scarfGroup.position.set(0, 1.94, -0.32);
    [-1, 1].forEach((side) => {
      const sGeo = makeTaperedTube(
        [
          new THREE.Vector3(side * 0.12, 0, 0),
          new THREE.Vector3(side * 0.24, -0.35, -0.45),
          new THREE.Vector3(side * 0.38, -0.78, -0.82),
          new THREE.Vector3(side * 0.26, -1.08, -1.16),
        ],
        0.13,
        0.04,
        10,
        5,
      );
      const tail = new THREE.Mesh(sGeo, pal.cloth);
      tail.castShadow = true;
      scarfGroup.add(tail);
    });
    cape = scarfGroup;
    body.add(scarfGroup);

    // Sculpted Horned Shadow Mask
    headPivot.position.set(0, 2.0, 0);
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), pal.armorDark);
    head.position.y = 0.24;
    head.castShadow = true;
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.2), pal.armor);
    mask.position.set(0, 0.18, 0.2);
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.075, 0.12), pal.glow);
    eyes.position.set(0, 0.28, 0.25);
    [-1, 1].forEach((side) => {
      const fin = new THREE.Mesh(
        makeTaperedTube(
          [
            new THREE.Vector3(side * 0.18, 0.42, -0.02),
            new THREE.Vector3(side * 0.3, 0.7, -0.22),
            new THREE.Vector3(side * 0.26, 0.88, -0.46),
          ],
          0.08,
          0.02,
          8,
          5,
        ),
        pal.trim,
      );
      headPivot.add(fin);
    });
    headPivot.add(head, mask, eyes);

    // Twin Curved Shadow Scimitars (ExtrudeGeometry)
    const scimShape = new THREE.Shape();
    scimShape.moveTo(-0.06, 0);
    scimShape.lineTo(0.08, 0);
    scimShape.quadraticCurveTo(0.24, 0.72, 0.04, 1.48);
    scimShape.quadraticCurveTo(-0.04, 1.62, -0.14, 1.68);
    scimShape.quadraticCurveTo(0.02, 0.86, -0.06, 0);
    scimShape.closePath();
    const scimGeo = makeExtrudedCentered(scimShape, 0.055, 0.015, 0.015);

    buildSculptedArm(leftArmPivot, pal, -0.52, 1.78, 0.88, 0.62);
    const offGuard = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.12), pal.trim);
    offGuard.position.set(-0.08, -0.52, 0.2);
    const offBlade = new THREE.Mesh(scimGeo, pal.glow);
    offBlade.rotation.x = Math.PI / 2;
    offBlade.position.set(-0.08, -0.52, 0.22);
    offBlade.castShadow = true;
    leftArmPivot.add(offGuard, offBlade);

    buildSculptedArm(rightArmPivot, pal, 0.52, 1.78, 0.88, 0.62);
    weaponPivot.position.set(0.08, -0.52, 0.2);
    const mainGuard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.14), pal.trim);
    const mainBlade = new THREE.Mesh(scimGeo, pal.glow);
    mainBlade.rotation.x = Math.PI / 2;
    mainBlade.scale.set(1.06, 1.12, 1.0);
    mainBlade.position.set(0, 0, 0.04);
    mainBlade.castShadow = true;
    weaponPivot.add(mainGuard, mainBlade);
  }
  // ============================================================================================
  // 6. ENGINEER — Clockwork Tinker (Toothed Brass Gear Pack, Rocket Pods, Goggles, Rotary Cannon)
  // ============================================================================================
  else if (classId === 'engineer') {
    const coatPts = [
      new THREE.Vector2(0.66, 0.42),
      new THREE.Vector2(0.5, 1.02),
    ];
    const coat = new THREE.Mesh(new THREE.LatheGeometry(coatPts, 5), pal.cloth);
    coat.castShadow = true;
    body.add(coat);

    buildSculptedTorso(body, pal, 0.54, 0.42, 0.46, 0.96, 0.98, pal.armor);
    const reactor = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 5), pal.glow);
    reactor.rotation.x = Math.PI / 2;
    reactor.position.set(0, 1.56, 0.38);
    const reactorRim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.045, 3, 6), pal.trim);
    reactorRim.position.set(0, 1.56, 0.42);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.5, 0.18, 5), pal.leather);
    belt.position.y = 0.98;
    body.add(reactor, reactorRim, belt);

    // Steam Backpack + Twin Exhaust Pipes + Real Toothed Brass Cogwheel!
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.84, 0.48), pal.armorDark);
    pack.position.set(0, 1.62, -0.5);
    pack.castShadow = true;
    body.add(pack);
    [-0.34, 0.34].forEach((ex) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.92, 5), pal.trim);
      pipe.position.set(ex, 2.1, -0.62);
      pipe.rotation.x = -0.18;
      const cap = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.025, 3, 6), pal.armorDark);
      cap.rotation.x = Math.PI / 2 - 0.18;
      cap.position.set(ex, 2.52, -0.7);
      body.add(pipe, cap);
    });

    const gearPivot = new THREE.Group();
    gearPivot.position.set(0, 1.68, -0.82);
    const gear = new THREE.Mesh(makeGearGeometry(0.52, 0.4, 10, 0.11), pal.trim);
    const gearHub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 5), pal.glow);
    gearHub.rotation.x = Math.PI / 2;
    gearPivot.add(gear, gearHub);
    body.add(gearPivot);
    backSpin = gearPivot;

    // Articulated Dual Shoulder Heat-Seeking Missile Pods
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.16), pal.armorDark);
      arm.position.set(side * 0.56, 2.02, -0.22);
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.62, 5), pal.trim);
      pod.position.set(side * 0.68, 2.26, -0.16);
      pod.rotation.x = Math.PI * 0.36;
      pod.castShadow = true;
      const warhead = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 4), pal.glow);
      warhead.position.set(side * 0.68, 2.42, 0.14);
      warhead.rotation.x = Math.PI * 0.36;
      body.add(arm, pod, warhead);
    });

    // Brass Aviator Helm + Thick Glowing Goggles + Copper Antenna
    headPivot.position.set(0, 2.0, 0.02);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 5, 3), pal.skin);
    head.position.y = 0.24;
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.37, 5, 3, 0, Math.PI * 2, 0, Math.PI * 0.56),
      pal.armor,
    );
    cap.position.y = 0.3;
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 3, 6), pal.leather);
    strap.rotation.x = Math.PI / 2;
    strap.position.y = 0.32;
    [-0.14, 0.14].forEach((gx) => {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.14, 5), pal.trim);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(gx, 0.26, 0.3);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.1, 12), pal.glow);
      lens.position.set(gx, 0.26, 0.375);
      headPivot.add(rim, lens);
    });
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.48, 5), pal.trim);
    ant.position.set(0.28, 0.66, -0.08);
    const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 5, 3), pal.glow);
    antTip.position.set(0.28, 0.9, -0.08);
    headPivot.add(head, cap, strap, ant, antTip);

    // Arms + Heavy Rotary Multi-Barrel Brass Laser Cannon
    buildSculptedArm(leftArmPivot, pal, -0.64, 1.76, 1.04, 0.62);
    buildSculptedArm(rightArmPivot, pal, 0.64, 1.76, 1.04, 0.62);
    weaponPivot.position.set(0.12, -0.34, 0.24);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.94), pal.armor);
    housing.position.set(0, 0, 0.28);
    housing.castShadow = true;
    const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 3, 6), pal.trim);
    muzzleRing.position.set(0, 0.02, 1.18);
    for (let b = 0; b < 3; b++) {
      const a = (b / 3) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.98, 5), pal.blade);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(Math.cos(a) * 0.095, 0.02 + Math.sin(a) * 0.095, 0.88);
      weaponPivot.add(bar);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.15, 5, 3), pal.glow);
    core.position.set(0, 0.02, 1.28);
    weaponPivot.add(housing, muzzleRing, core);
  }
  // ============================================================================================
  // 7. TITAN — Obsidian Colossus (Jagged Basalt Slabs, Molten Heart Cage, Floating Boulders, Warmaul)
  // ============================================================================================
  else if (classId === 'titan') {
    const coreBody = new THREE.Mesh(new THREE.OctahedronGeometry(0.76, 0), pal.glow);
    coreBody.scale.set(1.02, 1.0, 0.84);
    coreBody.position.y = 1.56;
    body.add(coreBody);
    floatingCrystal = coreBody;

    // Layered Cracked Basalt Chest Plates framing molten core
    [-1, 1].forEach((side) => {
      const slab = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), pal.armor);
      slab.scale.set(0.95, 1.18, 0.72);
      slab.position.set(side * 0.36, 1.66, 0.16);
      slab.rotation.z = side * 0.18;
      slab.castShadow = true;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.56), pal.armorDark);
      rib.position.set(side * 0.34, 1.32, 0.32);
      rib.rotation.z = -side * 0.25;
      body.add(slab, rib);
    });
    const backRock = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), pal.armor);
    backRock.scale.set(1.25, 1.0, 0.65);
    backRock.position.set(0, 1.72, -0.36);
    backRock.castShadow = true;
    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.44, 0.36, 5), pal.armorDark);
    pelvis.position.y = 0.96;
    body.add(backRock, pelvis);
    addHipTassets(body, pal, 0.96, 0.56, 0.56);

    // Floating Jagged Shoulder Boulders with Glowing Magma Cracks
    [-1, 1].forEach((side) => {
      const b = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), pal.armor);
      b.position.set(side * 0.98, 2.14, 0);
      b.castShadow = true;
      const vein = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.66, 0.6), pal.glow);
      vein.position.set(side * 0.96, 2.18, 0.04);
      vein.rotation.z = -side * 0.35;
      body.add(b, vein);
    });

    // Crowned Volcanic Monolith Helm
    headPivot.position.set(0, 2.28, 0.06);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.54), pal.armor);
    head.position.y = 0.28;
    head.castShadow = true;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.16), pal.glow);
    visor.position.set(0, 0.3, 0.25);
    [-1, 0, 1].forEach((idx) => {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, idx === 0 ? 0.72 : 0.54, 4), idx === 0 ? pal.glow : pal.trim);
      spike.position.set(idx * 0.24, 0.68, -0.02);
      spike.rotation.z = -idx * 0.38;
      headPivot.add(spike);
    });
    headPivot.add(head, visor);

    buildSculptedArm(leftArmPivot, pal, -0.92, 1.9, 1.38, 0.84);
    buildSculptedArm(rightArmPivot, pal, 0.92, 1.9, 1.38, 0.84);
    weaponPivot.position.set(0.14, -0.5, 0.22);
    const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.05, 5), pal.trim);
    haft.rotation.x = Math.PI / 2.2;
    haft.position.set(0, 0.12, 1.0);
    haft.castShadow = true;
    const hammerBlock = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.68, 0.74), pal.armor);
    hammerBlock.position.set(0, 0.36, 2.24);
    hammerBlock.castShadow = true;
    const magmaBand = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.24, 0.8), pal.glow);
    magmaBand.position.set(0, 0.36, 2.24);
    const endCapL = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.34, 4), pal.trim);
    endCapL.rotation.z = Math.PI / 2;
    endCapL.position.set(-0.68, 0.36, 2.24);
    const endCapR = endCapL.clone();
    endCapR.rotation.z = -Math.PI / 2;
    endCapR.position.x = 0.68;
    weaponPivot.add(haft, hammerBlock, magmaBand, endCapL, endCapR);
  }
  // ============================================================================================
  // 8. VIPER — Venom Stalker (Cobra Hood Flare, Acid Tank + Hose, Venom Tail, Arbalest)
  // ============================================================================================
  else if (classId === 'viper') {
    buildSculptedTorso(body, pal, 0.48, 0.3, 0.36, 0.94, 1.02, pal.armor);
    const chestCore = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.66, 4), pal.glow);
    chestCore.position.set(0, 1.54, 0.32);
    chestCore.rotation.x = Math.PI;
    body.add(chestCore);

    // Flared Cobra Hood Fins flanking shoulders
    const cobraGeo = makeWingBladeGeo(0.92, 0.46);
    [-1, 1].forEach((side) => {
      const fin = new THREE.Mesh(cobraGeo, pal.cloth);
      fin.scale.x = side;
      fin.position.set(side * 0.32, 1.72, -0.22);
      fin.rotation.z = -side * 0.45;
      fin.rotation.x = -0.35;
      fin.castShadow = true;
      body.add(fin);
    });

    // Back Acid Canister Tank + Curved Hose to Crossbow
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.72, 5), pal.glow);
    tank.position.set(0, 1.62, -0.44);
    const capT = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 5), pal.trim);
    capT.position.set(0, 2.0, -0.44);
    const capB = capT.clone();
    capB.position.y = 1.24;
    const hoseGeo = makeTaperedTube(
      [
        new THREE.Vector3(0.16, 1.44, -0.42),
        new THREE.Vector3(0.56, 1.38, -0.24),
        new THREE.Vector3(0.68, 1.44, 0.18),
      ],
      0.045,
      0.04,
      10,
      6,
    );
    const hose = new THREE.Mesh(hoseGeo, pal.glow);
    body.add(tank, capT, capB, hose);

    // Sinuous Venom Tail swaying behind belt (pivoted as cape!)
    const tailGrp = new THREE.Group();
    tailGrp.position.set(0, 0.96, -0.26);
    const tailMesh = new THREE.Mesh(
      makeTaperedTube(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, -0.18, -0.58),
          new THREE.Vector3(0, 0.12, -1.04),
          new THREE.Vector3(0, 0.44, -1.28),
        ],
        0.13,
        0.025,
        12,
        6,
      ),
      pal.armor,
    );
    tailMesh.castShadow = true;
    const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 4), pal.glow);
    stinger.position.set(0, 0.56, -1.32);
    stinger.rotation.x = -0.35;
    tailGrp.add(tailMesh, stinger);
    cape = tailGrp;
    body.add(tailGrp);

    // Reptilian Crested Helm
    headPivot.position.set(0, 2.02, 0.04);
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), pal.skin);
    head.position.y = 0.22;
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 4), pal.armor);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.18, 0.28);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.68, 4), pal.armorDark);
    hood.position.set(0, 0.48, -0.08);
    hood.rotation.x = -0.38;
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.12), pal.glow);
    eyes.position.set(0, 0.26, 0.24);
    headPivot.add(head, snout, hood, eyes);

    buildSculptedArm(leftArmPivot, pal, -0.52, 1.78, 0.9, 0.64);
    buildSculptedArm(rightArmPivot, pal, 0.52, 1.78, 0.9, 0.64);
    weaponPivot.position.set(0.1, -0.34, 0.28);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 1.38), pal.armorDark);
    stock.position.set(0, 0, 0.46);
    const prodGeo = makeTaperedTube(
      [
        new THREE.Vector3(-0.68, 0.04, 0.72),
        new THREE.Vector3(-0.34, 0.04, 1.02),
        new THREE.Vector3(0.34, 0.04, 1.02),
        new THREE.Vector3(0.68, 0.04, 0.72),
      ],
      0.045,
      0.045,
      14,
      6,
    );
    const prod = new THREE.Mesh(prodGeo, pal.trim);
    const drum = new THREE.Mesh(new THREE.SphereGeometry(0.18, 5, 3), pal.glow);
    drum.position.set(0, 0.18, 0.56);
    const bolt = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.34, 4), pal.glow);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(0, 0.05, 1.28);
    weaponPivot.add(stock, prod, drum, bolt);
  }
  // ============================================================================================
  // 9. CHRONOMANCER — Rift Oracle (Hourglass Robes, Cosmic Astrolabe Halo, Time-Staff)
  // ============================================================================================
  else if (classId === 'chronomancer') {
    const skirtPts = [
      new THREE.Vector2(0.76, 0.1),
      new THREE.Vector2(0.6, 0.58),
      new THREE.Vector2(0.34, 1.06),
    ];
    const robe = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 5), pal.armor);
    robe.castShadow = true;
    body.add(robe);
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.05, 3, 6), pal.trim);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = 0.12;
    body.add(hem);

    buildSculptedTorso(body, pal, 0.44, 0.28, 0.34, 1.02, 0.98, pal.cloth);
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.62, 0.06), pal.trim);
    sash.position.set(0, 1.12, 0.36);
    sash.rotation.x = -0.14;
    const gemChest = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), pal.glow);
    gemChest.position.set(0, 1.56, 0.4);
    body.add(sash, gemChest);

    // Grand Rotating Golden Astrolabe Halo behind head
    const haloGrp = new THREE.Group();
    haloGrp.position.set(0, 2.18, -0.38);
    const hOuter = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.055, 3, 6), pal.trim);
    const hMid = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.038, 3, 6), pal.glow);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tick = new THREE.Mesh(
        i % 2 === 0 ? new THREE.OctahedronGeometry(0.095, 0) : new THREE.BoxGeometry(0.06, 0.22, 0.06),
        i % 2 === 0 ? pal.glow : pal.trim,
      );
      tick.position.set(Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0);
      tick.rotation.z = a + Math.PI / 2;
      haloGrp.add(tick);
    }
    haloGrp.add(hOuter, hMid);
    body.add(haloGrp);
    floatingHalo = haloGrp;

    // Hovering Chronometer Sigil beneath feet
    const sigil = new THREE.Mesh(
      new THREE.RingGeometry(0.76, 0.98, 12),
      new THREE.MeshBasicMaterial({
        color: pal.glowColor,
        transparent: true,
        opacity: 0.56,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    sigil.rotation.x = -Math.PI / 2;
    sigil.position.y = 0.14;
    root.add(sigil);
    floatingSigil = sigil;

    cape = makeSculptedCape(0.9, 1.28, 1.56, 0.26, pal.cloth, pal.trim);
    cape.position.set(0, 1.98, -0.32);
    body.add(cape);

    headPivot.position.set(0, 2.08, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 5, 3), pal.skin);
    head.position.y = 0.24;
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.12), pal.glow);
    eyes.position.set(0, 0.25, 0.24);
    const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 3, 6), pal.trim);
    crownBand.rotation.x = Math.PI / 2;
    crownBand.position.y = 0.44;
    for (let p = 0; p < 5; p++) {
      const a = -0.9 + (p / 4) * 1.8;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, p === 2 ? 0.44 : 0.28, 4), p === 2 ? pal.glow : pal.trim);
      spike.position.set(Math.sin(a) * 0.3, 0.62, Math.cos(a) * 0.3);
      headPivot.add(spike);
    }
    headPivot.add(head, eyes, crownBand);

    buildSculptedArm(leftArmPivot, pal, -0.54, 1.82, 0.88, 0.64);
    buildSculptedArm(rightArmPivot, pal, 0.54, 1.82, 0.88, 0.64);
    weaponPivot.position.set(0.14, -0.34, 0.22);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.07, 2.86, 5), pal.trim);
    shaft.position.set(0, 0.26, 0.12);
    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.045, 3, 6), pal.trim);
    ringOuter.position.set(0, 1.76, 0.12);
    const sandTop = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.24, 4), pal.glow);
    sandTop.rotation.x = Math.PI;
    sandTop.position.set(0, 1.88, 0.12);
    const sandBot = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.24, 4), pal.glow);
    sandBot.position.set(0, 1.64, 0.12);
    const hourglassGrp = new THREE.Group();
    hourglassGrp.position.set(0, 1.76, 0.12);
    sandTop.position.set(0, 0.12, 0);
    sandBot.position.set(0, -0.12, 0);
    hourglassGrp.add(sandTop, sandBot);
    weaponPivot.add(shaft, ringOuter, hourglassGrp);
    floatingCrystal = hourglassGrp;
  }
  // ============================================================================================
  // 10. CHAOS KNIGHT — Mounted Dark Warlord (Armored Chaos Warhorse, Flaming Mane, Lance & Shield)
  // ============================================================================================
  else if (classId === 'chaos_knight') {
    const horseCoat = new THREE.MeshLambertMaterial({
      color: 0x2a181c,
      map: getWc3PaintMap(),
      emissive: 0x1a0b0e,
      emissiveIntensity: 0.12,
      flatShading: true,
    });
    const hoofMat = new THREE.MeshLambertMaterial({
      color: 0xff5a1a,
      emissive: 0xff3b00,
      emissiveIntensity: 1.0,
      flatShading: true,
    });

    // Muscular armored warhorse body (aligned facing +Z)
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 1.85, 5), horseCoat);
    barrel.rotation.x = Math.PI / 2;
    barrel.scale.set(0.92, 1.0, 1.06);
    barrel.position.set(0, 1.24, -0.02);
    barrel.castShadow = true;
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.5, 5, 3), horseCoat);
    chest.scale.set(0.88, 1.05, 1.05);
    chest.position.set(0, 1.28, 0.8);
    chest.castShadow = true;
    const rump = new THREE.Mesh(new THREE.SphereGeometry(0.5, 5, 3), horseCoat);
    rump.scale.set(0.92, 1.02, 1.02);
    rump.position.set(0, 1.28, -0.82);
    rump.castShadow = true;

    // Armored barding breastplate & flank plates
    const bardingChest = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.42, 0.54, 5, 1, false, -1.1, 2.2), pal.armor);
    bardingChest.position.set(0, 1.28, 0.92);
    bardingChest.rotation.x = 0.25;
    bardingChest.castShadow = true;
    const caparison = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.52, 1.55), pal.cloth);
    caparison.position.set(0, 1.32, -0.08);
    caparison.castShadow = true;
    const capTrim = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 1.58), pal.trim);
    capTrim.position.set(0, 1.06, -0.08);
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.72), pal.leather);
    saddle.position.set(0, 1.72, -0.06);
    const saddleGlow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.12), pal.glow);
    saddleGlow.position.set(0, 1.34, 1.34);
    body.add(barrel, chest, rump, bardingChest, caparison, capTrim, saddle, saddleGlow);

    // Arched horse neck + armored steed head + flaming eyes + war horn
    const neckPts = [
      new THREE.Vector3(0, 1.48, 0.8),
      new THREE.Vector3(0, 1.98, 1.12),
      new THREE.Vector3(0, 2.28, 1.24),
    ];
    const horseNeck = new THREE.Mesh(makeTaperedTube(neckPts, 0.36, 0.22, 10, 9), horseCoat);
    horseNeck.castShadow = true;
    const horseHead = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.78), horseCoat);
    horseHead.position.set(0, 2.22, 1.52);
    horseHead.rotation.x = 0.44;
    horseHead.castShadow = true;
    const chanfron = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.62), pal.armor);
    chanfron.position.set(0, 2.34, 1.54);
    chanfron.rotation.x = 0.44;
    const steedHorn = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.46, 4), pal.glow);
    steedHorn.position.set(0, 2.54, 1.62);
    steedHorn.rotation.x = 0.68;
    [-0.17, 0.17].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 5, 3), pal.glow);
      eye.position.set(ex, 2.32, 1.44);
      body.add(eye);
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 4), pal.armor);
      ear.position.set(ex * 0.85, 2.54, 1.28);
      ear.rotation.x = -0.2;
      body.add(ear);
    });
    // Fiery flowing mane along neck
    const mane = new THREE.Mesh(
      makeTaperedTube(
        [
          new THREE.Vector3(0, 2.46, 1.18),
          new THREE.Vector3(0, 2.15, 0.92),
          new THREE.Vector3(0, 1.72, 0.62),
        ],
        0.13,
        0.05,
        8,
        6,
      ),
      pal.glow,
    );
    body.add(horseNeck, horseHead, chanfron, steedHorn, mane);

    // Flaming Warhorse Tail (animated via cape pivot!)
    const tailGrp = new THREE.Group();
    tailGrp.position.set(0, 1.48, -1.24);
    const tailMesh = new THREE.Mesh(
      makeTaperedTube(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, -0.22, -0.45),
          new THREE.Vector3(0, -0.78, -0.68),
          new THREE.Vector3(0, -1.16, -0.58),
        ],
        0.16,
        0.04,
        10,
        6,
      ),
      pal.glow,
    );
    tailMesh.castShadow = true;
    tailGrp.add(tailMesh);
    body.add(tailGrp);
    cape = tailGrp;

    // 4 Articulated Horse Legs with glowing fiery hooves
    const makeHorseLeg = (lx: number, lz: number): THREE.Group => {
      const lg = new THREE.Group();
      lg.position.set(lx, 1.05, lz);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.11, 0.56, 5), horseCoat);
      upper.position.y = -0.26;
      upper.castShadow = true;
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.115, 5, 3), pal.armor);
      knee.position.y = -0.54;
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.44, 5), pal.armorDark);
      shin.position.y = -0.76;
      shin.castShadow = true;
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.135, 0.14, 5), hoofMat);
      hoof.position.set(0, -0.98, 0.03);
      lg.add(upper, knee, shin, hoof);
      return lg;
    };
    const fL = makeHorseLeg(-0.32, 0.72);
    const fR = makeHorseLeg(0.32, 0.72);
    const bL = makeHorseLeg(-0.32, -0.72);
    const bR = makeHorseLeg(0.32, -0.72);
    leftLeg.position.copy(fL.position);
    leftLeg.add(...fL.children);
    rightLeg.position.copy(fR.position);
    rightLeg.add(...fR.children);
    rearLeftLeg = bL;
    rearRightLeg = bR;
    body.add(leftLeg, rightLeg, rearLeftLeg, rearRightLeg);

    // Mounted Chaos Knight Rider seated on saddle
    const rider = new THREE.Group();
    rider.position.set(0, 1.68, -0.06);
    body.add(rider);

    buildSculptedTorso(rider, pal, 0.5, 0.34, 0.38, 0.1, 0.96, pal.armor);
    const chestEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), pal.glow);
    chestEmblem.position.set(0, 0.72, 0.4);
    rider.add(chestEmblem);
    [-1, 1].forEach((side) => {
      const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), pal.armor);
      sp.position.set(side * 0.6, 0.92, 0);
      sp.castShadow = true;
      const spSpike = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.5, 4), pal.glow);
      spSpike.position.set(side * 0.74, 1.28, 0);
      spSpike.rotation.z = -side * 0.45;
      rider.add(sp, spSpike);

      // Armored rider thigh resting down saddle flank
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.58, 5), pal.armorDark);
      thigh.position.set(side * 0.48, -0.08, 0.14);
      thigh.rotation.x = 0.52;
      rider.add(thigh);
    });

    const riderCape = makeSculptedCape(0.96, 1.24, 1.12, 0.32, pal.cloth, pal.trim);
    riderCape.position.set(0, 1.0, -0.34);
    riderCape.rotation.x = 0.42;
    rider.add(riderCape);

    // Horned Chaos Greathelm
    headPivot.position.set(0, 2.78, -0.04);
    const helm = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), pal.armor);
    helm.position.y = 0.24;
    helm.castShadow = true;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.14), pal.glow);
    visor.position.set(0, 0.26, 0.26);
    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(
        makeTaperedTube(
          [
            new THREE.Vector3(side * 0.2, 0.44, 0),
            new THREE.Vector3(side * 0.46, 0.68, 0.04),
            new THREE.Vector3(side * 0.4, 0.96, 0.18),
          ],
          0.095,
          0.02,
          10,
          6,
        ),
        pal.trim,
      );
      horn.castShadow = true;
      headPivot.add(horn);
    });
    headPivot.add(helm, visor);

    // Rider Left Arm + Spiked Chaos Shield
    buildSculptedArm(leftArmPivot, pal, -0.6, 2.54, 1.0, 0.66);
    const shield = new THREE.Mesh(makeHeaterShieldGeo(0.76, 1.06), pal.armor);
    shield.position.set(-0.2, -0.36, 0.32);
    shield.rotation.y = Math.PI * 0.42;
    shield.castShadow = true;
    const shieldCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), pal.glow);
    shieldCore.position.set(-0.28, -0.34, 0.34);
    leftArmPivot.add(shield, shieldCore);

    // Rider Right Arm + Long Flaming Chaos War-Mace / Lance
    buildSculptedArm(rightArmPivot, pal, 0.6, 2.54, 1.0, 0.66);
    weaponPivot.position.set(0.1, -0.4, 0.24);
    const lance = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 2.95, 5), pal.trim);
    lance.rotation.x = Math.PI / 2.25;
    lance.position.set(0, 0.08, 1.06);
    lance.castShadow = true;
    const maceHead = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), pal.glow);
    maceHead.position.set(0, 0.28, 2.38);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const spk = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.32, 4), pal.blade);
      spk.position.set(Math.cos(a) * 0.26, 0.28 + Math.sin(a) * 0.26, 2.38);
      spk.rotation.z = a - Math.PI / 2;
      weaponPivot.add(spk);
    }
    weaponPivot.add(lance, maceHead);
  }
  // ============================================================================================
  // 11. TINY — Living Granite Mountain Golem (Mossy Boulders, Rune Eyes, Pine Tree Trunk Club)
  // ============================================================================================
  else if (classId === 'tiny') {
    const mossMat = new THREE.MeshLambertMaterial({
      color: 0x2ea043,
      map: getWc3PaintMap(),
      emissive: 0x14451d,
      emissiveIntensity: 0.12,
      flatShading: true,
    });
    const barkMat = new THREE.MeshLambertMaterial({
      color: 0x704a2e,
      map: getWc3PaintMap(),
      flatShading: true,
    });

    // Wide rounded barrel-stone torso + mossy ridge
    const torsoRock = new THREE.Mesh(new THREE.OctahedronGeometry(0.86, 0), pal.armor);
    torsoRock.scale.set(1.12, 0.96, 0.9);
    torsoRock.position.y = 1.46;
    torsoRock.castShadow = true;
    torsoRock.receiveShadow = false;
    const bellyStone = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 0), pal.skin);
    bellyStone.scale.set(1.1, 0.88, 0.65);
    bellyStone.position.set(0, 1.38, 0.42);
    const chestRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), pal.glow);
    chestRune.position.set(0, 1.54, 0.72);
    const mossCap = new THREE.Mesh(new THREE.SphereGeometry(0.76, 5, 3, 0, Math.PI * 2, 0, Math.PI * 0.42), mossMat);
    mossCap.scale.set(1.25, 0.55, 0.95);
    mossCap.position.set(0, 2.02, -0.04);
    body.add(torsoRock, bellyStone, chestRune, mossCap);

    // Massive Craggy Boulder Shoulders with emerald moss tufts
    [-1, 1].forEach((side) => {
      const shRock = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), pal.armor);
      shRock.scale.set(1.06, 0.9, 1.0);
      shRock.position.set(side * 1.0, 1.88, 0.02);
      shRock.castShadow = true;
      const shMoss = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mossMat);
      shMoss.scale.set(1.2, 0.42, 1.1);
      shMoss.position.set(side * 1.02, 2.26, 0.0);
      body.add(shRock, shMoss);
    });

    // Rounded Crag Head with bright rune eyes & sprout of moss pebbles
    headPivot.position.set(0, 2.12, 0.16);
    const headRock = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), pal.skin);
    headRock.scale.set(1.08, 0.92, 0.98);
    headRock.position.y = 0.28;
    headRock.castShadow = true;
    const jawRock = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.24, 0.36), pal.armorDark);
    jawRock.position.set(0, 0.06, 0.24);
    [-0.18, 0.18].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 5, 3), pal.glow);
      eye.position.set(ex, 0.32, 0.4);
      headPivot.add(eye);
    });
    const headMoss = new THREE.Mesh(new THREE.SphereGeometry(0.38, 5, 3, 0, Math.PI * 2, 0, Math.PI * 0.45), mossMat);
    headMoss.position.set(0, 0.56, -0.04);
    headPivot.add(headRock, jawRock, headMoss);

    // Oversized Granite Forearms & Boulder Fists
    buildSculptedArm(leftArmPivot, pal, -0.98, 1.72, 1.48, 0.86);
    const leftFist = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), pal.skin);
    leftFist.position.set(-0.08, -0.78, 0.22);
    leftFist.castShadow = true;
    leftArmPivot.add(leftFist);

    buildSculptedArm(rightArmPivot, pal, 0.98, 1.72, 1.48, 0.86);
    const rightFist = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), pal.skin);
    rightFist.position.set(0.08, -0.78, 0.22);
    rightFist.castShadow = true;
    rightArmPivot.add(rightFist);

    // Massive granite knuckles (no tree club — classic bare-fisted Craggy Exterior Tiny)
    const leftKnuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), pal.armorDark);
    leftKnuckle.position.set(-0.08, -0.82, 0.44);
    leftArmPivot.add(leftKnuckle);
    const rightKnuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), pal.armorDark);
    rightKnuckle.position.set(0.08, -0.82, 0.44);
    rightArmPivot.add(rightKnuckle);
  }
  // ============================================================================================
  // 12. NAGA SIREN — Serpentine Sea Warrior (Coiled Aqua Tail & Fluke, Coral Crown, Twin Scimitars)
  // ============================================================================================
  else if (classId === 'naga_siren') {
    const finMat = new THREE.MeshLambertMaterial({
      color: 0x2ad9ee,
      map: getWc3PaintMap(),
      emissive: 0x0e7490,
      emissiveIntensity: 0.38,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      flatShading: true,
    });

    // Sinuous Coiled Serpent Tail supporting torso (replaces human legs!)
    const tailPts = [
      new THREE.Vector3(0, 1.08, 0.04),
      new THREE.Vector3(0.08, 0.62, -0.06),
      new THREE.Vector3(-0.06, 0.26, -0.34),
      new THREE.Vector3(0.04, 0.16, -0.88),
      new THREE.Vector3(0, 0.14, -1.46),
    ];
    const serpentBody = new THREE.Mesh(makeTaperedTube(tailPts, 0.38, 0.13, 18, 12), pal.armor);
    serpentBody.castShadow = true;
    serpentBody.receiveShadow = false;
    body.add(serpentBody);

    // Golden scale waist band & ornamental rings down tail
    const waistBand = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.065, 3, 6), pal.trim);
    waistBand.rotation.x = Math.PI / 2;
    waistBand.position.set(0, 1.04, 0.02);
    body.add(waistBand);

    // Broad swaying Aquamarine Tail Fluke Fin (attached as cape so it smoothly swishes!)
    const flukeGrp = new THREE.Group();
    flukeGrp.position.set(0, 0.18, -1.42);
    const flukeShape = new THREE.Shape();
    flukeShape.moveTo(0, 0);
    flukeShape.quadraticCurveTo(0.45, -0.18, 0.72, -0.68);
    flukeShape.quadraticCurveTo(0.24, -0.52, 0, -0.38);
    flukeShape.quadraticCurveTo(-0.24, -0.52, -0.72, -0.68);
    flukeShape.quadraticCurveTo(-0.45, -0.18, 0, 0);
    const flukeGeo = makeExtrudedCentered(flukeShape, 0.05, 0.015, 0.015);
    const fluke = new THREE.Mesh(flukeGeo, finMat);
    fluke.rotation.x = Math.PI / 2 - 0.1;
    fluke.castShadow = true;
    flukeGrp.add(fluke);
    body.add(flukeGrp);
    cape = flukeGrp;

    // Graceful scaled upper torso with golden sea armor & back dorsal fins
    buildSculptedTorso(body, pal, 0.42, 0.28, 0.36, 1.06, 0.94, pal.skin);
    const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.48, 5), pal.armor);
    cuirass.scale.set(1.06, 1.0, 0.78);
    cuirass.position.set(0, 1.56, 0.04);
    cuirass.castShadow = true;
    const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), pal.glow);
    chestGem.position.set(0, 1.68, 0.36);
    body.add(cuirass, chestGem);

    const wingFinGeo = makeWingBladeGeo(0.76, 0.34);
    [-1, 1].forEach((side) => {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 5, 3), pal.trim);
      sh.position.set(side * 0.48, 1.88, 0);
      const backFin = new THREE.Mesh(wingFinGeo, finMat);
      backFin.scale.x = side;
      backFin.position.set(side * 0.28, 1.62, -0.26);
      backFin.rotation.z = -side * 0.48;
      backFin.rotation.x = -0.28;
      body.add(sh, backFin);
    });

    // Siren Head with ornate gold-and-coral crown fins & glowing eyes
    headPivot.position.set(0, 2.04, 0.02);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 5, 3), pal.skin);
    head.position.y = 0.24;
    head.castShadow = true;
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.075, 0.12), pal.glow);
    eyes.position.set(0, 0.24, 0.24);
    const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.042, 3, 6), pal.trim);
    crownBand.rotation.x = Math.PI / 2;
    crownBand.position.y = 0.38;
    const crestSpire = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.48, 4), pal.trim);
    crestSpire.position.set(0, 0.62, 0.12);
    [-1, 1].forEach((side) => {
      const earFin = new THREE.Mesh(wingFinGeo, finMat);
      earFin.scale.set(side * 0.72, 0.72, 0.72);
      earFin.position.set(side * 0.26, 0.22, -0.02);
      earFin.rotation.z = -side * 0.78;
      headPivot.add(earFin);
    });
    headPivot.add(head, eyes, crownBand, crestSpire);

    // Floating Water Bubble Halo beneath Naga
    const sigil = new THREE.Mesh(
      new THREE.RingGeometry(0.76, 0.98, 12),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    sigil.rotation.x = -Math.PI / 2;
    sigil.position.y = 0.12;
    root.add(sigil);
    floatingSigil = sigil;

    // Twin Curved Golden-Aqua Sea Scimitars!
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.06, 0);
    bladeShape.lineTo(0.08, 0);
    bladeShape.quadraticCurveTo(0.28, 0.72, 0.06, 1.56);
    bladeShape.quadraticCurveTo(-0.06, 1.72, -0.16, 1.74);
    bladeShape.quadraticCurveTo(0.03, 0.88, -0.06, 0);
    bladeShape.closePath();
    const nagaBladeGeo = makeExtrudedCentered(bladeShape, 0.055, 0.015, 0.015);

    buildSculptedArm(leftArmPivot, pal, -0.5, 1.82, 0.86, 0.62, true);
    const lGuard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.12), pal.trim);
    lGuard.position.set(-0.06, -0.5, 0.22);
    const lBlade = new THREE.Mesh(nagaBladeGeo, pal.glow);
    lBlade.rotation.x = Math.PI / 2;
    lBlade.position.set(-0.06, -0.5, 0.24);
    lBlade.castShadow = true;
    leftArmPivot.add(lGuard, lBlade);

    buildSculptedArm(rightArmPivot, pal, 0.5, 1.82, 0.86, 0.62, true);
    weaponPivot.position.set(0.06, -0.5, 0.22);
    const rGuard = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.12), pal.trim);
    const rBlade = new THREE.Mesh(nagaBladeGeo, pal.glow);
    rBlade.rotation.x = Math.PI / 2;
    rBlade.position.set(0, 0, 0.04);
    rBlade.castShadow = true;
    weaponPivot.add(rGuard, rBlade);
  }
  // ============================================================================================
  // 13. BROODMOTHER — Redesigned Spider Queen (Sculpted Chitin Carapace, Crimson Hourglass, Venom Sacs, 8 Thick Articulated Legs, Pedipalps & Silk Crown)
  // ============================================================================================
  else if (classId === 'broodmother') {
    // Low layered cephalothorax carapace dome
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.68, 5, 3), pal.armor);
    thorax.scale.set(1.18, 0.72, 1.24);
    thorax.position.set(0, 1.1, 0.22);
    thorax.castShadow = true;
    body.add(thorax);

    // Upper armored thoracic carapace shell (Catmull-rounded ridge plate for crisp top-down contrast)
    const shellShape = new THREE.Shape();
    shellShape.moveTo(0, 0.62);
    shellShape.quadraticCurveTo(0.68, 0.44, 0.62, -0.35);
    shellShape.quadraticCurveTo(0.32, -0.78, 0, -0.7);
    shellShape.quadraticCurveTo(-0.32, -0.78, -0.62, -0.35);
    shellShape.quadraticCurveTo(-0.68, 0.44, 0, 0.62);
    const carapace = new THREE.Mesh(makeExtrudedCentered(shellShape, 0.22, 0.06, 0.06), pal.armorDark);
    carapace.rotation.x = Math.PI / 2 + 0.06;
    carapace.position.set(0, 1.38, 0.16);
    carapace.castShadow = true;
    body.add(carapace);

    // Dorsal crimson-bronze central ridge & chevron trim plates
    const dorsalCrest = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 1.02), pal.trim);
    dorsalCrest.position.set(0, 1.54, 0.12);
    dorsalCrest.rotation.x = 0.05;
    dorsalCrest.castShadow = true;
    body.add(dorsalCrest);

    const dorsalGlowLine = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.08, 0.86), pal.glow);
    dorsalGlowLine.position.set(0, 1.63, 0.12);
    dorsalGlowLine.rotation.x = 0.05;
    body.add(dorsalGlowLine);

    // Velvety crimson collar ruff separating head & thorax
    const ruff = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.14, 3, 6), pal.fur);
    ruff.position.set(0, 1.18, 0.68);
    ruff.rotation.x = 0.35;
    ruff.scale.set(1.18, 0.88, 0.9);
    ruff.castShadow = true;
    body.add(ruff);

    // Lateral cheek chitin pauldrons + dorsal crown spines
    for (const side of [-1, 1] as const) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.28, 5, 3), pal.leather);
      cheek.scale.set(1.0, 0.72, 1.35);
      cheek.position.set(side * 0.62, 1.16, 0.42);
      cheek.rotation.y = side * -0.35;
      cheek.castShadow = true;
      body.add(cheek);

      const spine = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.52, 4), pal.trim);
      spine.position.set(side * 0.32, 1.62, 0.02);
      spine.rotation.set(-0.42, 0, -side * 0.38);
      spine.castShadow = true;
      body.add(spine);

      const rearSpine = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.42, 4), pal.glow);
      rearSpine.position.set(side * 0.24, 1.56, -0.28);
      rearSpine.rotation.set(-0.62, 0, -side * 0.3);
      body.add(rearSpine);
    }

    // Articulated narrow waist pedicel
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.46, 5), pal.leather);
    waist.rotation.x = Math.PI / 2;
    waist.position.set(0, 1.14, -0.44);
    body.add(waist);

    // Large sculpted widow abdomen with segmented chitin plates, vivid hourglass sigil & glowing venom sacs
    const abdPivot = new THREE.Group();
    abdPivot.position.set(0, 1.16, -0.48);

    const abdCore = new THREE.Mesh(new THREE.SphereGeometry(0.96, 5, 3), pal.armor);
    abdCore.scale.set(1.08, 0.86, 1.26);
    abdCore.position.set(0, 0.22, -0.88);
    abdCore.castShadow = true;
    abdPivot.add(abdCore);

    // 3 overlapping dark sculpted dorsal chitin armor bands
    const bandSpecs: [number, number, number, number, number][] = [
      [0.86, 0.72, -0.46, 0.46, 0.25],
      [1.04, 0.76, -0.88, 0.56, 0.08],
      [0.88, 0.68, -1.32, 0.46, -0.18],
    ];
    for (const [bw, bh, bz, by, rotX] of bandSpecs) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(bw * 0.84, 0.125, 3, 6, Math.PI * 1.12), pal.armorDark);
      band.position.set(0, by - 0.16, bz);
      band.rotation.set(rotX, 0, -Math.PI * 0.06);
      band.scale.set(1.02, bh / bw, 1.0);
      band.castShadow = true;
      abdPivot.add(band);

      const trimArc = new THREE.Mesh(new THREE.TorusGeometry(bw * 0.88, 0.036, 3, 6, Math.PI * 0.96), pal.trim);
      trimArc.position.set(0, by - 0.14, bz + 0.07);
      trimArc.rotation.set(rotX, 0, Math.PI * 0.02);
      trimArc.scale.set(1.02, bh / bw, 1.0);
      abdPivot.add(trimArc);
    }

    // Bold unmistakable crimson hourglass sigil on top of abdomen (high top-down visibility)
    const hgPlateShape = new THREE.Shape();
    hgPlateShape.moveTo(-0.34, 0.56);
    hgPlateShape.lineTo(0.34, 0.56);
    hgPlateShape.lineTo(0.11, 0.0);
    hgPlateShape.lineTo(0.42, -0.56);
    hgPlateShape.lineTo(-0.42, -0.56);
    hgPlateShape.lineTo(-0.11, 0.0);
    hgPlateShape.closePath();

    const hgFrame = new THREE.Mesh(makeExtrudedCentered(hgPlateShape, 0.06, 0.03, 0.03), pal.trim);
    hgFrame.rotation.x = Math.PI / 2 - 0.08;
    hgFrame.scale.set(1.16, 1.08, 1.0);
    hgFrame.position.set(0, 1.04, -0.88);
    abdPivot.add(hgFrame);

    const hgGlow = new THREE.Mesh(makeExtrudedCentered(hgPlateShape, 0.075, 0.015, 0.02), pal.glow);
    hgGlow.rotation.x = Math.PI / 2 - 0.08;
    hgGlow.position.set(0, 1.07, -0.88);
    abdPivot.add(hgGlow);

    // Glowing lateral venom sacs flanking the abdomen
    for (const side of [-1, 1] as const) {
      const sacFront = new THREE.Mesh(new THREE.SphereGeometry(0.28, 5, 3), pal.glow);
      sacFront.scale.set(0.68, 0.72, 1.15);
      sacFront.position.set(side * 0.92, 0.28, -0.66);
      abdPivot.add(sacFront);

      const sacRim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 3, 6), pal.fur);
      sacRim.position.set(side * 0.87, 0.28, -0.66);
      sacRim.rotation.y = Math.PI / 2;
      abdPivot.add(sacRim);

      const sacBack = new THREE.Mesh(new THREE.SphereGeometry(0.22, 5, 3), pal.glow);
      sacBack.scale.set(0.62, 0.65, 1.1);
      sacBack.position.set(side * 0.82, 0.2, -1.24);
      abdPivot.add(sacBack);
    }

    // Velvety crimson rear mantle crest & dual articulated spinnerets
    const rearTuft = new THREE.Mesh(new THREE.SphereGeometry(0.36, 5, 3), pal.fur);
    rearTuft.scale.set(1.25, 0.65, 0.72);
    rearTuft.position.set(0, 0.04, -1.96);
    abdPivot.add(rearTuft);

    for (const side of [-1, 1] as const) {
      const spinneretGeo = makeTaperedTube(
        [
          new THREE.Vector3(side * 0.2, -0.02, -1.96),
          new THREE.Vector3(side * 0.34, -0.08, -2.32),
          new THREE.Vector3(side * 0.24, -0.14, -2.62),
        ],
        0.13,
        0.045,
        8,
        7,
      );
      const spinneret = new THREE.Mesh(spinneretGeo, pal.trim);
      spinneret.castShadow = true;
      abdPivot.add(spinneret);

      const spinTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 5, 3), pal.glow);
      spinTip.position.set(side * 0.24, -0.14, -2.62);
      abdPivot.add(spinTip);
    }

    body.add(abdPivot);
    spiderAbdomen = abdPivot;

    // 8 thick, wide-spread, high-arched articulated legs (coxa, femur, glowing knee, blade tibia, claw tarsus)
    spiderLegs = [];
    const legAngles = [0.68, 0.22, -0.22, -0.72];
    const legZ = [0.58, 0.22, -0.16, -0.56];
    const legReach = [1.22, 1.08, 1.08, 1.28];
    const legHeight = [1.28, 1.18, 1.22, 1.38];

    legAngles.forEach((ang, i) => {
      ([-1, 1] as const).forEach((side) => {
        const reach = legReach[i];
        const kneeH = legHeight[i];
        const hip = new THREE.Group();
        hip.position.set(side * 0.58, 1.04, legZ[i]);
        hip.rotation.y = side * ang;
        hip.userData = { side, idx: i, baseYRot: side * ang };

        // Coxa armor socket
        const coxa = new THREE.Mesh(new THREE.SphereGeometry(0.16, 5, 3), pal.leather);
        coxa.scale.set(1.25, 0.9, 1.0);
        coxa.position.set(side * 0.14, 0.04, 0);
        hip.add(coxa);

        // Thick arched femur rising high above the carapace (reads cleanly from top-down!)
        const femurGeo = makeTaperedTube(
          [
            new THREE.Vector3(side * 0.1, 0.02, 0),
            new THREE.Vector3(side * 0.56 * reach, kneeH * 0.62, 0),
            new THREE.Vector3(side * 0.94 * reach, kneeH * 0.96, 0),
          ],
          0.14,
          0.105,
          10,
          7,
        );
        const femur = new THREE.Mesh(femurGeo, pal.armor);
        femur.castShadow = true;
        hip.add(femur);

        // Crimson chitin stripe along femur top
        const femurRidge = new THREE.Mesh(new THREE.BoxGeometry(0.58 * reach, 0.055, 0.06), pal.fur);
        femurRidge.position.set(side * 0.58 * reach, kneeH * 0.62, 0);
        femurRidge.rotation.z = side * 0.72;
        hip.add(femurRidge);

        // Bronze knee cap + glowing crimson joint orb + upward knee spike
        const knee = new THREE.Mesh(new THREE.SphereGeometry(0.135, 5, 3), pal.trim);
        knee.position.set(side * 0.96 * reach, kneeH * 0.96, 0);
        knee.castShadow = true;
        hip.add(knee);

        const kneeGlow = new THREE.Mesh(new THREE.SphereGeometry(0.075, 5, 3), pal.glow);
        kneeGlow.position.set(side * 1.01 * reach, kneeH * 0.99, 0.06);
        hip.add(kneeGlow);

        const kneeSpike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 4), pal.blade);
        kneeSpike.position.set(side * 0.96 * reach, kneeH * 0.96 + 0.18, 0);
        kneeSpike.rotation.z = -side * 0.28;
        hip.add(kneeSpike);

        // Curved blade tibia sweeping downward to the ground
        const tibiaGeo = makeTaperedTube(
          [
            new THREE.Vector3(side * 0.96 * reach, kneeH * 0.96, 0),
            new THREE.Vector3(side * 1.38 * reach, kneeH * 0.42, 0),
            new THREE.Vector3(side * 1.56 * reach, -0.58, 0),
            new THREE.Vector3(side * 1.44 * reach, -1.02, 0),
          ],
          0.115,
          0.036,
          12,
          7,
        );
        const tibia = new THREE.Mesh(tibiaGeo, pal.armorDark);
        tibia.castShadow = true;
        hip.add(tibia);

        // Bright claw band & gleaming crimson-edged tarsus tip
        const shinBand = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.026, 3, 6), pal.glow);
        shinBand.position.set(side * 1.38 * reach, kneeH * 0.38, 0);
        shinBand.rotation.x = Math.PI / 2 - 0.3;
        hip.add(shinBand);

        const clawTip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 4), pal.trim);
        clawTip.position.set(side * 1.44 * reach, -1.02, 0);
        clawTip.rotation.z = Math.PI - side * 0.25;
        hip.add(clawTip);

        body.add(hip);
        spiderLegs!.push(hip);
        if (i === 1 && side === -1) rearLeftLeg = hip;
        if (i === 1 && side === 1) rearRightLeg = hip;
      });
    });

    // Armored head cluster with brow crest, 8 glowing ruby eyes & curved pedipalps
    headPivot.position.set(0, 1.18, 0.94);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 5, 3), pal.armorDark);
    skull.scale.set(1.22, 0.84, 0.96);
    skull.castShadow = true;
    headPivot.add(skull);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.28), pal.trim);
    brow.position.set(0, 0.22, 0.22);
    brow.rotation.x = 0.25;
    brow.castShadow = true;
    headPivot.add(brow);

    const eyeCoords: [number, number, number, number][] = [
      [-0.14, 0.06, 0.37, 0.095],
      [0.14, 0.06, 0.37, 0.095],
      [-0.3, 0.11, 0.28, 0.065],
      [0.3, 0.11, 0.28, 0.065],
      [-0.09, 0.21, 0.34, 0.05],
      [0.09, 0.21, 0.34, 0.05],
      [-0.24, 0.23, 0.24, 0.04],
      [0.24, 0.23, 0.24, 0.04],
    ];
    for (const [ex, ey, ez, er] of eyeCoords) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(er, 5, 3), pal.glow);
      eye.position.set(ex, ey, ez);
      headPivot.add(eye);
    }

    // Articulated curved pedipalps flanking the face
    for (const side of [-1, 1] as const) {
      const palpGeo = makeTaperedTube(
        [
          new THREE.Vector3(side * 0.36, -0.02, 0.18),
          new THREE.Vector3(side * 0.56, 0.06, 0.52),
          new THREE.Vector3(side * 0.42, -0.1, 0.78),
        ],
        0.085,
        0.038,
        8,
        6,
      );
      const palp = new THREE.Mesh(palpGeo, pal.fur);
      palp.castShadow = true;
      headPivot.add(palp);
    }

    // Large curved serrated chelicerae fangs inside left/right arm pivots so attack snaps jaws
    leftArmPivot.position.set(-0.26, 1.0, 1.12);
    const lFangGeo = makeTaperedTube(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.08, -0.12, 0.34),
        new THREE.Vector3(0.08, -0.34, 0.54),
      ],
      0.115,
      0.028,
      9,
      7,
    );
    const lFang = new THREE.Mesh(lFangGeo, pal.trim);
    lFang.castShadow = true;
    leftArmPivot.add(lFang);
    const lFangTip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 4), pal.glow);
    lFangTip.position.set(0.09, -0.38, 0.56);
    lFangTip.rotation.x = Math.PI * 0.78;
    leftArmPivot.add(lFangTip);

    rightArmPivot.position.set(0.26, 1.0, 1.12);
    const rFangGeo = makeTaperedTube(
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.08, -0.12, 0.34),
        new THREE.Vector3(-0.08, -0.34, 0.54),
      ],
      0.115,
      0.028,
      9,
      7,
    );
    const rFang = new THREE.Mesh(rFangGeo, pal.trim);
    rFang.castShadow = true;
    rightArmPivot.add(rFang);
    const rFangTip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 4), pal.glow);
    rFangTip.position.set(-0.09, -0.38, 0.56);
    rFangTip.rotation.x = Math.PI * 0.78;
    rightArmPivot.add(rFangTip);

    // Floating crimson silk/venom crown halo above the hourglass abdomen
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 2.48, -1.24);
    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 3, 6), pal.glow);
    crownRing.rotation.x = Math.PI / 2;
    crownGroup.add(crownRing);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), k % 2 === 0 ? pal.glow : pal.trim);
      gem.position.set(Math.cos(a) * 0.32, 0.08, Math.sin(a) * 0.32);
      crownGroup.add(gem);
    }
    body.add(crownGroup);
    floatingCrystal = crownGroup;
  }
  // ============================================================================================
  // 14. FURION — Nature's Prophet (Branching Stag Antlers, Leaf Mantle, Flowing Beard, Scythe Staff)
  // ============================================================================================
  else if (classId === 'furion') {
    // Draped woodland druid skirt with layered leaf-hem over boots
    const skirtPts = [
      new THREE.Vector2(0.68, 0.24),
      new THREE.Vector2(0.56, 0.6),
      new THREE.Vector2(0.38, 1.0),
    ];
    const robeSkirt = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 5), pal.cloth);
    robeSkirt.castShadow = true;
    body.add(robeSkirt);

    const hemRing = new THREE.Mesh(new THREE.TorusGeometry(0.67, 0.042, 3, 6), pal.trim);
    hemRing.rotation.x = Math.PI / 2;
    hemRing.position.y = 0.25;
    body.add(hemRing);

    // Sculpted athletic druidic torso with bark cuirass harness
    buildSculptedTorso(body, pal, 0.5, 0.34, 0.4, 0.94, 1.04, pal.cloth);
    const chestBark = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.44, 0.24), pal.armor);
    chestBark.position.set(0, 1.62, 0.24);
    chestBark.castShadow = true;
    const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), pal.glow);
    chestGem.position.set(0, 1.66, 0.38);
    const vineStrapL = new THREE.Mesh(
      makeTaperedTube(
        [
          new THREE.Vector3(-0.38, 1.94, 0.14),
          new THREE.Vector3(-0.18, 1.54, 0.36),
          new THREE.Vector3(0.06, 1.06, 0.34),
        ],
        0.055,
        0.04,
        10,
        6,
      ),
      pal.fur,
    );
    const vineStrapR = vineStrapL.clone();
    vineStrapR.scale.x = -1;
    body.add(chestBark, chestGem, vineStrapL, vineStrapR);

    // Carved bark belt + front emerald tabard + leaf hip tassets
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.18, 5), pal.leather);
    belt.position.set(0, 0.98, 0);
    const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), pal.trim);
    buckle.position.set(0, 0.98, 0.4);
    const tabardShape = new THREE.Shape();
    tabardShape.moveTo(-0.18, 0);
    tabardShape.lineTo(0.18, 0);
    tabardShape.lineTo(0.24, -0.58);
    tabardShape.lineTo(0, -0.78);
    tabardShape.lineTo(-0.24, -0.58);
    tabardShape.closePath();
    const tabard = new THREE.Mesh(makeExtrudedCentered(tabardShape, 0.05, 0.015, 0.015), pal.fur);
    tabard.position.set(0, 0.94, 0.38);
    tabard.rotation.x = -0.1;
    tabard.castShadow = true;
    body.add(belt, buckle, tabard);
    addHipTassets(body, pal, 0.94, 0.44, 0.46);

    // Multi-layered leaf-blade shoulder pauldrons & verdant collar mantle
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.quadraticCurveTo(0.22, 0.18, 0.26, 0.56);
    leafShape.quadraticCurveTo(0.14, 0.88, 0, 1.02);
    leafShape.quadraticCurveTo(-0.14, 0.88, -0.26, 0.56);
    leafShape.quadraticCurveTo(-0.22, 0.18, 0, 0);
    const leafGeo = makeExtrudedCentered(leafShape, 0.05, 0.015, 0.015);
    const leafCollar = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.11, 3, 6), pal.fur);
    leafCollar.rotation.x = Math.PI / 2;
    leafCollar.position.set(0, 1.94, -0.02);
    body.add(leafCollar);

    [-1, 1].forEach((side) => {
      const shOuter = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 5, 3, 0, Math.PI * 2, 0, Math.PI * 0.62),
        pal.armor,
      );
      shOuter.position.set(side * 0.6, 1.88, 0);
      shOuter.rotation.z = -side * 0.32;
      shOuter.castShadow = true;
      const leaf1 = new THREE.Mesh(leafGeo, pal.fur);
      leaf1.scale.set(0.95, 0.62, 1);
      leaf1.position.set(side * 0.48, 1.92, -0.08);
      leaf1.rotation.z = -side * 1.1;
      leaf1.rotation.y = -side * 0.28;
      leaf1.castShadow = true;
      const leaf2 = new THREE.Mesh(leafGeo, pal.glow);
      leaf2.scale.set(0.55, 0.48, 0.7);
      leaf2.position.set(side * 0.42, 1.98, -0.22);
      leaf2.rotation.z = -side * 0.52;
      leaf2.rotation.x = -0.35;
      body.add(shOuter, leaf1, leaf2);
    });

    // Sculpted Notched Leaf Cape + 3 upper fern crest fronds
    cape = makeSculptedCape(1.0, 1.38, 1.48, 0.34, pal.cloth, pal.trim);
    cape.position.set(0, 1.96, -0.32);
    for (let f = -1; f <= 1; f++) {
      const frond = new THREE.Mesh(leafGeo, f === 0 ? pal.glow : pal.fur);
      frond.scale.set(0.58, 0.72, 0.8);
      frond.position.set(f * 0.24, 0.08, -0.04);
      frond.rotation.z = -f * 0.38;
      frond.rotation.x = -0.45;
      cape.add(frond);
    }
    body.add(cape);

    // Sculpted Druid Head: stern brow, glowing emerald eyes, lush 3-lock beard & branching stag antlers
    headPivot.position.set(0, 2.04, 0.02);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.29, 5, 3), pal.skin);
    face.scale.set(0.96, 1.06, 1.0);
    face.position.y = 0.24;
    face.castShadow = true;
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.16), pal.fur);
    brow.position.set(0, 0.34, 0.22);
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.075, 0.09), pal.glow);
    eyes.position.set(0, 0.26, 0.26);
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.042, 3, 6), pal.trim);
    circlet.rotation.x = Math.PI / 2;
    circlet.position.set(0, 0.42, 0.02);
    const crestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), pal.glow);
    crestGem.position.set(0, 0.44, 0.3);
    // Iconic thick bushy beard (central cascading lock + 2 side curls + mustache)
    const mainBeard = new THREE.Mesh(
      makeTaperedTube(
        [
          new THREE.Vector3(0, 0.12, 0.22),
          new THREE.Vector3(0, -0.18, 0.34),
          new THREE.Vector3(0, -0.56, 0.38),
          new THREE.Vector3(0, -0.82, 0.32),
        ],
        0.19,
        0.04,
        12,
        8,
      ),
      pal.fur,
    );
    mainBeard.castShadow = true;
    const beardRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.028, 3, 6), pal.trim);
    beardRing.rotation.x = Math.PI / 2;
    beardRing.position.set(0, -0.52, 0.38);
    headPivot.add(face, brow, eyes, circlet, crestGem, mainBeard, beardRing);

    [-1, 1].forEach((side) => {
      const sideBeard = new THREE.Mesh(
        makeTaperedTube(
          [
            new THREE.Vector3(side * 0.14, 0.12, 0.2),
            new THREE.Vector3(side * 0.2, -0.12, 0.3),
            new THREE.Vector3(side * 0.16, -0.4, 0.26),
          ],
          0.11,
          0.03,
          9,
          7,
        ),
        pal.fur,
      );
      const mustache = new THREE.Mesh(
        makeTaperedTube(
          [
            new THREE.Vector3(0, 0.16, 0.29),
            new THREE.Vector3(side * 0.18, 0.12, 0.3),
            new THREE.Vector3(side * 0.26, -0.02, 0.22),
          ],
          0.06,
          0.02,
          7,
          6,
        ),
        pal.trim,
      );
      headPivot.add(sideBeard, mustache);

      // Monumental branching stag antlers with hanging glowing buds
      const beam = new THREE.Mesh(
        makeTaperedTube(
          [
            new THREE.Vector3(side * 0.18, 0.44, 0.02),
            new THREE.Vector3(side * 0.42, 0.66, -0.04),
            new THREE.Vector3(side * 0.68, 0.94, 0.02),
            new THREE.Vector3(side * 0.78, 1.32, 0.12),
          ],
          0.085,
          0.024,
          12,
          7,
        ),
        pal.armor,
      );
      beam.castShadow = true;
      const tine1 = new THREE.Mesh(
        makeTaperedTube(
          [new THREE.Vector3(side * 0.4, 0.66, -0.02), new THREE.Vector3(side * 0.56, 0.78, 0.28)],
          0.055,
          0.018,
          6,
          6,
        ),
        pal.armor,
      );
      const tine2 = new THREE.Mesh(
        makeTaperedTube(
          [new THREE.Vector3(side * 0.62, 0.92, 0.0), new THREE.Vector3(side * 0.44, 1.24, -0.08)],
          0.05,
          0.016,
          6,
          6,
        ),
        pal.armor,
      );
      const tine3 = new THREE.Mesh(
        makeTaperedTube(
          [new THREE.Vector3(side * 0.72, 1.12, 0.08), new THREE.Vector3(side * 0.98, 1.18, -0.1)],
          0.042,
          0.015,
          6,
          6,
        ),
        pal.armor,
      );
      const bud = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), pal.glow);
      bud.position.set(side * 0.78, 1.32, 0.12);
      const leafCrown = new THREE.Mesh(leafGeo, pal.fur);
      leafCrown.scale.set(0.32, 0.28, 0.5);
      leafCrown.position.set(side * 0.5, 0.88, 0.02);
      leafCrown.rotation.z = -side * 0.4;
      headPivot.add(beam, tine1, tine2, tine3, bud, leafCrown);
    });

    // Both sculpted muscular arms with bark bracers & glowing emerald rune wrist cuffs
    buildSculptedArm(leftArmPivot, pal, -0.58, 1.82, 0.94, 0.68, true);
    buildSculptedArm(rightArmPivot, pal, 0.58, 1.82, 0.94, 0.68, true);
    const lGlowOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), pal.glow);
    lGlowOrb.position.set(0, -0.58, 0.34);
    leftArmPivot.add(lGlowOrb);

    // Signature Gnarled Nature Scythe-Staff with Golden Leaf Halo & Spinning Emerald Core
    weaponPivot.position.set(0.12, -0.34, 0.26);
    const staffShaft = new THREE.Mesh(
      makeTaperedTube(
        [
          new THREE.Vector3(0, -1.08, 0.02),
          new THREE.Vector3(0.05, -0.18, 0.08),
          new THREE.Vector3(-0.06, 0.72, 0.1),
          new THREE.Vector3(0.08, 1.34, 0.12),
          new THREE.Vector3(0.36, 1.72, 0.14),
        ],
        0.072,
        0.05,
        16,
        7,
      ),
      pal.armor,
    );
    staffShaft.castShadow = true;
    const fork = new THREE.Mesh(
      makeTaperedTube(
        [
          new THREE.Vector3(0.08, 1.32, 0.12),
          new THREE.Vector3(-0.22, 1.56, 0.14),
          new THREE.Vector3(-0.18, 1.94, 0.14),
        ],
        0.055,
        0.022,
        10,
        6,
      ),
      pal.armor,
    );
    const scytheShape = new THREE.Shape();
    scytheShape.moveTo(0, 0);
    scytheShape.quadraticCurveTo(0.42, 0.16, 0.62, -0.28);
    scytheShape.quadraticCurveTo(0.28, -0.02, 0, -0.16);
    scytheShape.closePath();
    const scytheBlade = new THREE.Mesh(makeExtrudedCentered(scytheShape, 0.045, 0.012, 0.012), pal.glow);
    scytheBlade.position.set(0.3, 1.72, 0.14);
    scytheBlade.rotation.z = 0.22;

    const haloGrp = new THREE.Group();
    haloGrp.position.set(0.06, 1.78, 0.14);
    const hRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.036, 3, 6), pal.trim);
    const hRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 3, 6), pal.glow);
    hRing2.rotation.y = Math.PI / 2;
    haloGrp.add(hRing, hRing2);
    const staffOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), pal.glow);
    staffOrb.position.set(0.06, 1.78, 0.14);
    weaponPivot.add(staffShaft, fork, scytheBlade, haloGrp, staffOrb);
    floatingHalo = haloGrp;
    floatingCrystal = staffOrb;
  }
  // ============================================================================================
  // 15. STORM SPIRIT — Raijin Thunderkeg (Conical Kasa Hat, Silk Martial Robe, Taiko Thunder Ring)
  // ============================================================================================
  else if (classId === 'storm_spirit') {
    // Billowing silk hakama lower skirt with lightning trim hem
    const skirtPts = [
      new THREE.Vector2(0.76, 0.16),
      new THREE.Vector2(0.62, 0.56),
      new THREE.Vector2(0.46, 0.98),
    ];
    const hakama = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 5), pal.armor);
    hakama.castShadow = true;
    body.add(hakama);
    const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 3, 6), pal.trim);
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.position.y = 0.17;
    body.add(hemTrim);

    // Classic jovial barrel-chested martial-arts torso with silk tunic
    buildSculptedTorso(body, pal, 0.56, 0.5, 0.48, 0.92, 1.06, pal.cloth);
    const chestLapelL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.88, 0.16), pal.trim);
    chestLapelL.position.set(-0.14, 1.5, 0.36);
    chestLapelL.rotation.z = -0.34;
    const chestLapelR = chestLapelL.clone();
    chestLapelR.position.x = 0.14;
    chestLapelR.rotation.z = 0.34;
    const coreMedal = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), pal.glow);
    coreMedal.position.set(0, 1.56, 0.45);
    body.add(chestLapelL, chestLapelR, coreMedal);

    // Thick braided golden belly sash + flowing waist apron panel
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.56, 0.24, 5), pal.trim);
    sash.position.set(0, 1.0, 0);
    const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), pal.glow);
    buckle.scale.set(1.1, 1.0, 0.65);
    buckle.position.set(0, 1.0, 0.52);
    const sashKnotL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.08), pal.cloth);
    sashKnotL.position.set(-0.24, 0.64, 0.46);
    sashKnotL.rotation.z = 0.2;
    const sashKnotR = sashKnotL.clone();
    sashKnotR.position.x = 0.24;
    sashKnotR.rotation.z = -0.2;
    body.add(sash, buckle, sashKnotL, sashKnotR);
    addHipTassets(body, pal, 0.94, 0.52, 0.48);

    // Plush cloud collar mantle & curved gold-trimmed storm pauldrons
    const cloudCollar = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.13, 3, 6), pal.fur);
    cloudCollar.rotation.x = Math.PI / 2;
    cloudCollar.position.set(0, 1.94, -0.02);
    body.add(cloudCollar);
    [-1, 1].forEach((side) => {
      const sh = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 5, 3, 0, Math.PI * 2, 0, Math.PI * 0.62),
        pal.armor,
      );
      sh.position.set(side * 0.66, 1.84, 0);
      sh.rotation.z = -side * 0.26;
      sh.castShadow = true;
      const shRim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 3, 6), pal.trim);
      shRim.rotation.x = Math.PI / 2;
      shRim.rotation.y = side * 0.26;
      shRim.position.set(side * 0.66, 1.82, 0);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.36, 4), pal.glow);
      horn.position.set(side * 0.78, 2.08, -0.04);
      horn.rotation.z = -side * 0.56;
      body.add(sh, shRim, horn);
    });

    // Sculpted split silk scarf-cape
    cape = makeSculptedCape(0.96, 1.32, 1.36, 0.36, pal.armor, pal.trim);
    cape.position.set(0, 1.92, -0.36);
    body.add(cape);

    // Swirling lightning floor vortex beneath floating feet
    const sigil = new THREE.Mesh(
      new THREE.RingGeometry(0.76, 1.0, 12),
      new THREE.MeshBasicMaterial({
        color: pal.glowColor,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    sigil.rotation.x = -Math.PI / 2;
    sigil.position.y = 0.14;
    root.add(sigil);
    floatingSigil = sigil;

    // Iconic Head: warm face, glowing electric eyes, thick curled Raijin mustache & wide curved Kasa Hat (zero clipping!)
    headPivot.position.set(0, 2.02, 0.02);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.255, 5, 3), pal.skin);
    face.scale.set(1.04, 0.96, 1.0);
    face.position.y = 0.16;
    face.castShadow = true;
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.068, 0.085), pal.glow);
    eyes.position.set(0, 0.19, 0.22);
    const goatee = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.26, 4), pal.armorDark);
    goatee.rotation.x = Math.PI;
    goatee.position.set(0, -0.09, 0.24);
    [-1, 1].forEach((side) => {
      const stache = new THREE.Mesh(
        makeTaperedTube(
          [
            new THREE.Vector3(0, 0.09, 0.26),
            new THREE.Vector3(side * 0.17, 0.07, 0.26),
            new THREE.Vector3(side * 0.28, 0.14, 0.17),
          ],
          0.05,
          0.016,
          8,
          6,
        ),
        pal.armorDark,
      );
      headPivot.add(stache);
    });
    // Sculpted sweeping curved bamboo-silk Kasa conical hat via LatheGeometry with closed inner cap
    const hatPts = [
      new THREE.Vector2(0.006, 0.92),
      new THREE.Vector2(0.18, 0.79),
      new THREE.Vector2(0.44, 0.62),
      new THREE.Vector2(0.72, 0.45),
      new THREE.Vector2(0.92, 0.34),
      new THREE.Vector2(0.86, 0.28),
      new THREE.Vector2(0.46, 0.41),
      new THREE.Vector2(0.006, 0.43),
    ];
    const kasaHat = new THREE.Mesh(new THREE.LatheGeometry(hatPts, 5), pal.armorDark);
    kasaHat.castShadow = true;
    const hatGoldBand = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.04, 3, 6), pal.trim);
    hatGoldBand.rotation.x = Math.PI / 2;
    hatGoldBand.position.y = 0.56;
    const hatGlowRim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.034, 3, 6), pal.glow);
    hatGlowRim.rotation.x = Math.PI / 2;
    hatGlowRim.position.y = 0.33;
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), pal.trim);
    finial.position.y = 0.95;
    // Twin wind ribbons trailing from hat
    [-1, 1].forEach((side) => {
      const rib = new THREE.Mesh(
        makeTaperedTube(
          [
            new THREE.Vector3(side * 0.22, 0.44, -0.34),
            new THREE.Vector3(side * 0.34, 0.24, -0.68),
            new THREE.Vector3(side * 0.26, -0.02, -0.92),
          ],
          0.055,
          0.02,
          8,
          5,
        ),
        pal.glow,
      );
      headPivot.add(rib);
    });
    headPivot.add(face, eyes, goatee, kasaHat, hatGoldBand, hatGlowRim, finial);

    // Sculpted martial-arts arms with flush crackling gauntlet cuffs (no floating spheres!)
    buildSculptedArm(leftArmPivot, pal, -0.64, 1.8, 1.0, 0.68);
    buildSculptedArm(rightArmPivot, pal, 0.64, 1.8, 1.0, 0.68);
    const lCuff = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.034, 3, 6), pal.glow);
    lCuff.rotation.x = Math.PI / 2;
    lCuff.position.set(0, -0.5, 0.02);
    leftArmPivot.add(lCuff);
    const rCuff = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.034, 3, 6), pal.glow);
    rCuff.rotation.x = Math.PI / 2;
    rCuff.position.set(0, -0.5, 0.02);
    weaponPivot.add(rCuff);

    // Iconic Raijin Thunder-Drum Halo Ring with 6 golden drums & lightning spikes
    const halo = new THREE.Group();
    halo.position.set(0, 1.86, -0.54);
    const hRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.055, 3, 6), pal.trim);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.028, 3, 6), pal.glow);
    halo.add(hRing, innerRing);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 5), pal.fur);
      drum.rotation.x = Math.PI / 2;
      drum.position.set(Math.cos(a) * 0.76, Math.sin(a) * 0.76, 0);
      const drumRim = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.026, 3, 6), pal.trim);
      drumRim.position.set(Math.cos(a) * 0.76, Math.sin(a) * 0.76, 0.05);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 4), pal.glow);
      spike.position.set(Math.cos(a) * 0.96, Math.sin(a) * 0.96, 0);
      spike.rotation.z = a - Math.PI / 2;
      halo.add(drum, drumRim, spike);
    }
    body.add(halo);
    floatingHalo = halo;
  }
  // ============================================================================================
  // 16. EMBER SPIRIT — Xin, Flame Monk (V-Taper Armor, Flame Mane, Dual Curved Fire Dao, Beads)
  // ============================================================================================
  else if (classId === 'ember_spirit') {
    // Sleek athletic V-taper armored martial-arts torso
    buildSculptedTorso(body, pal, 0.54, 0.31, 0.39, 0.94, 1.04, pal.armor);
    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.24), pal.armorDark);
    chestPlate.position.set(0, 1.66, 0.26);
    chestPlate.castShadow = true;
    const chestTrim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.26), pal.trim);
    chestTrim.position.set(0, 1.88, 0.26);
    const furnaceCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), pal.glow);
    furnaceCore.position.set(0, 1.64, 0.4);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.085, 3, 6), pal.trim);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.98, 0.02);
    body.add(chestPlate, chestTrim, furnaceCore, collar);

    // Wide crimson silk sash + knotted front tabard + armored hip tassets
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.22, 5), pal.cloth);
    sash.position.set(0, 0.98, 0);
    const sashBand = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.045, 3, 6), pal.trim);
    sashBand.rotation.x = Math.PI / 2;
    sashBand.position.set(0, 1.0, 0);
    const frontShape = new THREE.Shape();
    frontShape.moveTo(-0.18, 0);
    frontShape.lineTo(0.18, 0);
    frontShape.lineTo(0.24, -0.68);
    frontShape.lineTo(0.08, -0.86);
    frontShape.lineTo(-0.08, -0.78);
    frontShape.lineTo(-0.22, -0.64);
    frontShape.closePath();
    const frontTabard = new THREE.Mesh(makeExtrudedCentered(frontShape, 0.05, 0.015, 0.015), pal.cloth);
    frontTabard.position.set(0, 0.94, 0.36);
    frontTabard.rotation.x = -0.1;
    frontTabard.castShadow = true;
    const tabardRim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.08), pal.trim);
    tabardRim.position.set(0, -0.62, 0.02);
    frontTabard.add(tabardRim);
    body.add(sash, sashBand, frontTabard);
    addHipTassets(body, pal, 0.95, 0.44, 0.5);

    // Swept crescent samurai flame pauldrons
    const hornBladeGeo = makeWingBladeGeo(0.76, 0.34);
    [-1, 1].forEach((side) => {
      const pOuter = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 5, 3, 0, Math.PI * 2, 0, Math.PI * 0.62),
        pal.armorDark,
      );
      pOuter.position.set(side * 0.64, 1.88, 0);
      pOuter.rotation.z = -side * 0.34;
      pOuter.castShadow = true;
      const pTrim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.042, 3, 6), pal.trim);
      pTrim.rotation.x = Math.PI / 2;
      pTrim.rotation.y = side * 0.34;
      pTrim.position.set(side * 0.64, 1.86, 0);
      const flare = new THREE.Mesh(hornBladeGeo, pal.glow);
      flare.scale.set(side * 0.68, 0.65, 1);
      flare.position.set(side * 0.48, 1.94, -0.18);
      flare.rotation.z = -side * 0.36;
      flare.rotation.x = -0.28;
      body.add(pOuter, pTrim, flare);
    });

    // Twin-tail fiery monastic scarf-cape
    cape = makeSculptedCape(0.92, 1.24, 1.48, 0.42, pal.cloth, pal.trim);
    cape.position.set(0, 1.96, -0.34);
    body.add(cape);

    // Iconic Head: bronze face, Oni jaw mask, golden phoenix circlet, flame beard & blazing sweeping mane!
    headPivot.position.set(0, 2.04, 0.04);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.28, 5, 3), pal.skin);
    face.scale.set(0.96, 1.05, 1.0);
    face.position.y = 0.24;
    face.castShadow = true;
    const jawMask = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.24), pal.armorDark);
    jawMask.position.set(0, 0.12, 0.16);
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.1), pal.fur);
    eyes.position.set(0, 0.28, 0.25);
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.042, 3, 6), pal.trim);
    circlet.rotation.x = Math.PI / 2;
    circlet.position.set(0, 0.4, 0.02);
    const flameBeard = new THREE.Mesh(
      makeTaperedTube(
        [
          new THREE.Vector3(0, 0.08, 0.26),
          new THREE.Vector3(0, -0.18, 0.34),
          new THREE.Vector3(0, -0.44, 0.3),
        ],
        0.1,
        0.024,
        8,
        6,
      ),
      pal.glow,
    );
    // Sweeping 3-lock blazing flame mane shooting up & back
    const maneCenter = new THREE.Mesh(
      makeTaperedTube(
        [
          new THREE.Vector3(0, 0.44, 0.04),
          new THREE.Vector3(0, 0.82, -0.06),
          new THREE.Vector3(0, 1.06, -0.34),
          new THREE.Vector3(0, 0.94, -0.58),
        ],
        0.2,
        0.032,
        12,
        7,
      ),
      pal.glow,
    );
    maneCenter.castShadow = true;
    const maneTip = new THREE.Mesh(
      makeTaperedTube(
        [
          new THREE.Vector3(0, 0.56, 0.08),
          new THREE.Vector3(0, 0.86, 0.02),
          new THREE.Vector3(0, 1.02, -0.18),
        ],
        0.11,
        0.025,
        8,
        6,
      ),
      pal.fur,
    );
    headPivot.add(face, jawMask, eyes, circlet, flameBeard, maneCenter, maneTip);
    [-1, 1].forEach((side) => {
      const sideFlame = new THREE.Mesh(
        makeTaperedTube(
          [
            new THREE.Vector3(side * 0.22, 0.42, 0.06),
            new THREE.Vector3(side * 0.42, 0.68, -0.06),
            new THREE.Vector3(side * 0.5, 0.92, -0.26),
          ],
          0.08,
          0.018,
          9,
          6,
        ),
        pal.trim,
      );
      headPivot.add(sideFlame);
    });

    // Both sculpted athletic martial-arts arms
    buildSculptedArm(leftArmPivot, pal, -0.58, 1.82, 0.98, 0.68);
    buildSculptedArm(rightArmPivot, pal, 0.58, 1.82, 0.98, 0.68);

    // Iconic Dual Curved Ember Dao Blades (dark forged spine + blazing glowing cutting edge!)
    const daoShape = new THREE.Shape();
    daoShape.moveTo(-0.07, 0);
    daoShape.lineTo(0.08, 0);
    daoShape.quadraticCurveTo(0.18, 0.72, 0.28, 1.28);
    daoShape.quadraticCurveTo(0.14, 1.62, -0.04, 1.72);
    daoShape.quadraticCurveTo(-0.06, 1.0, -0.07, 0);
    const daoEdgeShape = new THREE.Shape();
    daoEdgeShape.moveTo(0.08, 0.06);
    daoEdgeShape.quadraticCurveTo(0.24, 0.72, 0.34, 1.3);
    daoEdgeShape.quadraticCurveTo(0.16, 1.68, -0.04, 1.76);
    daoEdgeShape.quadraticCurveTo(0.12, 1.56, 0.24, 1.24);
    daoEdgeShape.quadraticCurveTo(0.14, 0.72, 0.06, 0.06);
    const daoSpineGeo = makeExtrudedCentered(daoShape, 0.045, 0.012, 0.012);
    const daoEdgeGeo = makeExtrudedCentered(daoEdgeShape, 0.032, 0.008, 0.008);

    const makeEmberDao = () => {
      const g = new THREE.Group();
      const pommel = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 3, 6), pal.trim);
      pommel.position.y = -0.34;
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.42, 5), pal.leather);
      hilt.position.y = -0.14;
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.14), pal.trim);
      guard.position.y = 0.04;
      const spine = new THREE.Mesh(daoSpineGeo, pal.armorDark);
      spine.position.y = 0.08;
      spine.castShadow = true;
      const edge = new THREE.Mesh(daoEdgeGeo, pal.glow);
      edge.position.y = 0.08;
      const tipSpark = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), pal.fur);
      tipSpark.position.set(0.22, 1.48, 0);
      g.add(pommel, hilt, guard, spine, edge, tipSpark);
      return g;
    };
    weaponPivot.position.set(0.06, -0.52, 0.22);
    const rDao = makeEmberDao();
    rDao.rotation.x = Math.PI * 0.42;
    rDao.rotation.z = -0.12;
    weaponPivot.add(rDao);

    const lDao = makeEmberDao();
    lDao.position.set(-0.06, -0.54, 0.2);
    lDao.rotation.x = Math.PI * 0.44;
    lDao.rotation.z = 0.16;
    lDao.scale.x = -1;
    leftArmPivot.add(lDao);

    // Ornate floating prayer-bead halo behind back (linked golden hoop + 9 blazing beads)
    const beads = new THREE.Group();
    beads.position.set(0, 1.82, -0.5);
    const beadHoop = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.032, 3, 6), pal.trim);
    beads.add(beadHoop);
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(k % 3 === 0 ? 0.12 : 0.09, 5, 3),
        k % 2 === 0 ? pal.glow : pal.fur,
      );
      bead.position.set(Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0);
      beads.add(bead);
    }
    body.add(beads);
    floatingHalo = beads;
  }
  else if (classId === 'shadow_fiend') {
    // Floating demonic lower vortex (no legs — iconic hovering shadow tendrils)
    const lowerCore = new THREE.Mesh(
      new THREE.ConeGeometry(0.56, 1.38, 4, 1, false),
      pal.armorDark,
    );
    lowerCore.rotation.x = Math.PI;
    lowerCore.position.set(0, 0.86, -0.04);
    lowerCore.castShadow = true;
    body.add(lowerCore);

    const lowerGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.04, 3, 6),
      pal.glow,
    );
    lowerGlowRing.rotation.x = Math.PI / 2;
    lowerGlowRing.position.set(0, 0.92, 0);
    body.add(lowerGlowRing);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sx = Math.cos(a);
      const sz = Math.sin(a);
      const wisp = new THREE.Mesh(
        makeTaperedTube(
          [
            new THREE.Vector3(sx * 0.34, 1.15, sz * 0.28),
            new THREE.Vector3(sx * 0.56, 0.68, sz * 0.42 - 0.08),
            new THREE.Vector3(sx * 0.38, 0.22, sz * 0.3 - 0.22),
          ],
          0.11,
          0.02,
          8,
          5,
        ),
        i % 2 === 0 ? pal.cloth : pal.armorDark,
      );
      wisp.castShadow = true;
      body.add(wisp);
    }

    // Muscular obsidian chest & glowing crimson soul furnace ribs
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.36, 1.06, 5),
      pal.armor,
    );
    torso.scale.set(1.16, 1.0, 0.78);
    torso.position.set(0, 1.66, 0);
    torso.castShadow = true;
    body.add(torso);

    const chestCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.27, 0),
      pal.glow,
    );
    chestCore.scale.set(1.0, 1.28, 0.55);
    chestCore.position.set(0, 1.72, 0.38);
    body.add(chestCore);

    const coreSpark = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      pal.fur,
    );
    coreSpark.position.set(0, 1.72, 0.48);
    body.add(coreSpark);

    // Ribbed crimson cage bars framing the furnace
    [-1, 1].forEach((side) => {
      for (let r = 0; r < 3; r++) {
        const rib = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.055, 0.14),
          pal.trim,
        );
        rib.position.set(side * 0.26, 1.5 + r * 0.2, 0.36);
        rib.rotation.z = side * (0.28 - r * 0.06);
        rib.rotation.y = -side * 0.28;
        body.add(rib);
      }
    });

    // Jagged obsidian shoulder spikes & shadow mantle
    const wingBladeShape = new THREE.Shape();
    wingBladeShape.moveTo(0, 0);
    wingBladeShape.quadraticCurveTo(0.42, 0.48, 0.88, 0.82);
    wingBladeShape.quadraticCurveTo(0.54, 0.24, 0.62, -0.35);
    wingBladeShape.quadraticCurveTo(0.26, -0.18, 0, -0.36);
    const wingBladeGeo = makeExtrudedCentered(wingBladeShape, 0.065, 0.014, 0.014);

    [-1, 1].forEach((side) => {
      const pauldron = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 5, 3),
        pal.armorDark,
      );
      pauldron.scale.set(1.18, 0.82, 0.96);
      pauldron.position.set(side * 0.72, 2.02, -0.02);
      pauldron.castShadow = true;
      const pSpike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 4), pal.trim);
      pSpike.position.set(side * 0.92, 2.28, -0.06);
      pSpike.rotation.z = -side * 0.72;
      const wing = new THREE.Mesh(wingBladeGeo, pal.cloth);
      wing.scale.set(side * 1.15, 1.05, 1.0);
      wing.position.set(side * 0.46, 1.98, -0.32);
      wing.rotation.y = side * 0.48;
      wing.rotation.x = -0.18;
      wing.castShadow = true;
      const wingEdge = new THREE.Mesh(wingBladeGeo, pal.glow);
      wingEdge.scale.set(side * 0.88, 0.82, 0.7);
      wingEdge.position.set(side * 0.52, 2.02, -0.28);
      wingEdge.rotation.y = side * 0.48;
      wingEdge.rotation.x = -0.18;
      body.add(pauldron, pSpike, wing, wingEdge);
    });

    // Tattered shadow cape behind
    cape = makeSculptedCape(1.06, 1.48, 1.56, 0.46, pal.armorDark, pal.trim);
    cape.position.set(0, 2.06, -0.38);
    body.add(cape);

    // Iconic Horned Demon Head with glowing crimson eyes & collar spikes
    headPivot.position.set(0, 2.2, 0.06);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.3, 5, 3), pal.skin);
    skull.scale.set(0.92, 1.14, 1.04);
    skull.position.y = 0.24;
    skull.castShadow = true;
    const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 4), pal.armorDark);
    jaw.rotation.x = Math.PI;
    jaw.position.set(0, 0.04, 0.16);
    const eyeGlowL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.08), pal.fur);
    eyeGlowL.position.set(-0.11, 0.29, 0.26);
    eyeGlowL.rotation.z = -0.22;
    const eyeGlowR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.08), pal.fur);
    eyeGlowR.position.set(0.11, 0.29, 0.26);
    eyeGlowR.rotation.z = 0.22;
    const mouthGlow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.08), pal.glow);
    mouthGlow.position.set(0, 0.14, 0.24);
    headPivot.add(skull, jaw, eyeGlowL, eyeGlowR, mouthGlow);

    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(
        makeTaperedTube(
          [
            new THREE.Vector3(side * 0.2, 0.42, 0.02),
            new THREE.Vector3(side * 0.44, 0.66, -0.06),
            new THREE.Vector3(side * 0.56, 0.96, -0.22),
            new THREE.Vector3(side * 0.42, 1.14, -0.34),
          ],
          0.095,
          0.018,
          10,
          6,
        ),
        pal.armorDark,
      );
      horn.castShadow = true;
      const hornTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), pal.glow);
      hornTip.position.set(side * 0.42, 1.14, -0.34);
      headPivot.add(horn, hornTip);
    });

    // Long clawed shadow arms with blazing crimson claws
    const addShadowArm = (pivot: THREE.Group, side: number) => {
      pivot.position.set(side * 0.72, 1.92, 0.04);
      const upper = new THREE.Mesh(
        makeTaperedTube(
          [
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(side * 0.22, -0.44, 0.12),
            new THREE.Vector3(side * 0.16, -0.82, 0.42),
          ],
          0.14,
          0.09,
          8,
          6,
        ),
        pal.armorDark,
      );
      upper.castShadow = true;
      const bracer = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 3, 6), pal.trim);
      bracer.position.set(side * 0.17, -0.72, 0.34);
      bracer.rotation.x = Math.PI * 0.35;
      pivot.add(upper, bracer);

      for (let c = -1; c <= 1; c++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.34, 4), pal.glow);
        claw.position.set(side * 0.16 + c * 0.08, -0.88, 0.62);
        claw.rotation.x = Math.PI * 0.46;
        claw.rotation.z = -c * 0.18;
        pivot.add(claw);
      }
    };
    addShadowArm(leftArmPivot, -1);
    addShadowArm(rightArmPivot, 1);

    // Orbiting Necromastery soul embers behind shoulders
    const soulRing = new THREE.Group();
    soulRing.position.set(0, 1.95, -0.35);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(k % 2 === 0 ? 0.11 : 0.085, 0),
        k % 2 === 0 ? pal.glow : pal.fur,
      );
      orb.position.set(Math.cos(a) * 0.88, Math.sin(a) * 0.42 + 0.12, Math.sin(a) * 0.25);
      soulRing.add(orb);
    }
    body.add(soulRing);
    floatingHalo = soulRing;
  }
  // ============================================================================================
  // 18. OGRE MAGI — Classic WC3 Two-Headed Ogre Warlock (Barrel Torso, Iron Club, Dual Heads)
  // ============================================================================================
  else if (classId === 'ogre_magi') {
    // Wide chunky barrel torso + crimson war-belt & loincloth
    const belly = new THREE.Mesh(new THREE.OctahedronGeometry(0.76, 0), pal.skin);
    belly.scale.set(1.12, 0.98, 0.98);
    belly.position.set(0, 1.32, 0.08);
    belly.castShadow = true;
    const chestArmor = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 0.56, 5), pal.cloth);
    chestArmor.position.set(0, 1.66, -0.02);
    chestArmor.castShadow = true;
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.1, 3, 6), pal.trim);
    belt.rotation.x = Math.PI / 2;
    belt.position.set(0, 0.98, 0.04);
    const loincloth = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.14), pal.cloth);
    loincloth.position.set(0, 0.72, 0.62);
    const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), pal.glow);
    buckle.position.set(0, 0.98, 0.72);
    body.add(belly, chestArmor, belt, loincloth, buckle);

    // Chunky studded shoulder pauldrons
    [-1, 1].forEach((side) => {
      const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), pal.armorDark);
      sh.scale.set(1.15, 0.85, 1.05);
      sh.position.set(side * 0.86, 1.88, 0);
      sh.castShadow = true;
      const trimBand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.52), pal.trim);
      trimBand.position.set(side * 0.92, 2.02, 0);
      body.add(sh, trimBand);
    });

    // TWO DISTINCT SCULPTED HEADS (left grinning ogre warrior + right wise hooded magi!)
    headPivot.position.set(0, 2.02, 0.12);
    const leftHead = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), pal.skin);
    leftHead.position.set(-0.34, 0.24, 0.08);
    leftHead.castShadow = true;
    const lHelm = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.32, 4), pal.armorDark);
    lHelm.position.set(-0.34, 0.52, 0.06);
    const lHorn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 4), pal.trim);
    lHorn.position.set(-0.56, 0.52, 0.1);
    lHorn.rotation.z = 0.7;
    const lEye = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.08), pal.glow);
    lEye.position.set(-0.34, 0.26, 0.38);

    const rightHead = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), pal.skin);
    rightHead.position.set(0.36, 0.3, 0.04);
    rightHead.castShadow = true;
    const rHood = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.48, 4), pal.cloth);
    rHood.position.set(0.36, 0.58, -0.02);
    rHood.rotation.x = -0.22;
    const rEye = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.08), pal.fur);
    rEye.position.set(0.36, 0.32, 0.34);
    const rTuskL = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 4), pal.blade);
    rTuskL.position.set(-0.46, 0.08, 0.32);
    const rTuskR = rTuskL.clone();
    rTuskR.position.x = -0.22;
    headPivot.add(leftHead, lHelm, lHorn, lEye, rightHead, rHood, rEye, rTuskL, rTuskR);

    // Classic red cape/mantle (pushed behind barrel torso to avoid clipping)
    const ogreCape = makeSculptedCape(0.95, 1.32, 1.28, 0.22, pal.cloth, pal.trim);
    ogreCape.position.set(0, 1.88, -0.66);
    body.add(ogreCape);
    cape = ogreCape;

    // Thick arms + giant iron-banded fire club!
    buildSculptedArm(leftArmPivot, pal, -0.84, 1.76, 1.24, 0.78);
    buildSculptedArm(rightArmPivot, pal, 0.84, 1.76, 1.24, 0.78);

    weaponPivot.position.set(0.08, -0.44, 0.22);
    const clubShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.09, 1.95, 5), pal.leather);
    clubShaft.position.set(0, 0.62, 0.22);
    clubShaft.rotation.x = 0.28;
    clubShaft.castShadow = true;
    const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 3, 6), pal.trim);
    band1.position.set(0, 1.15, 0.38);
    band1.rotation.x = Math.PI / 2 + 0.28;
    const flameTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), pal.glow);
    flameTip.position.set(0, 1.62, 0.52);
    weaponPivot.add(clubShaft, band1, flameTip);
    floatingCrystal = flameTip;
  }
  // ============================================================================================
  // 19. ARC WARDEN — Cosmic Tempest Entity (Cracked Glass Helm, Floating Arc Halo, Astral Cloak)
  // ============================================================================================
  else if (classId === 'arc_warden') {
    buildSculptedTorso(body, pal, 0.48, 0.32, 0.38, 0.16, 1.96, pal.armor);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), pal.glow);
    core.position.set(0, 1.56, 0.38);
    const beltRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 3, 6), pal.trim);
    beltRing.rotation.x = Math.PI / 2;
    beltRing.position.set(0, 1.05, 0);
    body.add(core, beltRing);

    // Tall crystalline shoulder crests
    [-1, 1].forEach((side) => {
      const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), pal.armorDark);
      sh.scale.set(0.95, 1.25, 0.9);
      sh.position.set(side * 0.62, 1.88, 0);
      sh.castShadow = true;
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.68, 4), pal.glow);
      fin.position.set(side * 0.78, 2.24, -0.05);
      fin.rotation.z = -side * 0.42;
      body.add(sh, fin);
    });

    // Iconic shattered glass cosmic dome head revealing glowing starlight core
    headPivot.position.set(0, 2.02, 0.02);
    const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), pal.glow);
    innerCore.position.y = 0.28;
    const helmFrame = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.055, 3, 6), pal.armorDark);
    helmFrame.position.y = 0.28;
    const helmCrown = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.42, 4), pal.armor);
    helmCrown.position.y = 0.6;
    const visorShardL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.08), pal.trim);
    visorShardL.position.set(-0.22, 0.3, 0.2);
    visorShardL.rotation.z = 0.25;
    const visorShardR = visorShardL.clone();
    visorShardR.position.x = 0.22;
    visorShardR.rotation.z = -0.25;
    headPivot.add(innerCore, helmFrame, helmCrown, visorShardL, visorShardR);

    // Floating spinning arc halo behind shoulders
    const arcHalo = new THREE.Group();
    arcHalo.position.set(0, 1.72, -0.5);
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 3, 6), pal.trim);
    arcHalo.add(haloRing);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), pal.glow);
      node.position.set(Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0);
      arcHalo.add(node);
    }
    body.add(arcHalo);
    backSpin = arcHalo;

    // Luminous astral cape
    const arcCape = makeSculptedCape(0.76, 1.08, 1.38, 0.4, pal.cloth, pal.trim);
    arcCape.position.set(0, 1.92, -0.34);
    body.add(arcCape);
    cape = arcCape;

    // Energy gauntlet arms + floating lightning orbs
    buildSculptedArm(leftArmPivot, pal, -0.62, 1.82, 0.94, 0.62);
    const lOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), pal.glow);
    lOrb.position.set(-0.08, -0.68, 0.24);
    leftArmPivot.add(lOrb);

    buildSculptedArm(rightArmPivot, pal, 0.62, 1.82, 0.94, 0.62);
    const rOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), pal.glow);
    rOrb.position.set(0.08, -0.68, 0.26);
    rightArmPivot.add(rOrb);
    floatingCrystal = rOrb;
  }
  // ============================================================================================
  // 20. NECROPHOS — WC3 Classic Plague Reaper (Hooded Cowl, Skull Censer, Giant Green Scythe)
  // ============================================================================================
  else if (classId === 'necrophos') {
    // Tattered plague robes & bronze skull-mantle
    const robeSkirt = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.24, 4), pal.cloth);
    robeSkirt.position.y = 0.66;
    robeSkirt.castShadow = true;
    const robeUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.86, 5), pal.armor);
    robeUpper.position.y = 1.46;
    robeUpper.castShadow = true;
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.98, 0.14), pal.trim);
    sash.position.set(0, 1.12, 0.44);
    const ribGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), pal.glow);
    ribGlow.position.set(0, 1.42, 0.46);
    body.add(robeSkirt, robeUpper, sash, ribGlow);

    // Ornate antique bronze plague shoulder pads
    [-1, 1].forEach((side) => {
      const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), pal.armorDark);
      sp.position.set(side * 0.58, 1.82, 0);
      sp.castShadow = true;
      const trimSp = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.36, 4), pal.trim);
      trimSp.position.set(side * 0.72, 2.06, -0.02);
      trimSp.rotation.z = -side * 0.45;
      body.add(sp, trimSp);
    });

    // Hooded skeletal cowl with toxic-green glowing eyes & plague beard wisps
    headPivot.position.set(0, 1.96, 0.08);
    const skull = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), pal.skin);
    skull.position.y = 0.22;
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.68, 4), pal.cloth);
    hood.position.set(0, 0.46, -0.08);
    hood.rotation.x = -0.26;
    hood.castShadow = true;
    const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 3, 6), pal.trim);
    hoodRim.position.set(0, 0.24, 0.14);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.08), pal.glow);
    eyeL.position.set(-0.1, 0.24, 0.26);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.1;
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 4), pal.fur);
    beard.rotation.x = Math.PI;
    beard.position.set(0, -0.08, 0.18);
    headPivot.add(skull, hood, hoodRim, eyeL, eyeR, beard);

    // Tattered plague cloak
    const necCape = makeSculptedCape(0.84, 1.18, 1.4, 0.38, pal.cloth, pal.trim);
    necCape.position.set(0, 1.88, -0.36);
    body.add(necCape);
    cape = necCape;

    // Left arm with floating green plague lantern / skull censer
    buildSculptedArm(leftArmPivot, pal, -0.58, 1.76, 0.92, 0.6);
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), pal.glow);
    lantern.position.set(-0.12, -0.62, 0.32);
    leftArmPivot.add(lantern);
    floatingCrystal = lantern;

    // Right arm with HUGE curved emerald Death Scythe!
    buildSculptedArm(rightArmPivot, pal, 0.58, 1.76, 0.92, 0.6);
    weaponPivot.position.set(0.08, -0.36, 0.18);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.85, 5), pal.leather);
    shaft.position.set(0, 0.72, 0.36);
    shaft.rotation.x = 0.35;
    shaft.castShadow = true;
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.quadraticCurveTo(0.85, 0.25, 1.38, -0.35);
    bladeShape.quadraticCurveTo(0.75, -0.02, 0, -0.22);
    bladeShape.closePath();
    const scytheBlade = new THREE.Mesh(makeExtrudedCentered(bladeShape, 0.05, 0.015, 0.015), pal.glow);
    scytheBlade.position.set(0, 1.98, 0.82);
    scytheBlade.rotation.y = Math.PI / 2;
    scytheBlade.rotation.z = -0.25;
    const scytheCap = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), pal.trim);
    scytheCap.position.set(0, 2.02, 0.84);
    weaponPivot.add(shaft, scytheBlade, scytheCap);
  }
  // ============================================================================================
  // 21. SHADOW DEMON — Eredar (Swept Obsidian Horns, Jagged Pauldrons, Hovering Shadow Orb)
  // ============================================================================================
  else if (classId === 'shadow_demon') {
    // Crimson-purple armored chest, short demonic loincloth & hip faulds (2 walking legs clearly visible)
    const frontTabard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.54, 0.08), pal.cloth);
    frontTabard.position.set(0, 0.86, 0.3);
    frontTabard.rotation.x = 0.14;
    frontTabard.castShadow = true;
    const backTabard = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.58, 0.08), pal.armorDark);
    backTabard.position.set(0, 0.84, -0.28);
    backTabard.rotation.x = -0.14;
    backTabard.castShadow = true;
    const tabardTrim = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.07, 0.1), pal.trim);
    tabardTrim.position.set(0, 0.62, 0.34);
    tabardTrim.rotation.x = 0.14;
    [-1, 1].forEach((side) => {
      const fauld = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.38), pal.armor);
      fauld.position.set(side * 0.34, 0.96, 0);
      fauld.rotation.z = -side * 0.24;
      fauld.castShadow = true;
      body.add(fauld);
    });
    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.32, 5), pal.armorDark);
    pelvis.position.y = 1.06;
    pelvis.castShadow = true;
    const robeUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.4, 0.86, 5), pal.armor);
    robeUpper.position.y = 1.54;
    robeUpper.castShadow = true;
    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), pal.glow);
    chestCore.position.set(0, 1.52, 0.42);
    const chestPlateL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.46, 4), pal.cloth);
    chestPlateL.position.set(-0.26, 1.58, 0.32);
    chestPlateL.rotation.z = 0.36;
    chestPlateL.rotation.x = 0.22;
    const chestPlateR = chestPlateL.clone();
    chestPlateR.position.x = 0.26;
    chestPlateR.rotation.z = -0.36;
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.06, 3, 6), pal.trim);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 1.12;
    body.add(pelvis, frontTabard, backTabard, tabardTrim, robeUpper, chestCore, chestPlateL, chestPlateR, belt);

    // Jagged demonic shoulder spikes / floating collar shards
    [-1, 1].forEach((side) => {
      const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), pal.armorDark);
      sp.position.set(side * 0.62, 1.9, 0);
      sp.castShadow = true;
      const spike1 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 4), pal.trim);
      spike1.position.set(side * 0.76, 2.28, -0.06);
      spike1.rotation.z = -side * 0.42;
      spike1.rotation.x = -0.18;
      const spike2 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.44, 4), pal.glow);
      spike2.position.set(side * 0.62, 2.18, 0.14);
      spike2.rotation.z = -side * 0.25;
      body.add(sp, spike1, spike2);
    });

    // Floating obsidian collar horns behind the head
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.06, 3, 6, Math.PI * 1.15), pal.armorDark);
    collar.position.set(0, 2.08, -0.16);
    collar.rotation.z = Math.PI * -0.075;
    collar.rotation.x = -0.25;
    body.add(collar);

    // Horned demon head with bright magenta eyes
    headPivot.position.set(0, 2.02, 0.06);
    const skull = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), pal.skin);
    skull.position.y = 0.22;
    skull.castShadow = true;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.42, 4), pal.armorDark);
    crown.position.set(0, 0.48, -0.04);
    crown.rotation.x = -0.28;
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.08), pal.glow);
    eyeL.position.set(-0.1, 0.25, 0.25);
    eyeL.rotation.z = -0.18;
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.1;
    eyeR.rotation.z = 0.18;
    [-1, 1].forEach((side) => {
      const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.56, 4), pal.armorDark);
      hornBase.position.set(side * 0.26, 0.48, -0.02);
      hornBase.rotation.z = -side * 0.62;
      hornBase.rotation.x = -0.35;
      const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.42, 4), pal.glow);
      hornTip.position.set(side * 0.48, 0.72, -0.18);
      hornTip.rotation.z = -side * 0.22;
      hornTip.rotation.x = -0.1;
      headPivot.add(hornBase, hornTip);
    });
    headPivot.add(skull, crown, eyeL, eyeR);

    // Tattered shadow cape with glowing magenta trim
    const sdCape = makeSculptedCape(0.92, 1.3, 1.48, 0.42, pal.cloth, pal.trim);
    sdCape.position.set(0, 1.94, -0.38);
    body.add(sdCape);
    cape = sdCape;

    // Arms with clawed gauntlets & orbiting shadow energy orb
    buildSculptedArm(leftArmPivot, pal, -0.62, 1.82, 0.96, 0.56);
    buildSculptedArm(rightArmPivot, pal, 0.62, 1.82, 0.96, 0.56);
    const orbCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), pal.glow);
    orbCore.position.set(-0.16, -0.58, 0.42);
    const orbRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 3, 6), pal.trim);
    orbRing.rotation.x = Math.PI / 2.6;
    orbCore.add(orbRing);
    leftArmPivot.add(orbCore);
    floatingCrystal = orbCore;

    // Shadow scepter/blade shard on right hand
    weaponPivot.position.set(0.08, -0.38, 0.24);
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), pal.glow);
    shard.scale.set(0.6, 2.1, 0.6);
    shard.position.set(0, 0.16, 0.26);
    shard.rotation.x = 0.65;
    const shardRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.03, 3, 6), pal.armorDark);
    shardRing.position.set(0, 0.12, 0.22);
    weaponPivot.add(shard, shardRing);
  }
  // ============================================================================================
  // 22. SPECTRE — Mercurial (Hovering Violet Wraith, Flowing Shadow Veil, Twin Crescent Blades)
  // ============================================================================================
  else if (classId === 'spectre') {
    // Tapered ethereal lower veil (smooth hovering silhouette, low poly)
    const lowerVeil = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.38, 4), pal.cloth);
    lowerVeil.position.y = 0.72;
    lowerVeil.rotation.x = Math.PI;
    lowerVeil.scale.set(0.95, 1, 0.78);
    lowerVeil.castShadow = true;
    // Sleek dark-violet torso armor & glowing amethyst heart core
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.28, 0.92, 5), pal.armor);
    torso.position.y = 1.54;
    torso.castShadow = true;
    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), pal.glow);
    chestCore.position.set(0, 1.58, 0.36);
    const waistRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 3, 6), pal.trim);
    waistRing.rotation.x = Math.PI / 2;
    waistRing.position.y = 1.14;
    body.add(lowerVeil, torso, chestCore, waistRing);

    // Floating spectral ring halo behind back
    const backRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.04, 3, 6), pal.glow);
    backRing.position.set(0, 1.72, -0.34);
    backRing.rotation.x = 0.12;
    body.add(backRing);
    floatingCrystal = backRing;

    // Swept spectral shoulder wisps
    [-1, 1].forEach((side) => {
      const sh = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.62, 4), pal.armorDark);
      sh.position.set(side * 0.56, 1.98, -0.06);
      sh.rotation.z = -side * 0.65;
      sh.rotation.x = -0.22;
      sh.castShadow = true;
      const wisp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.48, 4), pal.glow);
      wisp.position.set(side * 0.74, 2.16, -0.18);
      wisp.rotation.z = -side * 0.9;
      body.add(sh, wisp);
    });

    // Hooded shadowy wraith head with swept crest horns & glowing white-magenta eyes
    headPivot.position.set(0, 2.04, 0.04);
    const headMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), pal.armorDark);
    headMesh.position.y = 0.2;
    headMesh.castShadow = true;
    const hoodCrest = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.54, 4), pal.cloth);
    hoodCrest.position.set(0, 0.46, -0.16);
    hoodCrest.rotation.x = -0.68;
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 0.06), pal.glow);
    eyeL.position.set(-0.085, 0.22, 0.22);
    eyeL.rotation.z = -0.22;
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.085;
    eyeR.rotation.z = 0.22;
    headPivot.add(headMesh, hoodCrest, eyeL, eyeR);

    // Tattered glowing shadow cloak
    const spCape = makeSculptedCape(0.95, 1.25, 1.62, 0.4, pal.cloth, pal.glow);
    spCape.position.set(0, 1.94, -0.34);
    body.add(spCape);
    cape = spCape;

    // Twin crescent shadow blades / spectral chakrams
    buildSculptedArm(leftArmPivot, pal, -0.54, 1.8, 0.92, 0.52);
    buildSculptedArm(rightArmPivot, pal, 0.54, 1.8, 0.92, 0.52);
    const bladeL = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.055, 3, 6, Math.PI * 1.15), pal.glow);
    bladeL.position.set(-0.1, -0.42, 0.34);
    bladeL.rotation.set(0.35, -0.4, -0.8);
    const edgeL = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.02, 3, 6, Math.PI * 1.1), pal.trim);
    edgeL.position.copy(bladeL.position);
    edgeL.rotation.copy(bladeL.rotation);
    leftArmPivot.add(bladeL, edgeL);

    weaponPivot.position.set(0.08, -0.42, 0.32);
    const bladeR = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 3, 6, Math.PI * 1.18), pal.glow);
    bladeR.position.set(0, 0.04, 0.08);
    bladeR.rotation.set(0.35, 0.4, 0.8);
    const bladeRInner = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.72, 4), pal.armorDark);
    bladeRInner.position.set(0, 0.06, 0.32);
    bladeRInner.rotation.x = Math.PI * 0.48;
    weaponPivot.add(bladeR, bladeRInner);
  }
  // ============================================================================================
  // 23. EARTH SPIRIT — Kaolin (Low-Poly WC3 Jade Stone Monk, Orbiting Beads, Stone Bo Staff)
  // ============================================================================================
  else if (classId === 'earth_spirit') {
    // Broad sculpted jade-stone monk torso
    buildSculptedTorso(body, pal, 0.58, 0.34, 0.42, 0.96, 1.06, pal.armor);
    const chestSlab = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.46, 0.24), pal.armorDark);
    chestSlab.position.set(0, 1.66, 0.26);
    chestSlab.castShadow = true;
    const chestGlyph = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), pal.glow);
    chestGlyph.position.set(0, 1.66, 0.41);
    const chestBand = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.26), pal.trim);
    chestBand.position.set(0, 1.9, 0.25);
    body.add(chestSlab, chestGlyph, chestBand);

    // Terracotta sash + hanging carved stone prayer tabard
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.22, 5), pal.cloth);
    sash.position.set(0, 0.98, 0);
    const frontTab = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.62, 0.08), pal.cloth);
    frontTab.position.set(0, 0.68, 0.36);
    const tabTrim = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.1), pal.trim);
    tabTrim.position.set(0, 0.38, 0.37);
    body.add(sash, frontTab, tabTrim);
    addHipTassets(body, pal, 0.96, 0.46, 0.48);

    // Floating prayer beads halo ring around neck/back (Earth Spirit silhouette!)
    const beadRing = new THREE.Group();
    beadRing.position.set(0, 1.92, -0.2);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bead = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), i % 2 === 0 ? pal.glow : pal.armorDark);
      bead.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.34, -Math.abs(Math.sin(a)) * 0.12);
      beadRing.add(bead);
    }
    body.add(beadRing);
    floatingHalo = beadRing;

    // Heavy stepped jade pauldrons
    [-1, 1].forEach((side) => {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.42), pal.armorDark);
      sh.position.set(side * 0.64, 1.88, 0);
      sh.rotation.z = -side * 0.28;
      sh.castShadow = true;
      const shCap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.36), pal.trim);
      shCap.position.set(side * 0.64, 2.06, 0);
      shCap.rotation.z = -side * 0.28;
      body.add(sh, shCap);
    });

    // Stoic carved jade spirit head with golden brow crest & glowing emerald eyes
    headPivot.position.set(0, 2.04, 0.04);
    const skull = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), pal.skin);
    skull.scale.set(0.95, 1.12, 0.95);
    skull.position.y = 0.22;
    skull.castShadow = true;
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 4), pal.fur);
    beard.position.set(0, 0.02, 0.16);
    beard.rotation.x = Math.PI - 0.12;
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.36), pal.trim);
    crest.position.set(0, 0.44, 0.02);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.04, 0.06), pal.glow);
    eyeL.position.set(-0.095, 0.24, 0.24);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.095;
    headPivot.add(skull, beard, crest, eyeL, eyeR);

    // Flowing terracotta martial cloak
    const esCape = makeSculptedCape(0.86, 1.12, 1.48, 0.34, pal.cloth, pal.trim);
    esCape.position.set(0, 1.94, -0.34);
    body.add(esCape);
    cape = esCape;

    // Strong carved stone gauntlets & iconic jade-tipped bo staff
    buildSculptedArm(leftArmPivot, pal, -0.62, 1.8, 0.96, 0.56);
    buildSculptedArm(rightArmPivot, pal, 0.62, 1.8, 0.96, 0.56);
    const fistL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), pal.armorDark);
    fistL.position.set(0, -0.56, 0.08);
    leftArmPivot.add(fistL);

    weaponPivot.position.set(0.06, -0.44, 0.18);
    const staffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.35, 5), pal.cloth);
    staffShaft.position.set(0, 0.28, 0.16);
    staffShaft.rotation.x = 0.48;
    const staffTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), pal.glow);
    staffTip.position.set(0, 1.32, 0.66);
    const staffRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 3, 6), pal.trim);
    staffRing.position.set(0, 1.1, 0.56);
    staffRing.rotation.x = 0.48;
    const staffButt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.16), pal.trim);
    staffButt.position.set(0, -0.78, -0.36);
    staffButt.rotation.x = 0.48;
    weaponPivot.add(staffShaft, staffTip, staffRing, staffButt);
  }

  // Optional shield dome (for Paladin W, Berserker W, Titan W, Assassin E, Chronomancer E)
  const shieldDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.65 * heroScale, 5, 3),
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.28,
      wireframe: true,
      depthWrite: false,
    }),
  );
  shieldDome.position.y = 1.35 * heroScale;
  shieldDome.visible = false;
  root.add(shieldDome);

  // WC3 perf: skip shadow-map passes on tiny accent parts (contact shadow grounds the hero)
  body.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh && m.castShadow && m.geometry) {
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      if (m.geometry.boundingSphere && m.geometry.boundingSphere.radius < 0.42) {
        m.castShadow = false;
      }
    }
  });

  return {
    root,
    body,
    weaponPivot,
    leftArmPivot,
    rightArmPivot,
    leftLeg,
    rightLeg,
    rearLeftLeg,
    rearRightLeg,
    head: headPivot,
    floatingCrystal,
    floatingHalo,
    floatingSigil,
    backSpin,
    ring,
    shieldDome,
    cape,
    spiderLegs,
    spiderAbdomen,
    heroClassId: classId,
  };
}

export function buildSpiderlingModel(team: Team, shadowTex: THREE.CanvasTexture): AnimatedModelParts {
  const root = new THREE.Group();
  const isRad = team === 'radiant';
  const bodyColor = isRad ? 0x3b202b : 0x2f131d;
  const trimColor = isRad ? 0xe11d48 : 0xf43f5e;
  const matBody = new THREE.MeshLambertMaterial({
    color: bodyColor,
    map: getWc3PaintMap(),
    emissive: bodyColor,
    emissiveIntensity: 0.1,
    flatShading: true,
  });
  const matGlow = new THREE.MeshBasicMaterial({ color: trimColor });

  root.add(makeContactShadow(shadowTex, 0.55));
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.58, 12),
    new THREE.MeshBasicMaterial({ color: isRad ? 0x34d399 : 0xf87171, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  root.add(ring);

  const body = new THREE.Group();
  root.add(body);
  const abd = new THREE.Mesh(new THREE.SphereGeometry(0.32, 5, 3), matBody);
  abd.scale.set(1.0, 0.8, 1.2);
  abd.position.set(0, 0.42, -0.26);
  abd.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 5, 3), matBody);
  head.position.set(0, 0.4, 0.2);
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 3), matGlow);
  e1.position.set(-0.08, 0.45, 0.36);
  const e2 = e1.clone();
  e2.position.x = 0.08;
  body.add(abd, head, e1, e2);

  const spiderLegs: THREE.Object3D[] = [];
  const zOffsets = [0.16, -0.02, -0.22];
  const yAngles = [0.42, 0, -0.45];
  zOffsets.forEach((zOff, idx) => {
    ([-1, 1] as const).forEach((side) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.16, 0.36, zOff);
      hip.rotation.y = side * yAngles[idx];
      hip.userData = { side, idx, baseYRot: side * yAngles[idx] };
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.62, 5), matBody);
      leg.position.set(side * 0.22, -0.11, 0);
      leg.rotation.z = side * 0.72;
      hip.add(leg);
      body.add(hip);
      spiderLegs.push(hip);
    });
  });

  return {
    root,
    body,
    weaponPivot: new THREE.Group(),
    leftArmPivot: new THREE.Group(),
    rightArmPivot: new THREE.Group(),
    leftLeg: new THREE.Group(),
    rightLeg: new THREE.Group(),
    head,
    ring,
    spiderLegs,
    spiderAbdomen: abd,
  };
}

export function buildTreantModel(team: Team, shadowTex: THREE.CanvasTexture): AnimatedModelParts {
  const root = new THREE.Group();
  const isRad = team === 'radiant';
  const paintMap = getWc3PaintMap();
  const barkMat = new THREE.MeshLambertMaterial({
    color: isRad ? 0x6e4a2b : 0x543526,
    map: paintMap,
    emissive: isRad ? 0x2b1b0e : 0x1f120b,
    emissiveIntensity: 0.08,
    flatShading: true,
  });
  const barkDarkMat = new THREE.MeshLambertMaterial({
    color: isRad ? 0x452d1a : 0x362017,
    map: paintMap,
    flatShading: true,
  });
  const leafMat = new THREE.MeshLambertMaterial({
    color: isRad ? 0x2ea043 : 0x5a8c18,
    map: paintMap,
    emissive: isRad ? 0x12421c : 0x243a08,
    emissiveIntensity: 0.1,
    flatShading: true,
  });
  const leafBrightMat = new THREE.MeshLambertMaterial({
    color: isRad ? 0x52d669 : 0xa3e635,
    map: paintMap,
    emissive: isRad ? 0x1e5c2b : 0x3f5e0c,
    emissiveIntensity: 0.1,
    flatShading: true,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: isRad ? 0x86efac : 0xfacc15 });

  root.add(makeContactShadow(shadowTex, 0.78));
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.54, 0.68, 12),
    new THREE.MeshBasicMaterial({
      color: isRad ? 0x4ade80 : 0xfb923c,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  root.add(ring);

  const body = new THREE.Group();
  root.add(body);

  // Tapered gnarled bark torso via LatheGeometry
  const trunkPts = [
    new THREE.Vector2(0.38, 0.34),
    new THREE.Vector2(0.28, 0.66),
    new THREE.Vector2(0.42, 1.05),
    new THREE.Vector2(0.34, 1.32),
  ];
  const trunk = new THREE.Mesh(new THREE.LatheGeometry(trunkPts, 5), barkMat);
  trunk.castShadow = true;
  body.add(trunk);

  // Mossy multi-cluster crown canopy + small branch horns
  const canopyMain = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), leafMat);
  canopyMain.position.set(0, 1.56, -0.02);
  canopyMain.castShadow = true;
  const canopyL = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), leafBrightMat);
  canopyL.position.set(-0.32, 1.44, -0.04);
  const canopyR = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), leafMat);
  canopyR.position.set(0.32, 1.48, 0.04);
  body.add(canopyMain, canopyL, canopyR);

  const head = new THREE.Group();
  head.position.set(0, 1.12, 0.24);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.1, 0.18), barkDarkMat);
  brow.position.set(0, 0.14, 0.1);
  head.add(brow);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.08), glowMat);
    eye.position.set(side * 0.14, 0.04, 0.15);
    const twig = new THREE.Mesh(
      makeTaperedTube(
        [
          new THREE.Vector3(side * 0.24, 0.28, -0.04),
          new THREE.Vector3(side * 0.42, 0.56, -0.08),
        ],
        0.055,
        0.018,
        5,
        5,
      ),
      barkDarkMat,
    );
    head.add(eye, twig);
  }
  body.add(head);

  const makeBranchArm = (side: number) => {
    const grp = new THREE.Group();
    grp.position.set(side * 0.44, 1.12, 0);
    const arm = new THREE.Mesh(
      makeTaperedTube(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(side * 0.14, -0.32, 0.08),
          new THREE.Vector3(side * 0.08, -0.68, 0.24),
        ],
        0.13,
        0.085,
        7,
        6,
      ),
      barkMat,
    );
    arm.castShadow = true;
    const moss = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), leafMat);
    moss.position.set(side * 0.06, 0.04, 0);
    grp.add(arm, moss);
    return grp;
  };
  const leftArmPivot = makeBranchArm(-1);
  const rightArmPivot = makeBranchArm(1);
  body.add(leftArmPivot, rightArmPivot);

  const makeRootLeg = (side: number) => {
    const grp = new THREE.Group();
    grp.position.set(side * 0.22, 0.4, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 0.42, 5), barkDarkMat);
    leg.position.y = -0.2;
    leg.castShadow = true;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.34), barkMat);
    foot.position.set(0, -0.36, 0.06);
    grp.add(leg, foot);
    return grp;
  };
  const leftLeg = makeRootLeg(-1);
  const rightLeg = makeRootLeg(1);
  body.add(leftLeg, rightLeg);

  return {
    root,
    body,
    weaponPivot: new THREE.Group(),
    leftArmPivot,
    rightArmPivot,
    leftLeg,
    rightLeg,
    head,
    ring,
  };
}

export function buildCourierModel(team: Team, shadowTex: THREE.CanvasTexture): AnimatedModelParts {
  const root = new THREE.Group();
  const isRad = team === 'radiant';
  const paintMap = getWc3PaintMap();
  const furMat = new THREE.MeshLambertMaterial({
    color: isRad ? 0x996d47 : 0x6b3d38,
    map: paintMap,
    emissive: isRad ? 0x2d1f12 : 0x211110,
    emissiveIntensity: 0.08,
    flatShading: true,
  });
  const darkMat = new THREE.MeshLambertMaterial({
    color: 0x4a3122,
    map: paintMap,
    flatShading: true,
  });
  const bagMat = new THREE.MeshLambertMaterial({
    color: isRad ? 0xf0a828 : 0xde443c,
    map: paintMap,
    emissive: isRad ? 0x4a3008 : 0x4a1210,
    emissiveIntensity: 0.1,
    flatShading: true,
  });
  const goldMat = new THREE.MeshBasicMaterial({ color: isRad ? 0xfef08a : 0xfb7185 });

  root.add(makeContactShadow(shadowTex, 0.92));
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.94, 12),
    new THREE.MeshBasicMaterial({ color: isRad ? 0xfacc15 : 0xf87171, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  root.add(ring);

  const body = new THREE.Group();
  root.add(body);

  // Donkey torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.58, 1.18), furMat);
  torso.position.set(0, 0.86, 0);
  torso.castShadow = true;
  body.add(torso);

  // Saddlebags stuffed with items + glowing clasp
  for (const side of [-1, 1]) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.58), bagMat);
    bag.position.set(side * 0.46, 0.9, -0.05);
    bag.castShadow = true;
    const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 5, 3), goldMat);
    clasp.position.set(side * 0.62, 0.92, 0);
    body.add(bag, clasp);
  }

  // Head & long ears
  const head = new THREE.Group();
  head.position.set(0, 1.24, 0.68);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.52), furMat);
  snout.castShadow = true;
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.16), darkMat);
  nose.position.set(0, -0.06, 0.28);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.48, 0.12), furMat);
    ear.position.set(side * 0.16, 0.34, -0.06);
    ear.rotation.z = side * 0.18;
    head.add(ear);
  }
  head.add(snout, nose);
  body.add(head);

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.22, 0.6, 0.4);
  const lMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.16), darkMat);
  lMesh.position.y = -0.3;
  leftLeg.add(lMesh);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.22, 0.6, 0.4);
  const rMesh = lMesh.clone();
  rightLeg.add(rMesh);

  const rearLeftLeg = new THREE.Group();
  rearLeftLeg.position.set(-0.22, 0.6, -0.4);
  rearLeftLeg.add(lMesh.clone());

  const rearRightLeg = new THREE.Group();
  rearRightLeg.position.set(0.22, 0.6, -0.4);
  rearRightLeg.add(lMesh.clone());
  body.add(leftLeg, rightLeg, rearLeftLeg, rearRightLeg);

  // Floating team lantern indicator above courier
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), goldMat);
  lantern.position.set(0, 1.92, -0.1);
  body.add(lantern);

  // Flying wings (unlocked visually when owner hero reaches level 10)
  const wingMat = new THREE.MeshLambertMaterial({
    color: isRad ? 0xfef3c7 : 0x7f1d1d,
    emissive: isRad ? 0x38bdf8 : 0xe11d48,
    emissiveIntensity: 0.25,
    side: THREE.DoubleSide,
  });
  const makeWing = (side: number) => {
    const wg = new THREE.Group();
    wg.position.set(side * 0.34, 1.18, 0.08);
    wg.visible = false;
    const primary = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.56), wingMat);
    primary.position.set(side * 0.42, 0.08, -0.08);
    primary.rotation.z = side * 0.22;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.38), goldMat);
    tip.position.set(side * 0.92, 0.22, -0.2);
    tip.rotation.z = side * 0.36;
    wg.add(primary, tip);
    return wg;
  };
  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);
  body.add(leftWing, rightWing);

  return {
    root,
    body,
    weaponPivot: new THREE.Group(),
    leftArmPivot: new THREE.Group(),
    rightArmPivot: new THREE.Group(),
    leftLeg,
    rightLeg,
    rearLeftLeg,
    rearRightLeg,
    head,
    leftWing,
    rightWing,
    floatingCrystal: lantern,
    ring,
  };
}

export function buildNecroModel(
  necroKind: 'warrior' | 'archer',
  team: Team,
  level: 1 | 2 | 3,
  shadowTex: THREE.CanvasTexture,
): AnimatedModelParts {
  const root = new THREE.Group();
  const isWarrior = necroKind === 'warrior';
  const isRad = team === 'radiant';
  const scale = level === 1 ? 0.94 : level === 2 ? 1.03 : 1.12;

  // Ground contact shadow + subtle team ring
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75 * scale, 1.75 * scale),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.65, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.58 * scale, 0.72 * scale, 12),
    new THREE.MeshBasicMaterial({
      color: isRad ? 0x34d399 : 0xf43f5e,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  root.add(ring);

  const body = new THREE.Group();
  body.scale.setScalar(scale);
  root.add(body);

  const paintMap = getWc3PaintMap();
  const skinCol = isWarrior ? (level >= 3 ? 0x6b1a14 : 0x572026) : level >= 3 ? 0x2e286b : 0x223878;
  const skinMat = new THREE.MeshLambertMaterial({
    color: skinCol,
    map: paintMap,
    emissive: skinCol,
    emissiveIntensity: 0.09,
    flatShading: true,
  });
  const armorMat = new THREE.MeshLambertMaterial({
    color: isWarrior ? 0x3a424e : 0x283244,
    map: paintMap,
    emissive: isWarrior ? 0x161b22 : 0x0f141d,
    emissiveIntensity: 0.1,
    flatShading: true,
  });
  const trimColor = isWarrior ? 0xf0aa2e : 0x38bdf8;
  const trimMat = new THREE.MeshLambertMaterial({
    color: trimColor,
    map: paintMap,
    emissive: trimColor,
    emissiveIntensity: 0.14,
    flatShading: true,
  });
  const glowMat = new THREE.MeshLambertMaterial({
    color: isWarrior ? (level >= 3 ? 0xfef08a : 0xf97316) : level >= 3 ? 0xa5f3fc : 0x22d3ee,
    emissive: isWarrior ? 0xea580c : 0x0284c7,
    emissiveIntensity: 1.0 + level * 0.2,
    flatShading: true,
  });

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.22, 0.56, 0);
  const legGeo = new THREE.BoxGeometry(0.2, 0.54, 0.22);
  const lLegMesh = new THREE.Mesh(legGeo, armorMat);
  lLegMesh.position.y = -0.26;
  lLegMesh.castShadow = true;
  leftLeg.add(lLegMesh);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.22, 0.56, 0);
  const rLegMesh = lLegMesh.clone();
  rightLeg.add(rLegMesh);
  body.add(leftLeg, rightLeg);

  // Torso
  if (isWarrior) {
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.46), armorMat);
    chest.position.y = 0.96;
    chest.castShadow = true;
    const ribCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), glowMat);
    ribCore.position.set(0, 1.0, 0.24);
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.14, 0.5), trimMat);
    belt.position.y = 0.62;
    body.add(chest, ribCore, belt);

    // Spiked demon pauldrons
    [-1, 1].forEach((side) => {
      const p = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), armorMat);
      p.position.set(side * 0.48, 1.24, 0);
      p.castShadow = true;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 4), trimMat);
      spike.position.set(side * 0.56, 1.48, 0);
      spike.rotation.z = -side * 0.5;
      body.add(p, spike);
    });
  } else {
    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.98, 4), skinMat);
    cloak.position.y = 0.82;
    cloak.castShadow = true;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.58, 0.34), armorMat);
    chest.position.y = 1.02;
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 3, 6), trimMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.3;
    const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.58, 5), armorMat);
    quiver.position.set(-0.18, 1.06, -0.26);
    quiver.rotation.z = 0.28;
    const fletch = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 4), glowMat);
    fletch.position.set(-0.26, 1.38, -0.26);
    body.add(cloak, chest, scarf, quiver, fletch);
  }

  // Head with sweeping curved demon horns & blazing eyes
  const head = new THREE.Group();
  head.position.set(0, 1.46, 0.04);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(isWarrior ? 0.24 : 0.21, 5, 3), skinMat);
  skull.castShadow = true;
  const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.08), glowMat);
  eyes.position.set(0, 0.03, isWarrior ? 0.21 : 0.18);
  [-1, 1].forEach((side) => {
    const horn = new THREE.Mesh(
      new THREE.ConeGeometry(0.065, isWarrior ? 0.42 : 0.34, 4),
      level >= 3 ? glowMat : trimMat,
    );
    horn.position.set(side * 0.18, 0.22, -0.02);
    horn.rotation.z = -side * 0.55;
    horn.rotation.x = -0.22;
    head.add(horn);
  });
  head.add(skull, eyes);
  body.add(head);

  // Arms & weapon
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(isWarrior ? -0.48 : -0.36, 1.2, 0);
  const armMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.16), skinMat);
  armMesh.position.y = -0.22;
  leftArmPivot.add(armMesh);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(isWarrior ? 0.48 : 0.36, 1.2, 0);
  rightArmPivot.add(armMesh.clone());

  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, -0.36, 0.1);
  if (isWarrior) {
    // Dual blazing runic cleavers
    const makeBlade = () => {
      const g = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.78, 0.09), trimMat);
      shaft.position.set(0, 0.22, 0.18);
      shaft.rotation.x = 0.78;
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.22), glowMat);
      edge.position.set(0, 0.36, 0.28);
      edge.rotation.x = 0.78;
      g.add(shaft, edge);
      return g;
    };
    weaponPivot.add(makeBlade());
    leftArmPivot.add(makeBlade());
  } else {
    // Glowing demonic recurve bow held forward
    const bowArc = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 3, 6, Math.PI * 1.15), trimMat);
    bowArc.rotation.y = Math.PI / 2;
    bowArc.rotation.z = -Math.PI * 0.58;
    bowArc.position.set(0, 0.02, 0.28);
    const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 5), glowMat);
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 0.02, 0.46);
    weaponPivot.add(bowArc, arrow);
  }
  rightArmPivot.add(weaponPivot);
  body.add(leftArmPivot, rightArmPivot);

  return {
    root,
    body,
    head,
    leftArmPivot,
    rightArmPivot,
    weaponPivot,
    leftLeg,
    rightLeg,
    ring,
  };
}

