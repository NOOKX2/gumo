/**
 * Procedurally builds public/brand/product-pouch.glb (GUMO 200 x 225 mm
 * stand-up zip pouch, 80 mm bottom gusset).
 *
 *   bun run build:pouch
 *
 * Sources (scripts/pouch-src):
 *   art-front.png / art-back.png  flat dieline artwork (red guide lines and
 *                                 tear-notch marks are painted out here)
 *   art-base.png                  gusset artwork, only used for its colour
 *
 * Shape (from the reference photos):
 *   - flat serrated top seal, zipper bead just under it
 *   - body widens almost linearly from the shoulder to the base, so the side
 *     view is a tall pointed "tent"
 *   - base is a flat oval footprint ~ 200 x 75 mm with rounded bottom corners
 *   - front/back meet in a thin fin down each side
 */
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { Document, NodeIO } from "@gltf-transform/core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "scripts/pouch-src");
const OUT = path.join(ROOT, "public/brand/product-pouch.glb");

// Physical size in metres (dieline: 200 x 225 mm, 80 mm gusset)
// The dieline is 200 x 225 mm *including* the side/top seal margins. The red
// guide frame in the artwork marks the visible face; the margin outside it is
// the flat seal flange, so the face is mapped from that inner rectangle.
const ART_U0 = 0.0406; // face left edge in the artwork (0..1)
const ART_U1 = 0.959; // face right edge
const ART_V0 = 0.031; // face top edge
const ART_V1 = 0.995; // face bottom edge (the badge bleeds into the margin)
const W = 0.2 * (ART_U1 - ART_U0); // visible face width
const H = 0.225 * (ART_V1 - ART_V0); // visible face height
const FIN = 0.2 * ART_U0; // flat seal flange on each side
const DEPTH = 0.05; // full depth of the filled pouch at the base

// Layout along the height (0 = base, 1 = top edge), measured on the dieline
const SEAL_V = 0.907; // heat-sealed flat top above this
const ZIP_V = 0.874; // zipper bead
const SHOULDER_V = 0.84; // body starts to open up below this

const BORDER_CROP = 3; // px trimmed off the artwork borders
const NU = 100; // segments across the width
const NV = 170; // segments up the height

/* ---------------------------------- utils --------------------------------- */

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function hash2(ix, iy, seed) {
  let h = (ix * 374761393 + iy * 668265263 + seed * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}
function vnoise(x, y, seed = 1) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function fbm(x, y, seed = 1, oct = 4) {
  let amp = 0.5;
  let f = 1;
  let sum = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * vnoise(x * f, y * f, seed + i * 17);
    f *= 2.03;
    amp *= 0.5;
  }
  return sum;
}

/* -------------------------------- textures -------------------------------- */

/**
 * Loads dieline artwork and paints out the red guide lines and the black
 * tear-notch triangles at the edges, by flood-filling from clean pixels.
 */
async function loadArtwork(file, { keep = [] } = {}) {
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

  // `keep` = [x0, y0, x1, y1] boxes in source px that contain real red
  // artwork (e.g. the warning labels) and must not be touched.
  const kept = (x, y) =>
    keep.some(([x0, y0, x1, y1]) => {
      const sx = x + BORDER_CROP;
      const sy = y + BORDER_CROP;
      return sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1;
    });
  // yellow "15 SACHETS" badge: only strong red is removed there
  const inBadge = (x, y) => x > 690 && x < 875 && y > 885 && y < 1010;
  // where the dieline guides live: top zipper bands, side frame, bottom arcs
  const inGuideZone = (x, y) =>
    y < 205 ||
    x < 52 ||
    x > width - 52 ||
    (y > 700 && !inBadge(x, y)) ||
    y > height - 50;

  let mask = new Uint8Array(N);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const r = data[i * 3];
      const g = data[i * 3 + 1];
      const b = data[i * 3 + 2];
      if (kept(x, y)) continue;
      const strong = r > g + 60 && r > b + 60;
      const faint = r > g + 14 && r > b + 14 && Math.abs(g - b) < 55 && inGuideZone(x, y);
      const notch = (x < 40 || x > width - 40) && r < 45 && g < 45 && b < 45;
      if (strong || faint || notch) mask[i] = 1;
    }
  }
  // grow the mask to swallow anti-aliased edges
  for (let k = 0; k < 3; k++) {
    const next = Uint8Array.from(mask);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x;
        if (mask[i - 1] || mask[i + 1] || mask[i - width] || mask[i + width]) next[i] = 1;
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
    for (const j of [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
      if (j < 0 || j >= N || seen[j]) continue;
      seen[j] = 1;
      data[j * 3] = data[i * 3];
      data[j * 3 + 1] = data[i * 3 + 1];
      data[j * 3 + 2] = data[i * 3 + 2];
      queue[qt++] = j;
    }
  }

  return sharp(data, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 95, chromaSubsampling: "4:4:4", mozjpeg: true })
    .toBuffer();
}

