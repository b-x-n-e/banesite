/* ==========================================================================
   bxne — the stage: the Vortex World and the lit eye on one canvas (WebGL2,
   no dependencies)
   One full-viewport canvas and one fragment shader draw the whole home image:
   the sky (the old js/vortex.js, now SKY_FS: its own pass into a small texture, one
   texel per dither cell, so the cloud is worked out once per cell; the main pass reads
   it with texelFetch) and a ray-traced eyeball
   with the geometry of the Cycles scene in tools/eye-blender: a ball, a cornea
   dome (IOR 1.376) that refracts the spiral iris sitting under it, and the lids'
   shadow read from their real outline. Every surface is solved analytically
   per pixel: two spheres and a plane, no meshes, no libraries. The shader cuts
   the ball to the lid opening itself (the lid table); the sky shows outside it
   and wherever a ray misses the ball.

   The lids are printed here too, in the same tones and dither (the SVG lids are the
   fallback only): each lid margin in the table is the center of an Eye brush ribbon,
   its width per column from EyeKit.lidWidths (measured square to the curve). Inside the
   opening a Void margin (MARGIN) runs under each ribbon and the ball shows only between
   the margins; the first OCC units of ball under the upper lid print a tone down (the
   occlusion band). The upper lid's tail and the caruncle are polylines (EyeKit.lidMarks);
   a 1 CSS px Eye-hot wet line runs in the lower margin (EyeKit.wetSpan); the caruncle and
   the wet line dissolve as the lid shuts (the caruncle on uMark[0].w, the openness,
   so a drowsy or shut corner is the lid's own brush stroke, not a pale wedge). The blood tear wells at the inner corner and
   runs down over everything, timed from s.t (12s cycle from t = 3s) and never in calm.
   Every edge is hard, dithered only over its one anti-aliased pixel, so all of it stays
   on the palette.

   Ink print: nothing is shaded like a photograph. The light only ranks each
   pixel, and ink() prints the rank as one of four flat tones made from the eye
   color alone (VOID #050405; Ink = the eye at 18% over Void; Eye; Eye-hot = the
   eye 45% toward BONE #ece6da). dith() dithers only the band edges, on a cell of uCell
   whole backing px (2 CSS px, or the nearest whole px) fixed to the screen, so the
   print never crawls or beats. No pixel of the eyeball is
   white or Bone. The one catchlight is an Eye-hot shard reflected on the cornea,
   so it swings with the gaze, about two thirds as far as the iris; it prints over the iris only.
   Scanlines are solid rows, one in 3 counted in whole backing rows from the top (uScan),
   a tone under the printed body.
     GLSL for later tasks: VOID, BONE, vec3 tone(float k, vec3 eye),
       float inkK(vec3 lit)          the tone index ink() prints (0..3),
       vec3 ink(vec3 lit, vec3 eye)  lit.x the tone rank (0 Void .. 3 Eye-hot),
                                     lit.y, lit.z the lowest and highest tone allowed;
       float dith()                  the ordered threshold at this fragment, 0..1, a uCell backing px cell.

   The iris texture (img/eye/iris.webp, from tools/eye-blender/iris_tex.py) holds
   masks, not color: R the iris body (1) against the spiral band, the pupil dot,
   the fray rings (r 166, 184, 204 of 220) and the outside of the disc (0); G the fray
   rings alone; B unused;
   A the relief height. Every tone is colored from the eye color here.

   Units: 1 = 444 site viewBox units. Eye-local frame: x right, y up, z toward
   the camera. The camera sits 10 units out, so the plane through the limbus
   spans the 1000 x 640 viewBox exactly, pixel for pixel with the SVG lids.
   Each fragment is mapped from CSS px to viewBox units with the eye center and
   width (uCenter, uEyeW): vb = (css - center) / eyeW * 1000 + (0, 10). So cx is
   viewBox x 0 and cy is viewBox y 10 (the `.eye` transform-origin, 51.5625% down
   the box), not the eye box's center, which sits 10 units (.01 eyeW) higher.

   Eye3D.init(canvas, irisImage?) -> true when WebGL2 is there (without the image, a blank
     placeholder: the stage can print the shut lids while the iris is still loading)
   Eye3D.setIris(irisImage)  the decoded iris, when init() ran without it
   Eye3D.draw(s)  one frame. s, in CSS px and radians:
     { vw, vh, cx, cy, eyeW, yaw, pitch, spin, blur, pupil,
       (cx, cy: CSS px of viewBox (0, 10), the `.eye` transform-origin, NOT the box
        center; eyeW: the box width, 1000 viewBox units; eyeH = .64 eyeW)
       lids: Float32Array(256) from EyeKit.lidRows(o, 128) (its `.open` picks the tail and
       the caruncle's fade; without it, o = 1),
       lidW: optional Float32Array(256), the [upper, lower] ribbon widths per column in
       viewBox units (EyeKit.lidWidths(128), computed once, when absent); a column the
       table marks (400, -400) gets no ribbon,
       eye: [r, g, b] sRGB 0-255 (the only color the shader prints with),
       key 0-1, sky 0-1 (the vortex's intensity), flash 0-1 (the eye's light spike; above
       .55 it also lights the vortex a tone up),
       dive 0-1: the dive camera (0 rest, 1 inside the pupil: a Void frame). The caller
       eases it; this one number scrubs the whole move (see camera()): the gaze turns to
       the camera, the camera dollies along the pupil's ray (zoom 14^dive on the limbus
       plane), the pupil opens to .8 of the iris and the spiral turns 120 degrees more,
       both on sqrt(dive) so they read in the first frames (and it blurs with the turn), the catchlight dissolves, the lids slide off thinner, the sky
       zooms with parallax and streaks,
       calm: boolean (the sky holds still, no tear), t: seconds (the tear's clock) }
   Eye3D.tear is the tear as last drawn ([run, print]); Eye3D.TEAR_BOX its viewBox bounds.
   Eye3D.toCss(x, y) -> [cssX, cssY]: where the last frame printed lid-table point (x, y)
   (viewBox units), the dive camera included; Eye3D.unit() CSS px per lid-table unit there;
   Eye3D.dive() the camera's place as last drawn; Eye3D.pose() {dive, turn, pupil} as last
   drawn (the turn in degrees). The one mapping for anything laid over
   the print (app.js's dust and thunder cut).
   The lid uniforms (one vec4 uLid[128]: top, bottom, upper width, lower width, so the
   table stays inside WebGL2's 224 fragment uniform vectors) are re-uploaded only when
   lids or lidW change (by reference).
   The backing store (backing()): device px over backing px is a whole number n, the
   smallest that keeps it at most 2 backing px a CSS px and within 3.7 MP, and the canvas
   is drawn image-rendering: pixelated, so a print pixel is always a clean n x n block,
   never smeared by an upscale. 1440 x 900@1 and 2560 x 1440@1 render 1:1; @1.5 and @3
   render at half the device px.
   ========================================================================== */
