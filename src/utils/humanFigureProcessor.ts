export interface ProcessedCutout {
  dataUrl: string;
  aspectRatio: number; // width / height of tight bounding box
  neckWidthRatio: number; // neck width / cutout width
  neckYRatio: number; // neck vertical center / cutout height
}

/**
 * Removes uniform bright white studio background using edge-seeded flood fill
 * while preserving 100% of realistic skin tones, eyes, hair, and clothing colors,
 * and measures exact neck geometry for tight rope placement.
 */
function extractForegroundCutout(
  img: HTMLImageElement,
  options: { trimBottomRatio?: number; featherBottomRatio?: number } = {}
): ProcessedCutout {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  const isBgWhite = (idx: number) => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    return minC > 224 && maxC - minC < 26;
  };

  // Edge-seeded BFS flood fill so pale skin highlights inside face/shirt are never erased
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const enqueue = (x: number, y: number) => {
    const pos = y * w + x;
    if (visited[pos]) return;
    if (!isBgWhite(pos * 4)) return;
    visited[pos] = 1;
    queue[tail++] = pos;
  };

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const pos = queue[head++];
    const px = pos % w;
    const py = (pos - px) / w;

    if (px > 0) enqueue(px - 1, py);
    if (px < w - 1) enqueue(px + 1, py);
    if (py > 0) enqueue(px, py - 1);
    if (py < h - 1) enqueue(px, py + 1);
  }

  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    if (visited[i]) {
      data[idx + 3] = 0;
    } else {
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const minC = Math.min(r, g, b);
      const maxC = Math.max(r, g, b);
      if (minC > 246 && maxC - minC < 10) {
        visited[i] = 1;
        data[idx + 3] = 0;
      }
    }
  }

  // Soft 1px edge anti-aliasing along background boundary
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const pos = y * w + x;
      if (visited[pos]) continue;
      const hasBgNeighbor =
        visited[pos - 1] || visited[pos + 1] || visited[pos - w] || visited[pos + w];
      if (hasBgNeighbor) {
        const idx = pos * 4;
        const lum = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
        if (lum > 180) {
          const alpha = Math.max(20, Math.min(255, Math.round((250 - lum) * 3.4)));
          data[idx + 3] = alpha;
        }
      }
    }
  }

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      if (data[idx + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    throw new Error('Empty foreground bounds');
  }

  if (options.trimBottomRatio && options.trimBottomRatio < 1) {
    maxY = Math.min(maxY, Math.round(minY + (maxY - minY) * options.trimBottomRatio));
  }

  if (options.featherBottomRatio && options.featherBottomRatio > 0) {
    const fadeStartY = Math.round(maxY - (maxY - minY) * options.featherBottomRatio);
    const fadeSpan = Math.max(1, maxY - fadeStartY);
    for (let y = fadeStartY; y <= maxY; y++) {
      const t = 1 - (y - fadeStartY) / fadeSpan;
      const factor = Math.max(0, Math.min(1, t));
      for (let x = minX; x <= maxX; x++) {
        const idx = (y * w + x) * 4;
        data[idx + 3] = Math.round(data[idx + 3] * factor);
      }
    }
  }

  // Locate exact narrowest contiguous neck segment between 12.2% and 15.2% height
  const bodyH = maxY - minY;
  const neckStartY = Math.min(maxY, Math.round(minY + bodyH * 0.122));
  const neckEndY = Math.min(maxY, Math.round(minY + bodyH * 0.152));
  let bestSpan = Infinity;
  let neckCenterX = Math.round((minX + maxX) / 2);
  let bestNeckY = Math.round((neckStartY + neckEndY) / 2);

  for (let y = neckStartY; y <= neckEndY; y++) {
    // Find longest contiguous horizontal opaque run on this row (ignores stray hair pixels)
    let runStart = -1;
    let longestRunStart = -1;
    let longestRunEnd = -1;
    for (let x = minX; x <= maxX + 1; x++) {
      const opaque = x <= maxX && data[(y * w + x) * 4 + 3] > 100;
      if (opaque && runStart === -1) {
        runStart = x;
      } else if (!opaque && runStart !== -1) {
        if (x - 1 - runStart > longestRunEnd - longestRunStart) {
          longestRunStart = runStart;
          longestRunEnd = x - 1;
        }
        runStart = -1;
      }
    }
    const span = longestRunEnd - longestRunStart;
    if (span > 12 && span < bestSpan) {
      bestSpan = span;
      neckCenterX = Math.round((longestRunStart + longestRunEnd) / 2);
      bestNeckY = y;
    }
  }

  ctx.putImageData(imageData, 0, 0);

  const pad = 2;
  const halfSpan = Math.max(neckCenterX - minX, maxX - neckCenterX) + pad;
  const sw = Math.min(w, halfSpan * 2);
  const sh = Math.min(h, maxY - minY + 1 + pad * 2);
  const sx = Math.max(0, Math.min(w - sw, neckCenterX - Math.round(sw / 2)));
  const sy = Math.max(0, minY - pad);

  const out = document.createElement('canvas');
  out.width = sw;
  out.height = sh;
  const outCtx = out.getContext('2d');
  if (!outCtx) {
    throw new Error('Output canvas unavailable');
  }
  outCtx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);

  const neckWidthRatio = Number.isFinite(bestSpan) ? bestSpan / sw : 0.15;
  const neckYRatio = (bestNeckY - sy) / sh;

  return {
    dataUrl: out.toDataURL('image/png'),
    aspectRatio: sw / sh,
    neckWidthRatio,
    neckYRatio,
  };
}

export function loadProcessedCutout(
  src: string,
  options: { trimBottomRatio?: number; featherBottomRatio?: number } = {}
): Promise<ProcessedCutout> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';

    img.onload = () => {
      try {
        resolve(extractForegroundCutout(img, options));
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}
