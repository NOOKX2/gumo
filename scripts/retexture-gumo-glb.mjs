/**
 * Retextures public/brand/gumo.glb from the untouched mesh at
 * public/brand/gumo.src.glb, using scripts/pouch-src/art-front.png and
 * art-back.png. Remaps front/back UVs from X/Y so the dieline reads on
 * each face.
 *
 *   node scripts/retexture-gumo-glb.mjs
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { Document, NodeIO, TextureInfo } from "@gltf-transform/core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "scripts/pouch-src");
const IN = path.join(ROOT, "public/brand/gumo.src.glb");
const OUT = path.join(ROOT, "public/brand/gumo.glb");

const BORDER_CROP = 2;

/** Exact brand greens from the approved packaging reference screenshots. */
const REF_DARK = [38, 90, 45];
const REF_HILL = [106, 142, 63];

const isHillGreen = (r, g, b) =>
  g > 95 && g > r + 10 && g > b + 8 && r > 55 && r < 170 && b < 130 &&
  (r + g + b) / 3 < 185;
const isDarkGreen = (r, g, b) =>
  g < 115 && r < 95 && b < 95 && g >= r - 8 && g >= b - 8 && g > 35;
const isYellowBadge = (r, g, b) => r > 180 && g > 140 && b < 130;
const isPreserveInk = (r, g, b) => {
  const lum = (r + g + b) / 3;
  const sat = Math.max(r, g, b) - Math.min(r, g, b);
  if (lum > 140 && sat < 80) return true; // cream / white
  if (lum > 200) return true;
  if (r > g + 30 && r > b + 30) return true; // red warnings
  if (isYellowBadge(r, g, b)) return true;
  return false;
};

/** Per-column crest Y of the continuous bottom hill (ignores stray blobs). */
function findHillCrest(data, width, height) {
  const crest = new Int32Array(width);
  for (let x = 0; x < width; x++) {
    let c = -1;
    let inHill = false;
    let hillRun = 0;
    // Walk up from the bottom so we get the main hill, not mid-face blobs.
    for (let y = height - 1; y >= Math.floor(height * 0.55); y--) {
      const i = (y * width + x) * 3;
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2];
      // White barcode / panels sit inside the hill — skip without ending it.
      if (isPreserveInk(r, g, b)) continue;
      if (isHillGreen(r, g, b)) {
        inHill = true;
        hillRun++;
        c = y;
      } else if (inHill && isDarkGreen(r, g, b)) {
        // Require a real bottom hill band before accepting the crest.
        if (hillRun < Math.floor(height * 0.04)) {
          inHill = false;
          hillRun = 0;
          c = -1;
          continue;
        }
        break;
      }
    }
    // Reject false crests: too high on the face, or barcode-trapped too low.
    if (c >= 0 && c < height * 0.62) c = -1;
    if (c >= 0 && c > height * 0.86) c = -1;
    crest[x] = c;
  }
  // Fill missing columns from neighbours so margins stay consistent.
  let first = 0;
  while (first < width && crest[first] < 0) first++;
  for (let i = 0; i < first; i++) crest[i] = crest[first];
  let last = width - 1;
  while (last >= 0 && crest[last] < 0) last--;
  for (let i = last + 1; i < width; i++) crest[i] = crest[last];
  for (let x = 1; x < width - 1; x++) {
    if (crest[x] >= 0) continue;
    let x0 = x - 1;
    while (x0 >= 0 && crest[x0] < 0) x0--;
    let x1 = x + 1;
    while (x1 < width && crest[x1] < 0) x1++;
    if (x0 >= 0 && x1 < width) {
      const t = (x - x0) / (x1 - x0);
      crest[x] = Math.round(crest[x0] + (crest[x1] - crest[x0]) * t);
    } else if (x0 >= 0) crest[x] = crest[x0];
    else if (x1 < width) crest[x] = crest[x1];
  }
  return crest;
}

/**
 * Restore solid light-green hill from crest→bottom (full width), keeping
 * white panels / badges / type. Fixes barcode columns wrongly wiped dark.
 */
