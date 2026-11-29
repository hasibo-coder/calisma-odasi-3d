import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import * as F from './furniture.js';

const $ = (s) => document.querySelector(s);
const DEG = Math.PI / 180;
const STORE_KEY = 'mersin-oda-3d-v1';
const OPEN_W = 1.0, OPEN_R = 0.15; // giriş boşluğu: arka duvarda, sağ köşeden 15 cm içeride, 1 m genişlik
const CORR = 1.2;                    // giriş koridoru derinliği

const state = { W: 3.0, L: 5.0, H: 2.7, names: ['Kardeş 1', 'Kardeş 2'], night: false, snap: true, decor: true };

/* ---------------- EŞYA KATALOĞU ---------------- */
// w: yerel x genişliği, d: yerel z derinliği (m). "ön" = yerel +z.
const CATALOG = [
  { id: 'deskA', name: () => `${state.names[0]} · çalışma masası`, kind: 'desk', role: 'work', w: 1.2, d: 0.6, h: 0.76, build: () => F.desk({ setup: 'work', owner: state.names[0], accent: '#1e88e5' }) },
  { id: 'deskB', name: () => `${state.names[1]} · çalışma masası`, kind: 'desk', role: 'work', w: 1.2, d: 0.6, h: 0.76, build: () => F.desk({ setup: 'work', owner: state.names[1], accent: '#ff7a3d' }) },
  { id: 'deskC', name: () => 'Lab / prototip tezgâhı', kind: 'desk', role: 'lab', w: 1.2, d: 0.6, h: 0.76, build: () => F.desk({ setup: 'lab' }) },
  { id: 'deskD', name: () => 'Çay ocağı & mola masası', kind: 'desk', role: 'cay', w: 1.2, d: 0.6, h: 0.76, build: () => F.desk({ setup: 'cay' }) },
  { id: 'chairA', name: () => `${state.names[0]} · sandalye`, kind: 'chair', w: 0.55, d: 0.55, h: 1.05, build: () => F.chair(0x3f5f8a) },
  { id: 'chairB', name: () => `${state.names[1]} · sandalye`, kind: 'chair', w: 0.55, d: 0.55, h: 1.05, build: () => F.chair(0x8a5a3f) },
  { id: 'chairC', name: () => 'Lab sandalyesi', kind: 'chair', w: 0.55, d: 0.55, h: 1.05, build: () => F.chair(0x5f6670) },
  { id: 'chairD', name: () => 'Misafir sandalyesi', kind: 'chair', w: 0.55, d: 0.55, h: 1.05, build: () => F.chair(0x4a5059) },
  { id: 'wardrobe', name: () => '3 kapaklı dolap', kind: 'wardrobe', w: 1.8, d: 0.55, h: 2.0, build: () => F.wardrobe() },
  { id: 'rug1', name: () => 'Büyük halı', kind: 'rug', solid: false, w: 1.6, d: 2.3, h: 0.01, build: () => F.rug(1.6, 2.3, 0) },
  { id: 'rug2', name: () => 'Küçük halı', kind: 'rug', solid: false, w: 0.8, d: 1.2, h: 0.01, build: () => F.rug(0.8, 1.2, 1) },
  { id: 'plant', name: () => 'Limon ağacı 🍋', kind: 'deco', w: 0.45, d: 0.45, h: 1.4, build: () => F.lemonTree() },
  { id: 'pouf', name: () => 'Mola pufu', kind: 'deco', w: 0.5, d: 0.5, h: 0.42, build: () => F.pouf() },
  { id: 'trash', name: () => 'Çöp kutusu', kind: 'deco', w: 0.3, d: 0.3, h: 0.33, build: () => F.trashBin() },
];

/* ---------------- DÜZENLER ---------------- */
// [x, z, açı°]. Pencere z=0 duvarında, giriş z=L duvarının sağında, dolap arka-solda.
const LAYOUTS = {
  recommended: (W, L) => ({
    deskA: [W - 0.3, 0.95, -90], chairA: [W - 0.85, 0.95, -90],
    deskB: [W - 0.3, 2.2, -90], chairB: [W - 0.85, 2.2, -90],
    deskC: [0.3, 0.95, 90], chairC: [0.85, 0.95, 90],
    deskD: [0.3, 2.65, 90], chairD: [0.85, 2.65, 90],
    plant: [0.25, 1.8, 0],
    pouf: [1.3, 3.5, 0],
    trash: [0.2, 3.55, 0],
    wardrobe: [0.9, L - 0.275, 180],
    rug1: [W / 2, 1.85, 0],
    rug2: [W - OPEN_R - OPEN_W / 2, L - 0.6, 0],
  }),
  // fotoğraflardan yaklaşık olarak çıkarılan mevcut durum
  photo: (W, L) => ({
    deskA: [1.55, 1.55, 0], chairA: [1.55, 2.1, 0],
    deskB: [0.75, 3.25, 15], chairB: [0.3, 2.65, 80],
    deskC: [W - 0.3, 1.0, -90], chairC: [W - 0.75, 2.45, -60],
    deskD: [W - 0.6, 3.45, -100], chairD: [1.5, 0.55, 180],
    wardrobe: [0.9, L - 0.275, 180],
    rug1: [1.5, 1.4, 0], rug2: [1.6, 3.0, 90],
    trash: [W - 0.25, 2.0, 0],
  }),
};

