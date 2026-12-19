import { FighterConfig, FighterId } from './types';

export type SpritePoseKey = keyof FighterSpriteSet;

export interface ProcessedPose {
  canvas: HTMLCanvasElement;
  flashCanvas: HTMLCanvasElement;
  altCanvases?: Record<number, HTMLCanvasElement>;
  shirtlessCanvas?: HTMLCanvasElement;
  altShirtlessCanvases?: Record<number, HTMLCanvasElement>;
  width: number;
  height: number;
  // Normalized anchor X (0..1) representing horizontal foot/body center so poses never jitter
  anchorX: number;
  ready: boolean;
}

export interface FighterSpriteSet {
  idle: ProcessedPose;
  crouch: ProcessedPose;
  punch: ProcessedPose;
  kick: ProcessedPose;
  special: ProcessedPose;
  walkA: ProcessedPose;
  walkB: ProcessedPose;
  walkC: ProcessedPose;
  koHit: ProcessedPose;
  koFall: ProcessedPose;
  koDown: ProcessedPose;
}

const spriteSetCache = new Map<string, FighterSpriteSet>();

// Logical CPS-1 Street Fighter II arcade sprite height (~96px tall drawn at ~280px = ~2.9x crisp pixels)
export const ARCADE_PIXEL_HEIGHT = 96;

// Subtle 2x2 ordered Bayer matrix kept light so dark outfits and skin stay crisp
const BAYER_2X2 = [
  [-3, 2],
  [3, -2],
];

function emptyPose(): ProcessedPose {
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = 1;
  return {
    canvas: c,
    flashCanvas: c,
    width: 1,
    height: 1,
    anchorX: 0.5,
    ready: false,
  };
}

export function preloadFighterSprites(config: FighterConfig): FighterSpriteSet {
  const existing = spriteSetCache.get(config.id);
  if (existing) return existing;

  const set: FighterSpriteSet = {
    idle: emptyPose(),
    crouch: emptyPose(),
    punch: emptyPose(),
    kick: emptyPose(),
    special: emptyPose(),
    walkA: emptyPose(),
    walkB: emptyPose(),
    walkC: emptyPose(),
    koHit: emptyPose(),
    koFall: emptyPose(),
    koDown: emptyPose(),
  };
  spriteSetCache.set(config.id, set);

  // 1. Load upright narrow-stance idle sprite
  const fid = config.id;
  const swap = Boolean(config.beachPaletteSwap);
  const trimSelin = Boolean(config.selinBikiniTrim);
  const idleImg = new Image();
  idleImg.crossOrigin = 'anonymous';
  idleImg.onload = () => {
    try {
      const keyed = applyChromaKey(idleImg, config.chromaKey);
      set.idle = extractCrop(
        keyed.canvas,
        0,
        0,
        keyed.canvas.width - 1,
        keyed.canvas.height - 1,
        ARCADE_PIXEL_HEIGHT,
        swap,
        trimSelin,
        fid,
        'idle',
      );
    } catch {
      // Keep graceful placeholder
    }
  };
  idleImg.src = config.sprite;

  // 1b. Load real crouching guard sprite at 72% standing arcade height for exact uniform pixel size!
  const crouchImg = new Image();
  crouchImg.crossOrigin = 'anonymous';
  crouchImg.onload = () => {
    try {
      const keyed = applyChromaKey(crouchImg, config.chromaKey);
      set.crouch = extractCrop(
        keyed.canvas,
        0,
        0,
        keyed.canvas.width - 1,
        keyed.canvas.height - 1,
        Math.round(ARCADE_PIXEL_HEIGHT * 0.72),
        swap,
        trimSelin,
        fid,
        'crouch',
      );
    } catch {
      // Fall back to idle if crouch fails
    }
  };
  crouchImg.src = config.crouchSprite;

  // 2. Load 3-pose action sprite sheet [punch | kick | special] via 2D connected components
  const sheetImg = new Image();
  sheetImg.crossOrigin = 'anonymous';
  sheetImg.onload = () => {
    try {
      const keyed = applyChromaKey(sheetImg, config.chromaKey);
      const boxes = detectConnectedPoseBoxes(keyed.canvas, 3).sort((a, b) => a.minX - b.minX);
      if (boxes.length === 3) {
        set.punch = extractMaskedPose(keyed.canvas, boxes[0], ARCADE_PIXEL_HEIGHT / Math.max(1, boxes[0].maxY - boxes[0].minY + 1), false, true, swap, trimSelin, fid, 'punch');
        set.kick = extractMaskedPose(keyed.canvas, boxes[1], ARCADE_PIXEL_HEIGHT / Math.max(1, boxes[1].maxY - boxes[1].minY + 1), false, true, swap, trimSelin, fid, 'kick');
        set.special = extractMaskedPose(keyed.canvas, boxes[2], ARCADE_PIXEL_HEIGHT / Math.max(1, boxes[2].maxY - boxes[2].minY + 1), false, true, swap, trimSelin, fid, 'special');
      } else {
        const ranges = detectHorizontalPoseRanges(keyed.colOpaque, keyed.canvas.width);
        const h = keyed.canvas.height - 1;
        set.punch = extractCrop(keyed.canvas, ranges[0][0], 0, ranges[0][1], h, ARCADE_PIXEL_HEIGHT, swap, trimSelin, fid, 'punch');
        set.kick = extractCrop(keyed.canvas, ranges[1][0], 0, ranges[1][1], h, ARCADE_PIXEL_HEIGHT, swap, trimSelin, fid, 'kick');
        set.special = extractCrop(keyed.canvas, ranges[2][0], 0, ranges[2][1], h, ARCADE_PIXEL_HEIGHT, swap, trimSelin, fid, 'special');
      }
    } catch {
      // Fall back to idle if sheet fails
    }
  };
  sheetImg.src = config.poseSheet;

  // 3. Load 3-frame walk-cycle sprite sheet [walkA | walkB (passing) | walkC] via 2D connected components
  const walkImg = new Image();
  walkImg.crossOrigin = 'anonymous';
  walkImg.onload = () => {
    try {
      const keyed = applyChromaKey(walkImg, config.chromaKey);
      const boxes = detectConnectedPoseBoxes(keyed.canvas, 3).sort((a, b) => a.minX - b.minX);
      if (boxes.length === 3) {
        set.walkA = extractMaskedPose(keyed.canvas, boxes[0], ARCADE_PIXEL_HEIGHT / Math.max(1, boxes[0].maxY - boxes[0].minY + 1), false, true, swap, trimSelin, fid, 'walkA');
        set.walkB = extractMaskedPose(keyed.canvas, boxes[1], ARCADE_PIXEL_HEIGHT / Math.max(1, boxes[1].maxY - boxes[1].minY + 1), false, true, swap, trimSelin, fid, 'walkB');
        set.walkC = extractMaskedPose(keyed.canvas, boxes[2], ARCADE_PIXEL_HEIGHT / Math.max(1, boxes[2].maxY - boxes[2].minY + 1), false, true, swap, trimSelin, fid, 'walkC');
      } else {
        const ranges = detectHorizontalPoseRanges(keyed.colOpaque, keyed.canvas.width);
        const h = keyed.canvas.height - 1;
        set.walkA = extractCrop(keyed.canvas, ranges[0][0], 0, ranges[0][1], h, ARCADE_PIXEL_HEIGHT, swap, trimSelin, fid, 'walkA');
        set.walkB = extractCrop(keyed.canvas, ranges[1][0], 0, ranges[1][1], h, ARCADE_PIXEL_HEIGHT, swap, trimSelin, fid, 'walkB');
        set.walkC = extractCrop(keyed.canvas, ranges[2][0], 0, ranges[2][1], h, ARCADE_PIXEL_HEIGHT, swap, trimSelin, fid, 'walkC');
      }
    } catch {
      // Fall back to idle if walk sheet fails
    }
  };
  walkImg.src = config.walkSheet;

  // 4. Load 3-pose KO/death sheet using 2D connected components (handles overlapping fall/lying X spans!)
  const koImg = new Image();
  koImg.crossOrigin = 'anonymous';
  koImg.onload = () => {
    try {
      const keyed = applyChromaKey(koImg, config.chromaKey);
      const boxes = detectConnectedPoseBoxes(keyed.canvas, 3);
      if (boxes.length === 3) {
        // Sort by leftmost X -> koHit is the upright staggering pose on the left
        const byX = [...boxes].sort((a, b) => a.minX - b.minX);
        const hitBox = byX[0];
        // Between remaining two, the one lower on the ground (higher maxY & flatter aspect) is koDown
        const rest = byX.slice(1).sort((a, b) => {
          const aFlat = (a.maxX - a.minX) / Math.max(1, a.maxY - a.minY);
          const bFlat = (b.maxX - b.minX) / Math.max(1, b.maxY - b.minY);
          return bFlat - aFlat;
        });
        const downBox = rest[0];
        const fallBox = rest[1];

        // Single uniform scale based on upright stagger height so falling/lying bodies keep exact proportions!
        const hitH = Math.max(1, hitBox.maxY - hitBox.minY + 1);
        const uniformScale = ARCADE_PIXEL_HEIGHT / hitH;

        set.koHit = extractMaskedPose(keyed.canvas, hitBox, uniformScale, false, true, swap, trimSelin, fid, 'koHit');
        set.koFall = extractMaskedPose(keyed.canvas, fallBox, uniformScale, false, false, swap, trimSelin, fid, 'koFall');
        set.koDown = extractMaskedPose(
          keyed.canvas,
          downBox,
          uniformScale,
          Boolean(config.flipKoDown),
          false,
          swap,
          trimSelin,
          fid,
          'koDown',
        );
      }
    } catch {
      // Fall back safely if KO sheet fails
    }
  };
  koImg.src = config.koSheet;

  return set;
}