function fillHillBelowCrest(data, width, height, crest) {
  const [hr, hg, hb] = REF_HILL;
  for (let x = 0; x < width; x++) {
    const c = crest[x];
    if (c < 0) continue;
    for (let y = c; y < height; y++) {
      const i = (y * width + x) * 3;
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2];
      if (isPreserveInk(r, g, b)) continue;
      if (isHillGreen(r, g, b)) {
        data[i] = hr;
        data[i + 1] = hg;
        data[i + 2] = hb;
        continue;
      }
      if (isDarkGreen(r, g, b) || isMidGreen(r, g, b)) {
        data[i] = hr;
        data[i + 1] = hg;
        data[i + 2] = hb;
      }
    }
  }
}

/** Mid-tone greens between dark field and hill — fringe / leaked stripe noise. */
const isMidGreen = (r, g, b) => {
  if (isHillGreen(r, g, b) || isDarkGreen(r, g, b)) return false;
  const lum = (r + g + b) / 3;
  return g > 70 && g < 150 && g >= r - 2 && g >= b - 5 && lum < 165 && r < 140;
};

/**
 * Wipe light/mid green that leaked into the dark zone ABOVE the hill crest
 * (side-margin streaks, guide arcs, double-line artifacts).
 */
function removeHillAboveCrest(data, width, height, crest) {
  const [dr, dg, db] = REF_DARK;
  const edgeBand = 2;
  for (let x = 0; x < width; x++) {
    const c = crest[x];
    if (c < 0) continue;
    const yMax = Math.max(0, c - edgeBand);
    for (let y = 0; y < yMax; y++) {
      const i = (y * width + x) * 3;
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2];
      // Keep real cream/white type, but erase thin greenish streaks.
      if (isPreserveInk(r, g, b) && !isMidGreen(r, g, b) && !isHillGreen(r, g, b)) {
        continue;
      }
      if (!isHillGreen(r, g, b) && !isMidGreen(r, g, b)) continue;
      data[i] = dr;
      data[i + 1] = dg;
      data[i + 2] = db;
    }
  }

  // Second pass: erase thin cream/white ARC strokes above the crest that are
  // leftover dieline guides (not body text — text is thicker / denser).
  for (let y = Math.floor(height * 0.55); y < Math.floor(height * 0.78); y++) {
    for (let x = 0; x < width; x++) {
      const c = crest[x];
      if (c < 0 || y >= c - edgeBand) continue;
      const i = (y * width + x) * 3;
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2];
      const lum = (r + g + b) / 3;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (!(lum > 160 && sat < 50)) continue; // cream-ish
      // Only wipe if it's a thin stroke (dark green above AND below).
      const above = y > 1 ? (y - 2) * width + x : -1;
      const below = y < height - 2 ? (y + 2) * width + x : -1;
      if (above < 0 || below < 0) continue;
      const ar = data[above * 3],
        ag = data[above * 3 + 1],
        ab = data[above * 3 + 2];
      const br = data[below * 3],
        bg = data[below * 3 + 1],
        bb = data[below * 3 + 2];
      if (!isDarkGreen(ar, ag, ab) && !isMidGreen(ar, ag, ab)) continue;
      if (!isDarkGreen(br, bg, bb) && !isMidGreen(br, bg, bb) && !isHillGreen(br, bg, bb)) {
        continue;
      }
      // Skip if neighbours left/right are also cream over a wide run (real text).
      let creamRun = 1;
      for (let dx = 1; dx <= 12 && x + dx < width; dx++) {
        const j = (y * width + x + dx) * 3;
        const lum2 = (data[j] + data[j + 1] + data[j + 2]) / 3;
        const sat2 =
          Math.max(data[j], data[j + 1], data[j + 2]) -
          Math.min(data[j], data[j + 1], data[j + 2]);
        if (lum2 > 160 && sat2 < 50) creamRun++;
        else break;
      }
      if (creamRun > 10) continue; // likely text glyph / word
      data[i] = dr;
      data[i + 1] = dg;
      data[i + 2] = db;
    }
  }
}

/**
 * Remap interior dark/hill field pixels to reference RGB.
 * Leaves a band around the crest untouched so the original sharp AA edge stays.
 */
