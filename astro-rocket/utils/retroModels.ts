import { AstroSuitStyle } from '../types';
import { ASTRO_SUIT_STYLES } from '../constants';

/**
 * Draws the 10x18 pixel-art Astro Rocket matching the reference sprite:
 * - Dark charcoal stepped nose cone (2w x 2h tip, 4w x 1h mid, 6w x 1h base)
 * - 6w x 11h colored main fuselage with octagonal yellow-ringed light-blue porthole
 * - Dark charcoal stepped side fins extending 3 rows below the hull bottom
 * Oriented pointing UP at rotation = 0 (add Math.PI / 2 when physics angle 0 points right).
 */
export function drawRetroPixelRocket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rotation: number,
  color: string,
  _frameColor: string,
  options: {
    scale?: number;
    isMoving?: boolean;
    shieldActive?: boolean;
    weaponId?: string | null;
    frame?: number;
  } = {}
) {
  const {
    scale = 1,
    isMoving = false,
    shieldActive = false,
    weaponId = null,
    frame = 0,
  } = options;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(rotation);
  ctx.scale(scale, scale);

  // Pixel unit: 10 cols wide x 18 rows tall -> 10x18 base pixels centered around (0, 0)
  const b = 1;
  const darkMetal = '#363636';
  const rect = (col: number, row: number, cols: number, rows: number) => {
    ctx.fillRect((col - 5) * b, (row - 9) * b, cols * b, rows * b);
  };

  // 1. Stepped dark charcoal nose cone (rows 0..3)
  ctx.fillStyle = darkMetal;
  rect(4, 0, 2, 2);
  rect(3, 2, 4, 1);
  rect(2, 3, 6, 1);

  // 2. Main hull body (rows 4..14, cols 2..7)
  ctx.fillStyle = color;
  rect(2, 4, 6, 11);

  // 3. Yellow-framed cyan porthole window (rows 6..9)
  ctx.fillStyle = '#facc15';
  rect(4, 6, 2, 1);
  rect(3, 7, 4, 2);
  rect(4, 9, 2, 1);

  ctx.fillStyle = '#7dd3fc';
  rect(4, 7, 2, 2);

  // 4. Stepped dark charcoal side fins (row 12 shoulder, rows 13..17 full fin)
  ctx.fillStyle = darkMetal;
  rect(1, 12, 1, 1);
  rect(8, 12, 1, 1);
  rect(0, 13, 2, 5);
  rect(8, 13, 2, 5);

  // 5. Equipped weapon emitters perched on fin shoulders
  if (weaponId === 'laser' || weaponId === 'spread') {
    ctx.fillStyle = weaponId === 'laser' ? '#22d3ee' : '#facc15';
    rect(1, 11, 1, 1);
    rect(8, 11, 1, 1);
  }

  // 6. Pixel exhaust flame inside bottom cavity between fins when thrusting
  if (isMoving) {
    const pulse = Math.floor(frame / 2) % 2;
    ctx.fillStyle = '#f97316';
    rect(3, 15, 4, 2 + pulse);
    rect(4, 17 + pulse, 2, 1);
    ctx.fillStyle = '#fde047';
    rect(4, 15, 2, 1 + pulse);
  }

  // 7. Pixel shield border when shield is active
  if (shieldActive) {
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1;
    ctx.strokeRect(-6, -10, 12, 20);
  }

  ctx.restore();
}

const SMALL_ASTEROID_PATTERN: number[][] = [
  [0, 1, 1, 0],
  [1, 2, 1, 1],
  [1, 1, 3, 1],
  [0, 1, 1, 0],
];

const ASTEROID_PATTERNS: number[][][] = [
  [
    [0, 0, 1, 1, 1, 1, 0, 0],
    [0, 1, 1, 2, 2, 1, 1, 0],
    [1, 1, 2, 2, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 3, 3, 1],
    [1, 3, 1, 1, 1, 3, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 0],
    [0, 1, 1, 3, 1, 1, 0, 0],
    [0, 0, 1, 1, 1, 0, 0, 0],
  ],
  [
    [0, 1, 1, 1, 0, 0, 0, 0],
    [1, 2, 2, 1, 1, 1, 0, 0],
    [1, 2, 1, 1, 1, 1, 1, 0],
    [1, 1, 1, 3, 3, 1, 1, 1],
    [1, 1, 1, 3, 1, 1, 2, 1],
    [0, 1, 1, 1, 1, 1, 1, 0],
    [0, 0, 1, 3, 1, 1, 0, 0],
    [0, 0, 0, 1, 1, 0, 0, 0],
  ],
];

/**
 * Draws an ultra-retro chunky pixel-block asteroid sprite (4x4 for mini, 8x8 for medium/large).
 */