function applyChromaKey(
  img: HTMLImageElement,
  chromaKey: 'green' | 'magenta',
): { canvas: HTMLCanvasElement; colOpaque: Int32Array } {
  const srcW = img.naturalWidth;
  const srcH = img.naturalHeight;
  const tmpCanvas = document.createElement('canvas');
  tmpCanvas.width = srcW;
  tmpCanvas.height = srcH;
  const ctx = tmpCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Could not acquire 2D context for chroma keying');

  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, srcW, srcH);
  const data = imageData.data;

  const cornerR = data[0];
  const cornerG = data[1];
  const cornerB = data[2];
  const colOpaque = new Int32Array(srcW);

  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      const idx = (y * srcW + x) * 4;
      let r = data[idx];
      let g = data[idx + 1];
      let b = data[idx + 2];

      let keyStrength = 0;
      if (chromaKey === 'green') {
        const gDominance = g - Math.max(r, b);
        const cornerDist = Math.hypot(r - cornerR, g - cornerG, b - cornerB);
        if (cornerDist < 95 || gDominance > 50) {
          keyStrength = 1;
        } else if (gDominance > 16) {
          keyStrength = Math.min(1, (gDominance - 16) / 34);
        }
        // Remove green edge fringe around hair, headbands, and boots
        if (gDominance > 6) {
          g = Math.min(g, Math.max(r, b) * 1.03);
          data[idx + 1] = g;
        }
      } else {
        const mDominance = Math.min(r, b) - g;
        const cornerDist = Math.hypot(r - cornerR, g - cornerG, b - cornerB);
        if (cornerDist < 102 || mDominance > 54) {
          keyStrength = 1;
        } else if (mDominance > 16) {
          keyStrength = Math.min(1, (mDominance - 16) / 38);
        }
        // Remove magenta fringe from white sneakers & teal jacket
        if (mDominance > 8 && keyStrength > 0) {
          const rbCap = Math.min(255, g + 18);
          r = Math.min(r, rbCap);
          b = Math.min(b, rbCap);
          data[idx] = r;
          data[idx + 2] = b;
        }
      }

      const alpha = Math.round((1 - keyStrength) * 255);
      data[idx + 3] = alpha;
      if (alpha > 110) {
        colOpaque[x]++;
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return { canvas: tmpCanvas, colOpaque };
}

interface PoseComponentBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  area: number;
  label: number;
  labels: Int32Array;
  gridW: number;
  gridH: number;
  step: number;
}

// Fast 2D connected-components detector (downsampled 4x for ~1ms execution)
// Cleanly isolates sprites even when two poses overlap horizontally (like airborne fall above lying KO!)
function detectConnectedPoseBoxes(srcCanvas: HTMLCanvasElement, targetCount: number): PoseComponentBox[] {
  const step = 4;
  const srcW = srcCanvas.width;
  const srcH = srcCanvas.height;
  const gridW = Math.ceil(srcW / step);
  const gridH = Math.ceil(srcH / step);

  const ctx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  const data = ctx.getImageData(0, 0, srcW, srcH).data;

  const mask = new Uint8Array(gridW * gridH);
  for (let gy = 0; gy < gridH; gy++) {
    const sy = Math.min(srcH - 1, gy * step);
    for (let gx = 0; gx < gridW; gx++) {
      const sx = Math.min(srcW - 1, gx * step);
      if (data[(sy * srcW + sx) * 4 + 3] > 110) {
        mask[gy * gridW + gx] = 1;
      }
    }
  }

  const labels = new Int32Array(gridW * gridH);
  const comps: PoseComponentBox[] = [];
  const queue = new Int32Array(gridW * gridH);
  let currentLabel = 0;

  for (let gy = 0; gy < gridH; gy++) {
    for (let gx = 0; gx < gridW; gx++) {
      const startIdx = gy * gridW + gx;
      if (!mask[startIdx] || labels[startIdx]) continue;

      currentLabel++;
      let head = 0;
      let tail = 0;
      queue[tail++] = startIdx;
      labels[startIdx] = currentLabel;

      let minGX = gx;
      let maxGX = gx;
      let minGY = gy;
      let maxGY = gy;
      let area = 0;

      while (head < tail) {
        const idx = queue[head++];
        const cx = idx % gridW;
        const cy = (idx - cx) / gridW;
        area++;
        if (cx < minGX) minGX = cx;
        if (cx > maxGX) maxGX = cx;
        if (cy < minGY) minGY = cy;
        if (cy > maxGY) maxGY = cy;

        // 8-neighbor flood fill so thin headbands/laces stay attached to the body
        for (let dy = -1; dy <= 1; dy++) {
          const ny = cy + dy;
          if (ny < 0 || ny >= gridH) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = cx + dx;
            if (nx < 0 || nx >= gridW) continue;
            const nIdx = ny * gridW + nx;
            if (mask[nIdx] && !labels[nIdx]) {
              labels[nIdx] = currentLabel;
              queue[tail++] = nIdx;
            }
          }
        }
      }

      if (area > 40) {
        comps.push({
          minX: Math.max(0, minGX * step - step),
          minY: Math.max(0, minGY * step - step),
          maxX: Math.min(srcW - 1, maxGX * step + step),
          maxY: Math.min(srcH - 1, maxGY * step + step),
          area,
          label: currentLabel,
          labels,
          gridW,
          gridH,
          step,
        });
      }
    }
  }

  return comps.sort((a, b) => b.area - a.area).slice(0, targetCount);
}

