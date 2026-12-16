// 3D view of the lamp cover's fold pattern: folds the current pattern with the bar-and-hinge solver in
// foldcore.js (the method of Origami Simulator, origamisimulator.org) and draws it with three.js.
// Controls: fold percent, paper colour, transparency, smoothness (matte to glossy), and a lamp on the
// centre axis with its distance from the centre.
import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { buildPattern, Folder } from './foldcore.js';

const fig = document.querySelector('.tess');
const pic = fig && fig.querySelector('.tess-pic');
const svg = document.getElementById('tess');
if (fig && pic && svg) init();

function init() {
  const $ = id => document.getElementById(id);
  const nIn = $('tess-n'), aIn = $('tess-a');
  const host = $('tess-3d'), panel = $('tess-3d-ctl');
  const modeBtns = [...fig.querySelectorAll('.tess-mode button')];
  const pc = $('t3-fold'), pco = $('t3-fold-o'), col = $('t3-col'), op = $('t3-op'), opo = $('t3-op-o');
  const sm = $('t3-sm'), smo = $('t3-sm-o'), ld = $('t3-light'), ldo = $('t3-light-o'), sr = $('t3-read');

  let renderer = null, scene, camera, mesh, lines, bulb, lamp, folder = null, pat = null, raf = 0, idle = 0, shown = 0;
  let yaw = 0.6, pitch = 0.9, dist = 3.1, side = 1, turned = false;   // until dragged, the camera looks into the lit side
  let goal = Number(pc.value) / 100;

  function setup() {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;   // the paper blocks the lamp: no light through the sheet
    host.appendChild(renderer.domElement);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(35, 1, 0.05, 50);
    // dim room light, so the side facing the lamp is the bright one
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d6cf, 0.35));
    const key = new THREE.DirectionalLight(0xffffff, 0.35); key.position.set(2, 3, 1.5); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0015; key.shadow.normalBias = 0.01;
    Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 0.1, far: 10 }); scene.add(key);
    lamp = new THREE.PointLight(0xffe2b0, 3, 0, 2); lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.002; lamp.shadow.normalBias = 0.012; lamp.shadow.camera.near = 0.01; lamp.shadow.camera.far = 6;
    scene.add(lamp);
    bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 20, 12), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
    scene.add(bulb);
    const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, flatShading: true, metalness: 0, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
    // paper is translucent: light reaching one side also shows on the other (H147). The far side gets a share
    // of the diffuse light; a second layer of paper in between still blocks it through the shadow map.
    const glow = { value: 0.7 };
    mat.onBeforeCompile = sh => {
      sh.uniforms.uGlow = glow;
      const chunk = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
        'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
        'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );\n\treflectedLight.directDiffuse += uGlow * saturate( - dot( geometryNormal, directLight.direction ) ) * directLight.color * BRDF_Lambert( material.diffuseColor );');
      sh.fragmentShader = 'uniform float uGlow;\n' + sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', chunk);
    };
    lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 }));
    scene.add(lines);
    material();
    // orbit by dragging, zoom with the wheel or a pinch
    const el = renderer.domElement, pts = new Map();
    let last = null, pinch = 0;
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; });
    el.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) {
        const [p, q] = [...pts.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (pinch) dist = Math.min(8, Math.max(1.4, dist * pinch / d));
        pinch = d; wake(); return;
      }
      turned = true; yaw -= (e.clientX - last[0]) * 0.008; pitch = Math.min(1.5, Math.max(-1.5, pitch + (e.clientY - last[1]) * 0.008));
      last = [e.clientX, e.clientY]; wake();
    });
    const up = e => { pts.delete(e.pointerId); pinch = 0; if (pts.size === 1) last = [...pts.values()][0]; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); dist = Math.min(8, Math.max(1.4, dist * Math.exp(e.deltaY * 0.001))); wake(); }, { passive: false });
    new ResizeObserver(size).observe(host);
    size();
  }

  function size() {
    if (!renderer) return;
    const w = host.clientWidth || 1;
    renderer.setSize(w, w, false); renderer.domElement.style.width = renderer.domElement.style.height = w + 'px';
    camera.aspect = 1; camera.updateProjectionMatrix(); wake();
  }

  function material() {
    const m = mesh.material;
    m.color.set(col.value);
    m.opacity = 1 - Number(op.value) / 100;
    m.depthWrite = m.opacity > 0.98;
    m.roughness = 1 - Number(sm.value) / 100 * 0.85;          // 0 % smooth = fully matte
    m.needsUpdate = true;
    opo.textContent = op.value + '%'; smo.textContent = Number(sm.value) === 0 ? 'matte' : sm.value + '%';
    wake();
  }

  function rebuild() {
    pat = buildPattern(Number(nIn.value), Number(aIn.value));
    folder = new Folder(pat);
    for (let i = 0; i < folder.n; i++) folder.x[3 * i + 1] += 1e-4 * Math.sin(i * 12.9898);   // break the flat symmetry
    shown = 0;
    const T = pat.tris.length;
    mesh.geometry.dispose(); mesh.geometry = new THREE.BufferGeometry();
    mesh.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9 * T), 3));
    const cr = pat.edges.filter(e => e.kind === 'mt' || e.kind === 'vl');
    lines.geometry.dispose(); lines.geometry = new THREE.BufferGeometry();
    lines.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6 * cr.length), 3));
    const c = new Float32Array(6 * cr.length), red = new THREE.Color(0xc8402b), blue = new THREE.Color(0x2b62c8);
    cr.forEach((e, k) => { const q = e.kind === 'mt' ? red : blue; for (const o of [0, 3]) { c[6 * k + o] = q.r; c[6 * k + o + 1] = q.g; c[6 * k + o + 2] = q.b; } });
    lines.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3));
    lines.userData.edges = cr;
    wake();
  }

  function sync() {
    const X = folder.x, P = mesh.geometry.attributes.position.array;
    // centre the paper on its middle vertex (the centre of the octagon) so it does not drift
    const c0 = pat.verts.findIndex(v => Math.abs(v[0]) < 1e-9 && Math.abs(v[1]) < 1e-9);
    const ox = X[3 * c0], oy = X[3 * c0 + 1], oz = X[3 * c0 + 2];
    pat.tris.forEach((t, k) => t.forEach((v, j) => { P[9 * k + 3 * j] = X[3 * v] - ox; P[9 * k + 3 * j + 1] = X[3 * v + 1] - oy; P[9 * k + 3 * j + 2] = X[3 * v + 2] - oz; }));
    mesh.geometry.attributes.position.needsUpdate = true; mesh.geometry.computeVertexNormals(); mesh.geometry.computeBoundingSphere();
    const L = lines.geometry.attributes.position.array;
    lines.userData.edges.forEach((e, k) => { for (const [o, v] of [[0, e.i], [3, e.j]]) { L[6 * k + o] = X[3 * v] - ox; L[6 * k + o + 1] = X[3 * v + 1] - oy; L[6 * k + o + 2] = X[3 * v + 2] - oz; } });
    lines.geometry.attributes.position.needsUpdate = true;
    // the lamp sits on the centre axis, on the side the cover cups toward
    let rim = 0, nr = 0; pat.verts.forEach((v, i) => { if (Math.hypot(v[0], v[1]) > 0.97) { rim += X[3 * i + 1] - oy; nr++; } });
    const cup = nr ? rim / nr : 0;
    if (Math.abs(cup) > 0.02) side = Math.sign(cup);
    const h = side * Number(ld.value) / 100;
    lamp.position.set(0, h, 0); bulb.position.copy(lamp.position);
    ldo.textContent = (Number(ld.value) / 100).toFixed(2) + ' R';
    return Math.abs(cup);
  }

  function frame() {
    raf = 0;
    if (!folder) return;
    // ease the fold toward the slider so large jumps do not crumple the paper
    const d = goal - folder.percent;
    folder.percent += Math.sign(d) * Math.min(Math.abs(d), 0.004);
    const steps = Math.max(40, Math.min(400, Math.round(0.6 / (60 * folder.dt))));
    folder.step(steps);
    const cup = sync();
    let ke = 0; for (const v of folder.v) ke += v * v;
    if (!turned) pitch = side * Math.abs(pitch);
    camera.position.set(dist * Math.cos(pitch) * Math.sin(yaw), dist * Math.sin(pitch), dist * Math.cos(pitch) * Math.cos(yaw));
    camera.lookAt(0, side * cup * 0.4, 0);
    renderer.render(scene, camera);
    sr.textContent = 'Folded ' + Math.round(folder.percent * 100) + '%. Largest stretch in the paper ' + (folder.strain() * 100).toFixed(1) + '%.';
    idle = (Math.abs(d) < 1e-6 && ke < 1e-8) ? idle + 1 : 0;
    if (idle < 30) raf = requestAnimationFrame(frame);
  }
  function wake() { idle = 0; if (!raf && renderer && host.offsetParent) raf = requestAnimationFrame(frame); }

  function mode(m) {
    modeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
    const three = m === '3d';
    svg.toggleAttribute('hidden', three); host.hidden = !three; panel.hidden = !three;   // an SVG element has no .hidden property
    if (three) {
      if (!renderer) { try { setup(); } catch (err) { sr.textContent = '3D needs WebGL, which this browser has turned off.'; return; } }
      rebuild(); size();
    }
  }

  modeBtns.forEach(b => b.addEventListener('click', () => mode(b.dataset.mode)));
  pc.addEventListener('input', () => { goal = Number(pc.value) / 100; pco.textContent = pc.value + '%'; wake(); });
  [col, op, sm].forEach(i => i.addEventListener('input', () => renderer && material()));
  ld.addEventListener('input', () => { if (renderer) { sync(); wake(); } });
  const repattern = () => { if (!host.hidden) rebuild(); };
  nIn.addEventListener('input', repattern); aIn.addEventListener('input', repattern);
  fig.querySelectorAll('.tess-pre .pill').forEach(b => b.addEventListener('click', repattern));
}
