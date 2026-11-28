import { RoomHeightmap } from '../RoomHeightmap';
import { Vector2D, Vector3D } from '../../../types/Vector';
import { StairMesh, TileMesh, WallMesh } from '../../../types/Mesh';
import { WallType } from '../../../enums/WallType';
import { Direction } from '../../../enums/Direction';

// ---------------------------------------------------------------------------
<<<<<<< HEAD
// Floor meshing - Flash RoomPlaneParser port
//
// Flash uses a 3-phase pipeline to build floor planes:
//   1. addTileTypes  - encode which corners of each tile touch a higher tile
//                      into bits 8-11 of the cell value
//   2. expandFloorTiles - multiply the grid x4 in both axes; stair tiles get
//                      bilinearly interpolated sub-step heights
//   3. extractPlanes - standard greedy rect mesher on the x4 grid;
=======
// Floor meshing — Flash RoomPlaneParser port
//
// Flash uses a 3-phase pipeline to build floor planes:
//   1. addTileTypes  — encode which corners of each tile touch a higher tile
//                      into bits 8-11 of the cell value
//   2. expandFloorTiles — multiply the grid ×4 in both axes; stair tiles get
//                      bilinearly interpolated sub-step heights
//   3. extractPlanes — standard greedy rect mesher on the ×4 grid;
>>>>>>> 722afece (Working on greedy meshing and zOrder)
//                      output positions/sizes are in room units (multiples of 0.25)
//
// Stair steps naturally emerge as 0.25-wide floor planes at the right heights.
// No separate StairPart is needed; TilePart handles fractional sizes.
// ---------------------------------------------------------------------------

const BLOCKED = -1;

export class GreedyMesher {
  constructor(public heightMap: RoomHeightmap) {}

<<<<<<< HEAD
  // -- Floor -----------------------------------------------------------------
=======
  // ── Floor ─────────────────────────────────────────────────────────────────
>>>>>>> 722afece (Working on greedy meshing and zOrder)

  public get tiles(): Array<TileMesh> {
    const { grid, doorPos } = this._buildGrid();
    const typed    = this._addTileTypes(grid);
    const expanded = this._expandFloorTiles(typed);
    const planes   = this._extractPlanes(expanded);

    if (doorPos) {
      planes.push({
        position: { x: doorPos.x, y: doorPos.y, z: this.heightMap.getTileHeight(doorPos) },
        size: { x: 1, y: 1 },
        door: true,
      });
    }

    return planes;
  }

<<<<<<< HEAD
  // Stairs are folded into tiles via the x4 grid - kept for API compatibility.
=======
  // Stairs are folded into tiles via the ×4 grid — kept for API compatibility.
>>>>>>> 722afece (Working on greedy meshing and zOrder)
  public get stairs(): Array<StairMesh> {
    return [];
  }

<<<<<<< HEAD
  // -- Phase 1: build raw integer grid ---------------------------------------
=======
  // ── Phase 1: build raw integer grid ───────────────────────────────────────
>>>>>>> 722afece (Working on greedy meshing and zOrder)

  private _buildGrid(): { grid: number[][], doorPos: Vector2D | undefined } {
    const { heightMap } = this.heightMap;
    const door = this.heightMap.door;
    const grid: number[][] = [];

    for (let y = 0; y < heightMap.length; y++) {
      grid[y] = [];
      const rowLen = heightMap[y]?.length ?? 0;
      for (let x = 0; x < rowLen; x++) {
        grid[y][x] =
          !this.heightMap.isTile({ x, y }) || this.heightMap.isDoor({ x, y })
            ? BLOCKED
            : this.heightMap.getTileHeight({ x, y });
      }
    }

    return { grid, doorPos: door };
  }

<<<<<<< HEAD
  // -- Phase 2: addTileTypes (port of Flash's static method) -----------------
=======
  // ── Phase 2: addTileTypes (port of Flash's static method) ─────────────────
>>>>>>> 722afece (Working on greedy meshing and zOrder)
  //
  // For each walkable tile at height h, check if any of the 3 tiles that
  // "touch" each of its 4 corners are at height h+1.  Encode the result in
  // bits 11-8 of the cell value (TL=bit3, TR=bit2, BL=bit1, BR=bit0).
  // If all 4 corners are elevated (corners === 15) Flash clears them back to 0
<<<<<<< HEAD
  // (surrounded tile => flat floor, not a stair edge).
=======
  // (surrounded tile → flat floor, not a stair edge).
>>>>>>> 722afece (Working on greedy meshing and zOrder)