function extractMaskedPose(
  srcCanvas: HTMLCanvasElement,
  box: PoseComponentBox,
  uniformScale: number,
  flipX: boolean,
  isUprightAnchor: boolean,
  beachPaletteSwap = false,
  selinBikiniTrim = false,
  fighterId?: FighterId,
  poseKey?: SpritePoseKey,
): ProcessedPose {
  const cropW = Math.max(1, box.maxX - box.minX + 1);
  const cropH = Math.max(1, box.maxY - box.minY + 1);

  // Isolate strictly this connected component so overlapping neighbor corners never leak in!
  const isolated = document.createElement('canvas');
  isolated.width = cropW;
  isolated.height = cropH;
  const ictx = isolated.getContext('2d', { willReadFrequently: true });
  if (!ictx) return emptyPose();

  if (flipX) {
    ictx.translate(cropW, 0);
    ictx.scale(-1, 1);
  }
  ictx.drawImage(srcCanvas, box.minX, box.minY, cropW, cropH, 0, 0, cropW, cropH);

  const img = ictx.getImageData(0, 0, cropW, cropH);
  const data = img.data;
  const { labels, gridW, gridH, step, label } = box;

  for (let y = 0; y < cropH; y++) {
    const sy = box.minY + y;
    const gy = Math.min(gridH - 1, Math.floor(sy / step));
    for (let x = 0; x < cropW; x++) {
      const sx = flipX ? box.maxX - x : box.minX + x;
      const gx = Math.min(gridW - 1, Math.floor(sx / step));
      // Allow a 1-cell border around the component so anti-aliased edges survive intact
      const owned =
        labels[gy * gridW + gx] === label ||
        (gx > 0 && labels[gy * gridW + gx - 1] === label) ||
        (gx < gridW - 1 && labels[gy * gridW + gx + 1] === label) ||
        (gy > 0 && labels[(gy - 1) * gridW + gx] === label) ||
        (gy < gridH - 1 && labels[(gy + 1) * gridW + gx] === label);
      if (!owned) {
        data[(y * cropW + x) * 4 + 3] = 0;
      }
    }
  }
  ictx.putImageData(img, 0, 0);

  const targetW = Math.max(12, Math.round(cropW * uniformScale));
  const targetH = Math.max(12, Math.round(cropH * uniformScale));
  return pixelizeCanvas(
    isolated,
    0,
    0,
    cropW,
    cropH,
    targetW,
    targetH,
    isUprightAnchor,
    beachPaletteSwap,
    selinBikiniTrim,
    fighterId,
    poseKey,
  );
}

// Finds the 3 separate pose spans on a horizontal sprite sheet using empty column gaps.
function detectHorizontalPoseRanges(
  colOpaque: Int32Array,
  width: number,
): Array<[number, number]> {
  const rawSpans: Array<[number, number]> = [];
  let inSpan = false;
  let start = 0;
  let gap = 0;

  for (let x = 0; x < width; x++) {
    const active = colOpaque[x] > 6;
    if (active) {
      if (!inSpan) {
        inSpan = true;
        start = x;
      }
      gap = 0;
    } else if (inSpan) {
      gap++;
      if (gap > 10) {
        rawSpans.push([start, x - gap]);
        inSpan = false;
      }
    }
  }
  if (inSpan) {
    rawSpans.push([start, width - 1]);
  }

  const bodySpans = rawSpans.filter(([a, b]) => b - a > width * 0.08);
  if (bodySpans.length === 3) {
    return bodySpans;
  }

  if (bodySpans.length > 3) {
    return bodySpans
      .sort((u, v) => (v[1] - v[0]) - (u[1] - u[0]))
      .slice(0, 3)
      .sort((u, v) => u[0] - v[0]);
  }

  const t = Math.floor(width / 3);
  return [
    [0, t - 1],
    [t, t * 2 - 1],
    [t * 2, width - 1],
  ];
}

