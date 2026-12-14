const { NodeIO } = require("@gltf-transform/core");

function clamp(x, a = 0, b = 1) {
  return Math.min(b, Math.max(a, x));
}
function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function lutEval(lut, t) {
  const x = clamp(t);
  for (let i = 0; i < lut.length - 1; i++) {
    const [t0, v0] = lut[i];
    const [t1, v1] = lut[i + 1];
    if (x >= t0 && x <= t1) {
      const u = (x - t0) / (t1 - t0 || 1);
      const s = u * u * (3 - 2 * u);
      return lerp(v0, v1, s);
    }
  }
  return lut[lut.length - 1][1];
}

function recomputeNormals(pos, indices, preferPositiveY) {
  const count = pos.length / 3;
  const nrm = new Float32Array(count * 3);
  for (let t = 0; t < indices.length; t += 3) {
    const ia = indices[t] * 3;
    const ib = indices[t + 1] * 3;
    const ic = indices[t + 2] * 3;
    const ax = pos[ib] - pos[ia];
    const ay = pos[ib + 1] - pos[ia + 1];
    const az = pos[ib + 2] - pos[ia + 2];
    const bx = pos[ic] - pos[ia];
    const by = pos[ic + 1] - pos[ia + 1];
    const bz = pos[ic + 2] - pos[ia + 2];
    const nx = ay * bz - az * by;
    const ny = az * bx - ax * bz;
    const nz = ax * by - ay * bx;
    for (const i of [ia, ib, ic]) {
      nrm[i] += nx;
      nrm[i + 1] += ny;
      nrm[i + 2] += nz;
    }
  }
  let sumY = 0;
  for (let i = 0; i < count; i++) {
    const x = nrm[i * 3];
    const y = nrm[i * 3 + 1];
    const z = nrm[i * 3 + 2];
    const len = Math.hypot(x, y, z) || 1;
    nrm[i * 3] = x / len;
    nrm[i * 3 + 1] = y / len;
    nrm[i * 3 + 2] = z / len;
    sumY += nrm[i * 3 + 1];
  }
  if (preferPositiveY && sumY < 0) {
    for (let i = 0; i < nrm.length; i++) nrm[i] *= -1;
  }
  return nrm;
}

/** Bottom almond from original 5-view sheet. */
const BOTTOM_LUT = [
  [0.0, 1.0],
  [0.15, 1.0],
  [0.3, 0.978],
  [0.45, 0.9],
  [0.6, 0.777],
  [0.7, 0.626],
  [0.8, 0.508],
  [0.88, 0.436],
  [0.94, 0.26],
  [0.97, 0.14],
  [0.99, 0.06],
  [1.0, 0.0],
];

/**
 * SIDE VIEW depth — fitted to user side (D/H≈0.357).
 */
const SIDE_LUT = [
  [0.0, 1.0],
  [0.08, 0.995],
  [0.15, 0.955],
  [0.25, 0.87],
  [0.35, 0.74],
  [0.45, 0.64],
  [0.55, 0.56],
  [0.65, 0.42],
  [0.75, 0.24],
  [0.85, 0.09],
  [0.92, 0.038],
  [1.0, 0.018],
];

/**
 * Pointed toe — user side photo
 * (t=0→0.12, 0.01→0.71, 0.02→0.81, 0.05→0.96; TOE_R≈0.05H).
 */
const SIDE_FOOT_LUT = [
  [0.0, 0.12],
  [0.08, 0.55],
  [0.18, 0.71],
  [0.32, 0.82],
  [0.5, 0.91],
  [0.72, 0.975],
  [1.0, 1.0],
];

/**
 * FRONT silhouette half-width vs y from bottom (user front hourglass).
 * Bottom rounding comes from CORNER_R Y-lift; keep fw≈1 near floor.
 */