  private _addTileTypes(grid: number[][]): number[][] {
    const h = grid.length;
    const result: number[][] = grid.map(row => [...row]);

    const get = (gx: number, gy: number): number => {
      if (gy < 0 || gy >= h) return BLOCKED;
      const row = grid[gy];
      if (!row || gx < 0 || gx >= row.length) return BLOCKED;
      return row[gx];
    };

    for (let y = 0; y < h; y++) {
      const w = grid[y]?.length ?? 0;
      for (let x = 0; x < w; x++) {
        const v = grid[y][x];
        if (v < 0) continue;

        const n = v + 1;
        const corners =
          ((get(x-1, y-1) === n || get(x, y-1) === n || get(x-1, y) === n) ? 8 : 0) |
          ((get(x+1, y-1) === n || get(x, y-1) === n || get(x+1, y) === n) ? 4 : 0) |
          ((get(x-1, y+1) === n || get(x, y+1) === n || get(x-1, y) === n) ? 2 : 0) |
          ((get(x+1, y+1) === n || get(x, y+1) === n || get(x+1, y) === n) ? 1 : 0);

        if (corners !== 0 && corners !== 15) {
          result[y][x] = v | (corners << 8);
        }
      }
    }

    return result;
  }

<<<<<<< HEAD
  // -- Phase 3: expandFloorTiles (port of Flash's static method) -------------
  //
  // Each original cell becomes a 4x4 block in the output.
  // Heights are scaled x4 so that 1 sub-step = 0.25 room units.
  // For stair tiles (corners != 0) the 4 corner heights are bilinearly
=======
  // ── Phase 3: expandFloorTiles (port of Flash's static method) ─────────────
  //
  // Each original cell becomes a 4×4 block in the output.
  // Heights are scaled ×4 so that 1 sub-step = 0.25 room units.
  // For stair tiles (corners ≠ 0) the 4 corner heights are bilinearly
>>>>>>> 722afece (Working on greedy meshing and zOrder)
  // interpolated using Flash's exact algorithm.

  private _expandFloorTiles(grid: number[][]): number[][] {
    const rows = grid.length;
    const cols = grid.reduce((m, r) => Math.max(m, r?.length ?? 0), 0);
    const exp: number[][] = Array.from({ length: rows * 4 }, () =>
      new Array(cols * 4).fill(BLOCKED)
    );

    for (let y = 0; y < rows; y++) {
      const w = grid[y]?.length ?? 0;
      for (let x = 0; x < w; x++) {
        const v = grid[y][x];
        if (v < 0) continue;

        const ey = y * 4;
        const ex = x * 4;
        const corners = (v >> 8) & 0xF;
        const base    = (v & 0xFF) * 4;

        if (corners === 0) {
          for (let dy = 0; dy < 4; dy++)
            for (let dx = 0; dx < 4; dx++)
              exp[ey + dy][ex + dx] = base;
        } else {
          const cTL = base + ((corners >> 3) & 1) * 3;
          const cTR = base + ((corners >> 2) & 1) * 3;
          const cBL = base + ((corners >> 1) & 1) * 3;
          const cBR = base + ((corners >> 0) & 1) * 3;
          this._interpolate4x4(exp, ey, ex, cTL, cTR, cBL, cBR, base);
        }
      }
    }

    return exp;
  }

<<<<<<< HEAD
  // Bilinear interpolation for one 4x4 stair block - exact port of Flash.
=======
  // Bilinear interpolation for one 4×4 stair block — exact port of Flash.
>>>>>>> 722afece (Working on greedy meshing and zOrder)
  private _interpolate4x4(
    g: number[][], ey: number, ex: number,
    cTL: number, cTR: number, cBL: number, cBR: number, base: number,
  ): void {
    for (let i = 0; i < 3; i++) {
      const i1 = i + 1;
      g[ey    ][ex + i ] = Math.floor((cTL * (3 - i)  + cTR * i)  / 3); // top edge
      g[ey + 3][ex + i1] = Math.floor((cBL * (3 - i1) + cBR * i1) / 3); // bottom edge
      g[ey + i1][ex    ] = Math.floor((cTL * (3 - i1) + cBL * i1) / 3); // left edge
      g[ey + i ][ex + 3] = Math.floor((cTR * (3 - i)  + cBR * i)  / 3); // right edge
    }
<<<<<<< HEAD
    // 2x2 interior
=======
    // 2×2 interior
>>>>>>> 722afece (Working on greedy meshing and zOrder)
    g[ey + 1][ex + 1] = cTL > base ? base + 2 : base + 1;
    g[ey + 1][ex + 2] = cTR > base ? base + 2 : base + 1;
    g[ey + 2][ex + 1] = cBL > base ? base + 2 : base + 1;
    g[ey + 2][ex + 2] = cBR > base ? base + 2 : base + 1;
<<<<<<< HEAD
    // Corners set by the loop: [0][0]=cTL, [0][3]=cTR, [3][0]=cBL, [3][3]=cBR
  }