function extractCrop(
  srcCanvas: HTMLCanvasElement,
  rangeX0: number,
  rangeY0: number,
  rangeX1: number,
  rangeY1: number,
  targetPixelHeight: number,
  beachPaletteSwap = false,
  selinBikiniTrim = false,
  fighterId?: FighterId,
  poseKey?: SpritePoseKey,
): ProcessedPose {
  const spanW = Math.max(1, rangeX1 - rangeX0 + 1);
  const spanH = Math.max(1, rangeY1 - rangeY0 + 1);
  const ctx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return emptyPose();

  const img = ctx.getImageData(rangeX0, rangeY0, spanW, spanH);
  const data = img.data;

  let minX = spanW;
  let maxX = 0;
  let minY = spanH;
  let maxY = 0;

  for (let y = 0; y < spanH; y++) {
    for (let x = 0; x < spanW; x++) {
      if (data[(y * spanW + x) * 4 + 3] > 110) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (minX >= maxX || minY >= maxY) {
    return emptyPose();
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const pixH = targetPixelHeight;
  const pixW = Math.max(12, Math.round((cropW / cropH) * pixH));

  return pixelizeCanvas(
    srcCanvas,
    rangeX0 + minX,
    rangeY0 + minY,
    cropW,
    cropH,
    pixW,
    pixH,
    true,
    beachPaletteSwap,
    selinBikiniTrim,
    fighterId,
    poseKey,
  );
}

// Shared CPS-1 arcade pixelizer: area-downsample -> hard alpha -> warm 16-bit palette quantization -> 1px dark espresso outline
function pixelizeCanvas(
  srcCanvas: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  pixW: number,
  pixH: number,
  useFootAnchor: boolean,
  beachPaletteSwap = false,
  selinBikiniTrim = false,
  fighterId?: FighterId,
  poseKey?: SpritePoseKey,
): ProcessedPose {
  const smallCanvas = document.createElement('canvas');
  smallCanvas.width = pixW;
  smallCanvas.height = pixH;
  const sctx = smallCanvas.getContext('2d', { willReadFrequently: true });
  if (!sctx) return emptyPose();
  sctx.imageSmoothingEnabled = true;
  sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, pixW, pixH);

  const outW = pixW + 2;
  const outH = pixH + 2;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const octx = outCanvas.getContext('2d', { willReadFrequently: true });
  if (!octx) return emptyPose();

  const srcData = sctx.getImageData(0, 0, pixW, pixH).data;

  // Optional CPS-1 palette swap for Deniz: transforms Ece's red jacket/blue jeans into
  // coral-red & white athletic swimwear with hip-hugging swim bottoms and sun-kissed tanned legs!
  let torsoDist: Int16Array | null = null;
  if (beachPaletteSwap) {
    torsoDist = new Int16Array(pixW * pixH).fill(999);
    const q = new Int32Array(pixW * pixH);
    let head = 0;
    let tail = 0;
    for (let y = 0; y < pixH; y++) {
      for (let x = 0; x < pixW; x++) {
        const si = (y * pixW + x) * 4;
        if (srcData[si + 3] < 118) continue;
        const r = srcData[si];
        const g = srcData[si + 1];
        const b = srcData[si + 2];
        // Bright white tank shirt & lower red jacket hem act as exact hip/waist seeds across ALL poses
        const isWhiteShirt = r > 195 && g > 195 && b > 195;
        const isRedTop = r > 110 && r - g > 42 && r - b > 38;
        if (isWhiteShirt || isRedTop) {
          const idx = y * pixW + x;
          torsoDist[idx] = 0;
          q[tail++] = idx;
        }
      }
    }
    const maxBottomDist = Math.max(9, Math.round(ARCADE_PIXEL_HEIGHT * 0.14));
    while (head < tail) {
      const idx = q[head++];
      const d = torsoDist[idx];
      if (d >= maxBottomDist + 2) continue;
      const cx = idx % pixW;
      const cy = (idx - cx) / pixW;
      const neighbors = [
        cx > 0 ? idx - 1 : -1,
        cx < pixW - 1 ? idx + 1 : -1,
        cy > 0 ? idx - pixW : -1,
        cy < pixH - 1 ? idx + pixW : -1,
      ];
      for (const n of neighbors) {
        if (n < 0 || torsoDist[n] <= d + 1) continue;
        if (srcData[n * 4 + 3] < 118) continue;
        const nr = srcData[n * 4];
        const ng = srcData[n * 4 + 1];
        const nb = srcData[n * 4 + 2];
        const nLum = 0.299 * nr + 0.587 * ng + 0.114 * nb;
        // Propagate strictly through blue denim pixels so red hand-wraps near hands never leak onto ankles
        if (nb >= nr + 4 && nLum >= 36 && nLum <= 148) {
          torsoDist[n] = d + 1;
          q[tail++] = n;
        }
      }
    }
  }

  // Moderate athletic bikini trim pass for Selin: gently trims only the lower thigh edges
  // of her turquoise shorts into tanned skin, keeping a tasteful classic bikini brief cut.
  let selinTrimMask: Uint8Array | null = null;
  if (selinBikiniTrim && pixH > 20) {
    selinTrimMask = new Uint8Array(pixW * pixH);
    // Find connected turquoise swimwear bottoms band in the waist/hip region (35%..72% height for upright poses)
    const isUpright = pixH >= pixW * 0.9;
    const isTurq = (idx: number) => {
      const si = idx * 4;
      if (srcData[si + 3] < 118) return false;
      const r = srcData[si];
      const g = srcData[si + 1];
      const b = srcData[si + 2];
      return b - r > 22 && g - r > 18 && b >= 85;
    };
    const isWhiteTrim = (idx: number) => {
      const si = idx * 4;
      if (srcData[si + 3] < 118) return false;
      return srcData[si] > 188 && srcData[si + 1] > 200 && srcData[si + 2] > 200;
    };
    if (isUpright) {
      const yMinBand = Math.floor(pixH * 0.34);
      const yMaxBand = Math.floor(pixH * 0.68);
      // Locate bottom-most turquoise shorts edge and trim ~3px along outer leg cuffs
      let botY = -1;
      let topY = pixH;
      for (let y = yMinBand; y <= yMaxBand; y++) {
        for (let x = 0; x < pixW; x++) {
          if (isTurq(y * pixW + x)) {
            if (y < topY) topY = y;
            if (y > botY) botY = y;
          }
        }
      }
      if (botY - topY >= 8) {
        const trimBand = Math.max(2, Math.round((botY - topY) * 0.3));
        const trimStart = botY - trimBand;
        for (let y = trimStart; y <= botY; y++) {
          // Find row span so outer thigh cuffs trim slightly higher while center stays modestly covered
          let rowMin = pixW;
          let rowMax = -1;
          for (let x = 0; x < pixW; x++) {
            const idx = y * pixW + x;
            if (isTurq(idx) || isWhiteTrim(idx)) {
              if (x < rowMin) rowMin = x;
              if (x > rowMax) rowMax = x;
            }
          }
          if (rowMax <= rowMin) continue;
          const center = (rowMin + rowMax) * 0.5;
          const halfW = Math.max(1, (rowMax - rowMin) * 0.5);
          for (let x = rowMin; x <= rowMax; x++) {
            const idx = y * pixW + x;
            if (!isTurq(idx) && !isWhiteTrim(idx)) continue;
            const normX = Math.abs(x - center) / halfW; // 0 center .. 1 outer hip/thigh edge
            const rowProgress = (y - trimStart) / Math.max(1, trimBand); // 0 top of trim .. 1 bottom cuff
            // Trim gently on outer thigh cuffs so it looks like a sleek moderate athletic bikini brief
            if (normX > 0.34 - rowProgress * 0.14 || y >= botY - 1) {
              selinTrimMask[idx] = 1;
            }
          }
        }
      }
    }
  }

  const outImg = octx.createImageData(outW, outH);
  const out = outImg.data;
  const solid = new Uint8Array(outW * outH);

  let footSumX = 0;
  let footCount = 0;
  const anchorStartY = useFootAnchor ? Math.floor(pixH * 0.45) : 0;

  for (let y = 0; y < pixH; y++) {
    for (let x = 0; x < pixW; x++) {
      const si = (y * pixW + x) * 4;
      const a = srcData[si + 3];
      if (a < 118) continue;

      let r = srcData[si];
      let g = srcData[si + 1];
      let b = srcData[si + 2];

      if (selinTrimMask && selinTrimMask[y * pixW + x]) {
        const lumT = 0.299 * r + 0.587 * g + 0.114 * b;
        const shade = Math.max(0.68, Math.min(1.16, lumT / 140));
        r = Math.min(255, Math.round(226 * shade));
        g = Math.min(255, Math.round(154 * shade));
        b = Math.min(255, Math.round(112 * shade));
      } else if (beachPaletteSwap && torsoDist) {
        const lum0 = 0.299 * r + 0.587 * g + 0.114 * b;
        const isDenim = b >= r + 4 && b >= g - 4 && lum0 >= 36 && lum0 <= 148;
        const isRedCloth = r > 90 && r - g > 38 && r - b > 34;
        if (isDenim) {
          const dist = torsoDist[y * pixW + x];
          const swimCut = Math.max(9, Math.round(ARCADE_PIXEL_HEIGHT * 0.12));
          if (dist <= swimCut) {
            // Coral-red sporty athletic swim bottoms matching the top
            const shade = Math.max(0.55, Math.min(1.25, lum0 / 82));
            r = Math.min(255, Math.round(238 * shade));
            g = Math.min(255, Math.round(76 * shade));
            b = Math.min(255, Math.round(70 * shade));
          } else {
            // Sun-kissed golden-tan beach skin tones preserving shading & ink lines
            const shade = Math.max(0.58, Math.min(1.2, lum0 / 80));
            r = Math.min(255, Math.round(228 * shade));
            g = Math.min(255, Math.round(166 * shade));
            b = Math.min(255, Math.round(122 * shade));
          }
        } else if (isRedCloth) {
          // Bright sunny coral-red swimsuit top
          r = Math.min(255, Math.round(r * 1.12 + 24));
          g = Math.min(255, Math.round(g * 1.15 + 24));
          b = Math.min(255, Math.round(b * 1.08 + 20));
        }
      }

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = 1.18;
      r = lum + (r - lum) * sat;
      g = lum + (g - lum) * sat;
      b = lum + (b - lum) * sat;

      const contrast = 1.12;
      r = (r - 128) * contrast + 132;
      g = (g - 128) * contrast + 130;
      b = (b - 128) * contrast + 126;

      const bias = BAYER_2X2[y & 1][x & 1];
      const step = 20;
      r = Math.max(0, Math.min(255, Math.round((r + bias) / step) * step));
      g = Math.max(0, Math.min(255, Math.round((g + bias) / step) * step));
      b = Math.max(0, Math.min(255, Math.round((b + bias) / step) * step));

      if (r <= 34 && g <= 34 && b <= 34) {
        r = 28;
        g = 16;
        b = 12;
      }

      const ox = x + 1;
      const oy = y + 1;
      const oi = (oy * outW + ox) * 4;
      out[oi] = r;
      out[oi + 1] = g;
      out[oi + 2] = b;
      out[oi + 3] = 255;
      solid[oy * outW + ox] = 1;

      if (y >= anchorStartY) {
        footSumX += ox;
        footCount++;
      }
    }
  }

  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const idx = y * outW + x;
      if (solid[idx]) continue;

      const hasNeighbor =
        (x > 0 && solid[idx - 1]) ||
        (x < outW - 1 && solid[idx + 1]) ||
        (y > 0 && solid[idx - outW]) ||
        (y < outH - 1 && solid[idx + outW]);

      if (hasNeighbor) {
        const oi = idx * 4;
        out[oi] = 26;
        out[oi + 1] = 15;
        out[oi + 2] = 11;
        out[oi + 3] = 255;
      }
    }
  }

  octx.putImageData(outImg, 0, 0);

  const anchorX = useFootAnchor
    ? footCount > 0
      ? Math.max(0.28, Math.min(0.72, footSumX / footCount / outW))
      : 0.48
    : 0.5;

  const flashCanvas = document.createElement('canvas');
  flashCanvas.width = outW;
  flashCanvas.height = outH;
  const fctx = flashCanvas.getContext('2d');
  if (!fctx) return emptyPose();
  fctx.imageSmoothingEnabled = false;
  fctx.drawImage(outCanvas, 0, 0);
  fctx.globalCompositeOperation = 'source-in';
  fctx.fillStyle = '#fff0c8';
  fctx.fillRect(0, 0, outW, outH);
  fctx.globalCompositeOperation = 'source-over';

  // Pre-bake Kemal Abi's genuine bare-chested pixel sprite directly from UNQUANTIZED smooth pixels!
  let shirtlessCanvas: HTMLCanvasElement | undefined;
  if (fighterId === 'kemal') {
    shirtlessCanvas = bakeKemalShirtlessCanvas(srcData, pixW, pixH, outW, outH, poseKey);
  }

  return {
    canvas: outCanvas,
    flashCanvas,
    shirtlessCanvas,
    width: outW,
    height: outH,
    anchorX,
    ready: true,
  };
}