function lockReferenceGreens(data, width, height, crest) {
  const [dr, dg, db] = REF_DARK;
  const [hr, hg, hb] = REF_HILL;
  const edgeBand = 3; // px — protect the crisp crest fringe

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 3;
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2];
      if (isPreserveInk(r, g, b)) continue;
      const c = crest[x];
      if (c >= 0 && Math.abs(y - c) <= edgeBand) continue; // keep sharp fringe
      if (isHillGreen(r, g, b)) {
        data[i] = hr;
        data[i + 1] = hg;
        data[i + 2] = hb;
        continue;
      }
      if (isDarkGreen(r, g, b)) {
        data[i] = dr;
        data[i + 1] = dg;
        data[i + 2] = db;
      }
    }
  }
}

/**
 * On left/right outer margins, force a hard dark→hill cut at the crest so
 * side-seam filtering can't produce ghost light-green double lines.
 */
function hardenOuterCrest(data, width, height, crest) {
  const [dr, dg, db] = REF_DARK;
  const [hr, hg, hb] = REF_HILL;
  const margin = Math.floor(width * 0.1);
  for (let x = 0; x < width; x++) {
    if (x >= margin && x < width - margin) continue;
    const c = crest[x];
    if (c < 0) continue;
    // 4px above crest → solid dark (wipe fringe / ghost lines)
    for (let y = Math.max(0, c - 6); y < c; y++) {
      const i = (y * width + x) * 3;
      if (isPreserveInk(data[i], data[i + 1], data[i + 2])) {
        // Still overwrite thin cream guide strokes, keep thick type.
        const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
        const sat =
          Math.max(data[i], data[i + 1], data[i + 2]) -
          Math.min(data[i], data[i + 1], data[i + 2]);
        if (!(lum > 160 && sat < 50)) continue;
        let run = 1;
        for (let dx = 1; dx <= 10 && x + dx < width; dx++) {
          const j = (y * width + x + dx) * 3;
          const lum2 = (data[j] + data[j + 1] + data[j + 2]) / 3;
          const sat2 =
            Math.max(data[j], data[j + 1], data[j + 2]) -
            Math.min(data[j], data[j + 1], data[j + 2]);
          if (lum2 > 160 && sat2 < 50) run++;
          else break;
        }
        if (run > 8) continue;
      }
      data[i] = dr;
      data[i + 1] = dg;
      data[i + 2] = db;
    }
    // At crest and 1px below → solid hill
    for (let y = c; y <= Math.min(height - 1, c + 1); y++) {
      const i = (y * width + x) * 3;
      if (isPreserveInk(data[i], data[i + 1], data[i + 2])) continue;
      data[i] = hr;
      data[i + 1] = hg;
      data[i + 2] = hb;
    }
  }
}

/**
 * Full-bleed only outer margins below a wide hill row — never raise the crest.
 */
function extendHillMargins(data, width, height) {
  const [hr, hg, hb] = REF_HILL;
  const nearL = Math.floor(width * 0.08);
  const nearR = Math.floor(width * 0.92);
  const minSpan = Math.floor(width * 0.75);
  for (let y = Math.floor(height * 0.72); y < height; y++) {
    let left = -1;
    let right = -1;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 3;
      if (!isHillGreen(data[i], data[i + 1], data[i + 2])) continue;
      if (left < 0) left = x;
      right = x;
    }
    if (left < 0) continue;
    // Only fill margins once the hill already spans most of the row.
    if (right - left < minSpan) continue;
    const paint = (x) => {
      const i = (y * width + x) * 3;
      if (isPreserveInk(data[i], data[i + 1], data[i + 2])) return;
      if (isHillGreen(data[i], data[i + 1], data[i + 2])) return;
      if (!isDarkGreen(data[i], data[i + 1], data[i + 2])) return;
      data[i] = hr;
      data[i + 1] = hg;
      data[i + 2] = hb;
    };
    if (left < nearL) for (let x = 0; x < left; x++) paint(x);
    if (right > nearR) for (let x = right + 1; x < width; x++) paint(x);
  }
}