  // -- Phase 4: extractPlanes (greedy rect mesher on the x4 grid) ------------
  //
  // Merges adjacent same-value cells into the largest possible rectangles.
  // Output positions and sizes are divided by 4 to get room units.
  // z = cellValue / 4 (since heights were scaled x4 in expandFloorTiles).
=======
    // Corners set by the loop: [0][0]=cTL, [0][3]=cTR, [3][0]=cBL, [3][3]=cBR ✓
  }

  // ── Phase 4: extractPlanes (greedy rect mesher on the ×4 grid) ────────────
  //
  // Merges adjacent same-value cells into the largest possible rectangles.
  // Output positions and sizes are divided by 4 to get room units.
  // z = cellValue / 4 (since heights were scaled ×4 in expandFloorTiles).
>>>>>>> 722afece (Working on greedy meshing and zOrder)

  // Exact port of Flash's extractPlanes. Variable names mirror the decompiled AS3:
  //   _local_6/_local_7 = y/x, _local_8 = v, _local_9 = right, _local_10 = bottom
  //   _local_11 = leftBorder, _local_12 = topBorder, _local_13 = rightBorder
  //   _local_14 = firstNoMatch, _local_17 = stop
  private _extractPlanes(exp: number[][]): TileMesh[] {
    const rows = exp.length;
    if (rows === 0) return [];
    const cols = exp[0]?.length ?? 0;
    const done: boolean[][] = Array.from({ length: rows }, () => new Array(cols).fill(false));
    const out: TileMesh[] = [];

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const v = exp[y][x];
        if (v < 0 || done[y][x]) continue;

        // Flash _local_11 / _local_12: left and top border flags
        const leftBorder = x === 0 || exp[y][x - 1] !== v;
        const topBorder  = y === 0 || exp[y - 1][x] !== v;

<<<<<<< HEAD
        // Extend rightward - Flash also stops when top-border consistency changes
=======
        // Extend rightward — Flash also stops when top-border consistency changes
>>>>>>> 722afece (Working on greedy meshing and zOrder)
        let right = x + 1;
        while (right < cols) {
          if (exp[y][right] !== v || done[y][right]) break;
          // Break if the top-border pattern at `right` differs from the start cell
          if (y > 0 && (exp[y - 1][right] === v) === topBorder) break;
          right++;
        }

        // Flash _local_13: right border (first evaluation)
        let rightBorder = right === cols || exp[y][right] !== v;

<<<<<<< HEAD
        // Extend downward - Flash _local_14 defaults to false in AS3
=======
        // Extend downward — Flash _local_14 defaults to false in AS3
>>>>>>> 722afece (Working on greedy meshing and zOrder)
        // Flash does NOT check done[] in this loop (only rightward does)
        let firstNoMatch = false; // _local_14
        let stop         = false; // _local_17
        let bottom       = y + 1; // _local_10

        while (bottom < rows && !stop) {
          // Flash: _local_14 = !(k[row][startCol] == val)
          firstNoMatch = exp[bottom][x] !== v;

          // Flash: _local_17 = firstNoMatch || left inconsistency || right inconsistency
          stop = firstNoMatch
<<<<<<< HEAD
            || (x > 0    && (exp[bottom][x - 1] === v) === leftBorder)
            || (right < cols && (exp[bottom][right] === v) === rightBorder);

          // Flash inner loop - runs even if stop is already true, may SHRINK right
=======
              || (x > 0    && (exp[bottom][x - 1] === v) === leftBorder)
              || (right < cols && (exp[bottom][right] === v) === rightBorder);

          // Flash inner loop — runs even if stop is already true, may SHRINK right
>>>>>>> 722afece (Working on greedy meshing and zOrder)
          for (let c = x; c < right; c++) {
            if ((exp[bottom][c] === v) === firstNoMatch) {
              stop  = true;
              right = c; // Flash: _local_9 = _local_15
              break;
            }
          }

          if (stop) break;
          bottom++;
        }

        // Flash post-loop: _local_14 = _local_14 || (_local_10 == _local_2)
        const bottomBorder = firstNoMatch || bottom === rows;
        // Flash recomputes _local_13 after possible right shrinking
        rightBorder = right === cols || exp[y][right] !== v;

        for (let row = y; row < bottom; row++)
          for (let col = x; col < right; col++)
            done[row][col] = true;

        out.push({
          position: { x: x / 4, y: y / 4, z: v / 4 },
          size:     { x: (right  - x) / 4, y: (bottom - y) / 4 },
          door: false,
        });
      }
    }

    return out;
  }