(() => {
  'use strict';
  const VS = `#version 300 es
  void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

  const FS = `#version 300 es
  precision highp float;
  uniform vec2 uRes;            // backing px
  uniform vec2 uPx;             // backing px per CSS px (x, y)
  uniform float uCell;          // the dither cell, whole backing px (2 CSS px, or the nearest whole px)
  uniform vec2 uScan;           // the scanlines in whole backing rows: period, dark rows (a third)
  uniform sampler2D uSkyTex;    // the sky, one texel per dither cell (SKY_FS)
  uniform vec2 uCenter;         // viewBox (0, 10) = the .eye transform-origin, CSS px, y down (not the box center)
  uniform float uEyeW;          // eye width, CSS px (1000 viewBox units)
  uniform float uYaw, uPitch, uSpin, uBlur, uPupil, uKey, uFlash, uDive;
  // The dive camera (Eye3D.draw works these out from s.dive): the camera's place, eye units
  // (RO at rest); the lid table's point for a screen point, vbL = uLidO + vb * uInvZ (the
  // lids lie on the limbus plane, so the dolly zooms them by 1 / uInvZ about the pupil's
  // ray); and uLidS, how much thinner the ribbons are drawn in that space, so they grow
  // only a little on screen as they slide off the edges.
  uniform vec3 uCam;
  uniform vec2 uLidO;
  uniform float uInvZ, uLidS;
  uniform vec3 uEyeS;           // the eye color, sRGB 0..1: every tone is printed from it
  // The lids, per column (128 over x = -500..500): viewBox y of the upper and lower margins,
  // then the upper and lower ribbon widths (viewBox units; 0 where no lid runs).
  uniform vec4 uLid[128];
  uniform vec4 uMark[23];       // the tail (14 points) and the caruncle (9): x, y, width (viewBox);
                                // uMark[0].w is the openness the marks were made for
  uniform vec4 uTailBox, uCarBox;   // their bounds with the widths, viewBox (x0, y0, x1, y1)
  uniform vec2 uWet;            // the wet line's span along the lower lid, viewBox x
  uniform vec2 uTear;           // the tear: its growth down from the corner (scaleY) and its print (0 = none)
  uniform sampler2D uIris;      // tone masks: r body, g fray rings, a height (see the header)
  /* next/: the opening. The iris leaves the ball and becomes a sheet: the same spiral, which
     grows past its rim and is then unrolled into straight lines (sheet(), below).
     uView: its center and radius, CSS px. uOpen: how far it has left the ball (x: 0 the ray-traced
     iris, 1 the plain sheet), how far you have passed through the lids (y), the glint (z),
     and how much each turn still climbs to the next (w: 1 a spiral, 0 separate lines).
     uRoll: x how far it is unrolled 0..1, y the bend's radius, z the black line's width once
     straight, w the sheet's rim (all CSS px). */
  uniform vec3 uView;
  uniform vec4 uOpen;
  uniform vec4 uRoll;
  out vec4 o;

  const float VB = 444.;
  const float R = 1.25, RC = .65, LIMB = .5;
  const float ZL = 1.1456439, CZ = .7303, ZI = 1.0956439;
  const float IOR = 1.376;
  // The lids' print, viewBox units (x .809 for CSS px at 1440x900, where the eye is 809px
  // wide): the Void margin inside each ribbon (8px), the upper lid's occlusion band on the
  // ball (14.6px), and how far the wet line sits inside the lower ribbon.
  const float MARGIN = 10., OCC = 18., WET_IN = 4.2;
  const vec3 RO = vec3(0., 10. / 444., 10.);

  // The light, in the same place as the Blender scene's key (Blender (X,Y,Z) -> here (X,Z,-Y)).
  const vec3 LK = vec3(-.4847, .5728, .6610);
  // The rim crescent's side of the ball (screen, y up): toward the outer corner, a little low,
  // where the sclera between the iris and the corner is widest. RIM_F is the ring it lies on
  // (1 - the normal's z) and RIM_W its half-width there at the arc's middle.
  const vec2 RIMD = vec2(.96, -.28);
  const float RIM_F = .133, RIM_W = .0042;
  // The catchlight: one slanted quad light fixed in the room. Its reflection on the ball is
  // where the ball's normal (x, y, eye units of R) falls inside this parallelogram: center,
  // half width and half height (eye units; the iris is 1 wide), and the slant.
  const vec2 SHARD_C = vec2(-.09, .10);
  const vec2 SHARD_H = vec2(.03, .062);
  const float SHARD_SKEW = .42;

  /* The ink: four flat tones from one eye color. */
  const vec3 VOID = vec3(5., 4., 5.) / 255.;
  const vec3 BONE = vec3(236., 230., 218.) / 255.;   // off the eyeball only (never printed here)
  vec3 tone(float k, vec3 eye) {
    return k < .5 ? VOID : k < 1.5 ? mix(VOID, eye, .18) : k < 2.5 ? eye : mix(eye, BONE, .45);
  }
  // The 4 x 4 ordered dither on a cell of uCell whole backing px (2 CSS px, or the nearest
  // whole backing px when the backing is coarser), fixed to the screen (so it never crawls).
  // Counted in backing px, the cell lands on the same pixels every time: no beat.
  const float BAYER[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
  float dith() {
    ivec2 c = ivec2(floor(gl_FragCoord.xy / uCell)) & 3;
    return (BAYER[c.y * 4 + c.x] + .5) / 16.;
  }
  /* Prints a lit value as one tone. lit.x ranks the light on the tone scale (0 Void, 1 Ink,
     2 Eye, 3 Eye-hot; continuous); lit.y and lit.z are the lowest and highest tone the
     material may print in. A band edge is dithered across DW of a step, so the bands stay
     flat and only their edges break up. eye is the eye color, sRGB 0..1. */
  const float DW = .7;
  float inkK(vec3 lit) {          // the tone ink() prints, as its index 0..3
    float d = (dith() - .5) * DW;
    return clamp(floor(lit.x + .5 + d), lit.y, lit.z);
  }
  vec3 ink(vec3 lit, vec3 eye) { return tone(inkK(lit), eye); }

  float sph(vec3 ro, vec3 rd, vec3 c, float r) {
    vec3 oc = ro - c; float b = dot(oc, rd); vec3 q = oc - b * rd; float h = r * r - dot(q, q);
    return h < 0. ? -1. : -b - sqrt(h);
  }
  mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }
  mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }

  /* The spiral of iris_tex.py, worked out per pixel: how far w (iris units, y down) lies from
     the black band, its dot and the fray rings; negative inside them. */
  const float PI = 3.14159265, TAU = 6.2831853, SR = 190. / 220., TM = 3.9 * TAU, SB = SR / TM, T0 = 1.3;
  float ez(float q) { q = clamp(q, 0., 1.); return q * q * (3. - 2. * q); }
  float blackHalf(float t, float tail) {
    float body = 10. / 220. + 7. / 220. * pow(max(sin(PI * min(1., t / TM * 1.15)), 0.), .7);
    return body * .5 * (.4 + .6 * ez((t - T0) / 3.2)) * mix(1., .2 + .8 * ez((TM - t) / 2.2), tail);
  }
  float groove(vec2 w) {
    float r = length(w), th = atan(w.y, w.x + 1e-7), d = length(w - vec2(cos(T0), sin(T0)) * SB * T0) - 7.5 / 220.;
    if (th < 0.) th += TAU;
    float k = clamp(floor((r / SB - th) / TAU + .5), 0., 3.), t = th + TAU * k;
    if (t > TM) t -= TAU;
    if (t < T0) t += TAU;
    d = min(d, abs(r - SB * t) - blackHalf(t, 1.));
    if (r > .68) for (int k = 0; k < 3; k++) {   // (the fine rings close up as the road opens)
      vec3 g = k == 0 ? vec3(166., 4.4, 6.2) : k == 1 ? vec3(184., 4.8, 5.6) : vec3(204., 5.6, 4.8);
      float st = .9 * TAU - max(.1, (190. - g.x) / 7.754), rb = 190. - 7.754 * (.9 * TAU - st);
      for (int j = -1; j < 3; j++) {
        float q = (th + TAU * float(j) - st) / g.y; if (q < 0. || q > 1.) continue;
        float rr = (rb + (g.x - rb) * sin(min(1., q * 3.) * PI * .5)) / 220.;
        float wd = q < .3 ? .6 + (g.z - .6) * sin(q / .3 * PI * .5) : .2 + (g.z - .2) * cos((q - .3) / .7 * PI * .5);
        d = min(d, abs(r - rr) - wd / 440.);
      }
    }
    return d;
  }
  vec2 turn(vec2 q, float a) { float c = cos(a), s = sin(a); return vec2(c * q.x + s * q.y, -s * q.x + c * q.y); }
  const vec2 HEAD = vec2(.0122, .0441);
  /* The sheet at a screen point: x how much of the pixel is red, y whether it is on the sheet.
     It hangs from a center uRoll.y above the spiral's own. At no bend that is the spiral; as the
     bend grows the turns open out into long arcs, then straight lines, and the pupil in the
     middle widens and rolls away off the top. */
  vec2 sheet(vec2 css) {
    float R = uView.z, un = uRoll.x, p = SB * TAU * R;
    vec2 v = css - uView.xy; float Y;
    float ang = 0.;
    if (un >= 1.) Y = v.y;
    else { vec2 d = v + vec2(1e-5, uRoll.y); Y = dot(v, v + vec2(0., 2. * uRoll.y)) / max(length(d) + uRoll.y, 1e-5); ang = (atan(-d.x, d.y) + PI * .5 - uSpin) / TAU * uOpen.w; }
    float g = Y / p - ang, n = floor(g + .5), t = Y / p * TAU, on = max(un * 4., step(T0 - .4, t));
    float h = mix(blackHalf(clamp(t, T0, 14.), 0.) * mix(1., .2 + .8 * ez((TM - t) / 2.2), 1. - uOpen.x) * R, uRoll.z * .5, ez(un));
    float e = on < .5 ? 1e4 : abs(g - n) * p - h;
    float k = 1. - smoothstep(0., .12, un);
    if (k > 0.) { float c = cos(uSpin), s = sin(uSpin); e = min(e, length(v - R * mat2(c, s, -s, c) * HEAD) - 7.5 / 220. * R * k); }
    if (un < 1.) e = min(e, Y - R * .09 * smoothstep(0., .08, un) * (1. - un));
    e = min(e, uRoll.w - Y);
    return vec2(clamp(e * uPx.y + .5, 0., 1.), Y < uRoll.w + .5 ? 1. : 0.);
  }
  /* The pupil opens by pushing the spiral outward: the rings crowd toward the rim, as an
     iris does, and none of them is ever covered. v: iris units, y down, unturned. */
  float gPupil;
  vec2 dilate(vec2 v) {
    float p0 = .034, p = max(uPupil, p0), k = p0 / p;
    vec2 u = v - HEAD * k; float l = length(u);
    gPupil = l - p;
    if (p <= p0 + .0005) return v;
    float l1 = p0 + max(l - p, 0.) * (1. - p0) / (1. - p), f = 1. - l * l * l * l;
    return mix(v, HEAD + u / max(l, 1e-4) * l1, clamp(f, 0., 1.));
  }

  vec4 irisAt(vec2 q, float a) {   // q: iris units, y up; a: spin
    float c = cos(a), s = sin(a);
    vec2 k = mat2(c, s, -s, c) * q;
    return texture(uIris, vec2(.5 + .5 * k.x, .5 - .5 * k.y));
  }

  /* The eye, at viewBox point vb; dTop and dBot are how far it lies inside the ball's own
     edge under each lid (past the ribbon and its Void margin), viewBox units. rgb is a
     palette tone (sRGB), a = 0 where the ray misses the ball. The lighting only ranks each
     pixel; ink() prints it.
       sclera: Void -> Ink by the key, plus one Eye rim crescent on the far side;
       iris:   the spiral band, the pupil dot and the fray rings Void, the body Eye
               (Eye-hot only in a flash); solid screen-aligned scanlines across it, one tone under;
       the upper lid's occlusion band: the first OCC units of ball under it print a tone down;
       the catchlight: one Eye-hot shard over the iris, fixed in the room. */
  vec4 eyeAt(vec2 vb, float dTop, float dBot) {
    vec3 Q = vec3(vb.x / VB, -(vb.y - 10.) / VB, ZL);
    vec3 rd = normalize(Q - RO);

    // The lids: the hard occlusion band under the upper lid (dithered over its one-pixel
    // edge), and the sclera's lid AO, which lets the key's Ink in only away from the lids.
    float kpx = uEyeW / 1000. * uPx.y / uInvZ;   // backing px per lid-table unit (the dive zooms it)
    bool band = clamp((OCC - dTop) * kpx + .5, 0., 1.) > dith();
    float ao = smoothstep(0., 70., dTop) * smoothstep(0., 36., dBot);

    mat3 Rm = rotY(uYaw) * rotX(uPitch);
    mat3 Ri = transpose(Rm);
    vec3 ro = Ri * uCam, rl = Ri * rd;

    float tS = sph(ro, rl, vec3(0), R);
    float tC = sph(ro, rl, vec3(0, 0, CZ), RC);
    vec3 pS = ro + rl * tS, pC = ro + rl * tC;
    bool hitC = tC > 0. && pC.z >= ZL;
    bool hitS = tS > 0. && pS.z < ZL;
    if (hitC && hitS) { if (tS < tC) hitC = false; else hitS = false; }
    if (!(hitC || hitS)) return vec4(0.);

    float key = min(uKey, 1.), flash = uFlash * 1.4;
    vec3 lit;
    bool scan = false, onIris = false; float cov = 1., rim = 0.;
    if (hitC) {
      // Through the cornea onto the iris plane: the refraction gives the iris its parallax.
      vec3 N = normalize(pC - vec3(0, 0, CZ));
      vec3 t = refract(rl, N, 1. / IOR);
      vec3 pi = pC + t * ((ZI - pC.z) / t.z);
      vec2 q = pi.xy / LIMB;
      // The pupil opens from where the spiral starts, and turns with it. (Inside it nothing
      // else prints, so the iris is not sampled there: on the dive it fills the frame.)
      onIris = length(q) < 1.;
      vec2 w = turn(vec2(q.x, -q.y), uSpin);                      // the iris's own axes, y down
      vec2 m = dilate(w);
      if (gPupil * uView.z * uPx.y < -.5) lit = vec3(0., 0., 3.);
      else {
        float px = uView.z * uPx.y;
        cov = clamp(min(min(groove(m), gPupil), 218. / 220. - length(q)) * px + .5, 0., 1.);
        lit = vec3(2. + flash, 0., 3.);
        // Scanlines: a third of the rows, screen-aligned, printed solid one tone under the body
        // (Ink in the light, Void in the occlusion band), so they run across the whole iris.
        // Counted in whole backing rows from the top (uScan: one row in three at 1 backing px
        // a CSS px, two in six at 1.5 or 2), so every line is the same height: no beat.
        if (mod(floor(uRes.y - gl_FragCoord.y), uScan.x) < uScan.y) scan = true;
      }
    } else {
      // The sclera: Void, Ink where the key wraps round it, and one Eye crescent at the rim.
      vec3 Nw = Rm * (pS / R);
      float d = max((dot(Nw, LK) + .35) / 1.35, 0.);
      float sc = smoothstep(.6, .68, d) * key + flash * .5;   // a sharp terminator: flat bands
      vec2 nd = Nw.xy / max(length(Nw.xy), 1e-4);
      // The rim crescent: one thin, hard Eye arc where the ball turns away, between the iris
      // and the outer corner. Its ends taper in width (not in tone, so it never breaks up into
      // dither): by direction, and again near each lid, so it closes before a lid and never
      // runs alongside one as a second stroke. Hard edged over its one anti-aliased pixel.
      float f = 1. - Nw.z;
      float taper = smoothstep(.62, .93, dot(nd, RIMD)) * smoothstep(0., 22., min(dTop, dBot)) * smoothstep(.02, .2, ZL - pS.z) * key;
      float dfdx = 1.01e-3 / kpx;      // f per backing px across the ring (df/dr = .45 per eye unit)
      rim = taper > .05 ? clamp((RIM_W * taper - abs(f - RIM_F)) / dfdx + .5, 0., 1.) : 0.;
      lit = vec3(sc * ao, 0., 2.);
    }
    float k = inkK(lit);
    if (scan) k = max(k - 1., 0.);
    if (band) k = max(k - 1., 0.);
    vec3 c = mix(mix(VOID, tone(k, uEyeS), cov), uEyeS, rim);
    // The catchlight: the room's lamp reflected on the cornea, as in a real eye. The cornea
    // bulges forward of the ball's center (its sphere sits CZ out, the iris plane ZI), so as
    // the eye turns its reflection swings with the gaze, about two thirds as far as the iris
    // (CZ / ZI), instead of holding still. The shard is read as offsets from the cornea's
    // center, so at rest it sits where it always did. Hard edged: one Eye-hot shard, no white.
    // It prints only over the iris disc, so at the widest gazes it is cut by the iris edge,
    // never left on the sclera. On the dive the camera reaches the cornea and its reflection
    // goes: the shard dissolves through the dither (it would otherwise grow into a slab).
    /* next/: a curved window, high on the lamp's side. It lies along the cornea's own round, so
       it bends with the ball; it holds to the room, giving way a third as far as the iris
       turns; it stays outside the pupil however wide that opens, and the lid cuts it. */
    if (onIris && uOpen.z > 0.) {
      vec2 at = vb / VB / LIMB - vec2(0., 10. / VB / LIMB) - vec2(sin(uYaw), sin(uPitch)) * ZI / LIMB * .62;
      float gr = length(at), ga = atan(-at.y, at.x);                // y up
      float along = (ga - 2.36) / .36, half_ = .052 * sqrt(max(1. - along * along, 0.)) - step(1., abs(along));
      c = mix(c, tone(3., uEyeS), clamp((half_ - abs(gr - .69)) * uView.z * uPx.y + .5, 0., 1.) * uOpen.z);
    }
    return vec4(c, 1.);
  }

  /* A ribbon along a polyline of uMark points [a, b): how far inside its edge vb lies
     (viewBox units; < 0 outside), the width interpolated along each segment, never under
     hair (one CSS px). */
  float polyIn(vec2 p, int a, int b, float hair, float ws) {
    float best = -1e4;
    for (int i = a; i < b - 1; i++) {
      vec4 A = uMark[i], B = uMark[i + 1];
      vec2 pa = p - A.xy, ba = B.xy - A.xy;
      float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0., 1.);
      best = max(best, max(mix(A.z, B.z, h) * ws, hair) * .5 - length(pa - ba * h));
    }
    return best;
  }
  bool inBox(vec2 p, vec4 b) { return p.x >= b.x && p.y >= b.y && p.x <= b.z && p.y <= b.w; }

  /* The blood tear (after js/blood.js drip(-452, 188, 18, 120) and the 9-unit drop it
     wells from, as the SVG tear was, with a thinner stem and a heavier bead so it reads as
     a drop without the SVG's shading): its tone, Eye with an Eye-hot sheen, or -1 off it.
     uTear.x is how far it has run (0..1.04 of its 110-unit run): the drop wells first,
     then runs down with the bead at its front, a thin flared stem behind it. uTear.y
     prints it, the dither dissolving it as it fades. Hard edged, over everything. */
  const vec2 TEAR = vec2(-452., 188.);
  const float T_RUN = 109.92, T_R = 12., T_HS = 4.2, T_PH = 4.65304;
  float tearAt(vec2 vb, float kpx, float th) {
    float L = T_RUN * uTear.x;
    if (uTear.y <= 0. || th >= uTear.y || vb.x < -472. || vb.x > -430. || vb.y < 176. || vb.y > TEAR.y + L + T_R + 2.) return -1.;
    float bead0 = min(1., uTear.x * 6.);                     // the drop wells before it runs
    float well = 9. * bead0 - length(vb - TEAR);
    float swell = min(1., T_R * 2.6 / max(L, 1.)), sway = min(8.1, L * .03);
    float t = clamp((vb.y - TEAR.y) / max(L, 1.), 0., 1.);
    float cx = TEAR.x + sin(T_PH + t * 2.6) * sway * t;
    float bead = pow(smoothstep(0., 1., (t - (1. - swell)) / swell), 1.7);
    float h = T_HS + (9. - T_HS) * exp(-t * L / 19.8) + (T_R - T_HS) * bead;
    float run = vb.y >= TEAR.y && vb.y <= TEAR.y + L ? h * bead0 - abs(vb.x - cx) : -1e4;
    vec2 bc = vec2(TEAR.x + sin(T_PH + 2.6) * sway, TEAR.y + L);
    float cap = T_R * bead0 - length(vb - bc);
    float d = max(well, max(run, cap));
    if (clamp(d * kpx + .5, 0., 1.) <= th) return -1.;
    // The sheen, lit from the upper left as #bloodSheen was: a hard sliver on the bead.
    vec2 q = vb - bc - vec2(-5., -2.);
    bool hot = length(vec2(q.x * 1.4, q.y * .45)) < 3. * bead0 && cap > 1.5;
    return hot ? 3. : 2.;
  }

  void main() {
    vec2 sh = vec2(0.);
    if (uOpen.x > 0.) {
      sh = sheet(vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uPx);
      if (uOpen.y >= 1. && sh.y > 0.) { o = vec4(mix(VOID, uEyeS, sh.x), 1.); return; }
    }
    float past = exp(2.8 * uOpen.y * uOpen.y);   // the lids grow past the screen's edges
    // The end of the dive: the camera is inside the pupil.
    if (uDive >= .999) { o = vec4(VOID, 1.); return; }
    vec2 css = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uPx;   // CSS px, y down
    vec2 vs = (css - uCenter) / uEyeW * 1000. + vec2(0., 10.);   // the screen in viewBox units
    // Everything on the lid plane (the lids, their marks, the tear) is read in the lid table's
    // own units, where the dive camera has zoomed it (at rest vb = vs).
    vec2 vb = uLidO + (vec2(0., 10.) + (vs - vec2(0., 10.)) / past) * uInvZ;
    float kpx = uEyeW / 1000. * uPx.y / uInvZ * past;         // backing px per viewBox unit
    float th = dith();                                        // every edge is dithered over its one pixel
    float hair = 1000. / uEyeW * uInvZ / past;                       // one CSS px, viewBox units
    // Inside an edge by d viewBox units: printed when its pixel coverage passes the threshold.
    #define COV(d) clamp((d) * kpx + .5, 0., 1.)
    #define INK(d) (COV(d) > th)

    float k = tearAt(vb, kpx, th);                            // the tear lies over everything
    if (k >= 0.) { o = vec4(tone(k, uEyeS), 1.); return; }

    /* The lids, from the lid table (128 columns over x = -500..500): each margin is the
       center of a brush ribbon (Eye), measured square to the curve (the vertical distance
       times the cosine of the slope, from neighboring columns). Inside the opening a Void
       margin runs under each ribbon; the ball shows only between the margins. The wet line
       is one CSS px of Eye-hot in the lower margin. */
    bool inside = false, ball = false; float lid = 0., wet = 0.;
    // The caruncle and the wet line dissolve as the lid shuts (the shut upper lid does not
    // reach the inner corner, so it cannot cover them), as the SVG caruncle's opacity did.
    float shutFade = min(1., uMark[0].w * 3.);
    // The caruncle goes sooner (gone by a drowsy .45): the printed corner closes into a wedge
    // as the lid drops (EyeKit.lidRows), and a caruncle left standing would cut across it.
    float carFade = clamp((uMark[0].w - .45) / .3, 0., 1.);
    float eT = 0., eB = 0.;
    if (abs(vb.x) <= 500.) {
      float fx = (vb.x + 500.) / 1000. * 127.;
      int i0 = int(floor(fx)), i1 = min(i0 + 1, 127);
      float f = fract(fx);
      vec4 a = uLid[i0], b = uLid[i1], L = mix(a, b, f);
      L.zw *= uLidS;
      // Slopes at both columns by central difference, skipping a neighbor no lid crosses.
      vec4 am = uLid[max(i0 - 1, 0)], bp = uLid[min(i1 + 1, 127)];
      const float CW = 1000. / 127.;
      vec2 s0 = am.x < 399. ? (b.xy - am.xy) / (2. * CW) : (b.xy - a.xy) / CW;
      vec2 s1 = bp.x < 399. ? (bp.xy - a.xy) / (2. * CW) : (b.xy - a.xy) / CW;
      vec2 sl = mix(s0, s1, f);
      float dT = (vb.y - L.x) * inversesqrt(1. + sl.x * sl.x);   // below the upper margin
      float dB = (L.y - vb.y) * inversesqrt(1. + sl.y * sl.y);   // above the lower margin
      // (A zero width draws nothing: no hairline where the table jumps to a column no lid crosses.)
      // Every ribbon tapers to a hairline of one CSS px, never thinner, so a phone's small
      // eye keeps its corners instead of dissolving them into the dither.
      if (L.z > 0.) lid = COV(max(L.z, hair) * .5 - abs(dT));
      if (L.w > 0.) lid = max(lid, COV(max(L.w, hair) * .5 - abs(dB)));
      inside = INK(min(dT, dB));
      eT = dT - L.z * .5 - MARGIN * uLidS; eB = dB - L.w * .5 - MARGIN * uLidS;
      ball = inside && INK(min(eT, eB));
      // The wet line: a 1 CSS px run WET_IN units in from the lower ribbon, between its
      // ends dissolving into the dither (the SVG waterline's taper).
      float u = (vb.x - uWet.x) / (uWet.y - uWet.x), wd = (dB - L.w * .5 - WET_IN * uLidS) * kpx;
      if (inside && L.w > 0. && u > 0. && u < 1.) wet = clamp(min(wd, uPx.y - wd) + .5, 0., 1.) * clamp(sin(u * 3.14159) * 1.8 * shutFade, 0., 1.);
    }
    if (lid < 1. && inBox(vb, uTailBox)) lid = max(lid, COV(polyIn(vb, 0, 14, hair, uLidS)));
    // The caruncle closes the inner corner inside the opening, so the closing lid covers it.
    if (lid < 1. && inside && carFade > 0. && inBox(vb, uCarBox)) lid = max(lid, COV(polyIn(vb, 14, 23, hair, uLidS)) * carFade);
    vec3 c;
    if (lid >= 1.) { o = vec4(uEyeS, 1.); return; }
    if (inside && sh.y > 0. && min(eT, eB) > 0.) {
      bool row = mod(floor(uRes.y - gl_FragCoord.y), uScan.x) < uScan.y, under = eT < OCC;
      vec3 red = mix(tone(row && under ? 0. : row || under ? 1. : 2., uEyeS), uEyeS, uOpen.x);
      c = mix(VOID, red, sh.x);
    }
    else if (ball) { vec4 e = eyeAt(vs, eT, eB); c = e.a > 0. ? e.rgb : VOID; }
    else if (inside) c = VOID;
    else c = texelFetch(uSkyTex, ivec2(floor(gl_FragCoord.xy / uCell)), 0).rgb;
    o = vec4(mix(mix(c, tone(3., uEyeS), wet), uEyeS, lid), 1.);
  }`;

  /* The Vortex World behind the eye, in its own pass: one texel per dither cell (uCell
     backing px), so the cloud is worked out once per cell rather than once per backing
     pixel (the main pass reads it back with texelFetch where nothing else prints). A field
     of dark cloud wound into five spiral arms (one per section on the seal) that turns with
     the iris. It is printed in two faint tones of the eye over Void (SKY1, SKY2 of the eye)
     and held near the eye: it dies out by SKY_R (in uSkyR units, .2 eye-widths each, so 3.75
     is .75 eye-widths from the center, the vortex 1.5 eye-widths across, squashed like the
     seal), with pure Void beyond, and it is Void under the eye (r < .6): both are settled
     before any noise is worked out. Its tones are flat printed shapes: the dither breaks up
     only a narrow band (SKY_DW of a step) at each edge, never a soft ramp. Noise is plain
     value noise written here. Units: half CSS px (the 2 CSS px cell), y up. */
  const SKY_FS = `#version 300 es
  precision highp float;
  uniform vec2 uPx;             // backing px per CSS px (x, y)
  uniform float uCell;          // backing px per texel (the dither cell)
  uniform vec2 uSkyC;           // eye center
  uniform float uSkyR;          // iris-ish radius
  uniform float uSkyT, uSkySpin, uSky, uFlash;
  uniform float uSkyZ, uSkyS;   // the dive: the vortex's zoom and how far its arms straighten into streaks
  uniform vec3 uEyeS;
  out vec4 o;
  const vec3 VOID = vec3(5., 4., 5.) / 255.;
  const float SKY1 = .07, SKY2 = .15, SKY_R = 3.75, SKY_DW = .35;
  const float BAYER[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
  float hsh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hsh(i), hsh(i + vec2(1, 0)), f.x), mix(hsh(i + vec2(0, 1)), hsh(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float s = 0., a = .5;
    for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; }
    return s;
  }
  void main() {
    o = vec4(VOID, 1.);
    if (uSky <= 0.) return;
    vec2 cell = floor(gl_FragCoord.xy);                   // this texel's dither cell
    vec2 p = (cell + .5) * uCell / uPx * .5;              // its center, half CSS px, y up
    vec2 d = (p - uSkyC) / (uSkyR * uSkyZ);
    d.y /= .78;                                           // the same squash as the seal and the dust
    float r = length(d);
    if (r >= SKY_R || r <= .6) return;                    // pure Void beyond the vortex, and under the eye
    float a = atan(d.y, d.x), lr = log(r);
    // On the dive the arms unwind into spokes and stretch along them: the room streaks
    // toward the pupil (uSkyS 0 at rest). No blur: the same flat tones, drawn longer.
    float st = 1. - uSkyS;
    float wind = a + 1.55 * lr * st - uSkySpin;           // log-spiral: arms wind into the iris
    // The angle goes onto a circle in noise space, so there is no seam at +-PI.
    vec2 q = vec2(cos(wind), sin(wind)) * 1.9 + vec2(lr * 1.8 * (1. - .9 * uSkyS) - uSkyT * .035, -lr * 1.2 * st);
    vec2 w = vec2(fbm(q * 1.4 + uSkyT * .02), fbm(q * 1.4 + 3.7 - uSkyT * .015));
    float cloud = fbm(q + w * 1.3);
    // Five arms, one per section on the seal, broken up by the cloud.
    float arms = smoothstep(.2, .95, .5 + .5 * cos(5. * wind + (cloud - .5) * 2.4));
    float v = cloud * (.3 + .7 * arms);
    // Lit by the eye: strongest just outside the lids, gone by SKY_R.
    v *= smoothstep(SKY_R, 1.3, r) * smoothstep(.6, 1.15, r);
    v = clamp((v - .16) * 2.3, 0., 1.) * uSky;
    // Three levels, dithered only at their edges: Void, the faint tone, the less faint one.
    ivec2 c = ivec2(cell) & 3;
    float b = (BAYER[c.y * 4 + c.x] + .5) / 16.;
    // A thunder strike lights the vortex's cloud a tone up for its first frames (in place of
    // a wash over the room, which tinted the eye off the palette); Void stays Void, so the
    // arms flare and no disc appears.
    float k = clamp(floor(v * 5. + (b - .5) * SKY_DW), 0., 2.);
    if (k > .5) k = min(k + step(.55, uFlash), 2.);
    if (k > .5) o = vec4(mix(VOID, uEyeS, k < 1.5 ? SKY1 : SKY2), 1.);
  }`;

  let gl = null, prog = null, progSky = null, U = {}, US = {}, cv = null, tex = null, skyTex = null, skyFb = null, skyW = 0, skyH = 0;
  let skyT = null, skySpin = 0;   // the sky's clock and turn, held while calm
  /* The backing store: device px over backing px is always a whole number n (1 where it
     fits), so each backing px covers an n x n block of device px and the canvas, drawn
     pixelated, is never smoothed or beaten into moire. The scale is dpr / n for the smallest
     n that keeps it at most KMAX backing px a CSS px and the store within CAP (2560 x 1440
     at dpr 1 fits whole: 3.69 MP). So: dpr 1 -> 1; dpr 1.5 -> 1.5, or .75 on a 1440p screen;
     dpr 2 -> 2, or 1 past 1.85 MP of CSS px; dpr 3 -> 1.5. */
  const CAP = 9e6, KMAX = 2;   // next/: a 4K screen whole. The old 3.7e6 halved a 2765 x 1555 one
  /* next/: a phone (more than two device px a CSS px) is drawn at its own full sharpness, up to
     3 a CSS px. Halving it to 1.5 and letting the browser stretch that smeared every edge.
     `quality` gives a slow phone fewer pixels (site.js watches its frames). */
  let quality = 1;
  function backing(vw, vh) {
    const dpr = window.devicePixelRatio || 1;
    if (dpr > 2) return Math.min(dpr, 3) * quality;
    let n = 1;
    while (n < 8 && ((dpr / n) > KMAX + 1e-6 || vw * vh * (dpr / n) ** 2 > CAP)) n++;
    return dpr / n;
  }
  // The lid uniforms are uploaded only when their arrays change (cached by reference).
  let lidRef = null, lidWRef = null, lidWDef = null, markO = null;
  const lidBuf = new Float32Array(128 * 4);

  /* The tear's timing, as the old CSS animation (12s cycle, 3s delay, cubic-bezier(.5,0,.3,1)
     on each keyframe span): [growth, print]. It wells and runs down over the first 40%,
     stretches 4% more as it fades, holds until 75%, then dissolves by 100%. */
  const TEAR_DELAY = 3, TEAR_CYCLE = 12;
  function ease(x) {             // cubic-bezier(.5, 0, .3, 1)
    const bz = (a, b, u) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
    let lo = 0, hi = 1;
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (bz(0.5, 0.3, m) < x) lo = m; else hi = m; }
    return bz(0, 1, (lo + hi) / 2);
  }
  function tearAt(t, calm) {
    if (calm || !(t >= TEAR_DELAY)) return [0, 0];
    const p = ((t - TEAR_DELAY) % TEAR_CYCLE) / TEAR_CYCLE;
    const grow = p < 0.4 ? ease(p / 0.4) : 1 + 0.04 * ease((p - 0.4) / 0.6);
    return [grow, grow < 0.01 ? 0 : p < 0.75 ? 1 : 1 - ease((p - 0.75) / 0.25)];
  }
  /* The lid uniforms: the table and widths interleaved per column (top, bottom, upper
     width, lower width; a column no lid crosses gets no ribbon), and the tail and caruncle
     marks with their bounds, for the openness the table carries. */
  function lidUniforms(lids, lidW) {
    if (lids !== lidRef || lidW !== lidWRef) {
      for (let i = 0; i < 128; i++) {
        const t = lids[2 * i], b = lids[2 * i + 1], none = t >= 399 && b <= -399;
        lidBuf.set([t, b, none ? 0 : lidW[2 * i], none ? 0 : lidW[2 * i + 1]], i * 4);
      }
      gl.uniform4fv(U.uLid, lidBuf);
      lidRef = lids; lidWRef = lidW;
    }
    const o = lids.open ?? 1;
    if (o === markO) return;
    markO = o;
    const m = EyeKit.lidMarks(o), box = (a, b) => {
      const r = [Infinity, Infinity, -Infinity, -Infinity];
      for (let i = a; i < b; i++) {
        const x = m[i * 4], y = m[i * 4 + 1], w = m[i * 4 + 2] / 2 + 2;
        r[0] = Math.min(r[0], x - w); r[1] = Math.min(r[1], y - w); r[2] = Math.max(r[2], x + w); r[3] = Math.max(r[3], y + w);
      }
      return r;
    };
    gl.uniform4fv(U.uMark, m);
    gl.uniform4fv(U.uTailBox, box(0, EyeKit.MARK_TAIL));
    gl.uniform4fv(U.uCarBox, box(EyeKit.MARK_TAIL, EyeKit.MARK_TAIL + EyeKit.MARK_CAR));
    gl.uniform2fv(U.uWet, EyeKit.wetSpan);
  }

  function sh(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function link(fs) {
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }
  function setup(img) {
    progSky = link(SKY_FS);
    for (const k of ['uPx', 'uCell', 'uSkyC', 'uSkyR', 'uSkyT', 'uSkySpin', 'uSky', 'uFlash', 'uSkyZ', 'uSkyS', 'uEyeS']) US[k] = gl.getUniformLocation(progSky, k);
    prog = link(FS);
    gl.useProgram(prog);
    for (const k of ['uRes', 'uPx', 'uCell', 'uScan', 'uSkyTex', 'uCenter', 'uEyeW', 'uYaw', 'uPitch', 'uSpin', 'uBlur', 'uPupil', 'uKey', 'uFlash', 'uDive',
      'uCam', 'uLidO', 'uInvZ', 'uLidS', 'uEyeS', 'uLid', 'uMark', 'uTailBox', 'uCarBox', 'uWet', 'uTear', 'uIris', 'uView', 'uOpen', 'uRoll']) U[k] = gl.getUniformLocation(prog, k);
    lidRef = lidWRef = null; markO = null;          // a new program holds none of the lid uniforms
    gl.bindVertexArray(gl.createVertexArray());
    // The sky's target: one texel per dither cell, sized in draw().
    skyTex = gl.createTexture(); skyFb = gl.createFramebuffer(); skyW = skyH = 0;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, skyTex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.uniform1i(U.uSkyTex, 1);
    tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    // Until the iris decodes, a 1 x 1 placeholder (R 0: no iris body, so it prints Void): the
    // stage can print the shut lids while the texture is still on its way (setIris()).
    if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(U.uIris, 0);
  }

  /* The dive camera, all from one number, d = s.dive (0 rest, 1 inside the pupil; the caller
     eases it). The eye turns to face the camera over the first eighth; the camera dollies
     along the ray through the pupil, its zoom on the limbus plane Z = ZMAX^d (so the zoom
     reads as one steady push, the ease doing the falling); the pupil opens to swallow the
     iris; the spiral turns DIVE_TURN more. The lids, on the limbus plane, zoom with the ball
     (one camera, no seam) but are drawn Z^-LID_THIN thinner, so on screen they grow only as
     Z^.4 while they slide off the edges; the sky, further back, zooms as Z^.5 (parallax) and
     its arms straighten into streaks toward the pupil. At d = 1 the frame is Void. */
  const RO = [0, 10 / 444, 10], ZL = 1.1456439, ZI = 1.0956439, VBU = 444;
  const ZMAX = 14, DIVE_TURN = (120 * Math.PI) / 180, LID_THIN = 0.6, PUPIL_FILL = 0.8;
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function camera(s) {
    const d = Math.min(1, Math.max(0, s.dive || 0));
    const g = 1 - sstep(0, 0.12, d);
    const yaw = s.yaw * g, pitch = s.pitch * g;
    const Z = Math.pow(ZMAX, d);
    // The pupil's center (eye-local (0, 0, ZI)) turned by the gaze, then the camera on the
    // line from RO through it, where the limbus plane is zoomed Z times.
    const P = [ZI * Math.cos(pitch) * Math.sin(yaw), -ZI * Math.sin(pitch), ZI * Math.cos(pitch) * Math.cos(yaw)];
    const cz = ZL + (RO[2] - ZL) / Z, f = (RO[2] - cz) / (RO[2] - P[2]);
    const C = [RO[0] + (P[0] - RO[0]) * f, RO[1] + (P[1] - RO[1]) * f, cz];
    return {
      d, yaw, pitch, Z, C,
      lidO: [VBU * C[0], 10 - VBU * C[1]],
      // The pupil and the extra turn are front-loaded (sqrt d): the camera's curve is slow to
      // leave rest, and the eye must answer the press on its first frames.
      spin: DIVE_TURN * Math.sqrt(d),
      pupil: s.pupil + (PUPIL_FILL - s.pupil) * Math.sqrt(d),
    };
  }
  let cam = camera({ dive: 0, yaw: 0, pitch: 0, pupil: 0 }), camSpin = 0, last = { cx: 0, cy: 0, eyeW: 1 };
  let iris = null;   // the iris image (null: the placeholder until setIris())
  /* A graphics card that is not there: with hardware acceleration off, browsers either refuse
     WebGL2 or run this shader on the processor at a few frames a second. Asked on a spare canvas,
     because one that has held WebGL can never hold the plain eye (js/eye2d.js). */
  function hasCard() {
    try {
      const g = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }); if (!g) return false;
      const e = g.getExtension('WEBGL_debug_renderer_info'), name = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER));
      g.getExtension('WEBGL_lose_context')?.loseContext(); return !/swiftshader|llvmpipe|softpipe|basic render|software/i.test(name);
    } catch { return false; }
  }

  window.Eye3D = {
    ok: false, plain: false,
    /* Hands the picture to the plain eye, on a fresh canvas in the same place. */
    toPlain() {
      if (this.plain) return true; this.ok = false; const c = cv.cloneNode(); cv.replaceWith(c); cv = c;
      return (this.plain = Eye2D.init(cv));
    },
    get quality() { return quality; }, set quality(q) { quality = q; },
    tear: [0, 0],   // the tear as last drawn: [how far it has run (0..1.04), its print (0 = none)]
    TEAR_BOX: [-472, 176, -430, 188 + 109.92 * 1.04 + 12 + 2],   // the tear's bounds when fully run, viewBox
    /* The one mapping from the lid table's viewBox units to CSS px, as last drawn (the dive
       camera's zoom included): what the shader prints at lid-table point (x, y) lies at
       toCss(x, y). unit() is CSS px per lid-table unit there. */
    toCss(x, y) {
      const k = (last.eyeW / 1000) * cam.Z;
      return [last.cx + (x - cam.lidO[0]) * k, last.cy + ((y - cam.lidO[1]) * cam.Z - 10) * (last.eyeW / 1000)];
    },
    unit() { return (last.eyeW / 1000) * cam.Z; },
    dive() { return cam.d; },
    pose() { return { dive: cam.d, turn: cam.spin, pupil: cam.pupil }; },
    init(canvas, img) {
      cv = canvas; iris = img || null;
      if (!hasCard()) return this.toPlain();
      try {
        gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
        if (!gl) return this.toPlain();
        setup(iris);
        cv.addEventListener('webglcontextlost', () => this.toPlain());
        this.ok = true;
      } catch (err) { console.warn('eye3d off:', err.message); return this.toPlain(); }
      return this.ok;
    },
    /* The iris texture, once decoded, when init() ran without it. */
    setIris(img) {
      iris = img;
      if (!this.ok) return;      // a lost context: setup() uploads it when the context is back
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    draw(s) {
      if (this.plain) return Eye2D.draw(s);
      if (!this.ok) return;
      const k = backing(s.vw, s.vh);
      const w = Math.max(1, Math.round(s.vw * k)), h = Math.max(1, Math.round(s.vh * k));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      // The dither cell (2 CSS px) and the scanlines (one row in three) in whole backing px.
      /* next/: the print shrinks with a small screen, where the same 2px dots and 3px rows were
         four times as coarse beside the eye as they are on a monitor. */
      const fine = Math.min(1, Math.max(0.5, Math.min(s.vw, s.vh * 1.3) / 1000));
      const cell = Math.max(1, Math.round(2 * k * fine)), dark = Math.max(1, Math.round(k * fine));
      cam = camera(s);
      gl.useProgram(prog); gl.uniform3f(U.uView, ...s.view); gl.uniform4f(U.uOpen, ...(s.open || [0, 0, 1, 1])); gl.uniform4f(U.uRoll, ...(s.roll || [0, 0, 6, 1e5]));
      // The sky first, into its texture (one texel per cell); then the print, which reads it.
      const sw = Math.ceil(w / cell), shh = Math.ceil(h / cell);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, skyTex);
      gl.bindFramebuffer(gl.FRAMEBUFFER, skyFb);
      if (sw !== skyW || shh !== skyH) {
        skyW = sw; skyH = shh;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, sw, shh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, skyTex, 0);
      }
      gl.viewport(0, 0, sw, shh);
      gl.useProgram(progSky);
      // The sky turns with the iris at a sixth of its speed (so a hard spin drags the
      // whole room). In calm its clock and turn hold, so it stands still while the
      // eye keeps drawing. Its units are half CSS px (the 2 CSS px dither cell), y up.
      if (!s.calm || skyT === null) { skyT = s.t || 0; skySpin = s.spin / 6; }
      gl.uniform2f(US.uPx, w / s.vw, h / s.vh);
      gl.uniform1f(US.uCell, cell);
      gl.uniform2f(US.uSkyC, s.cx * 0.5, (s.vh - s.cy) * 0.5);
      gl.uniform1f(US.uSkyR, Math.max(8, s.eyeW * 0.2 * 0.5));
      gl.uniform1f(US.uSkyT, skyT); gl.uniform1f(US.uSkySpin, skySpin);
      gl.uniform1f(US.uSky, cam.d >= 0.999 ? 0 : (s.sky ?? 1));
      gl.uniform1f(US.uFlash, s.flash || 0);
      gl.uniform1f(US.uSkyZ, Math.sqrt(cam.Z));
      gl.uniform1f(US.uSkyS, sstep(0, 0.5, cam.d));
      gl.uniform3f(US.uEyeS, s.eye[0] / 255, s.eye[1] / 255, s.eye[2] / 255);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(prog);
      gl.viewport(0, 0, w, h);
      gl.uniform2f(U.uRes, w, h);
      gl.uniform2f(U.uPx, w / s.vw, h / s.vh);
      gl.uniform1f(U.uCell, cell);
      gl.uniform2f(U.uScan, 3 * dark, dark);
      gl.uniform2f(U.uCenter, s.cx, s.cy);
      gl.uniform1f(U.uEyeW, s.eyeW);
      last = { cx: s.cx, cy: s.cy, eyeW: s.eyeW };
      // The dive's extra turn blurs like any turn: half of this frame's step (the shutter).
      const turn = Math.abs(cam.spin - camSpin) / 2;
      camSpin = cam.spin;
      gl.uniform1f(U.uYaw, cam.yaw); gl.uniform1f(U.uPitch, cam.pitch);
      gl.uniform1f(U.uSpin, s.spin + cam.spin); gl.uniform1f(U.uBlur, Math.min(0.5, (s.blur || 0) + turn));
      gl.uniform1f(U.uPupil, cam.pupil); gl.uniform1f(U.uKey, s.key ?? 1);
      gl.uniform1f(U.uFlash, s.flash || 0);
      gl.uniform1f(U.uDive, cam.d);
      gl.uniform3f(U.uCam, cam.C[0], cam.C[1], cam.C[2]);
      gl.uniform2f(U.uLidO, cam.lidO[0], cam.lidO[1]);
      gl.uniform1f(U.uInvZ, 1 / cam.Z);
      gl.uniform1f(U.uLidS, Math.pow(cam.Z, -LID_THIN));
      gl.uniform3f(U.uEyeS, s.eye[0] / 255, s.eye[1] / 255, s.eye[2] / 255);
      lidUniforms(s.lids, s.lidW || (lidWDef ||= EyeKit.lidWidths(128)));
      this.tear = tearAt(s.t || 0, !!s.calm);
      gl.uniform2fv(U.uTear, this.tear);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
})();
