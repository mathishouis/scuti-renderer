import { RoomLayer } from './RoomLayer';
import { Room } from '../Room';
import { LandscapeWindowMask } from '../parts/wall/landscapes/layers/items/LandscapeWindowMask';
import { LandscapePart } from '../parts/wall/landscapes/LandscapePart';
import { Container } from 'pixi.js';

export class MaskLayer extends RoomLayer {
  public childrens: LandscapeWindowMask[] = [];
  public container: Container = new Container();

  constructor(public room: Room) {
    super();
  }

  public add(item: LandscapeWindowMask): void {
    const landscapeParts = this.room.visualization.layers.parts.childrens.filter(children => children instanceof LandscapePart);
    if (landscapeParts.length === 0) this.room.visualization.renderLandscapes();
    this.container.addChild(item.sprite);
    this.childrens.push(item);
    this.update();
  }

  public remove(item: LandscapeWindowMask): void {
    this.container.removeChild(item.sprite);
    this.childrens = this.childrens.filter((filteredItem: LandscapeWindowMask) => filteredItem !== item);
  }

  public destroy(): void {
    if (this.room.visualization.layers.parts.landscapes) {
      this.room.visualization.layers.parts.landscapes.mask = null;
    }
    if (this.container.parent) {
      this.container.parent.removeChild(this.container);
    }
    this.container.destroy();
  }

  public update(): void {
    if (!this.container.parent) {
      this.room.visualization.container.addChild(this.container);
    }
    //this.room.visualization.layers.parts.landscapes.mask = this.container;
  }
}
