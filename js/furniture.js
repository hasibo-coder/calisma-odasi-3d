// Eşya ve doku üreticileri. Her eşya yerel koordinatta kurulur:
// zemin y=0, merkez (0,0), "ön" yüz +z yönünde (masada oturulan taraf).
// Duvar süsleri: duvar yüzeyi z=0, süs +z yönüne (odanın içine) bakar.
import * as THREE from 'three';

export function mat(color, r = 0.65, m = 0, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m, ...extra });
}
export function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  me.position.set(x, y, z);
  me.castShadow = true; me.receiveShadow = true;
  return me;
}
export function cyl(rt, rb, h, material, x = 0, y = 0, z = 0, seg = 24) {
  const me = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  me.position.set(x, y, z);
  me.castShadow = true; me.receiveShadow = true;
  return me;
}
function sphere(r, material, x = 0, y = 0, z = 0) {
  const me = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), material);
  me.position.set(x, y, z); me.castShadow = true;
  return me;
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function picture(w, h, tex, z = 0.012) {
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
  me.position.z = z;
  return me;
}
// küçük deterministik rastgele (her açılışta aynı görünüm)
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/* ---------------- DOKULAR ---------------- */
export function woodFloorTex() {
  const t = canvasTex(512, 512, (g, w, h) => {
    const r = rng(7);
    const ph = 64;
    for (let y = 0; y < h; y += ph) {
      let x = -Math.floor(r() * 300);
      while (x < w) {
        const len = 260 + r() * 200;
        const v = 205 + Math.floor(r() * 22);
        g.fillStyle = `rgb(${v + 12},${v + 2},${v - 18})`;
        g.fillRect(x, y, len, ph);
        g.strokeStyle = 'rgba(120,100,80,.10)';
        for (let k = 0; k < 6; k++) { g.beginPath(); const yy = y + 6 + r() * (ph - 12); g.moveTo(x, yy); g.bezierCurveTo(x + len * .3, yy + 3, x + len * .6, yy - 3, x + len, yy); g.stroke(); }
        g.fillStyle = 'rgba(90,70,50,.35)'; g.fillRect(x, y, 2, ph);
        x += len;
      }
      g.fillStyle = 'rgba(90,70,50,.35)'; g.fillRect(0, y, w, 2);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function skyTex(night) {
  return canvasTex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    if (night) { gr.addColorStop(0, '#0b1430'); gr.addColorStop(1, '#27305a'); }
    else { gr.addColorStop(0, '#7ec8f2'); gr.addColorStop(.75, '#d6efff'); gr.addColorStop(1, '#f6e6c8'); }
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // karşı apartmanlar
    const r = rng(3);
    for (let x = 0; x < w;) {
      const bw = 50 + r() * 70, bh = 60 + r() * 110;
      g.fillStyle = night ? '#141a33' : `hsl(${30 + r() * 20},25%,${70 + r() * 12}%)`;
      g.fillRect(x, h - bh, bw - 4, bh);
      for (let wy = h - bh + 10; wy < h - 10; wy += 18) for (let wx = x + 6; wx < x + bw - 14; wx += 16) {
        g.fillStyle = night ? (r() > .55 ? '#ffd27a' : '#1f2747') : 'rgba(60,90,120,.45)';
        g.fillRect(wx, wy, 8, 10);
      }
      x += bw;
    }
    if (night) { g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(w * .8, 40, 14, 0, 7); g.fill(); }
  });
}

function blindsTex() {
  return canvasTex(128, 256, (g, w, h) => {
    for (let y = 0; y < h; y += 16) {
      g.fillStyle = '#c9785a'; g.fillRect(0, y, w, 10);
      g.fillStyle = 'rgba(240,190,160,.55)'; g.fillRect(0, y + 10, w, 6);
    }
  });
}

function rugTex(variant) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = variant ? '#d9c7a1' : '#d4c4a0'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#a4825a'; g.lineWidth = 14; g.strokeRect(18, 18, w - 36, h - 36);
    g.strokeStyle = '#c3a77c'; g.lineWidth = 4; g.strokeRect(44, 44, w - 88, h - 88);
    const r = rng(variant ? 11 : 5);
    for (let i = 0; i < 26; i++) {
      const x = 70 + r() * (w - 140), y = 70 + r() * (h - 140);
      g.fillStyle = r() > .5 ? '#8f5f3a' : '#6d7f6a';
      g.save(); g.translate(x, y); g.rotate(r() * 3);
      for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.fillRect(-2, 0, 4, 12); }
      g.restore();
    }
  });
}

