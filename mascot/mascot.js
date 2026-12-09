// Vectrum Dev mascots — three 3D concepts built from primitives (three.js).
// buildMascot(id, {emotion, pose}, font) -> rig;  animateRig(rig, t) moves it.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/addons/RoundedBoxGeometry.js';
import { TextGeometry } from './vendor/addons/TextGeometry.js';

export const BRAND = {
  blue: '#4D76F7', blueDeep: '#2F4FD8', navy: '#1C2A78', light: '#C9D6FF',
  sky: '#8FA8FA', red: '#F0414E', ink: '#121726', white: '#F2F4FA'
};

export const CONCEPTS = {
  vectr: { name: 'Вектр', tag: 'Знак-персонаж' },
  bit:   { name: 'Бит',   tag: 'Робот-экран' },
  brace: { name: 'Брейси', tag: 'Код-зверёк' },
  cursor: { name: 'Клик', tag: 'Курсор' },
  owl:   { name: 'Ноди', tag: 'Сова-разработчик' },
  rocket:{ name: 'Лаунч', tag: 'Ракета-запуск' },
  pixel: { name: 'Пиксик', tag: 'Воксельный зверёк' },
  bug:   { name: 'Баги', tag: 'Жук-багфиксер' }
};
export const EMOTIONS = ['happy', 'joy', 'wink', 'love', 'surprised', 'thinking', 'sad'];
export const POSES = ['idle', 'wave', 'celebrate', 'point'];

// ---------- materials ----------
const matCache = new Map();
function mat(hex, o = {}) {
  const key = hex + JSON.stringify(o);
  if (matCache.has(key)) return matCache.get(key);
  let m;
  if (o.glow) m = new THREE.MeshBasicMaterial({ color: hex, toneMapped: false });
  else m = new THREE.MeshPhysicalMaterial({
    color: hex, roughness: o.rough ?? 0.42, metalness: 0,
    clearcoat: o.clear ?? 0.55, clearcoatRoughness: 0.22,
    transparent: !!o.opacity, opacity: o.opacity ?? 1
  });
  matCache.set(key, m);
  return m;
}
const mesh = (geo, m, cast = true) => { const x = new THREE.Mesh(geo, m); x.castShadow = cast; return x; };
const sphere = (m, sx, sy = sx, sz = sx) => { const x = mesh(new THREE.SphereGeometry(1, 48, 32), m); x.scale.set(sx, sy, sz); return x; };
function capsule(m, r, len, seg = 24) {
  return mesh(new THREE.CapsuleGeometry(r, len, 10, seg), m);
}

// ---------- shapes ----------
function roundedPoly(pts, radii) {
  const s = new THREE.Shape(), n = pts.length, V = (a) => new THREE.Vector2(a[0], a[1]);
  const corner = (i) => {
    const c = V(pts[i]), p = V(pts[(i - 1 + n) % n]), q = V(pts[(i + 1) % n]), r = radii[i];
    return { c, a: c.clone().add(p.clone().sub(c).normalize().multiplyScalar(r)), b: c.clone().add(q.clone().sub(c).normalize().multiplyScalar(r)) };
  };
  const first = corner(0);
  s.moveTo(first.a.x, first.a.y);
  for (let i = 0; i < n; i++) {
    const k = corner(i);
    s.lineTo(k.a.x, k.a.y);
    s.quadraticCurveTo(k.c.x, k.c.y, k.b.x, k.b.y);
  }
  s.closePath();
  return s;
}
function heartGeo(size) {
  const h = new THREE.Shape(), x = 0, y = 0;
  h.moveTo(x + 5, y + 5);
  h.bezierCurveTo(x + 5, y + 5, x + 4, y, x, y);
  h.bezierCurveTo(x - 6, y, x - 6, y + 7, x - 6, y + 7);
  h.bezierCurveTo(x - 6, y + 11, x - 3, y + 15.4, x + 5, y + 19);
  h.bezierCurveTo(x + 12, y + 15.4, x + 16, y + 11, x + 16, y + 7);
  h.bezierCurveTo(x + 16, y + 7, x + 16, y, x + 10, y);
  h.bezierCurveTo(x + 7, y, x + 5, y + 5, x + 5, y + 5);
  const g = new THREE.ExtrudeGeometry(h, { depth: 4, bevelEnabled: true, bevelThickness: 2, bevelSize: 1.6, bevelSegments: 6, curveSegments: 24 });
  g.center(); g.rotateZ(Math.PI); g.scale(size / 20, size / 20, size / 20);
  return g;
}
function starGeo(size) {
  const s = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + Math.PI / 2, r = i % 2 ? 0.32 : 1;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.15, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.08, bevelSegments: 4 });
  g.center(); g.scale(size, size, size);
  return g;
}
function textGeo(str, font, size, depth) {
  const g = new TextGeometry(str, { font, size, depth, curveSegments: 10, bevelEnabled: true, bevelThickness: depth * 0.35, bevelSize: size * 0.045, bevelSegments: 5 });
  g.center();
  return g;
}

