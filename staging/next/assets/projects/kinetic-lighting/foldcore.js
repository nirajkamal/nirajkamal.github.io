// Kinetic lighting cover: the fold pattern as a triangle mesh, and a bar-and-hinge solver that folds it.
// The solver follows the method of Origami Simulator (Ghassaei, Demaine and Gershenfeld, 2018,
// origamisimulator.org): every edge is a stiff bar, every fold is a hinge pulled toward
// (target angle x fold percent), and the flat facets are hinges held near flat. Written here from that
// description; no code is copied from it. Plain module, no dependencies, so it also runs in Node.

const A = Math.PI / 8;            // half-angle of one of the eight pieces
const R = 1;                      // centre to joint end on the rim
const XR = R * Math.cos(A), H = R * Math.sin(A);
const opp = k => (k === 'mt' ? 'vl' : 'mt');

// One half-piece (upper, y > 0) in local coordinates: O=(0,0), B=(XR,0), C=(XR,H).
// The spine is OB, the rim BC, the joint CO. Fold i leaves the spine at P_i and ends at Q_i on the rim or joint.
// Kinds: folds alternate ridge/groove from the centre; every radial line (spine, joint) takes a fold's kind
// on the fold's obtuse side and the other kind on its acute side (H142, H144).
function halfPiece(N, deg) {
  const th = deg * Math.PI / 180;
  const L1 = XR, L2 = XR + H, L3 = XR + H + R;            // boundary length O->B->C->O
  const bp = s => s <= L1 ? [s, 0] : s <= L2 ? [XR, s - L1] : [XR * (1 - (s - L2) / R), H * (1 - (s - L2) / R)];
  const folds = [];
  for (let i = 1; i <= N; i++) {
    const x = XR * i / (N + 1), kind = i % 2 ? 'mt' : 'vl';
    const ts = th > A + 1e-4 ? x * Math.sin(A) / Math.sin(th - A) : Infinity;
    const tr = Math.cos(th) > 1e-6 ? (XR - x) / Math.cos(th) : Infinity;
    const t = Math.min(ts, tr), q = [x + t * Math.cos(th), t * Math.sin(th)];
    const s = ts <= tr ? L2 + R - Math.hypot(q[0], q[1]) : L1 + q[1];   // boundary parameter of Q
    folds.push({ p: [x, 0], q, s, kind, onJoint: ts <= tr });
  }
  // spine segments: obtuse side of each fold keeps its kind
  const acuteOut = th <= Math.PI / 2 + 1e-6;              // the outward spine segment is on the acute side
  const spineKind = m => ((acuteOut ? m + 1 : m) % 2) ? 'mt' : 'vl';
  // joint: inward side of a fold meeting it is acute while th - A < 90 degrees
  const ia = th - A < Math.PI / 2;
  const hits = folds.filter(f => f.onJoint);              // contiguous from i = 1
  const jointKindAt = r => {                              // kind of the joint segment at radius r
    if (!hits.length) return 'seam';
    let k = null;
    for (const f of hits) { const rf = Math.hypot(f.q[0], f.q[1]); if (r < rf) { k = ia ? opp(f.kind) : f.kind; break; } k = ia ? f.kind : opp(f.kind); }
    return k;
  };
  // faces: region j lies between fold j and fold j+1 (fold 0 = O, fold N+1 = B)
  const corners = [{ s: L1, p: [XR, 0] }, { s: L2, p: [XR, H] }];
  const faces = [];
  for (let j = 0; j <= N; j++) {
    const a = j === 0 ? null : folds[j - 1], b = j === N ? null : folds[j];
    const poly = [];
    poly.push(a ? a.p : [0, 0]);
    if (b) poly.push(b.p, b.q); else poly.push([XR, 0]);
    const s0 = b ? b.s : L1, s1 = a ? a.s : L3;            // walk the boundary from b.q to a.q
    for (const c of corners) if (c.s > s0 + 1e-9 && c.s < s1 - 1e-9) poly.push(c.p);
    if (a) poly.push(a.q);
    faces.push(poly);
  }
  return { folds, faces, spineKind, jointKindAt, th };
}

