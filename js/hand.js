/* The hand on About: the one that makes the tools, with the site's eye open in its palm.
   A real jointed mesh (js/hand-mesh.js), printed the way everything here is: flat ink, no grays.
   Its light and shade are cut lines, as on a banknote. Each line is a slice through the hand, so it
   swells where the light leaves and bends round every finger; the same lines run on behind it.
     Hand.mount(canvas) -> { fit(), draw(now, dt, s), tap(i), clench(), eye }
   Units are centimeters: x right, y toward the fingertips, z out of the palm. */
window.Hand = (() => {
  'use strict';
  const { min, max, sin, cos, abs, hypot, exp, sqrt, PI, random, round } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k, step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const INK = [5 / 255, 4 / 255, 5 / 255], BONE = [236 / 255, 230 / 255, 218 / 255];
  const FAR = 74, BACK = -7, EYE = { x: -1.0, y: 6.0, w: 6.9, a: -0.26 }, UW = 1040, UH = 700, RISE = 0.42, WIDE = 0.15;   // the camera's distance; the page behind; the eye's place on the palm, its width and tilt; its picture, in the eye's own units; how far the skin swells round it, and how broadly
  let load = null; const here = document.currentScript.src.replace(/[^/]*$/, '');
  const mesh = () => (load ||= new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = here + 'hand-mesh.js'; s.onerror = () => { load = null; no(new Error('no hand')); }; s.onload = () => {
      const H = window.HandMesh, raw = Uint8Array.from(atob(H.data), (c) => c.charCodeAt(0)), n = H.n; H.data = ''; let o = 0;
      const take = (T, len) => { const a = new T(raw.buffer.slice(o, o + len * T.BYTES_PER_ELEMENT)); o += a.byteLength; return a; }, weave = (a, k, f) => { const out = new Float32Array(n * k); for (let c = 0; c < k; c++) for (let i = 0; i < n; i++) out[i * k + c] = f(a[c * n + i], c); return out; };
      const pos = weave(take(Uint16Array, n * 3), 3, (v, c) => H.min[c] + (v / 65535) * (H.max[c] - H.min[c])), tri = take(Uint16Array, H.t), nor = weave(take(Int8Array, n * 3), 3, (v) => v / 127), air = take(Uint8Array, n), dip = take(Int8Array, n), mark = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) { mark[i * 2] = air[i] / 255; mark[i * 2 + 1] = dip[i] / 127; } const bone = weave(take(Uint8Array, n * 3), 3, (v) => v), load_ = weave(take(Uint8Array, n * 3), 3, (v) => v / 255);
      ok({ n, pos, tri, nor, mark, bone, load: load_, joints: H.joints });
    }; document.head.append(s);
  }));

  /* ---------- small matrices: 12 numbers, three columns and a place ---------- */
  const mul = (a, b) => { const o = new Array(12); for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2] + (c === 3 ? a[9 + r] : 0); return o; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); }, less = (a, b) => a.map((v, i) => v - b[i]);
  /* a turn by t about the line through p along u */
  const spin = ([x, y, z], t, p) => { const c = cos(t), s = sin(t), d = 1 - c, m = [c + x * x * d, y * x * d + z * s, z * x * d - y * s, x * y * d - z * s, c + y * y * d, z * y * d + x * s, x * z * d + y * s, y * z * d - x * s, c + z * z * d]; for (let r = 0; r < 3; r++) m.push(p[r] - (m[r] * p[0] + m[3 + r] * p[1] + m[6 + r] * p[2])); return m; };

  const VERT = `#version 300 es
    layout(location=0) in vec3 pos; layout(location=1) in vec3 nor; layout(location=2) in vec2 mark; layout(location=3) in vec3 bone; layout(location=4) in vec3 load;
    uniform mat4x3 bones[16]; uniform mat4x3 place; uniform vec4 view; uniform vec2 at; uniform float grow, flatten_; uniform vec3 lamp;
    out vec3 P, N, Q; out vec2 M;
    void main() {
      mat4x3 b = bones[int(bone.x)] * load.x + bones[int(bone.y)] * load.y + bones[int(bone.z)] * load.z;
      N = normalize(mat3(place) * (mat3(b) * nor)); P = place * vec4(b * vec4(pos, 1.), 1.); Q = pos; M = mark;
      if (flatten_ > 0.) { vec3 d = P - lamp; P = lamp + d * ((${BACK.toFixed(1)} - lamp.z) / d.z); }
      float f = ${FAR.toFixed(1)} / (${FAR.toFixed(1)} - P.z); vec2 s = P.xy * f * view.z + vec2(N.x, N.y) / max(length(N.xy), .2) * grow;
      gl_Position = vec4((at + vec2(s.x, -s.y)) / view.xy * vec2(2., -2.) + vec2(-1., 1.), -P.z / 60., 1.);
    }`, FRAG = `#version 300 es
    precision highp float; in vec3 P, N, Q; in vec2 M; uniform int what; uniform vec3 lamp; uniform vec4 cut, eye; uniform float eyeOpen; uniform mat4x3 place; uniform sampler2D iris; out vec4 o;
    /* the ink of a line set: how much of this pixel is black. w: a line's share of its row */
    float lines(float f, float w) { float a = max(fwidth(f), 1e-4), d = abs(fract(f) - .5); w *= smoothstep(.04, .2, w); return clamp((w * .5 - d) / a + .5, 0., 1.) * min(1., w / a * 2.); }
    void main() {
      vec3 ink = vec3(${INK}), bone = vec3(${BONE}); float row = (P.y + P.z * cut.y) / cut.x;
      if (what == 0) { o = vec4(ink, 1.); return; }
      if (what == 1) { float k = lines(row, .62); o = vec4(ink * k, k); return; }
      vec3 n = normalize(N);
      vec2 e = Q.xy - eye.xy; e = vec2(e.x * cos(eye.w) + e.y * sin(eye.w), -e.x * sin(eye.w) + e.y * cos(eye.w)) / eye.z; vec2 p = vec2(e.x, e.y / eyeOpen);
      float on = smoothstep(-1.2, -.2, Q.z) * smoothstep(10.6, 9.6, Q.y);
      /* the socket: the skin swells round the eye, so the light and the cut lines bend about it */
      vec2 sk = vec2(e.x, e.y * 1.8); float sl = max(length(sk), 1e-3), sd = (sl - .53) / ${WIDE}, up = ${RISE} * exp(-sd * sd) * on * smoothstep(.2, .6, n.z); vec2 sg = up * -2. * sd / ${WIDE} / sl * vec2(sk.x, sk.y * 1.8) / eye.z;
      vec3 lean = mat3(place) * vec3(sg.x * cos(eye.w) - sg.y * sin(eye.w), sg.x * sin(eye.w) + sg.y * cos(eye.w), 0.); n = normalize(n - lean + n * dot(n, lean)); row += up * cut.y / cut.x;
      vec3 l = normalize(lamp - P); float lit = dot(n, l);
      float t = smoothstep(-.5, 1.1, lit) * mix(.3, 1., smoothstep(.15, .95, M.x)) - 1.6 * max(M.y - .13, 0.) - .34 * (1. - n.z);
      float ring = length(e * vec2(1., 1.75 / mix(.55, 1., eyeOpen))); t -= on * .12 * exp(-pow((ring - .5) / .085, 2.));
      t -= .22 * smoothstep(.45, .05, n.z);
      float k = lines(row, clamp(.98 - 1.22 * t, 0., 1.));
      k = max(k, lines((P.x * .8 - P.y * .6 + (P.z + up) * cut.y) / cut.x, clamp(.45 - 2.6 * t, 0., .6)));
      vec3 c = mix(bone, ink, k);
      vec4 i = texture(iris, vec2(.5 + p.x * ${(1000 / UW).toFixed(5)}, .5 - p.y * ${(1000 / UH).toFixed(5)})); if (abs(e.x) < .515 && abs(p.y) < .34) c = mix(c, i.rgb, i.a * step(.5, on));
      o = vec4(c, 1.);
    }`, PAGE = `#version 300 es
    out vec2 s; uniform vec4 view; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); s = vec2(p.x, 1. - p.y) * view.xy; gl_Position = vec4(p * 2. - 1., 0., 1.); }`, BEHIND = `#version 300 es
    precision highp float; in vec2 s; uniform vec4 view, cut, fade; uniform vec2 at; out vec4 o;
    void main() { float f = ${((FAR - BACK) / FAR).toFixed(5)} / view.z, y = -(s.y - at.y) * f, r = (y + ${BACK.toFixed(1)} * cut.y) / cut.x, w = .16 * smoothstep(fade.x, fade.y, s.x), a = fwidth(r), k = clamp((w * .5 - abs(fract(r) - .5)) / a + .5, 0., 1.) * smoothstep(.0, .06, w); o = vec4(vec3(${INK}) * k, k); }`;

  function card(cv, m) {
    const gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true }); if (!gl) return null;
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return { p, u }; };
    const A = prog(VERT, FRAG), B = prog(PAGE, BEHIND), vao = gl.createVertexArray(), none = gl.createVertexArray(); gl.bindVertexArray(vao);
    [[m.pos, 3], [m.nor, 3], [m.mark, 2], [m.bone, 3], [m.load, 3]].forEach(([a, k], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 0, 0); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.tri, gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const all = new Float32Array(16 * 12);
    return (f) => {
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      gl.useProgram(B.p); gl.bindVertexArray(none); gl.uniform4f(B.u.view, f.W, f.H, f.S, 0); gl.uniform4f(B.u.cut, ...f.cut); gl.uniform2f(B.u.at, f.x, f.y); gl.uniform4f(B.u.fade, ...f.fade); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(A.p); gl.bindVertexArray(vao); f.bones.forEach((b, i) => all.set(b, i * 12)); gl.uniformMatrix4x3fv(A.u.bones, false, all); gl.uniformMatrix4x3fv(A.u.place, false, f.place);
      if (f.fresh) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f.iris); }
      gl.uniform4f(A.u.view, f.W, f.H, f.S, 0); gl.uniform2f(A.u.at, f.x, f.y); gl.uniform4f(A.u.cut, ...f.cut); gl.uniform3f(A.u.lamp, ...f.lamp); gl.uniform4f(A.u.eye, EYE.x, EYE.y, EYE.w, EYE.a); gl.uniform1f(A.u.eyeOpen, f.slit);
      const pass = (what, grow, flat, lamp) => { gl.uniform1i(A.u.what, what); gl.uniform1f(A.u.grow, grow); gl.uniform1f(A.u.flatten_, flat); gl.uniform3f(A.u.lamp, ...lamp); gl.drawElements(gl.TRIANGLES, m.tri.length, gl.UNSIGNED_SHORT, 0); };
      pass(1, 0, 1, f.high); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); pass(0, f.edge, 0, f.lamp); gl.cullFace(gl.BACK); pass(2, 0, 0, f.lamp);
    };
  }

  /* The same print without a graphics card: the hand is worked out here, a pixel at a time. First
     which facet each pixel sees, then the ink of that pixel, once. */
  function press(cv, m) {
    const g = cv.getContext('2d'), n = m.n, T = m.tri.length / 3, v = new Float32Array(n * 3), nn = new Float32Array(n * 3), sx = new Float32Array(n), sy = new Float32Array(n), ux = new Float32Array(n), uy = new Float32Array(n), buf = document.createElement('canvas'), bg = buf.getContext('2d'), eg = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    let w = 0, h = 0, seen = null, deep = null, im = null, out = null, q = 1, slow = 0; const BL = 0xff050405, all = new Float32Array(16 * 12);
    const facets = (X, Y, plot) => { for (let t = 0; t < T; t++) {
      const a = m.tri[t * 3], b = m.tri[t * 3 + 1], c = m.tri[t * 3 + 2], ax = X[a], ay = Y[a], bx = X[b], by = Y[b], cx = X[c], cy = Y[c], A = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (A >= -1e-6 && plot) continue; if (abs(A) < 1e-6) continue;
      const x0 = max(0, Math.ceil(min(ax, bx, cx) - 0.5)), x1 = min(w - 1, Math.floor(max(ax, bx, cx) - 0.5)), y0 = max(0, Math.ceil(min(ay, by, cy) - 0.5)), y1 = min(h - 1, Math.floor(max(ay, by, cy) - 0.5)); if (x0 > x1 || y0 > y1) continue;
      const i = 1 / A, bxs = (cy - ay) * i, bys = -(cx - ax) * i, cxs = -(by - ay) * i, cys = (bx - ax) * i, za = v[a * 3 + 2], zb = v[b * 3 + 2] - za, zc = v[c * 3 + 2] - za;
      for (let y = y0; y <= y1; y++) { let B = (x0 + 0.5 - ax) * bxs + (y + 0.5 - ay) * bys, C = (x0 + 0.5 - ax) * cxs + (y + 0.5 - ay) * cys, o = y * w + x0; for (let x = x0; x <= x1; x++, o++, B += bxs, C += cxs) if (B >= -1e-4 && C >= -1e-4 && B + C <= 1.0001) { if (!plot) seen[o] = -2; else { const z = za + zb * B + zc * C; if (z > deep[o]) { deep[o] = z; seen[o] = t; } } } }
    } };
    const ink = (d, a, wd) => { if (wd <= 0.04) return 0; wd *= step(0.04, 0.2, wd); return clamp((wd * 0.5 - d) / a + 0.5) * min(1, (wd / a) * 2); }, part = (f) => abs(f - Math.floor(f) - 0.5);
    return (f) => {
      const t0 = performance.now(), W = round(f.W * q), H = round(f.H * q), S = f.S * q, ax = f.x * q, ay = f.y * q; if (W !== w || H !== h) { w = W; h = H; seen = new Int32Array(w * h); deep = new Float32Array(w * h); buf.width = w; buf.height = h; im = bg.createImageData(w, h); out = new Uint32Array(im.data.buffer); }
      seen.fill(-1); deep.fill(-1e9); out.fill(0); f.bones.forEach((b, i) => all.set(mul(f.place, b), i * 12)); const [lx, ly, lz] = f.lamp, hi = f.high;
      for (let i = 0; i < n; i++) {
        const X = m.pos[i * 3], Y = m.pos[i * 3 + 1], Z = m.pos[i * 3 + 2], a = m.nor[i * 3], b = m.nor[i * 3 + 1], c = m.nor[i * 3 + 2]; let x = 0, y = 0, z = 0, p = 0, r = 0, s = 0;
        for (let k = 0; k < 3; k++) { const l = m.load[i * 3 + k]; if (!l) continue; const o = m.bone[i * 3 + k] * 12; x += l * (all[o] * X + all[o + 3] * Y + all[o + 6] * Z + all[o + 9]); y += l * (all[o + 1] * X + all[o + 4] * Y + all[o + 7] * Z + all[o + 10]); z += l * (all[o + 2] * X + all[o + 5] * Y + all[o + 8] * Z + all[o + 11]); p += l * (all[o] * a + all[o + 3] * b + all[o + 6] * c); r += l * (all[o + 1] * a + all[o + 4] * b + all[o + 7] * c); s += l * (all[o + 2] * a + all[o + 5] * b + all[o + 8] * c); }
        v[i * 3] = x; v[i * 3 + 1] = y; v[i * 3 + 2] = z; nn[i * 3] = p; nn[i * 3 + 1] = r; nn[i * 3 + 2] = s; let e = (FAR / (FAR - z)) * S; sx[i] = ax + x * e; sy[i] = ay - y * e; const d = (BACK - hi[2]) / (z - hi[2]); e = (FAR / (FAR - BACK)) * S; ux[i] = ax + (hi[0] + (x - hi[0]) * d) * e; uy[i] = ay - (hi[1] + (y - hi[1]) * d) * e;
      }
      facets(ux, uy, false); facets(sx, sy, true);
      const iw = f.iris.width, ih = f.iris.height; if (eg.canvas.width !== iw || eg.canvas.height !== ih) { eg.canvas.width = iw; eg.canvas.height = ih; } else eg.clearRect(0, 0, iw, ih); eg.drawImage(f.iris, 0, 0); const pic = new Uint32Array(eg.getImageData(0, 0, iw, ih).data.buffer), pitch = f.cut[0], tilt = f.cut[1], ec = cos(EYE.a), es = sin(EYE.a), rows = (FAR - BACK) / FAR / S, ring = 1.75 / mix(0.55, 1, f.slit), edge = f.edge * q > 1.6 ? 2 : 1;
      let was = -1, a = 0, b = 0, c = 0, X0 = 0, Y0 = 0, bxs = 0, bys = 0, cxs = 0, cys = 0, g1 = 1, g2 = 1;
      for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o++) {
        const t = seen[o];
        if (t < 0) {   // the page: an edge round the hand, or its shadow
          if ((x > 0 && seen[o - 1] >= 0) || (x < w - 1 && seen[o + 1] >= 0) || (y > 0 && seen[o - w] >= 0) || (y < h - 1 && seen[o + w] >= 0)) { out[o] = BL; continue; }
          if (edge > 1 && ((x > 1 && seen[o - 2] >= 0) || (x < w - 2 && seen[o + 2] >= 0) || (y > 1 && seen[o - 2 * w] >= 0) || (y < h - 2 && seen[o + 2 * w] >= 0))) { out[o] = 0xb0050405; continue; }
          if (t === -2) { const r = (-(y + 0.5 - ay) * rows + BACK * tilt) / pitch, k = ink(part(r), rows / pitch, 0.62); out[o] = ((k * 255) << 24 | 0x050405) >>> 0; } continue;
        }
        if (t !== was) {
          was = t; a = m.tri[t * 3]; b = m.tri[t * 3 + 1]; c = m.tri[t * 3 + 2]; X0 = sx[a]; Y0 = sy[a]; const i = 1 / ((sx[b] - X0) * (sy[c] - Y0) - (sy[b] - Y0) * (sx[c] - X0)); bxs = (sy[c] - Y0) * i; bys = -(sx[c] - X0) * i; cxs = -(sy[b] - Y0) * i; cys = (sx[b] - X0) * i;
          const R = (j) => v[j * 3 + 1] + v[j * 3 + 2] * tilt, U = (j) => v[j * 3] * 0.8 - v[j * 3 + 1] * 0.6 + v[j * 3 + 2] * tilt, rb = R(b) - R(a), rc = R(c) - R(a), tb = U(b) - U(a), tc = U(c) - U(a); g1 = (abs(rb * bxs + rc * cxs) + abs(rb * bys + rc * cys)) / pitch + 1e-4; g2 = (abs(tb * bxs + tc * cxs) + abs(tb * bys + tc * cys)) / pitch + 1e-4;
        }
        const z = deep[o]; if ((x > 0 && deep[o - 1] > z + 0.9) || (x < w - 1 && deep[o + 1] > z + 0.9) || (y > 0 && deep[o - w] > z + 0.9) || (y < h - 1 && deep[o + w] > z + 0.9)) { out[o] = BL; continue; }
        const fx = x + 0.5 - X0, fy = y + 0.5 - Y0, B = fx * bxs + fy * bys, C = fx * cxs + fy * cys, A = 1 - B - C, qx = A * m.pos[a * 3] + B * m.pos[b * 3] + C * m.pos[c * 3], qy = A * m.pos[a * 3 + 1] + B * m.pos[b * 3 + 1] + C * m.pos[c * 3 + 1], on = step(10.6, 9.6, qy) * step(-1.2, -0.2, A * m.pos[a * 3 + 2] + B * m.pos[b * 3 + 2] + C * m.pos[c * 3 + 2]);
        let ex = 0, ey = 0, r = 0, pa = 0, pr = 0;
        if (on) { ex = ((qx - EYE.x) * ec + (qy - EYE.y) * es) / EYE.w; ey = (-(qx - EYE.x) * es + (qy - EYE.y) * ec) / EYE.w; const py = ey / f.slit; if (on > 0.5 && abs(ex) < 0.51 && abs(py) < 0.33) { const u = (0.5 + ex * 1000 / UW) * iw - 0.5, w_ = (0.5 - py * 1000 / UH) * ih - 0.5, i = Math.floor(u), j = Math.floor(w_), fu = u - i, fw = w_ - j, at = j * iw + i; let r0 = 0, g0 = 0, b0 = 0;
          for (let n_ = 0; n_ < 4; n_++) { const p = pic[at + (n_ & 1) + (n_ >> 1) * iw], q_ = (n_ & 1 ? fu : 1 - fu) * (n_ >> 1 ? fw : 1 - fw) * (p >>> 24); pa += q_; r0 += q_ * (p & 255); g0 += q_ * (p >> 8 & 255); b0 += q_ * (p >> 16 & 255); } if (pa > 0) pr = (0xff000000 | (b0 / pa) << 16 | (g0 / pa) << 8 | r0 / pa) >>> 0; if (pa > 250) { out[o] = pr; continue; } } r = hypot(ex, ey * ring); }
        let nx = A * nn[a * 3] + B * nn[b * 3] + C * nn[c * 3], ny = A * nn[a * 3 + 1] + B * nn[b * 3 + 1] + C * nn[c * 3 + 1], nz = A * nn[a * 3 + 2] + B * nn[b * 3 + 2] + C * nn[c * 3 + 2], nl = 1 / sqrt(nx * nx + ny * ny + nz * nz), up = 0;
        if (on) { const v_ = ey * 1.8, sl = max(hypot(ex, v_), 1e-3), sd = (sl - 0.53) / WIDE; if (sd * sd < 6) { up = RISE * exp(-sd * sd) * on * step(0.2, 0.6, nz * nl); const q_ = up * -2 * sd / WIDE / sl / EYE.w, u_ = q_ * ex, w_ = q_ * v_ * 1.8, rx = u_ * ec - w_ * es, ry = u_ * es + w_ * ec, M = f.place, X = M[0] * rx + M[3] * ry, Y = M[1] * rx + M[4] * ry, Z = M[2] * rx + M[5] * ry; nx *= nl; ny *= nl; nz *= nl; const dt = nx * X + ny * Y + nz * Z; nx += nx * dt - X; ny += ny * dt - Y; nz += nz * dt - Z; nl = 1 / sqrt(nx * nx + ny * ny + nz * nz); } }
        nz *= nl;
        const e = (FAR - z) / FAR / S, Px = (x + 0.5 - ax) * e, Py = -(y + 0.5 - ay) * e, dx = lx - Px, dy = ly - Py, dz = lz - z, lit = ((nx * dx + ny * dy) * nl + nz * dz) / sqrt(dx * dx + dy * dy + dz * dz), air = A * m.mark[a * 2] + B * m.mark[b * 2] + C * m.mark[c * 2], dip = A * m.mark[a * 2 + 1] + B * m.mark[b * 2 + 1] + C * m.mark[c * 2 + 1];
        let l = step(-0.5, 1.1, lit) * (0.3 + 0.7 * step(0.15, 0.95, air)) - 1.6 * max(dip - 0.13, 0) - 0.34 * (1 - nz) - 0.22 * (1 - step(0.05, 0.45, nz)); if (on) { const d = (r - 0.5) / 0.085; if (d * d < 8) l -= 0.12 * on * exp(-d * d); }
        let k = ink(part((Py + (z + up) * tilt) / pitch), g1, clamp(0.98 - 1.22 * l)); if (l < 0.165) k = max(k, ink(part((Px * 0.8 - Py * 0.6 + (z + up) * tilt) / pitch), g2, clamp(0.45 - 2.6 * l, 0, 0.6)));
        let R = 236 - 231 * k, G = 230 - 226 * k, Bl = 218 - 213 * k; if (pa) { const i = pa / 255; R += ((pr & 255) - R) * i; G += ((pr >> 8 & 255) - G) * i; Bl += ((pr >> 16 & 255) - Bl) * i; } out[o] = (0xff000000 | Bl << 16 | G << 8 | R) >>> 0;
      }
      bg.putImageData(im, 0, 0); const s = cv.width / f.W; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      const run = (r) => f.y - (r * pitch - BACK * tilt) / rows * (1 / q), first = Math.ceil((-(f.H - f.y) * q * rows + BACK * tilt) / pitch), lastRow = Math.floor((f.y * q * rows + BACK * tilt) / pitch);
      const wash = g.createLinearGradient(f.fade[0] * s, 0, max(f.fade[1], f.fade[0] + 1) * s, 0); wash.addColorStop(0, 'rgb(5 4 5 / 0)'); wash.addColorStop(1, 'rgb(5 4 5 / 1)'); g.fillStyle = wash; const thick = 0.16 * pitch / rows / q; for (let r = first - 1; r <= lastRow + 1; r++) g.fillRect(0, (run(r + 0.5) - thick / 2) * s, cv.width, thick * s);
      g.imageSmoothingQuality = 'high'; g.drawImage(buf, 0, 0, cv.width, cv.height);
      if (performance.now() - t0 > 24) { if (++slow > 6 && q > 0.6) { q *= 0.8; slow = 0; } } else slow = max(0, slow - 0.2);
    };
  }

  function mount(cv) {
    let m = null, pen = null, W = 0, H = 0, S = 30, cx = 0, cy = 0, k = 1, slim = false, J = null, axes = null;
    const fold = Array.from({ length: 5 }, () => ({ x: 1, v: 0, tap: 0 })), sway = [0, 0], lampAt = [-9, 14], pic = document.createElement('canvas'), eye2 = Eye2D.make(); eye2.init(pic, true);
    let born = 0, clenched = -1e9, lid = 0, blinkAt = 0, pupil = 0.06, gx = 0, gy = 0, spinning = 0.4, key = -1, lids = null, last = '';
    const ready = mesh().then((x) => { m = x; J = (f, j) => m.joints[f * 4 + j]; axes = fold.map((_, f) => [0, 1, 2].map((j) => { const d = less(J(f, j + 1), J(f, j)); return unit(cross(d, f ? [0, 0, 1] : [0.75, 0.1, 0.65])); })); });
    /* the bones for how far each finger is folded (0 open .. 1 shut) */
    function pose(t, still) {
      const bones = [[1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]];
      fold.forEach((q, f) => {
        const idle = still ? 0 : 0.035 * sin(t * 0.9 + f * 0.75) + 0.02 * sin(t * 1.7 + f * 1.9), c = q.x + q.tap + idle + (f ? 0.03 : 0), bend = f ? [1.5 * c - 0.06, 1.86 * c, 1.2 * c] : [0.55 * c, 0.8 * c, 1.1 * c]; let M = bones[0];
        for (let j = 0; j < 3; j++) { M = mul(M, spin(axes[f][j], bend[j], J(f, j))); if (!j && f) M = mul(M, spin([0, 0, 1], (f - 2.5) * 0.09 * (1 - 2 * clamp(c)) * -0.4, J(f, 0))); bones.push(M); }
      });
      return bones;
    }
    /* a canvas that has held WebGL can never be drawn on plainly: put a fresh one in its place */
    const renew = () => { const c = cv.cloneNode(); cv.replaceWith(c); cv = c; };
    let losses = 0; const lost = () => { losses++; renew(); pen = null; api.fit(slim); };
    const api = {
      ready, get gone() { return !m; },
      fit(narrow) {
        W = cv.clientWidth; H = cv.clientHeight; slim = narrow; if (!W || !H) return; k = min(Eye3D.plain ? 2 : slim ? 3 : 2, devicePixelRatio || 1); const w = round(W * k), h = round(H * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        S = slim ? min(H / 21, W / 17.6) : min(H / 19.5, W / 34); cx = slim ? W * 0.55 : W * 0.685; cy = H * (slim ? 0.56 : 0.6); last = ''; if (m && !pen) { try { pen = Eye3D.plain || losses > 1 ? null : card(cv, m); } catch (e) { console.warn('hand:', e.message); renew(); } if (pen) cv.addEventListener('webglcontextlost', lost); pen ||= press(cv, m); }
      },
      open(now, still) { born = now; blinkAt = now + 4200; lid = still ? 1 : 0; fold.forEach((q) => { q.x = still ? 0 : 1; q.v = 0; q.tap = 0; }); },
      tap(i) { api.held = i; }, held: -1, clench(now) { clenched = now; },
      draw(now, dt, s) {   // s: { x, y, near, still }: where the pointer is, in the canvas
        if (!m || !pen || !W) return; const t = now / 1000, age = (now - born) / 1000, since = (now - clenched) / 1000, grip = since < 0.62;
        fold.forEach((q, f) => {
          const goal = grip ? 1 : !s.still && age < 0.25 + (4 - f) * 0.11 ? 1 : 0, w = grip ? 15 : 7.5, d = q.x - goal; q.v += (-w * w * d - 1.55 * w * q.v) * dt; q.x += q.v * dt;
          const on = api.held === f || api.held === 5; q.tap += ((on ? (f ? 0.42 : 0.55) : 0) - q.tap) * (1 - exp(-dt * 11));
        });
        const px = s.near ? clamp((s.x - cx) / (W * 0.5), -1, 1) : s.still ? -0.3 : 0.35 * sin(t * 0.37), py = s.near ? clamp((s.y - cy) / (H * 0.6), -1, 1) : s.still ? -0.3 : 0.3 * sin(t * 0.29 + 1), q = 1 - exp(-dt * 5);
        if (!s.still) { sway[0] += (px - sway[0]) * q; sway[1] += (py - sway[1]) * q; }
        const lx = s.near ? (s.x - cx) / S : -10 + 5 * (s.still ? 0 : sin(t * 0.31)), ly = s.near ? -(s.y - cy) / S : 12; lampAt[0] += (lx - lampAt[0]) * q; lampAt[1] += (ly - lampAt[1]) * q;
        const o = [EYE.x, EYE.y, 0], shift = [1, 0, 0, 0, 1, 0, 0, 0, 1, -o[0], -o[1], 0], zero = [0, 0, 0]; let place = mul(spin([0, 0, 1], slim ? 0.42 : 0.5, zero), shift); place = mul(spin([1, 0, 0], -0.16 + sway[1] * 0.2, zero), place); place = mul(spin([0, 1, 0], 0.1 + sway[0] * 0.3, zero), place);
        /* the eye: it opens once the fingers have, follows the pointer, and shuts when gripped */
        const shut = grip || (since < 1 && since >= 0), want = shut || (!s.still && age < 0.95) ? 0 : 1; lid += (want - lid) * (1 - exp(-dt * (want ? 7 : 26))); let op = lid; if (now > blinkAt && want) { const b = now - blinkAt; op *= b < 80 ? 1 - step(0, 80, b) : b < 110 ? 0 : step(110, 330, b); if (b > 330) blinkAt = now + 2800 + random() * 5200; }
        const ex = (s.x - cx) / S, ey = (s.y - cy) / S, m_ = hypot(ex, ey) || 1, g = m_ / (m_ + 5), qe = 1 - exp(-dt * 9), ca = cos(slim ? 0.12 : 0.2), sa = sin(slim ? 0.12 : 0.2), ux = s.near ? ex / m_ * g : 0.25 * sin(t * 0.5), uy = s.near ? ey / m_ * g : 0.2 * sin(t * 0.83);
        gx += ((s.near || !s.still ? ux * ca - uy * sa : 0) - gx) * qe; gy += ((s.near || !s.still ? ux * sa + uy * ca : 0) - gy) * qe; pupil += ((s.near ? mix(0.1, 0.42, step(11, 1.5, m_)) : 0.1) - pupil) * (1 - exp(-dt * 7)); if (!s.still) spinning += 0.42 * dt;
        /* it closes the last of the way to a straight slit (slit, below): shut, the front page's lids hang in a curve, and in a hand that is a grin */
        const okey = round(op * 300); if (okey !== key) { key = okey; lids = EyeKit.lidRows(0.6 + 0.4 * op, 128); } const ew = EYE.w * S, vw = ew * UW / 1000, vh = ew * UH / 1000;
        eye2.draw({ vw, vh, cx: vw / 2, cy: vh / 2 + ew * 0.01, eyeW: ew, yaw: gx * 0.3, pitch: gy * 0.2, spin: spinning, pupil, lids, eye: [255, 42, 61], view: [0, 0, ew * 0.222], open: [0, 0, 1, 1], roll: [0, 0, 6, 1e5], set: 7 });
        pen({ W, H, S, x: cx, y: cy, cut: [(slim ? 5 : clamp(H / 105, 5.5, 11)) / S, 0.85, 0, 0], edge: slim ? 1.5 : clamp(H / 420, 1.5, 3.5), fade: slim ? [-1, 0, 0, 0] : [W * 0.36, W * 0.62, 0, 0], bones: pose(t, s.still), place, lamp: [lampAt[0], lampAt[1], 17], high: [-16, 26, 62], slit: max(0.05, op), iris: pic, fresh: true });
      },
    };
    return api;
  }
  return { mount };
})();