// ---------- face ----------
// place(obj, x, y, lift): puts obj on the character's face surface, facing out.
function makeFace(group, place, emotion, { s = 1, glow = false, glowColor = '#CFE0FF' } = {}) {
  const ink = glow ? mat(glowColor, { glow: true }) : mat(BRAND.ink, { rough: 0.12, clear: 1 });
  const hi = mat('#ffffff', { glow: true });
  const red = glow ? mat('#FF6B78', { glow: true }) : mat(BRAND.red, { rough: 0.3, clear: 0.8 });
  const blinkers = [];
  const put = (obj, x, y, lift = 0.02) => {
    const holder = new THREE.Group();
    holder.add(obj);
    place(holder, x * s, y * s, lift * s);
    group.add(holder);
    return holder;
  };
  const EX = 0.22, EY = 0.1, MY = -0.16;

  const oval = (x, size = 1, look = [0, 0]) => {
    const g = new THREE.Group();
    const w = glow ? 0.075 : 0.085, h = glow ? 0.125 : 0.12;
    g.add(sphere(ink, w * size * s, h * size * s, 0.045 * s));
    if (!glow) {
      const a = sphere(hi, 0.03 * s); a.position.set((0.028 + look[0] * 0.02) * s * size, (0.045 + look[1] * 0.02) * s * size, 0.04 * s);
      const b = sphere(hi, 0.014 * s); b.position.set(-0.026 * s * size, -0.042 * s * size, 0.04 * s);
      g.add(a, b);
    }
    const h2 = put(g, x + look[0] * 0.03, EY + look[1] * 0.03);
    blinkers.push(h2);
    return h2;
  };
  const arc = (x, y, r, up = true) => {
    const t = mesh(new THREE.TorusGeometry(r * s, 0.024 * s, 12, 32, Math.PI), ink);
    if (!up) t.rotation.z = Math.PI;
    return put(t, x, y);
  };
  const heart = (x) => { const m = mesh(heartGeo(0.22 * s), red); return put(m, x, EY, 0.03); };
  const brow = (x, y, tilt) => {
    const b = capsule(ink, 0.018 * s, 0.1 * s); b.rotation.z = Math.PI / 2 + tilt;
    return put(b, x, y);
  };
  const cheeks = () => {
    const c = glow ? mat('#FF8A95', { glow: true }) : mat('#FF6A7A', { opacity: 0.55, rough: 0.6, clear: 0 });
    [-1, 1].forEach(k => put(sphere(c, 0.07 * s, 0.042 * s, 0.012 * s), k * 0.39, -0.08, 0.005));
  };
  const smile = (w = 0.1) => arc(0, MY + 0.03, w, false);
  const grin = () => {
    const sh = new THREE.Shape(); sh.absarc(0, 0, 0.13, Math.PI, 2 * Math.PI, false); sh.closePath();
    const g = new THREE.Group();
    const m = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.012, bevelSegments: 3 }), ink);
    m.scale.setScalar(s); g.add(m);
    if (!glow) { const t = sphere(red, 0.07 * s, 0.04 * s, 0.02 * s); t.position.set(0, -0.08 * s, 0.03 * s); g.add(t); }
    return put(g, 0, MY + 0.04);
  };
  const oMouth = () => put(sphere(ink, 0.055 * s, 0.07 * s, 0.03 * s), 0, MY - 0.01);
  const frown = () => arc(0, MY - 0.05, 0.07, true);
  const flat = () => { const c = capsule(ink, 0.02 * s, 0.07 * s); c.rotation.z = Math.PI / 2 - 0.25; return put(c, 0.06, MY - 0.02); };

  switch (emotion) {
    case 'joy': arc(-EX, EY - 0.03, 0.075); arc(EX, EY - 0.03, 0.075); grin(); cheeks(); break;
    case 'wink': {
      oval(-EX); arc(EX, EY - 0.03, 0.075); smile(0.11); cheeks();
      if (!glow) { const t = sphere(red, 0.045 * s, 0.035 * s, 0.02 * s); put(t, 0.05, MY - 0.09, 0.02); }
      break;
    }
    case 'love': heart(-EX); heart(EX); smile(0.1); cheeks(); break;
    case 'surprised': oval(-EX, 1.25); oval(EX, 1.25); brow(-EX, EY + 0.25, -0.2); brow(EX, EY + 0.25, 0.2); oMouth(); break;
    case 'thinking': oval(-EX, 0.92, [0.6, 0.7]); oval(EX, 0.92, [0.6, 0.7]); brow(-EX, EY + 0.17, 0.05); brow(EX, EY + 0.24, 0.3); flat(); break;
    case 'sad': {
      oval(-EX, 1, [0, -0.7]); oval(EX, 1, [0, -0.7]); brow(-EX, EY + 0.18, 0.4); brow(EX, EY + 0.18, -0.4); frown();
      const tear = new THREE.Group();
      const tm = glow ? mat('#9FD0FF', { glow: true }) : mat(BRAND.sky, { rough: 0.05, clear: 1 });
      const d = sphere(tm, 0.04 * s); const c = mesh(new THREE.ConeGeometry(0.04 * s, 0.07 * s, 24), tm); c.position.y = 0.045 * s;
      tear.add(d, c); put(tear, -EX - 0.05, EY - 0.17, 0.04);
      break;
    }
    case 'cool': {
      [-EX, EX].forEach(x => { const e = oval(x, 1.05, [0.5, -0.2]); e.children[0].scale.y = 0.5; });
      brow(-EX, EY + 0.07, -0.06); brow(EX, EY + 0.07, 0.06);
      const a = arc(0.05, MY + 0.02, 0.08, false); a.children[0].rotation.z = Math.PI + 0.35; break;
    }
    case 'smirk': { const a = arc(0.06, MY + 0.02, 0.09, false); a.children[0].rotation.z = Math.PI + 0.35; break; }
    case 'owl': oval(-EX, 1.15); oval(EX, 1.15); break;
    default: oval(-EX); oval(EX); smile(); cheeks();
  }
  return blinkers;
}

// ---------- props around the head ----------
function makeProps(emotion, font, anchor) {
  const g = new THREE.Group(); g.position.copy(anchor);
  const items = [];
  if (emotion === 'thinking' && font) {
    const q = mesh(textGeo('?', font, 0.42, 0.12), mat(BRAND.blue)); q.rotation.z = -0.2; g.add(q); items.push(q);
    [[-0.32, -0.32, 0.05], [-0.5, -0.48, 0.035]].forEach(([x, y, r]) => { const d = sphere(mat(BRAND.light), r); d.position.set(x, y, 0); g.add(d); });
  }
  if (emotion === 'surprised' && font) {
    const q = mesh(textGeo('!', font, 0.46, 0.12), mat(BRAND.red)); q.rotation.z = -0.15; g.add(q); items.push(q);
  }
  if (emotion === 'sleepy' && font) {
    [[0, 0, 0.26], [0.25, 0.28, 0.19], [0.44, 0.5, 0.14]].forEach(([x, y, sz]) => { const z = mesh(textGeo('Z', font, sz, 0.06), mat('#7FA0FF', { glow: true })); z.position.set(x, y, 0); z.rotation.z = -0.15; g.add(z); items.push(z); });
  }
  if (emotion === 'error' && font) { const e = mesh(textGeo('404', font, 0.26, 0.08), mat(BRAND.red, { glow: true })); e.rotation.z = -0.12; g.add(e); items.push(e); }
  if (emotion === 'angry' && font) { const e = mesh(textGeo('#!', font, 0.28, 0.08), mat(BRAND.red)); e.rotation.z = -0.12; g.add(e); items.push(e); }
  if (emotion === 'love') {
    [[0, 0, 0.3, -0.25], [-0.42, 0.3, 0.2, 0.2], [0.25, 0.45, 0.15, -0.4]].forEach(([x, y, sz, rz]) => {
      const h = mesh(heartGeo(sz), mat(BRAND.red, { rough: 0.3, clear: 0.9 })); h.position.set(x, y, 0); h.rotation.z = rz; g.add(h); items.push(h);
    });
  }
  if (emotion === 'joy') {
    [[0.05, 0.05, 0.16, BRAND.sky], [-0.35, 0.35, 0.1, BRAND.red], [0.3, 0.42, 0.08, BRAND.light]].forEach(([x, y, sz, c]) => {
      const st = mesh(starGeo(sz), mat(c, { rough: 0.25, clear: 1 })); st.position.set(x, y, 0); g.add(st); items.push(st);
    });
  }
  g.userData.items = items;
  return g;
}

// ---------- limbs ----------
function makeArm(side, shoulder, { len, r, armMat, handMat, handR }) {
  const pivot = new THREE.Group(); pivot.position.copy(shoulder);
  const a = capsule(armMat, r, len); a.position.y = -len / 2; pivot.add(a);
  const h = sphere(handMat, handR); h.position.y = -len - r * 0.4; pivot.add(h);
  pivot.userData.side = side;
  return pivot;
}

// ---------- concepts ----------
function buildVectr(emotion, font) {
  const body = new THREE.Group();
  const pts = [[-0.38, 2.0], [0.38, 2.0], [1.0, 0.12], [0.36, 0.12], [0, 0.9], [-0.36, 0.12], [-1.0, 0.12]];
  const shape = roundedPoly(pts, [0.3, 0.3, 0.12, 0.12, 0.2, 0.12, 0.12]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.56, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.16, bevelSegments: 10, curveSegments: 32 });
  geo.translate(0, 0, -0.28);
  // two-tone like the logo: lighter top, deeper legs
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const top = new THREE.Color(BRAND.blue), bot = new THREE.Color(BRAND.blueDeep), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), k = THREE.MathUtils.smoothstep(y, 0.55, 1.05);
    c.copy(bot).lerp(top, k); col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const bm = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const shell = mesh(geo, bm); shell.position.y = 0.2; body.add(shell);

  // sneakers
  [-1, 1].forEach(k => {
    const shoe = new THREE.Group();
    const up = sphere(mat(BRAND.red, { rough: 0.35 }), 0.36, 0.15, 0.5); up.position.y = 0.14;
    const sole = sphere(mat(BRAND.white, { rough: 0.5, clear: 0.2 }), 0.38, 0.08, 0.52); sole.position.y = 0.07;
    const lace = capsule(mat(BRAND.white), 0.025, 0.16); lace.rotation.z = Math.PI / 2; lace.position.set(0, 0.25, 0.22);
    shoe.add(sole, up, lace); shoe.position.set(k * 0.69, 0, 0.12);
    body.add(shoe);
  });

  const faceGroup = new THREE.Group(); faceGroup.position.set(0, 1.55, 0.48); body.add(faceGroup);
  const blinkers = makeFace(faceGroup, (o, x, y, l) => o.position.set(x, y, l), emotion, { s: 1.25 });

  const limb = { len: 0.4, r: 0.075, armMat: mat(BRAND.navy), handMat: mat(BRAND.white, { rough: 0.5 }), handR: 0.13 };
  const armN = makeArm(-1, new THREE.Vector3(-0.9, 1.32, 0.12), limb);
  const armP = makeArm(1, new THREE.Vector3(0.9, 1.32, 0.12), limb);

  // logo speed dashes (shown when jumping)
  const dashes = new THREE.Group();
  const d1 = capsule(mat(BRAND.blue), 0.07, 0.7); d1.rotation.z = Math.PI / 2; d1.position.set(-1.6, 1.55, -0.1);
  const d2 = capsule(mat(BRAND.red), 0.07, 0.42); d2.rotation.z = Math.PI / 2; d2.position.set(-1.46, 1.22, -0.1);
  dashes.add(d1, d2); dashes.visible = false;

  return { body, arms: [armN, armP], blinkers, extras: { dashes }, propAnchor: new THREE.Vector3(1.0, 2.45, 0.2), head: 2.2 };
}

