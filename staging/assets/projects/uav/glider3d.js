// The Skysparks glider (Techkriti 2018) as a 3D model, built from Niraj's plan drawing:
// 154 cm span, 102 cm length, a 20 cm root chord on a straight centre section, outer panels tapering
// to about 14 cm, an elliptical 38 x 13 cm tailplane, and a NACA 4411 wing section.
// Not in the plan and estimated here: the fin heights, the dropper size and the fuselage depth.
// The wing is drawn flat because the plan shows no dihedral. Units below are centimetres.
import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const fig = document.getElementById('glider');
const host = document.getElementById('g3d');
if (fig && host) init();

function naca4411(n) {
  // upper and lower surface, chord 1, leading edge at 0
  const m = 0.04, p = 0.4, t = 0.11, up = [], lo = [];
  for (let i = 0; i <= n; i++) {
    const x = (1 - Math.cos(Math.PI * i / n)) / 2;
    const yt = 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4);
    const yc = x < p ? m / (p * p) * (2 * p * x - x * x) : m / ((1 - p) ** 2) * (1 - 2 * p + 2 * p * x - x * x);
    up.push([x, yc + yt]); lo.push([x, yc - yt]);
  }
  return up.reverse().concat(lo.slice(1)); // a closed loop from trailing edge over the top and back
}