/** Average colour of the centre of the gusset artwork (for the base). */
async function baseColour() {
  const { data } = await sharp(path.join(SRC, "art-base.png"))
    .removeAlpha()
    .extract({ left: 300, top: 120, width: 300, height: 130 })
    .resize(1, 1, { fit: "fill" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const lin = (c) => Math.pow(c / 255, 2.2);
  return [lin(data[0]), lin(data[1]), lin(data[2]), 1];
}

/** Crinkle normal map (matte foil pouch micro-wrinkles). */
async function buildNormalMap(size = 512) {
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const crease = fbm(u * 5, v * 9, 3, 5);
      const ridged = 1 - Math.abs(fbm(u * 11 + 4, v * 17, 9, 4) * 2 - 1);
      const grain = fbm(u * 220, v * 220, 21, 2);
      h[y * size + x] = crease * 0.7 + ridged * ridged * 0.45 + grain * 0.05;
    }
  }
  const out = Buffer.alloc(size * size * 3);
  const strength = 2.2;
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 3;
      out[i] = Math.round((-dx / len * 0.5 + 0.5) * 255);
      out[i + 1] = Math.round((dy / len * 0.5 + 0.5) * 255);
      out[i + 2] = Math.round((1 / len * 0.5 + 0.5) * 255);
    }
  }
  return sharp(out, { raw: { width: size, height: size, channels: 3 } })
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();
}

/* -------------------------------- geometry -------------------------------- */

/** Fraction of the full depth at height v (side-view tent silhouette). */
function profile(v) {
  if (v >= SEAL_V) return 0.035; // flat sealed top
  const t = clamp((SHOULDER_V - v) / (SHOULDER_V - 0.04));
  // nearly linear widening with a slight convex belly, rounded at the base
  const body = Math.pow(t, 0.82);
  const belly = 1 + 0.05 * Math.sin(Math.PI * t);
  const zone = smoothstep(SHOULDER_V - 0.01, SEAL_V, v); // 0 = body, 1 = seal
  const p = Math.min(1, body * belly);
  return 0.035 * zone + p * (1 - zone);
}

/**
 * Horizontal scale of the outline at height v (1 = full width).
 * Front-view silhouette: widest across the belly, slightly narrower at the
 * zipper/top, softly rounded top corners and a wide rounded bottom.
 */
function cornerScale(v) {
  // belly: full width low-mid, easing in ~9% towards the top seal
  // near-straight taper with a slight belly (widest in the lower third)
  let w = 1 - 0.075 * clamp((v - 0.22) / 0.78) + 0.06 * Math.sin(Math.PI * clamp(v / 0.8));
  // gentle waist just above the base so the sides don't look boxy
  w -= 0.015 * smoothstep(0.2, 0.0, v);
  // bottom corners (elliptical curve of the bottom seal)
  const ryB = 0.1;
  const rxB = 0.075;
  if (v < ryB) {
    const k = (ryB - v) / ryB;
    w -= rxB * (1 - Math.sqrt(Math.max(0, 1 - k * k)));
  }
  // top corners
  const ryT = 0.04;
  const rxT = 0.07;
  if (v > 1 - ryT) {
    const k = (v - (1 - ryT)) / ryT;
    w -= rxT * (1 - Math.sqrt(Math.max(0, 1 - k * k)));
  }
  return w;
}