/**
 * Clean red dieline guides from hi-res vector-rasterized art.
 * Do NOT upscale/morph type — PDF pages are already sharp (~3400px).
 */
async function loadArtwork(file, { keep = [], extendHill = false } = {}) {
  const meta = await sharp(file).metadata();
  const { data, info } = await sharp(file)
    .removeAlpha()
    .extract({
      left: BORDER_CROP,
      top: BORDER_CROP,
      width: meta.width - BORDER_CROP * 2,
      height: meta.height - BORDER_CROP * 2,
    })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const N = width * height;

  const kept = (x, y) =>
    keep.some(([x0, y0, x1, y1]) => {
      const sx = x + BORDER_CROP;
      const sy = y + BORDER_CROP;
      return sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1;
    });
  const inBadge = (x, y) =>
    x > width * 0.72 && x < width * 0.97 && y > height * 0.86;
  // Only seal flanges / outer frame — never the content face.
  const inGuideZone = (x, y) =>
    y < height * 0.045 ||
    x < width * 0.05 ||
    x > width * 0.95 ||
    y > height - 50;

  const isLightInk = (r, g, b) => {
    const lum = (r + g + b) / 3;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    return lum > 140 && sat < 75;
  };

  let mask = new Uint8Array(N);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const r = data[i * 3];
      const g = data[i * 3 + 1];
      const b = data[i * 3 + 2];
      if (kept(x, y)) continue;
      if (isLightInk(r, g, b)) continue;
      // Yellow badge may include a red slash — keep it.
      if (inBadge(x, y) && g > 100) continue;
      const strong = r > g + 50 && r > b + 50;
      const faint =
        r > g + 16 && r > b + 16 && Math.abs(g - b) < 50 && inGuideZone(x, y);
      const notch =
        (x < Math.floor(width * 0.02) || x > width - Math.floor(width * 0.02)) &&
        r < 45 &&
        g < 45 &&
        b < 45;
      if (strong || faint || notch) mask[i] = 1;
    }
  }
  // Grow only on outer margins so dashed seals vanish without eating type.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x > 60 && x < width - 60 && y > 50 && y < height - 50) continue;
      const i = y * width + x;
      const r = data[i * 3];
      const g = data[i * 3 + 1];
      const b = data[i * 3 + 2];
      if (isLightInk(r, g, b)) continue;
      if (r > g + 12 && r > b + 12) mask[i] = 1;
    }
  }
  for (let k = 0; k < 2; k++) {
    const next = Uint8Array.from(mask);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x;
        if (isLightInk(data[i * 3], data[i * 3 + 1], data[i * 3 + 2])) continue;
        if (mask[i - 1] || mask[i + 1] || mask[i - width] || mask[i + width])
          next[i] = 1;
      }
    }
    mask = next;
  }

  const queue = new Int32Array(N);
  let qh = 0;
  let qt = 0;
  const seen = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (!mask[i]) {
      seen[i] = 1;
      queue[qt++] = i;
    }
  }
  while (qh < qt) {
    const i = queue[qh++];
    const x = i % width;
    for (const j of [
      x > 0 ? i - 1 : -1,
      x < width - 1 ? i + 1 : -1,
      i - width,
      i + width,
    ]) {
      if (j < 0 || j >= N || seen[j]) continue;
      seen[j] = 1;
      data[j * 3] = data[i * 3];
      data[j * 3 + 1] = data[i * 3 + 1];
      data[j * 3 + 2] = data[i * 3 + 2];
      queue[qt++] = j;
    }
  }

  // Crest from the continuous bottom hill (barcode-safe), then:
  // 1) wipe light-green leaked into the dark zone above it
  // 2) restore full light-green below the crest
  // 3) lock interior greens to reference RGB (crest fringe stays sharp)
  // 4) side-margin full-bleed + hard outer crest
  let crest = findHillCrest(data, width, height);
  removeHillAboveCrest(data, width, height, crest);
  fillHillBelowCrest(data, width, height, crest);
  lockReferenceGreens(data, width, height, crest);
  if (extendHill) extendHillMargins(data, width, height);
  crest = findHillCrest(data, width, height);
  removeHillAboveCrest(data, width, height, crest);
  fillHillBelowCrest(data, width, height, crest);
  hardenOuterCrest(data, width, height, crest);

  // Keep native PDF resolution — no soft upscale that blurs type.
  // Force sRGB so glTF / model-viewer don't reinterpret the colours.
  return sharp(data, { raw: { width, height, channels: 3 } })
    .toColourspace("srgb")
    .png({ compressionLevel: 6, force: true })
    .toBuffer();
}