function loft(sections) {
  // sections: [{ pts: [[u, v]], place: (u, v) => [x, y, z] }], joined in order
  const pos = [], idx = [], n = sections[0].pts.length;
  sections.forEach(s => s.pts.forEach(([u, v]) => pos.push(...s.place(u, v))));
  for (let s = 0; s < sections.length - 1; s++) for (let i = 0; i < n - 1; i++) {
    const a = s * n + i, b = a + 1, c = a + n, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function init() {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
  fig.classList.add('is-3d');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 1, 2000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d8d2, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-60, 120, 80); scene.add(sun);

  const foam = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.85, side: THREE.DoubleSide });
  const grey = new THREE.MeshStandardMaterial({ color: 0xd9d9d5, roughness: 0.8, side: THREE.DoubleSide });
  const tape = new THREE.MeshStandardMaterial({ color: 0xf08a3c, roughness: 0.7, side: THREE.DoubleSide });
  const peri = new THREE.MeshStandardMaterial({ color: 0xa8b4f0, roughness: 0.7, side: THREE.DoubleSide });
  const pink = new THREE.MeshStandardMaterial({ color: 0xfca8a8, roughness: 0.7, side: THREE.DoubleSide });
  const ink = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.5 });
  const band = new THREE.MeshStandardMaterial({ color: 0xc2338f, roughness: 0.6 });

  const plane = new THREE.Group(); scene.add(plane);
  const mods = {};
  const add = (name, obj, out) => { const g = new THREE.Group(); g.add(obj); g.userData.out = out; mods[name] = g; plane.add(g); return g; };

  // wing: z runs from the leading edge (0) back along the chord; x is span; nose points +z
  const af = naca4411(24);
  const wingSec = (x, chord, le) => ({ pts: af, place: (u, v) => [x, v * chord, le - u * chord] });
  const half = s => [wingSec(s * 77, 14, -3.2), wingSec(s * 39.25, 20, 0)];
  const wing = new THREE.Group();
  wing.add(new THREE.Mesh(loft([...half(-1), ...half(1).reverse()]), foam));
  // orange tape along the leading edge, and the winglets
  const le = new THREE.Mesh(new THREE.BoxGeometry(154, 0.6, 1.2), tape); le.position.set(0, 0.6, -0.4); wing.add(le);
  [-1, 1].forEach(s => { const wl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4, 12), foam); wl.position.set(s * 77, 1.6, -9.5); wing.add(wl); });
  add('wing', wing, [0, 14, 0]);

  // fuselage: a tapered box from the nose (z = 16) to the tail (z = -89)
  const rect = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2]];
  const st = (z, w, h, dy) => ({ pts: rect(w, h), place: (u, v) => [u, v + dy, z] });
  const front = new THREE.Group();
  front.add(new THREE.Mesh(loft([st(16, 5, 4.6, -1.5), st(-2, 5.4, 6, -2.4)]), grey));
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 3.2, 20), ink); motor.rotation.x = Math.PI / 2; motor.position.set(0, -1.5, 17.6); front.add(motor);
  const prop = new THREE.Group(); prop.position.set(0, -1.5, 19.6);
  [0, Math.PI].forEach(r => { const b = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.6, 0.3), ink); b.position.x = 6.1 * Math.cos(r); prop.add(b); });
  front.add(prop);
  add('front', front, [0, 0, 18]);
  const boom = new THREE.Group();
  boom.add(new THREE.Mesh(loft([st(-2, 5.4, 6, -2.4), st(-22, 5, 5, -2), st(-89, 1.4, 1.4, 0)]), grey));
  add('boom', boom, [0, 0, 0]);

  // tail: elliptical tailplane 38 x 13 cm, and a fin (height estimated)
  const tp = new THREE.Shape(); tp.absellipse(0, 0, 19, 6.5, 0, Math.PI * 2);
  const tailplane = new THREE.Mesh(new THREE.ExtrudeGeometry(tp, { depth: 0.5, bevelEnabled: false }), foam);
  tailplane.rotation.x = -Math.PI / 2; tailplane.position.set(0, 0.7, -81);
  const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.lineTo(-12, 0); fs.lineTo(-11, 13); fs.lineTo(-5, 13); fs.lineTo(0, 0);
  const fin = new THREE.Mesh(new THREE.ExtrudeGeometry(fs, { depth: 0.5, bevelEnabled: false }), foam);
  fin.rotation.y = Math.PI / 2; fin.position.set(-0.25, 0.7, -77);
  const tail = new THREE.Group(); tail.add(tailplane, fin);
  add('tail', tail, [0, 6, -16]);

  // removable modules: the central vertical stabiliser on the wing, and the payload dropper below the centre of mass
  const cs = new THREE.Shape(); cs.moveTo(0, 0); cs.lineTo(-14, 0); cs.lineTo(-12, 9); cs.lineTo(-5, 9); cs.lineTo(0, 0);
  const cfin = new THREE.Mesh(new THREE.ExtrudeGeometry(cs, { depth: 0.5, bevelEnabled: false }), pink);
  cfin.rotation.y = Math.PI / 2; cfin.position.set(-0.25, 2.2, -2);
  add('fin', cfin, [0, 12, 0]);
  const drop = new THREE.Group();
  const housing = new THREE.Mesh(new THREE.BoxGeometry(6, 1.6, 7), peri); housing.position.set(0, -6.4, -6); drop.add(housing);
  const cube = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.4, 3.4), grey); cube.position.set(0, -8.9, -6); drop.add(cube);
  const rb = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.18, 8, 32), band); rb.position.set(0, -8.0, -6); rb.rotation.x = Math.PI / 2; drop.add(rb);
  add('dropper', drop, [0, -10, 0]);

  const state = { fin: false, dropper: false, apart: false, yaw: -0.65, pitch: 0.38 };
  const btns = fig.querySelectorAll('[data-g]');
  const apply = () => {
    mods.fin.visible = state.fin; mods.dropper.visible = state.dropper;
    Object.values(mods).forEach(g => { const o = g.userData.out; g.position.set(...(state.apart ? o : [0, 0, 0])); });
    btns.forEach(b => b.setAttribute('aria-pressed', String(!!state[b.dataset.g])));
    draw();
  };
  btns.forEach(b => b.addEventListener('click', () => {
    if (b.dataset.g === 'reset') { state.yaw = -0.65; state.pitch = 0.38; draw(); return; }
    state[b.dataset.g] = !state[b.dataset.g]; apply();
  }));

  function draw() {
    const w = host.clientWidth, h = host.clientHeight || w * 9 / 16;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const r = w < 520 ? 235 : 185, c = new THREE.Vector3(0, 0, -30);
    camera.position.set(c.x + r * Math.cos(state.pitch) * Math.sin(state.yaw), c.y + r * Math.sin(state.pitch), c.z + r * Math.cos(state.pitch) * Math.cos(state.yaw));
    camera.lookAt(c);
    renderer.render(scene, camera);
  }
  // drag to turn; keyboard arrows turn too
  let drag = null;
  const cv = renderer.domElement;
  cv.style.touchAction = 'pan-y';
  cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, state.yaw, state.pitch]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; state.yaw = drag[2] - (e.clientX - drag[0]) * 0.008; state.pitch = Math.max(-0.2, Math.min(1.4, drag[3] + (e.clientY - drag[1]) * 0.006)); draw(); });
  cv.addEventListener('pointerup', () => { drag = null; });
  host.tabIndex = 0;
  host.addEventListener('keydown', e => {
    const k = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
    if (!k) return; e.preventDefault(); state.yaw += k[0]; state.pitch = Math.max(-0.2, Math.min(1.4, state.pitch + k[1])); draw();
  });
  window.addEventListener('resize', draw);
  apply();
}