/* ---------------- SAHNE ---------------- */
const container = $('#view');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 100);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minDistance = 0.8; controls.maxDistance = 14;
const fps = new PointerLockControls(camera, document.body);

const hemi = new THREE.HemisphereLight(0xfff6e8, 0x8a7a66, 1.1);
const ambient = new THREE.AmbientLight(0xffffff, 0.35);
const sun = new THREE.DirectionalLight(0xffe2b8, 2.4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0004;
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 20 });
scene.add(hemi, ambient, sun, sun.target);

let roomGroup = null;
const walls = [];          // {group, p, n}
let ceiling = null, decorGroups = [], ceilLights = [], panelMats = [], skyMat = null;

function disposeTree(o) {
  o.traverse((c) => {
    if (c.geometry) c.geometry.dispose();
    if (c.material) (Array.isArray(c.material) ? c.material : [c.material]).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
  });
}

function onWall(group, obj, wall, along, y) {
  const { W, L } = state;
  if (wall === 'right') { obj.rotation.y = -Math.PI / 2; obj.position.set(W, y, along); }
  if (wall === 'left') { obj.rotation.y = Math.PI / 2; obj.position.set(0, y, along); }
  if (wall === 'window') { obj.rotation.y = 0; obj.position.set(along, y, 0); }
  if (wall === 'back') { obj.rotation.y = Math.PI; obj.position.set(along, y, state.L); }
  group.add(obj);
  return obj;
}

function buildRoom() {
  if (roomGroup) { scene.remove(roomGroup); disposeTree(roomGroup); }
  ceilLights.forEach((l) => scene.remove(l));
  roomGroup = new THREE.Group(); walls.length = 0; decorGroups = []; ceilLights = []; panelMats = [];
  const { W, L, H } = state, T = 0.1;
  const wallMat = F.mat(0xeee3cf, 0.95);
  const ox0 = W - OPEN_R - OPEN_W, ox1 = W - OPEN_R, oh = 2.1;

  // zemin
  const ft = F.woodFloorTex(); ft.repeat.set(W / 1.6, L / 1.6);
  const floorM = new THREE.MeshStandardMaterial({ map: ft, roughness: 0.75 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L + CORR), floorM);
  floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, (L + CORR) / 2); floor.receiveShadow = true;
  roomGroup.add(floor);
  // ızgara (10 cm) – sadece üstten bakışta belirgin
  const grid = new THREE.GridHelper(Math.max(W, L) * 2, Math.max(W, L) * 20, 0x000000, 0x000000);
  grid.material.opacity = 0.05; grid.material.transparent = true; grid.position.set(W / 2, 0.002, L / 2);
  grid.name = 'grid'; roomGroup.add(grid);
  // tabanlık
  const skirt = F.mat(0xffffff, 0.5);

  const mkWall = (p, n) => { const g = new THREE.Group(); roomGroup.add(g); walls.push({ group: g, p, n }); return g; };

  // pencere duvarı (z=0)
  const wW = mkWall(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 1));
  const wx0 = W * 0.22, wx1 = W - 0.15, wy0 = 0.9, wy1 = 2.35;
  wW.add(F.box(wx0, H, T, wallMat, wx0 / 2, H / 2, -T / 2));
  wW.add(F.box(W - wx1, H, T, wallMat, (wx1 + W) / 2, H / 2, -T / 2));
  wW.add(F.box(wx1 - wx0, wy0, T, wallMat, (wx0 + wx1) / 2, wy0 / 2, -T / 2));
  wW.add(F.box(wx1 - wx0, H - wy1, T, wallMat, (wx0 + wx1) / 2, (wy1 + H) / 2, -T / 2));
  const win = F.windowUnit(wx1 - wx0, wy1 - wy0); win.position.set((wx0 + wx1) / 2, (wy0 + wy1) / 2, -0.04); wW.add(win);
  const rad = F.radiator(Math.min(1.6, wx1 - wx0 - 0.2)); rad.position.set((wx0 + wx1) / 2, 0, 0); wW.add(rad);
  skyMat = new THREE.MeshBasicMaterial({ map: F.skyTex(state.night) });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(W * 3, 4), skyMat); sky.position.set(W / 2, 1.4, -2.5); wW.add(sky);
  wW.add(F.box(W, 0.08, 0.015, skirt, W / 2, 0.04, 0.008));

  // sol duvar (x=0)
  const wLft = mkWall(new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0));
  wLft.add(F.box(T, H, L, wallMat, -T / 2, H / 2, L / 2));
  wLft.add(F.box(0.015, 0.08, L, skirt, 0.008, 0.04, L / 2));
  // sağ duvar (x=W)
  const wR = mkWall(new THREE.Vector3(W, 0, 0), new THREE.Vector3(-1, 0, 0));
  wR.add(F.box(T, H, L, wallMat, W + T / 2, H / 2, L / 2));
  wR.add(F.box(0.015, 0.08, L, skirt, W - 0.008, 0.04, L / 2));
  // arka duvar (z=L) + giriş + koridor
  const wB = mkWall(new THREE.Vector3(0, 0, L), new THREE.Vector3(0, 0, -1));
  wB.add(F.box(ox0, H, T, wallMat, ox0 / 2, H / 2, L + T / 2));
  if (W - ox1 > 0.001) wB.add(F.box(W - ox1, H, T, wallMat, (ox1 + W) / 2, H / 2, L + T / 2));
  wB.add(F.box(ox1 - ox0, H - oh, T, wallMat, (ox0 + ox1) / 2, (oh + H) / 2, L + T / 2));
  wB.add(F.box(T, H, CORR, wallMat, ox0 - T / 2, H / 2, L + CORR / 2));
  wB.add(F.box(T, H, CORR, wallMat, ox1 + T / 2, H / 2, L + CORR / 2));
  wB.add(F.box(ox1 - ox0 + 2 * T, H, T, wallMat, (ox0 + ox1) / 2, H / 2, L + CORR + T / 2));
  wB.add(F.box(ox1 - ox0, 0.25, CORR, wallMat, (ox0 + ox1) / 2, H - 0.125, L + CORR / 2)); // asma tavan kutusu
  const door = F.entryDoor(); door.rotation.y = Math.PI; door.position.set((ox0 + ox1) / 2, 0, L + CORR); wB.add(door);

  // kişisel dokunuşlar (duvar süsleri)
  const dR = new THREE.Group(), dL = new THREE.Group(); wR.add(dR); wLft.add(dL); decorGroups.push(dR, dL);
  onWall(dR, F.shelf(2.4), 'right', 1.58, 1.4);
  onWall(dR, F.posterBlueprint(), 'right', 0.95, 1.95);
  onWall(dR, F.posterKizkalesi(), 'right', 2.2, 1.95);
  onWall(dR, F.bagRail(), 'right', Math.min(L - 1.0, 3.85), 1.6);
  onWall(dL, F.whiteboard(state.names), 'left', 0.95, 1.5);
  onWall(dL, F.teaSign(), 'left', 2.65, 1.45);
  decorGroups.forEach((g) => (g.visible = state.decor));

  // tavan + lambalar
  ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, L), F.mat(0xf7f4ee, 1));
  ceiling.rotation.x = Math.PI / 2; ceiling.position.set(W / 2, H, L / 2);
  ceiling = new THREE.Group().add(ceiling);
  roomGroup.add(ceiling);
  [L * 0.3, L * 0.72].forEach((z) => {
    const pm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4dd, emissiveIntensity: 1.2 });
    panelMats.push(pm);
    const p = F.box(0.42, 0.04, 0.42, pm, W / 2, H - 0.02, z); p.castShadow = false; ceiling.add(p);
    const l = new THREE.PointLight(0xfff1dc, 4, 0, 2); l.position.set(W / 2, H - 0.15, z);
    scene.add(l); ceilLights.push(l);
  });

  sun.position.set(W * 0.7, 3.6, -3.2); sun.target.position.set(W / 2, 0, L * 0.45);
  scene.add(roomGroup);
  applyLighting();
}