function screenTex(owner, accent) {
  return canvasTex(512, 300, (g, w, h) => {
    g.fillStyle = '#1b1d2b'; g.fillRect(0, 0, w, h);
    g.fillStyle = accent; g.fillRect(0, 0, w, 26);
    g.fillStyle = '#fff'; g.font = 'bold 16px sans-serif'; g.fillText(`${owner} · proje.py`, 12, 18);
    const r = rng(owner.length * 31 + 7);
    const cols = ['#7aa2f7', '#9ece6a', '#e0af68', '#bb9af7', '#f7768e', '#7dcfff'];
    for (let y = 44; y < h - 10; y += 16) {
      let x = 14 + Math.floor(r() * 4) * 18;
      const n = 1 + Math.floor(r() * 4);
      for (let k = 0; k < n; k++) { const len = 20 + r() * 90; g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, y, len, 7); x += len + 8; }
    }
  });
}

function nameplateTex(text, accent) {
  return canvasTex(256, 72, (g, w, h) => {
    g.fillStyle = '#20232a'; g.fillRect(0, 0, w, h);
    g.fillStyle = accent; g.fillRect(0, h - 10, w, 10);
    g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 - 4, w - 16);
  });
}

function kizkalesiTex() {
  return canvasTex(512, 360, (g, w, h) => {
    const hz = h * .6;
    let gr = g.createLinearGradient(0, 0, 0, hz);
    gr.addColorStop(0, '#ff7a3d'); gr.addColorStop(.6, '#ffb26b'); gr.addColorStop(1, '#ffe0a3');
    g.fillStyle = gr; g.fillRect(0, 0, w, hz);
    g.fillStyle = '#fff1b8'; g.beginPath(); g.arc(w * .25, hz - 8, 34, Math.PI, 0); g.fill();
    gr = g.createLinearGradient(0, hz, 0, h);
    gr.addColorStop(0, '#1497b5'); gr.addColorStop(1, '#0a4f6b');
    g.fillStyle = gr; g.fillRect(0, hz, w, h - hz);
    g.strokeStyle = 'rgba(255,230,170,.6)'; g.lineWidth = 2;
    for (let i = 0; i < 9; i++) { g.beginPath(); const y = hz + 8 + i * 9; g.moveTo(w * .18 - i * 3, y); g.lineTo(w * .32 + i * 3, y); g.stroke(); }
    // ada + kale
    g.fillStyle = '#4b3a2f'; g.beginPath(); g.ellipse(w * .62, hz + 4, 120, 14, 0, 0, 7); g.fill();
    g.fillStyle = '#7a5a45';
    const x0 = w * .45, x1 = w * .79, top = hz - 52;
    g.fillRect(x0, top, x1 - x0, 52);
    for (let x = x0; x < x1; x += 12) g.fillRect(x, top - 8, 7, 8);
    [[x0 - 6, 22], [w * .6, 30], [x1 - 16, 22]].forEach(([tx, tw]) => {
      g.fillRect(tx, top - 30, tw, 30);
      for (let k = 0; k < tw; k += 8) g.fillRect(tx + k, top - 38, 5, 8);
    });
    g.fillStyle = '#3a2a20'; for (let x = x0 + 14; x < x1 - 10; x += 26) g.fillRect(x, top + 18, 5, 10);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h - 74, w, 74);
    g.fillStyle = '#fff'; g.font = 'bold 54px sans-serif'; g.textAlign = 'center';
    g.fillText('MERSİN', w / 2, h - 26);
    g.font = '18px sans-serif'; g.fillStyle = '#ffe08a';
    g.fillText('Kızkalesi · Akdeniz’in incisi · 33', w / 2, h - 6);
  });
}

