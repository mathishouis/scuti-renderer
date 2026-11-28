import { RoomPart } from '../RoomPart';
import { Room } from '../../Room';
import {Container, FederatedPointerEvent, Graphics, Point, Polygon} from 'pixi.js';
import { FloorMaterial } from '../../materials/FloorMaterial';
import { Cube } from '../../geometry/Cube';
import { EventManager } from '../../../events/EventManager';
import { Vector2D, Vector3D } from '../../../../types/Vector';
import { CubeFace } from '../../../../enums/CubeFace';
import { floorFaceOrder } from '../../../../utils/Sorting';

interface Configuration {
  material?: FloorMaterial;
  position: Vector3D;
  size: Vector2D;
  thickness: number;
  door?: boolean;
}

export class TilePart extends RoomPart {
  public room!: Room;
  public container: Container = new Container();
  public eventManager: EventManager = new EventManager();

  private _material: FloorMaterial;
  private _position: Vector3D;
  private _size: Vector2D;
  private _thickness: number;
  private _door: boolean;
  private _graphicFaces: Graphics[] = [];

  constructor({ material, position, size, thickness, door }: Configuration) {
    super();

    this._material = material ?? new FloorMaterial(101);
    this._position = position;
    this._size = size;
    this._thickness = thickness;
    this._door = door ?? false;

    this._registerEvents();
  }

  private _registerEvents(): void {
    this.container.onpointerdown = (event: FederatedPointerEvent) =>
      this.eventManager.handlePointerDown({
        position: this.getGlobalTilePosition(event.global),
        dragging: this.room.camera.hasDragged,
      });
    this.container.onpointerup = (event: FederatedPointerEvent) =>
      this.eventManager.handlePointerUp({
        position: this.getGlobalTilePosition(event.global),
        dragging: this.room.camera.hasDragged,
      });
    this.container.onpointermove = (event: FederatedPointerEvent) =>
      this.eventManager.handlePointerMove({
        position: this.getGlobalTilePosition(event.global),
        dragging: this.room.camera.hasDragged,
      });
    this.container.onpointerout = (event: FederatedPointerEvent) =>
      this.eventManager.handlePointerOut({
        position: this.getGlobalTilePosition(event.global),
        dragging: this.room.camera.hasDragged,
      });
    this.container.onpointerover = (event: FederatedPointerEvent) =>
      this.eventManager.handlePointerOver({
        position: this.getGlobalTilePosition(event.global),
        dragging: this.room.camera.hasDragged,
      });
  }

  public render(): void {
    const position = this._containerPosition();

    const cube: Cube = new Cube({
      texture: this._material.texture,
      color: this._material.color,
      size: {
        x: this._size.x,
        y: this._size.y,
        z: this._door ? 0 : this._thickness / 32,
      },
<<<<<<< HEAD
      offsets: {
        [CubeFace.TOP]: this._textureOffset(),
        [CubeFace.LEFT]: this._leftTextureOffset(),
        [CubeFace.RIGHT]: this._rightTextureOffset(),
      },
    });
    //this.container.addChild(new Graphics().poly(this._hitArea().points, true).stroke({ color: 0xff0000, width: 2 }));
=======
      addFacesToSelf: false,
    });