let cachedGuardPose: ProcessedPose | null = null;

export function loadGuardSprite(): ProcessedPose {
  if (cachedGuardPose) return cachedGuardPose;
  const pose = emptyPose();
  cachedGuardPose = pose;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const tmp = document.createElement('canvas');
      tmp.width = w;
      tmp.height = h;
      const ctx = tmp.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const id = ctx.getImageData(0, 0, w, h);
      const data = id.data;

      // Corner flood-fill removes pure #00FF00 background while preserving the neon yellow safety vest!
      const isBgGreen = (pxIdx: number): boolean => {
        const r = data[pxIdx];
        const g = data[pxIdx + 1];
        const b = data[pxIdx + 2];
        return g > 130 && g - r > 75 && g - b > 85;
      };

      const visited = new Uint8Array(w * h);
      const stack: number[] = [];
      const pushIfBg = (x: number, y: number) => {
        if (x < 0 || x >= w || y < 0 || y >= h) return;
        const p = y * w + x;
        if (visited[p]) return;
        if (!isBgGreen(p * 4)) return;
        visited[p] = 1;
        stack.push(p);
      };
      for (let x = 0; x < w; x++) {
        pushIfBg(x, 0);
        pushIfBg(x, h - 1);
      }
      for (let y = 0; y < h; y++) {
        pushIfBg(0, y);
        pushIfBg(w - 1, y);
      }
      while (stack.length > 0) {
        const p = stack.pop()!;
        const x = p % w;
        const y = (p - x) / w;
        data[p * 4 + 3] = 0;
        pushIfBg(x + 1, y);
        pushIfBg(x - 1, y);
        pushIfBg(x, y + 1);
        pushIfBg(x, y - 1);
      }
      // Subtle edge defringe on remaining border pixels touching transparent background
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const p = y * w + x;
          const i = p * 4;
          if (data[i + 3] === 0) continue;
          const touchesBg =
            data[(p - 1) * 4 + 3] === 0 ||
            data[(p + 1) * 4 + 3] === 0 ||
            data[(p - w) * 4 + 3] === 0 ||
            data[(p + w) * 4 + 3] === 0;
          if (touchesBg && data[i + 1] - data[i] > 55 && data[i + 1] - data[i + 2] > 65) {
            data[i + 3] = 0;
          }
        }
      }
      ctx.putImageData(id, 0, 0);

      // Compute tight opaque bounding box
      let minX = w;
      let minY = h;
      let maxX = 0;
      let maxY = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (data[(y * w + x) * 4 + 3] > 64) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX <= minX || maxY <= minY) return;
      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;

      const outH = 78;
      const outW = Math.max(1, Math.round((bw / bh) * outH));
      const outCanvas = document.createElement('canvas');
      outCanvas.width = outW;
      outCanvas.height = outH;
      const octx = outCanvas.getContext('2d');
      if (!octx) return;
      octx.imageSmoothingEnabled = false;
      octx.drawImage(tmp, minX, minY, bw, bh, 0, 0, outW, outH);

      pose.canvas = outCanvas;
      pose.flashCanvas = outCanvas;
      pose.width = outW;
      pose.height = outH;
      pose.anchorX = 0.5;
      pose.ready = true;
    } catch {
      // Leave empty if image fails to decode
    }
  };
  img.src = '/src/assets/images/sprite_guard_run_1797685279323.jpg';
  return pose;
}

// ---------- Shared HSL helpers for clean clothing-only palette swaps ----------
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) * 0.5;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (delta > 0) {
    if (max === rn) h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) / 6;
    else if (max === gn) h = ((bn - rn) / delta + 2) / 6;
    else h = ((rn - gn) / delta + 4) / 6;
  }
  return [h * 360, s, l];
}

function hslToRgb(hDeg: number, s: number, l: number): [number, number, number] {
  const h = ((hDeg % 360) + 360) % 360 / 360;
  const sc = Math.max(0, Math.min(1, s));
  const lc = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * lc - 1)) * sc;
  const x = c * (1 - Math.abs(((h * 6) % 2) - 1));
  const m = lc - c * 0.5;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  const sector = h * 6;
  if (sector < 1) { r1 = c; g1 = x; }
  else if (sector < 2) { r1 = x; g1 = c; }
  else if (sector < 3) { g1 = c; b1 = x; }
  else if (sector < 4) { g1 = x; b1 = c; }
  else if (sector < 5) { r1 = x; b1 = c; }
  else { r1 = c; b1 = x; }
  return [
    Math.round((r1 + m) * 255),
    Math.round((g1 + m) * 255),
    Math.round((b1 + m) * 255),
  ];
}

// Keep exact pixel-art shading/highlights while replacing ONLY hue & saturation of a garment pixel!
function tintGarment(
  l: number,
  targetHueDeg: number,
  targetSat: number,
  lumScale = 1,
  lumBias = 0,
): [number, number, number] {
  const nl = Math.max(0.11, Math.min(0.84, l * lumScale + lumBias));
  return hslToRgb(targetHueDeg, targetSat, nl);
}

// Deterministic mirror-match variant index (cycles Boxer cleanly through Mavi / Mor / Yeşil!)
export function getMatchAltVariant(fighterId: FighterId, seed = 0): number {
  if (fighterId === 'boxcu') {
    return Math.abs(seed) % 3;
  }
  return 0;
}