// Build the whole octagon: 8 pieces x 2 mirrored halves, vertices merged, faces fan-triangulated (they are convex).
export function buildPattern(N, deg) {
  const hp = halfPiece(N, deg);
  const verts = [], key = new Map(), tris = [];
  const vid = (x, y) => {
    const k = Math.round(x * 1e5) + ',' + Math.round(y * 1e5);
    if (!key.has(k)) { key.set(k, verts.length); verts.push([x, y]); }
    return key.get(k);
  };
  const lines = [];                                        // creases in world coords: [p, q, kind]
  for (let k = 0; k < 8; k++) {
    const t0 = -Math.PI / 2 + k * Math.PI / 4, c = Math.cos(t0), s = Math.sin(t0);
    for (const sg of [1, -1]) {
      const w = p => [p[0] * c - sg * p[1] * s, p[0] * s + sg * p[1] * c];
      for (const poly of hp.faces) {
        let ids = poly.map(p => vid(...w(p)));
        ids = ids.filter((v, i) => v !== ids[(i + 1) % ids.length]);
        if (sg < 0) ids.reverse();                         // keep every triangle counter-clockwise
        for (let i = 1; i + 1 < ids.length; i++) tris.push([ids[0], ids[i], ids[i + 1]]);
      }
      for (const f of hp.folds) lines.push([w(f.p), w(f.q), f.kind]);
    }
    const w0 = p => [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
    const ax = [0, ...hp.folds.map(f => f.p[0]), XR];
    for (let m = 0; m + 1 < ax.length; m++) lines.push([w0([ax[m], 0]), w0([ax[m + 1], 0]), hp.spineKind(m)]);
    // joint at angle t0 + A, cut at every fold that meets it
    const ja = t0 + A, ju = [Math.cos(ja), Math.sin(ja)];
    const rs = [0, ...hp.folds.filter(f => f.onJoint).map(f => Math.hypot(...f.q)), R];
    for (let m = 0; m + 1 < rs.length; m++) {
      const kind = hp.jointKindAt((rs[m] + rs[m + 1]) / 2);
      lines.push([[ju[0] * rs[m], ju[1] * rs[m]], [ju[0] * rs[m + 1], ju[1] * rs[m + 1]], kind]);
    }
  }
  // classify every mesh edge: crease kind if it lies on a crease line, else facet (triangulation) or rim
  const onLine = (p, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2;
    if (t < -1e-6 || t > 1 + 1e-6) return false;
    return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]) < 1e-6;
  };
  const edges = new Map();                                 // "i,j" -> {i, j, tris: [[t, opposite vertex]]}
  tris.forEach((t, ti) => {
    for (let e = 0; e < 3; e++) {
      const i = t[e], j = t[(e + 1) % 3], o = t[(e + 2) % 3];
      const k = i < j ? i + ',' + j : j + ',' + i;
      if (!edges.has(k)) edges.set(k, { i: Math.min(i, j), j: Math.max(i, j), tris: [] });
      edges.get(k).tris.push([ti, o, i, j]);
    }
  });
  for (const e of edges.values()) {
    e.kind = e.tris.length < 2 ? 'rim' : 'facet';
    const p = verts[e.i], q = verts[e.j];
    for (const [a, b, kind] of lines) if (onLine(p, a, b) && onLine(q, a, b)) { e.kind = kind; break; }
  }
  return { verts, tris, edges: [...edges.values()], lines };
}