const FRONT_WIDTH_LUT = [
  [0.0, 1.0],
  [0.05, 1.0],
  [0.12, 0.95],
  [0.22, 0.87],
  [0.35, 0.8],
  [0.5, 0.775],
  [0.65, 0.8],
  [0.8, 0.825],
  [0.92, 0.835],
  [1.0, 0.83],
];

function eyeFactor(nx) {
  return lutEval(BOTTOM_LUT, Math.abs(nx));
}
function sideFactor(yFromBottom) {
  return lutEval(SIDE_LUT, yFromBottom);
}
function sideFootFactor(yOverToeR) {
  return lutEval(SIDE_FOOT_LUT, yOverToeR);
}
function frontWidthFactor(yFromBottom) {
  return lutEval(FRONT_WIDTH_LUT, yFromBottom);
}
/** Inverse: y/TOE_R needed for a given |z|/MAX_Z on the pointed toe. */
function sideFootUForZ(zNorm) {
  const z = clamp(zNorm, 0, 1);
  if (z <= SIDE_FOOT_LUT[0][1]) return 0;
  for (let i = 0; i < SIDE_FOOT_LUT.length - 1; i++) {
    const [ua, a] = SIDE_FOOT_LUT[i];
    const [ub, b] = SIDE_FOOT_LUT[i + 1];
    if (z <= b) {
      const t = b <= a ? 1 : (z - a) / (b - a);
      return lerp(ua, ub, clamp(t, 0, 1));
    }
  }
  return 1;
}

/** Dark side-seal slab — follows front hourglass, thin on SIDE VIEW. */
function buildSideSeals(buffer, doc) {
  const positions = [];
  const indices = [];
  const WING_X = 0.1105;
  const HEIGHT = 0.225;
  const halfZ = 0.0004;
  const halfX = 0.00045;
  // Keep seals slightly off floor so bottom ortho has no ear tabs
  const y0 = 0.011;
  const y1 = HEIGHT - 0.002;
  const ny = 36;

  for (const sign of [-1, 1]) {
    const base = positions.length / 3;
    for (let iy = 0; iy <= ny; iy++) {
      const y = lerp(y0, y1, iy / ny);
      const yNorm = y / HEIGHT;
      const fw = frontWidthFactor(yNorm);
      const x = sign * (WING_X * fw - halfX);
      positions.push(x - halfX, y, -halfZ);
      positions.push(x + halfX, y, -halfZ);
      positions.push(x + halfX, y, halfZ);
      positions.push(x - halfX, y, halfZ);
    }
    const stride = 4;
    for (let iy = 0; iy < ny; iy++) {
      const a = base + iy * stride;
      const b = a + stride;
      const quad = (i0, i1, i2, i3) => indices.push(i0, i1, i2, i0, i2, i3);
      quad(a + 0, a + 1, b + 1, b + 0);
      quad(a + 3, b + 3, b + 2, a + 2);
      quad(a + 0, b + 0, b + 3, a + 3);
      quad(a + 1, a + 2, b + 2, b + 1);
    }
    const top = base + ny * stride;
    indices.push(base + 0, base + 1, base + 2, base + 0, base + 2, base + 3);
    indices.push(top + 0, top + 2, top + 1, top + 0, top + 3, top + 2);
  }

  const pos = new Float32Array(positions);
  const idx = new Uint16Array(indices);
  const nrm = recomputeNormals(pos, idx, false);
  const mat = doc
    .createMaterial("Side_Seal_Dark")
    .setBaseColorFactor([0.12, 0.26, 0.06, 1])
    .setRoughnessFactor(0.78)
    .setMetallicFactor(0)
    .setDoubleSided(true);

  return doc
    .createPrimitive()
    .setAttribute(
      "POSITION",
      doc.createAccessor().setType("VEC3").setArray(pos).setBuffer(buffer),
    )
    .setAttribute(
      "NORMAL",
      doc.createAccessor().setType("VEC3").setArray(nrm).setBuffer(buffer),
    )
    .setIndices(doc.createAccessor().setType("SCALAR").setArray(idx).setBuffer(buffer))
    .setMaterial(mat);
}