function avgZ(pos, i0, i1, i2) {
  return (pos[i0 * 3 + 2] + pos[i1 * 3 + 2] + pos[i2 * 3 + 2]) / 3;
}

/**
 * Split long vertical edges on the seal rim so a soft U notch can bend
 * without cracking into a jagged spike.
 */
/** Area-weighted smooth vertex normals. */
function computeSmoothNormals(pos, idx) {
  const nrm = new Float32Array(pos.length);
  for (let t = 0; t < idx.length; t += 3) {
    const i0 = idx[t];
    const i1 = idx[t + 1];
    const i2 = idx[t + 2];
    const ax = pos[i0 * 3];
    const ay = pos[i0 * 3 + 1];
    const az = pos[i0 * 3 + 2];
    const bx = pos[i1 * 3] - ax;
    const by = pos[i1 * 3 + 1] - ay;
    const bz = pos[i1 * 3 + 2] - az;
    const cx = pos[i2 * 3] - ax;
    const cy = pos[i2 * 3 + 1] - ay;
    const cz = pos[i2 * 3 + 2] - az;
    const nx = by * cz - bz * cy;
    const ny = bz * cx - bx * cz;
    const nz = bx * cy - by * cx;
    for (const i of [i0, i1, i2]) {
      nrm[i * 3] += nx;
      nrm[i * 3 + 1] += ny;
      nrm[i * 3 + 2] += nz;
    }
  }
  for (let i = 0; i < nrm.length / 3; i++) {
    const x = nrm[i * 3];
    const y = nrm[i * 3 + 1];
    const z = nrm[i * 3 + 2];
    const len = Math.hypot(x, y, z) || 1;
    nrm[i * 3] = x / len;
    nrm[i * 3 + 1] = y / len;
    nrm[i * 3 + 2] = z / len;
  }
  return nrm;
}

function densifySealRim(posIn, idxIn) {
  let pos = Array.from(posIn);
  let idx = Array.from(idxIn);
  let xmin = Infinity,
    xmax = -Infinity,
    ymin = Infinity,
    ymax = -Infinity;
  for (let i = 0; i < pos.length / 3; i++) {
    xmin = Math.min(xmin, pos[i * 3]);
    xmax = Math.max(xmax, pos[i * 3]);
    ymin = Math.min(ymin, pos[i * 3 + 1]);
    ymax = Math.max(ymax, pos[i * 3 + 1]);
  }
  const dx = xmax - xmin || 1;
  const dy = ymax - ymin || 1;
  const maxEdgeY = dy * 0.0055;

  const isRim = (i) => {
    const xn = (pos[i * 3] - xmin) / dx;
    const yn = (pos[i * 3 + 1] - ymin) / dy;
    return yn > 0.925 && yn < 0.975 && (xn < 0.07 || xn > 0.93);
  };

  for (let pass = 0; pass < 3; pass++) {
    const midOf = new Map();
    const mid = (a, b) => {
      const k = a < b ? `${a},${b}` : `${b},${a}`;
      if (midOf.has(k)) return midOf.get(k);
      const ni = pos.length / 3;
      pos.push(
        (pos[a * 3] + pos[b * 3]) / 2,
        (pos[a * 3 + 1] + pos[b * 3 + 1]) / 2,
        (pos[a * 3 + 2] + pos[b * 3 + 2]) / 2,
      );
      midOf.set(k, ni);
      return ni;
    };

    const next = [];
    for (let t = 0; t < idx.length; t += 3) {
      const i0 = idx[t];
      const i1 = idx[t + 1];
      const i2 = idx[t + 2];
      const e01 =
        (isRim(i0) || isRim(i1)) &&
        Math.abs(pos[i0 * 3 + 1] - pos[i1 * 3 + 1]) > maxEdgeY;
      const e12 =
        (isRim(i1) || isRim(i2)) &&
        Math.abs(pos[i1 * 3 + 1] - pos[i2 * 3 + 1]) > maxEdgeY;
      const e20 =
        (isRim(i2) || isRim(i0)) &&
        Math.abs(pos[i2 * 3 + 1] - pos[i0 * 3 + 1]) > maxEdgeY;
      const m01 = e01 ? mid(i0, i1) : -1;
      const m12 = e12 ? mid(i1, i2) : -1;
      const m20 = e20 ? mid(i2, i0) : -1;
      const n = (e01 ? 1 : 0) + (e12 ? 1 : 0) + (e20 ? 1 : 0);

      if (n === 0) {
        next.push(i0, i1, i2);
      } else if (n === 1) {
        if (e01) next.push(i0, m01, i2, m01, i1, i2);
        else if (e12) next.push(i0, i1, m12, i0, m12, i2);
        else next.push(i0, i1, m20, i1, i2, m20);
      } else if (n === 2) {
        if (!e01) next.push(i1, m12, m20, i0, i1, m20, i0, m20, m12);
        else if (!e12) next.push(i2, m20, m01, i1, i2, m01, i1, m01, m20);
        else next.push(i0, m01, m12, i2, i0, m12, i2, m12, m01);
      } else {
        next.push(i0, m01, m20, i1, m12, m01, i2, m20, m12, m01, m12, m20);
      }
    }
    idx = next;
  }

  const outIdx =
    pos.length / 3 < 65535 ? new Uint16Array(idx) : new Uint32Array(idx);
  return { pos: new Float32Array(pos), idx: outIdx };
}