export function getAltOutfitLabel(fighterId: FighterId, variant = 0): string {
  switch (fighterId) {
    case 'pilot':
      return 'Kırmızı Üniforma';
    case 'boxcu':
      return variant === 1 ? 'Mor' : variant === 2 ? 'Yeşil' : 'Mavi';
    case 'kemal':
      return 'Bordo Önlük';
    case 'ece':
      return 'Kobalt Mavi';
    case 'huseyin':
      return 'Zümrüt Yeşili';
    case 'ruzgar':
      return 'Mor Ceket';
    case 'mehmet':
      return 'Orman Yeşili';
    case 'bisikletli':
      return 'Kırmızı Forma';
    case 'deniz':
      return 'Turkuaz & Mor';
    case 'siyasetci':
      return 'Bordo Takım';
    case 'simitci':
      return 'Lacivert Yelek';
    case 'angara':
      return 'Bordo Yelek';
    case 'selin':
      return 'Kırmızı Bikini';
    case 'derya':
      return 'Yeşil Forma';
    case 'kerem':
      return 'Mavi Gömlek';
    case 'sahil':
      return 'Mavi Mont';
    default:
      return 'Alternatif Renk';
  }
}

// Curated clothing-only pixel recoloring for EVERY fighter!
// Skin, hair, beards, gold trim, eyes, teeth, outlines, and props stay 100% natural.
export function recolorFighterClothPixel(
  fighterId: FighterId,
  r: number,
  g: number,
  b: number,
  nx: number,
  ny: number,
  variant = 0,
  isPortrait = false,
): [number, number, number] {
  // Never alter dark espresso ink outlines or deep blacks
  if (r <= 36 && g <= 36 && b <= 36) return [r, g, b];

  const [hue, s, l] = rgbToHsl(r, g, b);
  const isRedHue = hue <= 13 || hue >= 332;
  const isTrueRedCloth =
    isRedHue && s >= 0.3 && r >= g + 30 && r >= b + 28 && g - b <= (r - g) * 0.42 + 6;
  const isWarmSkin =
    hue >= 8 &&
    hue <= 44 &&
    s >= 0.16 &&
    s <= 0.72 &&
    l >= 0.28 &&
    l <= 0.86 &&
    r > g &&
    g > b + 6;

  switch (fighterId) {
    case 'pilot': {
      // ONLY navy-blue captain jacket, cap crown, tie, and pants -> RICH CRIMSON RED!
      if (hue >= 198 && hue <= 262 && s >= 0.18 && b >= r + 10 && l >= 0.09 && l <= 0.65) {
        return tintGarment(l, 354, 0.78, 1.32, 0.06);
      }
      return [r, g, b];
    }

    case 'boxcu': {
      // ONLY red boxing gloves, shorts, and boot trim -> MAVI (0), MOR (1), or YEŞİL (2)!
      if (!isWarmSkin && isTrueRedCloth && l >= 0.12 && l <= 0.72) {
        const targetHue = variant === 1 ? 276 : variant === 2 ? 140 : 218;
        const targetSat = variant === 1 ? 0.8 : variant === 2 ? 0.76 : 0.86;
        return tintGarment(l, targetHue, targetSat, 1.04, 0);
      }
      return [r, g, b];
    }

    case 'kemal': {
      // Slate-blue denim apron -> BORDO/KIRMIZI; Red headband -> KRALİYET MAVİSİ!
      if (hue >= 192 && hue <= 245 && s >= 0.1 && b >= r + 8 && l >= 0.14 && l <= 0.68) {
        return tintGarment(l, 352, 0.72, 1.05, 0.02);
      }
      if (!isWarmSkin && isTrueRedCloth) {
        return tintGarment(l, 216, 0.78, 1.02, 0);
      }
      return [r, g, b];
    }

    case 'ece': {
      // Red jacket, hand wraps, and sneaker trim -> KOBALT MAVİ!
      if (!isWarmSkin && isTrueRedCloth && l >= 0.14 && l <= 0.72) {
        return tintGarment(l, 218, 0.78, 1.12, 0.02);
      }
      return [r, g, b];
    }

    case 'huseyin': {
      // Burgundy vest & sash -> ZÜMRÜT YEŞİLİ!
      if (
        (hue <= 16 || hue >= 325) &&
        s >= 0.22 &&
        r >= g + 14 &&
        r >= b + 10 &&
        l >= 0.12 &&
        l <= 0.48
      ) {
        return tintGarment(l, 148, 0.64, 1.08, 0.02);
      }
      return [r, g, b];
    }

    case 'ruzgar': {
      // Teal/green jacket -> CANLI MOR!
      if (hue >= 138 && hue <= 200 && s >= 0.22 && g >= r + 14 && l >= 0.16 && l <= 0.72) {
        return tintGarment(l, 276, 0.76, 1.04, 0.02);
      }
      return [r, g, b];
    }

    case 'mehmet': {
      // Burgundy jacket -> ORMAN YEŞİLİ!
      if (
        (hue <= 18 || hue >= 324) &&
        s >= 0.2 &&
        r >= g + 14 &&
        r >= b + 10 &&
        l >= 0.12 &&
        l <= 0.48
      ) {
        return tintGarment(l, 144, 0.62, 1.08, 0.02);
      }
      return [r, g, b];
    }

    case 'bisikletli': {
      // Cyan/teal cycling jersey & helmet stripes -> ATEŞ KIRMIZISI!
      if (hue >= 162 && hue <= 214 && s >= 0.24 && b >= r + 18 && g >= r + 14) {
        return tintGarment(l, 355, 0.82, 1.0, 0);
      }
      return [r, g, b];
    }

    case 'deniz': {
      // Preserve blonde hair, skin & white sneakers; tint dark shorts -> MOR & white tank top -> TURKUAZ!
      if (isWarmSkin) return [r, g, b];
      if (!isPortrait) {
        if (s < 0.24 && l >= 0.12 && l <= 0.44 && ny >= 0.38 && ny <= 0.76) {
          return tintGarment(l, 274, 0.66, 1.45, 0.08);
        }
        if (s < 0.16 && l >= 0.7 && ny >= 0.2 && ny <= 0.47) {
          return tintGarment(l, 194, 0.8, 0.84, 0);
        }
      } else {
        if (s < 0.16 && l >= 0.7 && ny >= 0.62 && nx >= 0.2 && nx <= 0.82) {
          return tintGarment(l, 194, 0.8, 0.84, 0);
        }
      }
      return [r, g, b];
    }

    case 'siyasetci': {
      // ONLY navy blue suit jacket & pants -> KOYU BORDO!
      if (hue >= 198 && hue <= 258 && s >= 0.16 && b >= r + 12 && l >= 0.1 && l <= 0.6) {
        return tintGarment(l, 350, 0.62, 1.18, 0.03);
      }
      return [r, g, b];
    }

    case 'simitci': {
      // ONLY maroon vest & red apron tie -> LACİVERT/MAVİ!
      if (
        (hue <= 18 || hue >= 324) &&
        s >= 0.2 &&
        r >= g + 16 &&
        r >= b + 12 &&
        l >= 0.12 &&
        l <= 0.5
      ) {
        return tintGarment(l, 216, 0.72, 1.14, 0.04);
      }
      return [r, g, b];
    }

    case 'angara': {
      // ONLY black/charcoal vest & trousers (skip hair above head band & boots bottom) -> BORDO!
      if (isWarmSkin) return [r, g, b];
      const yMin = isPortrait ? 0.6 : 0.18;
      const yMax = isPortrait ? 1.0 : 0.9;
      if (s < 0.22 && l >= 0.08 && l <= 0.28 && ny >= yMin && ny <= yMax) {
        return tintGarment(l, 352, 0.62, 1.75, 0.1);
      }
      return [r, g, b];
    }

    case 'selin': {
      // ONLY turquoise bikini top, bottoms & flip-flop straps -> MERCAN KIRMIZISI!
      if (hue >= 158 && hue <= 212 && s >= 0.2 && g >= r + 14 && b >= r + 16) {
        return tintGarment(l, 352, 0.78, 0.98, 0.02);
      }
      return [r, g, b];
    }

    case 'derya': {
      // ONLY navy jersey & shorts -> ZÜMRÜT YEŞİLİ!
      if (isWarmSkin) return [r, g, b];
      if (hue >= 200 && hue <= 258 && s >= 0.14 && b >= r + 6 && l >= 0.09 && l <= 0.48) {
        return tintGarment(l, 148, 0.68, 1.4, 0.06);
      }
      if (!isPortrait && hue >= 2 && hue <= 32 && s >= 0.55 && r >= g + 34 && ny >= 0.2 && ny <= 0.56) {
        return tintGarment(l, 44, 0.9, 1.02, 0);
      }
      return [r, g, b];
    }

    case 'kerem': {
      // Coral shirt -> SAKS MAVİ; Teal boardshorts -> MOR!
      if (!isWarmSkin && isRedHue && s >= 0.34 && r >= g + 28 && r >= b + 24 && ny >= 0.18 && ny <= 0.64) {
        return tintGarment(l, 216, 0.76, 1.0, 0);
      }
      if (hue >= 155 && hue <= 210 && s >= 0.22 && g >= r + 14 && b >= r + 14) {
        return tintGarment(l, 276, 0.64, 1.04, 0);
      }
      return [r, g, b];
    }

    case 'sahil': {
      // Bright red lifeguard jacket & lanyard -> PARLAK MAVİ!
      if (isRedHue && s >= 0.3 && r >= g + 32 && r >= b + 28 && l >= 0.14 && l <= 0.72) {
        return tintGarment(l, 214, 0.82, 1.02, 0);
      }
      return [r, g, b];
    }

    default:
      return [r, g, b];
  }
}

