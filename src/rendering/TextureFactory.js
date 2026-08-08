const SPRITE_WIDTH = 76;
const SPRITE_HEIGHT = 124;
const HIP_Y = 66;
const SHOULDER_Y = 38;

const SKIN_TONES = ['#8d5a3b', '#c68642', '#5c3a24', '#e0ac69'];

export const PlayerPose = Object.freeze({
  IDLE: 'idle',
  RUN_0: 'run0',
  RUN_1: 'run1',
  RUN_2: 'run2',
  RUN_3: 'run3',
  SHOOT: 'shoot',
  DEFEND: 'defend'
});

const RUN_POSES = [PlayerPose.RUN_0, PlayerPose.RUN_1, PlayerPose.RUN_2, PlayerPose.RUN_3];

function shade(hex, amount) {
  const value = hex.replace('#', '');
  const num = parseInt(value, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (num & 255) + amount));
  return `rgb(${r}, ${g}, ${b})`;
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function poseAngles(pose) {
  if (pose === PlayerPose.SHOOT) {
    return { legA: 0.12, legB: -0.12, armA: 2.55, armB: 2.35, bob: -4 };
  }
  if (pose === PlayerPose.DEFEND) {
    return { legA: 0.42, legB: -0.42, armA: 1.35, armB: -1.35, bob: 3 };
  }
  if (pose === PlayerPose.IDLE) {
    return { legA: 0.12, legB: -0.14, armA: 0.22, armB: -0.24, bob: 0 };
  }
  const index = RUN_POSES.indexOf(pose);
  const t = (index / RUN_POSES.length) * Math.PI * 2;
  return {
    legA: Math.sin(t) * 0.62,
    legB: Math.sin(t + Math.PI) * 0.62,
    armA: Math.sin(t + Math.PI) * 0.7,
    armB: Math.sin(t) * 0.7,
    bob: Math.abs(Math.cos(t)) * -3
  };
}