function applyLighting() {
  const n = state.night;
  scene.background = new THREE.Color(n ? 0x0b1020 : 0xdfe7ee);
  hemi.intensity = n ? 0.25 : 1.1;
  ambient.intensity = n ? 0.15 : 0.35;
  sun.intensity = n ? 0 : 2.4;
  ceilLights.forEach((l) => (l.intensity = n ? 6 : 2.5));
  panelMats.forEach((m) => (m.emissiveIntensity = n ? 2 : 1));
  if (skyMat) { skyMat.map.dispose(); skyMat.map = F.skyTex(n); skyMat.needsUpdate = true; }
}

/* ---------------- EŞYALAR ---------------- */
const items = new Map(); // id -> {def, obj, x, z, rot, visible}

function buildItems() {
  for (const def of CATALOG) {
    const prev = items.get(def.id);
    if (prev) { scene.remove(prev.obj); disposeTree(prev.obj); }
    const obj = def.build();
    obj.userData.itemId = def.id;
    obj.traverse((c) => { if (c.isMesh) c.userData.itemId = def.id; });
    scene.add(obj);
    const it = prev ? Object.assign(prev, { obj }) : { def, obj, x: 0, z: 0, rot: 0, visible: false };
    items.set(def.id, it);
    sync(it);
  }
}
function sync(it) {
  it.obj.position.set(it.x, 0, it.z);
  it.obj.rotation.y = it.rot * DEG;
  it.obj.visible = it.visible;
}
function extents(it) {
  const r = it.rot * DEG, c = Math.cos(r), s = Math.sin(r), hw = it.def.w / 2, hd = it.def.d / 2;
  return [Math.abs(hw * c) + Math.abs(hd * s), Math.abs(hw * s) + Math.abs(hd * c)];
}
function aabb(it, pad = 0) {
  const [ex, ez] = extents(it);
  return { x0: it.x - ex - pad, x1: it.x + ex + pad, z0: it.z - ez - pad, z1: it.z + ez + pad };
}
function zone(cx, cz, w, d, rotDeg) {
  const r = rotDeg * DEG, c = Math.cos(r), s = Math.sin(r);
  const ex = Math.abs(w / 2 * c) + Math.abs(d / 2 * s), ez = Math.abs(w / 2 * s) + Math.abs(d / 2 * c);
  return { x0: cx - ex, x1: cx + ex, z0: cz - ez, z1: cz + ez };
}
const overlap = (a, b, tol = 0.01) => a.x0 < b.x1 - tol && b.x0 < a.x1 - tol && a.z0 < b.z1 - tol && b.z0 < a.z1 - tol;
const front = (it) => ({ x: Math.sin(it.rot * DEG), z: Math.cos(it.rot * DEG) });
const norm = (a) => ((a % 360) + 540) % 360 - 180;