function blueprintTex() {
  return canvasTex(512, 360, (g, w, h) => {
    g.fillStyle = '#0d3b66'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1;
    for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = '#e8f4ff'; g.lineWidth = 2.5;
    const gear = (cx, cy, R, n) => {
      g.beginPath();
      for (let i = 0; i < n * 2; i++) {
        const a = i / (n * 2) * Math.PI * 2, rr = i % 2 ? R : R + 12;
        const a2 = (i + 1) / (n * 2) * Math.PI * 2;
        g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        g.lineTo(cx + Math.cos(a2) * rr, cy + Math.sin(a2) * rr);
      }
      g.closePath(); g.stroke();
      g.beginPath(); g.arc(cx, cy, R * .35, 0, 7); g.stroke();
    };
    gear(150, 170, 70, 12); gear(262, 120, 40, 8);
    g.fillStyle = '#e8f4ff'; g.font = '20px monospace';
    g.fillText('F = m · a', 330, 150); g.fillText('σ = F / A', 330, 182); g.fillText('çay ∝ verim', 330, 214);
    g.strokeRect(10, h - 62, w - 20, 52);
    g.font = 'bold 18px sans-serif';
    g.fillText('MÜHENDİS KARDEŞLER Ar-Ge', 22, h - 38);
    g.font = '14px sans-serif'; g.fillText('Ölçek 1:1 · Rev. 33 · Çizen: deli fikirler', 22, h - 18);
  });
}

function whiteboardTex(names) {
  return canvasTex(600, 400, (g, w, h) => {
    g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, w, h);
    g.font = 'bold 40px "Comic Sans MS", cursive, sans-serif';
    g.fillStyle = '#d32f2f'; g.fillText('SPRINT #33', 24, 56);
    g.font = '28px "Comic Sans MS", cursive, sans-serif';
    g.fillStyle = '#2e7d32'; g.fillText('✔ çay demlendi', 30, 110);
    g.fillStyle = '#1565c0'; g.fillText('☐ prototip v2 test', 30, 152); g.fillText('☐ müşteri demosu', 30, 194);
    g.fillStyle = '#6a1b9a'; g.fillText(`${names[0]} ⚔ ${names[1]}`, 30, 246);
    g.fillStyle = '#ef6c00'; g.fillText('deli fikir → mühendislik → 🚀', 30, 300);
    // limon çizimi
    g.strokeStyle = '#f9a825'; g.lineWidth = 5; g.beginPath(); g.ellipse(500, 90, 52, 38, -.3, 0, 7); g.stroke();
    g.strokeStyle = '#2e7d32'; g.beginPath(); g.moveTo(540, 50); g.quadraticCurveTo(570, 30, 580, 56); g.stroke();
    g.fillStyle = '#444'; g.font = '20px sans-serif'; g.fillText('Mersin limonu = motivasyon', 330, 370);
  });
}

function signTex() {
  return canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = '#00838f'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffd23f'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#ffd23f'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center';
    g.fillText('Gel gari, çay demlendi! ☕', w / 2, 74, w - 40);
    g.fillStyle = '#fff'; g.font = '24px sans-serif'; g.fillText('Mola köşesi · Mersin usulü', w / 2, 120);
  });
}

function plateTex() {
  return canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1e40af'; g.fillRect(0, 0, 26, h);
    g.fillStyle = '#fff'; g.font = 'bold 14px sans-serif'; g.fillText('TR', 3, 52);
    g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = '#111'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('33 MRS 33', 140, 47);
  });
}

function cezeryeTex() {
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#ff8f00'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('CEZERYE', w / 2, 62);
    g.font = '22px sans-serif'; g.fillText('Mersin · Tarsus', w / 2, 100);
  });
}

