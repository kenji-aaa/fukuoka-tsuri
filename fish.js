// 魚の描画。体の断面を楕円体とみなして1ピクセルずつ陰影・うろこ・ぬめりの反射を計算し、ひれは条(すじ)を重ねて描く。
const FW = 760, FH = 460, FL = 690, FX = 35, FY = 226;
const rnd = s => { const x = Math.sin(s * 91.7) * 4375.5; return x - Math.floor(x); };
const mix = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const rgba = (h, a) => `rgba(${hex(h).map(v => Math.round(v * 255)).join()},${a})`;
const NT = Float32Array.from({ length: 65536 }, (_, i) => rnd(i * 1.37 + 3));
function vn(x, y) { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const g = (p, q) => NT[((q & 255) << 8) | (p & 255)]; return mix(mix(g(i, j), g(i + 1, j), a), mix(g(i, j + 1), g(i + 1, j + 1), a), b); }
const fbm = (x, y) => vn(x, y) * .5 + vn(x * 2.1 + 7, y * 2.1) * .27 + vn(x * 4.3, y * 4.3 + 9) * .15 + vn(x * 8.7, y * 8.7) * .08;

const XE = f => f.k === 'belt' ? 1 : .86;
function prof(f, x) { // 位置xでの背側・腹側の高さ(全長比)
  const x0 = f.x0 || 0, xe = XE(f), X = (x - x0) / (xe - x0); if (X <= 0) return [0, 0]; const pk = f.pk; let s;
  if (X < pk) s = Math.pow(1 - Math.pow(1 - X / pk, 2), f.sharp ? .82 : .62); else { const t = Math.min(1, (X - pk) / (1 - pk)); s = f.pd + (1 - f.pd) * Math.pow(.5 + .5 * Math.cos(Math.PI * t), .92); }
  const lo = f.k === 'std' && f.pat === 'dots' ? 1 + .22 * Math.sin(Math.PI * Math.min(1, X * 1.3)) : 1;
  return [f.D * f.ut * s, f.D * (1 - f.ut) * s * lo];
}
const newC = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

