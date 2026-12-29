/* Model 3D mieszkania w kalkulatorze. Słucha zdarzenia "plan" i przebudowuje się pod metraż, pakiet i dodatki. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const stage = document.querySelector('#stage');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
scene.add(new THREE.HemisphereLight(0xfffbf5, 0xcfc2ae, 1.75));
const sun = new THREE.DirectionalLight(0xfff5ea, 2.1);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ color: 0x3a2e25, opacity: 0.2 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.32; ground.receiveShadow = true;
scene.add(ground);

/* ---------- materials ---------- */
function canvasTex(draw) {
  const c = document.createElement('canvas'); c.width = c.height = 512; draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function wood(base, spread) {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return canvasTex(g => {
    for (let r = 0; r < 8; r++) for (let k = 0; k < 2; k++) {
      const [h, s, l] = base; g.fillStyle = `hsl(${h},${s}%,${l + (rnd() - .5) * spread}%)`;
      const x = k * 256 + (r * 97) % 256;
      for (const o of [0, -512]) { g.fillRect(x + o, r * 64, 256, 64); }
      g.fillStyle = `hsla(${h},${s}%,${l - 24}%,.5)`;
      for (const o of [0, -512]) g.fillRect(x + o, r * 64, 2, 64);
      g.fillRect(0, r * 64, 512, 2);
    }
  });
}
function tile(col, line, n) {
  return canvasTex(g => { g.fillStyle = col; g.fillRect(0, 0, 512, 512); g.fillStyle = line; const s = 512 / n; for (let i = 0; i < n; i++) { g.fillRect(i * s, 0, 3, 512); g.fillRect(0, i * s, 512, 3); } });
}
const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85 }, typeof o === 'object' ? o : { color: o }));
const LOOK = {
  Start:    { floor: std({ map: wood([36, 28, 74], 7) }),  bath: std({ map: tile('#efebe4', '#d5cdc0', 6) }), wall: std(0xfaf7f1), sofa: std(0xcfc8bd), soft: std(0xe9e3d9), wood: std(0xd8c8ae) },
  Standard: { floor: std({ map: wood([33, 28, 63], 8) }),  bath: std({ map: tile('#e2d9cb', '#c6b9a5', 4) }), wall: std(0xf6efe3), sofa: std(0xb9ab98), soft: std(0xe6dac8), wood: std(0xbfa582) },
  Komfort:  { floor: std({ map: wood([28, 26, 50], 9) }),  bath: std({ map: tile('#c9c2b7', '#ada599', 3) }), wall: std(0xf0e6d6), sofa: std(0x9a8064), soft: std(0xdfcdb2), wood: std(0x97775a) },
  Premium:  { floor: std({ map: wood([24, 24, 34], 8) }),  bath: std({ map: tile('#5a4d42', '#443930', 2) }), wall: std(0xe9dbc5), sofa: std(0x5d4938), soft: std(0xcdb490), wood: std(0x634a37) }
};
const M = { cut: std(0x3a2e25), white: std({ color: 0xfdfbf7, roughness: .4 }), dark: std(0x40342a), top: std({ color: 0x4a3c31, roughness: .4 }), base: std(0xcbb797), rug: std(0xece2d2), leaf: std(0x7d8562), pot: std(0xb78a60), grass: std(0xc3bda2), glass: new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .45, roughness: .1 }) };