/* ---------------- EŞYALAR ---------------- */
const WHITE = 0xf4f4f1, BLACK = 0x23252a;

export function desk({ setup, owner = '', accent = '#1e88e5' } = {}) {
  const g = new THREE.Group();
  const top = mat(WHITE, 0.45), metal = mat(BLACK, 0.5, 0.6);
  g.add(box(1.2, 0.03, 0.6, top, 0, 0.745, 0));
  for (const sx of [-0.57, 0.57]) {
    for (const sz of [-0.27, 0.27]) g.add(box(0.035, 0.73, 0.035, metal, sx, 0.365, sz));
    g.add(box(0.03, 0.03, 0.58, metal, sx, 0.71, 0));
    g.add(box(0.03, 0.03, 0.58, metal, sx, 0.15, 0));
  }
  g.add(box(1.14, 0.03, 0.03, metal, 0, 0.15, -0.27));
  g.add(box(1.14, 0.03, 0.03, metal, 0, 0.71, -0.27));
  const Y = 0.76;
  if (setup === 'work') {
    const dark = mat(0x1a1a1f, 0.4, 0.2);
    g.add(box(0.22, 0.015, 0.16, dark, 0, Y + 0.008, -0.19));
    g.add(box(0.04, 0.22, 0.03, dark, 0, Y + 0.12, -0.21));
    g.add(box(0.58, 0.35, 0.03, dark, 0, Y + 0.30, -0.19));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.32), new THREE.MeshBasicMaterial({ map: screenTex(owner, accent) }));
    scr.position.set(0, Y + 0.30, -0.174); g.add(scr);
    // dizüstü
    const lap = mat(0x9aa0a8, 0.35, 0.6);
    g.add(box(0.33, 0.015, 0.23, lap, 0.4, Y + 0.008, 0.04));
    const lid = new THREE.Group(); lid.position.set(0.4, Y + 0.015, -0.075); lid.rotation.x = -0.25;
    lid.add(box(0.33, 0.22, 0.01, lap, 0, 0.11, 0));
    const ls = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.19), new THREE.MeshBasicMaterial({ color: 0x2b4a7a }));
    ls.position.set(0, 0.11, 0.006); lid.add(ls); g.add(lid);
    g.add(box(0.42, 0.015, 0.13, dark, -0.05, Y + 0.008, 0.13));
    g.add(box(0.06, 0.02, 0.1, dark, 0.2, Y + 0.01, 0.17));
    g.add(cyl(0.04, 0.035, 0.1, mat(new THREE.Color(accent).getHex(), 0.4), -0.47, Y + 0.05, 0.05));
    // isimlik
    const np = box(0.24, 0.07, 0.02, mat(0x20232a), -0.42, Y + 0.035, -0.2);
    g.add(np);
    const npf = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.07), new THREE.MeshBasicMaterial({ map: nameplateTex(owner, accent) }));
    npf.position.set(-0.42, Y + 0.035, -0.189); g.add(npf);
    // masa lambası
    const lm = mat(0x333333, 0.4, 0.5);
    g.add(cyl(0.06, 0.07, 0.02, lm, 0.48, Y + 0.01, -0.22));
    const arm = box(0.02, 0.35, 0.02, lm, 0.48, Y + 0.18, -0.22); arm.rotation.x = 0.15; g.add(arm);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.09, 16, 1, true), lm);
    head.position.set(0.48, Y + 0.34, -0.15); head.rotation.x = -0.9; g.add(head);
  } else if (setup === 'lab') {
    // 3D yazıcı
    const fr = mat(0x2d2f36, 0.5, 0.5);
    g.add(box(0.4, 0.05, 0.4, fr, -0.3, Y + 0.025, -0.05));
    for (const sx of [-0.18, 0.18]) g.add(box(0.03, 0.42, 0.03, fr, -0.3 + sx, Y + 0.26, -0.22));
    g.add(box(0.39, 0.03, 0.03, fr, -0.3, Y + 0.46, -0.22));
    g.add(box(0.3, 0.01, 0.3, mat(0x111111, 0.3), -0.3, Y + 0.1, -0.02));
    g.add(box(0.06, 0.06, 0.06, mat(0xff7a3d), -0.3, Y + 0.24, -0.2));
    g.add(box(0.08, 0.05, 0.06, mat(0xffd23f), -0.3, Y + 0.13, -0.02)); // basılan parça: limon :)
    const spool = cyl(0.09, 0.09, 0.07, mat(0xff7a3d, 0.5), -0.3, Y + 0.56, -0.22); spool.rotation.z = Math.PI / 2; g.add(spool);
    g.add(box(0.08, 0.012, 0.055, mat(0x0b7a3e, 0.5), 0.12, Y + 0.008, 0.12)); // arduino
    g.add(box(0.09, 0.035, 0.17, mat(0xf2c200, 0.5), 0.32, Y + 0.018, 0.08)); // multimetre
    g.add(box(0.26, 0.08, 0.13, mat(0xbfd9e6, 0.2, 0, { transparent: true, opacity: 0.7 }), 0.32, Y + 0.04, -0.2));
    g.add(box(0.14, 0.07, 0.12, mat(0x2b2b2b), 0.08, Y + 0.035, -0.2)); // havya istasyonu
    g.add(cyl(0.006, 0.006, 0.16, mat(0x999999, 0.3, 0.8), 0.08, Y + 0.12, -0.2));
  } else if (setup === 'cay') {
    const tray = mat(0xb71c1c, 0.35, 0.3);
    // ortak yazıcı + evrak kutusu (sol uç)
    const pr = mat(0x2a2d33, 0.5, 0.2);
    g.add(box(0.32, 0.17, 0.3, pr, -0.4, Y + 0.085, -0.1));
    g.add(box(0.24, 0.015, 0.12, mat(0x15171b), -0.4, Y + 0.17, -0.02));
    g.add(box(0.21, 0.01, 0.15, mat(0xffffff, 0.9), -0.4, Y + 0.18, -0.12)); // kâğıt
    g.add(box(0.26, 0.08, 0.2, mat(0x00a3b4, 0.7), -0.4, Y + 0.04, 0.18)); // evrak kutusu
    g.add(box(0.22, 0.03, 0.17, mat(0xf5f5f0, 0.9), -0.4, Y + 0.095, 0.18));
    // çay köşesi (sağ uç)
    g.add(box(0.42, 0.012, 0.28, tray, 0.02, Y + 0.006, 0.02));
    const steel = mat(0xcfd4d8, 0.25, 0.9);
    g.add(cyl(0.09, 0.1, 0.17, steel, 0.42, Y + 0.085, -0.1));
    g.add(cyl(0.06, 0.07, 0.11, steel, 0.42, Y + 0.225, -0.1));
    g.add(sphere(0.02, steel, 0.42, Y + 0.29, -0.1));
    const sp = cyl(0.012, 0.02, 0.1, steel, 0.51, Y + 0.12, -0.1); sp.rotation.z = -0.8; g.add(sp);
    g.add(cyl(0.1, 0.1, 0.012, mat(0x222222), 0.42, Y + 0.006, -0.1)); // ocak
    const tea = new THREE.MeshPhysicalMaterial({ color: 0xa8321a, roughness: 0.1, transmission: 0.3, transparent: true, opacity: 0.85 });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.35 });
    [[-0.1, -0.04], [0.02, -0.04], [0.14, -0.04], [-0.04, 0.08], [0.08, 0.08]].forEach(([x, z]) => {
      g.add(cyl(0.035, 0.035, 0.008, mat(0xb71c1c, 0.4), x, Y + 0.016, z));
      g.add(cyl(0.026, 0.019, 0.085, glass, x, Y + 0.063, z));
      g.add(cyl(0.022, 0.017, 0.06, tea, x, Y + 0.05, z));
    });
    g.add(cyl(0.035, 0.03, 0.05, mat(0xffffff, 0.3), 0.18, Y + 0.025, 0.09));
    const cz = box(0.2, 0.06, 0.11, mat(0xff8f00), 0.42, Y + 0.03, 0.17);
    g.add(cz);
    const czf = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.11), new THREE.MeshBasicMaterial({ map: cezeryeTex() }));
    czf.rotation.x = -Math.PI / 2; czf.position.set(0.42, Y + 0.061, 0.17); g.add(czf);
    g.add(cyl(0.04, 0.04, 0.2, mat(0x555555, 0.3, 0.6), 0.24, Y + 0.1, -0.22)); // french press
  }
  return g;
}

