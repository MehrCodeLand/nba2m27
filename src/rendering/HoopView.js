import { PerspectiveGraphics } from './PerspectiveGraphics.js';

const RIM_COLOR = 0xff6a1f;
const BOARD_FILL = 0xdfe6f2;
const BOARD_LINE = 0xffffff;
const POLE_COLOR = 0x1b2333;

export class HoopView extends PerspectiveGraphics {
  constructor(scene, court, projector, basketIndex) {
    super(scene, projector, 40);
    this.court = court;
    this.basketIndex = basketIndex;
    this.inward = basketIndex === 0 ? 1 : -1;
    this.baselineX = basketIndex === 0 ? 0 : court.length;
    this.hoop = court.hoop(basketIndex);
    this.netSway = 0;
  }

  splash(amount = 1) {
    this.netSway = amount;
  }

  update(dt) {
    this.netSway = Math.max(0, this.netSway - dt * 1.8);
  }

  draw() {
    this.clear();
    this.drawStanchion();
    this.drawBackboard();
    this.drawRim();
    this.drawNet();

    const anchor = this.projector.project(this.hoop.x, this.hoop.y, this.court.rimHeight, this.scratch);
    this.setDepth(this.projector.depthToLayer(anchor.depth) + 0.5);
    return this;
  }

  drawStanchion() {
    const court = this.court;
    const poleX = this.baselineX - this.inward * 3.5;
    const boardX = this.baselineX + this.inward * 4;

    this.fillShape(
      [
        [poleX - 1, court.centerY - 1.6, 0],
        [poleX + 1, court.centerY - 1.6, 0],
        [poleX + 1, court.centerY - 1.6, 11.6],
        [poleX - 1, court.centerY - 1.6, 11.6]
      ],
      POLE_COLOR,
      1
    );
    this.fillShape(
      [
        [poleX, court.centerY - 1.4, 10.4],
        [boardX, court.centerY - 1.4, 10.4],
        [boardX, court.centerY - 1.4, 11.2],
        [poleX, court.centerY - 1.4, 11.2]
      ],
      POLE_COLOR,
      1
    );
    this.fillShape(
      [
        [poleX - 2.6, court.centerY - 3.4, 0],
        [poleX + 2.6, court.centerY - 3.4, 0],
        [poleX + 2.6, court.centerY + 3.4, 0],
        [poleX - 2.6, court.centerY + 3.4, 0]
      ],
      0x0d121c,
      0.85
    );
  }

  drawBackboard() {
    const court = this.court;
    const boardX = this.baselineX + this.inward * 4;
    const top = court.centerY - 3;
    const bottom = court.centerY + 3;

    this.fillShape(
      [
        [boardX, top, 9],
        [boardX, bottom, 9],
        [boardX, bottom, 12.5],
        [boardX, top, 12.5]
      ],
      BOARD_FILL,
      0.34
    );
    this.strokeShape(
      [
        [boardX, top, 9],
        [boardX, bottom, 9],
        [boardX, bottom, 12.5],
        [boardX, top, 12.5]
      ],
      0.16,
      BOARD_LINE,
      0.95,
      true
    );
    this.strokeShape(
      [
        [boardX, court.centerY - 1, 10.1],
        [boardX, court.centerY + 1, 10.1],
        [boardX, court.centerY + 1, 11.6],
        [boardX, court.centerY - 1, 11.6]
      ],
      0.14,
      BOARD_LINE,
      0.95,
      true
    );
  }

  drawRim() {
    const rim = this.arcPoints(
      this.hoop.x,
      this.hoop.y,
      this.court.rimRadius,
      0,
      Math.PI * 2,
      20,
      this.court.rimHeight
    );
    this.strokeShape(rim, 0.16, RIM_COLOR, 1, true);
    this.strokeShape(
      [
        [this.baselineX + this.inward * 4, this.hoop.y, this.court.rimHeight],
        [this.hoop.x - this.inward * this.court.rimRadius, this.hoop.y, this.court.rimHeight]
      ],
      0.14,
      RIM_COLOR,
      1
    );
  }

  drawNet() {
    const segments = 10;
    const drop = 1.5 + this.netSway * 0.9;
    const bottomRadius = this.court.rimRadius * (0.58 - this.netSway * 0.12);
    const netBottom = this.court.rimHeight - drop;

    for (let index = 0; index < segments; index += 1) {
      const angle = (index / segments) * Math.PI * 2;
      const topX = this.hoop.x + Math.cos(angle) * this.court.rimRadius;
      const topY = this.hoop.y + Math.sin(angle) * this.court.rimRadius;
      const bottomX = this.hoop.x + Math.cos(angle) * bottomRadius;
      const bottomY = this.hoop.y + Math.sin(angle) * bottomRadius;
      this.strokeShape(
        [
          [topX, topY, this.court.rimHeight],
          [bottomX, bottomY, netBottom]
        ],
        0.05,
        0xffffff,
        0.75
      );
    }

    this.strokeShape(
      this.arcPoints(
        this.hoop.x,
        this.hoop.y,
        (this.court.rimRadius + bottomRadius) / 2,
        0,
        Math.PI * 2,
        14,
        this.court.rimHeight - drop * 0.5
      ),
      0.05,
      0xffffff,
      0.6,
      true
    );
    this.strokeShape(
      this.arcPoints(this.hoop.x, this.hoop.y, bottomRadius, 0, Math.PI * 2, 14, netBottom),
      0.05,
      0xffffff,
      0.6,
      true
    );
  }
}