function buildBit(emotion, font) {
  const body = new THREE.Group();
  const head = mesh(new RoundedBoxGeometry(1.6, 1.22, 1.05, 8, 0.32), mat(BRAND.blue));
  head.position.y = 1.42; body.add(head);
  const screen = mesh(new RoundedBoxGeometry(1.26, 0.86, 0.12, 6, 0.1), mat('#0B1024', { rough: 0.08, clear: 1 }));
  screen.position.set(0, 1.42, 0.48); body.add(screen);
  const rim = mesh(new RoundedBoxGeometry(1.34, 0.94, 0.08, 6, 0.12), mat(BRAND.navy, { rough: 0.3 }));
  rim.position.set(0, 1.42, 0.465); body.add(rim);
  // ears
  [-1, 1].forEach(k => {
    const e = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 40), mat(BRAND.navy)); e.rotation.z = Math.PI / 2; e.position.set(k * 0.83, 1.45, 0); body.add(e);
    const e2 = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 32), mat(BRAND.light)); e2.rotation.z = Math.PI / 2; e2.position.set(k * 0.86, 1.45, 0); body.add(e2);
  });
  // antenna
  const ant = new THREE.Group(); ant.position.set(0.28, 2.0, 0);
  const stick = mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.34, 16), mat(BRAND.navy)); stick.position.y = 0.17;
  const ball = sphere(mat(BRAND.red, { rough: 0.25, clear: 1 }), 0.09); ball.position.y = 0.38;
  ant.add(stick, ball); ant.rotation.z = -0.2; body.add(ant);
  // torso + legs
  const torso = mesh(new RoundedBoxGeometry(0.82, 0.42, 0.6, 6, 0.18), mat(BRAND.white, { rough: 0.45 }));
  torso.position.y = 0.62; body.add(torso);
  const led = sphere(mat(BRAND.red, { glow: true }), 0.045); led.position.set(0.2, 0.66, 0.3); body.add(led);
  const led2 = capsule(mat(BRAND.blue, { glow: true }), 0.025, 0.14); led2.rotation.z = Math.PI / 2; led2.position.set(-0.08, 0.66, 0.3); body.add(led2);
  [-1, 1].forEach(k => {
    const leg = capsule(mat(BRAND.navy), 0.08, 0.22); leg.position.set(k * 0.22, 0.32, 0); body.add(leg);
    const foot = sphere(mat(BRAND.blue), 0.19, 0.11, 0.27); foot.position.set(k * 0.24, 0.11, 0.06); body.add(foot);
  });

  const faceGroup = new THREE.Group(); faceGroup.position.set(0, 1.45, 0.545); body.add(faceGroup);
  const blinkers = makeFace(faceGroup, (o, x, y, l) => o.position.set(x, y, l), emotion, { s: 1.2, glow: true });

  const limb = { len: 0.42, r: 0.07, armMat: mat(BRAND.navy), handMat: mat(BRAND.white, { rough: 0.5 }), handR: 0.12 };
  const armN = makeArm(-1, new THREE.Vector3(-0.78, 1.0, 0), limb);
  const armP = makeArm(1, new THREE.Vector3(0.78, 1.0, 0), limb);
  return { body, arms: [armN, armP], blinkers, extras: { antenna: ant }, propAnchor: new THREE.Vector3(1.1, 2.55, 0.2), head: 2.4 };
}

function buildBrace(emotion, font) {
  const body = new THREE.Group();
  const A = 0.86, B = 0.8, C = 0.84, CY = 0.94;
  const blob = sphere(mat(BRAND.blue), A, B, C); blob.position.y = CY; body.add(blob);
  const belly = sphere(mat(BRAND.light, { rough: 0.5 }), 0.46, 0.3, 0.3); belly.position.set(0, 0.56, 0.52); body.add(belly);
  if (font) {
    const earMat = mat(BRAND.navy, { rough: 0.35 });
    const eg = (ch) => { const g = textGeo(ch, font, 0.6, 0.22); g.scale(1.55, 1, 1); return g; };
    const l = mesh(eg('{'), earMat); l.position.set(-0.47, 1.78, -0.05); l.rotation.z = 0.32; body.add(l);
    const r = mesh(eg('}'), earMat); r.position.set(0.47, 1.78, -0.05); r.rotation.z = -0.32; body.add(r);
  }
  // cursor tail
  const tail = capsule(mat(BRAND.red, { rough: 0.3 }), 0.06, 0.34); tail.rotation.z = Math.PI / 2; tail.rotation.y = 0.6;
  tail.position.set(0.55, 0.28, -0.62); body.add(tail);
  [-1, 1].forEach(k => { const f = sphere(mat(BRAND.blueDeep), 0.24, 0.12, 0.3); f.position.set(k * 0.36, 0.1, 0.28); body.add(f); });

  const faceGroup = new THREE.Group(); faceGroup.position.set(0, CY, 0); body.add(faceGroup);
  const up = new THREE.Vector3(0, 0, 1), n = new THREE.Vector3();
  const place = (o, x, y, l) => {
    const yy = y + 0.12;
    const z = C * Math.sqrt(Math.max(0, 1 - (x * x) / (A * A) - (yy * yy) / (B * B)));
    n.set(x / (A * A), yy / (B * B), z / (C * C)).normalize();
    o.position.set(x, yy, z).addScaledVector(n, l - 0.012);
    o.quaternion.setFromUnitVectors(up, n);
  };
  const blinkers = makeFace(faceGroup, place, emotion, { s: 1.2 });

  const limb = { len: 0.2, r: 0.085, armMat: mat(BRAND.blue), handMat: mat(BRAND.blue), handR: 0.12 };
  const armN = makeArm(-1, new THREE.Vector3(-0.8, 0.86, 0.1), limb);
  const armP = makeArm(1, new THREE.Vector3(0.8, 0.86, 0.1), limb);
  return { body, arms: [armN, armP], blinkers, extras: { tail }, propAnchor: new THREE.Vector3(1.05, 2.2, 0.2), head: 2.1 };
}


// ---------- shared helpers for the new concepts ----------
function ellPlacer(A, B, C, dy = 0) {
  const up = new THREE.Vector3(0, 0, 1), n = new THREE.Vector3();
  return (o, x, y, l) => {
    const yy = y + dy;
    const z = C * Math.sqrt(Math.max(0, 1 - (x * x) / (A * A) - (yy * yy) / (B * B)));
    n.set(x / (A * A), yy / (B * B), z / (C * C)).normalize();
    o.position.set(x, yy, z).addScaledVector(n, l - 0.012);
    o.quaternion.setFromUnitVectors(up, n);
  };
}
const flatPlacer = (o, x, y, l) => o.position.set(x, y, l);