export function chair(color = 0x5f6670) {
  const g = new THREE.Group();
  const c = mat(color, 0.8), m = mat(0x222222, 0.4, 0.6);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    const leg = box(0.03, 0.03, 0.28, m, Math.sin(a) * 0.13, 0.06, Math.cos(a) * 0.13);
    leg.rotation.y = a; g.add(leg);
    g.add(sphere(0.025, m, Math.sin(a) * 0.26, 0.025, Math.cos(a) * 0.26));
  }
  g.add(cyl(0.025, 0.025, 0.38, m, 0, 0.26, 0));
  g.add(box(0.48, 0.07, 0.46, c, 0, 0.47, 0));
  g.add(box(0.04, 0.3, 0.04, m, 0, 0.6, 0.21));
  const back = box(0.46, 0.5, 0.05, c, 0, 0.84, 0.23); back.rotation.x = -0.08; g.add(back);
  return g;
}

export function wardrobe() {
  const g = new THREE.Group();
  const w = mat(0xf2f2ee, 0.5), line = mat(0x9a9a92), h = mat(0x8a8d92, 0.3, 0.7);
  g.add(box(1.8, 1.96, 0.55, w, 0, 1.0, 0));
  g.add(box(1.76, 0.04, 0.5, mat(0xd8d8d2), 0, 0.02, 0));
  for (const x of [-0.3, 0.3]) g.add(box(0.006, 1.9, 0.005, line, x, 1.0, 0.276));
  for (const x of [-0.34, -0.26, 0.26, 0.34]) g.add(box(0.015, 0.14, 0.02, h, x, 1.05, 0.285));
  g.add(box(0.015, 0.14, 0.02, h, 0.86 - 0.04, 1.05, 0.285));
  const card = mat(0xb98a5a, 0.9);
  g.add(box(0.55, 0.34, 0.45, card, 0.45, 2.15, 0));
  g.add(box(0.5, 0.3, 0.42, card, -0.48, 2.13, 0.02));
  g.add(box(0.12, 0.6, 0.02, mat(0x86b9c9, 0.9), -0.75, 1.55, 0.29)); // havlu
  return g;
}

