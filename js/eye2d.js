/* The same eye without a graphics card: js/eye3d.js's picture, drawn as flat shapes on a plain
   2D canvas. It takes the same numbers (Eye3D.draw's s) and is what you see when WebGL2 is off,
   is only software, is lost, or cannot keep up (Eye3D.init and Eye3D.toPlain choose).
   Nothing here is a second design: the lids come from the same table, the iris is seen through
   the same cornea, and the sheet unrolls by the same sums. Only the way it is filled differs.
   Units and names are the shader's; see the top of eye3d.js. */
(() => {
  'use strict';
  const make = () => {   // each eye keeps its own canvas and its own sums: the front page's, and the one in the hand on About
  const { min, max, abs, sin, cos, sqrt, floor, ceil, hypot, atan2, pow, PI } = Math, TAU = 2 * PI;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k, step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, ez = (q) => step(0, 1, q);
  const VB = 444, R = 1.25, RC = 0.65, LIMB = 0.5, ZL = 1.1456439, CZ = 0.7303, ZI = 1.0956439, ETA = 1 / 1.376, CAMY = 10 / 444, CAMZ = 10;
  const MARGIN = 10, OCC = 18, WET_IN = 4.2, LK = [-0.4847, 0.5728, 0.661], RIMD = [0.96, -0.28], RIM_F = 0.133, RIM_W = 0.0042;
  const SR = 190 / 220, TM = 3.9 * TAU, SB = SR / TM, T0 = 1.3, HX = 0.0122, HY = 0.0441, P0 = 0.034, DOT = 7.5 / 220, N = 128;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const VOID = [5, 4, 5], BONE = [236, 230, 218], css = (c) => `rgb(${c.map(Math.round).join(' ')})`, blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
  const half = (t, tail) => { const body = 10 / 220 + (7 / 220) * pow(max(sin(PI * min(1, (t / TM) * 1.15)), 0), 0.7); return body * 0.5 * (0.4 + 0.6 * ez((t - T0) / 3.2)) * mix(1, 0.2 + 0.8 * ez((TM - t) / 2.2), tail); };

  /* The black of the iris as outlines, [x, y, x, y ...] in iris units: the band, its head, the fray. */
  const INKED = (() => {
    const out = [], band = (from, to, n, at) => { const a = [], b = []; for (let i = 0; i <= n; i++) { const t = mix(from, to, i / n), [r, w] = at(t, i / n), c = cos(t), s = sin(t); a.push((r + w) * c, (r + w) * s); b.push([(r - w) * c, (r - w) * s]); } b.reverse().forEach((p) => a.push(...p)); out.push(a); };
    band(T0, TM, 460, (t) => [SB * t, half(t, 1)]);
    const dot = []; for (let i = 0; i < 24; i++) dot.push(HX + DOT * cos((i / 24) * TAU), HY + DOT * sin((i / 24) * TAU)); out.push(dot);
    for (const [r, span, w] of [[166, 4.4, 6.2], [184, 4.8, 5.6], [204, 5.6, 4.8]]) {
      const st = 0.9 * TAU - max(0.1, (190 - r) / 7.754), rb = 190 - 7.754 * (0.9 * TAU - st);
      band(st, st + span, 120, (t, q) => [(rb + (r - rb) * sin(min(1, q * 3) * PI * 0.5)) / 220, (q < 0.3 ? 0.6 + (w - 0.6) * sin((q / 0.3) * PI * 0.5) : 0.2 + (w - 0.2) * cos(((q - 0.3) / 0.7) * PI * 0.5)) / 440]);
    }
    return out;
  })();
  const ring = (r, n = 120) => { const a = []; for (let i = 0; i < n; i++) a.push(r * cos((i / n) * TAU), r * sin((i / n) * TAU)); return a; };
  const DISC = ring(218 / 220);

  /* Where the camera's ray through a lid-plane point meets the iris, bent by the cornea (iris units,
     y up), and the way back, which the shapes need: solved on a grid, then read between its points. */
  let cy_ = 1, sy_ = 0, cp = 1, sp = 0; const hit = [0, 0];
  function through(x, y) {
    let dx = x / VB, dy = -(y - 10) / VB - CAMY, dz = ZL - CAMZ; const l = hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    const ox = -sy_ * CAMZ, oz = cy_ * CAMZ, oy = cp * CAMY + sp * oz, oZ = -sp * CAMY + cp * oz, ex = cy_ * dx - sy_ * dz, ez_ = sy_ * dx + cy_ * dz, ey = cp * dy + sp * ez_, eZ = -sp * dy + cp * ez_;
    const cz = oZ - CZ, b = ox * ex + oy * ey + cz * eZ, h = max(0, RC * RC - (ox * ox + oy * oy + cz * cz - b * b)), t = -b - sqrt(h), px = ox + ex * t, py = oy + ey * t, pz = oZ + eZ * t;
    const nx = px / RC, ny = py / RC, nz = (pz - CZ) / RC, d = nx * ex + ny * ey + nz * eZ, k = ETA * d + sqrt(max(0, 1 - ETA * ETA * (1 - d * d))), rx = ETA * ex - k * nx, ry = ETA * ey - k * ny, rz = ETA * eZ - k * nz, u = (ZI - pz) / rz;
    hit[0] = (px + rx * u) / LIMB; hit[1] = (py + ry * u) / LIMB;
  }
  /* The grid is rings and spokes, and keeps only how far the cornea bends each point off a flat
     tilt, so reading between its points leaves circles round. */
  const RINGS = 14, SPOKES = 48, SPAN = 1.03, bx = new Float64Array((RINGS + 1) * SPOKES), by = new Float64Array((RINGS + 1) * SPOKES); let x0 = 0, y0 = 0, ja = 1, jb = 0, jc = 0, jd = 1;
  function lens(yaw, pitch) {
    cy_ = cos(yaw); sy_ = sin(yaw); cp = cos(pitch); sp = sin(pitch);
    const f = (CAMZ - ZL) / (CAMZ - ZI * cp * cy_), e = 8; x0 = ZI * cp * sy_ * f * VB; y0 = 10 - (CAMY + (-ZI * sp - CAMY) * f) * VB;
    for (let n = 0; n < 4; n++) {   // to the point seen through the cornea at the iris's exact middle
      through(x0, y0); const q0 = hit[0], q1 = hit[1]; through(x0 + e, y0); const a = (hit[0] - q0) / e, c = (hit[1] - q1) / e; through(x0, y0 + e); const b = (hit[0] - q0) / e, d = (hit[1] - q1) / e, D = a * d - b * c;
      ja = d / D; jb = -b / D; jc = -c / D; jd = a / D; x0 -= ja * q0 + jb * q1; y0 -= jc * q0 + jd * q1;
    }
    for (let j = 0; j < SPOKES; j++) {
      const c = cos((j / SPOKES) * TAU), d = sin((j / SPOKES) * TAU); let ox = 0, oy = 0;
      for (let i = 1; i <= RINGS; i++) {
        const u = c * SPAN * i / RINGS, v = d * SPAN * i / RINGS, fx = x0 + ja * u + jb * v, fy = y0 + jc * u + jd * v;
        for (let n = 0; n < 12; n++) { through(fx + ox, fy + oy); const p = u - hit[0], q = v - hit[1]; if (p * p + q * q < 1e-8) break; ox += ja * p + jb * q; oy += jc * p + jd * q; }
        bx[i * SPOKES + j] = ox; by[i * SPOKES + j] = oy;
      }
    }
  }
  const seen = [0, 0];
  function outward(u, v) {   // iris units, y up -> viewBox
    const r = min(hypot(u, v) / SPAN, 1) * RINGS, w = ((atan2(v, u) / TAU + 1) % 1) * SPOKES, i = min(RINGS - 1, floor(r)), j = floor(w) % SPOKES, m = (j + 1) % SPOKES, fr = r - i, fw = w - floor(w), a = i * SPOKES, b = a + SPOKES;
    seen[0] = x0 + ja * u + jb * v + mix(mix(bx[a + j], bx[a + m], fw), mix(bx[b + j], bx[b + m], fw), fr); seen[1] = y0 + jc * u + jd * v + mix(mix(by[a + j], by[a + m], fw), mix(by[b + j], by[b + m], fw), fr);
  }
  /* where the cornea meets the ball: the iris is only seen inside it */
  function limbus() {
    g.beginPath(); for (let i = 0; i < 96; i++) { const a = (i / 96) * TAU, x = LIMB * cos(a), y = LIMB * sin(a), Y1 = cp * y - sp * ZL, z = sp * y + cp * ZL, wx = cy_ * x + sy_ * z, wz = -sy_ * x + cy_ * z, f = (CAMZ - ZL) / (CAMZ - wz); g[i ? 'lineTo' : 'moveTo'](px(wx * f * VB), py(10 - (CAMY + (Y1 - CAMY) * f) * VB)); } g.closePath();
  }
  /* The pupil opens by pushing the spiral outward (the shader's dilate(), here the other way round). */
  const PUSH = 160, push = new Float64Array(PUSH + 1); let pup = P0, kh = 1;
  function dilate(p) {
    pup = max(p, P0); kh = P0 / pup; let l = pup, was = 0, wl = pup;
    for (let i = 0; i <= PUSH; i++) {
      const goal = mix(P0, 1.08, i / PUSH);
      for (;;) { const f = clamp(1 - l ** 4), s = (1 - f) * l + f * (P0 + max(l - pup, 0) * (1 - P0) / (1 - pup)); if (s >= goal || l > 1.2) { push[i] = s > was ? mix(wl, l, clamp((goal - was) / (s - was))) : l; break; } was = s; wl = l; l += 0.004; }
    }
  }
  const spread = (s) => { const i = clamp((s - P0) / (1.08 - P0)) * PUSH, n = min(PUSH - 1, floor(i)); return mix(push[n], push[n + 1], i - n); };

  let cv = null, g = null, key = '', k = 1, X = 0, Y = 0, E = 1, cs = 1, sn = 0, skip = 1;
  const px = (x) => X + x * E, py = (y) => Y + (y - 10) * E;                                   // viewBox -> canvas
  /* one iris outline onto the canvas; pushed: it is part of the spiral, so the pupil moves it */
  function trace(a, pushed) {
    for (let i = 0; i < a.length; i += 2) {
      let x = a[i], y = a[i + 1];
      if (pushed && pup > P0 + 0.0005) { let c = 1, ux = 0, uy = 0, s = 1, l = 1; for (let n = 0; n < 3; n++) { ux = x - HX * c; uy = y - HY * c; s = hypot(ux, uy) || 1e-6; l = spread(s); const f = clamp(1 - l ** 4); c = (1 - f) * kh + f; } x = HX * kh + (ux / s) * l; y = HY * kh + (uy / s) * l; }
      outward(cs * x - sn * y, -(sn * x + cs * y)); const xx = px(seen[0]), yy = py(seen[1]);
      if (i) g.lineTo(xx, yy); else g.moveTo(xx, yy);
    }
    g.closePath();
  }
  const shape = (a, pushed) => { g.beginPath(); trace(a, pushed); };

  /* ---------- the lids ---------- */
  const wide = EyeKit.lidWidths(N), colX = (i) => -500 + (1000 * i) / (N - 1), T = { top: [], bot: [] }; let lidRef = null, marks = null, open = 1;
  function table(lids) {
    if (lids === lidRef) return; lidRef = lids; open = lids.open ?? 1; marks = EyeKit.lidMarks(open); const none = (i) => i < 0 || i >= N || (lids[2 * i] >= 399 && lids[2 * i + 1] <= -399);
    ['top', 'bot'].forEach((side, e) => { T[side] = []; for (let i = 0; i < N; i++) { if (none(i)) { T[side][i] = null; continue; } const a = none(i - 1) ? i : i - 1, b = none(i + 1) ? i : i + 1, s = b > a ? (lids[2 * b + e] - lids[2 * a + e]) / (colX(b) - colX(a)) : 0; T[side][i] = { x: colX(i), y: lids[2 * i + e], s, q: sqrt(1 + s * s), w: wide[2 * i + e] }; } });
  }
  /* a brush ribbon along points {x, y, s, q, w} (s: the slope, q: its length) */
  function ribbon(pts, hair, past, more = 0) {
    const at = (p, d, f) => { const w = (max(p.w, hair) / 2 + more) * d, x = (p.x - (p.s / p.q) * w) * past, y = 10 + (p.y + w / p.q - 10) * past; g[f](px(x), py(y)); };
    pts.forEach((p, i) => at(p, -1, i ? 'lineTo' : 'moveTo')); for (let i = pts.length - 1; i >= 0; i--) at(pts[i], 1, 'lineTo'); g.closePath();
  }
  /* a brush ribbon along marks [a, b) (x, y, width) */
  function brush(a, b, hair, past, more = 0) {
    const L = []; for (let i = a; i < b; i++) { const p = i * 4, m = max(a, i - 1) * 4, n = min(b - 1, i + 1) * 4, dx = marks[n] - marks[m], dy = marks[n + 1] - marks[m + 1], l = hypot(dx, dy) || 1, w = max(marks[p + 2], hair) / 2 + more; L.push([marks[p], marks[p + 1], (-dy / l) * w, (dx / l) * w]); }
    const put = (x, y, f) => g[f](px(x * past), py(10 + (y - 10) * past));
    L.forEach(([x, y, u, v], i) => put(x + u, y + v, i ? 'lineTo' : 'moveTo')); L.reverse().forEach(([x, y, u, v]) => put(x - u, y - v, 'lineTo')); g.closePath();
  }
  /* the space between two lines that follow the lids: a, b units in from the ribbons' own edges
     (b: null, up to the lower lid's; otherwise as far under the upper lid) */
  function between(a, b, past, bare) {
    const up = [], lo = []; g.beginPath();
    for (let i = 0; i < N; i++) { const t = T.top[i], o = T.bot[i]; if (!t) continue; const y0 = t.y + ((bare ? 0 : t.w / 2) + a) * t.q, y1 = b === null ? o.y - ((bare ? 0 : o.w / 2) + a) * o.q : t.y + (t.w / 2 + b) * t.q; if (y1 <= y0) continue; up.push([t.x, y0]); lo.push([t.x, y1]); }
    if (up.length < 2) return false; const put = ([x, y], f) => g[f](px(x * past), py(10 + (y - 10) * past));
    up.forEach((p, i) => put(p, i ? 'lineTo' : 'moveTo')); lo.reverse().forEach((p) => put(p, 'lineTo')); g.closePath(); return true;
  }

  /* ---------- the white of the eye: a small picture, one pixel a dot of the print ---------- */
  const dots = document.createElement('canvas'), dg = dots.getContext('2d'); let dotsFor = '', dotsLid = null, lit = null, DX = 0, DY = 0, cell = 1;
  function white(ink) {
    const id = [X, Y, E, cell].join(), W = ceil((880 * E) / cell), H = ceil((520 * E) / cell); if (id === dotsFor && lidRef === dotsLid) return;
    if (id !== dotsFor) {
      dotsFor = id; DX = floor(px(-470) / cell); DY = floor(py(-215) / cell); dots.width = W; dots.height = H; lit = new Float32Array(W * H);
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const x = ((DX + i + 0.5) * cell - X) / E / VB, y = -((DY + j + 0.5) * cell - Y) / E / VB - CAMY, z = ZL - CAMZ, l = hypot(x, y, z), b = (CAMY * y + CAMZ * z) / l, h = R * R - (CAMY * CAMY + CAMZ * CAMZ - b * b); if (h <= 0) continue;
        const t = (-b - sqrt(h)) / l, d = (x * t * LK[0] + (CAMY + y * t) * LK[1] + (CAMZ + z * t) * LK[2]) / R; lit[j * W + i] = step(0.6, 0.68, max((d + 0.35) / 1.35, 0));
      }
    }
    dotsLid = lidRef; const im = dg.createImageData(W, H), out = new Uint32Array(im.data.buffer), rgb = new Uint32Array(new Uint8ClampedArray([...ink, 255]).buffer)[0];
    for (let i = 0; i < W; i++) {
      const u = (((DX + i + 0.5) * cell - X) / E + 500) / 1000 * (N - 1), n = floor(u), f = u - n, a = T.top[n], b = T.top[n + 1], c = T.bot[n], d = T.bot[n + 1]; if (!a || !b) continue;
      const t = mix(a.y, b.y, f), o = mix(c.y, d.y, f), qt = mix(a.q, b.q, f), qo = mix(c.q, d.q, f), wt = mix(a.w, b.w, f) / 2 + MARGIN, wo = mix(c.w, d.w, f) / 2 + MARGIN;
      for (let j = 0; j < H; j++) { const s = lit[j * W + i]; if (!s) continue; const y = 10 + ((DY + j + 0.5) * cell - Y) / E, e = (y - t) / qt - wt, h = (o - y) / qo - wo; if (e < OCC || h <= 0) continue;
        if (s * step(0, 70, e) * step(0, 36, h) + 0.5 + ((BAYER[((DY + j) & 3) * 4 + ((DX + i) & 3)] + 0.5) / 16 - 0.5) * 0.7 >= 1) out[j * W + i] = rgb; }
    }
    dg.putImageData(im, 0, 0);
  }
  /* the thin arc where the ball turns away, by the outer corner */
  function crescent(past) {
    const a = [], b = [];
    for (let i = 0; i <= 60; i++) {
      const w = -0.29 + mix(-1, 1, i / 60), x = cos(w), y = sin(w), at = (f) => { const r = sqrt(1 - (1 - f) ** 2) * R, z = (1 - f) * R, n = (CAMZ - ZL) / (CAMZ - z); return [r * x * n * VB, 10 - (CAMY + (r * y - CAMY) * n) * VB]; };
      const [vx, vy] = at(RIM_F), u = ((vx + 500) / 1000) * (N - 1), n = floor(u), t = T.top[n], o = T.bot[n]; if (!t || !T.top[n + 1]) continue;
      const f = u - n, d = min((vy - mix(t.y, T.top[n + 1].y, f)) / t.q - t.w / 2, (mix(o.y, T.bot[n + 1].y, f) - vy) / o.q - o.w / 2) - MARGIN, r = sqrt(1 - (1 - RIM_F) ** 2) * R, z = (1 - RIM_F) * R, back = -sp * (r * y) + cp * (sy_ * r * x + cy_ * z);
      const thin = step(0.62, 0.93, x * RIMD[0] + y * RIMD[1]) * step(0, 22, d) * step(0.02, 0.2, ZL - back); if (thin <= 0.05) continue; a.push(at(RIM_F + RIM_W * thin)); b.push(at(RIM_F - RIM_W * thin));
    }
    if (a.length < 2) return; g.beginPath(); [...a, ...b.reverse()].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](px(x), py(y))); g.fill();
  }

  /* ---------- the sheet: the spiral grown past its rim, then unrolled (the shader's sheet()) ---------- */
  function sheet(s, vw, vh, eye, rows) {
    const [cx, cy, r] = s.view, [sh, , , climb] = s.open, [un, bend, line, rim] = s.roll, p = SB * TAU * r, A = bend > cy * 1.05 ? min(PI, atan2(vw / 2 + 10, bend - cy) * 1.02) : PI, whole = A === PI;
    const reach = (x, y) => (x * x + y * (y + 2 * bend)) / (hypot(x, y + bend) + bend || 1), far = min(rim, max(reach(vw / 2, vh - cy), reach(vw / 2, -cy)) + 2);
    const n = floor(clamp(2 * A / sqrt(0.7 / (bend + far)), 10, 260)), end = whole ? PI + 0.004 : A, put = (a, y, f) => { const h = sin(a / 2); g[f]((cx - (bend + y) * sin(a)) * k, (cy + y * cos(a) - 2 * bend * h * h) * k); };
    const disc = (y) => { g.beginPath(); for (let i = 0; i <= n; i++) put(mix(-A, A, i / n), y, i ? 'lineTo' : 'moveTo'); if (!whole) { g.lineTo(-9 * k, -99 * k); g.lineTo((vw + 9) * k, -99 * k); } g.closePath(); };
    disc(far); g.fillStyle = eye; g.fill(); if (sh < 1 && rows) { g.globalAlpha = 1 - sh; rows(); g.globalAlpha = 1; }
    const turnAt = (a) => ((a + PI / 2 - s.spin) / TAU) * climb, always = un * 4 >= 0.5, eu = ez(un); g.fillStyle = css(VOID); g.beginPath();
    for (let m = floor(-turnAt(end)) - 1; m <= ceil(far / p - turnAt(-end)); m++) {
      const out = [], inn = [];
      for (let i = 0; i <= n; i++) { const a = mix(-end, end, i / n), at = m + turnAt(a), t = at * TAU; if (at < 0 || (!always && t < T0 - 0.4)) continue; const h = mix(half(clamp(t, T0, 14), 0) * mix(1, 0.2 + 0.8 * ez((TM - t) / 2.2), 1 - sh) * r, line / 2, eu), y = at * p; if (y - h > far) continue; out.push([a, min(far, y + h)]); inn.push([a, max(0, y - h)]); }
      if (out.length < 2) continue; out.forEach(([a, y], i) => put(a, y, i ? 'lineTo' : 'moveTo')); inn.reverse().forEach(([a, y]) => put(a, y, 'lineTo')); g.closePath();
    }
    g.fill(); const dot = 1 - step(0, 0.12, un); if (dot > 0) { const c = cos(s.spin), d = sin(s.spin); g.beginPath(); g.arc((cx + r * (c * HX - d * HY)) * k, (cy + r * (d * HX + c * HY)) * k, DOT * r * dot * k, 0, TAU); g.fill(); }
    if (un > 0) { disc(r * 0.09 * step(0, 0.08, un) * (1 - un)); g.fill(); }
  }

  let paint = null, paintFor = '';
  function paints(eye, dark) {
    const id = eye.join() + dark; if (id === paintFor) return paint; paintFor = id; const ink = blend(VOID, eye, 0.18), tile = (a, b) => { const c = document.createElement('canvas'); c.width = 16; c.height = 3 * dark; const x = c.getContext('2d'); x.fillStyle = css(b); x.fillRect(0, 0, 16, 3 * dark); x.fillStyle = css(a); x.fillRect(0, 0, 16, dark); return g.createPattern(c, 'repeat'); };
    return (paint = { ink, eye: css(eye), hot: css(blend(eye, BONE, 0.45)), body: tile(ink, eye), shade: tile(VOID, ink) });
  }

  return {
    init(canvas, alpha = false) { cv = canvas; g = cv.getContext('2d', { alpha }); key = ''; return !!g; },
    /* fewer pixels for a slow computer: every step is one more screen pixel to each of ours */
    slower() { if (skip < 3) skip++; key = ''; },
    draw(s) {
      const { vw, vh } = s, dpr = devicePixelRatio || 1, [sh, wideOpen, glint] = s.open; let n = skip; while (n < 8 && (dpr / n > 2 || vw * vh * (dpr / n) ** 2 > 4.2e6)) n++; k = dpr / n;
      const id = [vw, vh, k, s.cx, s.cy, s.eyeW, s.yaw.toFixed(4), s.pitch.toFixed(4), s.spin.toFixed(4), s.pupil.toFixed(4), ...s.open, ...s.roll].join(); if (id === key && s.lids === lidRef) return; key = id;   // nothing has moved
      const w = max(1, Math.round(vw * k)), h = max(1, Math.round(vh * k)), fine = clamp(min(vw, vh * 1.3) / 1000, 0.5, 1); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      cell = max(1, Math.round(2 * k * fine)); const full = paints(s.eye, max(1, Math.round(k * fine))), c = s.set ? { ...full, body: full.eye, shade: full.ink } : full;   // (no scanlines once it is turned on its side)
      E = (s.eyeW / 1000) * k; X = s.cx * k; Y = s.cy * k; g.globalAlpha = 1; g.fillStyle = css(VOID); if (s.set) g.clearRect(0, 0, w, h); else g.fillRect(0, 0, w, h);
      if (wideOpen >= 1) { sheet(s, vw, vh, c.eye); return; }
      const past = Math.exp(2.8 * wideOpen * wideOpen), hair = 1000 / s.eyeW / past; table(s.lids); lens(s.yaw, s.pitch); dilate(s.pupil); cs = cos(s.spin); sn = sin(s.spin);

      const lids = (more) => {
        for (const side of [T.top, T.bot]) { const pts = side.filter((p, i) => p && (p.w > 0 || side[i - 1]?.w > 0 || side[i + 1]?.w > 0));   // (out to the column where each one ends)
          if (pts.length > 1) { g.beginPath(); ribbon(pts, hair, past, more); g.fill(); } }
        g.beginPath(); brush(0, EyeKit.MARK_TAIL, hair, past, more); g.fill();
        const tip = s.set && T.top.find((p) => p); if (tip) { g.beginPath(); g.arc(px(tip.x * past), py(10 + (tip.y - 10) * past), (more + 2.4) * past * E, 0, TAU); g.fill(); }   // (the two strokes meet in a round corner)
      };
      if (s.set) { lids(s.set); if (between(0, null, past, true)) g.fill(); }   // set into a surface: only the eye itself, with an edge this wide
      g.save();
      if (between(MARGIN, null, past)) {
        g.clip(); white(c.ink); g.imageSmoothingEnabled = false; g.drawImage(dots, DX * cell, DY * cell, dots.width * cell, dots.height * cell); g.fillStyle = c.eye; crescent();
        const under = () => { g.save(); if (between(MARGIN, MARGIN + OCC, past)) { g.clip(); g.fillStyle = c.shade; g.fillRect(0, 0, w, h); } g.restore(); };
        if (sh > 0) sheet(s, vw, vh, c.eye, () => { g.save(); g.clip(); g.fillStyle = c.body; g.fillRect(0, 0, w, h); under(); g.restore(); });
        else {
          g.fillStyle = css(VOID); limbus(); g.fill(); g.save(); g.clip(); shape(DISC); g.fillStyle = c.body; g.fill(); g.save(); g.clip(); under(); g.restore();
          g.fillStyle = css(VOID); for (const a of INKED) { shape(a, true); g.fill(); }
          if (pup > P0 + 0.0005) { shape(ring(pup, 90).map((v, i) => v + (i % 2 ? HY : HX) * kh)); g.fill(); }
          g.restore();
        }
        if (glint > 0 && sh === 0) {
          const ox = sin(s.yaw) * ZI / LIMB * 0.62, oy = sin(s.pitch) * ZI / LIMB * 0.62, u = VB * LIMB; g.globalAlpha = glint; g.fillStyle = c.hot; g.beginPath();
          for (let i = 0; i < 64; i++) { const a = (i / 64) * TAU, ga = 2.36 + 0.36 * cos(a), r = 0.69 + 0.052 * sin(a); g[i ? 'lineTo' : 'moveTo'](px((ox + r * cos(ga)) * u), py(10 + (oy - r * sin(ga)) * u)); } g.fill(); g.globalAlpha = 1;
        }
      }
      g.restore();
      /* the wet line, and the fold that closes the inner corner */
      const wet = min(1, open * 3), [w0, w1] = EyeKit.wetSpan, low = T.bot.filter((p) => p && p.x > w0 && p.x < w1), tear = clamp((open - 0.45) / 0.3);
      g.save(); if (between(0, null, past, true)) {
        g.clip(); const f = g.createLinearGradient(px(w0 * past), 0, px(w1 * past), 0), hot = blend(s.eye, BONE, 0.45).map(Math.round).join(' '); for (let i = 0; i <= 16; i++) f.addColorStop(i / 16, `rgb(${hot} / ${clamp(sin((i / 16) * PI) * 1.8 * wet).toFixed(3)})`);
        g.strokeStyle = f; g.lineWidth = k; g.beginPath(); low.forEach((p, i) => { const d = p.w / 2 + WET_IN + hair / 2; g[i ? 'lineTo' : 'moveTo'](px((p.x + (p.s / p.q) * d) * past), py(10 + (p.y - d / p.q - 10) * past)); }); g.stroke();
        if (tear > 0) { g.globalAlpha = tear; g.fillStyle = c.eye; g.beginPath(); brush(EyeKit.MARK_TAIL, EyeKit.MARK_TAIL + EyeKit.MARK_CAR, hair, past); g.fill(); }
      }
      g.restore(); g.fillStyle = c.eye;
      lids(0);
    },
  };
  };
  window.Eye2D = make(); window.Eye2D.make = make;
})();