function createClothingAltCanvas(
  srcCanvas: HTMLCanvasElement,
  fighterId: FighterId,
  variant = 0,
): HTMLCanvasElement {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return srcCanvas;

  ctx.drawImage(srcCanvas, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;

  for (let y = 0; y < h; y++) {
    const ny = y / Math.max(1, h - 1);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] < 120) continue;
      const nx = x / Math.max(1, w - 1);
      const [nr, ng, nb] = recolorFighterClothPixel(
        fighterId,
        d[i],
        d[i + 1],
        d[i + 2],
        nx,
        ny,
        variant,
        false,
      );
      d[i] = nr;
      d[i + 1] = ng;
      d[i + 2] = nb;
    }
  }

  ctx.putImageData(img, 0, 0);
  return out;
}

// Mirror-match alternate outfit color palette (ONLY clothing, preserving skin/hair/gold/outlines!)
export function getAltOutfitCanvas(
  pose: ProcessedPose,
  fighterId: FighterId,
  variant = 0,
): HTMLCanvasElement {
  if (!pose.altCanvases) pose.altCanvases = {};
  if (pose.altCanvases[variant]) return pose.altCanvases[variant];
  const out = createClothingAltCanvas(pose.canvas, fighterId, variant);
  pose.altCanvases[variant] = out;
  return out;
}

// Cached clothing-only recolored portrait URL for the VS Intro screen (replaces ugly CSS hue-rotate!)
const altPortraitCache = new Map<string, string>();
export function getAltPortraitDataUrl(
  fighterId: FighterId,
  srcUrl: string,
  variant = 0,
): Promise<string> {
  const key = `${fighterId}:${variant}:${srcUrl}`;
  const cached = altPortraitCache.get(key);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        const w = Math.min(360, img.naturalWidth || 256);
        const h = Math.round(((img.naturalHeight || 256) / Math.max(1, img.naturalWidth || 256)) * w);
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        if (!ctx) return resolve(srcUrl);
        ctx.drawImage(img, 0, 0, w, h);
        const id = ctx.getImageData(0, 0, w, h);
        const d = id.data;
        for (let y = 0; y < h; y++) {
          const ny = y / Math.max(1, h - 1);
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            if (d[i + 3] < 120) continue;
            const nx = x / Math.max(1, w - 1);
            const [nr, ng, nb] = recolorFighterClothPixel(
              fighterId,
              d[i],
              d[i + 1],
              d[i + 2],
              nx,
              ny,
              variant,
              true,
            );
            d[i] = nr;
            d[i + 1] = ng;
            d[i + 2] = nb;
          }
        }
        ctx.putImageData(id, 0, 0);
        const url = c.toDataURL('image/png');
        altPortraitCache.set(key, url);
        resolve(url);
      } catch {
        resolve(srcUrl);
      }
    };
    img.onerror = () => resolve(srcUrl);
    img.src = srcUrl;
  });
}