export function rug(w, d, variant = 0) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ map: rugTex(variant), roughness: 1 });
  const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.008, d), m);
  r.position.y = 0.004; r.receiveShadow = true;
  g.add(r);
  return g;
}

export function lemonTree() {
  const g = new THREE.Group();
  g.add(cyl(0.18, 0.13, 0.32, mat(0xc0643a, 0.9), 0, 0.16, 0));
  g.add(cyl(0.165, 0.165, 0.02, mat(0x4a3424, 1), 0, 0.31, 0));
  g.add(cyl(0.025, 0.035, 0.6, mat(0x6b4b2e, 0.9), 0, 0.6, 0));
  const leaf = mat(0x2f7d32, 0.8);
  [[0, 1.05, 0, .28], [.14, .95, .08, .2], [-.13, .98, -.06, .21], [.02, 1.22, -.04, .18]].forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leaf); m.position.set(x, y, z); m.castShadow = true; g.add(m);
  });
  const lem = mat(0xffd23f, 0.5);
  [[.2, 1.0, .12], [-.18, 1.05, .1], [.05, .9, .24], [.12, 1.2, -.12], [-.1, 1.15, -.18], [.24, 1.1, -.05]].forEach(([x, y, z]) => {
    const s = sphere(0.035, lem, x, y, z); s.scale.set(1, 0.8, 0.8); g.add(s);
  });
  return g;
}