export function drawRetroPixelAsteroid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rotation: number,
  points?: number[],
  shadeColor = '#64748b'
) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  // Snap rotation to 90-degree increments for pure old-school pixel crispness
  const snappedRot = Math.round(rotation / (Math.PI / 2)) * (Math.PI / 2);
  ctx.rotate(snappedRot);

  if (size <= 6) {
    const offset = -2;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const val = SMALL_ASTEROID_PATTERN[r][c];
        if (val === 0) continue;
        ctx.fillStyle = val === 1 ? shadeColor : val === 2 ? '#94a3b8' : '#334155';
        ctx.fillRect(offset + c, offset + r, 1, 1);
      }
    }
    ctx.restore();
    return;
  }

  const variant = points && points.length > 0 ? Math.round(points[0]) % ASTEROID_PATTERNS.length : 0;
  const grid = ASTEROID_PATTERNS[variant];
  const cell = Math.max(1, Math.round(size / 8));
  const offset = -4 * cell;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const val = grid[r][c];
      if (val === 0) continue;
      ctx.fillStyle = val === 1 ? shadeColor : val === 2 ? '#94a3b8' : '#334155';
      ctx.fillRect(offset + c * cell, offset + r * cell, cell, cell);
    }
  }

  ctx.restore();
}

/**
 * Draws the custom Metal Pixel Astronaut with back-mounted Air Jetpack on an HTML5 Canvas.
 */
export function drawCanvasPixelAstronaut(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pixelSize = 3,
  options: {
    suitStyle?: AstroSuitStyle | string;
    facing?: 1 | -1;
    walkPhase?: number;
    jetpackFlame?: boolean;
    hasGun?: boolean;
    aimAngle?: number;
    visorPixels?: string[][];
  } = {}
) {
  const {
    suitStyle = 'metal',
    facing = 1,
    walkPhase = 0,
    jetpackFlame = false,
    hasGun = false,
    aimAngle = 0,
    visorPixels,
  } = options;

  const stylePreset = ASTRO_SUIT_STYLES.find((s) => s.id === suitStyle) || ASTRO_SUIT_STYLES[0];
  const pPrimary = stylePreset.primary;
  const pShade = stylePreset.shade;
  const pAccent = stylePreset.accent;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(facing, 1);

  const px = (col: number, row: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(col * pixelSize),
      Math.round(row * pixelSize),
      Math.round(w * pixelSize),
      Math.round(h * pixelSize)
    );
  };

  // 1. Back-mounted Jetpack containing compressed cyan Air
  px(-6, 5, 3, 7, '#475569'); // metal pack housing
  px(-7, 6, 1, 5, '#334155'); // outer rim
  px(-6, 6, 2, 4, '#0ea5e9'); // compressed air cylinder
  px(-6, 6, 1, 2, '#bae6fd'); // bright air bubble / specular highlight
  px(-5, 12, 2, 1, '#1e293b'); // jet nozzle
  if (jetpackFlame) {
    px(-5, 13, 2, 2, '#38bdf8');
    px(-5, 14, 1, 2, '#e0f2fe');
  }

  // 2. Helmet (metallic dome)
  px(-2, 0, 6, 1, pPrimary);
  px(-3, 1, 8, 5, pPrimary);
  px(-3, 1, 1, 5, pShade); // metallic side shadow
  px(-2, 1, 5, 1, '#f8fafc'); // metal shine highlight
  px(-2, 6, 6, 1, pShade); // neck collar ring

  // 3. Visor (customizable 5x2 visor)
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 5; c++) {
      const customColor = visorPixels?.[r]?.[c];
      const cellColor = customColor && customColor !== 'DEFAULT' ? customColor : (c === 0 && r === 0 ? '#38bdf8' : '#0f172a');
      px(-1 + c, 3 + r, 1, 1, cellColor);
    }
  }

  // 4. Armored Torso
  px(-3, 7, 8, 4, pPrimary);
  px(-3, 7, 2, 4, pShade); // metal side plate
  px(-1, 8, 4, 2, '#475569'); // chest control console
  px(0, 8, 1, 1, pAccent); // air gauge indicator light
  px(2, 8, 1, 1, '#22c55e');

  // 5. Legs (animated walk step when walkPhase !== 0)
  const stride = Math.round(Math.sin(walkPhase) * 1.4);
  px(-2 + stride, 11, 2, 2, pPrimary);
  px(-2 + stride, 13, 2, 1, '#1e293b'); // left boot
  px(2 - stride, 11, 2, 2, pShade);
  px(2 - stride, 13, 2, 1, '#0f172a'); // right boot

  // 6. Front Arm / Blaster
  if (hasGun) {
    ctx.save();
    ctx.translate(3 * pixelSize, 8 * pixelSize);
    ctx.rotate(aimAngle);
    ctx.fillStyle = pPrimary;
    ctx.fillRect(0, -pixelSize * 0.5, pixelSize * 3, pixelSize * 1.5);
    ctx.fillStyle = '#334155';
    ctx.fillRect(pixelSize * 2, -pixelSize * 0.8, pixelSize * 3.5, pixelSize * 1.4);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(pixelSize * 5, -pixelSize * 0.6, pixelSize * 1, pixelSize * 1);
    ctx.restore();
  } else {
    px(4, 7, 1, 3, pShade);
  }

  ctx.restore();
}