function drawLeg(ctx, hipX, hipY, angle, colors) {
  const thighLength = 24;
  const shinLength = 24;
  const kneeX = hipX + Math.sin(angle) * thighLength;
  const kneeY = hipY + Math.cos(angle) * thighLength;
  const ankleAngle = angle * 0.35;
  const ankleX = kneeX + Math.sin(ankleAngle) * shinLength;
  const ankleY = kneeY + Math.cos(ankleAngle) * shinLength;

  limb(ctx, hipX, hipY, kneeX, kneeY, 12, colors.skin);
  limb(ctx, kneeX, kneeY, ankleX, ankleY, 10, colors.skin);

  ctx.fillStyle = colors.shoe;
  ctx.beginPath();
  ctx.ellipse(ankleX + Math.sin(angle) * 3, ankleY + 3, 8, 5, angle * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawArm(ctx, shoulderX, shoulderY, angle, colors) {
  const upperLength = 17;
  const foreLength = 16;
  const elbowX = shoulderX + Math.sin(angle) * upperLength;
  const elbowY = shoulderY + Math.cos(angle) * upperLength;
  const foreAngle = angle * 0.75;
  const handX = elbowX + Math.sin(foreAngle) * foreLength;
  const handY = elbowY + Math.cos(foreAngle) * foreLength;

  limb(ctx, shoulderX, shoulderY, elbowX, elbowY, 10, colors.skin);
  limb(ctx, elbowX, elbowY, handX, handY, 8, colors.skin);

  ctx.fillStyle = colors.skin;
  ctx.beginPath();
  ctx.arc(handX, handY, 4.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawJersey(ctx, colors, bob) {
  const top = SHOULDER_Y - 6 + bob;
  const bottom = HIP_Y + 4 + bob;
  ctx.fillStyle = colors.jersey;
  ctx.beginPath();
  ctx.moveTo(24, top + 4);
  ctx.quadraticCurveTo(38, top - 6, 52, top + 4);
  ctx.lineTo(55, bottom);
  ctx.lineTo(21, bottom);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = colors.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(24, top + 5);
  ctx.lineTo(21, bottom);
  ctx.moveTo(52, top + 5);
  ctx.lineTo(55, bottom);
  ctx.stroke();

  ctx.fillStyle = colors.trim;
  ctx.beginPath();
  ctx.moveTo(31, top + 1);
  ctx.quadraticCurveTo(38, top + 12, 45, top + 1);
  ctx.quadraticCurveTo(38, top + 6, 31, top + 1);
  ctx.fill();
}

function drawShorts(ctx, colors, bob) {
  const top = HIP_Y - 6 + bob;
  ctx.fillStyle = colors.shorts;
  ctx.beginPath();
  ctx.moveTo(21, top);
  ctx.lineTo(55, top);
  ctx.lineTo(57, top + 22);
  ctx.lineTo(40, top + 20);
  ctx.lineTo(36, top + 20);
  ctx.lineTo(19, top + 22);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = colors.trim;
  ctx.fillRect(19, top + 20, 38, 3);
}

function drawHead(ctx, colors, bob) {
  const headY = 21 + bob;
  ctx.fillStyle = colors.skin;
  ctx.beginPath();
  ctx.arc(38, headY, 10.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colors.hair;
  ctx.beginPath();
  ctx.arc(38, headY - 1.5, 10.5, Math.PI * 1.06, Math.PI * 1.94);
  ctx.fill();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.beginPath();
  ctx.arc(38, headY + 9, 7, Math.PI, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, pose, colors) {
  const angles = poseAngles(pose);
  const bob = angles.bob;

  drawLeg(ctx, 33, HIP_Y + bob, angles.legB, colors);
  drawArm(ctx, 27, SHOULDER_Y + bob, angles.armB, colors);
  drawShorts(ctx, colors, bob);
  drawLeg(ctx, 43, HIP_Y + bob, angles.legA, colors);
  drawJersey(ctx, colors, bob);
  drawArm(ctx, 49, SHOULDER_Y + bob, angles.armA, colors);
  drawHead(ctx, colors, bob);
}

export class TextureFactory {
  static playerKey(teamId, variant, pose) {
    return `actor:${teamId}:${variant}:${pose}`;
  }

  static runPoses() {
    return RUN_POSES;
  }

  static buildTeamTextures(scene, team, variants = 2) {
    const keys = [];
    for (let variant = 0; variant < variants; variant += 1) {
      for (const pose of Object.values(PlayerPose)) {
        const key = TextureFactory.playerKey(team.id, variant, pose);
        keys.push(key);
        if (scene.textures.exists(key)) {
          continue;
        }
        const canvas = scene.textures.createCanvas(key, SPRITE_WIDTH, SPRITE_HEIGHT);
        const ctx = canvas.getContext();
        ctx.clearRect(0, 0, SPRITE_WIDTH, SPRITE_HEIGHT);
        drawPlayer(ctx, pose, {
          jersey: team.colors.primary,
          shorts: shade(team.colors.primary, -18),
          trim: team.colors.secondary,
          skin: SKIN_TONES[variant % SKIN_TONES.length],
          hair: '#1b1410',
          shoe: '#f2f2f2'
        });
        canvas.refresh();
      }
    }
    return keys;
  }

  static buildBall(scene, key = 'ball') {
    if (scene.textures.exists(key)) {
      return key;
    }
    const size = 48;
    const canvas = scene.textures.createCanvas(key, size, size);
    const ctx = canvas.getContext();
    const radius = size / 2 - 2;
    const gradient = ctx.createRadialGradient(size * 0.36, size * 0.32, 2, size / 2, size / 2, radius);
    gradient.addColorStop(0, '#f6ac6a');
    gradient.addColorStop(0.55, '#e07a24');
    gradient.addColorStop(1, '#a94c10');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(40, 18, 6, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(size / 2, 2);
    ctx.lineTo(size / 2, size - 2);
    ctx.moveTo(2, size / 2);
    ctx.lineTo(size - 2, size / 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(size / 2, size / 2, radius * 0.55, radius, 0, 0, Math.PI * 2);
    ctx.stroke();

    canvas.refresh();
    return key;
  }

  static buildShadow(scene, key = 'shadow') {
    if (scene.textures.exists(key)) {
      return key;
    }
    const width = 96;
    const height = 48;
    const canvas = scene.textures.createCanvas(key, width, height);
    const ctx = canvas.getContext();
    const gradient = ctx.createRadialGradient(width / 2, height / 2, 2, width / 2, height / 2, width / 2);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
    gradient.addColorStop(0.6, 'rgba(0, 0, 0, 0.22)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    canvas.refresh();
    return key;
  }

  static buildSelectionRing(scene, key = 'selection-ring') {
    if (scene.textures.exists(key)) {
      return key;
    }
    const width = 128;
    const height = 64;
    const canvas = scene.textures.createCanvas(key, width, height);
    const ctx = canvas.getContext();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(width / 2, height / 2, width / 2 - 8, height / 2 - 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(width / 2, height / 2, width / 2 - 3, height / 2 - 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    canvas.refresh();
    return key;
  }

  static buildCrowd(scene, key = 'crowd') {
    if (scene.textures.exists(key)) {
      return key;
    }
    const width = 256;
    const height = 160;
    const canvas = scene.textures.createCanvas(key, width, height);
    const ctx = canvas.getContext();

    const backdrop = ctx.createLinearGradient(0, 0, 0, height);
    backdrop.addColorStop(0, '#0a0d16');
    backdrop.addColorStop(1, '#171d2c');
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, width, height);

    const palette = ['#2c3346', '#3a4258', '#242a3a', '#4a5268', '#1d2230', '#565f78'];
    for (let row = 0; row < 11; row += 1) {
      const y = 10 + row * 14;
      for (let column = 0; column < 34; column += 1) {
        const x = 4 + column * 7.6 + (row % 2 ? 3.6 : 0);
        ctx.fillStyle = palette[(row * 7 + column * 3) % palette.length];
        ctx.beginPath();
        ctx.arc(x, y, 3.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(0, y + 4, width, 4);
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, height - 18, width, 18);
    canvas.refresh();
    return key;
  }
}