export function pouf() {
  const g = new THREE.Group();
  g.add(cyl(0.25, 0.24, 0.36, mat(0x00a3b4, 0.95), 0, 0.18, 0, 32));
  g.add(cyl(0.25, 0.25, 0.05, mat(0xff7a3d, 0.95), 0, 0.385, 0, 32));
  g.add(sphere(0.02, mat(0xffd23f), 0, 0.41, 0));
  return g;
}

export function trashBin() {
  const g = new THREE.Group();
  g.add(cyl(0.14, 0.12, 0.32, mat(0x3c4048, 0.5, 0.4), 0, 0.16, 0));
  g.add(cyl(0.145, 0.145, 0.02, mat(0x2a2d33, 0.5, 0.4), 0, 0.32, 0));
  return g;
}

/* ------------- DUVAR SÜSLERİ (z=0 duvar, +z içeri) ------------- */
export function framedPicture(w, h, tex, frameColor = 0x222222) {
  const g = new THREE.Group();
  g.add(box(w + 0.04, h + 0.04, 0.02, mat(frameColor, 0.6), 0, 0, 0.01));
  g.add(picture(w, h, tex, 0.0215));
  return g;
}
export const posterKizkalesi = () => framedPicture(0.72, 0.5, kizkalesiTex(), 0x6b4b2e);
export const posterBlueprint = () => framedPicture(0.72, 0.5, blueprintTex(), 0x111111);