(async () => {
  const io = new NodeIO();
  const doc = await io.read("public/brand/product-pouch-3d-v105.glb");
  const root = doc.getRoot();
  const buffer = root.listBuffers()[0];
  const mesh = root.listMeshes()[0];
  const prims = mesh.listPrimitives();
  const front = prims[0];
  const back = prims[1];
  const cap = prims[2];
  const fill = prims[3];

  const cols = 121;
  const rowsPanel = 145;
  const rowsCap = 29;
  const HEIGHT = 0.225;
  // User front aspect ≈0.98 → W/H ≈ 0.982
  const WING_X = 0.1105;
  // User side photo D/H≈0.357
  const TARGET_DH = 0.357;
  const MAX_Z = (HEIGHT * TARGET_DH) / 2;
  const TOE_R = HEIGHT * 0.05;
  // Bottom front corner: match user ~68% @2%H without saggy U
  const CORNER_R = HEIGHT * 0.055;

  let origMaxZ = 0;
  for (const prim of [front, back]) {
    const pos = prim.getAttribute("POSITION").getArray();
    for (let i = 0; i < pos.length; i += 3) {
      origMaxZ = Math.max(origMaxZ, Math.abs(pos[i + 2]));
    }
  }
  const zScale = MAX_Z / (origMaxZ || MAX_Z);

  for (const prim of [front, back, cap]) {
    const pos = prim.getAttribute("POSITION").getArray();
    for (let i = 0; i < pos.length; i += 3) pos[i + 2] *= zScale;
    prim.getAttribute("POSITION").setArray(pos);
  }

  // Front / back panels — full X/Y remap to hit user front aspect + waist
  for (const [prim, side] of [
    [front, 1],
    [back, -1],
  ]) {
    const pos = prim.getAttribute("POSITION").getArray();
    for (let r = 0; r < rowsPanel; r++) {
      const yNorm = r / (rowsPanel - 1);
      const y = yNorm * HEIGHT;
      const sf = sideFactor(yNorm);
      const fw = frontWidthFactor(yNorm);
      const topKeep = smoothstep(0.86, 0.98, yNorm);
      for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 3;
        const nx = (c / (cols - 1)) * 2 - 1;
        const ef = eyeFactor(nx);
        const tip = smoothstep(0.75, 1.0, Math.abs(nx));

        const smoothAbs = MAX_Z * sf * lerp(ef, 1, 0.04);
        const wrinkleKeep =
          lerp(0.02, 0.12, 1 - tip) * smoothstep(0.22, 0.55, yNorm);
        const localAbs = Math.abs(pos[i + 2]);
        let zAbs = lerp(smoothAbs, localAbs, wrinkleKeep * (1 - topKeep));
        zAbs = lerp(zAbs, smoothAbs, tip * 0.96);
        if (y < TOE_R) {
          const foot = sideFootFactor(y / TOE_R);
          zAbs = Math.min(zAbs, MAX_Z * foot * lerp(ef, 1, 0.03));
        }
        if (topKeep > 0) zAbs = lerp(zAbs, Math.abs(pos[i + 2]) * 0.15, topKeep);

        const inBadge = side > 0 && r <= 22 && c >= 84 && c <= 116;
        const blend = inBadge ? 0.35 * (1 - topKeep) : 1 - topKeep * 0.85;
        pos[i + 2] = lerp(pos[i + 2], side * zAbs, blend);

        // Force grid Y (aspect) + hourglass X
        const xTarget = nx * WING_X * fw;
        if (c === 0 || c === cols - 1) {
          pos[i] = Math.sign(nx || 1) * WING_X * fw;
          pos[i + 2] = side * (0.0001 + 0.00025 * sf);
        } else {
          pos[i] = xTarget;
        }

        if (r === 0) {
          const toeLift = TOE_R * sideFootUForZ(ef);
          const cornerLift =
            CORNER_R * (1 - Math.sqrt(Math.max(0, 1 - nx * nx)));
          pos[i + 1] = 0.00003 + Math.max(toeLift, cornerLift);
        } else {
          pos[i + 1] = y;
        }
      }
    }
    prim.getAttribute("POSITION").setArray(pos);
    prim
      .getAttribute("NORMAL")
      .setArray(recomputeNormals(pos, prim.getIndices().getArray(), false));
  }

  // Bottom almond gusset — pointed toe (center low, deep rim raised)
  const fw0 = frontWidthFactor(0);
  const capPos = cap.getAttribute("POSITION").getArray();
  for (let c = 0; c < cols; c++) {
    const nx = (c / (cols - 1)) * 2 - 1;
    const ef = eyeFactor(nx);
    const x = nx * WING_X * fw0;
    const backI = (0 * cols + c) * 3;
    const frontI = ((rowsCap - 1) * cols + c) * 3;
    const toeLift = TOE_R * sideFootUForZ(ef);
    const cornerLift = CORNER_R * (1 - Math.sqrt(Math.max(0, 1 - nx * nx)));
    const yRim = 0.00003 + Math.max(toeLift, cornerLift);
    capPos[backI] = x;
    capPos[backI + 1] = yRim;
    capPos[backI + 2] = -MAX_Z * ef;
    capPos[frontI] = x;
    capPos[frontI + 1] = yRim;
    capPos[frontI + 2] = MAX_Z * ef;
  }
  for (let r = 1; r < rowsCap - 1; r++) {
    const v = r / (rowsCap - 1);
    const across = Math.sin(Math.PI * v);
    for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 3;
      const nx = (c / (cols - 1)) * 2 - 1;
      const ef = eyeFactor(nx);
      const backI = (0 * cols + c) * 3;
      const frontI = ((rowsCap - 1) * cols + c) * 3;
      let x = capPos[backI] * (1 - v) + capPos[frontI] * v;
      let z = capPos[backI + 2] * (1 - v) + capPos[frontI + 2] * v;
      if (Math.abs(x) > WING_X) x = Math.sign(x) * WING_X;
      const zNorm = MAX_Z > 1e-9 ? Math.abs(z) / MAX_Z : 0;
      const toeY = TOE_R * sideFootUForZ(zNorm);
      const cornerLift =
        CORNER_R * (1 - Math.sqrt(Math.max(0, 1 - nx * nx)));
      const recess =
        0.0009 * Math.pow(across, 1.05) * Math.pow(Math.max(ef, 0.05), 0.5);
      const crease =
        0.0004 * Math.exp(-Math.pow((v - 0.5) * 6.8, 2)) * Math.max(ef, 0.15);
      const cornerTip = smoothstep(0.55, 1.0, Math.abs(nx));
      const mid = 1 - Math.abs(v - 0.5) * 2;
      // Near wings: close z so side-seal corner stays clean (no wing tabs)
      const wingClose = smoothstep(0.78, 0.985, Math.abs(nx));
      z *= 1 - wingClose * (0.5 + 0.48 * mid);
      let y =
        Math.max(toeY, cornerLift * cornerTip * cornerTip) +
        Math.max(0, recess - crease) * (1 - 0.7 * mid);
      if (mid > 0.88 && Math.abs(nx) < 0.15) {
        z *= 1 - ((mid - 0.88) / 0.12) * 0.9;
        y = Math.min(
          y,
          0.00008 + TOE_R * sideFootUForZ(Math.abs(z) / MAX_Z) * 0.55,
        );
      }
      if (c === 0 || c === cols - 1) {
        x = Math.sign(nx || 1) * WING_X * fw0;
        y = 0.00003 + CORNER_R;
        z = 0;
      }
      if (Math.abs(x) > WING_X) x = Math.sign(x) * WING_X;
      capPos[i] = x;
      capPos[i + 1] = y;
      capPos[i + 2] = z;
    }
  }
  for (let r = 0; r < rowsCap; r++) {
    for (const c of [0, cols - 1]) {
      const i = (r * cols + c) * 3;
      const nx = (c / (cols - 1)) * 2 - 1;
      capPos[i] = Math.sign(nx || 1) * WING_X * fw0;
      capPos[i + 1] = 0.00003 + CORNER_R;
      capPos[i + 2] = 0;
    }
  }
  cap.getAttribute("POSITION").setArray(capPos);
  cap
    .getAttribute("NORMAL")
    .setArray(recomputeNormals(capPos, cap.getIndices().getArray(), true));

  // Snap bottom rim of panels to almond + toe (keep hourglass X)
  for (const [prim, side] of [
    [front, 1],
    [back, -1],
  ]) {
    const pos = prim.getAttribute("POSITION").getArray();
    for (let r = 0; r <= 6; r++) {
      const fade = 1 - r / 6;
      const yNorm = r / (rowsPanel - 1);
      const fwR = frontWidthFactor(yNorm);
      for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 3;
        const nx = (c / (cols - 1)) * 2 - 1;
        const ef = eyeFactor(nx);
        const rimX = nx * WING_X * fwR;
        const rimZ = side * MAX_Z * ef;
        const tip = smoothstep(0.8, 1.0, Math.abs(nx));
        const inBadge = side > 0 && c >= 84 && c <= 116;
        const blend =
          r === 0 ? (inBadge ? 0.6 : 1) : fade * tip * (inBadge ? 0 : 0.8);
        if (blend <= 0) continue;
        pos[i] = lerp(pos[i], rimX, blend);
        pos[i + 2] = lerp(pos[i + 2], rimZ, blend);
        if (r === 0) {
          const toeLift = TOE_R * sideFootUForZ(ef);
          const cornerLift =
            CORNER_R * (1 - Math.sqrt(Math.max(0, 1 - nx * nx)));
          pos[i + 1] = 0.00003 + Math.max(toeLift, cornerLift);
        }
        if (c === 0 || c === cols - 1) {
          pos[i] = Math.sign(nx || 1) * WING_X * fwR;
          pos[i + 2] = side * 0.0001;
          if (r === 0) pos[i + 1] = 0.00003 + CORNER_R;
        }
      }
    }
    prim.getAttribute("POSITION").setArray(pos);
    prim
      .getAttribute("NORMAL")
      .setArray(recomputeNormals(pos, prim.getIndices().getArray(), false));
  }

  const fillPos = fill.getAttribute("POSITION").getArray();
  for (let i = 0; i < fillPos.length; i += 3) {
    fillPos[i] = Math.sign(fillPos[i] || 1) * WING_X * 0.82;
    fillPos[i + 1] = CORNER_R + 0.002;
    fillPos[i + 2] = 0;
  }
  fill.getAttribute("POSITION").setArray(fillPos);
  const fillMat = fill.getMaterial();
  if (fillMat) {
    fillMat.setBaseColorFactor([0.12, 0.26, 0.06, 1]);
    fillMat.setAlphaMode("OPAQUE");
  }

  // Monotonic Y on panels near rim
  for (const prim of [front, back]) {
    const pos = prim.getAttribute("POSITION").getArray();
    for (let c = 0; c < cols; c++) {
      for (let r = 1; r <= 16; r++) {
        const i = (r * cols + c) * 3;
        const iPrev = ((r - 1) * cols + c) * 3;
        const minStep = (HEIGHT / (rowsPanel - 1)) * 0.5;
        if (pos[i + 1] < pos[iPrev + 1] + minStep) {
          pos[i + 1] = pos[iPrev + 1] + minStep;
        }
      }
    }
    prim.getAttribute("POSITION").setArray(pos);
    prim
      .getAttribute("NORMAL")
      .setArray(recomputeNormals(pos, prim.getIndices().getArray(), false));
  }

  mesh.addPrimitive(buildSideSeals(buffer, doc));

  // Hard pointed-toe envelope (one pass only — no stacked FINAL mess)
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute("POSITION").getArray();
    const isCap = prim === cap;
    let dirty = false;
    for (let i = 0; i < pos.length; i += 3) {
      const y = pos[i + 1];
      const x = pos[i];
      if (Math.abs(x) > WING_X + 0.001) {
        pos[i] = Math.sign(x) * WING_X;
        dirty = true;
      }
      if (y > TOE_R * 1.05) continue;
      const z = pos[i + 2];
      const zNorm = clamp(Math.abs(z) / (MAX_Z || 1e-6), 0, 1);
      // Raise deep verts onto toe curve
      const minY = TOE_R * sideFootUForZ(zNorm);
      if (y < minY) {
        pos[i + 1] = minY;
        dirty = true;
      }
      const y2 = pos[i + 1];
      const foot = sideFootFactor(clamp(y2 / (TOE_R || 1e-6)));
      const maxAbsZ = MAX_Z * foot;
      if (Math.abs(pos[i + 2]) > maxAbsZ) {
        pos[i + 2] = Math.sign(pos[i + 2] || 1) * maxAbsZ;
        dirty = true;
      }
      if (isCap) {
        const zn = clamp(Math.abs(pos[i + 2]) / (MAX_Z || 1e-6), 0, 1);
        const toeY = TOE_R * sideFootUForZ(zn);
        if (pos[i + 1] < 0.00003 + toeY * 0.35) {
          pos[i + 1] = 0.00003 + toeY * 0.35;
          dirty = true;
        }
      }
    }
    if (dirty) {
      prim.getAttribute("POSITION").setArray(pos);
      const idx = prim.getIndices();
      if (idx) {
        prim
          .getAttribute("NORMAL")
          .setArray(recomputeNormals(pos, idx.getArray(), isCap));
      }
    }
  }

  // Tip columns: wing without flat tab (keep front hourglass width)
  for (const [prim, side] of [
    [front, 1],
    [back, -1],
  ]) {
    const pos = prim.getAttribute("POSITION").getArray();
    for (let r = 0; r <= 8; r++) {
      const yNorm = r / (rowsPanel - 1);
      const fw = frontWidthFactor(yNorm);
      const y = pos[(r * cols + 0) * 3 + 1];
      const footZ =
        y < TOE_R
          ? MAX_Z * sideFootFactor(clamp(y / (TOE_R || 1e-6))) * 0.15
          : 0.00008;
      for (const c of [0, cols - 1]) {
        const i = (r * cols + c) * 3;
        const nx = (c / (cols - 1)) * 2 - 1;
        pos[i] = Math.sign(nx || 1) * WING_X * fw;
        pos[i + 2] = side * footZ;
        if (r === 0) pos[i + 1] = 0.00003 + CORNER_R;
      }
    }
    prim.getAttribute("POSITION").setArray(pos);
  }

  // Elliptical front-bottom envelope: clamp |x| when y < CORNER_R
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute("POSITION").getArray();
    let dirty = false;
    for (let i = 0; i < pos.length; i += 3) {
      const y = pos[i + 1];
      if (y >= CORNER_R) continue;
      const t = clamp(y / (CORNER_R || 1e-6));
      const xMax = WING_X * Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t)));
      if (Math.abs(pos[i]) > xMax + 1e-6) {
        pos[i] = Math.sign(pos[i] || 1) * xMax;
        dirty = true;
      }
    }
    if (dirty) {
      prim.getAttribute("POSITION").setArray(pos);
      const idx = prim.getIndices();
      if (idx) {
        prim
          .getAttribute("NORMAL")
          .setArray(recomputeNormals(pos, idx.getArray(), prim === cap));
      }
    }
  }

  await io.write("public/brand/product-pouch-3d-v165.glb", doc);
  console.log(
    "wrote v165 user-front+side D/H",
    TARGET_DH,
    "W/D",
    (2 * WING_X) / (2 * MAX_Z),
    "aspect",
    (2 * WING_X) / HEIGHT,
    "CORNER_R/H",
    CORNER_R / HEIGHT,
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
