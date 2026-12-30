/* bxne. Three places to be, and an eye's own moves between them:
     the eye      it watches; click it
     the lines    it opens: the iris unrolls into eight lines, one for each place
     inside one   the line you look at widens; the one you click fills the screen, and the
                  others stay as thin named strips, in the same order, one click away
   Back is always one step out: the small eye, Escape, or the browser's own Back. */
(() => {
  const S = window.SITE, K = window.EyeKit, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const { min, max, sin, tan, exp, log, hypot, PI, abs, random } = Math, TAU = PI * 2;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k, step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

  /* ---------- the words ---------- */
  const P = S.profile, note = S.services.note, links = (l) => l.map(([t, u], i) => `<a class="btn${i ? ' is-line' : ''}" href="${esc(u)}">${esc(t)}</a>`).join('');
  /* every mix of the places you can stream: one, then two, three, all of them */
  const ON = note.slots.where.options, where = Array.from({ length: 2 ** ON.length - 1 }, (_, n) => ON.filter((_, i) => (n + 1) >> i & 1)).sort((a, b) => a.length - b.length).map((l) => l.join(', ').replace(/, ([^,]+)$/, ' and $1'));
  /* `end`: the punctuation after a choice. It lives inside, so the choice can stay in one piece
     (split over two lines, the select on top of it shrank to a sliver nobody could click). */
  const pick = (id, end = '') => { const o = id === 'where' ? where : note.slots[id].options; return `<span class="pick"><span>${esc(o[0])}</span>${esc(end)}<select aria-label="${esc(note.slots[id].label)}">${o.map((x) => `<option>${esc(x)}</option>`).join('')}</select></span>`; };
  /* the real thing, under each demo, whole, with nothing to scroll. All four tools are drawn on the same near-black, so the band is that color too and the picture has no edges. */
  const shots = {
    nameflare: 'The Nameflare studio: a name in a glowing sunset gradient, with its layers, effects and templates around it', banechat: 'The Banechat studio: a live preview of Twitch, Kick, YouTube and TikTok messages in one chat, beside the channel settings',
    toolkit: 'The Bane Toolkit bitrate monitor with sample data: a healthy feed on the graph, and the OBS scene each signal state switches to', banesocials: 'The banesocials studio: a Twitch card in the preview, six platforms in the list and their timeline below',
  };
  const work = (w) => { const img = `<img src="img/${w.id}.webp" width="3200" height="1800" decoding="async" alt="${esc(shots[w.id])}">`; return `<div class="ctl">${Live.ctl(w.id)}<small>${esc(w.toy)}</small></div>${Live.stage(w.id)}
    <div class="under"><div class="say"><div><p class="long">${esc(w.body)}</p><p class="short">${esc(w.tagline)}</p><small>${esc(w.kind)}, ${w.status === 'LIVE' ? 'live' : 'in progress'}. ${esc(w.tech.join(', '))}.</small></div>${w.links.length ? `<div class="do">${links(w.links)}</div>` : ''}</div>${w.links.length ? `<a class="pic" href="${esc(w.links[0][1])}">${img}</a>` : `<div class="pic">${img}</div>`}</div>`; };
  /* what a line says when you look at it: its own real parts, one after another */
  const says = {
    nameflare: ['Gradient', 'Image', 'Glow', '3D'], banechat: ['Twitch', 'Kick', 'YouTube', 'TikTok'], toolkit: ['RTMP', 'SRT', 'RTSP', 'HLS', 'WebRTC'], banesocials: ['Roll', 'Wipe', 'Flip X', 'Pop'],
    about: P.stack.flatMap(([, l]) => l).map(([n]) => n), hire: S.services.offers.map((o) => o.name), contact: note.slots.what.options, donate: S.donate.ways.map((w) => w.name),
  };
  const places = [
    ...S.works.map((w) => ({ id: w.id, name: w.name, kind: w.kind, live: true, html: work(w) })),
    { id: 'about', name: 'About', kind: 'Who makes these', live: true, html: `${Live.stage('about')}<div class="who"><p class="big">${esc(P.intro).replace(/\[([^\]]+)\]\((\w+)\)/g, '<a href="$2" data-go="$2">$1</a>')}</p><p>${esc(P.bio)}</p><div class="kit" role="group" aria-label="What I work with">${P.stack.flatMap(([, l]) => l).map(([n, d], i) => `<button data-kit="${i}" aria-pressed="false"><b>${esc(n)}</b><span>${esc(d)}</span></button>`).join('')}</div></div>` },
    { id: 'hire', name: 'Hire me', kind: 'Overlays, servers and sites', html: S.services.offers.map((o) => `<div class="offer"><h3>${esc(o.name)}</h3><p>${esc(o.pitch)}</p><ul class="rows is-one">${o.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>`).join('') },
    { id: 'contact', name: 'Contact', kind: 'Write the first message', html: `<div class="write"><p class="note">${note.text.replace('I stream on [where]. ', '{$&}').split(/\[(\w+)\]([.,]?)/).map((x, i, l) => [() => esc(x), () => pick(x, l[i + 1]), () => ''][i % 3]()).join('').replace('{', '<span data-stream>').replace('}', '</span>')}</p><div class="do"><button class="btn" data-copy>${esc(note.copy)}</button><a class="btn is-line" href="${esc(S.services.cta[1])}">Open Discord</a><output></output></div><div class="links">${S.contact.links.map(([n, , u]) => `<a href="${esc(u)}">${esc(n)}</a>`).join('')}<button data-motion></button></div></div>` },
    { id: 'donate', name: 'Donate', kind: 'Support my projects', live: true, html: `${Live.stage('donate')}<div class="give"><p class="big">${esc(S.donate.body)}</p><ul>${S.donate.ways.map((w, i) => { const inside = `<b>${esc(w.name)}</b><span><span>${esc(w.value)}</span>${w.note ? `<small>${esc(w.note)}</small>` : ''}</span><i>${w.link ? 'Open' : 'Copy'}</i>`; return `<li>${w.link ? `<a data-way="${i}" href="${esc(w.link)}">${inside}</a>` : `<button data-way="${i}">${inside}</button>`}</li>`; }).join('')}</ul><output></output></div>` },
  ];
  const N = places.length, touch = matchMedia('(hover: none)').matches;
  $('#app').innerHTML = `<button class="look" aria-label="Open the eye and choose where to go"></button>
    <header class="front"><h1>${esc(S.tagline)}</h1><p>${touch ? 'Drag to play, tap to open' : 'Click the eye'}</p></header>
    <main class="lines">${places.map((p, i) => `<section class="line" id="line-${p.id}" style="--i:${i}"><button aria-expanded="false" aria-label="${esc(p.name)}, ${esc(p.kind)}"></button><h2 class="name"><span>${esc(p.name)}</span></h2><p class="kind">${esc(p.kind)}</p><p class="act" aria-hidden="true"></p><div class="body${p.live ? ' is-live' : ''}">${p.html}</div></section>`).join('')}</main>
    <button class="back" aria-label="Back"><svg viewBox="-50 -50 100 100" aria-hidden="true">${Live.eye('lid')}</svg><span></span></button>
    <nav class="tabs" aria-label="All eight">${places.map((p) => `<button data-to="${p.id}">${esc(p.name)}</button>`).join('')}</nav>`;

  /* ---------- where you are ---------- */
  let gl = false;                                                   // there is an eye to open: lit by the graphics card, or drawn plain without one (eye2d.js)
  const root = document.documentElement, B = document.body.classList, lines = $$('.line'), back = $('.back'), tabs = $('.tabs'), look = $('.look'), cv = $('#eye');
  const mq = matchMedia('(prefers-reduced-motion: reduce)'); let still = (localStorage.getItem('bxne:still') ?? String(mq.matches)) === 'true';
  /* `still` (the computer asks for less motion, or the button in Contact does) is a way to move, not
     a frozen page: nothing spins, zooms or slides, and places fade into each other. The eye still
     looks at you, blinks, and opens its pupil to your hand, which is also what turns its spiral. */
  let flagsReady = false, resized = true; new ResizeObserver(() => { resized = true; }).observe(look);   // the page's real box: on a phone it can differ from innerHeight while the address bar moves
  let vw = 0, vh = 0, small = false, at = 'eye', lookAt = -1;      // at: 'eye', 'lines', or a place's id
  let T = 0, aim = 0;                                               // the opening, 0 shut .. 1 unrolled; it always runs toward aim
  const OPEN = 1.7, SHUT = 1.25, WIDE = 0.3, WIDE_TOUCH = 0.46, idx = (id) => places.findIndex((p) => p.id === id);

  /* Every height is worked out here, and they always add up to the window. Widening the line you
     look at can never slide it out from under the pointer (it always still covers its old place). */
  const tall = [], pace = [], goal = []; let moving = false;
  function heights(jump) {
    const box = look.getBoundingClientRect(); vw = box.width; vh = box.height; resized = false; small = vw <= vh || (vw <= 860 && vh > 480);   /* (a phone on its side is a short, wide page; site.css asks the same) */
    const line = vh / N, bar = tabs.offsetHeight, thin = bar ? 0 : clamp(vh * 0.038, 30, 54), open = vh - bar - thin * (N - 1),   /* bar: a phone has tabs in place of the strips */
      i = idx(at);
    const wide = (vh * 1.9) / (N + 0.9), rest = (vh - wide) / (N - 1); let y = 0, my = vh - line / 2;
    lines.forEach((l, k) => { const h = i >= 0 ? (k === i ? open : thin) : lookAt >= 0 && !small && !still ? (k === lookAt ? wide : rest) : line; goal[k] = h; if (k === i) my = y + (small ? 46 : max(56, vh * 0.082)); y += h; });
    const s = root.style; s.setProperty('--line', line + 'px'); s.setProperty('--thin', thin + 'px'); s.setProperty('--open', open + 'px');
    s.setProperty('--tiny', (thin * 0.56 / (small ? min(line * 0.6, vw * 0.134) : line * 0.76)).toFixed(4)); back.style.setProperty('--y', my - (small ? 28 : 37) + 'px');
    if (jump || still || !flat) settle(); else moving = true;
  }
  const settle = () => { moving = false; lines.forEach((l, k) => { tall[k] = goal[k]; pace[k] = 0; l.style.height = goal[k] + 'px'; }); };
  /* All eight move on the same spring, a frame at a time. Being the same for each, it keeps their
     sum: they fill the window at every moment, however often you change your mind on the way.
     (With a timer each, a change halfway left some behind, and black showed at the bottom.) */
  function glide(dt) {
    const w = 12, f = exp(-w * dt); let far = 0;
    goal.forEach((g, k) => { const d = tall[k] - g, c = (pace[k] + w * d) * dt; tall[k] = g + (d + c) * f; pace[k] = (pace[k] - w * c) * f; far = max(far, abs(tall[k] - g), abs(pace[k]) / w); });
    if (far < 0.1) settle(); else lines.forEach((l, k) => { l.style.height = tall[k] + 'px'; });
  }
  function see(i) { if (lookAt === i || at !== 'lines') return; lookAt = i; lines.forEach((l, k) => l.classList.toggle('is-at', k === i)); heights(); clearInterval(talk); if (i >= 0) { word = 0; speak(true); if (!still) talk = setInterval(speak, 900); } }
  let talk = 0, word = 0;
  function speak(first) {
    const i = idx(at) >= 0 ? -1 : lookAt; if (i < 0) { clearInterval(talk); return; }
    const el = $('.act', lines[i]), list = says[places[i].id], old = el.firstElementChild, now = document.createElement('span'); now.textContent = list[word++ % list.length]; el.replaceChildren(...(old && first !== true ? [old] : []), now); if (still) { el.replaceChildren(now); return; }
    const o = { duration: 380, easing: 'cubic-bezier(.5, 0, .1, 1)', fill: 'both' }; now.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], o); if (old && first !== true) old.animate([{ transform: 'none' }, { transform: 'translateY(-100%)' }], o).onfinish = () => old.remove();
  }

  const home0 = location.pathname.replace(/[^/]*$/, ''), address = (to) => (location.protocol === 'file:' ? undefined : home0 + ({ eye: '', lines: 'all' }[to] ?? to));   // (a page opened from a folder cannot change its address)
  let fading = null;
  function go(to, how = 'push') {
    if (to === at) return;
    if (!still || !flagsReady || !document.startViewTransition || document.hidden) return move(to, how);
    fading?.skipTransition(); const f = (fading = document.startViewTransition(() => { if (to !== at) move(to, how); flags(); paint(performance.now(), 0); }));
    for (const p of [f.ready, f.finished, f.updateCallbackDone]) p.catch(() => {}); f.finished.finally(() => { if (fading === f) fading = null; });
  }
  function move(to, how) {
    if (to === at) return; const was = at; at = to; const i = idx(to); lookAt = -1;
    aim = to === 'eye' ? 0 : 1; if (still || (i >= 0 && T < 1)) T = aim;
    lines.forEach((l, k) => { l.classList.remove('is-at'); l.classList.toggle('is-open', k === i); l.firstElementChild.setAttribute('aria-expanded', k === i); });
    $$('button', tabs).forEach((b, k) => b.setAttribute('aria-current', k === i)); B.toggle('is-in', i >= 0); B.toggle('is-lines', to === 'lines'); B.toggle('is-eye', to === 'eye');
    const say = i >= 0 ? 'All eight' : 'Close the eye'; $('span', back).textContent = say; back.setAttribute('aria-label', say);
    heights(); Live.show(i >= 0 ? to : null, still); if (how === 'push') history.pushState({ at: to }, '', address(to));
    document.title = i >= 0 ? `${places[i].name}, bxne` : 'bxne: tools and overlays for live streams'; lastInput = performance.now();
    /* the keyboard goes where you went */
    if (keys) setTimeout(() => { if (at !== to) return; if (to === 'eye') look.focus(); else if (to === 'lines') lines[max(0, idx(was))].firstElementChild.focus(); else ($('.body :is(a, button, input, select)', lines[i]) || back).focus({ preventScroll: true }); }, to === 'lines' && idx(was) < 0 && !still ? OPEN * 1000 : 360);
  }
  const out = () => { if (idx(at) >= 0) go('lines'); else if (gl) go('eye'); };
  /* every place has its own address, /toolkit, and its own small page behind it (tools/pages.py). The old #toolkit links still open. */
  const fromURL = () => { const h = location.hash.slice(1) || location.pathname.split('/').pop().replace(/\.html$/, ''); return idx(h) >= 0 ? h : h === 'all' || !gl ? 'lines' : 'eye'; };
  const tidy = (to) => { if (location.hash) history.replaceState({ at: to }, '', address(to)); };
  addEventListener('popstate', (e) => { const to = e.state?.at || fromURL(); tidy(to); go(to, 'none'); });

  let keys = false; addEventListener('keydown', (e) => {
    keys = true; const typing = e.target.matches('input, select'), i = idx(at);
    if (e.key === 'Escape') { if (at !== 'eye') out(); return; } if (typing && !(e.target.matches('input') && /^Arrow(Up|Down)$/.test(e.key))) return;
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault();
    if (at === 'lines') lines[((lookAt < 0 ? (d > 0 ? -1 : N) : lookAt) + d + N) % N].firstElementChild.focus(); else if (i >= 0) go(places[(i + d + N) % N].id);
  });
  addEventListener('pointerdown', () => { keys = false; }, true);
  look.onclick = () => { if (!played) go('lines'); played = false; }; back.onclick = out;
  $('.lines').addEventListener('click', (e) => { const a = e.target.closest('[data-go]'); if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); go(a.dataset.go); } });
  tabs.onclick = (e) => { const id = e.target.dataset.to; if (id) go(id); };
  /* a swipe sideways is the next tab or the last one (not on the name or the hand, which you drag, nor from the screen's edge, which is the browser's) */
  let from = null; const area = $('.lines');
  area.addEventListener('touchstart', (e) => { const t = e.touches[0]; from = tabs.offsetHeight && idx(at) >= 0 && e.touches.length === 1 && !e.target.closest('.flare, .palm, input, select') && t.clientX > 24 && t.clientX < vw - 24 ? [t.clientX, t.clientY] : null; }, { passive: true });
  area.addEventListener('touchend', (e) => { if (!from) return; const t = e.changedTouches[0], dx = t.clientX - from[0], dy = t.clientY - from[1], to = idx(at) + (dx < 0 ? 1 : -1); from = null; if (abs(dx) > 56 && abs(dx) > 2 * abs(dy) && places[to]) go(places[to].id); }, { passive: true });
  lines.forEach((l, i) => { const b = l.firstElementChild; b.onclick = () => { if (T >= 1) go(places[i].id); }; b.onpointermove = (e) => { if (e.pointerType !== 'touch' && T >= 1) see(i); }; b.onfocus = () => see(i); });
  $('.lines').onpointerleave = () => see(-1);

  /* ---------- the small things to do ---------- */
  $$('.pick select').forEach((s) => { s.onchange = () => { s.parentNode.firstElementChild.textContent = s.value; if (s.getAttribute('aria-label') === note.slots.what.label) $('[data-stream]').hidden = note.sites.includes(s.value); }; });
  $('[data-copy]').onclick = async () => { const n = $('.note').cloneNode(true); $$('select, [hidden]', n).forEach((s) => s.remove()); let ok = true; try { await navigator.clipboard.writeText(n.textContent.trim()); } catch { ok = false; } $('.write output').textContent = ok ? note.copied : note.failed; };
  const mo = $('[data-motion]'), sayM = () => { mo.textContent = still ? 'Turn motion on' : 'Turn motion off'; B.toggle('is-still', still); }; mo.onclick = () => { still = !still; localStorage.setItem('bxne:still', still); sayM(); Live.show(null, still); }; sayM();
  Live.wire((id) => $(`#line-${id} .body`));

  /* ---------- the eye ---------- */
  let mx = -1e4, my = -1e4, inside = false, lastInput = performance.now(), blink = -1, blinkAt = lastInput + 3500, glanceAt = 0, lx = 0, ly = 0, gx = 0, gy = 0, pupil = 0.034, swell = 0, lid = 0, spin = 0.4, press = 0, held = false, last = performance.now(), lidKey = -1, lids = null, named = false, flat = false, home = false;
  const awake = () => { lastInput = performance.now(); };
  /* A finger plays with the eye as a mouse does, for as long as it is down: it looks where you
     drag and opens its pupil to you. Only a short, still tap opens it. A finger hides what it
     touches, so the pupil opens wider for one, and stays open a moment after it lifts. */
  let played = false, finger = null, linger = 0;
  addEventListener('pointermove', (e) => {
    mx = e.clientX; my = e.clientY; if (e.pointerType !== 'touch') { inside = true; linger = 0; } awake();
    if (finger?.id === e.pointerId && hypot(mx - finger.x, my - finger.y) > 10) { played = true; held = false; }
  }, { passive: true }); root.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') inside = false; });
  for (const k of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(k, awake, { passive: true });
  look.onpointerdown = (e) => { played = false; held = true; if (e.pointerType !== 'touch' || !e.isPrimary) return; finger = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; mx = e.clientX; my = e.clientY; inside = true; linger = Infinity; };
  const lift = (e) => { held = false; if (finger?.id !== e.pointerId) return; if (performance.now() - finger.t > 350) played = true; finger = null; inside = false; linger = performance.now() + 900; };
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift); look.oncontextmenu = (e) => { if (finger || touch) e.preventDefault(); };
  const ball = $('.back .ball'); let bx = 0, by = 0, winkAt = performance.now() + 4000;

  /* A phone that cannot keep up gets fewer pixels, in at most two steps. If that does not make it
     faster (a battery saver holds every page to 30), it goes back to full sharpness for good.
     A computer that cannot (its graphics card is off, whatever the browser says of it) gets the
     plain eye, and if that is slow as well, that one in fewer pixels. */
  let sum = 0, count = -20, first = 0, settled = false;
  function pacing(dt) {
    if (settled || ++count <= 0) return; sum += dt; if (count < 45) return; const avg = sum / count, slow = avg > 1 / 45; sum = 0; count = -8;
    if (Eye3D.plain || !(devicePixelRatio > 2)) { if (!slow) { first = 0; return; } if (++first < 2) return; first = 0; if (!Eye3D.plain) Eye3D.toPlain(); else { Eye2D.slower(); settled = true; } return; }
    if (!first) { if (slow) { first = avg; Eye3D.quality = 0.72; } else settled = true; return; }
    if (avg > first * 0.8) { Eye3D.quality = 1; settled = true; } else if (slow && Eye3D.quality > 0.6) Eye3D.quality = 0.52; else settled = true;
  }
  function frame(now) {
    requestAnimationFrame(frame); const gap = (now - last) / 1000, dt = min(0.05, gap); last = now;
    if (resized) { B.add('is-still'); heights(true); void lines[0].offsetHeight; B.toggle('is-still', still); }
    if (moving) glide(dt);
    if (T !== aim) T = aim > T ? min(1, T + dt / OPEN) : max(0, T - dt / SHUT);
    flags(); if (gap > 0 && gap < 0.25 && !flat) pacing(gap); paint(now, dt);
  }
  /* which layer is up, from how far it has opened */
  function flags() {
    if ((T > 0.9) !== named) { named = !named; B.toggle('is-named', named); }
    if ((T === 0 && at === 'eye' && gl) !== home) { home = !home; B.toggle('is-home', home); }   // the front page's words wait for the whole eye
    if ((T >= 1) !== flat) { flat = !flat; B.toggle('is-flat', flat); }
  }
  flagsReady = true;
  function paint(now, dt) {
    if (flat) {                                                     // unrolled: the lines are the page's own now, and the eye's canvas rests
      const b = back.getBoundingClientRect(), dx = mx - b.left - b.width / 2, dy = my - b.top - b.height / 2, m = hypot(dx, dy) || 1, q = 1 - exp(-dt * 10), g = m / (m + 160), tx = inside ? dx / m * g * 13 : 0, ty = inside ? dy / m * g * 7 : 0;
      if (abs(tx - bx) + abs(ty - by) > 0.05) { bx += (tx - bx) * q; by += (ty - by) * q; ball.setAttribute('transform', `translate(${bx.toFixed(2)} ${by.toFixed(2)})`); }
      if (now > winkAt) { back.classList.toggle('is-blink'); winkAt = now + (back.classList.contains('is-blink') ? 130 : 3000 + random() * 5000); }
      return;
    }
    if (!gl) return;

    /* The opening, as one number. Clench; lids thrown wide while the spiral spins up and outgrows
       its rim; then it unrolls, the pupil widening and rolling away off the top. */
    const clench = step(0, 0.1, T) * (1 - step(0.1, 0.2, T)), calm = 1 - step(0, 0.09, T), sheet = step(0.09, 0.2, T), wide = clamp((T - 0.1) / 0.32), un = step(0.3, 1, T), grow = step(0.12, 0.42, T), climb = 1 - step(0.6, 0.98, T);   // climb: the turns part into lines only once the center is off the top
    const w0 = small ? min(vw * 0.97, vh * 0.8) : min(vw * 0.78, vh * 1.2), R0 = w0 * 0.222, R1 = vh / N / 0.221453, R = exp(mix(log(R0), log(R1), step(0.1, 0.9, T))), cx = vw / 2, cy = vh * (small ? 0.38 : 0.43) * (1 - step(0.42, 1, T));
    const bend = un >= 0.9995 ? 1e6 : vh * 0.62 * tan((un * PI) / 2), rim = R * 0.99 * exp(grow * log((hypot(vw, vh) * 1.3) / (R0 * 0.99)));
    if (T > 0 && un === 0) spin %= TAU;
    if (still) spin = 0.4 + gx * 0.5; else spin += (0.42 + 7.5 * step(0.08, 0.3, T) * (1 - step(0.4, 0.85, T))) * dt * (T > 0 && !aim ? -1 : 1);

    /* It watches the pointer; left alone it glances about, blinks, and after 32s it droops. */
    const idle = now - lastInput, sleep = idle > 32000, ex = mx - cx, ey = my - cy, m = hypot(ex, ey) || 1, g = m / (m + 300);
    /* How near the pointer is, in the eye's own almond shape and from its fixed middle (never from
       the moving pupil, or looking around would change it): 0 out by the window's edges, 1 over
       the iris. A near pointer holds its attention; a far, still one loses it after 4s. */
    const hand = inside || now < linger, near = hand ? step(1.6, 0.25, hypot(ex / 0.5, ey / 0.3) / w0) : 0, watch = hand && !sleep && (idle < 4000 || near > 0.35); let tx = ex / m * g, ty = ey / m * g;
    if (!watch) { if (now > glanceAt) { lx = (random() - 0.5) * 0.9; ly = (random() - 0.35) * 0.6; glanceAt = now + 1100 + random() * 2400; } [tx, ty] = still ? [0, 0.15] : [lx, ly]; if (sleep) { tx *= 0.3; ty = 0.35; } }
    const q = 1 - exp(-dt * (T > 0 ? 24 : 9)); gx += (tx * calm - gx) * q; gy += (ty * calm - gy) * q; const yaw = gx * 0.27 * calm, pitch = gy * 0.17 * calm;
    /* Interest widens the pupil: a spring that settles in half a second and never overshoots, so
       it keeps up with the hand both ways. The opening takes it over and draws it to a point. */
    const want = sleep ? 0.084 : mix(0.034, linger ? WIDE_TOUCH : WIDE, watch ? near : 0);
    if (T > 0) { pupil = sheet > 0 ? 0.034 : pupil + (0.034 - pupil) * (1 - exp(-dt * 26)); swell = 0; }
    else { const w = 9, d = pupil - want, k = (swell + w * d) * dt, f = exp(-w * dt); pupil = want + (d + k) * f; swell = (swell - w * k) * f; }
    if (blink < 0 && now > blinkAt && T === 0 && !held && !finger) blink = now; if (blink >= 0 || T > 0) blinkAt = now + 2800 + random() * 5200;
    const rest = sleep ? 0.42 : 1; lid += (rest - lid) * (1 - exp(-dt * (rest > lid ? 5 : 1.4))); press += ((held ? 1 : 0) - press) * (1 - exp(-dt * 20)); let o = lid * (1 - 0.2 * max(clench, press * calm));
    if (blink >= 0) { const b = now - blink; o *= b < 80 ? 1 - step(0, 80, b) : b < 110 ? 0 : step(110, 330, b); if (b > 330) blink = -1; }
    const ok = Math.round(o * 400); if (ok !== lidKey) { lidKey = ok; lids = K.lidRows(o, 128); }
    Eye3D.draw({ vw, vh, cx, cy, eyeW: R / 0.222, yaw, pitch, spin, blur: 0, pupil: max(0.034, pupil), lids, eye: [255, 42, 61], key: 1, sky: 0, flash: 0, dive: 0, calm: true, t: 0, view: [cx, cy, R], open: [sheet, wide, calm, climb], roll: [un >= 0.9995 ? 1 : un, bend, 6, rim] });
  }

  const im = new Image(); im.src = 'img/eye/iris.webp';
  Promise.all([im.decode(), document.fonts.load('600 100px Familjen')]).then(() => {
    gl = Eye3D.init(cv, im); B.add('is-eye'); heights(); const to = fromURL(); tidy(to);
    if (!gl) B.add('no-eye'); if (to !== 'eye') { T = 1; go(to, 'none'); }
    window.__bxne = { get T() { return T; }, set T(v) { T = aim = v; }, get at() { return at; }, get pupil() { return pupil; }, get gaze() { return [gx, gy]; }, get spin() { return spin; }, get still() { return still; }, get lid() { return [+lid.toFixed(2), blink >= 0]; }, go };
    requestAnimationFrame(frame);
  });
})();