// ---------- bar-and-hinge solver ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export class Folder {
  constructor(pat, opt = {}) {
    this.k = Object.assign({ axial: 20, crease: 0.7, facet: 0.7, damping: 0.45, flat: Math.PI }, opt);
    const n = pat.verts.length;
    this.n = n;
    this.x = new Float64Array(3 * n); this.v = new Float64Array(3 * n); this.f = new Float64Array(3 * n);
    pat.verts.forEach((p, i) => { this.x[3 * i] = p[0]; this.x[3 * i + 1] = 0; this.x[3 * i + 2] = p[1]; });
    this.bars = pat.edges.map(e => ({ i: e.i, j: e.j, L0: Math.hypot(pat.verts[e.i][0] - pat.verts[e.j][0], pat.verts[e.i][1] - pat.verts[e.j][1]) }));
    this.hinges = [];
    for (const e of pat.edges) {
      if (e.tris.length !== 2 || e.kind === 'rim') continue;
      // orient: triangle A has edge i->j in its CCW order; its free vertex is p1; triangle B's free vertex is p2
      const [ta, tb] = e.tris[0][2] === e.i ? [e.tris[0], e.tris[1]] : [e.tris[1], e.tris[0]];
      const L0 = Math.hypot(pat.verts[e.i][0] - pat.verts[e.j][0], pat.verts[e.i][1] - pat.verts[e.j][1]);
      const sign = e.kind === 'mt' ? -1 : e.kind === 'vl' ? 1 : 0;
      const stiff = (sign ? this.k.crease : this.k.facet) * L0;
      this.hinges.push({ p1: ta[1], p2: tb[1], p3: e.i, p4: e.j, sign, stiff });
    }
    for (const b of this.bars) { b.k = this.k.axial / b.L0; b.c = 2 * this.k.damping * Math.sqrt(b.k); }
    const minL = Math.min(...this.bars.map(b => b.L0));
    const kmax = this.k.axial / minL;
    this.dt = 0.9 / (2 * Math.PI * Math.sqrt(kmax));        // per Origami Simulator's stability bound (unit masses)
    this.percent = 0;
  }
  // dihedral of hinge h (0 when flat; positive = valley, the paper rising on both sides toward +y)
  angle(h) {
    const X = this.x, P = i => [X[3 * i], X[3 * i + 1], X[3 * i + 2]];
    const x1 = P(h.p1), x2 = P(h.p2), x3 = P(h.p3), x4 = P(h.p4);
    const e = sub(x4, x3), n1 = cross(sub(x4, x3), sub(x1, x3)), n2 = cross(sub(x2, x3), sub(x4, x3));
    const el = Math.hypot(...e), c1 = cross(n1, n2);
    return Math.atan2(dot(c1, e) / el, dot(n1, n2));
  }
  forces() {
    const X = this.x, F = this.f, V = this.v; F.fill(0);
    for (const b of this.bars) {
      const i = 3 * b.i, j = 3 * b.j;
      const dx = X[j] - X[i], dy = X[j + 1] - X[i + 1], dz = X[j + 2] - X[i + 2];
      const L = Math.sqrt(dx * dx + dy * dy + dz * dz), mag = b.k * (L - b.L0) / L, c = b.c;
      const fx = mag * dx + c * (V[j] - V[i]), fy = mag * dy + c * (V[j + 1] - V[i + 1]), fz = mag * dz + c * (V[j + 2] - V[i + 2]);
      F[i] += fx; F[i + 1] += fy; F[i + 2] += fz; F[j] -= fx; F[j + 1] -= fy; F[j + 2] -= fz;
    }
    const tgt = this.k.flat * this.percent;
    for (const h of this.hinges) {
      const i1 = 3 * h.p1, i2 = 3 * h.p2, i3 = 3 * h.p3, i4 = 3 * h.p4;
      const ex = X[i4] - X[i3], ey = X[i4 + 1] - X[i3 + 1], ez = X[i4 + 2] - X[i3 + 2];
      const ux = X[i1] - X[i3], uy = X[i1 + 1] - X[i3 + 1], uz = X[i1 + 2] - X[i3 + 2];   // x1 - x3
      const wx = X[i2] - X[i3], wy = X[i2 + 1] - X[i3 + 1], wz = X[i2 + 2] - X[i3 + 2];   // x2 - x3
      const el = Math.sqrt(ex * ex + ey * ey + ez * ez);
      // n1 = e x (x1 - x3), n2 = (x2 - x3) x e
      const n1x = ey * uz - ez * uy, n1y = ez * ux - ex * uz, n1z = ex * uy - ey * ux;
      const n2x = wy * ez - wz * ey, n2y = wz * ex - wx * ez, n2z = wx * ey - wy * ex;
      const a1 = n1x * n1x + n1y * n1y + n1z * n1z, a2 = n2x * n2x + n2y * n2y + n2z * n2z;
      if (a1 < 1e-14 || a2 < 1e-14) continue;
      const cx = n1y * n2z - n1z * n2y, cy = n1z * n2x - n1x * n2z, cz = n1x * n2y - n1y * n2x;
      const th = Math.atan2((cx * ex + cy * ey + cz * ez) / el, n1x * n2x + n1y * n2y + n1z * n2z);
      const tau = -h.stiff * (th - h.sign * tgt);
      // gradient of the dihedral (after Bridson et al. 2003); checked against finite differences
      const s1 = (ux * ex + uy * ey + uz * ez) / el, s2 = (wx * ex + wy * ey + wz * ez) / el;  // projections from x3
      const t1 = s1 - el, t2 = s2 - el;                                                      // projections from x4
      const k1 = tau / a1, k2 = tau / a2;
      F[i1] -= k1 * el * n1x; F[i1 + 1] -= k1 * el * n1y; F[i1 + 2] -= k1 * el * n1z;
      F[i2] -= k2 * el * n2x; F[i2 + 1] -= k2 * el * n2y; F[i2 + 2] -= k2 * el * n2z;
      F[i3] -= t1 * k1 * n1x + t2 * k2 * n2x; F[i3 + 1] -= t1 * k1 * n1y + t2 * k2 * n2y; F[i3 + 2] -= t1 * k1 * n1z + t2 * k2 * n2z;
      F[i4] += s1 * k1 * n1x + s2 * k2 * n2x; F[i4 + 1] += s1 * k1 * n1y + s2 * k2 * n2y; F[i4 + 2] += s1 * k1 * n1z + s2 * k2 * n2z;
    }
  }
  step(n = 1) {
    const X = this.x, V = this.v, F = this.f, dt = this.dt;
    for (let s = 0; s < n; s++) {
      this.forces();
      for (let i = 0; i < 3 * this.n; i++) { V[i] += F[i] * dt; X[i] += V[i] * dt; }
    }
  }
  // largest bar strain, for the readout and the tests
  strain() { let m = 0; const X = this.x; for (const b of this.bars) { const i = 3 * b.i, j = 3 * b.j; m = Math.max(m, Math.abs(Math.hypot(X[j] - X[i], X[j + 1] - X[i + 1], X[j + 2] - X[i + 2]) / b.L0 - 1)); } return m; }
}