>>>>>>> 722afece (Working on greedy meshing and zOrder)
    this.container.hitArea = this._hitArea();
    this.container.eventMode = 'static';
    this.container.x = position.x;
    this.container.y = position.y;

    const renderLayer = this.room.visualization.renderLayer;
    for (const face of [CubeFace.TOP, CubeFace.LEFT, CubeFace.RIGHT] as CubeFace[]) {
      const graphic = cube.faces[face];
      if (!graphic) continue;
      graphic.zIndex = floorFaceOrder(this._position, this._size, face, this._door);
      this.container.addChild(graphic);
      renderLayer.attach(graphic);
      this._graphicFaces.push(graphic);
    }
  }

  public destroy() {
    for (const graphic of this._graphicFaces) {
      if (graphic.parent) graphic.parent.removeChild(graphic);
      graphic.destroy();
    }
    this._graphicFaces = [];

    if (this.container !== undefined) {
      this.container.destroy();
      this.container = undefined as any;
    }
  }

  // The hit box is the FLAT tile diamond at the tile's integer base height, not
  // the raised stair geometry: a stair must behave like a classic tile sitting
  // at its foot. The sub-planes render at a fractional height, so the diamond is
  // lowered by 32 * frac(z) back onto the base level; the four sub-planes' base
  // diamonds then tile the full tile footprint, and the raised treads that stick
  // out above it are intentionally outside the hit box.
  private _hitArea(): Polygon {
    const dy: number = 32 * (this._position.z - Math.floor(this._position.z));

    return new Polygon(
      new Point(0, dy),
      new Point(32 * this._size.y, -16 * this._size.y + dy),
      new Point(
        32 * (this._size.x + 1) + 32 * (this._size.y - 1),
        -16 * (this._size.y - 1) + 16 * (this._size.x - 1) + dy,
      ),
      new Point(32 * this._size.x, 16 * this._size.x + dy),
    );
  }

  private _containerPosition(): Vector2D {
    return {
      x: 32 * this._position.x - 32 * (this._position.y + this._size.y - 1),
      y: 16 * this._position.x + 16 * (this._position.y + this._size.y - 1) - 32 * this._position.z,
    };
  }

  // With textureSpace:'global' Pixi samples the tile texture at
  // uv = inverse(fillMatrix) * localPathCoordinate, i.e. in each part's OWN
  // local space whose origin (0,0) sits at the container's screen position O.
  // Left on its own every part would restart the tiling pattern at its own
  // corner, so rectangles with fractional positions/sizes (the x4 greedy grid)
  // drift out of phase with their neighbours.
  //
  // Anchoring the pattern to a single global lattice requires the fill-matrix
  // translation to cancel O exactly: t = -O. Integer-positioned planes have an
  // O that is already a whole multiple of the tile lattice, so this is a no-op
  // for them; fractional planes get shifted back into phase. z is excluded so
  // floor height never shifts the grid (matches the Flash floor rasterizer,
  // whose offset uses only x/y).
  private _textureOffset(): Vector2D {
    const far = this._position.y + this._size.y - 1;
    return {
      x: -(32 * this._position.x - 32 * far),
      y: -(16 * this._position.x + 16 * far),
    };
  }

  // Risers (LEFT/RIGHT faces) can't reuse the TOP offset: each face has its own
  // fill-matrix linear part (TOP=(1,0.5,1,-0.5), LEFT=(1,0.5,0,1),
  // RIGHT=(1,-0.5,0,1)), so the same pixel translation yields a different
  // texture phase. Instead each riser offset is solved so that both texture
  // coordinates (u,v) match the TOP face along the shared edge - LEFT joins the
  // +x edge, RIGHT joins the +y edge. The grid then folds continuously from one
  // tread down a riser and back up onto the next tread, which is what makes a
  // staircase's stepped x/y/z offsets line up. z never appears: continuity is
  // carried by the geometric fold, each riser joining its own globally-anchored
  // tread. far = position.y + size.y - 1 mirrors _containerPosition.
  private _leftTextureOffset(): Vector2D {
    const far = this._position.y + this._size.y - 1;
    return {
      x: -32 * this._position.x,
      y: -16 * this._position.x + 32 * far,
    };
  }

  private _rightTextureOffset(): Vector2D {
    const far = this._position.y + this._size.y - 1;
    return {
      x: 32 * this._size.x + 32 * far,
      y: -32 * this._position.x - 16 * this._size.x - 16 * far,
    };
  }

  // The greedy mesher makes a TilePart cover a merged rectangle or a fractional
  // stair sub-plane, so _position/_size can't be used to recover the tile: that
  // used to leak their fractional values into the result and lift the cursor
  // onto a step's top face. Instead we work in the shared parent space (every
  // tile lives there via _containerPosition) and invert the iso projection at
  // the plane's render height, then snap to the integer tile and return its base
  // height from the height map - so a stair behaves like a flat tile at its foot.
  public getGlobalTilePosition(point: Point): Vector3D {
    const parent: Point = this.container.parent!.toLocal(point);
    // Invert the iso projection at the tile's integer base height - the same
    // level as the hit box - so hovering the flat diamond resolves to this tile.
    const screenY: number = parent.y + 32 * Math.floor(this._position.z);

    const x: number = Math.floor(parent.x / 64 + screenY / 32);
    const y: number = Math.floor(screenY / 32 - parent.x / 64 + 1);

    return { x, y, z: this.room.parsedHeightMap.getTileHeight({ x, y }) };
  }
}