// 4. Клик — a hovering mouse cursor
function buildCursor(emotion) {
  const body = new THREE.Group();
  const raw = [[0, 0], [0, -17], [4, -13], [7, -20], [10, -19], [7, -12], [12, -12]];
  const pts = raw.map(([x, y]) => [x * 0.105 - 0.42, y * 0.105 + 2.25]);
  const shape = roundedPoly(pts, [0.16, 0.12, 0.08, 0.08, 0.08, 0.08, 0.12]);
  const opts = { depth: 0.34, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.1, bevelSegments: 8, curveSegments: 24 };
  const geo = new THREE.ExtrudeGeometry(shape, opts); geo.translate(0, 0, -0.17);
  const shell = mesh(geo, mat(BRAND.blue)); body.add(shell);
  // navy outline behind, like a cursor's border
  const og = new THREE.ExtrudeGeometry(shape, { ...opts, depth: 0.2, bevelSize: 0.17, bevelThickness: 0.1 }); og.translate(0, 0, -0.26);
  body.add(mesh(og, mat(BRAND.navy)));
  const faceGroup = new THREE.Group(); faceGroup.position.set(-0.02, 1.32, 0.32); body.add(faceGroup);
  const blinkers = makeFace(faceGroup, flatPlacer, emotion, { s: 0.95 });
  const ring = mesh(new THREE.TorusGeometry(0.42, 0.035, 16, 64), mat(BRAND.red, { glow: true }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(0.35, -0.3, 0.1);
  body.add(ring);
  body.position.y = 0.45;
  const limb = { len: 0.3, r: 0.06, armMat: mat(BRAND.navy), handMat: mat(BRAND.white, { rough: 0.5 }), handR: 0.11 };
  const armN = makeArm(-1, new THREE.Vector3(-0.6, 1.5, 0.05), limb);
  const armP = makeArm(1, new THREE.Vector3(0.6, 1.35, 0.05), limb);
  return { body, arms: [armN, armP], blinkers, extras: { click: ring }, propAnchor: new THREE.Vector3(0.9, 2.6, 0.2) };
}

// 5. Ноди — a nerdy owl in glasses
function buildOwl(emotion) {
  const body = new THREE.Group();
  const A = 0.8, B = 0.95, C = 0.74, CY = 1.05;
  const egg = sphere(mat(BRAND.blue), A, B, C); egg.position.y = CY; body.add(egg);
  const belly = sphere(mat(BRAND.light, { rough: 0.55 }), 0.5, 0.48, 0.32); belly.position.set(0, 0.72, 0.5); body.add(belly);
  // chevron feathers on the belly
  [[0, 0.86], [-0.17, 0.62], [0.17, 0.62]].forEach(([x, y]) => {
    const v = new THREE.Group();
    [-1, 1].forEach(k => { const c = capsule(mat(BRAND.sky), 0.022, 0.08); c.rotation.z = k * 0.75; c.position.x = k * 0.03; v.add(c); });
    v.position.set(x, y, 0.8 - Math.abs(x) * 0.25); v.rotation.x = -0.3; body.add(v);
  });
  // facial disc
  [-1, 1].forEach(k => { const d = sphere(mat(BRAND.white, { rough: 0.5 }), 0.3, 0.3, 0.1); d.position.set(k * 0.25, 1.36, 0.6); d.rotation.y = k * 0.35; body.add(d); });
  // ear tufts
  [-1, 1].forEach(k => {
    const t = mesh(new THREE.ConeGeometry(0.16, 0.42, 4), mat(BRAND.navy)); t.position.set(k * 0.5, 1.95, -0.05); t.rotation.z = -k * 0.45; t.rotation.y = Math.PI / 4; body.add(t);
  });
  const beak = mesh(new THREE.ConeGeometry(0.07, 0.17, 24), mat(BRAND.red, { rough: 0.3 })); beak.rotation.x = Math.PI; beak.position.set(0, 1.2, 0.76); body.add(beak);
  // glasses
  const gl = mat(BRAND.navy, { rough: 0.2, clear: 1 });
  [-1, 1].forEach(k => { const r = mesh(new THREE.TorusGeometry(0.2, 0.028, 16, 48), gl); r.position.set(k * 0.25, 1.37, 0.75); r.rotation.y = k * 0.3; body.add(r); });
  const bridge = capsule(gl, 0.02, 0.06); bridge.rotation.z = Math.PI / 2; bridge.position.set(0, 1.42, 0.8); body.add(bridge);
  [-1, 1].forEach(k => { const f = sphere(mat(BRAND.red, { rough: 0.35 }), 0.17, 0.08, 0.22); f.position.set(k * 0.27, 0.08, 0.35); body.add(f); });
  const faceGroup = new THREE.Group(); faceGroup.position.set(0, 1.37, 0.66); body.add(faceGroup);
  const p2 = (o, x, y, l) => { const ys = y < -0.05 ? y - 0.2 : y - 0.12; o.position.set(x * 1.15, ys, l + (y < -0.05 ? 0.07 : 0.02)); };
  const blinkers = makeFace(faceGroup, p2, emotion === 'happy' ? 'owl' : emotion, { s: 1.1 });
  const limb = { len: 0.4, r: 0.13, armMat: mat(BRAND.blueDeep), handMat: mat(BRAND.blueDeep), handR: 0.13 };
  const armN = makeArm(-1, new THREE.Vector3(-0.72, 1.15, 0), limb);
  const armP = makeArm(1, new THREE.Vector3(0.72, 1.15, 0), limb);
  [armN, armP].forEach(a => a.children[0].scale.set(1, 1, 0.55));
  return { body, arms: [armN, armP], blinkers, extras: {}, propAnchor: new THREE.Vector3(1.0, 2.5, 0.2) };
}

// 6. Лаунч — a little rocket
function buildRocket(emotion) {
  const body = new THREE.Group();
  const prof = [[0, 0.3], [0.38, 0.32], [0.58, 0.55], [0.66, 0.95], [0.64, 1.35], [0.55, 1.7]];
  const lathe = (pts, m) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64), m);
  body.add(lathe(prof, mat(BRAND.blue)));
  const nosePts = [[0.55, 1.7], [0.5, 1.85], [0.38, 2.05], [0.2, 2.22], [0, 2.3]];
  body.add(lathe(nosePts, mat(BRAND.red, { rough: 0.3 })));
  const band = mesh(new THREE.TorusGeometry(0.56, 0.04, 16, 64), mat(BRAND.white)); band.rotation.x = Math.PI / 2; band.position.y = 1.7; body.add(band);
  // porthole on top of the face
  const port = mesh(new THREE.TorusGeometry(0.13, 0.035, 16, 48), mat(BRAND.white)); port.position.set(0, 1.62, 0.56); port.rotation.x = -0.2; body.add(port);
  const glass = sphere(mat('#0B1024', { rough: 0.05, clear: 1 }), 0.12, 0.12, 0.04); glass.position.set(0, 1.62, 0.55); glass.rotation.x = -0.2; body.add(glass);
  // fins: left, right, back
  const finShape = roundedPoly([[0, 0], [0.42, -0.25], [0.42, -0.5], [0, -0.3]], [0.03, 0.08, 0.06, 0.03]);
  const fg = new THREE.ExtrudeGeometry(finShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 4 }); fg.translate(0, 0, -0.03);
  [0, 1, 2].forEach((a, i) => {
    const f = mesh(fg, mat(BRAND.navy)); const g = new THREE.Group(); f.position.set(0.5, 0.78, 0); g.add(f); g.rotation.y = [0, Math.PI, Math.PI / 2][i]; body.add(g);
  });
  // flame
  const flame = new THREE.Group();
  const f1 = mesh(new THREE.ConeGeometry(0.26, 0.55, 32), mat('#FF5A66', { glow: true })); f1.rotation.x = Math.PI; f1.position.y = 0.05;
  const f2 = mesh(new THREE.ConeGeometry(0.15, 0.36, 32), mat('#FFD2D6', { glow: true })); f2.rotation.x = Math.PI; f2.position.set(0, 0.12, 0.03);
  flame.add(f1, f2); flame.position.y = 0.05; body.add(flame);
  body.position.y = 0.3;
  const faceGroup = new THREE.Group(); body.add(faceGroup);
  const R = (y) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return 0.55; };
  const up = new THREE.Vector3(0, 0, 1), n = new THREE.Vector3();
  const place = (o, x, y, l) => { const yy = 1.12 + y; const r = R(yy); const z = Math.sqrt(Math.max(0, r * r - x * x)); n.set(x, 0, z).normalize(); o.position.set(x, yy, z).addScaledVector(n, l - 0.01); o.quaternion.setFromUnitVectors(up, n); };
  const blinkers = makeFace(faceGroup, place, emotion, { s: 1.15 });
  const limb = { len: 0.3, r: 0.065, armMat: mat(BRAND.navy), handMat: mat(BRAND.white, { rough: 0.5 }), handR: 0.11 };
  const armN = makeArm(-1, new THREE.Vector3(-0.66, 1.25, 0), limb);
  const armP = makeArm(1, new THREE.Vector3(0.66, 1.25, 0), limb);
  return { body, arms: [armN, armP], blinkers, extras: { flame }, propAnchor: new THREE.Vector3(0.95, 2.75, 0.2) };
}