function clampItem(it) {
  const [ex, ez] = extents(it);
  const { W, L } = state;
  it.x = ex * 2 >= W ? W / 2 : Math.min(Math.max(it.x, ex), W - ex);
  it.z = ez * 2 >= L ? L / 2 : Math.min(Math.max(it.z, ez), L - ez);
}

function applyLayout(layout) {
  for (const it of items.values()) {
    const p = layout[it.def.id];
    if (p) { [it.x, it.z, it.rot] = p; it.visible = true; clampItem(it); } else it.visible = false;
    sync(it);
  }
}
function serialize() {
  const layout = {};
  for (const it of items.values()) if (it.visible) layout[it.def.id] = [+it.x.toFixed(3), +it.z.toFixed(3), Math.round(it.rot * 10) / 10];
  return { v: 1, W: state.W, L: state.L, names: [...state.names], decor: state.decor, layout };
}
function load(data) {
  if (!data || !data.layout) return false;
  const sizeChanged = data.W !== state.W || data.L !== state.L || JSON.stringify(data.names) !== JSON.stringify(state.names);
  if (data.W) state.W = clampNum(data.W, 2.2, 6);
  if (data.L) state.L = clampNum(data.L, 3, 8);
  if (Array.isArray(data.names)) state.names = data.names.slice(0, 2).map(String);
  if (typeof data.decor === 'boolean') state.decor = data.decor;
  if (sizeChanged) { buildRoom(); buildItems(); }
  decorGroups.forEach((g) => (g.visible = state.decor));
  applyLayout(data.layout);
  return true;
}
const clampNum = (v, a, b) => Math.min(Math.max(+v || a, a), b);

/* ---------------- DEĞERLENDİRME (OYUN PUANI) ---------------- */
let lastScore = null;
function evaluate(final = true) {
  const { W, L } = state;
  const vis = [...items.values()].filter((i) => i.visible);
  const solids = vis.filter((i) => i.def.solid !== false);
  const notChair = solids.filter((i) => i.def.kind !== 'chair');
  const red = new Set();
  const checks = [];

  // 1) çakışma
  const clash = new Set();
  for (let i = 0; i < solids.length; i++) for (let j = i + 1; j < solids.length; j++) {
    const a = solids[i], b = solids[j];
    const kinds = [a.def.kind, b.def.kind].sort().join();
    if (kinds === 'chair,desk') continue; // sandalye masanın altına girebilir
    if (overlap(aabb(a), aabb(b))) { clash.add(a); clash.add(b); }
  }
  clash.forEach((i) => red.add(i));
  checks.push({ pts: 25, ok: clash.size === 0, label: 'Eşyalar birbirine girmiyor', why: [...clash].map((i) => i.def.name()).join(', ') });

  // 2) giriş ağzı
  const oz = { x0: W - OPEN_R - OPEN_W, x1: W - OPEN_R, z0: L - 0.9, z1: L };
  const doorBlock = solids.filter((i) => overlap(aabb(i), oz));
  doorBlock.forEach((i) => red.add(i));
  checks.push({ pts: 15, ok: !doorBlock.length, label: 'Giriş ağzı 90 cm boş', why: doorBlock.map((i) => i.def.name()).join(', ') });

  // 3) dolap kapakları
  const wd = items.get('wardrobe');
  let wdOk = true, wdWhy = '';
  if (wd.visible) {
    const f = front(wd);
    const zz = zone(wd.x + f.x * (wd.def.d / 2 + 0.3), wd.z + f.z * (wd.def.d / 2 + 0.3), wd.def.w, 0.6, wd.rot);
    const bl = solids.filter((i) => i !== wd && overlap(aabb(i), zz));
    bl.forEach((i) => red.add(i));
    wdOk = !bl.length; wdWhy = bl.map((i) => i.def.name()).join(', ');
  }
  checks.push({ pts: 15, ok: wdOk, label: 'Dolap kapakları rahat açılıyor (60 cm)', why: wdWhy });

  // 4) yürüme yolu (60 cm) – ızgara üzerinde BFS
  const works = vis.filter((i) => i.def.role === 'work');
  const targets = works.map((d) => { const f = front(d); return { x: d.x + f.x * (d.def.d / 2 + 0.35), z: d.z + f.z * (d.def.d / 2 + 0.35) }; });
  const reach = pathCheck(notChair, targets);
  const pathOk = works.length === 2 && reach.every(Boolean);
  checks.push({ pts: 20, ok: pathOk, label: 'Girişten iki çalışma masasına 60 cm yol', why: works.length < 2 ? 'çalışma masası depoda' : works.filter((_, k) => !reach[k]).map((i) => i.def.name()).join(', ') });

  // 5) sandalye arkası
  let backOk = works.length === 2, backWhy = [];
  for (const d of works) {
    const f = front(d);
    const zz = zone(d.x + f.x * (d.def.d / 2 + 0.4), d.z + f.z * (d.def.d / 2 + 0.4), d.def.w, 0.8, d.rot);
    const bl = notChair.filter((i) => i !== d && overlap(aabb(i), zz));
    if (bl.length) { backOk = false; bl.forEach((i) => { red.add(i); backWhy.push(i.def.name()); }); }
  }
  checks.push({ pts: 10, ok: backOk, label: 'Sandalye arkasında 80 cm hareket alanı', why: backWhy.join(', ') });

  // 6) gün ışığı
  const lightBad = works.filter((d) => d.z > Math.min(2.8, L * 0.6) || Math.abs(front(d).z) > 0.71);
  checks.push({ pts: 15, ok: works.length === 2 && !lightBad.length, label: 'Gün ışığı yandan geliyor (ekranda parlama yok)', why: lightBad.map((i) => i.def.name()).join(', ') });

  // renklendirme
  for (const it of items.values()) setTint(it, red.has(it));
  const score = checks.reduce((s, c) => s + (c.ok ? c.pts : 0), 0);
  renderScore(score, checks);
  if (final && lastScore !== null && score === 100 && lastScore < 100) celebrate();
  if (final) lastScore = score;
  return { score, checks };
}