<<<<<<< HEAD
  // -- Walls (unchanged) -----------------------------------------------------
=======
  // ── Walls (unchanged) ─────────────────────────────────────────────────────
>>>>>>> 722afece (Working on greedy meshing and zOrder)

  public get walls(): Array<WallMesh> {
    const walls: Array<WallMesh> = [];

    const rowWallSizes: Record<number, Record<number, Vector3D | undefined>> = {};
    const columnWallSizes: Record<number, Record<number, Vector3D | undefined>> = {};

    for (let y: number = 0; y < this.heightMap.heightMap.length; y++) {
      rowWallSizes[y] = {};
      columnWallSizes[y] = {};
      for (let x: number = 0; x < this.heightMap.heightMap[y].length; x++) {
        const wall: WallType | undefined = this.heightMap.getWall({ x, y });
        if (wall !== undefined) {
          if (wall === WallType.RIGHT_WALL) {
            rowWallSizes[y][x] = { x: 1, y: 1, z: this.heightMap.getTileHeight({ x, y }) };
          } else if (wall === WallType.LEFT_WALL) {
            columnWallSizes[y][x] = { x: 1, y: 1, z: this.heightMap.getTileHeight({ x, y }) };
          } else if (wall === WallType.CORNER_WALL) {
            rowWallSizes[y][x]    = { x: 1, y: 1, z: this.heightMap.getTileHeight({ x, y }) };
            columnWallSizes[y][x] = { x: 1, y: 1, z: this.heightMap.getTileHeight({ x, y }) };
          }
        }
      }
    }

    for (let y: number = 1; y < this.heightMap.heightMap.length; y++) {
      for (let x: number = 0; x < this.heightMap.heightMap[y].length; x++) {
        const wall = this.heightMap.getWall({ x: x - 1, y });
        if (wall !== undefined && (wall === WallType.RIGHT_WALL || wall === WallType.CORNER_WALL)) {
          if (rowWallSizes[y][x] && rowWallSizes[y][x - 1] && rowWallSizes[y][x]!.y === rowWallSizes[y][x - 1]!.y) {
            rowWallSizes[y][x]!.x += rowWallSizes[y][x - 1]!.x;
            rowWallSizes[y][x - 1] = undefined;
          }
        }
      }
    }

    for (let y: number = 0; y < this.heightMap.heightMap.length; y++) {
      for (let x: number = 1; x < this.heightMap.heightMap[y].length; x++) {
        const wall = this.heightMap.getWall({ x, y: y - 1 });
        if (wall !== undefined && (wall === WallType.LEFT_WALL || wall === WallType.CORNER_WALL)) {
          if (columnWallSizes[y][x] && columnWallSizes[y - 1][x] && columnWallSizes[y][x]!.x === columnWallSizes[y - 1][x]!.x) {
            columnWallSizes[y][x]!.y += columnWallSizes[y - 1][x]!.y;
            columnWallSizes[y - 1][x] = undefined;
          }
        }
      }
    }

    for (const y in rowWallSizes) {
      for (const x in rowWallSizes[y]) {
        const wall = this.heightMap.getWall({ x: Number(x), y: Number(y) });
        if (rowWallSizes[y][x] && wall !== undefined) {
          walls.push({
            position: {
              x: Number(x) - rowWallSizes[y][x]!.x + 1,
              y: Number(y) - rowWallSizes[y][x]!.y + 1,
              z: rowWallSizes[y][x]!.z,
            },
            length: rowWallSizes[y][x]!.x,
            direction: Direction.NORTH,
            corner: false,
          });
        }
      }
    }

    for (const y in columnWallSizes) {
      for (const x in columnWallSizes[y]) {
        const wall = this.heightMap.getWall({ x: Number(x), y: Number(y) });
        if (columnWallSizes[y][x] && wall !== undefined) {
          const corner =
            this.heightMap.getWall({
              x: Number(x) - columnWallSizes[y][x]!.x + 1,
              y: Number(y) - columnWallSizes[y][x]!.y + 1,
            }) === WallType.CORNER_WALL;

          walls.push({
            position: {
              x: Number(x) - columnWallSizes[y][x]!.x + 1,
              y: Number(y) - columnWallSizes[y][x]!.y + 1,
              z: columnWallSizes[y][x]!.z,
            },
            length: columnWallSizes[y][x]!.y,
            direction: Direction.WEST,
            corner,
          });
        }
      }
    }

    return walls;
  }
}