/** Position of a surface point. side = +1 front (z>0), -1 back. */
function surface(u, v, side) {
  const prof = profile(v);
  const edge = Math.pow(Math.max(1 - Math.pow(Math.abs(u), 2.4), 0), 0.58);
  let z = DEPTH * 0.5 * prof * edge;

  // pleats that fan out from the side seams (strongest in the lower body)
  const nearEdge = smoothstep(0.45, 1.0, Math.abs(u));
  const wr = fbm(u * 5 + 3, v * 10, 5, 4) - 0.5;
  z +=
    wr *
    0.006 *
    (0.2 + nearEdge) *
    Math.sqrt(edge) *
    smoothstep(0.04, 0.3, v) *
    (1 - smoothstep(0.74, 0.86, v)) *
    prof;

  // zipper: raised bead with a shallow groove just below it
  const zb = Math.exp(-Math.pow((v - ZIP_V) / 0.007, 2));
  const zg = Math.exp(-Math.pow((v - (ZIP_V - 0.026)) / 0.005, 2));
  z += (zb * 0.0026 - zg * 0.0008) * smoothstep(0.985, 0.92, Math.abs(u));

  // serrated heat seal across the top
  if (v > SEAL_V) {
    z += smoothstep(SEAL_V, SEAL_V + 0.02, v) * 0.00042 * Math.sin(v * 560);
    // top edge curls a little
    z += smoothstep(0.95, 1.0, v) * 0.0012 * (1 - u * u);
  }

  // keep a hairline gap at the seams (prevents z-fighting); strips close it
  z = Math.max(z, 0.0012);

  const x = u * (W / 2) * cornerScale(v);
  // the side-seal fins flick up a little at the bottom corners
  const wing = 0.003 * smoothstep(0.82, 1, Math.abs(u)) * (1 - smoothstep(0, 0.07, v));
  return [x, v * H + wing, side * z];
}

function buildPanel(side) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let j = 0; j <= NV; j++) {
    const v = j / NV;
    for (let i = 0; i <= NU; i++) {
      const u = -1 + (2 * i) / NU;
      positions.push(...surface(u, v, side));
      const t = (u + 1) / 2;
      const ut = ART_U0 + (ART_U1 - ART_U0) * t;
      uvs.push(side > 0 ? ut : 1 - ut, ART_V0 + (1 - v) * (ART_V1 - ART_V0));
    }
  }
  const row = NU + 1;
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NU; i++) {
      const a = j * row + i;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      if (side > 0) indices.push(a, b, d, a, d, c);
      else indices.push(a, d, b, a, c, d);
    }
  }

  const normals = new Float32Array(positions.length);
  const P = (i, j) => {
    const k = (clamp(j, 0, NV) * row + clamp(i, 0, NU)) * 3;
    return [positions[k], positions[k + 1], positions[k + 2]];
  };
  for (let j = 0; j <= NV; j++) {
    for (let i = 0; i <= NU; i++) {
      const a1 = P(i + 1, j);
      const a0 = P(i - 1, j);
      const b1 = P(i, j + 1);
      const b0 = P(i, j - 1);
      const du = [a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]];
      const dv = [b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2]];
      let n = [
        du[1] * dv[2] - du[2] * dv[1],
        du[2] * dv[0] - du[0] * dv[2],
        du[0] * dv[1] - du[1] * dv[0],
      ];
      if (side < 0) n = n.map((c) => -c);
      n[2] += side * 1e-9;
      const len = Math.hypot(...n) || 1;
      const k = (j * row + i) * 3;
      normals[k] = n[0] / len;
      normals[k + 1] = n[1] / len;
      normals[k + 2] = n[2] / len;
    }
  }
  return {
    positions: new Float32Array(positions),
    normals,
    uvs: new Float32Array(uvs),
    indices: toIndexArray(indices),
  };
}