function pathCheck(obstacles, targets) {
  const { W, L } = state, cs = 0.05, R = 0.3;
  const nx = Math.ceil(W / cs), nz = Math.ceil(L / cs);
  const blocked = new Uint8Array(nx * nz);
  const boxes = obstacles.map((i) => aabb(i, R));
  const ox0 = W - OPEN_R - OPEN_W + R, ox1 = W - OPEN_R - R;
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const px = (ix + 0.5) * cs, pz = (iz + 0.5) * cs;
    let b = px < R || px > W - R || pz < R || (pz > L - R && !(px >= ox0 && px <= ox1));
    if (!b) for (const q of boxes) if (px > q.x0 && px < q.x1 && pz > q.z0 && pz < q.z1) { b = true; break; }
    blocked[iz * nx + ix] = b ? 1 : 0;
  }
  const cell = (p) => Math.min(nz - 1, Math.max(0, Math.floor(p.z / cs))) * nx + Math.min(nx - 1, Math.max(0, Math.floor(p.x / cs)));
  const seen = new Uint8Array(nx * nz);
  const start = cell({ x: W - OPEN_R - OPEN_W / 2, z: L - 0.03 });
  if (!blocked[start]) {
    const q = [start]; seen[start] = 1;
    while (q.length) {
      const c = q.pop(), x = c % nx, z = (c / nx) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Z = z + dz;
        if (X < 0 || Z < 0 || X >= nx || Z >= nz) continue;
        const k = Z * nx + X;
        if (!seen[k] && !blocked[k]) { seen[k] = 1; q.push(k); }
      }
    }
  }
  return targets.map((t) => !!seen[cell(t)]);
}

function setTint(it, on) {
  it.obj.traverse((c) => {
    if (!c.isMesh || !c.material || !c.material.emissive) return;
    if (c.userData.baseEm === undefined) c.userData.baseEm = c.material.emissive.getHex();
    c.material.emissive.setHex(on ? 0x8a0000 : c.userData.baseEm);
  });
}

/* ---------------- ARAYÜZ ---------------- */
function renderScore(score, checks) {
  $('#score').textContent = score;
  $('#scoreBar').style.width = score + '%';
  $('#scoreBar').style.background = score === 100 ? 'var(--lemon)' : score >= 70 ? 'var(--sea)' : 'var(--sunset)';
  $('#checks').innerHTML = checks.map((c) => `
    <li class="${c.ok ? 'ok' : 'bad'}"><span>${c.ok ? '✔' : '✖'}</span>
      <div><b>${c.label}</b> <em>+${c.pts}</em>${!c.ok && c.why ? `<small>Sorun: ${esc(c.why)}</small>` : ''}</div></li>`).join('');
  const badge = score === 100 ? '🏆 Usta Mimar' : score >= 85 ? '🍋 Mersin işi temiz' : score >= 60 ? '🛠️ Kalfa' : '📦 Taşınma günü';
  $('#badge').textContent = badge;
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let toastT = 0;
function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms);
}
function celebrate() {
  toast('🏆 100/100! Mersin’in en verimli mühendis odası. Gel gari çay içek ☕', 4500);
  const c = $('#confetti'); c.innerHTML = '';
  const cols = ['#ffd23f', '#00a3b4', '#ff7a3d', '#ffffff', '#2e7d32'];
  for (let i = 0; i < 70; i++) {
    const s = document.createElement('i');
    s.style.left = Math.random() * 100 + '%'; s.style.background = cols[i % cols.length];
    s.style.animationDelay = Math.random() * 0.6 + 's'; s.style.transform = `rotate(${Math.random() * 360}deg)`;
    c.appendChild(s);
  }
  setTimeout(() => (c.innerHTML = ''), 3500);
}

let selected = null;
const selBox = new THREE.Box3Helper(new THREE.Box3(), 0xffd23f);
selBox.visible = false; scene.add(selBox);

