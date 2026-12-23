import * as THREE from 'three';
import {
  ARENA_GROUND_SIZE,
  DIRE_ANCIENT_POS,
  HIGH_GROUND_PLATEAUS,
  JUNGLE_TRAILS,
  LOTUS_POOLS,
  NEUTRAL_CAMPS,
  PORTAL_GATES,
  RADIANT_ANCIENT_POS,
  RIVER_PATH,
  ROSHAN_PITS,
  ROSHAN_PIT_RADIUS,
  isRadiantSide,
} from './constants';

export interface ProceduralTextureSet {
  groundAlbedo: THREE.CanvasTexture;
  groundRoughness: THREE.CanvasTexture;
  waterTexture: THREE.CanvasTexture;
  radiantStone: THREE.CanvasTexture;
  direObsidian: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  broodWeb: THREE.CanvasTexture;
  dispose: () => void;
}

// Deterministic pseudo-random helper for repeatable procedural textures
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Ground albedo canvas (2048x2048 mapped over ARENA_GROUND_SIZE for crisp detail on 3x map)
  const gSize = 2048;
  const gCanvas = document.createElement('canvas');
  gCanvas.width = gSize;
  gCanvas.height = gSize;
  const gCtx = gCanvas.getContext('2d')!;

  const worldToPx = (wx: number, wz: number) => ({
    px: ((wx + ARENA_GROUND_SIZE / 2) / ARENA_GROUND_SIZE) * gSize,
    py: ((wz + ARENA_GROUND_SIZE / 2) / ARENA_GROUND_SIZE) * gSize,
  });
  const scalePx = gSize / ARENA_GROUND_SIZE;

  // Territory colours follow the river: Radiant forest green south-west of it, Dire volcanic umber north-east.
  const tracePath = (pts: { x: number; z: number }[]) => {
    pts.forEach((pt, idx) => {
      const p = worldToPx(pt.x, pt.z);
      if (idx === 0) gCtx.moveTo(p.px, p.py);
      else gCtx.lineTo(p.px, p.py);
    });
  };
  const radGround = gCtx.createLinearGradient(0, gSize, gSize * 0.62, gSize * 0.38);
  radGround.addColorStop(0.0, '#2a5226');
  radGround.addColorStop(0.45, '#36642b');
  radGround.addColorStop(1.0, '#427330');
  gCtx.fillStyle = radGround;
  gCtx.fillRect(0, 0, gSize, gSize);
  const direGround = gCtx.createLinearGradient(gSize * 0.38, gSize * 0.62, gSize, 0);
  direGround.addColorStop(0.0, '#423333');
  direGround.addColorStop(0.5, '#36292c');
  direGround.addColorStop(1.0, '#291f23');
  gCtx.fillStyle = direGround;
  gCtx.beginPath();
  tracePath([...RIVER_PATH, { x: 300, z: -300 }, { x: -300, z: -300 }]);
  gCtx.closePath();
  gCtx.fill();

  // Rich moody Warcraft III hand-painted grass / moss / Felwood ash dappling patches
  for (let i = 0; i < 2800; i++) {
    const wx = (hash2(i, 1.3) - 0.5) * ARENA_GROUND_SIZE;
    const wz = (hash2(i, 4.7) - 0.5) * ARENA_GROUND_SIZE;
    const { px, py } = worldToPx(wx, wz);
    const r = (4 + hash2(i, 8.1) * 18) * scalePx;
    const isRad = isRadiantSide(wx, wz);
    const tone = hash2(i, 2.9);
    if (isRad) {
      if (tone > 0.66) gCtx.fillStyle = 'rgba(84, 128, 44, 0.22)';
      else if (tone > 0.33) gCtx.fillStyle = 'rgba(48, 92, 34, 0.24)';
      else gCtx.fillStyle = 'rgba(26, 56, 22, 0.26)';
    } else {
      if (tone > 0.72) gCtx.fillStyle = 'rgba(92, 68, 60, 0.22)';
      else if (tone > 0.35) gCtx.fillStyle = 'rgba(60, 44, 46, 0.24)';
      else gCtx.fillStyle = 'rgba(34, 24, 28, 0.28)';
    }
    gCtx.beginPath();
    gCtx.arc(px, py, r, 0, Math.PI * 2);
    gCtx.fill();
  }

  // Paint river valley pebbles, wet shoals & deep bed along the S-shaped river centre-line
  gCtx.lineCap = 'round';
  gCtx.lineJoin = 'round';
  const strokeRiver = (style: string, widthWorld: number) => {
    gCtx.strokeStyle = style;
    gCtx.lineWidth = widthWorld * scalePx;
    gCtx.beginPath();
    tracePath(RIVER_PATH);
    gCtx.stroke();
  };
  strokeRiver('rgba(122, 114, 88, 0.68)', 30);
  strokeRiver('#385c58', 23);
  strokeRiver('#17536a', 16.5);

  // Soft pebble speckles along the riverbanks
  for (let i = 0; i < 520; i++) {
    const f = 2 + hash2(i, 11.4) * (RIVER_PATH.length - 5);
    const k = Math.floor(f);
    const a0 = RIVER_PATH[k];
    const b0 = RIVER_PATH[k + 1];
    const dx = b0.x - a0.x;
    const dz = b0.z - a0.z;
    const len = Math.hypot(dx, dz) || 1;
    const side = i % 2 === 0 ? 1 : -1;
    const off = side * (9.5 + hash2(i, 7.3) * 5.2);
    const p = worldToPx(a0.x + (-dz / len) * off, a0.z + (dx / len) * off);
    const pr = (0.7 + hash2(i, 3.3) * 1.4) * scalePx;
    gCtx.fillStyle = hash2(i, 2.1) > 0.5 ? 'rgba(138, 140, 122, 0.45)' : 'rgba(66, 74, 68, 0.5)';
    gCtx.beginPath();
    gCtx.arc(p.px, p.py, pr, 0, Math.PI * 2);
    gCtx.fill();
  }

  // Helper for winding dirt/slate footpaths across jungles & climbing onto high-ground plateaus
  const paintTrail = (pts: [number, number][], widthWorld: number, isRad: boolean) => {
    gCtx.save();
    gCtx.lineJoin = 'round';
    gCtx.lineCap = 'round';
    const trace = () => {
      gCtx.beginPath();
      pts.forEach(([x, z], idx) => {
        const p = worldToPx(x, z);
        if (idx === 0) gCtx.moveTo(p.px, p.py);
        else gCtx.lineTo(p.px, p.py);
      });
    };
    trace();
    gCtx.strokeStyle = isRad ? 'rgba(48, 38, 22, 0.42)' : 'rgba(22, 16, 18, 0.48)';
    gCtx.lineWidth = (widthWorld + 1.6) * scalePx;
    gCtx.stroke();
    // Rich worn earth / ash path
    trace();
    gCtx.strokeStyle = isRad ? 'rgba(166, 138, 86, 0.72)' : 'rgba(122, 95, 80, 0.72)';
    gCtx.lineWidth = widthWorld * scalePx;
    gCtx.stroke();
    gCtx.restore();
  };

  // Paint sculpted high-ground cliff plateaus matching the 4 user-drawn yellow polygons
  for (const plat of HIGH_GROUND_PLATEAUS) {
    const isRad = plat.side === 'radiant';
    const tracePoly = () => {
      gCtx.beginPath();
      plat.polygon.forEach((pt, idx) => {
        const p = worldToPx(pt.x, pt.z);
        if (idx === 0) gCtx.moveTo(p.px, p.py);
        else gCtx.lineTo(p.px, p.py);
      });
      gCtx.closePath();
    };

    // Wide outer rocky cliff apron & ambient drop shadow
    gCtx.save();
    gCtx.lineJoin = 'round';
    tracePoly();
    gCtx.strokeStyle = isRad ? 'rgba(66, 62, 52, 0.65)' : 'rgba(28, 22, 22, 0.72)';
    gCtx.lineWidth = 10 * scalePx;
    gCtx.stroke();

    tracePoly();
    gCtx.strokeStyle = isRad ? 'rgba(116, 108, 88, 0.85)' : 'rgba(62, 52, 52, 0.88)';
    gCtx.lineWidth = 5.5 * scalePx;
    gCtx.stroke();

    // Elevated plateau crest fill
    tracePoly();
    gCtx.fillStyle = isRad ? 'rgba(74, 114, 48, 0.96)' : 'rgba(72, 54, 54, 0.96)';
    gCtx.fill();

    // Subtle crisp rim highlight along the high-ground ledge
    tracePoly();
    gCtx.strokeStyle = isRad ? 'rgba(218, 238, 162, 0.42)' : 'rgba(249, 115, 22, 0.34)';
    gCtx.lineWidth = 2.6;
    gCtx.stroke();
    gCtx.restore();
  }

  // Paint all winding Radiant & Dire jungle footpaths from shared single source of truth
  for (const trail of JUNGLE_TRAILS) {
    paintTrail(trail.pts, trail.width, trail.isRad);
  }

  // Helper to paint dirt/cobblestone lane with rich borders
  const paintLane = (pts: [number, number][], widthWorld: number) => {
    gCtx.lineJoin = 'round';
    gCtx.lineCap = 'round';

    // Deep soft outer shoulder shadow
    gCtx.beginPath();
    pts.forEach(([x, z], idx) => {
      const p = worldToPx(x, z);
      if (idx === 0) gCtx.moveTo(p.px, p.py);
      else gCtx.lineTo(p.px, p.py);
    });
    gCtx.strokeStyle = 'rgba(42, 34, 24, 0.42)';
    gCtx.lineWidth = (widthWorld + 4.4) * scalePx;
    gCtx.stroke();

    // Warm worn gravel verge
    gCtx.strokeStyle = 'rgba(130, 110, 78, 0.55)';
    gCtx.lineWidth = (widthWorld + 2.2) * scalePx;
    gCtx.stroke();

    // Main worn Lordaeron dirt & cobblestone lane surface
    const laneGrad = gCtx.createLinearGradient(0, gSize, gSize, 0);
    laneGrad.addColorStop(0.0, '#9b8356');
    laneGrad.addColorStop(0.45, '#846e48');
    laneGrad.addColorStop(0.55, '#6a5649');
    laneGrad.addColorStop(1.0, '#55443a');
    gCtx.strokeStyle = laneGrad;
    gCtx.lineWidth = widthWorld * scalePx;
    gCtx.stroke();

    // Soft cobblestone flagstones center strip
    gCtx.strokeStyle = 'rgba(188, 178, 154, 0.1)';
    gCtx.lineWidth = widthWorld * 0.58 * scalePx;
    gCtx.setLineDash([7, 10]);
    gCtx.stroke();
    gCtx.setLineDash([]);

    gCtx.strokeStyle = 'rgba(24, 20, 18, 0.12)';
    gCtx.lineWidth = widthWorld * 0.86 * scalePx;
    gCtx.setLineDash([3, 18]);
    gCtx.stroke();
    gCtx.setLineDash([]);
  };

  // Three lanes across 3x map
  paintLane([[-108, 108], [108, -108]], 14.5); // Mid
  paintLane([[-108, 108], [-108, -102], [-102, -108], [108, -108]], 13.0); // Top
  paintLane([[-108, 108], [102, 108], [108, 102], [108, -108]], 13.0); // Bot

  // Radiant base terrace grand stone plaza (raised +2.55 high ground!)
  const radP = worldToPx(RADIANT_ANCIENT_POS.x, RADIANT_ANCIENT_POS.z);
  const baseR = 46 * scalePx;
  const radGrad = gCtx.createRadialGradient(radP.px, radP.py, baseR * 0.08, radP.px, radP.py, baseR);
  radGrad.addColorStop(0, '#858f78');
  radGrad.addColorStop(0.45, '#6b7560');
  radGrad.addColorStop(0.68, '#555e4c');
  radGrad.addColorStop(0.84, '#414a39');
  radGrad.addColorStop(1, 'rgba(43, 74, 42, 0)');
  gCtx.fillStyle = radGrad;
  gCtx.beginPath();
  gCtx.arc(radP.px, radP.py, baseR, 0, Math.PI * 2);
  gCtx.fill();

  // Muted bronze inlaid rings in Radiant fortress
  gCtx.strokeStyle = 'rgba(196, 170, 102, 0.4)';
  gCtx.lineWidth = 5;
  gCtx.beginPath();
  gCtx.arc(radP.px, radP.py, 15 * scalePx, 0, Math.PI * 2);
  gCtx.stroke();
  gCtx.lineWidth = 3.5;
  gCtx.beginPath();
  gCtx.arc(radP.px, radP.py, 26 * scalePx, 0, Math.PI * 2);
  gCtx.stroke();
  gCtx.strokeStyle = 'rgba(90, 168, 138, 0.22)';
  gCtx.lineWidth = 2.5;
  gCtx.beginPath();
  gCtx.arc(radP.px, radP.py, 32 * scalePx, 0, Math.PI * 2);
  gCtx.stroke();

  // Dire base terrace obsidian fortress plaza + glowing magma fissures
  const dirP = worldToPx(DIRE_ANCIENT_POS.x, DIRE_ANCIENT_POS.z);
  const dirGrad = gCtx.createRadialGradient(dirP.px, dirP.py, baseR * 0.08, dirP.px, dirP.py, baseR);
  dirGrad.addColorStop(0, '#583f3f');
  dirGrad.addColorStop(0.45, '#443133');
  dirGrad.addColorStop(0.7, '#362629');
  dirGrad.addColorStop(0.86, '#2b1e21');
  dirGrad.addColorStop(1, 'rgba(41, 31, 35, 0)');
  gCtx.fillStyle = dirGrad;
  gCtx.beginPath();
  gCtx.arc(dirP.px, dirP.py, baseR, 0, Math.PI * 2);
  gCtx.fill();

  gCtx.strokeStyle = 'rgba(249, 92, 46, 0.58)';
  gCtx.lineWidth = 6;
  gCtx.beginPath();
  gCtx.arc(dirP.px, dirP.py, 15 * scalePx, 0, Math.PI * 2);
  gCtx.stroke();
  gCtx.lineWidth = 4;
  gCtx.beginPath();
  gCtx.arc(dirP.px, dirP.py, 26 * scalePx, 0, Math.PI * 2);
  gCtx.stroke();
  gCtx.strokeStyle = 'rgba(239, 68, 68, 0.32)';
  gCtx.lineWidth = 3;
  gCtx.beginPath();
  gCtx.arc(dirP.px, dirP.py, 32 * scalePx, 0, Math.PI * 2);
  gCtx.stroke();

  // Radiant / Dire glowing radial magma / rune veins
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    gCtx.strokeStyle = 'rgba(249, 94, 42, 0.45)';
    gCtx.lineWidth = 4;
    gCtx.beginPath();
    gCtx.moveTo(dirP.px + Math.cos(a) * 8 * scalePx, dirP.py + Math.sin(a) * 8 * scalePx);
    gCtx.lineTo(dirP.px + Math.cos(a + 0.14) * 26 * scalePx, dirP.py + Math.sin(a + 0.14) * 26 * scalePx);
    gCtx.stroke();

    gCtx.strokeStyle = 'rgba(110, 231, 183, 0.35)';
    gCtx.beginPath();
    gCtx.moveTo(radP.px + Math.cos(a) * 8 * scalePx, radP.py + Math.sin(a) * 8 * scalePx);
    gCtx.lineTo(radP.px + Math.cos(a) * 26 * scalePx, radP.py + Math.sin(a) * 26 * scalePx);
    gCtx.stroke();
  }

  // Neutral jungle camp earthy clearings
  for (const camp of NEUTRAL_CAMPS) {
    const cp = worldToPx(camp.pos.x, camp.pos.z);
    const cr = camp.clearingRadius * scalePx;
    const isAncient = camp.tier === 'ancient';
    const isRad = camp.side === 'radiant';
    const campGrad = gCtx.createRadialGradient(cp.px, cp.py, cr * 0.12, cp.px, cp.py, cr);
    if (isAncient) {
      campGrad.addColorStop(0, isRad ? 'rgba(132, 114, 82, 0.9)' : 'rgba(98, 72, 58, 0.9)');
      campGrad.addColorStop(0.62, isRad ? 'rgba(96, 84, 58, 0.65)' : 'rgba(68, 50, 42, 0.65)');
    } else {
      campGrad.addColorStop(0, isRad ? 'rgba(122, 108, 76, 0.85)' : 'rgba(84, 65, 55, 0.85)');
      campGrad.addColorStop(0.6, isRad ? 'rgba(86, 80, 52, 0.55)' : 'rgba(58, 44, 38, 0.55)');
    }
    campGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    gCtx.fillStyle = campGrad;
    gCtx.beginPath();
    gCtx.arc(cp.px, cp.py, cr, 0, Math.PI * 2);
    gCtx.fill();

    // Subtle camp spawn-box ring
    gCtx.strokeStyle = isAncient ? 'rgba(245, 158, 11, 0.34)' : 'rgba(217, 174, 102, 0.24)';
    gCtx.lineWidth = isAncient ? 4 : 2.5;
    gCtx.setLineDash(isAncient ? [10, 6] : [6, 8]);
    gCtx.beginPath();
    gCtx.arc(cp.px, cp.py, cr * 0.64, 0, Math.PI * 2);
    gCtx.stroke();
    gCtx.setLineDash([]);
  }

  // Both Roshan pits (dark volcanic basins)
  for (const pit of ROSHAN_PITS) {
    const pp = worldToPx(pit.pos.x, pit.pos.z);
    const pr = ROSHAN_PIT_RADIUS * 1.2 * scalePx;
    const pitGrad = gCtx.createRadialGradient(pp.px, pp.py, pr * 0.1, pp.px, pp.py, pr);
    pitGrad.addColorStop(0, 'rgba(42, 26, 22, 0.94)');
    pitGrad.addColorStop(0.7, 'rgba(54, 34, 30, 0.65)');
    pitGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    gCtx.fillStyle = pitGrad;
    gCtx.beginPath();
    gCtx.arc(pp.px, pp.py, pr, 0, Math.PI * 2);
    gCtx.fill();
  }

  // Both Lotus Pools (teal mossy stone clearings)
  for (const pool of LOTUS_POOLS) {
    const lp = worldToPx(pool.pos.x, pool.pos.z);
    const lr = 8.4 * scalePx;
    const lGrad = gCtx.createRadialGradient(lp.px, lp.py, lr * 0.15, lp.px, lp.py, lr);
    lGrad.addColorStop(0, 'rgba(32, 118, 128, 0.9)');
    lGrad.addColorStop(0.65, 'rgba(58, 96, 82, 0.55)');
    lGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    gCtx.fillStyle = lGrad;
    gCtx.beginPath();
    gCtx.arc(lp.px, lp.py, lr, 0, Math.PI * 2);
    gCtx.fill();
  }

  // Both Twin Gate Portals (arcane stone pads)
  for (const gate of PORTAL_GATES) {
    const gp = worldToPx(gate.pos.x, gate.pos.z);
    const gr = 8.0 * scalePx;
    const pGrad = gCtx.createRadialGradient(gp.px, gp.py, gr * 0.12, gp.px, gp.py, gr);
    pGrad.addColorStop(0, 'rgba(130, 46, 58, 0.85)');
    pGrad.addColorStop(0.6, 'rgba(68, 54, 62, 0.55)');
    pGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    gCtx.fillStyle = pGrad;
    gCtx.beginPath();
    gCtx.arc(gp.px, gp.py, gr, 0, Math.PI * 2);
    gCtx.fill();
  }

  // Soft atmospheric outer boundary
  const edgeGrad = gCtx.createRadialGradient(gSize / 2, gSize / 2, gSize * 0.33, gSize / 2, gSize / 2, gSize * 0.56);
  edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
  edgeGrad.addColorStop(1, 'rgba(22, 28, 34, 0.44)');
  gCtx.fillStyle = edgeGrad;
  gCtx.fillRect(0, 0, gSize, gSize);

  const groundAlbedo = new THREE.CanvasTexture(gCanvas);
  groundAlbedo.colorSpace = THREE.SRGBColorSpace;
  groundAlbedo.anisotropy = maxAnisotropy;

  // 2. Ground roughness map (linear) — matte foliage/grass, slightly smoother stone lanes & wet riverbanks
  const rCanvas = document.createElement('canvas');
  rCanvas.width = 512;
  rCanvas.height = 512;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#e0e0e0';
  rCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 520; i++) {
    const x = hash2(i, 9.1) * 512;
    const y = hash2(i, 3.7) * 512;
    const v = 175 + Math.floor(hash2(i, 6.4) * 65);
    rCtx.fillStyle = `rgb(${v},${v},${v})`;
    rCtx.beginPath();
    rCtx.arc(x, y, 4 + hash2(i, 2.2) * 16, 0, Math.PI * 2);
    rCtx.fill();
  }
  // Smooth wet river trough
  rCtx.strokeStyle = '#5a5a5a';
  rCtx.lineWidth = (24 / ARENA_GROUND_SIZE) * 512;
  rCtx.lineJoin = 'round';
  rCtx.beginPath();
  RIVER_PATH.forEach((pt, idx) => {
    const rx = ((pt.x + ARENA_GROUND_SIZE / 2) / ARENA_GROUND_SIZE) * 512;
    const rz = ((pt.z + ARENA_GROUND_SIZE / 2) / ARENA_GROUND_SIZE) * 512;
    if (idx === 0) rCtx.moveTo(rx, rz);
    else rCtx.lineTo(rx, rz);
  });
  rCtx.stroke();

  const groundRoughness = new THREE.CanvasTexture(rCanvas);
  groundRoughness.anisotropy = maxAnisotropy;

  // 3. Water caustic / ripple texture (calm deep slate-teal, zero eye glare)
  const wCanvas = document.createElement('canvas');
  wCanvas.width = 256;
  wCanvas.height = 256;
  const wCtx = wCanvas.getContext('2d')!;
  const wGrad = wCtx.createLinearGradient(0, 0, 256, 256);
  wGrad.addColorStop(0, '#185770');
  wGrad.addColorStop(0.5, '#22738f');
  wGrad.addColorStop(1, '#13465a');
  wCtx.fillStyle = wGrad;
  wCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 95; i++) {
    const x = hash2(i, 5.2) * 256;
    const y = hash2(i, 7.8) * 256;
    const w = 16 + hash2(i, 1.9) * 58;
    wCtx.strokeStyle = hash2(i, 4.4) > 0.45 ? 'rgba(148, 198, 210, 0.16)' : 'rgba(92, 152, 168, 0.11)';
    wCtx.lineWidth = hash2(i, 2.7) > 0.7 ? 2.2 : 1.4;
    wCtx.beginPath();
    wCtx.ellipse(x, y, w, 3.5 + hash2(i, 3.1) * 5.5, 0.18, 0, Math.PI * 2);
    wCtx.stroke();
  }
  const waterTexture = new THREE.CanvasTexture(wCanvas);
  waterTexture.colorSpace = THREE.SRGBColorSpace;
  waterTexture.wrapS = THREE.RepeatWrapping;
  waterTexture.wrapT = THREE.RepeatWrapping;
  waterTexture.repeat.set(16, 3);
  waterTexture.anisotropy = maxAnisotropy;

  // 4. Radiant carved stone masonry texture
  const sCanvas = document.createElement('canvas');
  sCanvas.width = 256;
  sCanvas.height = 256;
  const sCtx = sCanvas.getContext('2d')!;
  sCtx.fillStyle = '#9e9b8f';
  sCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const offset = row % 2 === 0 ? 0 : 32;
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + offset;
      const shade = 140 + Math.floor(hash2(row * 10 + col, 1.7) * 26);
      sCtx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 14})`;
      sCtx.fillRect(x + 2, y + 2, 60, 28);
    }
  }
  const radiantStone = new THREE.CanvasTexture(sCanvas);
  radiantStone.colorSpace = THREE.SRGBColorSpace;
  radiantStone.wrapS = THREE.RepeatWrapping;
  radiantStone.wrapT = THREE.RepeatWrapping;
  radiantStone.anisotropy = maxAnisotropy;

  // 5. Dire obsidian stone with ember veins
  const oCanvas = document.createElement('canvas');
  oCanvas.width = 256;
  oCanvas.height = 256;
  const oCtx = oCanvas.getContext('2d')!;
  oCtx.fillStyle = '#262022';
  oCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const offset = row % 2 === 0 ? 0 : 32;
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + offset;
      const shade = 40 + Math.floor(hash2(row * 10 + col, 4.3) * 26);
      oCtx.fillStyle = `rgb(${shade + 8}, ${shade}, ${shade + 4})`;
      oCtx.fillRect(x + 2, y + 2, 60, 28);
    }
  }
  // Glowing lava mortar accents
  oCtx.strokeStyle = 'rgba(235, 78, 36, 0.45)';
  oCtx.lineWidth = 2;
  oCtx.beginPath();
  oCtx.moveTo(0, 64);
  oCtx.lineTo(128, 64);
  oCtx.lineTo(192, 128);
  oCtx.lineTo(256, 128);
  oCtx.stroke();
  const direObsidian = new THREE.CanvasTexture(oCanvas);
  direObsidian.colorSpace = THREE.SRGBColorSpace;
  direObsidian.wrapS = THREE.RepeatWrapping;
  direObsidian.wrapT = THREE.RepeatWrapping;
  direObsidian.anisotropy = maxAnisotropy;

  // 6. Soft radial contact shadow sprite
  const cCanvas = document.createElement('canvas');
  cCanvas.width = 128;
  cCanvas.height = 128;
  const cCtx = cCanvas.getContext('2d')!;
  const cGrad = cCtx.createRadialGradient(64, 64, 4, 64, 64, 60);
  cGrad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  cGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
  cGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  cCtx.fillStyle = cGrad;
  cCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(cCanvas);

  // 7. High-resolution Broodmother Spin Web (512x512 alpha silk canopy with catenary spirals & dew)
  const wSize = 512;
  const webCanvas = document.createElement('canvas');
  webCanvas.width = wSize;
  webCanvas.height = wSize;
  const webCtx = webCanvas.getContext('2d')!;
  const wCx = wSize / 2;
  const wCy = wSize / 2;
  const wMaxR = wSize * 0.485;

  // Soft uneven pearlescent gossamer silk mist pooling near the center
  const wVeil = webCtx.createRadialGradient(wCx, wCy, wSize * 0.02, wCx, wCy, wMaxR);
  wVeil.addColorStop(0.0, 'rgba(241, 245, 249, 0.34)');
  wVeil.addColorStop(0.28, 'rgba(226, 232, 240, 0.16)');
  wVeil.addColorStop(0.66, 'rgba(203, 213, 225, 0.06)');
  wVeil.addColorStop(1.0, 'rgba(203, 213, 225, 0)');
  webCtx.fillStyle = wVeil;
  webCtx.beginPath();
  webCtx.arc(wCx, wCy, wMaxR, 0, Math.PI * 2);
  webCtx.fill();

  const spokes = 16;
  const spokeAngles: number[] = [];
  const spokeRadii: number[] = [];
  for (let i = 0; i < spokes; i++) {
    const jitterAng = (hash2(i, 19.3) - 0.5) * 0.14;
    const ang = (i / spokes) * Math.PI * 2 + jitterAng;
    // Alternate slightly longer primary anchors with shorter secondary anchors
    const isMain = i % 2 === 0;
    const r = wMaxR * (isMain ? 0.9 + hash2(i, 23.1) * 0.09 : 0.78 + hash2(i, 29.7) * 0.12);
    spokeAngles.push(ang);
    spokeRadii.push(r);
  }

  // Secondary wispy gossamer triangles near anchor forks
  webCtx.fillStyle = 'rgba(226, 232, 240, 0.08)';
  for (let i = 0; i < spokes; i += 2) {
    const next = (i + 1) % spokes;
    const a0 = spokeAngles[i];
    const a1 = spokeAngles[next];
    const r0 = spokeRadii[i] * 0.84;
    const r1 = spokeRadii[next] * 0.82;
    webCtx.beginPath();
    webCtx.moveTo(wCx + Math.cos(a0) * r0 * 0.42, wCy + Math.sin(a0) * r0 * 0.42);
    webCtx.lineTo(wCx + Math.cos(a0) * r0, wCy + Math.sin(a0) * r0);
    webCtx.lineTo(wCx + Math.cos(a1) * r1, wCy + Math.sin(a1) * r1);
    webCtx.closePath();
    webCtx.fill();
  }

  // Draw concentric sagging catenary spiral rings between adjacent radial anchors
  const rings = 10;
  for (let rIdx = 1; rIdx <= rings; rIdx++) {
    const t = rIdx / rings;
    const ringAlpha = rIdx <= 2 ? 0.72 : Math.max(0.24, 0.68 - t * 0.34);
    webCtx.strokeStyle = `rgba(241, 245, 249, ${ringAlpha.toFixed(2)})`;
    webCtx.lineWidth = rIdx === rings ? 1.8 : rIdx % 3 === 0 ? 1.65 : 1.15;
    webCtx.beginPath();
    for (let i = 0; i < spokes; i++) {
      const next = (i + 1) % spokes;
      const a0 = spokeAngles[i];
      const a1 = spokeAngles[next];
      // Slight spiral skew + organic radius jitter
      const frac0 = t * (0.94 + hash2(i, rIdx * 3.1) * 0.11);
      const frac1 = (t + 0.015 / rings) * (0.94 + hash2(next, rIdx * 3.1) * 0.11);
      const rad0 = spokeRadii[i] * frac0;
      const rad1 = spokeRadii[next] * frac1;
      const x0 = wCx + Math.cos(a0) * rad0;
      const y0 = wCy + Math.sin(a0) * rad0;
      const x1 = wCx + Math.cos(a1) * rad1;
      const y1 = wCy + Math.sin(a1) * rad1;
      // Midpoint pulled inward to create natural catenary spiderweb sag
      let dA = a1 - a0;
      if (dA < -Math.PI) dA += Math.PI * 2;
      if (dA > Math.PI) dA -= Math.PI * 2;
      const midA = a0 + dA * 0.5;
      const sag = 0.8 + (rIdx % 2 === 0 ? 0.02 : 0.0);
      const midR = ((rad0 + rad1) * 0.5) * sag;
      const cpx = wCx + Math.cos(midA) * midR;
      const cpy = wCy + Math.sin(midA) * midR;
      if (i === 0) webCtx.moveTo(x0, y0);
      webCtx.quadraticCurveTo(cpx, cpy, x1, y1);
    }
    webCtx.closePath();
    webCtx.stroke();
  }

  // Draw radial silk anchor spokes (main + delicate secondary)
  for (let i = 0; i < spokes; i++) {
    const isMain = i % 2 === 0;
    const ang = spokeAngles[i];
    const r = spokeRadii[i];
    const xEnd = wCx + Math.cos(ang) * r;
    const yEnd = wCy + Math.sin(ang) * r;
    const sGrad = webCtx.createLinearGradient(wCx, wCy, xEnd, yEnd);
    sGrad.addColorStop(0.0, 'rgba(248, 250, 252, 0.92)');
    sGrad.addColorStop(0.7, isMain ? 'rgba(241, 245, 249, 0.78)' : 'rgba(226, 232, 240, 0.52)');
    sGrad.addColorStop(1.0, 'rgba(203, 213, 225, 0.0)');
    webCtx.strokeStyle = sGrad;
    webCtx.lineWidth = isMain ? 2.5 : 1.35;
    webCtx.beginPath();
    webCtx.moveTo(wCx, wCy);
    const midBend = (hash2(i, 41.2) - 0.5) * 14;
    const px = wCx + Math.cos(ang) * (r * 0.5) - Math.sin(ang) * midBend;
    const py = wCy + Math.sin(ang) * (r * 0.5) + Math.cos(ang) * midBend;
    webCtx.quadraticCurveTo(px, py, xEnd, yEnd);
    webCtx.stroke();
  }

  // Tight central silk hub nest
  webCtx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
  webCtx.lineWidth = 1.4;
  webCtx.beginPath();
  for (let s = 0; s < 56; s++) {
    const a = s * 0.48;
    const rr = 3 + s * 0.42;
    const px = wCx + Math.cos(a) * rr;
    const py = wCy + Math.sin(a) * rr;
    if (s === 0) webCtx.moveTo(px, py);
    else webCtx.lineTo(px, py);
  }
  webCtx.stroke();

  // Glistening moonlight dew droplets scattered on strand intersections
  for (let i = 0; i < 64; i++) {
    const sp = Math.floor(hash2(i, 53.7) * spokes);
    const rf = 0.22 + hash2(i, 61.9) * 0.7;
    const ang = spokeAngles[sp];
    const dist = spokeRadii[sp] * rf;
    const dx = wCx + Math.cos(ang) * dist;
    const dy = wCy + Math.sin(ang) * dist;
    const dr = 1.8 + hash2(i, 67.3) * 3.0;
    const dGrad = webCtx.createRadialGradient(dx, dy, 0.2, dx, dy, dr * 2.1);
    dGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    dGrad.addColorStop(0.4, 'rgba(186, 230, 253, 0.55)');
    dGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    webCtx.fillStyle = dGrad;
    webCtx.beginPath();
    webCtx.arc(dx, dy, dr * 2.1, 0, Math.PI * 2);
    webCtx.fill();
  }

  const broodWeb = new THREE.CanvasTexture(webCanvas);
  broodWeb.colorSpace = THREE.SRGBColorSpace;
  broodWeb.anisotropy = maxAnisotropy;

  return {
    groundAlbedo,
    groundRoughness,
    waterTexture,
    radiantStone,
    direObsidian,
    contactShadow,
    broodWeb,
    dispose: () => {
      groundAlbedo.dispose();
      groundRoughness.dispose();
      waterTexture.dispose();
      radiantStone.dispose();
      direObsidian.dispose();
      contactShadow.dispose();
      broodWeb.dispose();
    },
  };
}
