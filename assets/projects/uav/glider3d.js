// The Skysparks glider (Techkriti 2018) in 3D, at true scale in centimetres, traced off Niraj's plan
// (skysparks-plan.jpg: 154 cm span, 102 cm long, 20 cm root chord, 38 x 13 cm tailplane) and, for the fin and
// the side profile, off his flat patterns (plan-sheet-1.png, plan-sheet-2.png). Every shape below was measured
// on the plan at 8.545 px/cm across the span and 8.34 px/cm along the length.
// Estimated, because no source gives them: the fin and winglet heights, the fuselage depth, the size of the
// central fin and the dropper, the dropper's position (centre of mass), the motor size. The wing is flat
// because the plan shows no dihedral.
// Axes: x = span (aircraft left is +x), y = up, z = forward. The nose is at z = 0, so "a" (distance behind
// the nose) is -z. The wing chord line sits Y0 above the top of the fuselage.
import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const fig = document.getElementById('glider');
const host = document.getElementById('g3d');

// ---------- plan geometry (cm) ----------
const Y0 = 0.55;
const BRK = 38.4, TIP = 77;                                   // panel break and tip, from the centreline
const le = s => s <= BRK ? 15.71 + 0.36 * s / BRK : 16.07 + 2.99 * (s - BRK) / 38.6;
const te = s => { if (s <= BRK) return 35.73 - 0.60 * s / BRK; const t = s - BRK; return 35.13 - 0.012 * t - 0.00124 * t * t; };
const flapH = s => 33.29 - 0.0168 * s;                       // flap hinge line, s 7.72 to 34.06
const ailH = s => 31.77 - 0.0385 * (s - 42);                 // aileron hinge line, s 42.0 to 63.55
const spar1 = s => s <= BRK ? 20.68 : 20.86 + 2.04 * (s - BRK) / 38.6;
const spar2 = s => s <= BRK ? 25.42 : 25.42 + 0.72 * (s - BRK) / 38.6;
const GAP = 0.16;                                             // hinge gap

function af(x) { // NACA 4411: [camber, half thickness] at chord fraction x
  const m = 0.04, p = 0.4, t = 0.11;
  const yt = 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4);
  const yc = x < p ? m / (p * p) * (2 * p * x - x * x) : m / ((1 - p) ** 2) * (1 - 2 * p + 2 * p * x - x * x);
  return [yc, yt];
}
const chord = s => te(s) - le(s);
const uOf = (s, a) => (a - le(s)) / chord(s);
function wp(s, u, up, sg, lift = 0) { // a point on the wing surface
  const c = chord(s), [yc, yt] = af(u);
  return [sg * s, Y0 + (up ? yc + yt : yc - yt) * c + (up ? lift : -lift), -(le(s) + u * c)];
}

// fuselage: plan width, pattern-strip taper, depth estimated
const ss = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
function fsec(a) {
  let w = a <= 37.4 ? 2.52 + (1.99 - 2.52) * ss(31, 37.4, a) : 1.99 - 0.02216 * (a - 37.4);
  const bot = a <= 37.4 ? -6 + 2.02 * ss(25, 37.4, a) : -2 * w;
  let yc = bot / 2, h = -bot / 2;
  const k = a < 1.4 ? 0.84 + 0.16 * Math.sqrt(1 - (1 - a / 1.4) ** 2) : 1;
  return { w: w * k, yc, h: h * k, n: 4.2 - 1.2 * ss(30, 42, a) };
}
const fpt = (a, th, lift = 0) => {
  const f = fsec(a), c = Math.cos(th), s = Math.sin(th), e = 2 / f.n;
  return [(f.w + lift) * Math.sign(c) * Math.abs(c) ** e, f.yc + (f.h + lift) * Math.sign(s) * Math.abs(s) ** e, -a];
};
const ftop = (a, x, lift = 0) => { const f = fsec(a); return [x, f.yc + f.h * Math.pow(Math.max(0, 1 - Math.abs(x / f.w) ** f.n), 1 / f.n) + lift, -a]; };

// tailplane outline (s, a), from the plan
const TP_LE = [[0, 90.29], [1.5, 90.53], [3.7, 90.89], [5.6, 91.13], [7.5, 91.49], [9.4, 91.85], [11.2, 92.33], [13.1, 92.93], [14.5, 93.5], [15.9, 94.36], [16.85, 95.14], [17.8, 96.22], [18.4, 97.6], [18.72, 99.64]];
const TP_TE = [[18.72, 99.64], [18.45, 100.55], [17.8, 101.1], [16.85, 101.56], [15.9, 101.92], [14.0, 102.4], [12.2, 102.76], [10.3, 103.0], [8.4, 103.24], [6.6, 103.36], [4.7, 103.48], [2.57, 103.6]];
const HINGE = 99.64, NOTCH = [[2.57, 103.6], [1.4, 100.72]];
// fin outline from the pattern (plan-sheet-2), front at a = 90.29, 15.2 cm long, scaled by length
const FIN = [[790, 470], [780, 380], [755, 320], [715, 255], [665, 195], [610, 145], [550, 105], [480, 68], [420, 45], [360, 38], [300, 45], [240, 70], [190, 110], [140, 165], [105, 228], [55, 380], [133, 428], [65, 545], [200, 562], [350, 575], [480, 582], [580, 583], [650, 578], [700, 570], [745, 555], [775, 520]];
const FIN_K = 0.02068, FIN_LINE = [[105, 228], [618, 420], [580, 583]];
const finPt = ([x, y]) => [(790 - x) * FIN_K, (583 - y) * FIN_K];   // [cm behind fin front, cm above base]