function select(id) {
  selected = id ? items.get(id) : null;
  updateSelUI();
}
function updateSelUI() {
  const el = $('#sel');
  if (!selected || !selected.visible) { selBox.visible = false; el.innerHTML = '<p class="muted">Bir eşyaya tıkla ya da sürükle. Seçince burada döndürme ve depoya kaldırma düğmeleri çıkar.</p>'; return; }
  const it = selected, d = it.def;
  selBox.box.setFromObject(it.obj); selBox.visible = true;
  el.innerHTML = `
    <h3>${esc(d.name())}</h3>
    <p class="muted">${Math.round(d.w * 100)} × ${Math.round(d.d * 100)} × ${Math.round(d.h * 100)} cm · konum (${it.x.toFixed(2)}, ${it.z.toFixed(2)}) m · ${Math.round(norm(it.rot))}°</p>
    <div class="row">
      <button data-act="rot" data-v="-90">⟲ 90°</button>
      <button data-act="rot" data-v="90">⟳ 90°</button>
      <button data-act="rot" data-v="-15">↺ 15°</button>
      <button data-act="rot" data-v="15">↻ 15°</button>
      <button data-act="store">📦 Depoya</button>
    </div>`;
}
$('#sel').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || !selected) return;
  if (b.dataset.act === 'rot') rotateSel(+b.dataset.v);
  if (b.dataset.act === 'store') storeSel();
});
function rotateSel(deg) {
  if (!selected) return;
  pushHistory();
  selected.rot = norm(selected.rot + deg);
  clampItem(selected); sync(selected); afterChange();
}
function storeSel() {
  if (!selected) return;
  pushHistory();
  selected.visible = false; sync(selected);
  toast(`📦 ${selected.def.name()} depoya kaldırıldı`);
  selected = null; afterChange();
}
function renderStorage() {
  const hidden = [...items.values()].filter((i) => !i.visible);
  $('#storage').innerHTML = hidden.length
    ? hidden.map((i) => `<button data-id="${i.def.id}">＋ ${esc(i.def.name())}</button>`).join('')
    : '<p class="muted">Depo boş — her şey odada.</p>';
}
$('#storage').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-id]'); if (!b) return;
  pushHistory();
  const it = items.get(b.dataset.id);
  it.visible = true; it.x = state.W / 2; it.z = state.L / 2; clampItem(it); sync(it);
  select(it.def.id); afterChange();
  toast('Eşya odanın ortasına kondu — sürükleyip yerleştir.');
});

function afterChange() {
  evaluate(); updateSelUI(); renderStorage(); autosave();
}

/* ---------------- GEÇMİŞ / KAYIT ---------------- */
const history = [];
function pushHistory() { history.push(JSON.stringify(serialize())); if (history.length > 60) history.shift(); }
function undo() {
  const s = history.pop(); if (!s) { toast('Geri alınacak adım yok'); return; }
  load(JSON.parse(s)); select(null); afterChange();
}
function readStore() { try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); } catch { return {}; } }
function writeStore(o) { try { localStorage.setItem(STORE_KEY, JSON.stringify(o)); } catch { /* tarayıcı izin vermiyorsa sessiz geç */ } }
function autosave() { const s = readStore(); s.current = serialize(); writeStore(s); }

$('#saveSlot').addEventListener('click', () => {
  const n = $('#slot').value, s = readStore(); s.slots = s.slots || {};
  s.slots[n] = { ...serialize(), at: new Date().toLocaleString('tr-TR') }; writeStore(s);
  toast(`💾 Slot ${n} kaydedildi`); renderSlots();
});
$('#loadSlot').addEventListener('click', () => {
  const n = $('#slot').value, s = readStore();
  if (!s.slots || !s.slots[n]) { toast(`Slot ${n} boş`); return; }
  pushHistory(); load(s.slots[n]); select(null); afterChange(); syncSettingsUI(); toast(`📂 Slot ${n} yüklendi`);
});
function renderSlots() {
  const s = readStore().slots || {};
  [...$('#slot').options].forEach((o) => { o.textContent = `Slot ${o.value}${s[o.value] ? ' · ' + s[o.value].at : ' · boş'}`; });
}
$('#export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(serialize(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'oda-duzeni.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$('#importFile').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) return;
  try { const d = JSON.parse(await f.text()); pushHistory(); if (!load(d)) throw 0; select(null); afterChange(); syncSettingsUI(); toast('📥 Düzen içe aktarıldı'); }
  catch { toast('Bu dosya okunamadı'); }
  e.target.value = '';
});

