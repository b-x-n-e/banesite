/* The four works, running in the page itself: no recordings, no frames, no second look.
   Each is made only of what the site is made of: its lines, its one typeface, its three inks,
   and the spiral. They are sketches of the real tools, and the note under each says so.
     nameflare    your name, as big as it fits, wearing one of the four kinds of Flare
     banechat     a chat whose rows are the page's own lines
     toolkit      streams running into the eye and out to where they are needed
     banesocials  one line that keeps changing which place it names
     about        the hand that makes them, with the site's eye open in its palm
     donate       a card with a code to scan, whose cells turn over for each way to give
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
    hand: true,   // it answers the pointer, so it runs even when the page holds still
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
        if (idle && !still) { tx = 0.5 + 0.32 * sin(t * 0.7); ty = 0.5 + 0.3 * cos(t * 0.9); } px += (tx - px) * 0.09; py += (ty - py) * 0.09; if (idle && still) { tx = 0.5; ty = 0.5; }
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
  /* The hand that makes them, with the eye open in its palm (js/hand.js). A line of the kit under
     the pointer bends one finger, the last of the six all of them; a click makes it a fist. */
  const P = window.SITE.profile, KIT = P.stack.flatMap(([, l]) => l);
  parts.about = {
    hand: true, stage: '<canvas class="palm" aria-hidden="true"></canvas>',
    wire(root) {
      const palm = () => $('.palm', root), kit = $$('[data-kit]', root), s = { x: 0, y: 0, near: false, still: false }; let hand = null, last = 0, at = -1;
      const pickKit = (i) => { if (i === at) return; at = i; kit.forEach((b, n) => b.setAttribute('aria-pressed', n === i)); if (!still) hand?.tap(i < 0 ? -1 : [1, 2, 3, 4, 0, 5][i]); };
      const see = (e) => { const r = palm().getBoundingClientRect(); s.x = e.clientX - r.left; s.y = e.clientY - r.top; s.near = true; };
      root.addEventListener('pointermove', see); root.addEventListener('pointerdown', see); const off = () => { s.near = false; }; root.addEventListener('pointerleave', off); root.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') setTimeout(off, 900); });
      kit.forEach((b, i) => { b.onpointerenter = (e) => { if (e.pointerType !== 'touch') pickKit(i); }; b.onfocus = b.onclick = () => pickKit(i); }); $('.kit', root).onpointerleave = (e) => { if (e.pointerType !== 'touch') pickKit(-1); };
      root.addEventListener('click', (e) => { if (e.target === palm() && !still) hand?.clench(performance.now()); });
      const fit = () => { if (hand && palm().clientWidth) hand.fit(narrow()); }; new ResizeObserver(fit).observe(root);
      this.tick = (now) => { s.still = still; hand?.draw(now, min(0.033, max(0, (now - last) / 1000)), s); last = now; };
      this.start = () => { last = performance.now(); if (!hand) hand = window.Hand.mount(palm()); const h = hand; h.ready.then(() => { fit(); h.open(performance.now() + (still ? 0 : 250), still); }, () => { hand = null; }); };
    },
  };

  /* ---------- donate ---------- */
  /* A printed card, 41 cells square. It holds the QR code (js/qr.js) of the way to give you last
     pointed at, and stays on it, so it never changes while someone is scanning. The site's eye
     sits in the middle; the code corrects itself around it. */
  const GIVE = window.SITE.donate.ways, C = 41, MID = 20, HOLE = 5.6;
  /* the banknote, for a way with no code: its value in small capitals of cells, top and bottom */
  const TYPE = { $: '..#..|.####|#.#..|.###.|..#.#|####.|..#..', i: '#|.|#|#|#|#|#', s: '....|....|.###|#...|.##.|...#|###.', r: '...|...|#.#|##.|#..|#..|#..', a: '....|....|.##.|...#|.###|#..#|.###', e: '....|....|.##.|#..#|####|#...|.###', l: '#|#|#|#|#|#|#' };
  const banknote = (text) => {
    const m = new Array(C * C).fill(0), set = (y, x) => { m[y * C + x] = 1; }, glyphs = [...text].map((c) => TYPE[c]?.split('|')).filter(Boolean), long = glyphs.reduce((n, g) => n + g[0].length + 1, -1);
    const print = (gs, y0, x0) => gs.forEach((g) => { g.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') set(y0 + y, x0 + x); })); x0 += g[0].length + 1; });
    for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const edge = min(x, y, C - 1 - x, C - 1 - y), r = hypot(x - MID, y - MID); if (edge === 0 || edge === 2 || (r > 7.5 && r < 8.5) || (edge > 3 && r < 11 && r > 9.4 && (x + y) % 2 === 0)) set(y, x); }
    for (const y of [5, 29]) { for (let k = -1; k <= 7; k++) for (let x = 3; x < C - 3; x++) m[(y + k) * C + x] = 0; print(glyphs, y, (C - long) >> 1); }
    for (const x of [4, 32]) print([TYPE.$.split('|')], 17, x); return m;
  };
  parts.donate = {
    hand: true, stage: () => `<div class="slab" aria-hidden="true"><canvas></canvas><svg viewBox="-50 -50 100 100"><circle r="50" fill="${INK}"/>${eye('lid-slab')}</svg></div>`,
    wire(root) {
      const box = $('.slab', root), cv = $('canvas', box), svg = $('svg', box), ball = $('.ball', svg), g = cv.getContext('2d'), ways = $$('[data-way]', root), said = $('output', root), codes = [];
      const val = new Float32Array(C * C), was = new Float32Array(C * C), late = new Float32Array(C * C), RIM = hypot(MID, MID), out = new Uint8Array(C * C), fixed = new Uint8Array(C * C);
      for (let i = 0; i < C * C; i++) { const y = Math.floor(i / C) - MID, x = (i % C) - MID, r = hypot(x, y); out[i] = r < HOLE; late[i] = (r / RIM) * 0.42 + ((Math.atan2(y, x) + PI) / (2 * PI)) * 0.2; fixed[i] = (x < -11 && y < -11) || (x > 11 && y < -11) || (x < -11 && y > 11); }   // cells turn over along a spiral, from the eye outward
      let at = -1, since = -9e9, ring = 0, W = 0, H = 0, k = 1, u = 0, X = 0, Y = 0, S = 0, paper = null, px = -9e9, py = 0, ex = 0, ey = 0, winkAt = 0, dirty = true, turn = 0.4, last = 0;
      const code = (i) => (codes[i] ||= GIVE[i].scan || GIVE[i].link ? window.QR(GIVE[i].scan || GIVE[i].link) : banknote(GIVE[i].value));
      const says = (w) => (w.link ? `Scan to open ${w.name}` : w.scan ? `Scan to send ${w.name}` : `Find ${w.value} in ${w.name}`);
      const light = (i) => ways.forEach((b, n) => b.classList.toggle('is-now', n === i));   // no way is lit until you point at one
      const show = (i, now = performance.now()) => { if (i === at) return; was.set(val); at = i; since = now; ring = now; if (still) since = -9e9; card(); };
      const fit = () => {
        W = box.clientWidth; H = box.clientHeight; if (!W || !H) return; k = min(3, devicePixelRatio || 1); cv.width = round(W * k); cv.height = round(H * k);
        const slim = narrow(), pad = parseFloat(getComputedStyle(root).paddingLeft), room = slim ? min((H - 40) / 1.1, W * 0.66) : min((H - 2.6 * pad) / 1.1, W * 0.37);
        u = max(1, Math.floor((room * k) / (C + 8))); S = u * (C + 8); X = round(slim ? (W * k - S) / 2 : (W - 2 * pad - 92) * k - S); Y = round(slim ? (H * k - S * 1.1) / 2 - 3 * k : (H * k - S * 1.1) / 2);
        const d = (u * HOLE * 2 * 0.94) / k; svg.style.cssText = `left:${(X + u * (4 + C / 2)) / k - d / 2}px;top:${(Y + u * (4 + C / 2)) / k - d / 2}px;width:${d}px;height:${d}px`; card();
      };
      /* what does not move: the page's lines, the card's shadow cut in them, the card and its caption */
      function card() {
        dirty = true; if (!u) return; paper ||= document.createElement('canvas'); paper.width = cv.width; paper.height = cv.height; const p = paper.getContext('2d'), pitch = max(4, round(6 * k)), slim = narrow(), h = round(S * 1.1), off = round(u * 3.2);
        p.fillStyle = INK; const x0 = slim ? 0 : W * k * 0.4; for (let y = round(pitch / 2); y < paper.height; y += pitch) p.fillRect(x0, y, paper.width, max(1, round(k)));
        if (!slim) { p.globalCompositeOperation = 'destination-out'; const f = p.createLinearGradient(x0, 0, x0 + W * k * 0.2, 0); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgb(0 0 0 / 0)'); p.fillStyle = f; p.fillRect(x0, 0, W * k * 0.2, paper.height); p.globalCompositeOperation = 'source-over'; p.fillStyle = INK; }
        p.save(); p.beginPath(); p.rect(X + off, Y + off, S, h); p.clip(); for (let y = round(pitch / 2); y < paper.height; y += pitch) p.fillRect(X, y - round(pitch * 0.3), S + off, round(pitch * 0.74)); p.restore();
        const e = max(2, round(2 * k)); p.fillRect(X - e, Y - e, S + 2 * e, h + 2 * e); p.fillStyle = BONE; p.fillRect(X, Y, S, h);
        if (at < 0) return; const t = says(GIVE[at]); let z = S * 0.062; p.fillStyle = INK; p.font = `600 ${z}px Familjen`; if ('letterSpacing' in p) p.letterSpacing = -0.03 * z + 'px'; p.textBaseline = 'alphabetic'; p.fillText(t, X + 4 * u, Y + S + S * 0.032, S - 8 * u);
      }
      const ease = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
      this.tick = (now) => {
        if (!u || at < 0) return; const dt = min(0.05, max(0, (now - last) / 1000)); last = now; const age = (now - since) / 1000, to = code(at), turning = age < 1.1, r = box.getBoundingClientRect();
        if (!still && now - ring > 6500) ring = now; const wave = still ? 99 : ((now - ring) / 1000) * 22, mx = ((px - r.left) * k - X) / u - 4.5, my = ((py - r.top) * k - Y) / u - 4.5, over = !still && mx > -5 && my > -5 && mx < C + 4 && my < C + 9;
        if (turning || dirty || wave < 36 || over || this.over) {
          g.clearRect(0, 0, cv.width, cv.height); g.drawImage(paper, 0, 0); g.fillStyle = INK;
          for (let i = 0; i < C * C; i++) {
            if (turning || dirty) val[i] = was[i] + (to[i] - was[i]) * (still ? 1 : ease((age - late[i]) / 0.3)); let v = val[i]; if (v < 0.02 || out[i]) continue; const y = Math.floor(i / C), x = i % C;
            /* a ring runs out from the eye now and then, and cells shrink from your pointer; never so far that a phone cannot read them, and never the three corners */
            if (!fixed[i]) { if (wave < 36) { const d = hypot(x - MID, y - MID) - wave; v *= 1 - 0.3 * Math.exp(-d * d * 0.16); } if (over) { const d = hypot(x - mx, y - my); v *= 1 - 0.34 * Math.exp(-d * d * 0.05); } }
            if (v > 0.995) g.fillRect(X + (x + 4) * u, Y + (y + 4) * u, u, u); else { const s = u * v; g.fillRect(X + (x + 4.5) * u - s / 2, Y + (y + 4.5) * u - s / 2, s, s); }
          }
          dirty = false; this.over = over;
        }
        const c = svg.getBoundingClientRect(), dx = px - c.left - c.width / 2, dy = py - c.top - c.height / 2, m = hypot(dx, dy) || 1, f = px < -1e8 ? 0 : m / (m + 160), q = 1 - Math.exp(-dt * 10); ex += ((dx / m) * f * 13 - ex) * q; ey += ((dy / m) * f * 7 - ey) * q; if (!still) turn += dt * (turning ? 420 : 40); ball.setAttribute('transform', `translate(${ex.toFixed(2)} ${ey.toFixed(2)}) rotate(${(turn % 360).toFixed(1)})`);
        if (now > winkAt) { const shut = svg.classList.toggle('is-shut'); winkAt = now + (shut ? 130 : 2600 + Math.random() * 4600); }
      };
      root.addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; }); root.addEventListener('pointerleave', () => { px = -9e9; }); root.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') setTimeout(() => { px = -9e9; }, 900); });
      const copy = async (t) => {
        try { await navigator.clipboard.writeText(t); return true; } catch { /* no permission, or a page opened from a folder: the old way */ }
        const a = document.createElement('textarea'), back = document.activeElement; a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* neither */ } a.remove(); back?.focus({ preventScroll: true }); return ok;
      };
      ways.forEach((b, i) => {
        const pick = () => { light(i); show(i); }; b.onpointerenter = (e) => { if (e.pointerType !== 'touch') pick(); }; b.onfocus = pick; if (GIVE[i].link) return; let t = 0; const word = $('i', b), rest = word.textContent;
        b.onclick = async () => { pick(); const ok = await copy(GIVE[i].value); word.textContent = ok ? 'Copied' : 'Failed'; said.textContent = ok ? `${GIVE[i].name} copied` : `Could not copy. ${GIVE[i].value}`; b.classList.toggle('is-done', ok); winkAt = ring = performance.now(); clearTimeout(t); t = setTimeout(() => { word.textContent = rest; b.classList.remove('is-done'); }, 1800); };
      });
      new ResizeObserver(fit).observe(box); this.start = () => { val.fill(0); at = -1; winkAt = performance.now() + 1800; svg.classList.remove('is-shut'); light(-1); fit(); show(0, performance.now() + (still ? 0 : 260)); };
    },
  };

  function loop(now) { raf = 0; if (!on || (still && !parts[on].hand)) return; parts[on].tick?.(now); raf = requestAnimationFrame(loop); }
  return {
    eye, has: (id) => !!parts[id],
    stage: (id) => { const s = parts[id].stage; return typeof s === 'function' ? s() : s; }, ctl: (id) => parts[id].ctl,
    wire(find) { for (const id in parts) parts[id].wire(find(id)); },
    show(id, quiet) { still = quiet; on = parts[id] ? id : null; if (on) { parts[on].start?.(); if (!raf) raf = requestAnimationFrame(loop); } },
  };
})();