export function whiteboard(names) {
  const g = new THREE.Group();
  g.add(box(1.24, 0.84, 0.02, mat(0xb0b4b8, 0.4, 0.6), 0, 0, 0.01));
  g.add(picture(1.2, 0.8, whiteboardTex(names), 0.0215));
  g.add(box(0.6, 0.02, 0.06, mat(0xb0b4b8, 0.4, 0.6), 0, -0.43, 0.03));
  ['#d32f2f', '#1565c0', '#2e7d32'].forEach((c, i) => { const p = cyl(0.008, 0.008, 0.12, mat(c), -0.1 + i * 0.07, -0.41, 0.04); p.rotation.z = Math.PI / 2; g.add(p); });
  return g;
}
export function teaSign() {
  const g = new THREE.Group();
  g.add(box(0.82, 0.27, 0.015, mat(0x006064), 0, 0, 0.008));
  g.add(picture(0.8, 0.25, signTex(), 0.0165));
  return g;
}
export function shelf(len) {
  const g = new THREE.Group();
  const wood = mat(0x8d6e4f, 0.7), br = mat(0x222222, 0.5, 0.6);
  g.add(box(len, 0.025, 0.24, wood, 0, 0, 0.12));
  for (const x of [-len / 2 + 0.15, 0, len / 2 - 0.15]) g.add(box(0.02, 0.14, 0.2, br, x, -0.08, 0.1));
  const r = rng(42);
  let x = -len / 2 + 0.08;
  const colors = [0x1e88e5, 0xff7a3d, 0x00a3b4, 0xffd23f, 0x6a1b9a, 0x2e7d32, 0xb71c1c, 0x37474f];
  for (let i = 0; i < 16 && x < len * 0.15; i++) {
    const bw = 0.025 + r() * 0.03, bh = 0.18 + r() * 0.08;
    g.add(box(bw, bh, 0.16, mat(colors[i % colors.length], 0.8), x + bw / 2, bh / 2 + 0.013, 0.11));
    x += bw + 0.004;
  }
  // 33 plaka
  const pl = new THREE.Group();
  pl.add(box(0.3, 0.075, 0.01, mat(0xffffff), 0, 0, 0));
  const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.075), new THREE.MeshBasicMaterial({ map: plateTex() }));
  pf.position.z = 0.006; pl.add(pf);
  pl.position.set(len * 0.3, 0.06, 0.12); pl.rotation.x = -0.2; g.add(pl);
  // kum saati / kupa
  g.add(cyl(0.04, 0.03, 0.12, mat(0xffd23f, 0.3, 0.8), len * 0.42, 0.073, 0.12));
  return g;
}
export function bagRail() {
  const g = new THREE.Group();
  const m = mat(0x333333, 0.4, 0.7);
  g.add(box(0.9, 0.05, 0.02, mat(0x8d6e4f, 0.7), 0, 0, 0.01));
  for (const x of [-0.3, 0, 0.3]) { g.add(box(0.015, 0.015, 0.08, m, x, -0.01, 0.05)); }
  const bag = mat(0x1d1f24, 0.85);
  g.add(box(0.3, 0.42, 0.15, bag, -0.3, -0.24, 0.09));
  g.add(box(0.28, 0.38, 0.14, mat(0x2d3a4a, 0.85), 0.3, -0.22, 0.09));
  return g;
}
export function radiator(w) {
  const g = new THREE.Group();
  const m = mat(0xf5f5f2, 0.4);
  for (let x = -w / 2 + 0.02; x < w / 2; x += 0.05) g.add(box(0.025, 0.55, 0.08, m, x, 0.43, 0.07));
  g.add(box(w, 0.03, 0.03, m, 0, 0.66, 0.07));
  g.add(box(w, 0.03, 0.03, m, 0, 0.2, 0.07));
  return g;
}
export function windowUnit(w, h) {
  const g = new THREE.Group();
  const pvc = mat(0xf7f7f5, 0.4);
  const t = 0.05;
  g.add(box(w, t, 0.08, pvc, 0, -h / 2 + t / 2, 0));
  g.add(box(w, t, 0.08, pvc, 0, h / 2 - t / 2, 0));
  g.add(box(t, h, 0.08, pvc, -w / 2 + t / 2, 0, 0));
  g.add(box(t, h, 0.08, pvc, w / 2 - t / 2, 0, 0));
  g.add(box(t, h, 0.08, pvc, -w * 0.1, 0, 0));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, roughness: 0.05, transparent: true, opacity: 0.18 }));
  g.add(glass);
  g.add(box(w + 0.1, 0.03, 0.2, mat(0xe9e4da, 0.5), 0, -h / 2 - 0.015, 0.08)); // denizlik
  // zebra perde (yarı inik)
  const bh = h * 0.42;
  const bl = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, bh), new THREE.MeshStandardMaterial({ map: blindsTex(), roughness: 0.9, side: THREE.DoubleSide }));
  bl.position.set(0, h / 2 - bh / 2 - 0.06, 0.12); g.add(bl);
  g.add(box(w - 0.02, 0.07, 0.07, pvc, 0, h / 2 - 0.02, 0.12));
  return g;
}
export function entryDoor() {
  const g = new THREE.Group();
  const woodT = canvasTex(128, 256, (c, w, h) => {
    c.fillStyle = '#b07a45'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(80,45,20,.25)';
    for (let x = 0; x < w; x += 5) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + Math.sin(x) * 4, h); c.stroke(); }
  });
  g.add(box(0.9, 2.05, 0.04, new THREE.MeshStandardMaterial({ map: woodT, roughness: 0.6 }), 0, 1.025, 0.02));
  g.add(box(0.12, 0.02, 0.05, mat(0xc0c0c0, 0.3, 0.9), 0.35, 1.05, 0.06));
  const m = mat(0x5b5bd6, 0.3, 0.7);
  g.add(box(0.5, 0.03, 0.02, m, -0.05, 1.75, 0.05));
  g.add(box(0.36, 0.7, 0.08, mat(0xe8dcc4, 0.9), -0.2, 1.38, 0.09));
  g.add(box(0.36, 0.8, 0.1, mat(0x1b1b1f, 0.9), 0.1, 1.32, 0.1));
  return g;
}
