import {
  MAP_HALF,
  resolvePlateauCliffMove,
  signedDistToPoly,
  BASE_PLATEAUS,
  HIGH_GROUND_PLATEAUS,
  baseStairBlendFactor,
  stairBlendFactor,
} from './constants';
import { Vec2 } from './types';

export interface NavStructure {
  x: number;
  z: number;
  radius: number;
}

export interface NavTreeChecker {
  isTreeBlocking: (x: number, z: number, pad: number) => boolean;
}

const CELL_SIZE = 3.5;
const GRID_MIN = -MAP_HALF;
const GRID_SIZE = Math.ceil((MAP_HALF * 2) / CELL_SIZE) + 1;
const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;

// 8-direction neighbor offsets (cardinals + diagonals)
const DIRS: ReadonlyArray<[number, number, number]> = [
  [1, 0, 1.0],
  [-1, 0, 1.0],
  [0, 1, 1.0],
  [0, -1, 1.0],
  [1, 1, 1.41421356],
  [1, -1, 1.41421356],
  [-1, 1, 1.41421356],
  [-1, -1, 1.41421356],
];

/**
 * Fast A* navigation grid tailored to the Dota 3D terrain:
 * - Precomputes static plateau/fortress cliff-wall edge permissions (exact match to resolvePlateauCliffMove!)
 * - Supports dynamic structure masks (towers, barracks, ancient) updated only when buildings fall
 * - Checks live standing trees on the fly so chopped trees immediately open shortcuts
 * - Simplifies paths via line-of-walk string pulling for smooth natural Dota movement
 */
export class NavGrid {
  // Bitmask of passable directions for each cell (bits 0..7 match DIRS)
  private readonly edgePass = new Uint8Array(TOTAL_CELLS);
  // Precomputed static cliff proximity penalty so paths hug wide staircases smoothly
  private readonly structBlocked = new Uint8Array(TOTAL_CELLS);
  private readonly structNear = new Uint8Array(TOTAL_CELLS);

  // Reusable A* scratch buffers (zero GC per search!)
  private readonly gScore = new Float32Array(TOTAL_CELLS);
  private readonly fScore = new Float32Array(TOTAL_CELLS);
  private readonly parent = new Int32Array(TOTAL_CELLS);
  private readonly visitGen = new Uint32Array(TOTAL_CELLS);
  private readonly closedGen = new Uint32Array(TOTAL_CELLS);
  private readonly heapNodes = new Int32Array(TOTAL_CELLS);
  private readonly heapF = new Float32Array(TOTAL_CELLS);
  private heapLen = 0;
  private gen = 1;

  constructor() {
    this.bakeStaticEdges();
  }

  private idx(cx: number, cz: number): number {
    return cz * GRID_SIZE + cx;
  }

  private worldToCell(wx: number, wz: number): [number, number] {
    const cx = Math.max(0, Math.min(GRID_SIZE - 1, Math.round((wx - GRID_MIN) / CELL_SIZE)));
    const cz = Math.max(0, Math.min(GRID_SIZE - 1, Math.round((wz - GRID_MIN) / CELL_SIZE)));
    return [cx, cz];
  }

  private cellToWorld(cx: number, cz: number): Vec2 {
    return {
      x: GRID_MIN + cx * CELL_SIZE,
      z: GRID_MIN + cz * CELL_SIZE,
    };
  }

