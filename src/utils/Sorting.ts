import { CubeFace } from '../enums/CubeFace';
import { Direction } from '../enums/Direction';
import { OffsetVector2D, Vector2D, Vector3D } from '../types/Vector';

// =============================================================================
// Isometric z-ordering — faithful port of Flash's RoomPlane depth system
// =============================================================================
//
// Flash (RoomPlane.as):
//   relativeDepth = max(cornerScreenZ) - originScreenZ
//   For floor: relativeDepth -= (location.z + min(0, leftSide.z, rightSide.z)) * 8
//   finalDepth  = relativeDepth + typeOffset + planeIndex / 1000
//   Sorted DESCENDING → higher finalDepth = rendered first = behind
//
// Here (Pixi.js, ascending sort → higher zIndex = in front):
//   depth      = (farCorner.x + farCorner.y) * S  (screen-depth ∝ x+y for fixed iso camera)
//   heightBonus = position.z * S * 8              (elevated tiles render in front of back walls)
//   zIndex     = BASE - depth + heightBonus - typeDepthOffset + faceOffset
//
// Flash type offsets (added to depth, sorted desc → smaller = more in front):
//   floor: 0.1 · S,  wall: 0.5 · S
// Pixi equivalents (subtracted from BASE → larger subtract = further behind):
//   D_FLOOR = 0.1 · S < D_WALL = 0.5 · S  → floor gets higher zIndex = more in front ✓
//
// "Far corner" = room-space corner with maximum (x + y).
// Using the far corner (not the near corner) is critical when GreedyMesher
// merges adjacent tiles into large quads: a 3×2 tile at (0,0) must sort behind
// a 1×1 tile at (2,1) (same region) rather than appearing in front of it.

const S    = 1000;           // zIndex units per tile
const SZ   = S * 8;          // height scale — matching Flash's ×8 factor
const BASE = 2_000_000_000;  // large offset so all zIndex values stay positive

<<<<<<< HEAD
// For a height map the planar anti-diagonal (x + y) already encodes depth:
// higher tiles sit further back, so they have a smaller x + y. z must therefore
// NOT override the planar order (that made a raised step draw in front of the
// lower step before it). It only breaks exact planar ties, nudging the taller
// tile slightly further back - mirroring Flash's small `- location.z * 8`.
const FLOOR_Z_WEIGHT = -0.01;

function floorOrder(position: Vector3D, size: Vector2D, door = false): number {
  if (door) return (position.x + position.y) * COMPARABLE_X_Y + PRIORITY_MULTIPLIER * PRIORITY_DOOR;
  // Per-tile fallback (back corner anti-diagonal) - the correct ordering for
  // merged rectangles is computed globally by floorDepths(); see its comment.
  const depth = position.x + position.y + position.z * FLOOR_Z_WEIGHT;
  return depth * COMPARABLE_X_Y + PRIORITY_MULTIPLIER * PRIORITY_FLOOR;
}

interface FloorMesh {
  position: Vector3D;
  size: Vector2D;
  door?: boolean;
}