/* ---------- layouts: rooms as fractions [type, x, z, w, d], doors as [axis, line, position, width] ---------- */
const LAYOUTS = [
  { max: 45, rooms: [['open', 0, 0, .58, 1], ['bed', .58, 0, .42, .56]],
    one: { rooms: [['bath', .58, .56, .42, .44]], doors: [] },
    two: { rooms: [['bath', .58, .56, .21, .44], ['bath', .79, .56, .21, .44]], doors: [['x', .79, .84]] },
    doors: [['x', .58, .4], ['x', .58, .82]] },
  { max: 90, rooms: [['open', 0, 0, .5, .62], ['bed', .5, 0, .5, .4], ['kid', .5, .4, .5, .32], ['bath', .5, .72, .5, .28]],
    one: { rooms: [['hall', 0, .62, .5, .38]], doors: [['x', .5, .84]] },
    two: { rooms: [['hall', 0, .62, .26, .38], ['bath', .26, .62, .24, .38]], doors: [['x', .26, .86], ['z', .72, .9]] },
    doors: [['x', .5, .3], ['x', .5, .54], ['z', .62, .18]] },
  { max: 999, rooms: [['living', 0, 0, .44, .56], ['kitchen', 0, .56, .24, .44], ['bed', .44, 0, .32, .5], ['bath', .76, 0, .24, .5], ['kid', .44, .5, .28, .5], ['kid', .72, .5, .28, .5]],
    one: { rooms: [['hall', .24, .56, .2, .44]], doors: [] },
    two: { rooms: [['hall', .24, .56, .2, .22], ['bath', .24, .78, .2, .22]], doors: [['z', .78, .34]] },
    doors: [['x', .44, .4], ['z', .56, .34], ['z', .56, .12, 1.6], ['x', .44, .66], ['x', .72, .6], ['x', .76, .4]] }
];

/* ---------- building ---------- */
const H = 1.15;
let model = null, target = { hx: 8, hy: 6 }, view = null, last = {}, grow = [];