  private isEdgeCliffClear(ax: number, az: number, bx: number, bz: number): boolean {
    const steps = 2;
    let px = ax;
    let pz = az;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const nx = ax + (bx - ax) * t;
      const nz = az + (bz - az) * t;
      const res = resolvePlateauCliffMove(px, pz, nx, nz);
      if (Math.hypot(res.x - nx, res.z - nz) > 0.28) return false;
      px = nx;
      pz = nz;
    }
    return true;
  }

  private bakeStaticEdges() {
    for (let cz = 0; cz < GRID_SIZE; cz++) {
      const wz = GRID_MIN + cz * CELL_SIZE;
      for (let cx = 0; cx < GRID_SIZE; cx++) {
        const wx = GRID_MIN + cx * CELL_SIZE;
        let mask = 0;
        for (let d = 0; d < 8; d++) {
          const ncx = cx + DIRS[d][0];
          const ncz = cz + DIRS[d][1];
          if (ncx < 0 || ncx >= GRID_SIZE || ncz < 0 || ncz >= GRID_SIZE) continue;
          const nwx = GRID_MIN + ncx * CELL_SIZE;
          const nwz = GRID_MIN + ncz * CELL_SIZE;
          // Out-of-bounds margin matching MAP_HALF - 2
          if (Math.abs(nwx) > MAP_HALF - 2 || Math.abs(nwz) > MAP_HALF - 2) continue;
          if (!this.isEdgeCliffClear(wx, wz, nwx, nwz)) continue;
          // Prevent diagonal corner cutting through impassable cliff edges
          if (d >= 4) {
            const c1x = GRID_MIN + ncx * CELL_SIZE;
            const c1z = wz;
            const c2x = wx;
            const c2z = GRID_MIN + ncz * CELL_SIZE;
            if (!this.isEdgeCliffClear(wx, wz, c1x, c1z) || !this.isEdgeCliffClear(wx, wz, c2x, c2z)) {
              continue;
            }
          }
          mask |= 1 << d;
        }
        this.edgePass[this.idx(cx, cz)] = mask;
      }
    }
  }

  /** Rebuild dynamic structure occupancy (call once on match start and whenever a building dies). */
  public updateStructures(structures: NavStructure[], heroRadius = 1.05) {
    this.structBlocked.fill(0);
    this.structNear.fill(0);
    for (let i = 0; i < structures.length; i++) {
      const s = structures[i];
      const blockR = s.radius + heroRadius + 0.15;
      const nearR = blockR + 2.6;
      const minCx = Math.max(0, Math.floor((s.x - nearR - GRID_MIN) / CELL_SIZE));
      const maxCx = Math.min(GRID_SIZE - 1, Math.ceil((s.x + nearR - GRID_MIN) / CELL_SIZE));
      const minCz = Math.max(0, Math.floor((s.z - nearR - GRID_MIN) / CELL_SIZE));
      const maxCz = Math.min(GRID_SIZE - 1, Math.ceil((s.z + nearR - GRID_MIN) / CELL_SIZE));
      for (let cz = minCz; cz <= maxCz; cz++) {
        const wz = GRID_MIN + cz * CELL_SIZE;
        for (let cx = minCx; cx <= maxCx; cx++) {
          const wx = GRID_MIN + cx * CELL_SIZE;
          const d = Math.hypot(wx - s.x, wz - s.z);
          const id = this.idx(cx, cz);
          if (d < blockR) this.structBlocked[id] = 1;
          else if (d < nearR) this.structNear[id] = 1;
        }
      }
    }
  }

  private isNearCliffLip(wx: number, wz: number): boolean {
    if (baseStairBlendFactor(wx, wz) > 0.35 || stairBlendFactor(wx, wz) > 0.35) return false;
    for (let i = 0; i < BASE_PLATEAUS.length; i++) {
      const sd = signedDistToPoly(wx, wz, BASE_PLATEAUS[i].polygon);
      if (Math.abs(sd + 1.8) < 1.2) return true;
    }
    for (let i = 0; i < HIGH_GROUND_PLATEAUS.length; i++) {
      const sd = signedDistToPoly(wx, wz, HIGH_GROUND_PLATEAUS[i].polygon);
      if (Math.abs(sd) < 1.1) return true;
    }
    return false;
  }

  private heapPush(node: number, f: number) {
    let i = this.heapLen++;
    this.heapNodes[i] = node;
    this.heapF[i] = f;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.heapF[p] <= f) break;
      this.heapNodes[i] = this.heapNodes[p];
      this.heapF[i] = this.heapF[p];
      this.heapNodes[p] = node;
      this.heapF[p] = f;
      i = p;
    }
  }

  private heapPop(): number {
    const top = this.heapNodes[0];
    const last = --this.heapLen;
    if (last > 0) {
      const node = this.heapNodes[last];
      const f = this.heapF[last];
      this.heapNodes[0] = node;
      this.heapF[0] = f;
      let i = 0;
      while (true) {
        const l = (i << 1) + 1;
        const r = l + 1;
        let smallest = i;
        if (l < last && this.heapF[l] < this.heapF[smallest]) smallest = l;
        if (r < last && this.heapF[r] < this.heapF[smallest]) smallest = r;
        if (smallest === i) break;
        const tn = this.heapNodes[i];
        const tf = this.heapF[i];
        this.heapNodes[i] = this.heapNodes[smallest];
        this.heapF[i] = this.heapF[smallest];
        this.heapNodes[smallest] = tn;
        this.heapF[smallest] = tf;
        i = smallest;
      }
    }
    return top;
  }

  /** Fast line-of-walk check against cliffs, structures & live trees. */
  public hasLineOfWalk(
    ax: number,
    az: number,
    bx: number,
    bz: number,
    trees: NavTreeChecker,
    treePad = 1.15,
    ignoreStructuresNearGoal = false,
  ): boolean {
    const dist = Math.hypot(bx - ax, bz - az);
    if (dist < 0.2) return true;
    const steps = Math.max(2, Math.ceil(dist / 1.8));
    let px = ax;
    let pz = az;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const nx = ax + (bx - ax) * t;
      const nz = az + (bz - az) * t;
      const res = resolvePlateauCliffMove(px, pz, nx, nz);
      if (Math.hypot(res.x - nx, res.z - nz) > 0.26) return false;
      if (trees.isTreeBlocking(nx, nz, treePad)) return false;
      const [cx, cz] = this.worldToCell(nx, nz);
      const id = this.idx(cx, cz);
      if (this.structBlocked[id]) {
        if (!ignoreStructuresNearGoal || Math.hypot(nx - bx, nz - bz) > 4.2) {
          return false;
        }
      }
      px = nx;
      pz = nz;
    }
    return true;
  }

  private snapToWalkable(cx: number, cz: number, trees: NavTreeChecker, treePad: number): [number, number] {
    const id0 = this.idx(cx, cz);
    const w0 = this.cellToWorld(cx, cz);
    if (!this.structBlocked[id0] && this.edgePass[id0] !== 0 && !trees.isTreeBlocking(w0.x, w0.z, treePad)) {
      return [cx, cz];
    }
    for (let r = 1; r <= 6; r++) {
      let bestCx = cx;
      let bestCz = cz;
      let bestD = Infinity;
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const ncx = cx + dx;
          const ncz = cz + dz;
          if (ncx < 0 || ncx >= GRID_SIZE || ncz < 0 || ncz >= GRID_SIZE) continue;
          const nid = this.idx(ncx, ncz);
          if (this.structBlocked[nid] || this.edgePass[nid] === 0) continue;
          const nw = this.cellToWorld(ncx, ncz);
          if (trees.isTreeBlocking(nw.x, nw.z, treePad)) continue;
          const d = dx * dx + dz * dz;
          if (d < bestD) {
            bestD = d;
            bestCx = ncx;
            bestCz = ncz;
          }
        }
      }
      if (bestD < Infinity) return [bestCx, bestCz];
    }
    return [cx, cz];
  }

  /**
   * Compute a smooth, obstacle-free path from (sx, sz) to (gx, gz).
   * Returns a concise array of world-space waypoints ending at (gx, gz) (or closest walkable cell).
   */
  public findPath(
    sx: number,
    sz: number,
    gx: number,
    gz: number,
    trees: NavTreeChecker,
    treePad = 1.05,
    maxExpansions = 2600,
    ignoreStructuresNearGoal = false,
  ): Vec2[] {
    // Fast direct check: if straight line is completely clear, return single point!
    if (this.hasLineOfWalk(sx, sz, gx, gz, trees, treePad + 0.12, ignoreStructuresNearGoal)) {
      return [{ x: gx, z: gz }];
    }

    const [rawScx, rawScz] = this.worldToCell(sx, sz);
    const [rawGcx, rawGcz] = this.worldToCell(gx, gz);
    const [scx, scz] = this.snapToWalkable(rawScx, rawScz, trees, treePad * 0.7);
    const [gcx, gcz] = this.snapToWalkable(rawGcx, rawGcz, trees, treePad);

    const startId = this.idx(scx, scz);
    const goalId = this.idx(gcx, gcz);
    if (startId === goalId) {
      return [this.cellToWorld(gcx, gcz)];
    }

    this.gen = (this.gen + 1) >>> 0;
    if (this.gen === 0) {
      this.visitGen.fill(0);
      this.closedGen.fill(0);
      this.gen = 1;
    }
    const gen = this.gen;
    this.heapLen = 0;

    const octile = (x: number, z: number): number => {
      const dx = Math.abs(x - gcx);
      const dz = Math.abs(z - gcz);
      return dx + dz + (1.41421356 - 2) * Math.min(dx, dz);
    };

    this.visitGen[startId] = gen;
    this.gScore[startId] = 0;
    const startH = octile(scx, scz);
    this.fScore[startId] = startH;
    this.parent[startId] = -1;
    this.heapPush(startId, startH);

    let bestNode = startId;
    let bestH = startH;
    let expansions = 0;
    let reached = false;

    while (this.heapLen > 0 && expansions < maxExpansions) {
      const cur = this.heapPop();
      if (this.closedGen[cur] === gen) continue;
      this.closedGen[cur] = gen;
      expansions++;

      if (cur === goalId) {
        reached = true;
        break;
      }

      const cx = cur % GRID_SIZE;
      const cz = (cur - cx) / GRID_SIZE;
      const curH = octile(cx, cz);
      if (curH < bestH) {
        bestH = curH;
        bestNode = cur;
      }

      const mask = this.edgePass[cur];
      const curG = this.gScore[cur];

      for (let d = 0; d < 8; d++) {
        if ((mask & (1 << d)) === 0) continue;
        const ncx = cx + DIRS[d][0];
        const ncz = cz + DIRS[d][1];
        const nid = this.idx(ncx, ncz);
        if (this.closedGen[nid] === gen) continue;
        if (nid !== goalId && this.structBlocked[nid]) continue;

        const nw = this.cellToWorld(ncx, ncz);
        // Check live standing trees (allow goal cell itself if standing next to a tree/rune)
        if (nid !== goalId && trees.isTreeBlocking(nw.x, nw.z, treePad)) continue;

        // Soft penalty near buildings & cliff lips so units take clean, wide routes
        let stepCost = DIRS[d][2];
        if (this.structNear[nid]) stepCost += 0.35;
        if (this.isNearCliffLip(nw.x, nw.z)) stepCost += 0.35;

        const tentG = curG + stepCost;
        if (this.visitGen[nid] !== gen || tentG < this.gScore[nid]) {
          this.visitGen[nid] = gen;
          this.gScore[nid] = tentG;
          const h = octile(ncx, ncz);
          const f = tentG + h * 1.04;
          this.fScore[nid] = f;
          this.parent[nid] = cur;
          this.heapPush(nid, f);
        }
      }
    }

    const endNode = reached ? goalId : bestNode;
    if (endNode === startId) {
      return [this.cellToWorld(gcx, gcz)];
    }

    // Reconstruct raw cell path
    const raw: Vec2[] = [];
    let trace = endNode;
    while (trace !== -1 && trace !== startId) {
      const tx = trace % GRID_SIZE;
      const tz = (trace - tx) / GRID_SIZE;
      raw.push(this.cellToWorld(tx, tz));
      trace = this.parent[trace];
    }
    raw.reverse();

    // Use exact destination coordinate if goal was reachable and unobstructed
    if (reached && !trees.isTreeBlocking(gx, gz, 0.7)) {
      const goalW = this.cellToWorld(gcx, gcz);
      if (Math.hypot(goalW.x - gx, goalW.z - gz) < CELL_SIZE) {
        raw[raw.length - 1] = { x: gx, z: gz };
      }
    }

    // String-pull smoothing: greedily skip intermediate waypoints with clear line-of-walk
    const smooth: Vec2[] = [];
    let anchorX = sx;
    let anchorZ = sz;
    let i = 0;
    while (i < raw.length) {
      let farthest = i;
      const limit = Math.min(raw.length - 1, i + 18);
      for (let j = limit; j > i; j--) {
        if (this.hasLineOfWalk(anchorX, anchorZ, raw[j].x, raw[j].z, trees, treePad * 0.95, ignoreStructuresNearGoal && j === raw.length - 1)) {
          farthest = j;
          break;
        }
      }
      smooth.push(raw[farthest]);
      anchorX = raw[farthest].x;
      anchorZ = raw[farthest].z;
      i = farthest + 1;
    }

    return smooth;
  }
}