/**
 * Soft U tear notches on the seal rim (after densifySealRim).
 * Displace only — never hard-clip (that cracks the corner).
 */
function addTearNotches(pos) {
  let xmin = Infinity,
    xmax = -Infinity,
    ymin = Infinity,
    ymax = -Infinity;
  for (let i = 0; i < pos.length / 3; i++) {
    xmin = Math.min(xmin, pos[i * 3]);
    xmax = Math.max(xmax, pos[i * 3]);
    ymin = Math.min(ymin, pos[i * 3 + 1]);
    ymax = Math.max(ymax, pos[i * 3 + 1]);
  }
  const dx = xmax - xmin || 1;
  const dy = ymax - ymin || 1;
  const notchY = 0.945;
  const notchHalf = 0.01;
  const notchDepth = dx * 0.03;
  const edgeBand = 0.035;

  for (let i = 0; i < pos.length / 3; i++) {
    const x = pos[i * 3];
    const y = pos[i * 3 + 1];
    const xNorm = (x - xmin) / dx;
    const yNorm = (y - ymin) / dy;
    const t = (yNorm - notchY) / notchHalf;
    if (Math.abs(t) >= 1) continue;
    const scoop = 0.5 + 0.5 * Math.cos(Math.PI * t);

    if (xNorm < edgeBand) {
      const edge = 1 - xNorm / edgeBand;
      pos[i * 3] = x + scoop * notchDepth * edge * edge;
    } else if (xNorm > 1 - edgeBand) {
      const edge = 1 - (1 - xNorm) / edgeBand;
      pos[i * 3] = x - scoop * notchDepth * edge * edge;
    }
  }
}