// 7. Пиксик — a voxel critter
function buildPixel(emotion) {
  const body = new THREE.Group();
  const V = 0.2, base = 0.5;
  const cube = new RoundedBoxGeometry(V * 0.98, V * 0.98, V * 0.98, 2, 0.035);
  const cells = [];
  for (let x = -3; x <= 3; x++) for (let y = 0; y <= 5; y++) for (let z = -2; z <= 2; z++) {
    if (Math.abs(x / 3.45) ** 4 + Math.abs((y - 2.5) / 3.05) ** 4 + Math.abs(z / 2.45) ** 4 <= 1) cells.push([x, y, z, (x * 7 + y * 13 + z * 5) % 5 === 0 ? BRAND.blueDeep : BRAND.blue]);
  }
  [[-2, 6], [-3, 6], [-3, 7], [2, 6], [3, 6], [3, 7]].forEach(([x, y]) => cells.push([x, y, 0, BRAND.navy]));
  [[-1, -1], [-1, -2], [1, -1], [1, -2]].forEach(([x, y]) => cells.push([x, y, 0, BRAND.navy]));
  [[-1, -2, 1], [1, -2, 1]].forEach(([x, y, z]) => cells.push([x, y, z, BRAND.red]));
  [[0, 1, -3], [0, 2, -4], [0, 3, -4]].forEach(([x, y, z]) => cells.push([x, y, z, BRAND.red]));
  const im = new THREE.InstancedMesh(cube, new THREE.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.5 }), cells.length);
  const m4 = new THREE.Matrix4(), c = new THREE.Color();
  cells.forEach(([x, y, z, col], i) => { m4.makeTranslation(x * V, base + y * V, z * V); im.setMatrixAt(i, m4); im.setColorAt(i, c.set(col)); });
  im.castShadow = true; body.add(im);
  // pixel face
  const ink = mat(BRAND.ink, { rough: 0.15, clear: 1 }), white = mat('#ffffff', { glow: true });
  const blinkers = [];
  const px = (m, x, y, sx = 1, sy = 1, z = 2.6) => { const b = mesh(new RoundedBoxGeometry(V * sx, V * sy, V * 0.4, 2, 0.02), m); b.position.set(x * V, base + y * V, z * V); body.add(b); return b; };
  [-1, 1].forEach(k => {
    const eye = new THREE.Group(); eye.position.set(k * 1.25 * V, base + 3.5 * V, 2.6 * V);
    const e = mesh(new RoundedBoxGeometry(V * 0.9, V * 1.7, V * 0.4, 2, 0.02), ink); eye.add(e);
    const h = mesh(new THREE.BoxGeometry(V * 0.35, V * 0.35, V * 0.1), white); h.position.set(V * 0.15, V * 0.45, V * 0.22); eye.add(h);
    body.add(eye); blinkers.push(eye);
    px(mat('#FF6A7A', { opacity: 0.8 }), k * 2.3, 2.3, 0.9, 0.5, 2.55);
  });
  [[-1, 2.1], [-0.5, 1.6], [0, 1.6], [0.5, 1.6], [1, 2.1]].forEach(([x, y]) => px(ink, x, y, 0.5, 0.5));
  const limb = { len: 0.26, r: 0.06, armMat: mat(BRAND.navy), handMat: mat(BRAND.white), handR: 0.1 };
  const mk = (side, x) => {
    const pv = new THREE.Group(); pv.position.set(x, base + 2.4 * V, 0); pv.userData.side = side;
    [0, 1].forEach(i => { const b = mesh(cube, mat(BRAND.navy)); b.position.y = -(i + 0.5) * V; pv.add(b); });
    const h = mesh(cube, mat(BRAND.white)); h.position.y = -2.5 * V; pv.add(h);
    return pv;
  };
  return { body, arms: [mk(-1, -3.9 * V), mk(1, 3.9 * V)], blinkers, extras: {}, propAnchor: new THREE.Vector3(1.0, 2.5, 0.2) };
}

// 8. Баги — a friendly four-armed bug-fixing beetle
function buildBug(emotion) {
  const body = new THREE.Group();
  const head = sphere(mat(BRAND.blue), 0.62, 0.58, 0.58); head.position.y = 1.62; body.add(head);
  const torso = sphere(mat(BRAND.navy), 0.52, 0.56, 0.46); torso.position.y = 0.78; body.add(torso);
  const belly = sphere(mat(BRAND.light, { rough: 0.5 }), 0.34, 0.42, 0.2); belly.position.set(0, 0.76, 0.33); body.add(belly);
  [0.62, 0.86].forEach(y => { const r = capsule(mat(BRAND.sky), 0.018, 0.4); r.rotation.z = Math.PI / 2; r.position.set(0, y, 0.52); body.add(r); });
  // shell halves on the back with red spots
  [-1, 1].forEach(k => {
    const g = new THREE.Group();
    const sh = sphere(mat(BRAND.blue, { clear: 1, rough: 0.25 }), 0.4, 0.66, 0.26); g.add(sh);
    [[0.1, 0.25], [-0.05, -0.1], [0.14, -0.38]].forEach(([x, y]) => { const s = sphere(mat(BRAND.red), 0.08, 0.08, 0.03); s.position.set(x * k, y, -0.24); g.add(s); });
    g.position.set(k * 0.25, 0.95, -0.36); g.rotation.z = -k * 0.18; g.rotation.y = k * 0.25; body.add(g);
  });
  // antennae
  [-1, 1].forEach(k => {
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(k * 0.22, 2.1, 0), new THREE.Vector3(k * 0.3, 2.55, 0.1), new THREE.Vector3(k * 0.62, 2.6, 0.12));
    body.add(mesh(new THREE.TubeGeometry(curve, 24, 0.03, 10), mat(BRAND.navy)));
    const b = sphere(mat(BRAND.red, { rough: 0.25, clear: 1 }), 0.09); b.position.set(k * 0.64, 2.6, 0.12); body.add(b);
  });
  // lower arms (static) and legs
  [-1, 1].forEach(k => {
    const a = capsule(mat(BRAND.navy), 0.05, 0.22); a.position.set(k * 0.6, 0.62, 0.1); a.rotation.z = k * 0.9; body.add(a);
    const h = sphere(mat(BRAND.white), 0.08); h.position.set(k * 0.73, 0.55, 0.12); body.add(h);
    const leg = capsule(mat(BRAND.navy), 0.07, 0.18); leg.position.set(k * 0.22, 0.24, 0); body.add(leg);
    const f = sphere(mat(BRAND.red, { rough: 0.35 }), 0.16, 0.09, 0.22); f.position.set(k * 0.24, 0.08, 0.06); body.add(f);
  });
  const faceGroup = new THREE.Group(); faceGroup.position.set(0, 1.62, 0); body.add(faceGroup);
  const blinkers = makeFace(faceGroup, ellPlacer(0.62, 0.58, 0.58, -0.02), emotion, { s: 1.05 });
  const limb = { len: 0.3, r: 0.055, armMat: mat(BRAND.navy), handMat: mat(BRAND.white, { rough: 0.5 }), handR: 0.1 };
  const armN = makeArm(-1, new THREE.Vector3(-0.48, 1.0, 0.05), limb);
  const armP = makeArm(1, new THREE.Vector3(0.48, 1.0, 0.05), limb);
  return { body, arms: [armN, armP], blinkers, extras: {}, propAnchor: new THREE.Vector3(1.05, 2.75, 0.2) };
}

