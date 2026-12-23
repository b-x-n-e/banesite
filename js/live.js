/* The four works, running in the page itself: no recordings, no frames, no second look.
   Each is made only of what the site is made of: its lines, its one typeface, its three inks,
   and the spiral. They are sketches of the real tools, and the note under each says so.
     nameflare    your name, as big as it fits, wearing one of the four kinds of Flare
     banechat     a chat whose rows are the page's own lines
     toolkit      streams running into the eye and out to where they are needed
     banesocials  one line that keeps changing which place it names
     about        the panel is the iris: what bxne says about the work, wound around the pupil
   Live.html(id) is the markup, Live.wire(root) starts it up, Live.show(id | null) runs one. */
window.Live = (() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const { min, max, sin, cos, PI, hypot, round } = Math, INK = '#050405', BONE = '#ece6da';
  const narrow = () => innerWidth <= innerHeight || (innerWidth <= 860 && innerHeight > 480);   // the phone layout, as in site.css
  let name = 'yourname', still = false, on = null, raf = 0;
  const parts = {}, named = [];
  const chips = (label, key, list, first = 0) => `<div class="chips" role="group" aria-label="${label}">${list.map((t, i) => `<button class="btn is-line" data-${key}="${i}" aria-pressed="${i === first}">${t}</button>`).join('')}</div>`;
  const choose = (root, key, fn) => $$(`[data-${key}]`, root).forEach((b) => { b.onclick = () => { $$(`[data-${key}]`, root).forEach((x) => x.setAttribute('aria-pressed', x === b)); fn(+b.dataset[key]); }; });
  const rename = (v) => { name = v.trim() || 'yourname'; named.forEach((f) => f()); };
  const EASE = 'cubic-bezier(.2, .9, .2, 1)';

  /* ---------- nameflare ---------- */
  parts.nameflare = {
    stage: '<div class="stage flare"><canvas aria-hidden="true"></canvas><input maxlength="12" value="yourname" aria-label="Your name: type it to wear it" autocomplete="off" autocapitalize="off" spellcheck="false"></div>',
    ctl: chips('Kind of Flare', 'flare', ['Gradient', 'Image', 'Glow', '3D'], 1),
    wire(root) {
      const box = $('.flare', root), cv = $('canvas', box), field = $('input', box), g = cv.getContext('2d'), halo = document.createElement('canvas'), hg = halo.getContext('2d');
      const M = 44; let W = 0, H = 0, k = 1, size = 10, base = 0, wide = 0, kind = 1, px = 0, py = 0, tx = 0, ty = 0, held = -9e9, haloFor = '', coil = null;
      const face = (c) => { c.font = `600 ${size}px Familjen`; if ('letterSpacing' in c) c.letterSpacing = -0.05 * size + 'px'; c.textBaseline = 'alphabetic'; };
      const fit = () => {
        W = box.clientWidth; H = box.clientHeight; if (!W || !H) return; k = min(3, devicePixelRatio || 1);
        const w = round((W + 2 * M) * k), h = round((H + 2 * M) * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        size = 100; face(g); const m = max(40, g.measureText(name).width) / 100; size = min(H / 0.96, (W * 0.95) / m); base = H / 2 + size * 0.255; wide = m * size;
        field.style.fontSize = size + 'px'; coil = new Path2D(); const p = size * 0.2, turns = hypot(W, H) / p + 2;
        for (let i = 0; i <= turns * 40; i++) { const a = (i / 40) * 2 * PI, r = (p * i) / 40; coil.lineTo(r * cos(a), r * sin(a)); }
        draw(performance.now());
      };
      function draw(now) {
        if (!W) return; const t = still ? 0 : now / 1000, idle = now - held > 2600;
        if (idle) { tx = 0.5 + 0.32 * sin(t * 0.7); ty = 0.5 + 0.3 * cos(t * 0.9); } px += (tx - px) * 0.09; py += (ty - py) * 0.09; if (still) { px = 0.5; py = 0.5; }
        g.setTransform(k, 0, 0, k, M * k, M * k); g.clearRect(-M, -M, W + 2 * M, H + 2 * M); face(g); g.fillStyle = BONE;
        if (kind === 0) { const s = W * 0.9, o = ((t * 0.16) % 1) * s, f = g.createLinearGradient(o - s, 0, o + 2 * s, H * 0.4); for (let i = 0; i <= 6; i++) f.addColorStop(i / 6, i % 2 ? BONE : INK); g.fillStyle = f; g.fillText(name, 0, base); }
        if (kind === 1) { g.fillText(name, 0, base); g.save(); g.globalCompositeOperation = 'source-atop'; g.translate(px * W, py * H); g.rotate(-t * 1.5); g.lineWidth = size * 0.07; g.strokeStyle = INK; g.stroke(coil); g.restore(); }
        if (kind === 2) {
          const key = name + size + k; if (haloFor !== key) { haloFor = key; halo.width = cv.width; halo.height = cv.height; hg.setTransform(k, 0, 0, k, M * k, M * k); face(hg); hg.fillStyle = hg.shadowColor = BONE; for (const b of [0.05, 0.13, 0.24]) { hg.shadowBlur = min(M * 1.5, size * b) * k; hg.fillText(name, 0, base); } }
          g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.62 + 0.38 * sin(t * 2.2); g.drawImage(halo, 0, 0); g.restore(); g.fillText(name, 0, base);
        }
        if (kind === 3) { const a = Math.atan2(0.5 - py, 0.5 - px), n = max(8, min(M, round(size * 0.15))), dx = cos(a), dy = sin(a) * 0.8; g.fillStyle = INK; for (let i = n; i > 0; i -= max(1, n / 15)) g.fillText(name, dx * i, base + dy * i); g.fillStyle = BONE; g.fillText(name, 0, base); }
        // a caret waits at the end of the name until you take it over
        if (document.activeElement !== field && t % 1.1 < 0.6) { g.fillStyle = INK; g.fillRect(wide + size * 0.055, base - size * 0.74, max(2, size * 0.025), size * 0.92); }
      }
      box.onpointermove = (e) => { const r = box.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; held = performance.now(); };
      field.onfocus = () => { if (field.value === 'yourname') field.select(); }; field.oninput = () => rename(field.value);
      named.push(fit); new ResizeObserver(fit).observe(box); choose(root, 'flare', (v) => { kind = v; draw(performance.now()); });
      this.tick = draw; this.start = fit;
    },
  };

  /* ---------- banechat ---------- */
  const SAID = [['Twitch', 'TwitchStreamer', 'One chat. Every platform.'], ['Kick', 'KickUser', 'The glow is part of my paint, not the message.'], ['YouTube', 'YTViewer', 'this looks clean.'], ['TikTok', 'TikTokFan', 'TikTok joins the same conversation.'], ['Twitch', 'BaneFan', 'Build your scene while this canvas stays live.'], ['YouTube', 'YTViewer', 'the mention transitions with the username.']];
  const COME = [
    [{ transform: 'translateX(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }],
    [{ transform: 'translateY(-140%)' }, { transform: 'translateY(9%)', offset: 0.6 }, { transform: 'none' }],
    [{ transform: 'rotate(-13deg)', opacity: 0 }, { transform: 'rotate(3deg)', opacity: 1, offset: 0.55 }, { transform: 'none' }],
    [{ transform: 'perspective(900px) rotateX(-95deg)' }, { transform: 'none' }],
  ];
  parts.banechat = {
    stage: '<div class="stage chat"><ol class="feed" aria-label="Sample chat"></ol><form><label for="say-it">You</label><input id="say-it" maxlength="60" placeholder="Say something" autocomplete="off"><button class="btn">Send</button></form></div>',
    ctl: chips('Entrance', 'come', ['Slide', 'Drop', 'Swing', 'Flip']),
    wire(root) {
      const box = $('.chat', root), feed = $('.feed', box), form = $('form', box), field = $('input', form); let i = 0, how = 0, next = 0, rows = 4, rh = 60;
      const fit = () => { if (!box.clientHeight) return; const slim = narrow() || innerHeight <= 480, least = slim ? 42 : max(54, innerHeight * 0.066); rows = max(slim ? 1 : 3, min(7, Math.floor(box.clientHeight / least) - 1)); rh = box.clientHeight / (rows + 1); box.style.setProperty('--rh', rh + 'px'); while (feed.children.length < rows + 1) add(SAID[i++ % SAID.length], false); };
      function add([where, who, text], move = true, mine = false) {
        const li = document.createElement('li'), a = document.createElement('i'), b = document.createElement('b'), c = document.createElement('span'); a.textContent = where; b.textContent = who; c.textContent = text; li.append(a, b, c); if (mine) li.className = 'is-mine'; feed.append(li);
        while (feed.children.length > rows + 2) feed.firstElementChild.remove();
        if (!move || still) return; for (const x of feed.children) if (x !== li) x.animate([{ transform: `translateY(${rh}px)` }, { transform: 'none' }], { duration: 420, easing: EASE }); li.animate(COME[how], { duration: how === 1 || how === 2 ? 620 : 480, easing: how === 1 ? 'cubic-bezier(.4, 0, .3, 1)' : EASE });
      }
      const post = () => add(SAID[i++ % SAID.length]);
      form.onsubmit = (e) => { e.preventDefault(); const t = field.value.trim(); if (!t) return; field.value = ''; add(['Twitch', name, t], true, true); next = performance.now() + 2600; };
      new ResizeObserver(fit).observe(box); choose(root, 'come', (v) => { how = v; post(); next = performance.now() + 2200; });
      this.start = () => { fit(); next = performance.now() + 1100; }; this.tick = (now) => { if (now > next) { post(); next = now + 2100; } };
    },
  };

  /* ---------- toolkit ---------- */
  const LID = 'M-38 10C-26 -18 10 -30 38 -4C24 20 -14 26 -38 10Z', IN = ['RTMP', 'SRT', 'RTSP', 'HLS', 'WebRTC'], OUT = ['Watch portal', 'OBS scenes', 'Recordings'];
  const eye = (id) => `<defs><clipPath id="${id}"><path d="${LID}"/></clipPath></defs><g class="lids"><g clip-path="url(#${id})"><g class="ball"><svg x="-19" y="-19" width="38" height="38">${EyeKit.spiralSVG({ rings: false, dark: INK }).replace(/url\(#[^)]+\)/g, '#ff2a3d')}</svg></g></g><path d="${LID}" fill="none" stroke="#ff2a3d" stroke-width="4" stroke-linejoin="round"/></g>`;
  parts.toolkit = {
    stage: () => `<div class="stage flow"><svg class="pipes" aria-hidden="true"></svg><div class="ends">${IN.map((t, i) => `<button data-in="${i}" aria-pressed="${i !== 3}">${t}</button>`).join('')}</div><svg class="hub" viewBox="-50 -50 100 100" aria-hidden="true"><circle r="49" fill="${INK}"/>${eye('lid-hub')}</svg><ul class="ends is-out">${OUT.map((t) => `<li>${t}</li>`).join('')}</ul></div>`,
    ctl: `<p>${matchMedia('(hover: none)').matches ? 'Tap' : 'Click'} a stream to plug it in or pull it out.</p>`,
    wire(root) {
      const box = $('.flow', root), svg = $('.pipes', box), hub = $('.hub', box), ins = $$('[data-in]', box), outs = $$('.is-out li', box);
      const fit = () => {
        const r = box.getBoundingClientRect(); if (!r.width) return; const s = r.width / box.clientWidth || 1, at = (e) => { const b = e.getBoundingClientRect(); return { l: (b.left - r.left) / s, r: (b.right - r.left) / s, y: (b.top + b.height / 2 - r.top) / s, h: b.height / s }; };
        const gap = narrow() || innerHeight <= 480 ? 7 : 14, h = at(hub), R = (h.r - h.l) / 2, cx = (h.l + h.r) / 2, line = (x1, y1, x2, y2) => `M${x1} ${y1}C${x1 + (x2 - x1) * 0.55} ${y1} ${x1 + (x2 - x1) * 0.45} ${y2} ${x2} ${y2}`;
        const all = [...ins.map((e, i) => { const a = at(e); return line(a.r + gap, a.y, cx - R * 0.8, h.y + (i - 2) * R * 0.2); }), ...outs.map((e, i) => { const a = at(e); return line(cx + R * 0.8, h.y + (i - 1) * R * 0.3, a.l - gap, a.y); })];
        svg.setAttribute('viewBox', `0 0 ${box.clientWidth} ${box.clientHeight}`); svg.innerHTML = all.map((d, i) => `<g class="pipe" style="--n:${i}"><path pathLength="100" d="${d}"/><path pathLength="100" class="pulse" d="${d}"/></g>`).join(''); state();
      };
      const state = () => { const g = $$('.pipe', svg), any = ins.some((b) => b.getAttribute('aria-pressed') === 'true'); g.forEach((e, i) => e.classList.toggle('is-off', i < ins.length ? ins[i].getAttribute('aria-pressed') !== 'true' : !any)); box.classList.toggle('is-shut', !any); };
      ins.forEach((b) => { b.onclick = () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); state(); }; });
      new ResizeObserver(fit).observe(box); this.start = fit;
    },
  };

  /* ---------- banesocials ---------- */
  const WHERE = [['Twitch', ''], ['YouTube', '@'], ['Kick', ''], ['TikTok', '@'], ['Instagram', '@'], ['Discord', '']];
  const SWAP = [   // [the old one leaves, the new one comes]
    [[{ transform: 'none' }, { transform: 'translateY(-105%)' }], [{ transform: 'translateY(105%)' }, { transform: 'none' }]],
    [[{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }], [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }]],
    [[{ transform: 'perspective(1200px) rotateX(0)' }, { transform: 'perspective(1200px) rotateX(90deg)', offset: 0.5 }, { transform: 'perspective(1200px) rotateX(90deg)' }], [{ transform: 'perspective(1200px) rotateX(-90deg)' }, { transform: 'perspective(1200px) rotateX(-90deg)', offset: 0.5 }, { transform: 'none' }]],
    [[{ transform: 'none', opacity: 1 }, { transform: 'scale(.7)', opacity: 0, offset: 0.4 }, { transform: 'scale(.7)', opacity: 0 }], [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(.6)', opacity: 0, offset: 0.3 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.75 }, { transform: 'none', opacity: 1 }]],
  ];
  parts.banesocials = {
    stage: `<div class="stage turns"><div class="band"></div><div class="reel" role="group" aria-label="Platforms">${WHERE.map(([t], i) => `<button data-where="${i}" aria-pressed="${i < 4}"><span>${t}</span></button>`).join('')}</div></div>`,
    ctl: chips('Transition', 'swap', ['Roll', 'Wipe', 'Flip X', 'Pop']),
    wire(root) {
      const box = $('.turns', root), band = $('.band', box), tabs = $$('[data-where]', box), HOLD = 2300; let at = 0, how = 0, since = 0, now_ = null;
      const isOn = (i) => tabs[i].getAttribute('aria-pressed') === 'true', m = document.createElement('canvas').getContext('2d');
      const fit = () => { if (!now_ || !band.clientHeight) return; m.font = '600 100px Familjen'; const w = m.measureText('@' + name).width / 100; band.style.setProperty('--fs', min(band.clientHeight * 0.62, (band.clientWidth - 2 * parseFloat(getComputedStyle(root).paddingLeft) - 7 * parseFloat(getComputedStyle(band).fontSize)) / w) + 'px'); };
      const make = () => { const d = document.createElement('div'); d.className = 'face'; const a = document.createElement('span'), b = document.createElement('strong'); a.textContent = WHERE[at][0]; b.textContent = WHERE[at][1] + name; d.append(a, b); return d; };
      function to(i, move = true) {
        at = i; since = performance.now(); const old = now_; now_ = make(); $$('.face', band).forEach((f) => { if (f !== old) f.remove(); }); band.append(now_); fit(); tabs.forEach((t, k) => t.classList.toggle('is-now', k === at));
        if (!old) return; if (!move || still) { old.remove(); return; } const o = { duration: 620, easing: how > 1 ? 'ease-in-out' : 'cubic-bezier(.6, 0, .1, 1)', fill: 'both' }; old.animate(SWAP[how][0], o).onfinish = () => old.remove(); now_.animate(SWAP[how][1], o);
      }
      const step = () => { for (let k = 1; k <= tabs.length; k++) { const i = (at + k) % tabs.length; if (isOn(i)) { if (i !== at) to(i); else since = performance.now(); return; } } };
      tabs.forEach((t, i) => { t.onclick = () => { if (!isOn(i)) { t.setAttribute('aria-pressed', true); to(i); } else if (tabs.filter((_, k) => isOn(k)).length > 1) { t.setAttribute('aria-pressed', false); if (i === at) step(); } }; });
      named.push(() => { if (now_) to(at, false); }); new ResizeObserver(fit).observe(band); choose(root, 'swap', (v) => { how = v; step(); });
      this.start = () => { if (!now_) to(at, false); fit(); since = performance.now(); };
      this.tick = (now) => { const q = (now - since) / HOLD; box.style.setProperty('--q', min(1, max(0, q)).toFixed(3)); if (q >= 1) step(); };
    },
  };

  /* ---------- about ---------- */
  /* The words sit on a log spiral, so each turn in is the same turn, smaller. A glyph takes a
     fixed angle whatever its size, which makes moving the text along the spiral the same as
     zooming it: it pours out of the pupil forever and always reads in order. */
  const P = window.SITE.profile, KIT = P.stack.flatMap(([, l]) => l);
  parts.about = {
    stage: '<canvas class="wind" aria-hidden="true"></canvas>',
    wire(root) {
      const cv = $('.wind', root), g = document.createElement('canvas').getContext('2d'), kit = $$('[data-kit]', root), B = Math.log(1.25) / (2 * PI), SIZE = 0.205, PITCH = -Math.atan(B);
      let W = 0, H = 0, k = 1, R = 1, cx = 0, cy = 0, now_ = null, old = null, edge = 0, at = -1, run = 0, last = 0, mx = 0, my = 0, near = false, lean = [0, 0], open = 0.15, set = null, pen = null, ready = false;
      /* [text, is it picked out in bone]: glyphs, and the angle at which each one starts */
      const wind = (bits) => { const c = [], a = []; let t = 0; g.font = '600 100px Familjen'; for (const [s, hot] of bits) for (const x of s) { const w = (g.measureText(x).width / 100 - 0.03) * SIZE; c.push([x, hot]); a.push(t + w / 2); t += w; } return { c, a, t, off: 0 }; };
      const say = (i) => (i < 0 ? [...P.intro.split(/\[([^\]]+)\]\(\w+\)/).map((s, n) => [s, n % 2 === 1]), [' ' + P.bio + ' ', false]] : [[KIT[i][0], true], ['. ' + KIT[i][1] + ' ', false]]);
      const build = () => { set = [-1, ...KIT.keys()].map((i) => wind(say(i))); now_ = set[at + 1]; old = null; };
      /* The letters are printed once onto one sheet, and the graphics card lays the whole spiral out
         of them in a single draw (redrawing hundreds of outlines took 14ms a frame). Without WebGL
         they are set as plain text. */
      const abc = [...new Set(P.intro + P.bio + '. ' + KIT.flat().join(''))], cell = new Map(abc.map((x, i) => [x, i])), CELL = 256, PX = 180, SIDE = 8, GLINT = abc.length, FLOATS = 7;
      const print = () => {
        const c = document.createElement('canvas'); c.width = CELL * SIDE; c.height = CELL * SIDE; const p = c.getContext('2d'); p.font = `600 ${PX}px Familjen`; p.textAlign = 'center'; p.fillStyle = '#fff'; abc.forEach((x, i) => p.fillText(x, ((i % SIDE) + 0.5) * CELL, Math.floor(i / SIDE) * CELL + PX));
        p.translate(((GLINT % SIDE) + 0.5) * CELL, (Math.floor(GLINT / SIDE) + 0.5) * CELL); glint(p, 118); return c;
      };
      const glint = (p, e) => { p.beginPath(); p.moveTo(-e, 0); p.quadraticCurveTo(0, -e * 1.05, e, 0); p.quadraticCurveTo(0, -e * 0.1, -e, 0); p.fill(); };
      const card = () => {
        const gl = cv.getContext('webgl2', { antialias: false, premultipliedAlpha: true }); if (!gl || abc.length >= SIDE * SIDE) return null;
        const part = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; }, pr = gl.createProgram();
        gl.attachShader(pr, part(gl.VERTEX_SHADER, `#version 300 es
          layout(location=0) in vec2 p; layout(location=1) in vec3 t; layout(location=2) in vec2 c; uniform vec2 box; out vec3 uv; out vec2 ink;
          void main() { uv = t; ink = c; gl_Position = vec4(p / box * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }`));
        gl.attachShader(pr, part(gl.FRAGMENT_SHADER, `#version 300 es
          precision highp float; in vec3 uv; in vec2 ink; uniform sampler2D sheet; out vec4 o;
          void main() { vec3 col = ink.x < .5 ? vec3(5., 4., 5.) / 255. : ink.x < 1.5 ? vec3(236., 230., 218.) / 255. : vec3(255., 42., 61.) / 255.;
            float r = length(uv.xy), a = uv.z > .5 ? clamp((1. - r) / fwidth(r) + .5, 0., 1.) : texture(sheet, uv.xy, -.6).a; a *= ink.y; o = vec4(col * a, a); }`));
        gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
        const load = () => { gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, print()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }; load();
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); [[0, 2, 0], [1, 3, 8], [2, 2, 20]].forEach(([at, n, off]) => { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, n, gl.FLOAT, false, FLOATS * 4, off); }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        let v = new Float32Array(FLOATS * 6 * 1200), n = 0; const box = gl.getUniformLocation(pr, 'box'), CORNERS = [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]];
        /* one square: its center, the vectors along its width and down its height, what is on it, its ink */
        const quad = (x, y, ax, ay, bx, by, id, ink, alpha) => {
          if ((n + 6) * FLOATS > v.length) { const w = new Float32Array(v.length * 2); w.set(v); v = w; }
          for (const [i, j] of CORNERS) { const o = n++ * FLOATS, p = i - 0.5, q = j - 0.5; v[o] = x + ax * p + bx * q; v[o + 1] = y + ay * p + by * q; if (id < 0) { v[o + 2] = p * 2; v[o + 3] = q * 2; v[o + 4] = 1; } else { v[o + 2] = ((id % SIDE) + i) / SIDE; v[o + 3] = (Math.floor(id / SIDE) + j) / SIDE; v[o + 4] = 0; } v[o + 5] = ink; v[o + 6] = alpha; }
        };
        return {
          clear() { n = 0; gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(box, W, H); },
          letter(ch, x, y, t, size, hot, alpha) { const w = (size * CELL) / PX, c = cos(t), d = sin(t), up = (PX - CELL / 2) / CELL * w; quad(x + d * up, y - c * up, c * w, d * w, -d * w, c * w, cell.get(ch), hot ? 1 : 0, alpha); },
          pupil(x, y, r) { quad(x, y, r * 2.14, 0, 0, r * 2.14, -1, 2, 1); quad(x, y, r * 2, 0, 0, r * 2, -1, 0, 1); const e = ((R * 0.042) / 118) * CELL, c = cos(-0.75) * e, d = sin(-0.75) * e; quad(x - R * 0.062, y - R * 0.07, c, d, -d, c, GLINT, 1, 1); },
          show() { gl.bufferData(gl.ARRAY_BUFFER, v.subarray(0, n * FLOATS), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, n); },
        };
      };
      const paper = () => {
        const c = cv.getContext('2d'); if (!c) return null; const dot = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 2 * PI); c.fill(); };
        return { clear() { c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H); c.textAlign = 'center'; c.font = '600 100px Familjen'; }, letter(ch, x, y, t, size, hot, alpha) { const a = (cos(t) * size * k) / 100, b = (sin(t) * size * k) / 100; c.setTransform(a, b, -b, a, x * k, y * k); c.globalAlpha = alpha; c.fillStyle = hot ? BONE : INK; c.fillText(ch, 0, 0); },
          pupil(x, y, r) { c.setTransform(k, 0, 0, k, 0, 0); c.globalAlpha = 1; dot(x, y, r * 1.07, '#ff2a3d'); dot(x, y, r, INK); c.translate(x - R * 0.062, y - R * 0.07); c.rotate(-0.75); c.fillStyle = BONE; glint(c, R * 0.042); }, show() {} };
      };
      const pickKit = (i) => { if (i === at || !set) return; at = i; kit.forEach((b, n) => b.setAttribute('aria-pressed', n === i)); old = still ? null : now_; now_ = set[i + 1]; edge = 1; if (still) draw(last); };
      const fit = () => {
        W = cv.clientWidth; H = cv.clientHeight; if (!W || !H || !ready) return; k = min(3, devicePixelRatio || 1); const w = round(W * k), h = round(H * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        // on a wide page the first turn just clears the words beside it and runs off the other three sides
        const slim = narrow(); R = slim ? max(W * 0.62, H * 0.8) : W / 1.92; cx = slim ? W / 2 : W - R * 0.86; cy = H / 2; if (!set) build(); if (!pen && !cv.getContext('webgl2')?.isContextLost()) pen = card() || paper(); draw(performance.now());
      };
      function draw(now) {
        if (!W || !now_ || !pen) return; const dt = min(0.05, max(0, (now - last) / 1000)); last = now;
        const dx = mx - cx, dy = my - cy, d = hypot(dx, dy) || 1, pull = near && !still ? d / (d + R * 0.7) : 0, q = 1 - Math.exp(-dt * 5);
        lean[0] += ((dx / d) * pull * R * 0.13 - lean[0]) * q; lean[1] += ((dy / d) * pull * R * 0.13 - lean[1]) * q; const want = near && !still ? 0.15 + 0.1 * max(0, 1 - d / (R * 0.9)) : 0.15; open += (want - open) * (1 - Math.exp(-dt * 8));
        run *= Math.exp(-dt * 2.2); const go = still ? 0 : (0.085 + run) * dt; edge = max(0, edge - dt / 0.75); if (!edge) old = null;
        const end = Math.log(1 / (open * 0.86)) / B, cut = end * (1 - Math.pow(1 - edge, 2)) ;
        pen.clear();
        for (const s of old ? [old, now_] : [now_]) {
          s.off -= go; if (s.off <= -s.t) s.off += s.t; const lo = s === now_ && old ? cut : 0, hi = s === old ? cut : end, n = s.c.length;
          for (let turn = Math.floor((lo - s.off) / s.t); s.off + turn * s.t < hi; turn++) for (let i = 0; i < n; i++) {
            const a = s.a[i] + s.off + turn * s.t; if (a < lo) continue; if (a >= hi) break; const [ch, hot] = s.c[i]; if (ch === ' ') continue;
            const r = R * Math.exp(-B * a), f = 1 - r / R, x = cx + r * cos(a) + lean[0] * f, y = cy + r * sin(a) + lean[1] * f; if (x < -r * SIZE || y < -r * SIZE || x > W + r * SIZE || y > H + r * SIZE) continue;
            pen.letter(ch, x, y, a + PI / 2 + PITCH, r * SIZE, hot, min(1, a / 0.35));
          }
        }
        pen.pupil(cx + lean[0] * (1 - open), cy + lean[1] * (1 - open), R * open); pen.show();
      }
      root.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; near = e.pointerType !== 'touch'; }); root.addEventListener('pointerleave', () => { near = false; });
      kit.forEach((b, i) => { b.onpointerenter = (e) => { if (e.pointerType !== 'touch') pickKit(i); }; b.onfocus = b.onclick = () => pickKit(i); }); $('.kit', root).onpointerleave = (e) => { if (e.pointerType !== 'touch') pickKit(-1); };
      cv.onclick = () => { run = 2.2; pickKit(at + 1 < KIT.length ? at + 1 : -1); };
      cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); pen = null; }); cv.addEventListener('webglcontextrestored', fit);
      document.fonts.load('600 100px Familjen').then(() => { ready = true; fit(); });   // the letters are printed once, so never in a stand-in face
      new ResizeObserver(fit).observe(cv); this.tick = draw; this.start = () => { last = performance.now(); fit(); }; root.eyeNow = () => ({ at, R, cx, cy, open, W, H });
    },
  };

  function loop(now) { raf = 0; if (!on || still) return; parts[on].tick?.(now); raf = requestAnimationFrame(loop); }
  return {
    eye, has: (id) => !!parts[id],
    stage: (id) => { const s = parts[id].stage; return typeof s === 'function' ? s() : s; }, ctl: (id) => parts[id].ctl,
    wire(find) { for (const id in parts) parts[id].wire(find(id)); },
    show(id, quiet) { still = quiet; on = parts[id] ? id : null; if (on) { parts[on].start?.(); if (!raf) raf = requestAnimationFrame(loop); } },
  };
})();