function bodyPixels(f) {
  const c = newC(FW, FH), g = c.getContext('2d'), im = g.createImageData(FW, FH), d = im.data, bk = hex(f.bk), fl = hex(f.fl), by = hex(f.by), flat = f.k === 'flat', P = f.pat, xe = XE(f), x0 = f.x0 || 0, q = f.sq, sd = f.pt;
  const L = [-.34, -.74, .58], Hv = [-.19, -.42, .89];
  for (let px = FX; px < FX + FL * (xe + .012); px++) {
    const x = (px - FX) / FL, X = (x - x0) / (xe - x0), [a, b] = prof(f, x), A = a * FL, B = b * FL; if (A + B < .8) continue;
    const hx = X / f.hl;
    for (let py = Math.floor(FY - A - 1); py <= FY + B + 1; py++) {
      const dy = py - FY, h = dy < 0 ? A : B, al = Math.min(1, Math.max(0, h - Math.abs(dy) + .5)) * sst(xe + .012, xe - .004, x); if (al <= 0) continue;
      const v = Math.max(-1, Math.min(1, dy / Math.max(1, h))), av = Math.abs(v), N1 = fbm(px / 60 + sd, py / 60), N2 = vn(px / 3.1, py / 3.1);
      let nx = hx < 1 ? -.55 * (1 - hx) ** 1.5 : .1 * X, ny = Math.sign(v) * Math.pow(av, flat ? 5 : 1.5), tilt = 1, edge = 0;
      // うろこ
      const inScale = q && hx > .84 + .2 * Math.cos((v - .1) * 1.75);
      if (inScale) {
        const S = q * mix(1, .55, X), r = S * .62, sx = px / S, row = Math.round(dy / (S * .5)); let best = null;
        for (let j = row - 1; j <= row + 1; j++) { const off = (j & 1) * .5, i = Math.floor(sx - off); for (let k = i - 1; k <= i + 1; k++) { const ux = px - (k + off) * S, uy = dy - j * S * .5, dd = Math.hypot(ux, uy) / r; if (dd < 1 && (!best || k + off < best[3])) best = [ux / r, uy / r, dd, k + off, j]; } }
        if (best) { edge = sst(.68, 1, best[2]); nx += best[0] * .2; ny += best[1] * .17; tilt = .93 + .14 * rnd(best[3] * 3.1 + best[4] * 17.3); }
      }
      const nz = Math.sqrt(Math.max(.02, 1 - Math.min(.98, ny * ny + nx * nx * .6))), nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; const z = nz / nl;
      // 地色：背→体側→腹
      const w = v + (N1 - .5) * .28; let col = [0, 1, 2].map(i => flat ? mix(bk[i], fl[i], sst(.2, .8, N1)) : mix(mix(bk[i], fl[i], sst(f.sil > .4 ? -.62 : -.7, f.sil > .4 ? -.12 : .25, w)), by[i], sst(.12, f.sil > .4 ? .6 : .85, w)));
      const dark = (k, t = [.06, .05, .04]) => { for (let i = 0; i < 3; i++) col[i] = mix(col[i], t[i], k); };
      if (P === 'bands') { const s = Math.sin((x + v * v * .035 - v * .02) * 46 + N1 * 2.4); dark(sst(-.05, .75, s) * (.5 + .2 * N1) * sst(.95, .2, v)); dark(sst(.55, .8, fbm(px / 16, py / 16)) * .3); }
      if (P === 'vert') dark(sst(.2, 1, Math.sin(x * 62 + N1)) * .2 * sst(.7, -.2, v));
      if (P === 'mottle' || flat) { const m = fbm(px / 21 + 40 + sd, py / 17); dark(sst(.5, .66, m) * .55 * (flat ? .8 : sst(.95, .1, v))); const l = sst(.6, .72, fbm(px / 15 + 90, py / 14 + 20)) * .5; for (let i = 0; i < 3; i++) col[i] = mix(col[i], by[i] * 1.02, l); }
      if (flat) { const gx = Math.round(px / 47), gy = Math.round((py + (gx & 1) * 20) / 43), rx = px - gx * 47 - rnd(gx * 5 + gy) * 16, ry = py + (gx & 1) * 20 - gy * 43 - rnd(gy * 9 + gx) * 14, o = Math.hypot(rx, ry); dark(sst(11, 5, o) * .5); const k = sst(4, 0, Math.abs(o - 12)) * .28; for (let i = 0; i < 3; i++) col[i] = mix(col[i], .88, k); }
      if (P === 'blotch') { dark(sst(.35, .9, Math.sin(x * 70 + N1 * 3)) * sst(.42, .05, Math.abs(v)) * .62); dark(sst(.52, .7, fbm(px / 9, py / 7)) * .4 * sst(.3, -.3, v)); }
      if (P === 'spots') { const s = 21, gx = Math.round(px / s), rw = Math.round((dy + 3) / 15), ox = px - gx * s - (rw & 1) * 8, oy = dy + 3 - rw * 15; if (rw >= -1 && rw <= 1 && hx > 1.1) dark(sst(6, 3, Math.hypot(ox, oy * 1.1)) * .6, [.12, .2, .26]); }
      if (P === 'dots') { const s = 15, gx = Math.floor(px / s), gy = Math.floor(py / s); let m = 0; const ox = px - (gx + .3 + .4 * rnd(gx * 7 + gy * 31)) * s, oy = py - (gy + .3 + .4 * rnd(gx * 13 + gy * 5)) * s; m = sst(4.6, 3, Math.hypot(ox, oy)) * sst(.25, -.15, v); for (let i = 0; i < 3; i++) col[i] = mix(col[i], [.92, .93, .78][i], m * .85); dark(sst(26, 14, Math.hypot(px - FX - FL * .33, (dy + 4) * 1.1)) * .7); }
      if (P === 'blue' && hx > .9) { const s = 19, gx = Math.floor(px / s), gy = Math.floor(py / s), k = rnd(gx * 7.7 + gy * 3.1), ox = px - (gx + .5 + .3 * (k - .5)) * s, oy = py - (gy + .5) * s; const m = k > .42 ? sst(3.4, 1.3, Math.hypot(ox, oy)) * sst(.3, -.1, v) : 0; for (let i = 0; i < 3; i++) col[i] = mix(col[i], [.35, .78, .98][i], m); }
      if (P === 'yellow') { const m = sst(.2, .06, Math.abs(v + .12 - .06 * Math.sin(X * 3))) * sst(.12, .3, X) * .72; for (let i = 0; i < 3; i++) col[i] = mix(col[i], [.86, .7, .22][i], m); }
      if (f.id === 'aji' || f.id === 'maruaji') { const m = sst(.16, .02, Math.abs(v + .02)) * .22; for (let i = 0; i < 3; i++) col[i] = mix(col[i], [.85, .74, .36][i], m); dark(sst(9, 4, Math.hypot(px - FX - FL * f.hl * .85, dy + 15)) * .85); }
      if (f.k === 'needle') { const m = sst(.4, .1, Math.abs(v)) * .5; for (let i = 0; i < 3; i++) col[i] = mix(col[i], 1, m); }
      // 光
      const df = Math.max(0, nx * L[0] + ny * L[1] + z * L[2]), hd = Math.max(0, nx * Hv[0] + ny * Hv[1] + z * Hv[2]); let li = (.34 + .82 * df) * tilt * (1 - edge * .24) * (.93 + N2 * .12);
      const env = .62 + .55 * sst(.35, -.35, ny + (N1 - .5) * .5) - .3 * Math.exp(-(((ny - .3) / .16) ** 2)) + .22 * Math.exp(-(((ny - .62) / .2) ** 2)), si = f.sil * sst(-.75, -.2, v); li = mix(li, li * .5 + env * .5 * tilt, si);
      const sp = hd ** 70 * .55 + hd ** 14 * (.1 + .16 * f.sil) + (inScale ? edge * hd ** 8 * .1 : 0), ir = (Math.sin(px / 47 + v * 5 + N1 * 6) * .5) * .07 * f.sil;
      // えら・頭
      const gc = .82 + .2 * Math.cos((v - .1) * 1.75), gf = sst(-.86, -.5, v) * sst(.99, .8, v), ge = (hx - gc) * f.hl * FL, pg = (hx - gc * .72) * f.hl * FL; if (av < .93 && !flat | v > -.6) { li *= 1 - gf * (.5 * Math.exp(-((ge / 2.6) ** 2)) + .16 * sst(16, 0, ge) * (ge > 0)); li += gf * .1 * Math.exp(-(((ge + 5) / 3) ** 2)); li *= 1 - .2 * Math.exp(-((pg / 2.4) ** 2)) * sst(.8, .4, av); }
      // 側線
      if (hx > 1.05 && f.k === 'std') { const lt = -.2 + .22 * sst(.3, .75, X) + (P === 'scute' ? .06 : 0), dl = (v - lt) * h; if (P === 'scute' && X > .5) { const wd = 3 + 7 * sst(.5, .85, X); if (Math.abs(dl) < wd) li *= .82 + .42 * ((px % 6.5) / 6.5); } else li *= 1 - .2 * Math.exp(-((dl / 1.6) ** 2)) * (.6 + .4 * Math.sin(px * 1.3)); }
      li *= 1 - .3 * sst(.7, 1, v); const o = (py * FW + px) * 4;
      const gy_ = (col[0] + col[1] + col[2]) / 3; for (let i = 0; i < 3; i++) { let k = mix(gy_, col[i], .8) * li + sp + (i === 0 ? ir : i === 1 ? -ir * .5 : ir * .4); d[o + i] = 255 * Math.min(1, Math.max(0, k)) ** .94; } d[o + 3] = 255 * al;
    }
  }
  g.putImageData(im, 0, 0); return c;
}
// ひれ: 根元(b0→b1)から先端(t0→t1)へ条をのばす
function fin(g, base, tip, col, o = {}) {
  const n = o.n || 16, pts = []; for (let i = 0; i <= n; i++) { const u = i / n; pts.push([base(u), tip(u)]); }
  const cy = pts.reduce((a, p) => a + p[0][1], 0) / (n + 1), ty = pts.reduce((a, p) => Math.abs(p[1][1] - cy) > Math.abs(a - cy) ? p[1][1] : a, cy), cx0 = pts[n >> 1][0][0], tx = pts[n >> 1][1][0];
  const G = o.h ? g.createLinearGradient(cx0, 0, tx, 0) : g.createLinearGradient(0, cy, 0, ty); G.addColorStop(0, rgba(col, .96)); G.addColorStop(.6, rgba(col, .8)); G.addColorStop(1, rgba(col, .55));
  g.save(); g.fillStyle = G; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p[0]) : g.moveTo(...p[0]));
  for (let i = n; i >= 0; i--) { const p = pts[i][1]; if (o.spike && i < n && pts[i + 1][2] !== 0) { const q = pts[i + 1][1], b = pts[i][0]; g.quadraticCurveTo(mix(mix(p[0], q[0], .5), b[0], .2), mix(mix(p[1], q[1], .5), b[1], .24), ...p); } else g.lineTo(...p); } g.closePath(); g.fill(); g.clip();
  for (let i = 0; i <= n; i++) { const [b, t] = pts[i], m = [mix(b[0], t[0], .5) + (o.bend || 0), mix(b[1], t[1], .5)]; g.lineWidth = o.spike ? 2.6 : 1.7; g.strokeStyle = 'rgba(12,14,16,.38)'; g.beginPath(); g.moveTo(...b); g.quadraticCurveTo(...m, ...t); g.stroke(); g.lineWidth = 1; g.strokeStyle = 'rgba(255,250,235,.3)'; g.beginPath(); g.moveTo(b[0] - 1.6, b[1]); g.quadraticCurveTo(m[0] - 1.6, m[1], t[0] - 1.6, t[1]); g.stroke(); }
  g.restore();
}
function eyeball(g, x, y, r, iris) {
  let G = g.createRadialGradient(x, y, r * .8, x, y, r * 1.45); G.addColorStop(0, 'rgba(10,10,12,.6)'); G.addColorStop(1, 'rgba(10,10,12,0)'); g.fillStyle = G; g.beginPath(); g.arc(x, y, r * 1.45, 0, 7); g.fill();
  G = g.createRadialGradient(x - r * .2, y - r * .3, r * .3, x, y, r); G.addColorStop(0, iris); G.addColorStop(.7, iris); G.addColorStop(1, '#2a2418'); g.fillStyle = G; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.fillStyle = '#07090b'; g.beginPath(); g.ellipse(x - r * .04, y, r * .56, r * .58, 0, 0, 7); g.fill(); G = g.createRadialGradient(x - r * .3, y - r * .38, 0, x - r * .3, y - r * .38, r * .42); G.addColorStop(0, 'rgba(255,255,255,.95)'); G.addColorStop(.35, 'rgba(235,245,255,.55)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.beginPath(); g.arc(x - r * .3, y - r * .38, r * .42, 0, 7); g.fill(); g.fillStyle = 'rgba(200,225,240,.16)'; g.beginPath(); g.arc(x, y + r * .2, r * .8, .3, 2.8); g.fill();
}
function drawStd(g, f) {
  const xe = XE(f), x0 = f.x0 || 0, P = (X, dv) => { const x = x0 + X * (xe - x0), [a, b] = prof(f, x); return [FX + x * FL, FY + (dv < 0 ? a : b) * FL * dv]; }, top = X => P(X, -.93), bot = X => P(X, .93), H = f.D * FL;
  const fc = f.fc || ({ madai: '#c9604c', kasago: '#a2402b', yazu: '#c9a63a', buri: '#a5914a', hiramasa: '#c2a63e', aji: '#a9ad86', maruaji: '#8aa39a', seabass: '#7f8b90', chinu: '#3f474b', sagoshi: '#5e7885', mebaru: '#5a4030', ara: '#4b3b2d', fugu: '#c79c45' })[f.id] || f.bk;
  const along = (a, b, e) => u => e(mix(a, b, u)), up = (a, b, h, lean, s = -1) => u => { const p = (s < 0 ? top : bot)(mix(a, b, u)); return [p[0] + lean + u * lean * .5, p[1] + s * h(u)]; };
  if (f.k === 'flat') { const h = u => 13 + 33 * Math.sin(Math.PI * Math.min(1, u * .95 + .04)) ** .7; fin(g, along(.05, .97, top), up(.05, .97, h, 13), fc, { n: 74 }); fin(g, along(.2, .97, bot), up(.2, .97, h, 13, 1), fc, { n: 62 }); }
  else if (f.k === 'belt') fin(g, along(.09, .93, top), up(.09, .93, u => 17 * Math.sin(Math.PI * Math.min(1, u * .8 + .14)) ** .5, 12), '#9fb0bb', { n: 120 });
  else if (f.k === 'needle') { fin(g, along(.76, .93, top), up(.76, .93, u => 24 * (1 - u * .75), 14), '#7fa3a0', { n: 12 }); fin(g, along(.75, .93, bot), up(.75, .93, u => 24 * (1 - u * .75), 14, 1), '#a8c0bc', { n: 12 }); }
  else {
    const k = H * .2 + 13; if (f.dor === 'spike') { fin(g, along(.3, .66, top), up(.3, .66, u => k * (.5 + .75 * Math.sin(Math.PI * Math.min(1, u * .9 + .08)) ** .7) * (1 - u * .25), 15), fc, { n: 10, spike: 1 }); fin(g, along(.66, .9, top), up(.66, .9, u => k * (.85 + .35 * Math.sin(Math.PI * u)) * (1 - u * .55), 26), fc, { n: 13 }); }
    if (f.dor === 'two') { fin(g, along(.31, .52, top), up(.31, .52, u => (k + 16) * (1 - u * .82), 20), fc, { n: 8, spike: 1 }); fin(g, along(.56, .92, top), up(.56, .92, u => (k + 7) * (1 - u) ** 1.2 + 9, 20), fc, { n: 24 }); }
    if (f.dor === 'low') { fin(g, along(.36, .5, top), up(.36, .5, u => 15 * (1 - u * .4), 11), fc, { n: 6, spike: 1 }); fin(g, along(.52, .94, top), up(.52, .94, u => (k + 10) * Math.exp(-u * 6) + 11, 23), fc, { n: 30 }); }
    if (f.dor === 'small') fin(g, along(.72, .84, top), up(.72, .84, u => 38 - u * 16, 24), fc, { n: 9 });
    if (f.id === 'sagoshi') for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const X = .8 + i * .024; fin(g, along(X, X + .012, s < 0 ? top : bot), up(X, X + .012, () => 8, 10, s), fc, { n: 2 }); }
    const aa = f.dor === 'two' && f.id !== 'aji' && f.id !== 'maruaji' ? .62 : .64, ln = f.dor === 'spike' ? .8 : f.dor === 'small' ? .82 : .93; fin(g, along(aa, ln, bot), up(aa, ln, u => f.dor === 'low' ? (k + 4) * Math.exp(-u * 5) + 9 : (k + 6) * (1 - u) ** .8 + 8, 23, 1), fc, { n: 15 });
    if (f.dor !== 'small') fin(g, along(.34, .4, bot), up(.34, .4, u => (H * .16 + 24) * (1 - u * .35), 27, 1), fc, { n: 7 });
  }
  if (f.k !== 'belt') { // 尾びれ
    const pe = prof(f, xe - .012), a0 = FX + (xe - .014) * FL, hh = f.tail === 'sickle' ? 74 + H * .1 : f.k === 'needle' ? 38 : f.tail === 'round' || f.k === 'flat' ? 40 + H * .12 : 46 + H * .22, R = f.tail === 'round' || f.k === 'flat', fan = f.tail === 'fan'; const T = u => { const w = u * 2 - 1, e = Math.abs(w); return [FX + FL * (R ? 1 - .045 * w * w : fan ? .985 : mix(f.tail === 'sickle' ? .912 : .935, 1, e ** 1.4)), FY + w * hh * (R || fan ? .9 : 1)]; };
    fin(g, u => [a0, FY + mix(-pe[0], pe[1], u) * FL * .95], T, fc, { n: 34, h: 1 });
  }
  if (f.k === 'needle') { const G = g.createLinearGradient(0, FY - 2, 0, FY + 7); G.addColorStop(0, '#5a7a78'); G.addColorStop(1, '#d7e0da'); g.fillStyle = G; g.beginPath(); g.moveTo(FX, FY + 5); g.lineTo(FX + x0 * FL + 26, FY - 5); g.lineTo(FX + x0 * FL + 26, FY + 11); g.closePath(); g.fill(); g.fillStyle = '#c94a30'; g.beginPath(); g.moveTo(FX, FY + 5); g.lineTo(FX + 15, FY + 3); g.lineTo(FX + 15, FY + 6.5); g.fill(); }
  g.drawImage(bodyPixels(f), 0, 0);
  const hl = f.hl * (xe - x0) * FL, ex = FX + x0 * FL + hl * (f.id === 'ara' ? .42 : .46), hp = prof(f, x0 + f.hl * .46 * (xe - x0));
  // 口
  const mx = FX + x0 * FL, big = ['kasago', 'mebaru', 'ara', 'seabass', 'hirame', 'magochi', 'tachiuo'].includes(f.id) ? .42 : f.id === 'fugu' ? .1 : .27; if (f.k !== 'needle') { const my = FY + H * .02 + 2, e = [mx + hl * big, my + H * (big > .3 ? .085 : .05) + 3]; for (const [o, c, w] of [[0, 'rgba(14,9,8,.78)', 2.8], [2.8, 'rgba(255,245,230,.3)', 1.8], [7, 'rgba(14,9,8,.16)', 5]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(mx + 3, my + o * .7); g.quadraticCurveTo(mx + hl * big * .55, my + o + 1, e[0], e[1] + o); g.stroke(); } }
  if (f.id === 'tachiuo' || f.id === 'sagoshi') { g.fillStyle = '#f4f6f2'; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(mx + 10 + i * 5.4, FY + 5); g.lineTo(mx + 13 + i * 5.4, FY + 5.4); g.lineTo(mx + 11 + i * 5.4, FY + 11); g.fill(); } }
  const ey = FY - hp[0] * FL * (f.k === 'flat' ? .5 : f.id === 'magochi' ? .7 : .4); eyeball(g, ex, ey, f.eye, f.iris); if (f.k === 'flat') eyeball(g, ex - 17, ey + 38, f.eye, f.iris);
  if (f.k !== 'belt' && f.k !== 'flat' || f.k === 'flat') { // 胸びれ
    const bx = FX + x0 * FL + hl * 1.07, b0 = FY + H * (f.k === 'flat' ? 0 : .07), len = f.id === 'madai' || f.id === 'chinu' ? H * .72 : f.k === 'needle' ? 42 : Math.max(48, H * .4), wd = R2(f) ? H * .24 : H * .12 + 7; g.save(); g.fillStyle = 'rgba(8,12,14,.16)'; g.beginPath(); g.ellipse(bx + len * .52, b0 + wd * .85, len * .5, wd * .6, .16, 0, 7); g.fill(); g.restore();
    fin(g, u => [bx + u * 3, b0 + (u - .5) * H * .09], u => R2(f) ? [bx + len * (.72 + .28 * Math.sin(Math.PI * u)), b0 + (u - .42) * wd * 2.3] : [bx + len * (1 - u * .62), b0 + wd * (.35 + u * .8)], fc, { n: 13, h: 1 });
  }
}
const R2 = f => ['round', 'fan'].includes(f.tail);
function sqP(f, x) { const t = (x - .36) / .64; return t < 0 || t > 1 ? 0 : (f.fin === 1 ? .118 : .078) * Math.pow(1 - t ** 2.6, .62) * (1 - .22 * Math.exp(-((t / .05) ** 2))); }
function drawSquid(g, f) {
  const c0 = hex(f.bk), c1 = hex(f.by), m0 = .36, mp = x => sqP(f, x);
  const arm = (y0, x1, y1, w, bend) => { const N = 26; for (let i = 0; i < N; i++) { const p = t => [mix(FX + .27 * FL, x1, t), mix(y0, y1, t) + Math.sin(t * 3.1) * bend], a = p(i / N), b = p((i + 1) / N), ww = w * (1 - i / N) ** .7 + 1.2; for (const [o, k, s] of [[0, .78, 1], [-ww * .16, 1.1, .5]]) { g.strokeStyle = `rgb(${c0.map((v, j) => Math.min(255, 255 * mix(v, c1[j], .42) * k)).join()})`; g.lineWidth = ww * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1] + o); g.lineTo(b[0], b[1] + o); g.stroke(); } } };
  arm(FY - 4, FX + 6, FY - 34, 7, -18); arm(FY + 6, FX + 2, FY + 40, 7, 20); for (const [a, b, c, k] of [[-20, 74, -44, -10], [-12, 52, -20, -9], [16, 72, 46, 12], [9, 50, 22, 8], [-3, 40, -4, -5], [3, 46, 10, 4]]) arm(FY + a, FX + b, FY + c, 15, k);
  // エンペラ
  const fa = f.fin === 1 ? .4 : .66, fh = f.fin === 1 ? 66 : 74; for (const s of [-1, 1]) fin(g, u => { const x = mix(fa, .985, u); return [FX + x * FL, FY + s * mp(x) * FL * .8]; }, u => { const x = mix(fa, .992, u); return [FX + x * FL + 5, FY + s * (mp(x) * FL * .8 + fh * Math.sin(Math.PI * Math.min(1, u * .96 + .02)) ** (f.fin === 1 ? .62 : 1.05) * (f.fin === 1 ? .65 + .35 * u : 1))]; }, '#d9bfa9', { n: 54 });
  const c = newC(FW, FH), q = c.getContext('2d'), im = q.createImageData(FW, FH), d = im.data;
  for (let px = FX + .24 * FL; px < FX + FL; px++) for (let py = FY - 100; py < FY + 100; py++) {
    px = Math.floor(px); const x = (px - FX) / FL, hd = x < m0 ? .062 * Math.pow(Math.max(0, 1 - ((x - .305) / .07) ** 2), .5) : 0, h = Math.max(mp(x), hd) * FL, dy = py - FY, al = Math.min(1, Math.max(0, h - Math.abs(dy) + .5)); if (al <= 0 || h < 1) continue; const v = dy / h, ny = v * Math.abs(v) ** .4, nz = Math.sqrt(Math.max(.02, 1 - ny * ny)), df = Math.max(0, -.74 * ny + .6 * nz), sp = Math.max(0, -.42 * ny + .9 * nz), N = fbm(px / 40, py / 40);
    const s = 7.5, gx = Math.floor(px / s), gy = Math.floor(py / s), k = rnd(gx * 7.1 + gy * 13.7), o = Math.hypot(px - (gx + .5 + .5 * (k - .5)) * s, py - (gy + .5 + .5 * (rnd(gx + gy * 57) - .5)) * s), den = sst(.75, -.55, v + (N - .5) * .5), chrom = k < .3 + den * .7 ? sst(1 + 3 * k * (.6 + den), .5, o) : 0;
    let li = .42 + .72 * df; if (f.fin === 1) li *= 1 + .12 * Math.sin(px / 9 + N * 9) * den; const nk = Math.exp(-(((px - FX - m0 * FL) / 4) ** 2)); li *= 1 - .45 * nk; const oo = (py * FW + px) * 4; for (let i = 0; i < 3; i++) { const b = mix(c1[i], c0[i], den * .52), t = mix(b, c0[i] * .55, chrom * .75); d[oo + i] = 255 * Math.min(1, t * li + sp ** 60 * .5 + sp ** 10 * .14 + [.0, .05, .05][i] * Math.sin(px / 30 + v * 4)); } d[oo + 3] = 255 * al * .97;
  }
  q.putImageData(im, 0, 0); g.drawImage(c, 0, 0); eyeball(g, FX + .3 * FL, FY + 6, f.eye, '#a9c4bd');
}
const SPR = {}, PHO = {}; // PHO: 写真から取った体の輪郭
async function loadFish(f) { if (PHO[f.id]) return; const [i, p] = await Promise.all([img(`fish_${f.id}.webp`), json('fish.json')]); SPR[f.id] = i; delete DK[f.id]; PHO[f.id] = p[f.id]; }
function sprite(f) { if (!SPR[f.id]) { const c = newC(FW, FH), g = c.getContext('2d'); g.lineJoin = 'round'; f.k === 'squid' ? drawSquid(g, f) : drawStd(g, f); SPR[f.id] = c; } return SPR[f.id]; }
const DK = {}; // 未釣果のシルエット
function shade(f) { if (!DK[f.id]) { const c = newC(FW, FH), g = c.getContext('2d'); g.drawImage(sprite(f), 0, 0, FW, FH); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#5f6a68'; g.fillRect(0, 0, FW, FH); DK[f.id] = c; } return DK[f.id]; }
const fishTag = (f, dark) => `<canvas class="fish" width="${FW / 2}" height="${FH / 2}" data-f="${f.id}" ${dark ? 'data-dark="1"' : ''} aria-hidden="true"></canvas>`;
function paintFish(root) { // 重いので1枚ずつ描く
  const l = [...root.querySelectorAll('canvas[data-f]')]; const step = async () => { const c = l.shift(); if (!c) return; await loadFish(F[c.dataset.f]).catch(() => 0); if (c.isConnected && c.dataset.f) { const f = F[c.dataset.f], g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; if (c.dataset.dark) g.globalAlpha = .45; g.drawImage(c.dataset.dark ? shade(f) : sprite(f), 0, 0, c.width, c.height); c.removeAttribute('data-f'); } setTimeout(step); }; step();
}