/* ---------------- KAMERA / MODLAR ---------------- */
let mode = 'orbit';
function view3D() {
  const { W, L } = state;
  camera.position.set(-1.9, 3.9, -1.3);
  controls.target.set(W / 2, 0.6, L / 2); controls.update();
}
function viewTop() {
  const { W, L } = state;
  camera.position.set(W / 2, Math.max(W, L) * 1.55 + 1, L / 2 + 0.01);
  controls.target.set(W / 2, 0, L / 2); controls.update();
}
const keys = {};
let saved = null;
function startWalk() {
  if (matchMedia('(pointer: coarse)').matches) { toast('Gezinti modu klavye + fare ister (bilgisayarda dene).'); return; }
  if (mode === 'fps') { stopWalk(); return; }
  saved = { p: camera.position.clone(), t: controls.target.clone() };
  const { W, L } = state;
  camera.position.set(W - OPEN_R - OPEN_W / 2, 1.62, L + 0.7);
  camera.lookAt(W / 2, 1.3, 0);
  mode = 'fps'; controls.enabled = false; document.body.classList.add('walking'); select(null);
  $('#btnWalk').textContent = '🧭 Gezintiden çık';
  try { const p = fps.lock(); if (p && p.catch) p.catch(() => { }); } catch { /* kilit yoksa sürükleyerek bakılır */ }
  toast('W A S D ile yürü · fareyle (ya da sürükleyerek) etrafa bak · Esc ile çık', 3500);
}
let walkLock = false;
function stopWalk() {
  if (mode !== 'fps') return;
  if (walkLock) { fps.unlock(); return; } // unlock olayı buraya geri döner
  mode = 'orbit'; controls.enabled = true; document.body.classList.remove('walking');
  $('#btnWalk').textContent = '🚶 İçinde gez';
  if (saved) { camera.position.copy(saved.p); controls.target.copy(saved.t); controls.update(); }
}
fps.addEventListener('lock', () => { walkLock = true; });
fps.addEventListener('unlock', () => { walkLock = false; stopWalk(); });
const lookE = new THREE.Euler(0, 0, 0, 'YXZ');
let lookPrev = null;
window.addEventListener('pointerdown', (e) => { if (mode === 'fps' && !walkLock && e.target === renderer.domElement) lookPrev = { x: e.clientX, y: e.clientY }; });
window.addEventListener('pointerup', () => { lookPrev = null; });
window.addEventListener('pointermove', (e) => {
  if (mode !== 'fps' || walkLock || !lookPrev) return;
  lookE.setFromQuaternion(camera.quaternion);
  lookE.y += (e.clientX - lookPrev.x) * 0.005;
  lookE.x = Math.max(-1.4, Math.min(1.4, lookE.x + (e.clientY - lookPrev.y) * 0.005));
  camera.quaternion.setFromEuler(lookE);
  lookPrev = { x: e.clientX, y: e.clientY };
});
function walkStep(dt) {
  const sp = (keys.ShiftLeft || keys.ShiftRight ? 2.6 : 1.5) * dt;
  const f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize();
  const r = new THREE.Vector3(-f.z, 0, f.x);
  const mv = new THREE.Vector3();
  if (keys.KeyW || keys.ArrowUp) mv.add(f);
  if (keys.KeyS || keys.ArrowDown) mv.sub(f);
  if (keys.KeyD || keys.ArrowRight) mv.add(r);
  if (keys.KeyA || keys.ArrowLeft) mv.sub(r);
  if (!mv.lengthSq()) return;
  mv.normalize().multiplyScalar(sp);
  const p = camera.position;
  if (canStand(p.x + mv.x, p.z)) p.x += mv.x;
  if (canStand(p.x, p.z + mv.z)) p.z += mv.z;
}
function canStand(x, z) {
  const { W, L } = state, r = 0.2;
  const inRoom = x > r && x < W - r && z > r && z < L - r;
  const ox0 = W - OPEN_R - OPEN_W, ox1 = W - OPEN_R;
  const inCorr = x > ox0 + r && x < ox1 - r && z >= L - r - 0.01 && z < L + CORR - r;
  if (!inRoom && !inCorr) return false;
  for (const it of items.values()) {
    if (!it.visible || it.def.solid === false || it.def.kind === 'chair') continue;
    const b = aabb(it, r);
    if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return false;
  }
  return true;
}