// a welded copy with smooth normals, so the outline shell around a part has no cracks at its creases
function hullGeo(g) {
  const p = g.attributes.position, src = g.index ? g.index.array : null, n = src ? src.length : p.count;
  const map = new Map(), pos = [], idx = [];
  for (let i = 0; i < n; i++) {
    const j = src ? src[i] : i, x = p.getX(j), y = p.getY(j), z = p.getZ(j);
    const k = Math.round(x * 100) + ',' + Math.round(y * 100) + ',' + Math.round(z * 100);
    let v = map.get(k); if (v === undefined) { v = pos.length / 3; pos.push(x, y, z); map.set(k, v); }
    idx.push(v);
  }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); h.setIndex(idx); h.computeVertexNormals(); return h;
}

// ---------- a small mesh builder with outward-facing triangles ----------
class Geo {
  constructor() { this.p = []; this.ix = []; }
  v(q) { this.p.push(q[0], q[1], q[2]); return this.p.length / 3 - 1; }
  tri(a, b, c, hint) {
    const P = this.p, A = [P[3 * a], P[3 * a + 1], P[3 * a + 2]], B = [P[3 * b], P[3 * b + 1], P[3 * b + 2]], C = [P[3 * c], P[3 * c + 1], P[3 * c + 2]];
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const ctr = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, (A[2] + B[2] + C[2]) / 3];
    const h = typeof hint === 'function' ? hint(ctr) : hint;
    if (n[0] * h[0] + n[1] * h[1] + n[2] * h[2] < 0) this.ix.push(a, c, b); else this.ix.push(a, b, c);
  }
  grid(rows, hint) {
    const n = rows[0].length, base = this.p.length / 3;
    rows.forEach(r => r.forEach(q => this.v(q)));
    for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < n - 1; i++) {
      const a = base + k * n + i, b = a + 1, c = a + n, d = c + 1;
      this.tri(a, c, b, hint); this.tri(b, c, d, hint);
    }
  }
  poly(pts, hint, to2) {
    const base = this.p.length / 3; pts.forEach(q => this.v(q));
    THREE.ShapeUtils.triangulateShape(pts.map(q => new THREE.Vector2(...to2(q))), []).forEach(([a, b, c]) => this.tri(base + a, base + b, base + c, hint));
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setIndex(this.ix); g.computeVertexNormals(); return g;
  }
}