function build(s) {
  if (model) { scene.remove(model); model.traverse(o => o.geometry && o.geometry.dispose()); }
  model = new THREE.Group(); grow = [];
  const L = LOOK[s.pkg], W = Math.sqrt(s.m * 1.45), D = s.m / W;
  let parent = model;
  const add = (geo, mat, x, y, z, shadow = true) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o; };
  /* x, z = corner; y = bottom */
  const box = (w, h, d, x, y, z, mat, r = .04) => add(r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), mat, x + w / 2, y + h / 2, z + d / 2);
  const cyl = (r1, r2, h, x, y, z, mat) => add(new THREE.CylinderGeometry(r1, r2, h, 28), mat, x, y + h / 2, z);
  const extra = (key, fn) => { if (!s.ex[key]) return; const g = new THREE.Group(); model.add(g); parent = g; fn(); parent = model; if (!last.ex || !last.ex[key]) { if (!reduce && last.ex) { g.scale.y = .01; grow.push(g); } } };
  const floor = (w, d, x, z, mat, per) => { const g = new THREE.PlaneGeometry(w, d); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / per, uv.getY(i) * d / per); g.rotateX(-Math.PI / 2); add(g, mat, x + w / 2, .002, z + d / 2, false); };
  const plant = (x, z, k = 1) => { cyl(.17 * k, .13 * k, .34 * k, x, 0, z, M.pot); for (const [a, b, c, r] of [[0, .62, 0, .26], [.14, .84, .06, .2], [-.12, .9, -.08, .18]]) add(new THREE.IcosahedronGeometry(r * k, 2), M.leaf, x + a * k, b * k, z + c * k); };

  /* slab */
  box(W + .3, .3, D + .3, -.15, -.31, -.15, M.base, .05);

  const lay = LAYOUTS.find(l => s.m <= l.max), v = s.ex.bath ? lay.two : lay.one;
  const rooms = lay.rooms.concat(v.rooms), doors = lay.doors.concat(v.doors);

  /* walls: a dark cut line on top of painted walls, like an architect's model */
  const piece = (axis, line, a, b, h, t) => { if (b - a < .02) return; const w = axis === 'x' ? t : b - a, d = axis === 'x' ? b - a : t, x = axis === 'x' ? line - t / 2 : a, z = axis === 'x' ? a : line - t / 2; box(w, h, d, x, 0, z, L.wall, 0); box(w + .004, .035, d + .004, x - .002, h, z - .002, M.cut, 0); };
  const run = (axis, line, a, b, t, cuts) => {
    let p = a; cuts.filter(c => c.at > a && c.at < b).sort((m, n) => m.at - n.at).forEach(c => {
      const w = Math.min(c.w, (b - a) * .7), c0 = Math.max(a + .08, Math.min(c.at - w / 2, b - w - .08));
      piece(axis, line, p, c0, H, t); p = c0 + w;
      if (c.win) { piece(axis, line, c0, p, .5, t); const g = axis === 'x' ? box(.03, H - .55, w, line - .015, .54, c0, M.glass, 0) : box(w, H - .55, .03, c0, .54, line - .015, M.glass, 0); g.castShadow = false; }
    }); piece(axis, line, p, b, H, t);
  };
  const O = { x0: [], x1: [], z0: [], z1: [] };
  rooms.forEach(([type, fx, fz, fw, fd]) => {
    const x = fx * W, z = fz * D, w = fw * W, d = fd * D, end = n => n > .995;
    const win = l => ({ win: 1, w: type === 'bath' ? .7 : Math.min(2.4, l * .55) });
    if (fx === 0) O.x0.push({ at: z + d / 2, ...win(d) }); if (end(fx + fw)) O.x1.push({ at: z + d / 2, ...win(d) });
    if (fz === 0) O.z0.push({ at: x + w / 2, ...win(w) }); if (end(fz + fd)) O.z1.push({ at: x + w / 2, ...win(w) });
    const cut = (ax, line, span) => doors.filter(q => q[0] === ax && Math.abs(q[1] - line) < .001).map(q => ({ at: q[2] * span, w: q[3] || .85 }));
    if (!end(fx + fw)) run('x', x + w, z, z + d, .12, cut('x', fx + fw, D));
    if (!end(fz + fd)) run('z', z + d, x, x + w, .12, cut('z', fz + fd, W));
    floor(w, d, x, z, type === 'bath' ? L.bath : L.floor, 2);
    furnish(type, x + .1, z + .1, w - .2, d - .2);
  });
  const T = .22;
  run('x', -T / 2 + .02, -T, D + T, T, O.x0); run('x', W + T / 2 - .02, -T, D + T, T, O.x1);
  run('z', -T / 2 + .02, 0, W, T, O.z0); run('z', D + T / 2 - .02, 0, W, T, O.z1);

  function counter(x, z, w, d) { /* L-shaped fitted kitchen */
    const len = Math.min(w - .1, 4);
    box(len, .82, .6, x, 0, z, L.soft, .02); box(len + .03, .05, .64, x, .82, z, M.top, .01);
    box(.62, 1.5, .62, x, 0, z, L.wood, .02);
    box(.5, .02, .4, x + len * .45, .87, z + .1, M.dark, 0); box(.5, .02, .38, x + len * .76, .872, z + .1, M.white, 0);
    if (w > 3.4 && d > 4.6) { box(1.8, .86, .8, x + 1.1, 0, z + 1.55, L.wood, .02); box(1.9, .05, .9, x + 1.05, .86, z + 1.5, M.top, .01); }
  }
  function dining(x, z) { box(1.5, .05, .85, x - .75, .7, z - .42, L.wood, .02); for (const a of [-.6, .6]) box(.08, .7, .6, x + a - .04, 0, z - .3, M.dark, .01); for (const [a, b] of [[-.4, -.75], [.4, -.75], [-.4, .75], [.4, .75]]) { box(.42, .08, .42, x + a - .21, .4, z + b - .21, L.soft, .03); box(.42, .42, .06, x + a - .21, .44, z + b + (b < 0 ? -.23 : .17), L.soft, .03); box(.3, .4, .3, x + a - .15, 0, z + b - .15, M.dark, .01); } }
  function sofa(x, z, len) { /* back to the left-hand wall */
    box(.95, .36, len, x, .06, z, L.sofa, .09); box(.26, .72, len, x, .06, z, L.sofa, .1); box(.9, .54, .22, x, .06, z, L.sofa, .09); box(.9, .54, .22, x, .06, z + len - .22, L.sofa, .09);
    const c = (len - .5) / 2; for (let i = 0; i < 2; i++) box(.62, .16, c - .03, x + .27, .4, z + .25 + i * c, L.soft, .07);
    box(.16, .36, .4, x + .26, .52, z + .3, M.pot, .07);
  }
  function lounge(x, z, w, d, from) {
    const len = Math.min(2.5, d - from - .3), z0 = from + (d - from - len) / 2;
    box(Math.min(2.6, w - .5), .02, Math.min(len + .5, d - from), x + .35, .004, z + Math.max(from, z0 - .25), M.rug, 0);
    sofa(x + .02, z + z0, len);
    if (w > 2.4) { cyl(.42, .42, .06, x + 1.65, .32, z + z0 + len / 2, L.wood); cyl(.06, .2, .32, x + 1.65, 0, z + z0 + len / 2, M.dark); }
    if (w > 5.4) dining(x + w - 1.5, z + d * .62);
  }
  function furnish(type, x, z, w, d) {
    if (type === 'open') { extra('kitchen', () => counter(x, z, w, d)); lounge(x, z, w, d, 1.15); }
    if (type === 'living') { lounge(x, z, w, d, .1); plant(x + w - .35, z + .4, 1.2); }
    if (type === 'kitchen') { extra('kitchen', () => counter(x, z + 1, w, 2)); if (d > 3.8) dining(x + w / 2, z + d - 1.35); }
    if (type === 'bed') {
      const bw = Math.min(1.7, w - .7), bl = Math.min(2.05, d - .25), bx = x + w - bw - Math.min(.6, (w - bw) / 2);
      box(bw + .1, .85, .1, bx - .05, 0, z, L.sofa, .04); box(bw, .28, bl, bx, .04, z + .08, L.wood, .04); box(bw - .06, .2, bl - .06, bx + .03, .3, z + .1, M.white, .08); box(bw + .04, .12, bl * .55, bx - .02, .42, z + bl * .45, L.soft, .05);
      for (const i of [0, 1]) box(bw / 2 - .14, .14, .4, bx + .09 + i * (bw / 2 - .03), .48, z + .18, M.white, .07);
      if (w > 2.9) for (const nx of [bx - .5, bx + bw + .1]) if (nx > x && nx + .4 < x + w) { box(.4, .42, .38, nx, 0, z, L.wood, .03); cyl(.05, .13, .24, nx + .2, .44, z + .19, M.rug); }
      extra('wardrobe', () => { if (d > 2.7) { const l = Math.min(2.4, w - 1); box(l, 1.95, .58, x + w - l, 0, z + d - .58, L.wood, .02); for (let i = 1; i < 4; i++) box(.02, 1.85, .02, x + w - l + l * i / 4, .05, z + d - .6, M.cut, 0); } else box(.5, 1.95, Math.min(1, d * .4), x, 0, z, L.wood, .02); });
    }
    if (type === 'kid') {
      box(.95, .3, Math.min(1.95, d - .1), x + w - .97, .05, z, L.wood, .04); box(.88, .18, Math.min(1.88, d - .16), x + w - .93, .33, z + .04, M.white, .07); box(.9, .1, Math.min(1.88, d - .16) * .55, x + w - .94, .44, z + .75, L.sofa, .05);
      if (w > 2.6) { box(1.1, .05, .55, x + .5, .7, z, L.wood, .01); box(.05, .7, .5, x + .53, 0, z + .02, M.dark, 0); box(.05, .7, .5, x + 1.52, 0, z + .02, M.dark, 0); cyl(.2, .2, .42, x + 1.05, 0, z + .8, L.soft); }
    }
    if (type === 'hall') { extra('wardrobe', () => box(.55, 1.95, Math.min(1.8, d * .6), x, 0, z + d - Math.min(1.8, d * .6), L.wood, .02)); if (w > 2.6) plant(x + w - .4, z + d - .4); }
    if (type === 'bath') {
      const tub = Math.min(1.7, Math.max(w, d) - .1), side = w > d;
      if (side) { box(tub, .55, .74, x + w - tub, 0, z, M.white, .12); box(tub - .18, .02, .54, x + w - tub + .09, .545, z + .1, L.wall, 0); }
      else { box(.74, .55, tub, x + w - .74, 0, z, M.white, .12); box(.54, .02, tub - .18, x + w - .64, .545, z + .09, L.wall, 0); }
      const vw = Math.min(.9, w - .5); box(vw, .5, .45, x + w - vw, .25, z + d - .45, L.wood, .02); box(vw, .06, .47, x + w - vw, .75, z + d - .47, M.white, .02);
      if (w > 1.5) { box(.36, .4, .5, x + .15, 0, z + d - .5, M.white, .12); box(.38, .75, .14, x + .14, 0, z + d - .13, M.white, .03); }
    }
  }

  /* a house gets its garden and terrace */
  let gx = 0;
  if (s.typ === 'Dom') {
    gx = 1.6; box(W + 3.6, .12, D + 3.6, -1.8, -.32, -1.8, M.grass, .05);
    box(W * .55, .1, 1.4, W * .08, -.2, D + .2, L.wood, .02);
    for (const [px, pz, k] of [[-1.1, D * .3, 1.7], [W * .8, -1.1, 1.9], [W + 1.1, D * .85, 1.4], [W * .86, D + 1.1, 1.3]]) { cyl(.05 * k, .07 * k, .5 * k, px, -.2, pz, M.dark); add(new THREE.IcosahedronGeometry(.42 * k, 3), M.leaf, px, .75 * k, pz); }
  }

  model.position.set(-W / 2, 0, -D / 2);
  scene.add(model);
  const span = (W + D + gx * 5.4) * .7071 / 2 + .5, k = .94 + .06 * Math.min(1, (s.m - 20) / 130);
  target = { hx: span / k, hy: (span * .74 + .75) / k };
  sun.position.set(-span * .9, span * 2.2, span * .75);
  Object.assign(sun.shadow.camera, { left: -span * 1.5, right: span * 1.5, top: span * 1.5, bottom: -span * 1.5, near: .1, far: span * 6 }); sun.shadow.camera.updateProjectionMatrix();
  last = { ex: { ...s.ex } };
}

