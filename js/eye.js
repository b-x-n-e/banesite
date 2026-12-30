/* ==========================================================================
   The eye. Brush-stroke lids drawn as tapered bezier ribbons, a spiral iris
   with fibers and a still gloss over it, capillaries in the white, and a clip
   that follows the lids when they blink.
   Coordinate space: viewBox -500 -320 1000 640, iris centered at (0, 10).
   ========================================================================== */

(() => {
  const P = (x, y) => ({ x, y });
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerpP = (p, q, t) => P(lerp(p.x, q.x, t), lerp(p.y, q.y, t));
  const n1 = (v) => (Math.round(v * 10) / 10).toString();

  function bez(c, t) {
    const u = 1 - t;
    const a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
    return P(a * c[0].x + b * c[1].x + d * c[2].x + e * c[3].x, a * c[0].y + b * c[1].y + d * c[2].y + e * c[3].y);
  }
  function dbez(c, t) {
    const u = 1 - t;
    return P(
      3 * u * u * (c[1].x - c[0].x) + 6 * u * t * (c[2].x - c[1].x) + 3 * t * t * (c[3].x - c[2].x),
      3 * u * u * (c[1].y - c[0].y) + 6 * u * t * (c[2].y - c[1].y) + 3 * t * t * (c[3].y - c[2].y),
    );
  }
  function widthAt(t, w0, wm, w1, pk) {
    if (t < pk) return w0 + (wm - w0) * Math.sin((t / pk) * Math.PI / 2);
    const s = (t - pk) / (1 - pk);
    return wm + (w1 - wm) * (1 - Math.cos(s * Math.PI / 2));
  }

  /* A brush stroke: a filled ribbon along a cubic, thin at the ends. */
  function taper(c, w0, wm, w1, pk = 0.5, n = 60) {
    const L = [], R = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = bez(c, t), d = dbez(c, t);
      const len = Math.hypot(d.x, d.y) || 1;
      const nx = -d.y / len, ny = d.x / len;
      const w = widthAt(t, w0, wm, w1, pk) / 2;
      L.push(n1(p.x + nx * w) + ' ' + n1(p.y + ny * w));
      R.push(n1(p.x - nx * w) + ' ' + n1(p.y - ny * w));
    }
    return 'M' + L.join('L') + 'L' + R.reverse().join('L') + 'Z';
  }

  /* A ribbon along a polyline with its own width at every point. */
  function ribbon(pts, ws) {
    const n = pts.length - 1, L = [], R = [];
    for (let i = 0; i <= n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], p = pts[i];
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const w = ws[i] / 2;
      L.push(n1(p.x + nx * w) + ' ' + n1(p.y + ny * w));
      R.push(n1(p.x - nx * w) + ' ' + n1(p.y - ny * w));
    }
    return 'M' + L.join('L') + 'L' + R.reverse().join('L') + 'Z';
  }

  /* The same brush along any polyline (arrays of {x, y}). */
  function taperPoly(pts, w0, wm, w1, pk = 0.5) {
    const n = pts.length - 1;
    return ribbon(pts, pts.map((_, i) => widthAt(i / n, w0, wm, w1, pk)));
  }

  /* The eye, traced from the avatar (img/eye.png) into this viewBox.
     The inner corner is a small triangle: the rim runs from the start of the
     upper lid down to a rounded tip and out along the lower lid, and the
     caruncle closes it off. Upper lid and tail are one stroke; a second line
     runs just outside the lower lid toward the tail; the under-eye line sits
     low and to the left. */
  const G = {
    upper:   [P(-402, 75), P(-300, -160), P(210, -290), P(388, -25)],
    closed:  [P(-402, 75), P(-340, 290), P(250, 310), P(388, -25)],
    corner:  [P(-402, 75), P(-428, 112), P(-478, 170), P(-445, 182)],
    lower:   [P(-445, 182), P(-250, 250), P(250, 300), P(388, -25)],
    caruncle:[P(-398, 86), P(-386, 128), P(-366, 170), P(-338, 207)],
    crease:  [P(-432, -15), P(-270, -300), P(230, -350), P(412, -160)],
    under:   [P(-336, 248), P(-230, 286), P(-80, 314), P(52, 322)],
  };
  const TAIL_C2 = P(438, -12), TAIL_END = P(464, -9);

  function upperAt(o) { return G.upper.map((p, i) => lerpP(G.closed[i], p, o)); }

  /* Sample a cubic as points, with the unit normal at each. */
  function samples(c, n, t0 = 0, t1 = 1) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = t0 + (t1 - t0) * (i / n), p = bez(c, t), d = dbez(c, t), len = Math.hypot(d.x, d.y) || 1;
      out.push({ t, p, n: P(-d.y / len, d.x / len) });
    }
    return out;
  }

  /* The upper lid and its outer tail as one tapered stroke. */
  function upperStroke(c) {
    const pts = [], ws = [], N = 64, M = 16;
    for (let i = 0; i <= N; i++) { const t = i / N; pts.push(bez(c, t)); ws.push(widthAt(t, 2.6, 13.5, 7.5, 0.5)); }
    const d = dbez(c, 1), len = Math.hypot(d.x, d.y) || 1, k = c[3];
    const tail = [k, P(k.x + (d.x / len) * 16, k.y + (d.y / len) * 16), TAIL_C2, TAIL_END];
    for (let i = 1; i <= M; i++) { const t = i / M; pts.push(bez(tail, t)); ws.push(0.3 + 7.2 * Math.pow(1 - t, 1.25)); }
    return ribbon(pts, ws);
  }

  /* The rim: down from the upper lid's start, round the tip of the inner
     corner and out along the lower lid to the outer corner, in one stroke. */
  function rimStroke() {
    const pts = [], ws = [];
    for (const s of samples(G.corner, 18)) { pts.push(s.p); ws.push(2.6 + 6 * Math.sin((s.t * Math.PI) / 2)); }
    for (const s of samples(G.lower, 64).slice(1)) { pts.push(s.p); ws.push(widthAt(s.t, 8.6, 10.5, 1.4, 0.42)); }
    return ribbon(pts, ws);
  }

  /* A line that follows the lower lid at an offset (outward > 0), between t0 and t1. */
  function alongLower(t0, t1, off, w) {
    const pts = [], ws = [], S = samples(G.lower, 40, t0, t1);
    S.forEach((s, i) => { const u = i / (S.length - 1), o = off(u); pts.push(P(s.p.x + s.n.x * o, s.p.y + s.n.y * o)); ws.push(w(u)); });
    return ribbon(pts, ws);
  }

  function creaseAt(o) {
    const drop = (1 - o) * 70;
    return G.crease.map((p, i) => (i === 1 || i === 2 ? P(p.x, p.y + drop) : P(p.x, p.y + drop * 0.3)));
  }

  /* The opening the iris lives in, in objectBoundingBox units. */
  function clipPath(o) {
    const u = upperAt(o), l = G.lower, c = G.corner;
    const X = (p) => n1(((p.x + 500) / 1000) * 1000) / 1000;
    const Y = (p) => n1(((p.y + 320) / 640) * 1000) / 1000;
    const q = (p) => X(p) + ' ' + Y(p);
    return `M${q(u[0])}C${q(u[1])} ${q(u[2])} ${q(u[3])}C${q(l[2])} ${q(l[1])} ${q(l[0])}C${q(c[2])} ${q(c[1])} ${q(c[0])}Z`;
  }

  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Where the spiral starts: the pupil sits here, as the head of the band. */
  const SPIRAL_T0 = 1.3;
  const pupilAt = (rMax, turns) => { const r = (rMax / (turns * Math.PI * 2)) * SPIRAL_T0; return [Math.cos(SPIRAL_T0) * r, Math.sin(SPIRAL_T0) * r]; };

  /* Archimedean spiral as a band, like the avatar's: thin throughout, a
     little fuller through the middle turns, narrowing into the pupil it grows from,
     thinning again at the rim where it hands off to the fray. */
  function spiralBand(rMax, turns, wIn, wOut, t0 = SPIRAL_T0) {
    const b = rMax / (turns * Math.PI * 2);
    const tMax = turns * Math.PI * 2;
    const ease = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
    const O = [], I = [];
    for (let t = t0; t <= tMax + 1e-6; t += 0.03) {
      const r = b * t, u = r / rMax;
      const body = wIn + (wOut - wIn) * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 0.7;
      const w = (body / 2) * (0.4 + 0.6 * ease((t - t0) / 3.2)) * (0.2 + 0.8 * ease((tMax - t) / 2.2));
      const c = Math.cos(t), s = Math.sin(t);
      O.push(n1((r + w) * c) + ' ' + n1((r + w) * s));
      I.push(n1(Math.max(0, r - w) * c) + ' ' + n1(Math.max(0, r - w) * s));
    }
    return 'M' + O.join('L') + 'L' + I.reverse().join('L') + 'Z';
  }

  /* Where the spiral reaches the rim it splits, like the avatar's, into a
     few hairlines that peel off its outer edge, run along the rim and thin out
     to nothing. Each stays inside the disc and the strands never cross. */
  function spiralFray(rMax, turns, count = 3) {
    const b = rMax / (turns * Math.PI * 2), tMax = turns * Math.PI * 2;
    let d = '';
    for (let k = 0; k < count; k++) {
      const pts = [], start = tMax - 2.6 + k * 0.5, span = 1.6 + k * 0.55, gap = 4 + k * 5.5;
      for (let i = 0; i <= 48; i++) {
        const v = i / 48, t = start + span * v;
        const rr = Math.min(rMax + 18, b * t + gap * Math.sin(Math.min(1, v * 2.2) * Math.PI / 2));
        pts.push(P(Math.cos(t) * rr, Math.sin(t) * rr));
      }
      d += taperPoly(pts, 0.4, 3.4 - k * 0.55, 0.3, 0.45);
    }
    return d;
  }

  /* Fibers: thin tapered threads from the pupil out toward the rim, each a
     different length, curling a little with the spiral so the iris reads as
     muscle pulled into the vortex. */
  function fibers(r, n, r0, r1, wMax, swirl = 0.55) {
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.06;
      const a0 = r0 + r() * 14, a1 = r1 * (0.5 + r() * 0.5), w = wMax * (0.45 + r() * 0.55), wav = (r() - 0.5) * 0.08;
      const pts = [];
      for (let j = 0; j <= 8; j++) {
        const u = j / 8, rr = a0 + (a1 - a0) * u, th = a + swirl * ((rr - r0) / r1) + Math.sin(u * 6 + i) * wav;
        pts.push(P(Math.cos(th) * rr, Math.sin(th) * rr));
      }
      d += taperPoly(pts, 0.2, w * 2, 0.2, 0.4);
    }
    return d;
  }

  let uid = 0;
  /* Full iris disc: gradient body, spiral, frayed rim. Size via CSS.
     detail adds the close-up layer for the big eye: radial fibers, a ragged
     collarette, crypts, flecks and a darker limbal ring. */
  function spiralSVG({ rings = true, dark = '#0b0103', detail = false } = {}) {
    const id = 'irg' + (++uid);
    const R = 190, TURNS = 3.9;
    let extra = '';
    if (detail) {
      const r = rng(41);
      let coll = '';
      for (let i = 0; i <= 120; i++) {
        const a = (i / 120) * Math.PI * 2, rr = 64 + Math.sin(a * 7) * 5 + Math.sin(a * 13 + 1) * 3 + Math.sin(a * 29 + 2) * 1.5;
        coll += (i ? 'L' : 'M') + n1(Math.cos(a) * rr) + ' ' + n1(Math.sin(a) * rr);
      }
      let crypts = '';
      for (let i = 0; i < 26; i++) {
        const a = r() * Math.PI * 2, rr = 78 + r() * 120, len = 6 + r() * 12, w = 1.6 + r() * 2.4;
        const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
        crypts += `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(len)}" ry="${n1(w)}" transform="rotate(${n1((a * 180) / Math.PI)} ${n1(x)} ${n1(y)})"/>`;
      }
      let flecks = '';
      for (let i = 0; i < 34; i++) {
        const a = r() * Math.PI * 2, rr = 40 + r() * 170;
        flecks += `<circle cx="${n1(Math.cos(a) * rr)}" cy="${n1(Math.sin(a) * rr)}" r="${n1(0.8 + r() * 1.8)}"/>`;
      }
      extra = `
      <path d="${fibers(r, 150, 58, 214, 1.5)}" fill="${dark}" opacity=".16"/>
      <path d="${fibers(r, 120, 62, 208, 1.3)}" style="fill:var(--eye-hi)" opacity=".28"/>
      <g fill="${dark}" opacity=".16">${crypts}</g>
      <path d="${coll}Z" fill="none" style="stroke:var(--eye-hi)" stroke-width="2.4" opacity=".4"/>
      <g style="fill:var(--eye-hi)" opacity=".45">${flecks}</g>`;
    }
    return `<svg viewBox="-220 -220 440 440" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="${id}" cx="0" cy="0" r="220" gradientUnits="userSpaceOnUse">
          <stop offset="0" style="stop-color:var(--eye-hi)"/>
          <stop offset=".5" style="stop-color:var(--eye)"/>
          <stop offset=".86" style="stop-color:var(--eye)"/>
          <stop offset="1" style="stop-color:var(--eye-lo)"/>
        </radialGradient>
        ${detail ? `<radialGradient id="${id}l" cx="0" cy="0" r="220" gradientUnits="userSpaceOnUse">
          <stop offset=".84" stop-color="${dark}" stop-opacity="0"/>
          <stop offset=".97" stop-color="${dark}" stop-opacity=".45"/>
          <stop offset="1" stop-color="${dark}" stop-opacity=".8"/>
        </radialGradient>` : ''}
      </defs>
      <circle r="218" fill="url(#${id})"/>${extra}
      <path d="${spiralBand(R, TURNS, 10, 17)}" fill="${dark}"/>
      ${rings ? `<path d="${spiralFray(R, TURNS)}" fill="${dark}"/>` : ''}
      ${detail ? `<circle r="218" fill="url(#${id}l)"/>` : ''}
      <circle cx="${n1(pupilAt(R, TURNS)[0])}" cy="${n1(pupilAt(R, TURNS)[1])}" r="7.5" fill="${dark}"/>
    </svg>`;
  }

  /* The still layer over the iris: a window reflection and two catchlights.
     They do not turn with the spiral, so the eye reads as a wet, lit ball. */
  function glossSVG() {
    const id = 'gl' + (++uid);
    const arc = (r0, r1, a0, a1) => {
      const p = (r, a) => `${n1(Math.cos(a) * r)} ${n1(Math.sin(a) * r)}`;
      return `M${p(r1, a0)}A${r1} ${r1} 0 0 1 ${p(r1, a1)}L${p(r0, a1)}A${r0} ${r0} 0 0 0 ${p(r0, a0)}Z`;
    };
    return `<svg viewBox="-220 -220 440 440" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </linearGradient>
        <radialGradient id="${id}d"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      </defs>
      <path d="${arc(168, 190, 3.6, 4.3)}" fill="url(#${id})" opacity=".22"/>
      <circle cx="-88" cy="-104" r="22" fill="url(#${id}d)" opacity=".75"/>
      <circle cx="104" cy="96" r="9" fill="url(#${id}d)" opacity=".4"/>
    </svg>`;
  }

  /* Lids: returns an updater for the moving strokes. */
  function buildLids(svg) {
    const NS = 'http://www.w3.org/2000/svg';
    const mk = (cls, d) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', cls); if (d) p.setAttribute('d', d); svg.appendChild(p); return p; };
    const crease = mk('lid lid-crease');
    const upper = mk('lid lid-upper');
    mk('lid lid-rim', rimStroke());
    const car = mk('lid lid-caruncle', taper(G.caruncle, 2.4, 6, 2, 0.5));
    // The second line outside the lower lid, starting under the tail.
    mk('lid lid-outer', alongLower(0.5, 1, (u) => 30 - u * 6, (u) => widthAt(1 - u, 2, 7, 0.4, 0.3)));
    mk('lid lid-under', taper(G.under, 1, 9.5, 1, 0.4));
    // The wet waterline just inside the lower lid catches the light.
    mk('lid-wet', alongLower(0.1, 0.86, () => -12, (u) => 2.4 * Math.sin(u * Math.PI)));

    const clip = document.getElementById('eyeClipPath');
    let last = -1;
    return function setOpen(o) {
      o = Math.max(0, Math.min(1, o));
      if (Math.abs(o - last) < 0.002) return;
      last = o;
      upper.setAttribute('d', upperStroke(upperAt(o)));
      // The closing lid sweeps over the caruncle: let it slip out of sight.
      car.style.opacity = Math.min(1, o * 3).toFixed(2);
      crease.setAttribute('d', taper(creaseAt(o), 1, 15, 1, 0.45));
      clip.setAttribute('d', clipPath(o));
    };
  }

  /* The lid opening as columns, for the lit eye (js/eye3d.js), which cuts the ball to
     it: for n columns across the viewBox (x = -500..500), the y of the upper and lower
     lid margins at openness o. It follows the same outline as the SVG clip
     (clipPath): the inner corner's hook is split at its leftmost point, its upper
     branch joins the upper lid and its lower branch the lower lid. A column the lids
     do not open is returned closed (top below bottom); the first closed column past
     each end is pinched to the end's y, so the columns between close at the tip.
     Where the lids are shut the column is closed by 8 units, so the eye's one-pixel
     soft edge leaves no hairline. A column no lid crosses is (400, -400).
     The result carries its openness as `.open`, so the stage can draw the upper lid's
     tail (lidMarks) for the same o without a second field. */
  /* The printed inner corner at openness o (the SVG fallback keeps G.corner). Open, it is
     the avatar's little triangle. As the lid shuts, the hook's top end (where the upper lid
     starts) slides down toward the tip along the lower lid, and its second control point
     turns to the upper lid's own heading, so the upper margin leaves the tip as one tapering
     stroke: a drowsy or blinking eye reads as a brush stroke, not as a flat-topped box or a
     prow. The slide eases in with o * o, so it is all but done at a blink's bottom and the
     open eye barely changes. */
  const HOOK_SHUT = P(-440, 166), HOOK_TURN = 30;
  function cornerAt(o) {
    if (o >= 1) return G.corner;
    const e = o * o, A = lerpP(HOOK_SHUT, G.corner[0], e);
    const u1 = lerpP(G.closed[1], G.upper[1], o), dx = u1.x - A.x, dy = u1.y - A.y, l = Math.hypot(dx, dy) || 1;
    const B = lerpP(P(A.x - (dx / l) * HOOK_TURN, A.y - (dy / l) * HOOK_TURN), G.corner[1], e);
    return [A, B, G.corner[2], G.corner[3]];
  }
  /* The upper lid as printed: the SVG lid's curve, starting where the printed hook ends. */
  function upperPrint(o) { const u = upperAt(o); u[0] = cornerAt(o)[0]; return u; }
  function hookSplit(o = 1) {
    const hook = [], c = cornerAt(o);
    for (let i = 0; i <= 24; i++) hook.push(bez(c, i / 24));
    let tip = 0;
    hook.forEach((p, i) => { if (p.x < hook[tip].x) tip = i; });
    return { tip: hook[tip], top: hook.slice(0, tip + 1).reverse(), bot: hook.slice(tip) };
  }
  function lidRows(o, n = 128) {
    o = Math.max(0, Math.min(1, o));
    const up = upperPrint(o);
    const { top, bot } = hookSplit(o);
    for (let i = 1; i <= 64; i++) top.push(bez(up, i / 64));
    for (let i = 1; i <= 64; i++) bot.push(bez(G.lower, i / 64));
    const at = (pts, x) => {
      if (x < pts[0].x || x > pts[pts.length - 1].x) return null;
      for (let i = 1; i < pts.length; i++) if (x <= pts[i].x) {
        const a = pts[i - 1], b = pts[i], t = (x - a.x) / ((b.x - a.x) || 1);
        return a.y + (b.y - a.y) * t;
      }
      return null;
    };
    const out = new Float32Array(n * 2), open = [];
    for (let i = 0; i < n; i++) {
      const x = -500 + (1000 * i) / (n - 1), t = at(top, x), b = at(bot, x);
      open[i] = t !== null && b !== null;
      if (!open[i]) { out[i * 2] = 400; out[i * 2 + 1] = -400; continue; }
      // Shut here (the upper lid at or below the lower): closed by a few units, so the
      // eye's soft edge leaves no hairline along the lower lid.
      if (t >= b) { out[i * 2] = b + 4; out[i * 2 + 1] = b - 4; } else { out[i * 2] = t; out[i * 2 + 1] = b; }
    }
    const L = top[0], R = up[3];
    for (let i = 0; i < n; i++) {
      if (open[i]) continue;
      const y = open[i + 1] ? L.y : open[i - 1] ? R.y : null;
      if (y !== null) out[i * 2] = out[i * 2 + 1] = y;   // the two lids meet in one point (closed past each other, as a shut column is, they crossed here in a small x)
    }
    out.open = o;
    return out;
  }

  /* The printed lids (js/eye3d.js) are brush ribbons laid along the lid table's margins,
     in viewBox units. At 1440x900 (eye 809px wide, .809px a unit) the upper lid swells to
     25 (20px) and the lower, a thinner line like the avatar's, to 14 (11px);
     both start from a hairline at the inner corner's tip. The upper lid ends at the outer
     corner at about half its peak and flows on into the tail (lidMarks); the lower lid
     thins out to a hairline there. */
  const LID = {
    hair: 1.2,
    upper: [5, 25, 13, 0.5],      // widthAt(t, start, peak, end, peak t) along the upper lid
    lower: [10, 14, 1.2, 0.42],   // the same along the lower lid
    caruncle: [2, 7, 2, 0.5],
  };
  /* x on a cubic whose x only grows: the t there (bisection). */
  function tAtX(c, x) {
    let a = 0, b = 1;
    for (let k = 0; k < 32; k++) { const m = (a + b) / 2; if (bez(c, m).x < x) a = m; else b = m; }
    return (a + b) / 2;
  }
  /* The ribbon widths for n columns (x = -500..500, as lidRows): [upper, lower] per
     column, viewBox units, 0 where no lid runs. They do not change with the openness:
     a column keeps its width as the lid moves. */
  function lidWidths(n = 128) {
    const { tip } = hookSplit(), up = G.upper, lo = G.lower;
    const hook = (x, x1, w1) => LID.hair + (w1 - LID.hair) * Math.sin(((x - tip.x) / (x1 - tip.x)) * Math.PI / 2);
    const out = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const x = -500 + (1000 * i) / (n - 1);
      if (x < tip.x || x > up[3].x) continue;
      out[i * 2] = x < up[0].x ? hook(x, up[0].x, LID.upper[0]) : widthAt(tAtX(up, x), ...LID.upper);
      out[i * 2 + 1] = x < lo[0].x ? hook(x, lo[0].x, LID.lower[0]) : widthAt(tAtX(lo, x), ...LID.lower);
    }
    return out;
  }

  /* The marks the lid table cannot hold, as polylines of (x, y, width, 0), viewBox units:
     the upper lid's outer tail at openness o (the same curve as the SVG stroke's, from the
     lid's last stretch through TAIL_C2 to TAIL_END, thinning to a hairline), MARK_TAIL
     points, then the caruncle line closing the inner corner, MARK_CAR points. The first
     point's fourth value is the openness o (the stage fades the caruncle and the wet line
     out with it as the lid shuts, like the SVG caruncle's opacity: the shut upper lid does
     not reach the inner corner, so it cannot cover them). */
  const MARK_TAIL = 14, MARK_CAR = 9;
  function lidMarks(o = 1) {
    const c = upperAt(Math.max(0, Math.min(1, o)));
    const d = dbez(c, 1), len = Math.hypot(d.x, d.y) || 1, k = c[3];
    const tail = [k, P(k.x + (d.x / len) * 16, k.y + (d.y / len) * 16), TAIL_C2, TAIL_END];
    const pts = [];
    for (const t of [0.92, 0.96]) pts.push([bez(c, t), widthAt(t, ...LID.upper)]);
    for (let i = 0; i < MARK_TAIL - 2; i++) {
      const t = i / (MARK_TAIL - 3);
      pts.push([bez(tail, t), LID.hair + (LID.upper[2] - LID.hair) * Math.pow(1 - t, 1.25)]);
    }
    for (let i = 0; i < MARK_CAR; i++) { const t = i / (MARK_CAR - 1); pts.push([bez(G.caruncle, t), widthAt(t, ...LID.caruncle)]); }
    const out = new Float32Array(pts.length * 4);
    pts.forEach(([p, w], i) => { out[i * 4] = p.x; out[i * 4 + 1] = p.y; out[i * 4 + 2] = w; });
    out[3] = Math.max(0, Math.min(1, o));
    return out;
  }
  /* The wet line's run along the lower lid, viewBox x: from just past the foot of the caruncle, so the two never cross, to t .86. */
  const wetSpan = [bez(G.lower, 0.16).x, bez(G.lower, 0.86).x];

  window.EyeKit = { spiralSVG, glossSVG, buildLids, lidRows, lidWidths, lidMarks, MARK_TAIL, MARK_CAR, wetSpan, taper, taperPoly, P };
})();