// ---------- streetwear set ----------
function chevronGeo(size, depth = 0.08) {
  const sh = roundedPoly([[-0.5, 0.5], [-0.1, 0.5], [0.5, 0], [-0.1, -0.5], [-0.5, -0.5], [0.08, 0]], [0.06, 0.06, 0.1, 0.06, 0.06, 0.06]);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3 });
  g.center(); g.scale(size, size, 1); return g;
}
const sneaker = (x, dark = false) => {
  const g = new THREE.Group();
  const up = sphere(mat(dark ? '#141A2A' : BRAND.white, dark ? { rough: 0.9, clear: 0 } : { rough: 0.45 }), 0.2, 0.13, 0.3); up.position.y = 0.13;
  const sole = sphere(mat(dark ? '#0D1019' : BRAND.red, dark ? { rough: 0.9, clear: 0 } : { rough: 0.4 }), 0.22, 0.06, 0.32); sole.position.y = 0.05;
  const sw = mesh(chevronGeo(0.12, 0.02), mat(BRAND.blue)); sw.rotation.y = Math.sign(x) * Math.PI / 2; sw.position.set(Math.sign(x) * 0.2, 0.14, 0);
  g.add(up, sole, sw); g.position.set(x, 0, 0.08); return g;
};
const NOARMS = () => [new THREE.Group(), new THREE.Group()];

// Vectrum logo in 3D: two-tone chevron + blue and red dashes (as img/logo.png)
function vectrumLogo(size) {
  const g = new THREE.Group();
  const part = (pts, col) => {
    const sh = roundedPoly(pts, pts.map(() => 0.035));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 4 });
    return mesh(geo, mat(col, { rough: 0.35, clear: 0.8 }));
  };
  g.add(part([[-0.28, 0.5], [0.12, 0.5], [0.52, 0], [0.12, 0]], BRAND.blue));
  g.add(part([[0.12, 0], [0.52, 0], [0.12, -0.5], [-0.28, -0.5]], BRAND.blueDeep));
  [[BRAND.blue, 0.09, -0.42, 0.5], [BRAND.red, -0.13, -0.38, 0.3]].forEach(([c, y, x, len]) => {
    const d = capsule(mat(c, { rough: 0.35, clear: 0.8 }), 0.055, len); d.rotation.z = Math.PI / 2; d.position.set(x, y, 0.04); g.add(d);
  });
  g.scale.setScalar(size);
  return g;
}

// Glitch's face: glowing shapes in the dark hood. Eyes at (±0.15, 1.62), cursor mouth at (0.02, 1.43).
function glitchFace(body, emotion) {
  const B = mat('#7FA0FF', { glow: true }), R = mat('#FF4B5C', { glow: true });
  const Z = 0.71, EY = 1.62, MY = 1.43, blinkers = [];
  const add = (o, x, y, z = Z) => { o.position.set(x, y, z); body.add(o); return o; };
  const eye = (k, build) => { const g = new THREE.Group(); build(g); add(g, k * 0.15, EY); blinkers.push(g); return g; };
  const bar = (m, len, rot = 0, r = 0.022) => { const c = capsule(m, r, len); c.rotation.z = Math.PI / 2 + rot; c.scale.z = 0.5; return c; };
  const arc = (m, r, up = true) => { const t = mesh(new THREE.TorusGeometry(r, 0.022, 10, 32, Math.PI), m); if (!up) t.rotation.z = Math.PI; t.scale.z = 0.5; return t; };
  const chev = (k, m) => eye(k, g => { const e = mesh(chevronGeo(0.16, 0.03), m); e.rotation.z = k > 0 ? Math.PI : 0; g.add(e); });
  const ring = (m, r) => mesh(new THREE.TorusGeometry(r, 0.022, 10, 40), m);
  const cursor = (m = R, len = 0.08, x = 0.02, y = MY) => add(bar(m, len), x, y);
  switch (emotion) {
    case 'happy': [-1, 1].forEach(k => eye(k, g => g.add(arc(B, 0.07)))); add(arc(R, 0.06, false), 0.01, MY + 0.03); break;
    case 'joy': {
      [-1, 1].forEach(k => eye(k, g => g.add(arc(B, 0.07))));
      const sh = new THREE.Shape(); sh.absarc(0, 0, 0.12, Math.PI, 2 * Math.PI, false); sh.closePath();
      add(mesh(new THREE.ShapeGeometry(sh, 24), R), 0.01, MY + 0.07, 0.725); break;
    }
    case 'love': [-1, 1].forEach(k => eye(k, g => { const h = mesh(heartGeo(0.17), R); h.scale.z = 0.3; g.add(h); })); add(arc(R, 0.05, false), 0.01, MY + 0.02); break;
    case 'wink': chev(-1, B); eye(1, g => g.add(arc(B, 0.07))); add(arc(R, 0.06, false), 0.03, MY + 0.03); break;
    case 'surprised': [-1, 1].forEach(k => eye(k, g => g.add(ring(B, 0.075)))); add(ring(R, 0.04), 0.01, MY - 0.01); break;
    case 'thinking':
      [-1, 1].forEach(k => eye(k, g => { const d = sphere(B, 0.045, 0.045, 0.01); d.position.set(0.03, 0.04, 0); g.add(d); }));
      cursor(R, 0.07, 0.07, MY + 0.01); break;
    case 'sad': {
      [-1, 1].forEach(k => eye(k, g => { const a = arc(B, 0.07, false); a.position.y = 0.03; g.add(a); { const b = bar(B, 0.06, k * 0.4); b.position.set(-k * 0.01, 0.1, 0); g.add(b); } }));
      add(arc(R, 0.05), 0.01, MY - 0.03);
      const t = sphere(B, 0.025, 0.035, 0.01); add(t, -0.17, EY - 0.12); break;
    }
    case 'angry': [-1, 1].forEach(k => eye(k, g => { g.add(bar(R, 0.12, k * 0.45)); const d = sphere(R, 0.03, 0.03, 0.01); d.position.set(0, -0.05, 0); g.add(d); })); add(bar(R, 0.1), 0.01, MY); break;
    case 'error': [-1, 1].forEach(k => eye(k, g => { g.add(bar(R, 0.12, 0.8)); g.add(bar(R, 0.12, -0.8)); })); add(bar(R, 0.1), 0.01, MY); break;
    case 'sleepy': [-1, 1].forEach(k => eye(k, g => g.add(bar(B, 0.1)))); add(ring(R, 0.025), 0.03, MY); break;
    case 'cool': {
      const g = new THREE.Group();
      [-1, 1].forEach(k => { const l = mesh(new THREE.BoxGeometry(0.16, 0.09, 0.01), B); l.position.set(k * 0.15, -0.02, 0); g.add(l); });
      { const b = bar(B, 0.34, 0, 0.014); b.position.set(0, 0.02, 0); g.add(b); }
      add(g, 0, EY); blinkers.push(g); add(arc(R, 0.06, false), 0.04, MY + 0.03); break;
    }
    default: chev(-1, B); chev(1, B); cursor();
  }
  return blinkers;
}