// A single linear key (x+y, far corner, ...) can NOT depth-sort the greedy
// mesher's merged rectangles: two non-overlapping rectangles of different sizes
// can each require being drawn before the other depending on which thickness
// "lip" (+x / +y face) overlaps which neighbour. We therefore resolve the order
// topologically.
//
//   edge A => B  iff  B sits immediately in front of A (shares A's +x or +y edge)
//                  so A's lip / riser would otherwise cover B. This holds across
//                  height changes too - it is exactly what stacks stair steps.
//
// Each tile keeps its natural back-corner depth (x + y), but may only be pushed
// EARLIER (smaller depth) to satisfy a constraint - never later. Pushing a
// floor tile earlier is always safe: it stays below anything standing on it
// (furniture, avatars), so scene-wide depth sorting is preserved.
function floorDepths(tiles: FloorMesh[]): number[] {
  const n = tiles.length;
  const EPS = 1e-4;

  const x0 = tiles.map((t) => t.position.x);
  const x1 = tiles.map((t) => t.position.x + t.size.x);
  const y0 = tiles.map((t) => t.position.y);
  const y1 = tiles.map((t) => t.position.y + t.size.y);
  const base = tiles.map((t) => t.position.x + t.position.y + t.position.z * FLOOR_Z_WEIGHT);

  const successors: number[][] = Array.from({ length: n }, () => []);
  for (let a = 0; a < n; a++) {
    if (tiles[a].door) continue;
    for (let b = 0; b < n; b++) {
      if (a === b || tiles[b].door) continue;
      const overlapX = x0[a] < x1[b] - EPS && x0[b] < x1[a] - EPS;
      const overlapY = y0[a] < y1[b] - EPS && y0[b] < y1[a] - EPS;
      const touchPlusX = Math.abs(x0[b] - x1[a]) < EPS && overlapY; // B joins A's +x edge
      const touchPlusY = Math.abs(y0[b] - y1[a]) < EPS && overlapX; // B joins A's +y edge
      if (touchPlusX || touchPlusY) successors[a].push(b);
    }
  }

  const depth: Array<number | undefined> = new Array(n).fill(undefined);
  const onStack = new Array(n).fill(false);
  const resolve = (a: number): number => {
    if (depth[a] !== undefined) return depth[a]!;
    if (onStack[a]) return base[a]; // defensive: partitions never cycle
    onStack[a] = true;
    let d = base[a];
    for (const b of successors[a]) d = Math.min(d, resolve(b) - EPS);
    onStack[a] = false;
    depth[a] = d;
    return d;
  };

  return tiles.map((tile, index) => {
    if (tile.door) return floorOrder(tile.position, tile.size, true);
    return resolve(index) * COMPARABLE_X_Y + PRIORITY_MULTIPLIER * PRIORITY_FLOOR;
  });
=======
// Type depth offsets (smaller offset → higher zIndex → more in front)
const D_FLOOR = Math.round(S * 0.1); // 100
const D_WALL  = Math.round(S * 0.5); // 500

// Face sub-offsets within the same depth band (must be < D_FLOOR to not bleed across types)
const F_TOP   = 4;
const F_LEFT  = 2;
const F_RIGHT = 0;

function _faceOffset(face: CubeFace): number {
  if (face === CubeFace.TOP)   return F_TOP;
  if (face === CubeFace.LEFT)  return F_LEFT;
  return F_RIGHT;
>>>>>>> 722afece (Working on greedy meshing and zOrder)
}

function _zIndex(farX: number, farY: number, z: number, typeDepth: number, faceExtra: number): number {
  return BASE - Math.round((farX + farY) * S) + Math.round(z * SZ) - typeDepth + faceExtra;
}

// ──────────────────────────────────────────────────────────────────────────────
// Floor tiles
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Per-face z-order for a floor tile.
 *
 * Far corner = (position.x + size.x, position.y + size.y) — the tile corner
 * that is deepest in the isometric view (highest x+y in room space).
 * All three faces share this far corner; the face offset ranks them within it.
 */
export function floorFaceOrder(position: Vector3D, size: Vector2D, face: CubeFace, door = false): number {
  if (door) return _zIndex(position.x, position.y, position.z, D_FLOOR, _faceOffset(face));

  let farX: number, farY: number;
  if (face === CubeFace.LEFT) {
    // South panel: Y fixed at near edge (exact, not ceiled) so it sorts shallower than TOP/RIGHT.
    // farX ceiled so sub-tiles of the same integer group share the same depth band.
    farX = Math.ceil(position.x + size.x);
    farY = position.y;
  } else {
    // TOP and RIGHT: ceil both coordinates so all ×4 sub-tiles of the same integer tile
    // share the same effective depth, preventing floor fragments from outranking furniture.
    farX = Math.ceil(position.x + size.x);
    farY = Math.ceil(position.y + size.y);
  }
  return _zIndex(farX, farY, position.z, D_FLOOR, _faceOffset(face));
}

// ──────────────────────────────────────────────────────────────────────────────
// Wall tiles
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Per-face z-order for a wall tile.
 *
 * Far corner depends on wall direction and face:
 *   WEST wall (extends in +Y):
 *     main face (RIGHT) → far corner (px, py + length)
 *     cap  face (LEFT)  → far corner (px + t, py)         ← thin, near-y end
 *     TOP               → far corner (px + t, py + length)
 *   NORTH wall (extends in +X):
 *     main face (LEFT)  → far corner (px + length, py)
 *     cap  face (RIGHT) → far corner (px, py + t)
 *     TOP               → far corner (px + length, py + t)
 *
 * The "cap" faces are at the near end of the wall and naturally get a shallower
 * depth (higher zIndex = more in front), which is geometrically correct.
 */
export function wallFaceOrder(
  position: Vector3D,
  length: number,
  direction: Direction,
  face: CubeFace,
  thickness: number,
): number {
  const t = thickness / 32;
  let farX: number;
  let farY: number;

  if (direction === Direction.WEST) {
    if (face === CubeFace.RIGHT) {
      farX = position.x;        farY = position.y + length;
    } else if (face === CubeFace.LEFT) {
      farX = position.x + t;    farY = position.y;
    } else {
      farX = position.x + t;    farY = position.y + length;
    }
  } else {
    // Direction.NORTH
    if (face === CubeFace.LEFT) {
      farX = position.x + length; farY = position.y;
    } else if (face === CubeFace.RIGHT) {
      farX = position.x;          farY = position.y + t;
    } else {
      farX = position.x + length; farY = position.y + t;
    }
  }

  return _zIndex(farX, farY, 0, D_WALL, _faceOffset(face));
}

// ──────────────────────────────────────────────────────────────────────────────
// Stair steps
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Z-order for one step within a stair.
 *
 * Steps go from stepIndex=0 (base, z=position.z) to stepIndex=3 (top, z≈position.z+0.75).
 * The far corner points to the deep end of the stair in the direction of ascent.
 */
export function stairStepOrder(position: Vector3D, stepIndex: number, direction: Direction): number {
  // Far corner: the end of the stair toward which it ascends
  const farX = direction === Direction.NORTH || direction === Direction.SOUTH
    ? position.x + 1 : position.x;
  const farY = direction === Direction.WEST || direction === Direction.EAST
    ? position.y + 1 : position.y;
  const stepZ = position.z + stepIndex * 0.25;
  return _zIndex(farX, farY, stepZ, D_FLOOR, F_TOP);
}

// ──────────────────────────────────────────────────────────────────────────────
// Cursor
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Z-order for the tile cursor.
 * The cursor container lives inside renderLayer (same sort space as all faces).
 * A value of 3 billion is safely above any face zIndex (which max out around 2.1 billion
 * for extreme room heights), so the cursor always renders on top of all room geometry.
 */
export function cursorOrder(_position?: Vector3D): number {
  return 3_000_000_000;
}

// ──────────────────────────────────────────────────────────────────────────────
// Furniture
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Z-order for floor furniture.
 * Uses the same far corner as a 1×1 tile at the furniture's position.
 * The sprite z-offset (from SWF layer data) slightly shifts depth so stacked
 * furniture layers render in the correct order (higher z-sprite = more in front).
 */
export function floorFurnitureOrder(position: Vector3D, z: number): number {
  const compareY = Math.trunc(z / 100) / 10;
  return _zIndex(position.x + 1 + compareY, position.y + 1, position.z, D_FLOOR, F_TOP + 5);
}

/**
 * Z-order for wall furniture.
 */
export function wallFurnitureOrder(position: OffsetVector2D, z: number): number {
  return _zIndex(position.x + 1, position.y + 1, z, D_WALL, F_TOP + 5);
}

// ──────────────────────────────────────────────────────────────────────────────
// Landscape
// ──────────────────────────────────────────────────────────────────────────────

<<<<<<< HEAD
export { floorOrder, floorDepths, wallOrder, cursorOrder, floorFurnitureOrder, wallFurnitureOrder, landscapeOrder };
=======
/**
 * Z-order for the landscape container.
 * This is set on the landscapes layer, which is a sibling of renderLayer (zIndex=1000)
 * in visualization.container. Any value below 1000 keeps landscapes behind all room geometry.
 */
export function landscapeOrder(): number {
  return 100;
}
>>>>>>> 722afece (Working on greedy meshing and zOrder)