/* ---------- camera + loop: renders only while something moves ---------- */
let then = 0;
let yaw = reduce ? 0 : -.7, yawT = yaw, on = false, busy = false, drag = null;
function frame(now) {
  busy = false; const n = Math.min(12, Math.max(1, (now - then) / 16.7)), ease = v => 1 - Math.pow(1 - v, n); then = now; if (!on || !model) return;
  const w = stage.clientWidth, h = stage.clientHeight, a = w / h; if (!w || !h) return;
  const need = Math.max(target.hx, target.hy * a); view = view == null ? need : view + (need - view) * ease(.14);
  yaw += (yawT - yaw) * ease(drag ? .3 : .06);
  let moving = Math.abs(need - view) > .005 || Math.abs(yawT - yaw) > .0008;
  grow = grow.filter(g => { g.scale.y += (1 - g.scale.y) * ease(.16); if (g.scale.y > .995) { g.scale.y = 1; return false; } return true; });
  Object.assign(cam, { left: -view, right: view, top: view / a, bottom: -view / a }); cam.updateProjectionMatrix();
  const ang = Math.PI / 4 + yaw; cam.position.set(Math.sin(ang) * 40, 44, Math.cos(ang) * 40); cam.lookAt(0, .2, 0);
  renderer.render(scene, cam); stage.classList.add('is-3d');
  if (moving || grow.length) kick();
}
function kick() { if (!busy) { busy = true; requestAnimationFrame(frame); } }
let queued = false;
addEventListener('plan', () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; build(window.__plan); kick(); }); });
new ResizeObserver(() => { renderer.setSize(stage.clientWidth, stage.clientHeight); view = null; kick(); }).observe(stage);
new IntersectionObserver(e => { on = e[0].isIntersecting; if (on) { if (!drag) yawT = 0; kick(); } }, { threshold: .25 }).observe(stage);
stage.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: yawT }; stage.setPointerCapture(e.pointerId); });
stage.addEventListener('pointermove', e => { if (drag) { yawT = drag.y - (e.clientX - drag.x) * .006; kick(); } });
for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, () => { drag = null; });

build(window.__plan);
kick();
