// The street scene of the driving lecture as a small 3D model, built from Niraj's own planning slides:
// the occupancy map (rose cells cannot be driven on), the mission corridor inside the drivable cells,
// and the trajectories of the other actors that the car's own path steers around.
// It replaces the slide picture when WebGL is available. Figure colours come from assets/figure.css;
// rose, corridor blue and the time gradient are sampled from the slides.
import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const MAP = {"cols": 44, "rows": 26, "occ": ["11111111111111111111111111000000000000000000", "11111111111111111111111111000000000000000000", "11111111111111111111111111000000000000000000", "11111111111111111111111111000000000000000000", "11111111111111111111111111000000000000000000", "11111111111111111111111110000000000000000000", "11111111111111111111111110000000000000000001", "11111111111111111111111000000000000000000011", "11111111111111111111110000000000000000000111", "11111111111111111111110000000000000110011111", "11111111111111111111110000000000001111111111", "11111111111111111111100000000000011111111111", "11111111111111110011000000000000011111111111", "11111111111111100000000000000000011111111111", "11111111111110000000000000000000111111111111", "11111111111000000000000000000000111111111111", "11111111100000000000000000000000111111111111", "11111111100000000000000000000001111111111111", "11111100000000000000000000000001111111111111", "11111000000000000000000000000001111111111111", "11110000000000000000000000000001111111111111", "11000000000000000001111000000001111111111111", "00000000000000000011111100000000111111111111", "00000000000000000111111110000000111111111111", "00000000000000001111111110000000111111111111", "00000000000000011111111111000000111111111111"], "route": ["00000000000000000000000000000000000111111111", "00000000000000000000000000000000011111111111", "00000000000000000000000000000001111111111111", "00000000000000000000000000000011110011111111", "00000000000000000000000000001111110011110011", "00000000000000000000000000011111111111000011", "00000000000000000000000001111111111111001110", "00000000000000000000000001111111111111111100", "00000000000000000000000111111111111111110000", "00000000000000000000001111111111111001000000", "00000000000000000000001111111111110000000000", "00000000000000000000011111111111100000000000", "00000000000000000100111111111111100000000000", "00000000000000011111111111111111000000000000", "00000000000000111111111111111110000000000000", "00000000000111111111111111111000000000000000", "00000000011111111111111111100000000000000000", "00000000011111111111111110000000000000000000", "00000011001111111111111100000000000000000000", "00000110001111111111111000000000000000000000", "00001110011111111111100000000000000000000000", "00111111111111111000000000000000000000000000", "11111111111111100000000000000000000000000000", "11111111111111100000000000000000000000000000", "11111111111111100000000000000000000000000000", "11111111111110000000000000000000000000000000"]};
// positions and paths in the slide's own frame, 0 to 1 across and down
const EGO = { at: [0.185, 0.76], path: [[0.185, 0.76], [0.285, 0.70], [0.42, 0.615], [0.50, 0.51], [0.57, 0.415]] };
const OTHERS = [
  { at: [0.76, 0.18], path: [[0.785, 0.16], [0.895, 0.025]] },
  { at: [0.905, 0.205], path: [[0.90, 0.21], [0.775, 0.34], [0.685, 0.46], [0.56, 0.59]] },
  { at: [0.61, 0.84], path: [[0.60, 0.80], [0.50, 0.71], [0.395, 0.755], [0.25, 0.955]] }
];
const ROSE = '#9a6987', CORRIDOR = '#a1cfdf', TIME = ['#7fd4f6', '#3f6fe0', '#7a3fe0', '#b0186a'];

const stage = document.getElementById('stage');
const host = document.getElementById('scene3d');
if (stage && host) init();