// 9. Глитч — hacker in a hoodie, void face with glowing chevron eyes
function buildHoodie(emotion) {
  const body = new THREE.Group(), cloth = mat('#1A2350', { rough: 0.85, clear: 0 });
  // head pivots at the neck so it can tilt; parts keep their absolute coordinates inside `hin`
  const head = new THREE.Group(); head.position.y = 1.15; const hin = new THREE.Group(); hin.position.y = -1.15; head.add(hin); body.add(head);
  const hood = sphere(cloth, 0.68, 0.74, 0.66); hood.position.y = 1.62; hin.add(hood);
  const voidF = sphere(mat('#04060C', { rough: 0.9, clear: 0 }), 0.46, 0.5, 0.22); voidF.position.set(0, 1.56, 0.5); hin.add(voidF);
  const rim = mesh(new THREE.TorusGeometry(0.47, 0.07, 16, 64), cloth); rim.scale.set(1, 1.08, 1); rim.position.set(0, 1.56, 0.56); hin.add(rim);
  const blinkers = glitchFace(hin, emotion);
  const torso = mesh(new RoundedBoxGeometry(1.15, 0.95, 0.72, 6, 0.32), cloth); torso.position.y = 0.82; body.add(torso);
  const logo = vectrumLogo(0.26); logo.position.set(0.02, 0.74, 0.37); body.add(logo);
  const legs = [];
  [-1, 1].forEach(k => {
    const st = capsule(mat(BRAND.white), 0.018, 0.26); st.position.set(k * 0.12, 1.08, 0.4); body.add(st);
    const lg = new THREE.Group(); legs.push(lg); body.add(lg);
    const leg = capsule(mat('#0E1430', { rough: 0.8, clear: 0 }), 0.1, 0.12); leg.position.set(k * 0.25, 0.3, 0); lg.add(leg);
    lg.add(sneaker(k * 0.27, true));
  });
  const limb = { len: 0.5, r: 0.12, armMat: cloth, handMat: cloth, handR: 0.13 };
  return { body, arms: [makeArm(-1, new THREE.Vector3(-0.6, 1.12, 0), limb), makeArm(1, new THREE.Vector3(0.6, 1.12, 0), limb)], blinkers, extras: { head, hin, legs }, propAnchor: new THREE.Vector3(0.85, 2.4, 0.2) };
}

// 10. Вектр Swag — the logo-character with shades and a backwards cap
function buildSwag() {
  const r = buildVectr('smirk');
  const g = new THREE.Group(), lens = mat('#05070D', { rough: 0.04, clear: 1 });
  [-1, 1].forEach(k => { const l = mesh(new RoundedBoxGeometry(0.4, 0.22, 0.08, 4, 0.06), lens); l.position.x = k * 0.25; l.rotation.z = -k * 0.06; g.add(l); });
  const br = capsule(lens, 0.02, 0.1); br.rotation.z = Math.PI / 2; br.position.y = 0.05; g.add(br);
  const shine = capsule(mat('#ffffff', { glow: true }), 0.012, 0.08); shine.rotation.z = 0.9; shine.position.set(-0.32, 0.03, 0.05); g.add(shine);
  g.position.set(0, 1.68, 0.52); r.body.add(g);
  const cap = new THREE.Group();
  const dome = mesh(new THREE.SphereGeometry(0.5, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), mat(BRAND.red, { rough: 0.6, clear: 0.1 })); dome.scale.set(1, 0.6, 0.85);
  const brim = mesh(new RoundedBoxGeometry(0.62, 0.05, 0.42, 3, 0.02), mat(BRAND.navy, { rough: 0.6 })); brim.position.set(0, 0.02, -0.5);
  const btn = sphere(mat(BRAND.navy), 0.05); btn.position.y = 0.3;
  cap.add(dome, brim, btn); cap.position.set(0, 2.34, -0.02); cap.rotation.set(0, 2.5, 0.08); r.body.add(cap);
  r.blinkers = [];
  return r;
}

// 11. Пилот — helmet with a mirrored visor
function buildPilot() {
  const body = new THREE.Group();
  const helm = sphere(mat(BRAND.white, { rough: 0.3, clear: 1 }), 0.72, 0.7, 0.72); helm.position.y = 1.6; body.add(helm);
  const visor = sphere(new THREE.MeshPhysicalMaterial({ color: '#0A1030', metalness: 0.9, roughness: 0.06, clearcoat: 1 }), 0.58, 0.4, 0.5); visor.position.set(0, 1.6, 0.3); body.add(visor);
  const stripe = mesh(new THREE.TorusGeometry(0.72, 0.06, 12, 64, Math.PI), mat(BRAND.red, { rough: 0.4 })); stripe.rotation.y = Math.PI / 2; stripe.position.y = 1.6; body.add(stripe);
  const dec = mesh(chevronGeo(0.2, 0.02), mat(BRAND.blue)); dec.rotation.set(-1.0, 0, Math.PI / 2); dec.position.set(0, 2.12, 0.38); body.add(dec);
  const blinkers = [];
  [-1, 1].forEach(k => { const e = new THREE.Group(); e.add(sphere(mat('#9DB7FF', { glow: true }), 0.06, 0.035, 0.01)); e.position.set(k * 0.2, 1.62, 0.79); body.add(e); blinkers.push(e); });
  const torso = mesh(new RoundedBoxGeometry(0.95, 0.75, 0.62, 6, 0.26), mat(BRAND.blue)); torso.position.y = 0.78; body.add(torso);
  const panel = mesh(new RoundedBoxGeometry(0.4, 0.26, 0.06, 3, 0.05), mat(BRAND.navy)); panel.position.set(0, 0.82, 0.31); body.add(panel);
  [['#F0414E', -0.1], ['#7FA0FF', 0.05], ['#ffffff', 0.15]].forEach(([c, x]) => { const l = sphere(mat(c, { glow: true }), 0.028); l.position.set(x, 0.84, 0.35); body.add(l); });
  [-1, 1].forEach(k => { const leg = capsule(mat(BRAND.navy), 0.1, 0.12); leg.position.set(k * 0.22, 0.3, 0); body.add(leg);
    const boot = sphere(mat(BRAND.navy, { rough: 0.5 }), 0.18, 0.12, 0.26); boot.position.set(k * 0.23, 0.1, 0.06); body.add(boot); });
  const limb = { len: 0.42, r: 0.1, armMat: mat(BRAND.blue), handMat: mat(BRAND.white, { rough: 0.5 }), handR: 0.13 };
  return { body, arms: [makeArm(-1, new THREE.Vector3(-0.56, 1.05, 0), limb), makeArm(1, new THREE.Vector3(0.56, 1.05, 0), limb)], blinkers, extras: {}, propAnchor: new THREE.Vector3(1, 2.6, 0.2) };
}