/* ---------------- FARE / DOKUNMATİK ---------------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
let drag = null, downAt = null;

function setNdc(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
function pick(e) {
  setNdc(e);
  const objs = [...items.values()].filter((i) => i.visible).map((i) => i.obj);
  const hits = ray.intersectObjects(objs, true);
  // halıyı ancak başka eşya yoksa seç
  const solid = hits.find((h) => items.get(h.object.userData.itemId)?.def.kind !== 'rug');
  const h = solid || hits[0];
  return h ? h.object.userData.itemId : null;
}
function floorPoint(e) { setNdc(e); const p = new THREE.Vector3(); return ray.ray.intersectPlane(floorPlane, p) ? p : null; }

container.addEventListener('pointerdown', (e) => {
  if (mode !== 'orbit' || e.button !== 0) return;
  downAt = { x: e.clientX, y: e.clientY };
  const id = pick(e);
  if (!id) return;
  const p = floorPoint(e); if (!p) return;
  const it = items.get(id);
  select(id);
  drag = { it, ox: it.x - p.x, oz: it.z - p.z, moved: false, snap: JSON.stringify(serialize()) };
  controls.enabled = false;
  e.stopPropagation();
  container.classList.add('dragging');
}, true);

window.addEventListener('pointermove', (e) => {
  if (mode !== 'orbit') return;
  if (drag) {
    const p = floorPoint(e); if (!p) return;
    const it = drag.it;
    let x = p.x + drag.ox, z = p.z + drag.oz;
    if (state.snap) { x = Math.round(x / 0.05) * 0.05; z = Math.round(z / 0.05) * 0.05; }
    if (x !== it.x || z !== it.z) {
      it.x = x; it.z = z; clampItem(it); sync(it); drag.moved = true;
      it.obj.position.y = 0.015;
      evaluate(false); updateSelUI();
    }
    return;
  }
  if (e.target !== renderer.domElement) return;
  const id = pick(e);
  const tip = $('#tip');
  container.style.cursor = id ? 'grab' : '';
  if (id) { tip.textContent = items.get(id).def.name(); tip.style.left = e.clientX + 14 + 'px'; tip.style.top = e.clientY + 12 + 'px'; tip.hidden = false; }
  else tip.hidden = true;
});
window.addEventListener('pointerup', (e) => {
  if (drag) {
    const it = drag.it; it.obj.position.y = 0;
    if (drag.moved) { history.push(drag.snap); if (history.length > 60) history.shift(); }
    drag = null; controls.enabled = mode === 'orbit';
    container.classList.remove('dragging');
    afterChange();
    return;
  }
  if (downAt && mode === 'orbit' && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < 4 && e.target === renderer.domElement) select(null);
  downAt = null;
});

window.addEventListener('keydown', (e) => {
  if (e.target.matches?.('input, textarea, select')) return;
  keys[e.code] = true;
  if (mode === 'fps') { if (e.code === 'Escape') stopWalk(); return; }
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); undo(); return; }
  if (e.code === 'KeyR') rotateSel(e.shiftKey ? -90 : 90);
  if (e.code === 'KeyQ') rotateSel(-15);
  if (e.code === 'KeyE') rotateSel(15);
  if (e.code === 'Delete' || e.code === 'Backspace') storeSel();
  if (e.code === 'Escape') select(null);
  if (e.code === 'KeyT') viewTop();
  if (e.code === 'KeyV') view3D();
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

/* ---------------- ÜST MENÜ ---------------- */
$('#btnRec').addEventListener('click', () => {
  pushHistory(); state.decor = true; decorGroups.forEach((g) => (g.visible = true)); $('#decor').checked = true;
  applyLayout(LAYOUTS.recommended(state.W, state.L)); select(null); afterChange(); toast('🏠 Önerilen düzen yüklendi');
});
$('#btnPhoto').addEventListener('click', () => {
  pushHistory(); state.decor = false; decorGroups.forEach((g) => (g.visible = false)); $('#decor').checked = false;
  applyLayout(LAYOUTS.photo(state.W, state.L)); select(null); afterChange(); toast('📷 Fotoğraftaki (yaklaşık) mevcut düzen');
});
$('#btn3d').addEventListener('click', view3D);
$('#btnTop').addEventListener('click', viewTop);
$('#btnWalk').addEventListener('click', startWalk);
$('#btnNight').addEventListener('click', () => { state.night = !state.night; applyLighting(); $('#btnNight').textContent = state.night ? '☀️ Gündüz' : '🌙 Gece'; });
$('#btnUndo').addEventListener('click', undo);
$('#decor').addEventListener('change', (e) => { state.decor = e.target.checked; decorGroups.forEach((g) => (g.visible = state.decor)); autosave(); });
$('#snap').addEventListener('change', (e) => { state.snap = e.target.checked; });
$('#panelToggle').addEventListener('click', () => document.body.classList.toggle('panel-closed'));
$('#helpClose').addEventListener('click', () => { $('#help').hidden = true; try { localStorage.setItem(STORE_KEY + '-help', '1'); } catch { } });
$('#btnHelp').addEventListener('click', () => { $('#help').hidden = false; });

// ayarlar
function syncSettingsUI() {
  $('#setW').value = state.W; $('#setL').value = state.L;
  $('#name1').value = state.names[0]; $('#name2').value = state.names[1];
}
$('#applySettings').addEventListener('click', () => {
  pushHistory();
  state.W = clampNum($('#setW').value, 2.2, 6); state.L = clampNum($('#setL').value, 3, 8);
  state.names = [$('#name1').value.trim() || 'Kardeş 1', $('#name2').value.trim() || 'Kardeş 2'];
  buildRoom(); buildItems();
  for (const it of items.values()) { clampItem(it); sync(it); }
  syncSettingsUI(); select(null); afterChange(); view3D();
  toast('⚙️ Oda güncellendi');
});

/* ---------------- DÖNGÜ ---------------- */
function resize() {
  const w = container.clientWidth, h = container.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(container);

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (mode === 'fps') walkStep(dt); else controls.update();
  const cp = camera.position;
  for (const w of walls) w.group.visible = mode === 'fps' || cp.clone().sub(w.p).dot(w.n) > 0;
  if (ceiling) ceiling.visible = mode === 'fps' || cp.y < state.H - 0.05;
  if (selBox.visible && selected) selBox.box.setFromObject(selected.obj);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

/* ---------------- BAŞLAT ---------------- */
function init() {
  const s = readStore();
  if (s.current && s.current.W) { state.W = clampNum(s.current.W, 2.2, 6); state.L = clampNum(s.current.L, 3, 8); if (Array.isArray(s.current.names)) state.names = s.current.names; if (typeof s.current.decor === 'boolean') state.decor = s.current.decor; }
  buildRoom(); buildItems();
  if (s.current && s.current.layout) applyLayout(s.current.layout); else applyLayout(LAYOUTS.recommended(state.W, state.L));
  decorGroups.forEach((g) => (g.visible = state.decor)); $('#decor').checked = state.decor;
  syncSettingsUI(); renderSlots(); resize(); view3D();
  select(null); evaluate(); renderStorage();
  try { if (localStorage.getItem(STORE_KEY + '-help')) $('#help').hidden = true; } catch { }
  frame();
  // test/hata ayıklama kancası
  window.__oda = { state, items, evaluate, serialize, load, LAYOUTS, applyLayout, afterChange };
}
init();
