import { OffsetVector2D, Vector2D, Vector3D } from '../types/Vector';

const PRIORITY_WALL = 6;
const PRIORITY_FLOOR = 6;
const PRIORITY_LANDSCAPE = 7;
const PRIORITY_DOOR = 5;
const PRIORITY_TILE_CURSOR = 11;
const PRIORITY_TILE_CURSOR_DOOR = 5;
const PRIORITY_ROOM_AVATAR = 11;
const PRIORITY_ROOM_ITEM = 11;
const PRIORITY_WALL_ITEM = 10;
const PRIORITY_MULTIPLIER = 10000000;

const COMPARABLE_X_Y = 1000000;
const COMPARABLE_Z = 10000;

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
}

function wallOrder(position: Vector2D): number {
  return (position.x + position.y) * COMPARABLE_X_Y + PRIORITY_MULTIPLIER * PRIORITY_WALL;
}

function cursorOrder(position: Vector3D, door = false): number {
  if (door) return (position.x + position.y) * COMPARABLE_X_Y + PRIORITY_MULTIPLIER * PRIORITY_TILE_CURSOR_DOOR;
  return (position.x ** 2 + position.y ** 2 + position.z ** 2) * COMPARABLE_X_Y + PRIORITY_MULTIPLIER * PRIORITY_TILE_CURSOR;
}

function floorFurnitureOrder(position: Vector3D, z: number): number {
  const compareY = Math.trunc(z / 100) / 10;
  return (position.x + position.y + compareY) * COMPARABLE_X_Y + position.z * COMPARABLE_Z + PRIORITY_MULTIPLIER * PRIORITY_ROOM_ITEM;
}

function wallFurnitureOrder(position: OffsetVector2D, z: number): number {
  return (position.x + position.y) * COMPARABLE_X_Y + z * COMPARABLE_Z + PRIORITY_MULTIPLIER * PRIORITY_WALL_ITEM;
}

function landscapeOrder(): number {
  return PRIORITY_MULTIPLIER * PRIORITY_LANDSCAPE;
}

export { floorOrder, floorDepths, wallOrder, cursorOrder, floorFurnitureOrder, wallFurnitureOrder, landscapeOrder };
