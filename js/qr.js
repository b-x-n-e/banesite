/* QR(text): the 41 x 41 cells of a QR code, 1 for ink, row by row. One size only (version 6) at
   the strongest correction (H), so every code on the donate page has the same grid, and up to
   58 characters fit with the eye standing in the middle of them. */
window.QR = (() => {
  const N = 41, DATA = 15, EC = 28, BLOCKS = 4, EXP = [], LOG = [];
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 0x11d; }
  const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
  let GEN = [1]; for (let i = 0; i < EC; i++) { const g = [...GEN, 0]; GEN.forEach((c, k) => { g[k + 1] ^= mul(c, EXP[i]); }); GEN = g; }
  const check = (d) => { const r = [...d, ...Array(EC).fill(0)]; for (let i = 0; i < d.length; i++) { const f = r[i]; if (f) GEN.forEach((c, k) => { r[i + k] ^= mul(c, f); }); } return r.slice(d.length); };
  const MASK = [(y, x) => (y + x) % 2, (y) => y % 2, (y, x) => x % 3, (y, x) => (y + x) % 3, (y, x) => ((y >> 1) + Math.floor(x / 3)) % 2, (y, x) => ((y * x) % 2) + ((y * x) % 3), (y, x) => (((y * x) % 2) + ((y * x) % 3)) % 2, (y, x) => (((y + x) % 2) + ((y * x) % 3)) % 2];
  /* how hard a pattern is to read: long runs, solid squares, false corners, too dark or too light */
  function cost(m) {
    let s = 0, dark = 0; const at = (y, x, t) => (t ? m[x * N + y] : m[y * N + x]);
    for (const t of [0, 1]) for (let y = 0; y < N; y++) {
      let run = 0, line = ''; for (let x = 0; x < N; x++) { const v = at(y, x, t); line += v; run = x && v === at(y, x - 1, t) ? run + 1 : 1; if (run === 5) s += 3; else if (run > 5) s++; }
      for (let x = 0; x + 11 <= N; x++) { const p = line.substr(x, 11); if (p === '10111010000' || p === '00001011101') s += 40; }
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = m[y * N + x]; dark += v; if (x && y && v === m[y * N + x - 1] && v === m[(y - 1) * N + x] && v === m[(y - 1) * N + x - 1]) s += 3; }
    return s + 10 * Math.floor(Math.abs((dark * 100) / (N * N) - 50) / 5);
  }
  return (text) => {
    const bytes = [...new TextEncoder().encode(text)]; if (bytes.length > 58) throw new RangeError('too long for this code: ' + text);
    let bits = '0100' + bytes.length.toString(2).padStart(8, '0') + bytes.map((b) => b.toString(2).padStart(8, '0')).join('') + '0000'; bits = bits.padEnd(Math.ceil(bits.length / 8) * 8, '0').slice(0, DATA * BLOCKS * 8);
    const words = bits.match(/.{8}/g).map((b) => parseInt(b, 2)); for (let i = 0; words.length < DATA * BLOCKS; i++) words.push(i % 2 ? 0x11 : 0xec);
    const d = Array.from({ length: BLOCKS }, (_, i) => words.slice(i * DATA, (i + 1) * DATA)), e = d.map(check), all = [];
    for (let i = 0; i < DATA; i++) d.forEach((b) => all.push(b[i])); for (let i = 0; i < EC; i++) e.forEach((b) => all.push(b[i]));

    const m = new Array(N * N).fill(0), kept = new Uint8Array(N * N), put = (y, x, v) => { if (y >= 0 && x >= 0 && y < N && x < N) { m[y * N + x] = +v; kept[y * N + x] = 1; } };
    for (const [cy, cx] of [[3, 3], [3, N - 4], [N - 4, 3]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.max(Math.abs(y), Math.abs(x)); put(cy + y, cx + x, r !== 2 && r !== 4); }
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) put(34 + y, 34 + x, Math.max(Math.abs(y), Math.abs(x)) !== 1);
    for (let i = 8; i < N - 8; i++) { put(6, i, i % 2 === 0); put(i, 6, i % 2 === 0); }
    const format = (k) => {
      let f = (2 << 3 | k) << 10; const top = f; for (let i = 14; i >= 10; i--) if (f >> i & 1) f ^= 0x537 << (i - 10); f = (top | f) ^ 0x5412;
      for (let i = 0; i < 15; i++) { const v = f >> i & 1; put(i < 6 ? i : i < 8 ? i + 1 : N - 15 + i, 8, v); put(8, i < 8 ? N - 1 - i : i < 9 ? 7 : 14 - i, v); } put(N - 8, 8, 1);
    };
    format(0); let n = 0;
    for (let right = N - 1; right > 0; right -= 2) { if (right === 6) right = 5; for (let v = 0; v < N; v++) for (const x of [right, right - 1]) { const y = (right + 1) & 2 ? v : N - 1 - v; if (!kept[y * N + x]) { m[y * N + x] = n < all.length * 8 ? all[n >> 3] >> (7 - (n & 7)) & 1 : 0; n++; } } }
    const raw = m.slice(); let best = null, least = Infinity;
    MASK.forEach((f, k) => { for (let i = 0; i < N * N; i++) if (!kept[i]) m[i] = raw[i] ^ (f(Math.floor(i / N), i % N) === 0 ? 1 : 0); format(k); const c = cost(m); if (c < least) { least = c; best = m.slice(); } });
    return best;
  };
})();