function splitAndRemap(pos, nrm, uv, idx) {
  const triCount = idx.length / 3;
  let xmin = Infinity,
    xmax = -Infinity,
    ymin = Infinity,
    ymax = -Infinity;
  for (let i = 0; i < pos.length / 3; i++) {
    const x = pos[i * 3];
    const y = pos[i * 3 + 1];
    xmin = Math.min(xmin, x);
    xmax = Math.max(xmax, x);
    ymin = Math.min(ymin, y);
    ymax = Math.max(ymax, y);
  }
  const dx = xmax - xmin || 1;
  const dy = ymax - ymin || 1;

  const buckets = {
    front: { pos: [], nrm: [], uv: [], idx: [], map: new Map() },
    back: { pos: [], nrm: [], uv: [], idx: [], map: new Map() },
    other: { pos: [], nrm: [], uv: [], idx: [], map: new Map() },
  };

  const addVert = (bucket, i, side) => {
    if (bucket.map.has(i)) return bucket.map.get(i);
    const ni = bucket.pos.length / 3;
    bucket.map.set(i, ni);
    const x = pos[i * 3];
    const y = pos[i * 3 + 1];
    const z = pos[i * 3 + 2];
    bucket.pos.push(x, y, z);
    if (nrm) {
      let nx = nrm[i * 3];
      let ny = nrm[i * 3 + 1];
      let nz = nrm[i * 3 + 2];
      // Side-seam verts keep sideways normals → dark crease/diamond on the
      // pouch edge. Bend them toward the face so the side reads flat.
      if (side === "front" || side === "back") {
        const faceZ = side === "front" ? 1 : -1;
        const sideish = Math.abs(z) < 0.04 || Math.abs(nx) > 0.45;
        if (sideish) {
          nx *= 0.12;
          ny *= 0.35;
          nz = faceZ;
          const len = Math.hypot(nx, ny, nz) || 1;
          nx /= len;
          ny /= len;
          nz /= len;
        }
      }
      bucket.nrm.push(nx, ny, nz);
    }
    // glTF V=0 is top of image — pouch top (high y) → low V
    let u = (x - xmin) / dx;
    const v = (ymax - y) / dy;
    if (side === "back") u = 1 - u;
    if (side === "other") {
      // keep a neutral sample near the dark-green field
      bucket.uv.push(0.5, 0.35);
    } else {
      bucket.uv.push(u, v);
    }
    return ni;
  };

  for (let t = 0; t < triCount; t++) {
    const i0 = idx[t * 3];
    const i1 = idx[t * 3 + 1];
    const i2 = idx[t * 3 + 2];
    const z = avgZ(pos, i0, i1, i2);
    const yAvg =
      (pos[i0 * 3 + 1] + pos[i1 * 3 + 1] + pos[i2 * 3 + 1]) / 3;
    const yNorm = (yAvg - ymin) / dy;
    let side = "other";
    if (z > 0.008) side = "front";
    else if (z < -0.008) side = "back";
    else {
      // Side seams / gusset follow face art so the light-green hill wraps.
      // Keep only the top seal flange as solid brand green.
      if (yNorm < 0.88) side = z >= 0 ? "front" : "back";
    }
    const b = buckets[side];
    const a = addVert(b, i0, side);
    const c = addVert(b, i1, side);
    const d = addVert(b, i2, side);
    b.idx.push(a, c, d);
  }

  const pack = (b) => {
    const max = b.idx.reduce((m, x) => (x > m ? x : m), 0);
    return {
      positions: new Float32Array(b.pos),
      normals: b.nrm.length ? new Float32Array(b.nrm) : null,
      uvs: new Float32Array(b.uv),
      indices: max < 65535 ? new Uint16Array(b.idx) : new Uint32Array(b.idx),
    };
  };

  return {
    front: pack(buckets.front),
    back: pack(buckets.back),
    other: pack(buckets.other),
    bounds: { xmin, xmax, ymin, ymax },
  };
}

