import { RoomPart } from '../RoomPart';
import { Room } from '../../Room';
import { Container, FederatedPointerEvent, Graphics, Point, Polygon } from 'pixi.js';
import { Cube } from '../../geometry/Cube';
import { EventManager } from '../../../events/EventManager';
import { OffsetVector2D, Vector2D, Vector3D } from '../../../../types/Vector';
import { CubeFace } from '../../../../enums/CubeFace';
import { WallMaterial } from '../../materials/WallMaterial';
import { Direction } from '../../../../enums/Direction';
import { wallFaceOrder } from '../../../../utils/Sorting';

interface Configuration {
  material?: WallMaterial;
  position: Vector3D;
  length: number;
  thickness?: number;
  height?: number;
  direction: Direction;
  corner: boolean;
  dorr?: number;
}

export class WallPart extends RoomPart {
  public room!: Room;
  public container: Container = new Container();
  public eventManager: EventManager = new EventManager();

  public material: WallMaterial;
  public position: Vector3D;
  public length: number;
  public thickness: number;
  public height: number;
  public direction: Direction;
  public corner: boolean;
  private _graphicFaces: Graphics[] = [];

  constructor({ material, position, length, thickness, height, direction, corner }: Configuration) {
    super();

    this.material = material ?? new WallMaterial(101);
    this.position = position;
    this.length = length;
    this.thickness = thickness ?? 8;
    this.height = height ?? -1;
    this.direction = direction;
    this.corner = corner;

    this._registerEvents();
  }

  private _registerEvents(): void {
    this.container.onpointerdown = (event: FederatedPointerEvent) =>
      this.eventManager.handlePointerDown({
        position: this.getGlobalWallPosition(event.global),
        dragging: this.room.camera.hasDragged,
        direction: this.direction,
      });
    this.container.onpointerup = (event: FederatedPointerEvent) =>
      this.eventManager.handlePointerUp({
        position: this.getGlobalWallPosition(event.global),
        dragging: this.room.camera.hasDragged,
        direction: this.direction,
      });
    this.container.onpointermove = (event: FederatedPointerEvent) =>
      this.eventManager.handlePointerMove({
        position: this.getGlobalWallPosition(event.global),
        dragging: this.room.camera.hasDragged,
        direction: this.direction,
      });
    this.container.onpointerout = (event: FederatedPointerEvent) =>
      this.eventManager.handlePointerOut({
        position: this.getGlobalWallPosition(event.global),
        dragging: this.room.camera.hasDragged,
        direction: this.direction,
      });
    this.container.onpointerover = (event: FederatedPointerEvent) =>
      this.eventManager.handlePointerOver({
        position: this.getGlobalWallPosition(event.global),
        dragging: this.room.camera.hasDragged,
        direction: this.direction,
      });
  }

  public render(): void {
    const size = this._cubeSize();
    const position = this._containerPosition(size);

    const cube: Cube = new Cube({
      texture: this.material.texture,
      color: this.material.color,
      size: size,
      addFacesToSelf: false,
    });

    this.container.hitArea = this._hitArea(this.direction, size);
    this.container.eventMode = 'static';
    this.container.x = position.x;
    this.container.y = position.y;

    const renderLayer = this.room.visualization.renderLayer;
    for (const face of [CubeFace.TOP, CubeFace.LEFT, CubeFace.RIGHT] as CubeFace[]) {
      const graphic = cube.faces[face];
      if (!graphic) continue;
      graphic.zIndex = wallFaceOrder(this.position, this.length, this.direction, face, this.thickness);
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

  private _isDoor(): boolean {
    return (
      (this.room.parsedHeightMap.door &&
        this.room.visualization.layers.parts.door &&
        this.position.x - 1 === this.room.parsedHeightMap.door.x &&
        this.position.y <= this.room.parsedHeightMap.door.y &&
        this.room.parsedHeightMap.door.y <= this.position.y + this.length - 1 &&
        this.direction === Direction.WEST) ??
      false
    );
  }

  private _hitArea(direction: Direction, size: Vector3D): Polygon {
    if (direction === Direction.WEST) {
      return new Polygon(
        new Point(32 * size.x, 16 * size.x),
        new Point(32 * size.x, 16 * size.x + size.z * 32),
        new Point(32 * (size.x + 1) + 32 * (size.y - 1), -16 * (size.y - 1) + 16 * (size.x - 1) + size.z * 32),
        new Point(32 * (size.x + 1) + 32 * (size.y - 1), -16 * (size.y - 1) + 16 * (size.x - 1)),
        new Point(32 * size.x, 16 * size.x),
      );
    }

    return new Polygon(
      new Point(0, 0),
      new Point(0, size.z * 32),
      new Point(32 * size.x, 16 * size.x + size.z * 32),
      new Point(32 * size.x, 16 * size.x),
    );
  }

  private _cubeSize(): Vector3D {
    return {
      x: this.direction === Direction.WEST ? this.thickness / 32 : this.length,
      y: this.direction === Direction.WEST ? this.length + (this.corner ? this.thickness / 32 : 0) : this.thickness / 32,
      z:
        this.room.floorThickness / 32 -
        this.position.z +
        115 / 32 +
        (this.height === -1 ? this.room.parsedHeightMap.maxHeight : (64 / 32) * this.height),
    };
  }

  private _containerPosition(size: Vector3D): Vector2D {
    return {
      x:
        this.direction === Direction.WEST
          ? 32 * (this.position.x - (this.position.y + this.length - 1)) - this.thickness
          : 32 * this.position.x - 32 * (this.position.y - 1),
      y:
        this.direction === Direction.WEST
          ? 16 * (this.position.x + this.position.y + this.length - 1 - 2 * (this.position.z + size.z)) -
            this.thickness / 2 +
            this.room.floorThickness
          : 16 * this.position.x + 16 * (this.position.y - 1) - 32 * this.position.z - size.z * 32 + this.room.floorThickness,
    };
  }

  public getGlobalWallPosition(point: Point): OffsetVector2D {
    const localPosition: Point = this.container.toLocal(point);

    let x = this.position.x;
    let y = this.length - (this.position.y + Math.floor(Math.abs(localPosition.x - this.thickness - 31) / 32)) + 1;
    let offsetX = ((localPosition.x - this.thickness - 31) % 32) / 2;
    let offsetY = localPosition.y / 2 - y * 8 + 78;

    if (this.direction === Direction.NORTH) {
      x = this.position.x + Math.floor((localPosition.x + 32) / 32);
      y = this.position.y;
      offsetX = ((localPosition.x + 32) % 32) / 2;
      offsetY = localPosition.y / 2 - x * 8 + 16;
    }

    return {
      x: x - 1,
      y: y - 1,
      offsets: {
        x: offsetX,
        y: offsetY,
      },
    };
  }
}
