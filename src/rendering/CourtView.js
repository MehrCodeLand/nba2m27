import { PerspectiveGraphics } from './PerspectiveGraphics.js';

const FLOOR_COLOR = 0xc28c4e;
const FLOOR_DARK = 0xb47f43;
const APRON_COLOR = 0x121826;
const LINE_COLOR = 0xf6f4ef;

export class CourtView extends PerspectiveGraphics {
  constructor(scene, court, projector, palette) {
    super(scene, projector, 1);
    this.court = court;
    this.palette = palette;
  }

  draw() {
    const court = this.court;
    this.clear();

    this.fillShape(
      [
        [-11, -9],
        [court.length + 11, -9],
        [court.length + 11, court.width + 9],
        [-11, court.width + 9]
      ],
      APRON_COLOR,
      1
    );

    this.fillShape(
      [
        [0, 0],
        [court.length, 0],
        [court.length, court.width],
        [0, court.width]
      ],
      FLOOR_COLOR,
      1
    );

    for (let y = 2.5; y < court.width; y += 5) {
      this.strokeShape(
        [
          [0, y],
          [court.length, y]
        ],
        0.09,
        FLOOR_DARK,
        0.55
      );
    }

    this.drawCenterCourt();
    this.drawHalfCourt();
    this.drawBasketArea(0);
    this.drawBasketArea(1);
    this.drawBoundary();
    return this;
  }

  drawCenterCourt() {
    const court = this.court;
    this.fillShape(
      this.arcPoints(court.centerX, court.centerY, court.centerCircleRadius, 0, Math.PI * 2, 40),
      this.palette.centerCircle,
      0.5
    );
    this.strokeShape(
      this.arcPoints(court.centerX, court.centerY, court.centerCircleRadius, 0, Math.PI * 2, 40),
      0.17,
      LINE_COLOR,
      0.95,
      true
    );
    this.strokeShape(
      this.arcPoints(court.centerX, court.centerY, 2, 0, Math.PI * 2, 24),
      0.17,
      LINE_COLOR,
      0.7,
      true
    );
  }

  drawHalfCourt() {
    const court = this.court;
    this.strokeShape(
      [
        [court.centerX, 0],
        [court.centerX, court.width]
      ],
      0.17,
      LINE_COLOR,
      0.95
    );
  }

  drawBoundary() {
    const court = this.court;
    this.strokeShape(
      [
        [0, 0],
        [court.length, 0],
        [court.length, court.width],
        [0, court.width]
      ],
      0.21,
      LINE_COLOR,
      1,
      true
    );
  }

  drawBasketArea(basketIndex) {
    const court = this.court;
    const hoop = court.hoop(basketIndex);
    const inward = basketIndex === 0 ? 1 : -1;
    const baselineX = basketIndex === 0 ? 0 : court.length;
    const freeThrowX = baselineX + inward * court.freeThrowLineX;
    const paintTop = court.centerY - court.paintHalfWidth;
    const paintBottom = court.centerY + court.paintHalfWidth;

    this.fillShape(
      [
        [baselineX, paintTop],
        [freeThrowX, paintTop],
        [freeThrowX, paintBottom],
        [baselineX, paintBottom]
      ],
      this.palette.paint,
      0.55
    );

    this.strokeShape(
      [
        [baselineX, paintTop],
        [freeThrowX, paintTop],
        [freeThrowX, paintBottom],
        [baselineX, paintBottom]
      ],
      0.17,
      LINE_COLOR,
      0.95,
      true
    );

    this.strokeShape(
      this.arcPoints(
        freeThrowX,
        court.centerY,
        court.freeThrowCircleRadius,
        inward > 0 ? -Math.PI / 2 : Math.PI / 2,
        inward > 0 ? Math.PI / 2 : (Math.PI * 3) / 2,
        24
      ),
      0.17,
      LINE_COLOR,
      0.95
    );

    this.strokeShape(
      this.arcPoints(
        hoop.x,
        hoop.y,
        court.restrictedAreaRadius,
        inward > 0 ? -Math.PI / 2 : Math.PI / 2,
        inward > 0 ? Math.PI / 2 : (Math.PI * 3) / 2,
        18
      ),
      0.14,
      LINE_COLOR,
      0.8
    );

    this.drawThreePointLine(basketIndex);

    this.strokeShape(
      [
        [baselineX + inward * 4, court.centerY - 3],
        [baselineX + inward * 4, court.centerY + 3]
      ],
      0.17,
      LINE_COLOR,
      0.9
    );
  }

  drawThreePointLine(basketIndex) {
    const court = this.court;
    const hoop = court.hoop(basketIndex);
    const inward = basketIndex === 0 ? 1 : -1;
    const baselineX = basketIndex === 0 ? 0 : court.length;
    const cornerX = baselineX + inward * court.threePointCornerX;
    const reach = Math.abs(cornerX - hoop.x);
    const halfSpan = Math.sqrt(Math.max(0, court.threePointRadius ** 2 - reach ** 2));
    const nearY = court.centerY - halfSpan;
    const farY = court.centerY + halfSpan;
    const sweep = Math.acos(reach / court.threePointRadius);
    const baseAngle = inward > 0 ? 0 : Math.PI;

    this.strokeShape(
      [
        [baselineX, nearY],
        [cornerX, nearY]
      ],
      0.17,
      LINE_COLOR,
      0.95
    );
    this.strokeShape(
      [
        [baselineX, farY],
        [cornerX, farY]
      ],
      0.17,
      LINE_COLOR,
      0.95
    );
    this.strokeShape(
      this.arcPoints(hoop.x, hoop.y, court.threePointRadius, baseAngle - sweep, baseAngle + sweep, 36),
      0.17,
      LINE_COLOR,
      0.95
    );
  }
}