// Per-pose tight normalized torso bounds for Kemal Abi's actual sprites!
// Covers 100% of his white tank top (`atlet`), brown neck straps, and upper slate-blue apron bib
// while leaving his red headband, face, mustache, extended fists, energy ball, raised boot, belt, and pants intact.
interface TorsoBox {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

const KEMAL_TORSO_BOXES: Partial<Record<SpritePoseKey, TorsoBox>> = {
  idle: { x0: 0.04, x1: 0.66, y0: 0.145, y1: 0.425 },
  walkA: { x0: 0.04, x1: 0.66, y0: 0.145, y1: 0.425 },
  walkB: { x0: 0.04, x1: 0.66, y0: 0.145, y1: 0.425 },
  walkC: { x0: 0.04, x1: 0.66, y0: 0.145, y1: 0.425 },
  crouch: { x0: 0.15, x1: 0.6, y0: 0.165, y1: 0.5 },
  punch: { x0: 0.05, x1: 0.45, y0: 0.14, y1: 0.45 },
  kick: { x0: 0.08, x1: 0.49, y0: 0.15, y1: 0.46 },
  special: { x0: 0.04, x1: 0.47, y0: 0.15, y1: 0.48 },
  koHit: { x0: 0.12, x1: 0.72, y0: 0.15, y1: 0.48 },
  koFall: { x0: 0.16, x1: 0.7, y0: 0.18, y1: 0.56 },
};

// Generates Kemal Abi's genuine bare-chested pixel sprite directly from UNQUANTIZED downsampled RGB pixels
// so zero shirt/tank-top/flour/apron-bib pixels ever survive past quantization!
function bakeKemalShirtlessCanvas(
  rawSrcData: Uint8ClampedArray,
  pixW: number,
  pixH: number,
  outW: number,
  outH: number,
  poseKey?: SpritePoseKey,
): HTMLCanvasElement {
  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const octx = outCanvas.getContext('2d', { willReadFrequently: true });
  if (!octx) return outCanvas;

  const box = (poseKey && KEMAL_TORSO_BOXES[poseKey]) ?? (pixH >= pixW * 0.72 ? KEMAL_TORSO_BOXES.idle : undefined);
  const outImg = octx.createImageData(outW, outH);
  const out = outImg.data;
  const solid = new Uint8Array(outW * outH);
  const bareMask = new Uint8Array(pixW * pixH);

  let bareMinX = pixW;
  let bareMaxX = 0;
  let bareMinY = pixH;
  let bareMaxY = 0;

  // Step 1: Replace ALL white tank top, grey tank shadows, brown neck straps, flour stains & blue apron bib
  // inside Kemal's exact upper torso region with seamless golden-tan muscular skin matching his real arms!
  for (let y = 0; y < pixH; y++) {
    const ny = y / Math.max(1, pixH - 1);
    for (let x = 0; x < pixW; x++) {
      const si = (y * pixW + x) * 4;
      if (rawSrcData[si + 3] < 118) continue;

      let r = rawSrcData[si];
      let g = rawSrcData[si + 1];
      let b = rawSrcData[si + 2];

      if (box) {
        const nx = x / Math.max(1, pixW - 1);
        const inBox = nx >= box.x0 && nx <= box.x1 && ny >= box.y0 && ny <= box.y1;
        if (inBox) {
          const lum0 = 0.299 * r + 0.587 * g + 0.114 * b;
          const isInkOrHair = lum0 <= 36 || Math.max(r, g, b) <= 44;
          const isRedHeadband = r - g >= 38 && r - b >= 34 && r >= 96;
          // Exclude dark brown apron straps from real-skin preservation so they vanish cleanly!
          const isBrownStrap =
            ny <= box.y0 + 0.18 && r >= g + 4 && g >= b && lum0 >= 36 && lum0 <= 116 && r - b <= 52;
          const isRealSkin = !isBrownStrap && r - g >= 18 && g - b >= 10 && r >= 102 && r - b >= 38;

          if (!isInkOrHair && !isRedHeadband && !isRealSkin) {
            // Map garment luminance cleanly into Kemal's actual warm muscular arm tone ramp!
            const t = Math.max(0, Math.min(1, (lum0 - 42) / 165));
            // Smooth curve: deep shadow #985531 -> rich mid #cf8a5a -> warm highlight #efbc90
            r = Math.round(152 + t * 88);
            g = Math.round(85 + t * 102);
            b = Math.round(49 + t * 94);
            // Boost chest warmth slightly in upper/mid chest so it never reads flat or grey
            if (ny < box.y1 - 0.04) {
              r = Math.min(248, r + 8);
              g = Math.min(208, g + 4);
            }
            bareMask[y * pixW + x] = 1;
            if (x < bareMinX) bareMinX = x;
            if (x > bareMaxX) bareMaxX = x;
            if (y < bareMinY) bareMinY = y;
            if (y > bareMaxY) bareMaxY = y;
          }
        }
      }

      // Apply exact same CPS-1 saturation / contrast / 2x2 Bayer quantization as normal sprites
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = 1.18;
      r = lum + (r - lum) * sat;
      g = lum + (g - lum) * sat;
      b = lum + (b - lum) * sat;

      const contrast = 1.12;
      r = (r - 128) * contrast + 132;
      g = (g - 128) * contrast + 130;
      b = (b - 128) * contrast + 126;

      const bias = BAYER_2X2[y & 1][x & 1];
      const step = 20;
      r = Math.max(0, Math.min(255, Math.round((r + bias) / step) * step));
      g = Math.max(0, Math.min(255, Math.round((g + bias) / step) * step));
      b = Math.max(0, Math.min(255, Math.round((b + bias) / step) * step));

      if (r <= 34 && g <= 34 && b <= 34) {
        r = 28;
        g = 16;
        b = 12;
      }

      const ox = x + 1;
      const oy = y + 1;
      const oi = (oy * outW + ox) * 4;
      out[oi] = r;
      out[oi + 1] = g;
      out[oi + 2] = b;
      out[oi + 3] = 255;
      solid[oy * outW + ox] = 1;
    }
  }

  // Step 2: Sculpt unmistakable CPS-1 pixel-art chest muscles (pecs, sternum, abs, chest-hair tufts, clean waist belt)
  if (box && bareMaxX > bareMinX + 6 && bareMaxY > bareMinY + 8) {
    const cx = Math.round((bareMinX + bareMaxX) * 0.54); // slight forward bias facing right
    const spanW = bareMaxX - bareMinX;
    const spanH = bareMaxY - bareMinY;
    const pecY = Math.round(bareMinY + spanH * 0.54);
    const absY = Math.round(bareMinY + spanH * 0.78);
    const beltY = Math.min(bareMaxY, Math.round(box.y1 * (pixH - 1)) - 1);

    const paint = (px: number, py: number, rr: number, gg: number, bb: number, force = false) => {
      if (px < 0 || px >= pixW || py < 0 || py >= pixH) return;
      if (!force && !bareMask[py * pixW + px]) return;
      const oi = ((py + 1) * outW + (px + 1)) * 4;
      if (out[oi + 3] < 200) return;
      out[oi] = rr;
      out[oi + 1] = gg;
      out[oi + 2] = bb;
    };

    // Bold muscular pectoral lower shadow arcs & warm upper specular highlights
    const pecHalf = Math.max(4, Math.round(spanW * 0.36));
    for (let dx = -pecHalf; dx <= pecHalf; dx++) {
      if (Math.abs(dx) === 0) continue;
      const arc = Math.abs(dx) >= pecHalf - 1 ? -1 : 0;
      paint(cx + dx, pecY + arc, 102, 52, 32);
      paint(cx + dx, pecY + arc - 1, 158, 92, 58);
      if (Math.abs(dx) >= 2 && Math.abs(dx) <= pecHalf - 2) {
        paint(cx + dx, pecY - 3, 240, 180, 132);
        paint(cx + dx, pecY - 4, 248, 198, 150);
      }
    }

    // Defined sternum vertical split & abdominal crease
    for (let y = Math.max(bareMinY + 2, pecY - 6); y <= Math.min(beltY - 1, absY + 3); y++) {
      paint(cx, y, 114, 60, 36);
    }
    const absHalf = Math.max(3, Math.round(spanW * 0.24));
    for (let dx = -absHalf; dx <= absHalf; dx++) {
      paint(cx + dx, absY, 118, 62, 38);
      paint(cx + dx, absY - 1, 224, 158, 112);
    }

    // Subtle dark pixel chest-hair tufts right in center chest (iconic Kemal Abi detail!)
    for (const [ox, oy] of [
      [-2, -2],
      [-1, -1],
      [1, -2],
      [2, -1],
      [-2, 1],
      [2, 1],
      [0, 1],
    ]) {
      paint(cx + ox, pecY + oy, 64, 34, 22);
    }

    // Clean dark waist tie / belt separating bare muscular torso from lower apron/pants
    for (let x = bareMinX; x <= bareMaxX; x++) {
      if (bareMask[beltY * pixW + x] || bareMask[(beltY - 1) * pixW + x]) {
        paint(x, beltY, 44, 26, 18, true);
        paint(x, beltY - 1, 92, 56, 36, true);
      }
    }
  }

  // Step 3: Crisp 1px dark espresso outer outline
  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const idx = y * outW + x;
      if (solid[idx]) continue;
      const hasNeighbor =
        (x > 0 && solid[idx - 1]) ||
        (x < outW - 1 && solid[idx + 1]) ||
        (y > 0 && solid[idx - outW]) ||
        (y < outH - 1 && solid[idx + outW]);
      if (hasNeighbor) {
        const oi = idx * 4;
        out[oi] = 26;
        out[oi + 1] = 15;
        out[oi + 2] = 11;
        out[oi + 3] = 255;
      }
    }
  }

  octx.putImageData(outImg, 0, 0);
  return outCanvas;
}

export function getKemalShirtlessCanvas(
  pose: ProcessedPose,
  useAlt = false,
  variant = 0,
): HTMLCanvasElement {
  const base = pose.shirtlessCanvas ?? pose.canvas;
  if (!useAlt) return base;
  if (!pose.altShirtlessCanvases) pose.altShirtlessCanvases = {};
  if (pose.altShirtlessCanvases[variant]) return pose.altShirtlessCanvases[variant];
  const alt = createClothingAltCanvas(base, 'kemal', variant);
  pose.altShirtlessCanvases[variant] = alt;
  return alt;
}