/** Flat seal flanges beside the face (they carry the artwork margins). */
function buildFins(side) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  for (const sideX of [-1, 1]) {
    const base = positions.length / 3;
    const left = sideX < 0;
    const uIn = side > 0 ? (left ? ART_U0 : ART_U1) : 1 - (left ? ART_U0 : ART_U1);
    const uOut = side > 0 ? (left ? 0 : 1) : left ? 1 : 0;
    for (let j = 0; j <= NV; j++) {
      const v = j / NV;
      const [x, y, z] = surface(sideX, v, side);
      const tv = ART_V0 + (1 - v) * (ART_V1 - ART_V0);
      // flange tapers away where the outline curls in (top/bottom corners)
      const fw = FIN * 0.55 * smoothstep(0.84, 0.95, cornerScale(v));
      positions.push(x, y, z, x + sideX * fw, y, z);
      normals.push(0, 0, side, 0, 0, side);
      uvs.push(uIn, tv, uOut, tv);
    }
    for (let j = 0; j < NV; j++) {
      const a = base + j * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    indices: toIndexArray(indices),
  };
}

/** Closes the side seams (the flat fin) between front and back panels. */
function buildSideStrips() {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  for (const sideX of [-1, 1]) {
    const base = positions.length / 3;
    for (let j = 0; j <= NV; j++) {
      const v = j / NV;
      positions.push(...surface(sideX, v, 1), ...surface(sideX, v, -1));
      normals.push(sideX, 0, 0, sideX, 0, 0);
      uvs.push(0, v, 1, v);
    }
    for (let j = 0; j < NV; j++) {
      const a = base + j * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (sideX > 0) indices.push(a, c, b, b, c, d);
      else indices.push(a, b, c, b, d, c);
    }
  }
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    indices: toIndexArray(indices),
  };
}

/**
 * Dished base: the bottom is pushed in (concave) so the pouch stands on its
 * rim, with a soft crease across the middle and a few slack wrinkles.
 */
function buildBottom() {
  const DISH = 0.016; // how far the centre is pushed up
  const n = 64;
  const ring = [];
  for (let i = 0; i <= n; i++) ring.push(surface(-1 + (2 * i) / n, 0, 1));
  for (let i = n - 1; i >= 1; i--) ring.push(surface(-1 + (2 * i) / n, 0, -1));
  const M = ring.length;
  const K = 16;

  const pos = [[0, DISH, 0]];
  for (let k = 1; k <= K; k++) {
    const s = k / K;
    for (let m = 0; m < M; m++) {
      const [rx, ry, rz] = ring[m];
      const x = rx * s;
      const z = rz * s;
      let y = ry * Math.pow(s, 3) + DISH * (1 - Math.pow(s, 2.2));
      const slack = 1 - Math.pow(s, 3);
      y += (fbm(x * 55 + 7, z * 55 + 3, 11, 3) - 0.5) * 0.004 * slack;
      y -= 0.0022 * Math.exp(-Math.pow(z / 0.007, 2)) * slack; // crease along the width
      pos.push([x, y, z]);
    }
  }
  const idx = (k, m) => (k === 0 ? 0 : 1 + (k - 1) * M + ((m + M) % M));
  const at = (k, m) => pos[idx(Math.min(K, Math.max(0, k)), m)];

  const normals = pos.map((_, vi) => {
    if (vi === 0) return [0, -1, 0];
    const k = Math.floor((vi - 1) / M) + 1;
    const m = (vi - 1) % M;
    const dm = at(k, m + 1).map((c, i) => c - at(k, m - 1)[i]);
    const dk = at(k + 1, m).map((c, i) => c - at(k - 1, m)[i]);
    let nv = [
      dk[1] * dm[2] - dk[2] * dm[1],
      dk[2] * dm[0] - dk[0] * dm[2],
      dk[0] * dm[1] - dk[1] * dm[0],
    ];
    if (nv[1] > 0) nv = nv.map((c) => -c); // always facing down / outward
    const len = Math.hypot(...nv) || 1;
    return nv.map((c) => c / len);
  });

  const tris = [];
  for (let m = 0; m < M; m++) tris.push(0, idx(1, m), idx(1, m + 1));
  for (let k = 1; k < K; k++) {
    for (let m = 0; m < M; m++) {
      const a = idx(k, m);
      const b = idx(k, m + 1);
      const c = idx(k + 1, m);
      const d = idx(k + 1, m + 1);
      tris.push(a, c, b, b, c, d);
    }
  }
  // make the winding agree with the (downward) normals
  const [t0, t1, t2] = tris;
  const e1 = pos[t1].map((c, i) => c - pos[t0][i]);
  const e2 = pos[t2].map((c, i) => c - pos[t0][i]);
  const fy = e1[2] * e2[0] - e1[0] * e2[2];
  if (fy > 0) {
    for (let i = 0; i < tris.length; i += 3) [tris[i + 1], tris[i + 2]] = [tris[i + 2], tris[i + 1]];
  }

  return {
    positions: new Float32Array(pos.flat()),
    normals: new Float32Array(normals.flat()),
    uvs: new Float32Array(pos.flatMap(([x, , z]) => [0.5 + x / W, 0.5 + z / DEPTH])),
    indices: toIndexArray(tris),
  };
}