function init() {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
  if (!renderer.getContext()) return;
  fig.classList.add('is-3d');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);
  host.tabIndex = 0;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scene = new THREE.Scene();
  const persp = new THREE.PerspectiveCamera(24, 16 / 9, 5, 3000);
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 3000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc4c4bd, 1.6), new THREE.AmbientLight(0xffffff, 1.0));
  const key = new THREE.DirectionalLight(0xffffff, 1.0); key.position.set(-50, 140, 90); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.55); fill.position.set(150, 20, 30); scene.add(fill);
  const back = new THREE.DirectionalLight(0xffffff, 0.3); back.position.set(-120, 10, -100); scene.add(back);

  // materials: white foam with a drawn outline, the module pastels and one accent
  const mat = (color, extra = {}) => new THREE.MeshLambertMaterial(Object.assign({ color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }, extra));
  const foam = mat(0xf4f3ef), cut = mat(0xe2e1dc), hatchM = mat(0xe6e5e0, { polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const tape = mat(0xf0883a, { polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const pink = mat(0xfca8a8), peri = mat(0xa8b4f0), periD = mat(0x8f9de6), ink = mat(0x3a3a38), grey = mat(0xc9c9c4), cube = mat(0xd9d9d4);
  const band = mat(0x2b62c8);
  const outlineU = { uW: { value: 0.002 }, uOrtho: { value: 0 } };
  const outline = new THREE.ShaderMaterial({
    uniforms: outlineU, side: THREE.BackSide,
    clipping: true,
    vertexShader: '#include <clipping_planes_pars_vertex>\nuniform float uW; uniform float uOrtho;\nvoid main(){ vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); mvPosition.xyz += n * uW * (uOrtho > 0.5 ? 1.0 : -mvPosition.z); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}',
    fragmentShader: '#include <clipping_planes_pars_fragment>\nvoid main(){\n#include <clipping_planes_fragment>\ngl_FragColor = vec4(0.17, 0.17, 0.16, 1.0); }',
  });
  const lineM = new THREE.LineBasicMaterial({ color: 0x2c2c2a });
  const lineSoft = new THREE.LineBasicMaterial({ color: 0x6d6d68 });

  const plane = new THREE.Group(); scene.add(plane);
  const mods = {};
  function mod(name, out) { const g = new THREE.Group(); g.userData = { out, segs: [], soft: [] }; mods[name] = g; plane.add(g); return g; }
  function mesh(g, geo, m, line = true, parent) {
    const o = new THREE.Mesh(geo, m); (parent || g).add(o);
    if (line) { if (!geo.userData.hull) geo.userData.hull = hullGeo(geo); o.add(new THREE.Mesh(geo.userData.hull, outline)); }
    return o;
  }
  const pl = (g, pts, soft) => (soft ? g.userData.soft : g.userData.segs).push(pts); // polyline drawn on a part
  function finishLines(g) {
    [[g.userData.segs, lineM], [g.userData.soft, lineSoft]].forEach(([list, m]) => {
      const arr = [];
      list.forEach(p => { for (let i = 0; i < p.length - 1; i++) arr.push(...p[i], ...p[i + 1]); });
      if (!arr.length) return;
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
      g.add(new THREE.LineSegments(geo, m));
    });
  }
  const range = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));

  // ---------- wing ----------
  const wing = mod('wing', [0, 16, 0]);
  const wingG = new Geo(), csG = new Geo(), tapeG = new Geo();
  const dist = (a0, b1) => t => a0 && b1 ? (1 - Math.cos(Math.PI * t)) / 2 : a0 ? 1 - Math.cos(Math.PI * t / 2) : t; // chord spacing
  function piece(G, sg, s0, s1, ua, ub, nu) {
    const ns = Math.max(2, Math.ceil((s1 - s0) / 2.2));
    const sp = dist(ua(s0) === 0, ub(s0) === 1);
    const U = (s, t) => ua(s) + (ub(s) - ua(s)) * sp(t);
    const rows = up => range(ns, t => { const s = s0 + (s1 - s0) * t; return range(nu, q => wp(s, U(s, q), up, sg)); });
    G.grid(rows(true), [0, 1, 0]); G.grid(rows(false), [0, -1, 0]);
    const face = (f, h) => G.grid(range(ns, t => { const s = s0 + (s1 - s0) * t, u = f(s); return [wp(s, u, true, sg), wp(s, u, false, sg)]; }), h);
    if (ua(s0) > 0) face(ua, [0, 0, 1]);
    if (ub(s0) < 1) face(ub, [0, 0, -1]);
  }
  function cap(G, sg, s, u0, u1, hx) {
    const n = 18, sp = dist(u0 === 0, u1 === 1);
    const up = range(n, t => wp(s, u0 + (u1 - u0) * sp(t), true, sg)).reverse();
    const lo = range(n, t => wp(s, u0 + (u1 - u0) * sp(t), false, sg)).slice(1, u1 === 1 ? n : n + 1);
    G.poly(up.concat(lo), [hx, 0, 0], q => [q[2], q[1]]);
  }
  const zero = () => 0, one = () => 1;
  const hingeU = (H, g) => s => uOf(s, H(s)) + g / chord(s);
  [1, -1].forEach(sg => {
    // the wing body, cut back to the hinge line where the flaps and ailerons are
    piece(wingG, sg, 0, 7.72, zero, one, 34);
    piece(wingG, sg, 7.72, 34.06, zero, hingeU(flapH, 0), 30);
    piece(wingG, sg, 34.06, BRK, zero, one, 34);
    piece(wingG, sg, BRK, 42.0, zero, one, 34);
    piece(wingG, sg, 42.0, 63.55, zero, hingeU(ailH, 0), 30);
    piece(wingG, sg, 63.55, TIP, zero, one, 34);
    [[7.72, flapH, sg], [34.06, flapH, -sg], [42.0, ailH, sg], [63.55, ailH, -sg]].forEach(([s, H, hx]) => cap(wingG, sg, s, uOf(s, H(s)), 1, hx));
    cap(wingG, sg, TIP, 0, 1, sg);
    // flaps and ailerons, separate surfaces behind a hinge gap
    [[7.72, 34.06, flapH], [42.0, 63.55, ailH]].forEach(([s0, s1, H]) => {
      const a = s0 + GAP, b = s1 - GAP;
      piece(csG, sg, a, b, hingeU(H, GAP), one, 8);
      cap(csG, sg, a, uOf(a, H(a)) + GAP / chord(a), 1, -sg); cap(csG, sg, b, uOf(b, H(b)) + GAP / chord(b), 1, sg);
      // drawn hinge line and side lines, as on the plan
      pl(wing, range(16, t => { const s = s0 + (s1 - s0) * t; return wp(s, uOf(s, H(s)), true, sg, 0.02); }));
      pl(wing, range(16, t => { const s = s0 + (s1 - s0) * t; return wp(s, uOf(s, H(s)), false, sg, 0.02); }), true);
      [s0, s1].forEach(e => pl(wing, range(6, t => wp(e, uOf(e, H(e)) + (1 - uOf(e, H(e))) * t, true, sg, 0.02))));
    });
    // orange tape along the leading edge
    piece(tapeG, sg, 0, TIP, zero, () => 0.05, 8);
    // spar lines and the panel break, drawn on the upper surface
    [spar1, spar2].forEach(f => pl(wing, range(40, t => { const s = TIP * t; return wp(s, uOf(s, f(s)), true, sg, 0.02); })));
    pl(wing, range(40, t => wp(BRK, (1 - Math.cos(Math.PI * t)) / 2, true, sg, 0.02)));
    pl(wing, range(40, t => wp(BRK, (1 - Math.cos(Math.PI * t)) / 2, false, sg, 0.02)), true);
  });
  mesh(wing, wingG.build(), foam); mesh(wing, csG.build(), foam); mesh(wing, tapeG.build(), tape, false);

  // winglets: plates canted outward at the tips (the plan shows them as thin curved slivers); height estimated
  const wl = new THREE.Shape();
  const tc = chord(TIP);
  wl.moveTo(0, 0); wl.quadraticCurveTo(3.6, 3.2, 6.6, 7.9); wl.quadraticCurveTo(8.0, 9.5, 10.1, 9.4);
  wl.quadraticCurveTo(12.3, 9.1, 12.9, 6.6); wl.quadraticCurveTo(tc, 2.6, tc, 0); wl.lineTo(0, 0);
  const wlGeo = new THREE.ExtrudeGeometry(wl, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 2, curveSegments: 14 });
  wlGeo.translate(0, 0, -0.25);
  [1, -1].forEach(sg => {
    const g = new THREE.Group(); g.position.set(sg * (TIP + 0.25), Y0 - 0.35, -le(TIP)); g.rotation.z = -sg * 0.17;
    const m = mesh(wing, wlGeo, foam, true, g); m.rotation.y = Math.PI / 2;
    wing.add(g);
  });

  // section A-A at the root, just outboard of the fuselage: accent blue, with chord line and mean camber line
  const SA = 3.6, accent = 0x2b62c8;
  const secPts = [...range(60, t => wp(SA, (1 - Math.cos(Math.PI * t)) / 2, true, 1, 0.01)).reverse(), ...range(60, t => wp(SA, (1 - Math.cos(Math.PI * t)) / 2, false, 1, 0.01)).slice(1, 60)];
  const section = new THREE.Group(); wing.add(section);
  const secShape = new THREE.Shape(secPts.map(q => new THREE.Vector2(q[2], q[1])));
  const secFill = new THREE.Mesh(new THREE.ShapeGeometry(secShape), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.22, depthTest: false, side: THREE.DoubleSide }));
  secFill.rotation.y = -Math.PI / 2; secFill.position.x = SA + 0.02; section.add(secFill);
  const onTop = (geo, m) => { const o = new THREE.Line(geo, m); o.renderOrder = 11; section.add(o); return o; };
  const secLine = (pts, dashed, w) => {
    const geo = new THREE.BufferGeometry().setFromPoints(pts.map(q => new THREE.Vector3(SA + 0.05, q[1], q[2])));
    const m = dashed ? new THREE.LineDashedMaterial({ color: accent, dashSize: 0.55, gapSize: 0.35, depthTest: false, transparent: true }) : new THREE.LineBasicMaterial({ color: accent, depthTest: false, transparent: true, opacity: w });
    const o = onTop(geo, m); if (dashed) o.computeLineDistances(); return o;
  };
  secLine([...secPts, secPts[0]], false, 1);
  secLine([wp(SA, 0, true, 1), wp(SA, 1, true, 1)].map((q, i) => [q[0], Y0, -(le(SA) + i * chord(SA))]), false, 0.75);   // chord line
  secLine(range(40, t => { const u = (1 - Math.cos(Math.PI * t)) / 2; return [0, Y0 + af(u)[0] * chord(SA), -(le(SA) + u * chord(SA))]; }), true);  // mean camber line
  secLine([[0, Y0, -(le(SA) + 0.4 * chord(SA))], [0, Y0 + 0.04 * chord(SA), -(le(SA) + 0.4 * chord(SA))]], false, 1);  // max camber at 40%
  secFill.renderOrder = 10;

  // ---------- fuselage: nose pod with hatch, tapering boom ----------
  const ringN = 44;
  const ring = (a, lift) => range(ringN, t => fpt(a, Math.PI * 2 * t, lift));
  const fusHint = c => { const f = fsec(-c[2]); return [c[0], c[1] - f.yc, 0]; };
  const loftF = (G, as) => G.grid(as.map(a => ring(a)), fusHint);
  const fcap = (G, a, hz) => G.poly(ring(a).slice(0, ringN), [0, 0, hz], q => [q[0], q[1]]);
  const front = mod('front', [0, 0, 20]), body = mod('fuselage', [0, 0, 0]);
  const FRONT_A = 7.91, END_A = 97;
  const fA = [0, 0.05, 0.15, 0.3, 0.5, 0.75, 1.0, 1.4, 2, 3, 4, 5, 6, 7, FRONT_A];
  const bA = [FRONT_A]; for (let a = 9; a < END_A; a += a < 45 ? 1.5 : 3) bA.push(a); bA.push(END_A);
  const fG = new Geo(); loftF(fG, fA); fcap(fG, FRONT_A, -1);
  const fCap = new Geo(); fcap(fCap, 0, 1);
  mesh(front, fG.build(), foam); mesh(front, fCap.build(), grey);
  const bG = new Geo(); loftF(bG, bA); fcap(bG, FRONT_A, 1); fcap(bG, END_A, -1);
  mesh(body, bG.build(), foam);
  pl(body, ring(FRONT_A, 0.02));                                        // the joint between the front module and the fuselage
  pl(front, ring(0.84, 0.02), true);                                    // firewall line from the plan
  // hatch on the pod, 4.0 cm wide from 7.9 cm behind the nose to the wing
  const hG = new Geo();
  hG.grid(range(10, t => { const a = FRONT_A + 0.15 + (15.55 - FRONT_A - 0.15) * t; return range(8, q => ftop(a, -1.99 + 3.98 * q, 0.015)); }), [0, 1, 0]);
  mesh(body, hG.build(), hatchM, false);
  pl(body, [...range(8, q => ftop(FRONT_A + 0.15, -1.99 + 3.98 * q, 0.03)), ...range(8, t => ftop(FRONT_A + 0.15 + (15.55 - FRONT_A - 0.15) * t, 1.99, 0.03)), ...range(8, q => ftop(15.55, 1.99 - 3.98 * q, 0.03)), ...range(8, t => ftop(15.55 - (15.55 - FRONT_A - 0.15) * t, -1.99, 0.03))]);

  // motor (Emax CF2822 at the nose; can size estimated) and the 10 x 4.5 in two-blade propeller
  const AXY = -3;
  const can = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.4, 2.2, 28), ink); can.rotation.x = Math.PI / 2; can.position.set(0, AXY, 1.1); front.add(can);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.55, 1.4, 20), grey); cone.rotation.x = Math.PI / 2; cone.position.set(0, AXY, 2.9); front.add(cone);
  const prop = new THREE.Group(); prop.position.set(0, AXY, 2.85); prop.rotation.z = 0.32; front.add(prop);
  const pG = new Geo(), R = 12.7, pitch = 11.43;
  [1, -1].forEach(dir => {
    const rows = range(22, t => {
      const r = 0.7 + (R - 0.7) * t;
      let c = r <= 4.5 ? 1.1 + 1.1 * (r - 0.7) / 3.8 : 2.2 - 1.25 * (r - 4.5) / 7.2;
      if (r > 11.4) c *= Math.sqrt(Math.max(0.02, 1 - ((r - 11.4) / 1.3) ** 2));
      const b = Math.atan(pitch / (2 * Math.PI * r)), cb = Math.cos(b), sb = Math.sin(b);
      return range(16, q => {
        const th = Math.PI * 2 * q, xi = c * (0.15 + 0.5 * Math.cos(th)), eta = 0.06 * c * Math.sin(th) * (Math.sin(th) > 0 ? 1.4 : 0.6);
        const T = xi * cb - eta * sb, Ax = xi * sb + eta * cb;           // tangential and axial
        return [dir * T, dir * r, Ax];
      });
    });
    pG.grid(rows, c => [c[0], 0, c[2]]);
  });
  mesh(front, pG.build(), ink);

  // ---------- tail: tailplane with elevator, fin from the pattern, elevator horn ----------
  const tail = mod('tail', [0, 8, -16]);
  const mir = pts => pts.map(([s, a]) => [-s, a]).reverse();
  const shp = pts => new THREE.Shape(pts.map(([s, a]) => new THREE.Vector2(s, -a)));
  const leCurve = new THREE.SplineCurve([...mir(TP_LE), ...TP_LE.slice(1)].map(([s, a]) => new THREE.Vector2(s, a))).getPoints(90).map(v => [v.x, v.y]);
  const stab = [...leCurve, [18.72, HINGE - GAP / 2], [-18.72, HINGE - GAP / 2]];
  const teR = new THREE.SplineCurve(TP_TE.map(([s, a]) => new THREE.Vector2(s, a))).getPoints(40).map(v => [v.x, v.y]);
  const elev = [[18.72, HINGE + GAP / 2], ...teR.slice(1), NOTCH[1], [-NOTCH[1][0], NOTCH[1][1]], ...mir(teR).slice(0, -1), [-18.72, HINGE + GAP / 2]];
  const plate = (pts, m) => {
    const g = new THREE.ExtrudeGeometry(shp(pts), { depth: 0.5, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2, curveSegments: 4 });
    const o = mesh(tail, g, m); o.rotation.x = Math.PI / 2; o.position.y = 0.5; return o;
  };
  plate(stab, foam); plate(elev, foam);
  const finShape = (k, base) => FIN.map(finPt).map(([u, h]) => [u, h * k + base(u)]);
  const finMesh = (pts, a0, m, g, z0) => {
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([u, h]) => new THREE.Vector2(-(a0 + u), h))), { depth: 0.47, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2, curveSegments: 4 });
    const o = mesh(g, geo, m); o.rotation.y = -Math.PI / 2; o.position.set(0.235, z0, 0); return o;
  };
  finMesh(finShape(1, () => 0), 90.29, foam, tail, 0.56);
  FIN_LINE.map(finPt).forEach((q, i, arr) => { if (i) [1, -1].forEach(sd => pl(tail, [arr[i - 1], q].map(([u, h]) => [sd * 0.3, h + 0.56, -(90.29 + u)]))); });
  // elevator horn on the left elevator, where the plan draws it
  const hornS = new THREE.Shape([new THREE.Vector2(-100.6, 0), new THREE.Vector2(-103.2, 0), new THREE.Vector2(-102.7, 1.6), new THREE.Vector2(-101.9, 1.6)]);
  const horn = new THREE.Mesh(new THREE.ExtrudeGeometry(hornS, { depth: 0.15, bevelEnabled: false }), grey); horn.rotation.y = -Math.PI / 2; horn.position.set(2.8, 0.55, 0); tail.add(horn);

  // ---------- removable modules ----------
  // central vertical stabiliser on the wing centre: the plan gives its length (about the root chord); height estimated
  const cfin = mod('cfin', [0, 34, 0]);
  const cfL = 36.2 - 15.59, cfK = cfL / 15.2;
  const upperAt = a => { const u = uOf(0, a); return u <= 0 || u >= 1 ? Y0 : Y0 + (af(u)[0] + af(u)[1]) * chord(0); };
  finMesh(FIN.map(finPt).map(([u, h]) => [u * cfK, h * 0.8 + upperAt(15.59 + u * cfK) - 0.05]), 15.59, pink, cfin, 0);

  // payload dropper: fixed upside down below the fuselage at the centre of mass (position and sizes estimated)
  const drop = mod('dropper', [0, -16, 0]);
  const DA = 22.5, DY = -6;
  const hs = new THREE.Shape([new THREE.Vector2(-3.4, 0), new THREE.Vector2(3.4, 0), new THREE.Vector2(3.4, -0.7), new THREE.Vector2(2.6, -1.5), new THREE.Vector2(-2.6, -1.5), new THREE.Vector2(-3.4, -0.7)]);
  const hGeo = new THREE.ExtrudeGeometry(hs, { depth: 8, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 });
  const housing = mesh(drop, hGeo, peri); housing.position.set(0, DY, -(DA + 4));
  const holder = mesh(drop, new THREE.BoxGeometry(4.8, 0.5, 4.8), periD); holder.position.set(0, DY - 1.75, -DA);
  const box = mesh(drop, new THREE.BoxGeometry(4, 4, 4), cube); box.position.set(0, DY - 4, -DA);
  [-0.9, 0.9].forEach(dx => {
    const path = new THREE.CatmullRomCurve3([[2.6, -1.6, 0], [2.15, -6.15, 0], [0, -6.25, 0], [-2.15, -6.15, 0], [-2.6, -1.6, 0]].map(([x, y]) => new THREE.Vector3(x, DY + y, -DA + dx)));
    drop.add(new THREE.Mesh(new THREE.TubeGeometry(path, 40, 0.09, 6, false), band));
  });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 6.5, 8), ink); rod.rotation.x = Math.PI / 2; rod.position.set(2.75, DY - 1.4, -DA); drop.add(rod);
  const hornD = mesh(drop, new THREE.BoxGeometry(0.2, 1.6, 0.8), grey); hornD.position.set(3.5, DY - 1.2, -DA - 3.2);

  Object.values(mods).forEach(finishLines);

  // ---------- points used to frame the views ----------
  plane.updateMatrixWorld(true);
  Object.values(mods).forEach(g => {
    const pts = [];
    g.traverse(o => {
      if (!o.isMesh || o.material === outline || !o.geometry.attributes.position) return;
      const p = o.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 220)), v = new THREE.Vector3();
      for (let i = 0; i < p.count; i += step) pts.push(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).clone());
    });
    g.userData.pts = pts;
  });
  const secWorld = secPts.map(q => new THREE.Vector3(...q));

  // ---------- views ----------
  const UP = new THREE.Vector3(0, 1, 0);
  const VIEWS = {
    q: { yaw: 0.78, pitch: 0.44, ortho: false, m: 1.02 },
    side: { yaw: Math.PI / 2, pitch: 0.0001, ortho: true, m: 1.06 },
    top: { yaw: Math.PI, pitch: Math.PI / 2 - 0.0008, ortho: true, m: 1.04 },
    section: { yaw: Math.PI / 2, pitch: 0.0001, ortho: true, m: () => host.clientWidth < 520 ? 1.18 : 1.45, sec: true },
  };
  const st = { fin: false, dropper: false, apart: false, view: 'q', yaw: VIEWS.q.yaw, pitch: VIEWS.q.pitch, D: 300, size: 50, target: new THREE.Vector3(), ex: 0, ortho: false, clip: false };
  const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), SA + 0.1), clipFar = new THREE.Plane(new THREE.Vector3(1, 0, 0), 30);

  function basis(yaw, pitch) {
    const d = new THREE.Vector3(Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw));
    const f = d.clone().negate(), r = new THREE.Vector3().crossVectors(f, UP).normalize(), u = new THREE.Vector3().crossVectors(r, f);
    return { d, f, r, u };
  }
  function framePts(sec, ex, fin, dropper) {
    if (sec) return secWorld.map(p => p.clone().add(new THREE.Vector3(...mods.wing.userData.out).multiplyScalar(ex)));
    const out = [];
    Object.entries(mods).forEach(([n, g]) => {
      if ((n === 'cfin' && !fin) || (n === 'dropper' && !dropper)) return;
      const o = new THREE.Vector3(...g.userData.out).multiplyScalar(ex);
      g.userData.pts.forEach(p => out.push(p.clone().add(o)));
    });
    return out;
  }
  function size() { const w = host.clientWidth || 600, h = host.clientHeight || w * 9 / 16; return [w, h]; }
  function fit(yaw, pitch, isOrtho, m, pts) {
    const [w, h] = size(), asp = w / h, { f, r, u } = basis(yaw, pitch);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
    pts.forEach(p => { const x = p.dot(r), y = p.dot(u), z = p.dot(f); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
    const target = r.clone().multiplyScalar((x0 + x1) / 2).add(u.clone().multiplyScalar((y0 + y1) / 2)).add(f.clone().multiplyScalar((z0 + z1) / 2));
    if (isOrtho) return { yaw, pitch, target, size: Math.max((y1 - y0) / 2, (x1 - x0) / 2 / asp) * m, D: 900 };
    const ty = Math.tan(THREE.MathUtils.degToRad(persp.fov / 2)) / m, tx = ty * asp;
    let D = 300;
    for (let it = 0; it < 4; it++) {
      D = 0; pts.forEach(p => { const q = p.clone().sub(target); const z = q.dot(f); D = Math.max(D, Math.abs(q.dot(r)) / tx - z, Math.abs(q.dot(u)) / ty - z); });
      let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
      pts.forEach(p => { const q = p.clone().sub(target), z = D + q.dot(f); const X = q.dot(r) / (z * tx), Y = q.dot(u) / (z * ty); a0 = Math.min(a0, X); a1 = Math.max(a1, X); b0 = Math.min(b0, Y); b1 = Math.max(b1, Y); });
      target.add(r.clone().multiplyScalar((a0 + a1) / 2 * D * tx)).add(u.clone().multiplyScalar((b0 + b1) / 2 * D * ty));
    }
    return { yaw, pitch, target, D, size: 0 };
  }
  function goal(view, ex) {
    const v = VIEWS[view] || { yaw: st.yaw, pitch: st.pitch, ortho: false, m: 1.04 }, m = typeof v.m === 'function' ? v.m() : v.m;
    return Object.assign(fit(v.yaw, v.pitch, false, m, framePts(v.sec, ex, st.fin, st.dropper)), { ortho: v.ortho, clip: !!v.sec,
      oFit: v.ortho ? fit(v.yaw, v.pitch, true, m, framePts(v.sec, ex, st.fin, st.dropper)) : null });
  }
  function settle(g) { // land on a goal: switch to the orthographic camera for the drawn views
    st.yaw = g.yaw; st.pitch = g.pitch; st.target.copy(g.target); st.D = g.D; st.ortho = g.ortho; st.clip = g.clip;
    if (g.ortho) { st.target.copy(g.oFit.target); st.size = g.oFit.size; }
  }

  // ---------- labels over the canvas ----------
  const pic = host.parentElement;
  const tag = (txt, cls) => { const s = document.createElement('span'); s.className = 'g3d-tag' + (cls ? ' ' + cls : ''); s.textContent = txt; s.setAttribute('aria-hidden', 'true'); pic.appendChild(s); return s; };
  const sec = v => v === 'section', narrow = () => host.clientWidth < 520;
  const camAt = u => [SA, Y0 + af(u)[0] * chord(SA), -(le(SA) + u * chord(SA))];
  const labels = [
    { el: tag('A–A'), at: () => wp(SA, 0, true, 1), dx: -6, dy: -6, anchor: 'br', show: v => !sec(v) },
    { el: tag('Section A–A · NACA 4411 · chord 20 cm', 'is-key'), at: () => wp(SA, 0, true, 1), dx: 0, dy: () => narrow() ? -70 : -96, anchor: 'bl', show: sec },
    { el: tag('Max camber 4% at 40% chord'), at: () => wp(SA, 0.4, true, 1), dx: 0, dy: -16, anchor: 'b', show: sec },
    { el: tag('Mean camber line, dashed'), at: () => camAt(1), dx: 12, dy: 0, anchor: 'l', show: v => sec(v) && !narrow() },
    { el: tag('Chord line'), at: () => camAt(0.62).map((c, i) => i === 1 ? Y0 : c), dx: 0, dy: 22, anchor: 't', show: v => sec(v) && !narrow() },
    { el: tag('Thickness 11%'), at: () => wp(SA, 0.3, false, 1), dx: 0, dy: 16, anchor: 't', show: sec },
  ];
  function placeLabels(cam, w, h) {
    const off = new THREE.Vector3(...mods.wing.userData.out).multiplyScalar(st.ex);
    labels.forEach(L => {
      const p = new THREE.Vector3(...L.at()).add(off).project(cam);
      let x = (p.x + 1) / 2 * w + L.dx, y = (1 - p.y) / 2 * h + (typeof L.dy === 'function' ? L.dy() : L.dy);
      const vis = L.show(st.view) && p.z < 1 && x > 8 && x < w - 8 && y > 8 && y < h - 8;
      L.el.hidden = !vis; if (!vis) return;
      const bw = L.el.offsetWidth, bh = L.el.offsetHeight;
      let left = L.anchor === 'br' ? x - bw : L.anchor === 'bl' || L.anchor === 'l' ? x : x - bw / 2;
      let top = L.anchor === 't' ? y : L.anchor === 'l' ? y - bh / 2 : y - bh;
      left = Math.max(6, Math.min(w - bw - 6, left)); top = Math.max(6, Math.min(h - bh - 6, top));
      L.el.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px)';
    });
  }

  // ---------- render on demand ----------
  function draw() {
    const [w, h] = size();
    renderer.setSize(w, h, false);
    Object.entries(mods).forEach(([n, g]) => g.position.set(...g.userData.out.map(v => v * st.ex)));
    mods.cfin.visible = st.fin; mods.dropper.visible = st.dropper;
    const { d } = basis(st.yaw, st.pitch);
    let cam;
    if (st.ortho) {
      const a = w / h; cam = ortho;
      ortho.left = -st.size * a; ortho.right = st.size * a; ortho.top = st.size; ortho.bottom = -st.size; ortho.updateProjectionMatrix();
      ortho.position.copy(st.target).addScaledVector(d, 900); ortho.up.copy(UP); ortho.lookAt(st.target);
      outlineU.uW.value = 1.15 * (2 * st.size) / h; outlineU.uOrtho.value = 1;
    } else {
      cam = persp; persp.aspect = w / h; persp.updateProjectionMatrix();
      persp.position.copy(st.target).addScaledVector(d, st.D); persp.up.copy(UP); persp.lookAt(st.target);
      outlineU.uW.value = 1.15 * 2 * Math.tan(THREE.MathUtils.degToRad(persp.fov / 2)) / h; outlineU.uOrtho.value = 0;
    }
    renderer.clippingPlanes = st.clip ? [clipPlane, clipFar] : [];
    secFill.material.opacity = st.clip ? 1 : 0.22; secFill.material.color.setHex(st.clip ? 0xdde5f7 : accent);
    renderer.render(scene, cam);
    placeLabels(cam, w, h);
  }

  // short eased transitions, skipped when the reader prefers reduced motion
  let anim = 0;
  function go(view, ex) {
    cancelAnimationFrame(anim);
    const g = goal(view, ex);
    st.view = view;
    syncButtons();
    if (reduce) { st.ex = ex; settle(g); draw(); return; }
    const from = { yaw: st.yaw, pitch: st.pitch, D: st.D, t: st.target.clone(), ex: st.ex };
    if (st.ortho) { // continue from a perspective camera that frames what the drawn view showed
      const p = fit(st.yaw, st.pitch, false, 1.04, framePts(st.clip, st.ex, st.fin, st.dropper)); from.D = p.D; from.t = p.target; st.ortho = false;
    }
    st.clip = false;
    let dy = g.yaw - from.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const t0 = performance.now(), dur = 380;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      st.yaw = from.yaw + dy * e; st.pitch = from.pitch + (g.pitch - from.pitch) * e; st.D = from.D + (g.D - from.D) * e;
      st.target.copy(from.t).lerp(g.target, e); st.ex = from.ex + (ex - from.ex) * e;
      if (k < 1) { draw(); anim = requestAnimationFrame(step); } else { st.ex = ex; settle(g); draw(); }
    };
    anim = requestAnimationFrame(step);
  }
  function refit() { // after a resize or a module toggle, keep the view and frame it again
    const g = goal(st.view, st.ex);
    if (st.view === 'free') { st.target.copy(g.target); st.D = g.D; } else settle(g);
    draw();
  }

  // ---------- controls ----------
  const vbtn = fig.querySelectorAll('[data-v]'), mbtn = fig.querySelectorAll('[data-g]');
  function syncButtons() {
    vbtn.forEach(b => { if (b.dataset.v !== 'reset') b.setAttribute('aria-pressed', String(st.view === b.dataset.v)); });
    mbtn.forEach(b => b.setAttribute('aria-pressed', String(!!st[b.dataset.g])));
  }
  vbtn.forEach(b => b.addEventListener('click', () => go(b.dataset.v === 'reset' ? 'q' : b.dataset.v, st.ex)));
  mbtn.forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.g; st[k] = !st[k]; syncButtons();
    if (k === 'apart') go(st.view === 'section' ? 'q' : st.view, st.apart ? 1 : 0);
    else refit();
  }));

  function freeView() { // leave a drawn view for the perspective camera, keeping the direction
    if (st.view === 'free') return;
    const p = fit(st.yaw, st.pitch, false, 1.04, framePts(false, st.ex, st.fin, st.dropper));
    st.target.copy(p.target); st.D = p.D; st.ortho = false; st.clip = false; st.view = 'free'; syncButtons();
  }
  const turn = (dyaw, dpitch) => { cancelAnimationFrame(anim); freeView(); st.yaw += dyaw; st.pitch = Math.max(-0.6, Math.min(Math.PI / 2 - 0.0008, st.pitch + dpitch)); draw(); };
  let drag = null;
  const cv = renderer.domElement;
  cv.style.touchAction = 'pan-y';
  cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); host.style.cursor = 'grabbing'; });
  cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; drag = [e.clientX, e.clientY]; turn(-dx * 0.008, dy * 0.006); });
  const end = () => { drag = null; host.style.cursor = ''; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  host.addEventListener('keydown', e => {
    const k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key];
    if (!k) return; e.preventDefault(); turn(k[0], k[1]);
  });
  if ('ResizeObserver' in window) new ResizeObserver(() => refit()).observe(host); else window.addEventListener('resize', refit);
  syncButtons(); settle(goal('q', 0)); draw();
}

if (fig && host) init();