function init() {
  const css = getComputedStyle(document.documentElement);
  const tok = (n, fb) => (css.getPropertyValue(n).trim() || fb);
  const C = { card: tok('--f-card', '#f4f4f1'), hair: tok('--f-hair', '#666666'), red: tok('--f-red', '#e8696b'), blue: tok('--f-blue', '#2f6fd0'),
    ink: tok('--f-ink', '#222222'), g1: tok('--f-g1', '#ffa9a9'), g2: tok('--f-g2', '#a9b6f9'), cream: tok('--f-cream', '#f1e3b5'), badge: tok('--f-badge', '#5e5e5e') };

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-12, 12, 6, -6, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdcdcd6, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(-7, 14, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 11, bottom: -11, near: 1, far: 40 });
  sun.shadow.radius = 4;
  scene.add(sun);

  const CELL = 0.5, W = MAP.cols * CELL, D = MAP.rows * CELL;
  const X = u => (u - 0.5) * W, Z = v => (v - 0.5) * D;
  const flat = (color, opacity) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, D), flat('#ffffff', 1));
  floor.position.y = -0.05; floor.receiveShadow = true;
  scene.add(floor);

  // occupancy: one block per occupied cell. Heights are fixed, so the picture never changes.
  const occ = [], route = [];
  for (let r = 0; r < MAP.rows; r++) for (let c = 0; c < MAP.cols; c++) {
    if (MAP.occ[r][c] === '1') occ.push([c, r]);
    if (MAP.route[r][c] === '1') route.push([c, r]);
  }
  const blockMat = flat('#f6f6f3', 1);
  const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL * 0.94, 1, CELL * 0.94), blockMat, occ.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  occ.forEach(([c, r], i) => {
    const h = 0.22 + (((c * 7 + r * 13) % 97) / 97) * 0.55;
    m4.compose(new THREE.Vector3((c + 0.5) * CELL - W / 2, h / 2, (r + 0.5) * CELL - D / 2), q, new THREE.Vector3(1, h, 1));
    blocks.setMatrixAt(i, m4);
  });
  blocks.castShadow = true; blocks.receiveShadow = true;
  scene.add(blocks);

  const L = { per: new THREE.Group(), loc: new THREE.Group(), pred: new THREE.Group(), mission: new THREE.Group(), plan: new THREE.Group() };
  Object.values(L).forEach(g => scene.add(g));

  // mission plan: the corridor inside the drivable cells
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL * 0.96, 0.03, CELL * 0.96), flat(CORRIDOR, 0.9), route.length);
  route.forEach(([c, r], i) => { m4.makeTranslation((c + 0.5) * CELL - W / 2, 0.018, (r + 0.5) * CELL - D / 2); tiles.setMatrixAt(i, m4); });
  tiles.receiveShadow = true;
  L.mission.add(tiles);

  // grid of the occupancy map
  const pts = [];
  for (let c = 0; c <= MAP.cols; c++) pts.push(c * CELL - W / 2, 0.04, -D / 2, c * CELL - W / 2, 0.04, D / 2);
  for (let r = 0; r <= MAP.rows; r++) pts.push(-W / 2, 0.04, r * CELL - D / 2, W / 2, 0.04, r * CELL - D / 2);
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  L.loc.add(new THREE.LineSegments(gridGeo, new THREE.LineBasicMaterial({ color: C.hair, transparent: true, opacity: 0.22 })));

  const curveOf = path => new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(X(p[0]), 0, Z(p[1]))), false, 'catmullrom', 0.3);
  const heading = path => { const a = path[0], b = path[1]; return Math.atan2(-(Z(b[1]) - Z(a[1])), X(b[0]) - X(a[0])); };
  function car(spec, color) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.36, 0.76), flat(color, 1)); body.position.y = 0.26;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.26, 0.64), flat(color, 1)); cabin.position.set(-0.08, 0.57, 0);
    cabin.material.color.lerp(new THREE.Color('#ffffff'), 0.55);
    [body, cabin].forEach(m => { m.castShadow = true; m.receiveShadow = true; g.add(m); });
    g.position.set(X(spec.at[0]), 0.02, Z(spec.at[1]));
    g.rotation.y = heading(spec.path);
    scene.add(g);
    return g;
  }
  const ego = car(EGO, C.red);
  OTHERS.forEach(o => car(o, C.blue));
  const egoCurve = curveOf(EGO.path);

  // perception: what the sensors cover, and what they found
  const h0 = heading(EGO.path), ex = X(EGO.at[0]), ez = Z(EGO.at[1]), reach = 9.5, spread = 0.5;
  const cone = new THREE.Shape();
  cone.moveTo(ex, -ez);
  cone.lineTo(ex + Math.cos(h0 + spread) * reach, -ez + Math.sin(h0 + spread) * reach);
  cone.lineTo(ex + Math.cos(h0 - spread) * reach, -ez + Math.sin(h0 - spread) * reach);
  cone.closePath();
  const coneMesh = new THREE.Mesh(new THREE.ShapeGeometry(cone), flat(C.g1, 0.36));
  coneMesh.rotation.x = -Math.PI / 2; coneMesh.position.y = 0.05;
  L.per.add(coneMesh);
  OTHERS.forEach((o, i) => {
    const halo = new THREE.Mesh(new THREE.CircleGeometry(1.05, 40), flat(C.g2, 0.75));
    halo.rotation.x = -Math.PI / 2; halo.position.set(X(o.at[0]), 0.055, Z(o.at[1]));
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const k = c.getContext('2d');
    k.fillStyle = C.badge; k.beginPath(); k.arc(48, 48, 44, 0, 7); k.fill();
    k.fillStyle = '#fff'; k.font = '700 54px system-ui, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(String(i + 1), 48, 52);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
    s.scale.set(0.66, 0.66, 1); s.position.set(X(o.at[0]), 1.4, Z(o.at[1]));
    L.per.add(halo, s);
  });

  const pin = new THREE.Mesh(new THREE.CircleGeometry(0.95, 48), flat(C.cream, 1));
  pin.rotation.x = -Math.PI / 2; pin.position.set(ex, 0.045, ez);
  L.loc.add(pin);

  // a trajectory, coloured from now to later like the slide's time scale
  const stops = TIME.map(c => new THREE.Color(c));
  function timeColor(t) {
    const f = Math.min(Math.max(t, 0), 0.9999) * (stops.length - 1), i = Math.floor(f);
    return stops[i].clone().lerp(stops[i + 1], f - i);
  }
  function trajectory(path, group, lift) {
    const curve = curveOf(path), N = 26, len = Math.min(curve.getLength() / 9, 1);
    for (let i = 0; i < N; i++) {
      const seg = new THREE.CatmullRomCurve3([0, 0.5, 1].map(k => curve.getPoint((i + k) / N)));
      const m = new THREE.Mesh(new THREE.TubeGeometry(seg, 4, 0.17, 8, false), flat(timeColor(((i + 0.5) / N) * len), 1));
      m.scale.y = 0.14; m.position.y = lift;
      group.add(m);
    }
  }
  OTHERS.forEach(o => trajectory(o.path, L.pred, 0.07));
  trajectory(EGO.path, L.plan, 0.09);

  const SHOW = { 1: ['per'], 2: ['per', 'loc'], 3: ['loc', 'pred'], 4: ['loc', 'pred', 'mission', 'plan'], 5: ['loc', 'pred', 'mission', 'plan'] };
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let step = 1, t0 = 0, raf = 0;

  // camera: fixed height; the reader can turn it left and right
  const REST = 0.3;
  let az = REST;
  function draw() {
    const el = 0.9, R = 30;
    camera.position.set(Math.sin(az) * Math.cos(el) * R, Math.sin(el) * R, Math.cos(az) * Math.cos(el) * R);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  function size() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const half = 13.6, a = w / h;
    camera.left = -half; camera.right = half; camera.top = half / a; camera.bottom = -half / a;
    camera.updateProjectionMatrix();
    draw();
  }
  function setEgo(t) {
    const p = egoCurve.getPoint(t), d = egoCurve.getTangent(t);
    ego.position.set(p.x, 0.02, p.z);
    ego.rotation.y = Math.atan2(-d.z, d.x);
  }
  function apply() {
    step = Number(stage.getAttribute('data-step')) || 1;
    Object.keys(L).forEach(k => { L[k].visible = SHOW[step].indexOf(k) !== -1; });
    blockMat.color.set(step >= 2 ? ROSE : '#f6f6f3');
    cancelAnimationFrame(raf);
    setEgo(0);
    if (step === 5 && !reduced) { t0 = performance.now(); raf = requestAnimationFrame(drive); }
    else if (step === 5) setEgo(0.85);
    draw();
  }
  // control: the car follows the planned path
  function drive(now) {
    const t = Math.min(Math.max((now - t0 - 400) / 3200, 0), 1);
    setEgo(0.85 * (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2));
    draw();
    if (t < 1 && step === 5) raf = requestAnimationFrame(drive);
  }

  let drag = null;
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, az }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    az = Math.max(-0.95, Math.min(0.95, drag.az - (e.clientX - drag.x) / (host.clientWidth || 1) * 2.2));
    draw();
  });
  ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { drag = null; }));
  const reset = document.getElementById('scene-reset');
  if (reset) reset.addEventListener('click', () => { az = REST; draw(); });

  new MutationObserver(apply).observe(stage, { attributes: true, attributeFilter: ['data-step'] });
  window.addEventListener('resize', size);
  stage.classList.add('is-3d');
  size();
  apply();
}