/** 16-bit indices when possible (halves the index buffer size). */
function toIndexArray(indices) {
  let max = 0;
  for (const x of indices) if (x > max) max = x;
  return max < 65535 ? new Uint16Array(indices) : new Uint32Array(indices);
}

/* ---------------------------------- main ---------------------------------- */

async function main() {
  const [frontJpg, backJpg, normalJpg, baseColor] = await Promise.all([
    loadArtwork(path.join(SRC, "art-front.png")),
    loadArtwork(path.join(SRC, "art-back.png"), {
      keep: [
        [120, 674, 200, 706], // "คำเตือน" label
        [120, 877, 356, 909], // "ไม่มีผลในการป้องกัน..." label
      ],
    }),
    buildNormalMap(),
    baseColour(),
  ]);

  const doc = new Document();
  doc.getRoot().getAsset().generator = "gumo/build-pouch-glb";
  const buffer = doc.createBuffer();
  const scene = doc.createScene("GUMO Pouch");

  const normalTex = doc
    .createTexture("crinkle-normal")
    .setImage(normalJpg)
    .setMimeType("image/jpeg");

  const mkMat = (name, jpg) => {
    const tex = doc.createTexture(`${name}-albedo`).setImage(jpg).setMimeType("image/jpeg");
    return doc
      .createMaterial(name)
      .setBaseColorTexture(tex)
      .setDoubleSided(true)
      .setRoughnessFactor(0.52)
      .setMetallicFactor(0)
      .setNormalTexture(normalTex)
      .setNormalScale(0.1);
  };
  const frontMat = mkMat("pouch-front", frontJpg);
  const backMat = mkMat("pouch-back", backJpg);
  const baseMat = doc
    .createMaterial("pouch-base")
    .setBaseColorFactor(baseColor)
    .setRoughnessFactor(0.6)
    .setMetallicFactor(0)
    .setDoubleSided(true);

  const addPrim = (mesh, geo, mat) => {
    const acc = (type, array) =>
      doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
    mesh.addPrimitive(
      doc
        .createPrimitive()
        .setAttribute("POSITION", acc("VEC3", geo.positions))
        .setAttribute("NORMAL", acc("VEC3", geo.normals))
        .setAttribute("TEXCOORD_0", acc("VEC2", geo.uvs))
        .setIndices(acc("SCALAR", geo.indices))
        .setMaterial(mat),
    );
  };

  const mesh = doc.createMesh("pouch");
  addPrim(mesh, buildPanel(1), frontMat);
  addPrim(mesh, buildPanel(-1), backMat);
  addPrim(mesh, buildBottom(), baseMat);
  addPrim(mesh, buildSideStrips(), baseMat);
  addPrim(mesh, buildFins(1), frontMat);
  addPrim(mesh, buildFins(-1), backMat);
  scene.addChild(doc.createNode("GUMO Pouch").setMesh(mesh));

  const glb = await new NodeIO().writeBinary(doc);
  await writeFile(OUT, glb);
  // content hash -> cache-busting query so browsers never keep an old model
  const hash = createHash("sha1").update(glb).digest("hex").slice(0, 10);
  await writeFile(
    path.join(ROOT, "lib/pouch-model-version.ts"),
    `// Generated by scripts/build-pouch-glb.mjs - do not edit.\nexport const POUCH_MODEL_VERSION = "${hash}";\n`,
  );
  console.log(
    `${(W * 1000).toFixed(0)} x ${(H * 1000).toFixed(0)} x ${(DEPTH * 1000).toFixed(0)} mm -> ` +
      `${path.relative(ROOT, OUT)} (${(glb.byteLength / 1024).toFixed(0)} KB)`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