// 12. Око — a floating orb drone with a lens eye
function buildOrb() {
  const body = new THREE.Group();
  const shell = sphere(new THREE.MeshPhysicalMaterial({ color: '#141A33', metalness: 0.5, roughness: 0.2, clearcoat: 1 }), 0.72); shell.position.y = 1.4; body.add(shell);
  const ring = mesh(new THREE.TorusGeometry(0.36, 0.06, 20, 64), new THREE.MeshPhysicalMaterial({ color: BRAND.blue, metalness: 0.8, roughness: 0.2 })); ring.position.set(0, 1.4, 0.66); body.add(ring);
  const lens = sphere(mat('#05070D', { rough: 0.03, clear: 1 }), 0.31, 0.31, 0.12); lens.position.set(0, 1.4, 0.66); body.add(lens);
  const iris = mesh(new THREE.TorusGeometry(0.15, 0.025, 12, 48), mat('#7FA0FF', { glow: true })); iris.position.set(0, 1.4, 0.77); body.add(iris);
  const pupil = sphere(mat(BRAND.red, { glow: true }), 0.06, 0.06, 0.02); pupil.position.set(0, 1.4, 0.78); body.add(pupil);
  const fin = mesh(chevronGeo(0.36, 0.08), mat(BRAND.blue)); fin.rotation.set(0, Math.PI / 2, Math.PI / 2); fin.position.set(0, 2.14, -0.05); body.add(fin);
  [-1, 1].forEach(k => {
    const t = mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 32), mat(BRAND.navy)); t.rotation.z = Math.PI / 2; t.position.set(k * 0.78, 1.36, 0); body.add(t);
    const g = mesh(new THREE.TorusGeometry(0.12, 0.025, 10, 32), mat('#7FA0FF', { glow: true })); g.rotation.y = Math.PI / 2; g.position.set(k * 0.94, 1.36, 0); body.add(g);
  });
  const halo = mesh(new THREE.TorusGeometry(1.0, 0.018, 8, 96), mat(BRAND.blue, { glow: true })); halo.rotation.x = Math.PI / 2; halo.position.y = 0.92; halo.scale.setScalar(0.85); body.add(halo);
  return { body, arms: NOARMS(), blinkers: [iris], extras: {}, propAnchor: new THREE.Vector3(1, 2.5, 0.2) };
}

// 13. Вандал — graffiti kid with a bandana mask
function buildBandit() {
  const body = new THREE.Group();
  const head = sphere(mat(BRAND.blue), 0.74, 0.7, 0.7); head.position.y = 1.5; body.add(head);
  const band = mesh(new THREE.SphereGeometry(1, 48, 32, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.3), mat(BRAND.red, { rough: 0.75, clear: 0 }));
  band.scale.set(0.76, 0.72, 0.73); band.position.y = 1.5; body.add(band);
  const tip = mesh(new THREE.ConeGeometry(0.28, 0.4, 4), mat(BRAND.red, { rough: 0.75, clear: 0 })); tip.rotation.x = Math.PI; tip.scale.z = 0.25; tip.position.set(0, 1.0, 0.6); body.add(tip);
  [-1, 1].forEach(k => { const t = capsule(mat(BRAND.red, { rough: 0.75, clear: 0 }), 0.05, 0.22); t.position.set(k * 0.12, 1.25, -0.75); t.rotation.set(0.5, 0, k * 0.6); body.add(t); });
  const mark = mesh(chevronGeo(0.22, 0.03), mat(BRAND.white)); mark.rotation.z = Math.PI / 2; mark.position.set(0, 1.93, 0.55); mark.rotation.x = -0.6; body.add(mark);
  const faceGroup = new THREE.Group(); faceGroup.position.set(0, 1.5, 0); body.add(faceGroup);
  const blinkers = makeFace(faceGroup, ellPlacer(0.74, 0.7, 0.7, 0.05), 'cool', { s: 1.15 }).slice(0, 2);
  faceGroup.children.slice(-1)[0].visible = false; // mouth hidden by the bandana
  const torso = mesh(new RoundedBoxGeometry(0.85, 0.62, 0.56, 6, 0.24), mat('#141A33', { rough: 0.7, clear: 0.1 })); torso.position.y = 0.66; body.add(torso);
  const tag = mesh(chevronGeo(0.18, 0.02), mat(BRAND.red)); tag.position.set(-0.18, 0.72, 0.29); body.add(tag);
  [-1, 1].forEach(k => { const leg = capsule(mat('#0E1430'), 0.08, 0.08); leg.position.set(k * 0.22, 0.27, 0); body.add(leg); body.add(sneaker(k * 0.24)); });
  const limb = { len: 0.36, r: 0.08, armMat: mat('#141A33', { rough: 0.7 }), handMat: mat(BRAND.blue), handR: 0.11 };
  const armP = makeArm(1, new THREE.Vector3(0.5, 0.88, 0), limb);
  const can = new THREE.Group();
  const cb = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 32), mat(BRAND.red, { rough: 0.3 })); const cc = mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.07, 24), mat(BRAND.white)); cc.position.y = 0.18; can.add(cb, cc);
  can.position.set(0, -0.5, 0.05); armP.add(can);
  return { body, arms: [makeArm(-1, new THREE.Vector3(-0.5, 0.88, 0), limb), armP], blinkers, extras: {}, propAnchor: new THREE.Vector3(1, 2.5, 0.2) };
}

const BUILDERS = { vectr: buildVectr, bit: buildBit, brace: buildBrace, cursor: buildCursor, owl: buildOwl, rocket: buildRocket, pixel: buildPixel, bug: buildBug, hoodie: buildHoodie, swag: buildSwag, pilot: buildPilot, orb: buildOrb, bandit: buildBandit };

export function buildMascot(id, { emotion = 'happy', pose = 'idle', props } = {}, font = null) {
  const parts = BUILDERS[id](emotion, font);
  const root = new THREE.Group();
  const mover = new THREE.Group(); // jump / bob
  root.add(mover);
  mover.add(parts.body, ...parts.arms);
  if (parts.extras.dashes) mover.add(parts.extras.dashes);
  const propsG = makeProps(props ?? emotion, font, parts.propAnchor); mover.add(propsG);
  root.traverse(o => { if (o.isMesh) o.receiveShadow = false; });
  return { id, root, mover, emotion, pose, props: propsG, ...parts };
}

const POSE = {
  idle:      t => ({ n: -0.22 - 0.04 * Math.sin(t * 2), p: 0.22 + 0.04 * Math.sin(t * 2), lift: 0 }),
  wave:      t => ({ n: -0.25, p: 2.55 + 0.32 * Math.sin(t * 9), lift: 0 }),
  celebrate: t => { const j = Math.abs(Math.sin(t * 3.2)); return { n: -2.45 - 0.15 * j, p: 2.45 + 0.15 * j, lift: 0.32 * j, jump: j }; },
  point:     t => ({ n: -0.22, p: 1.42 + 0.05 * Math.sin(t * 3), lift: 0, tilt: 0.06 })
};

// t in seconds. live=false keeps eyes open (for stills).
export function animateRig(rig, t, live = true) {
  const p = (POSE[rig.pose] || POSE.idle)(t);
  rig.arms[0].rotation.z = p.n;
  rig.arms[1].rotation.z = p.p;
  rig.arms.forEach(a => { a.rotation.x = rig.pose === 'point' && a.userData.side > 0 ? -0.35 : 0.1; });
  const breathe = Math.sin(t * 2.2);
  rig.mover.position.y = p.lift + 0.015 * breathe;
  const sq = p.jump !== undefined ? 1 + 0.05 * (p.jump - 0.5) : 1 + 0.012 * breathe;
  rig.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  rig.mover.rotation.z = p.tilt ? -p.tilt : 0.015 * Math.sin(t * 1.3);
  // blink every ~3.4s
  const ph = (t % 3.4) / 3.4, blink = live && ph > 0.95 ? 0.12 : 1;
  rig.blinkers.forEach(b => (b.scale.y = blink));
  if (rig.id === 'orb') rig.mover.position.y += 0.08 * Math.sin(t * 1.6);
  // props float
  rig.props.userData.items.forEach((it, i) => { it.position.y = (it.userData.y0 ??= it.position.y) + 0.06 * Math.sin(t * 2.4 + i * 1.7); });
  if (rig.extras.dashes) { rig.extras.dashes.visible = rig.pose === 'celebrate'; rig.extras.dashes.position.x = -0.05 * (p.jump || 0); }
  if (rig.extras.flame) rig.extras.flame.scale.set(1, 1 + 0.15 * Math.sin(t * 20), 1);
  if (rig.extras.antenna) rig.extras.antenna.rotation.z = -0.2 + 0.12 * Math.sin(t * 5);
  if (rig.extras.tail) rig.extras.tail.visible = !live || Math.floor(t * 1.6) % 2 === 0;
}