async function main() {
  const plain = process.argv.includes("--plain");

  const io = new NodeIO();
  const src = await io.read(IN);
  const mesh = src.getRoot().listMeshes()[0];
  if (!mesh) throw new Error("gumo.glb has no mesh");
  const prim = mesh.listPrimitives()[0];
  const pos = Float32Array.from(prim.getAttribute("POSITION").getArray());
  const nrm = prim.getAttribute("NORMAL")?.getArray()
    ? Float32Array.from(prim.getAttribute("NORMAL").getArray())
    : null;
  const uv = prim.getAttribute("TEXCOORD_0")?.getArray() ?? null;
  const idx = prim.getIndices()?.getArray();
  if (!idx) throw new Error("gumo.glb primitive has no indices");

  // No geometric tear notches — carving the sparse seal rim shatters the
  // corner mesh (white holes / jagged spikes). Keep the source edge clean.
  const parts = splitAndRemap(pos, nrm, uv, idx);
  console.log(
    "split",
    "front verts",
    parts.front.positions.length / 3,
    "back",
    parts.back.positions.length / 3,
    "other",
    parts.other.positions.length / 3,
  );

  const doc = new Document();
  doc.getRoot().getAsset().generator = "gumo/retexture-gumo-glb";
  const buffer = doc.createBuffer();
  const scene = doc.createScene("GUMO Pouch");

  const addPrim = (outMesh, geo, mat) => {
    const acc = (type, array) =>
      doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
    const p = doc
      .createPrimitive()
      .setAttribute("POSITION", acc("VEC3", geo.positions))
      .setAttribute("TEXCOORD_0", acc("VEC2", geo.uvs))
      .setIndices(acc("SCALAR", geo.indices))
      .setMaterial(mat);
    if (geo.normals) p.setAttribute("NORMAL", acc("VEC3", geo.normals));
    outMesh.addPrimitive(p);
  };

  const outMesh = doc.createMesh("gumo-pouch");

  if (plain) {
    // No artwork — single neutral matte material (shape only).
    const plainMat = doc
      .createMaterial("pouch-plain")
      .setBaseColorFactor([0.92, 0.92, 0.9, 1])
      .setRoughnessFactor(0.88)
      .setMetallicFactor(0)
      .setDoubleSided(true);
    addPrim(outMesh, parts.front, plainMat);
    addPrim(outMesh, parts.back, plainMat);
    if (parts.other.indices.length) addPrim(outMesh, parts.other, plainMat);
  } else {
    // Keep the original vector-raster crest (sharp). Only retint interiors
    // + close side margins — never redraw the wave edge.
    const [frontPng, backPng] = await Promise.all([
      loadArtwork(path.join(SRC, "art-front.png"), { extendHill: true }),
      loadArtwork(path.join(SRC, "art-back.png"), {
        extendHill: true,
        keep: [
          [450, 2500, 700, 2610], // คำเตือน
          [430, 3270, 1320, 3400], // ไม่มีผลในการป้องกัน...
        ],
      }),
    ]);

    // Seal uses the same locked dark green (linear for glTF factor).
    const lin = (c) => Math.pow(c / 255, 2.2);
    const brandGreen = [lin(REF_DARK[0]), lin(REF_DARK[1]), lin(REF_DARK[2]), 1];

    const mkMat = (name, png) => {
      const tex = doc
        .createTexture(`${name}-albedo`)
        .setImage(png)
        .setMimeType("image/png");
      const mat = doc
        .createMaterial(name)
        .setBaseColorTexture(tex)
        .setBaseColorFactor([1, 1, 1, 1]) // no tint — texture colours only
        .setDoubleSided(false)
        // Matte soft-touch pouch film — soft highlights, no glossy hotspots
        .setRoughnessFactor(0.88)
        .setMetallicFactor(0);
      // Prefer sharper sampling for fine type (skip mip blur)
      mat
        .getBaseColorTextureInfo()
        ?.setMagFilter(TextureInfo.MagFilter.LINEAR)
        .setMinFilter(TextureInfo.MinFilter.LINEAR);
      return mat;
    };
    const frontMat = mkMat("pouch-front", frontPng);
    const backMat = mkMat("pouch-back", backPng);
    const otherMat = doc
      .createMaterial("pouch-seal")
      .setBaseColorFactor(brandGreen)
      .setRoughnessFactor(0.9)
      .setMetallicFactor(0)
      .setDoubleSided(true);

    addPrim(outMesh, parts.front, frontMat);
    addPrim(outMesh, parts.back, backMat);
    if (parts.other.indices.length) addPrim(outMesh, parts.other, otherMat);
  }

  scene.addChild(doc.createNode("GUMO Pouch").setMesh(outMesh));

  const glb = await io.writeBinary(doc);
  await writeFile(OUT, glb);
  console.log(`wrote ${path.relative(ROOT, OUT)} (${(glb.byteLength / 1024).toFixed(0)} KB)${plain ? " [plain]" : ""}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
