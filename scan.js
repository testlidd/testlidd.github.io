// The hero picture: a small simulated lidar. Rays leave a sensor, hit people
// built from capsules, and every hit is drawn as a dot.
{
  const cv = document.getElementById('scan'), g = cv.getContext('2d');
  const INK = '#121212', HOT = '#ff4b1f';
  const rnd = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296))(7);

  // One person: capsules [ax,ay,az, bx,by,bz, radius] in metres, facing +z.
  const person = (stride, arm, bend) => {
    const c = [], add = (a, b, r) => c.push([...a, ...b, r]);
    add([0, 1.67, .01], [0, 1.6, .03], .095);
    add([0, 1.5, 0], [0, 1.44, 0], .055);
    add([-.15, 1.4, 0], [.15, 1.4, 0], .075);
    add([-.085, 1.33, 0], [-.07, 1.02, 0], .105);
    add([.085, 1.33, 0], [.07, 1.02, 0], .105);
    add([-.075, .94, 0], [.075, .94, 0], .105);
    for (const s of [-1, 1]) {
      const k = s * stride, x = s * .095;
      add([x, .9, 0], [x * 1.05, .49, k * .5 + .03], .078);
      add([x * 1.05, .49, k * .5 + .03], [x, .09, k], .054);
      add([x, .05, k - .03], [x * 1.25, .04, k + .15], .042);
      const e = [s * .27, 1.12, -k * arm * .5 - .02];
      add([s * .205, 1.39, 0], e, .05);
      const h = bend && s === bend ? [s * .13, 1.2, .25] : [s * .27, .86, -k * arm + .07];
      add(e, h, .04);
      add(h, [h[0], h[1] - (bend === s ? -.04 : .07), h[2] + .02], .038);
    }
    return c;
  };

  // x, z, turn, stride, bend, height
  const crowd = [
    [1.75, 5.1, 2.75, .16, 1, 1],
    [-2.9, 7.6, .5, .24, 0, .97], [-1.75, 9.6, 3.5, .2, 0, 1.04], [-.45, 7.9, 2.2, .1, -1, .94],
    [.55, 10.4, -1.2, .26, 0, 1.02], [3.35, 8.2, -2.3, .22, 0, 1.0], [4.55, 11, 1.4, .25, 0, .98],
    [-4.7, 11.4, 1.7, .22, 0, 1.0], [2.35, 12.6, 3, .08, 1, .96], [-3.3, 14, 0, .2, 0, 1.02],
    [6.6, 9.4, -1.3, .24, 0, 1.03], [-6.3, 8.7, 1.1, .25, 0, .98], [-.9, 14.6, .4, .18, 0, 1], [5.9, 14.4, 2.9, .1, 0, 1],
    [-7.6, 13, 2, .2, 0, 1], [8.4, 13.2, -1, .2, 0, 1],
  ].map(([x, z, turn, stride, bend, h], i) => {
    const c = Math.cos(turn), s = Math.sin(turn);
    const at = (a, b, d) => [x + (a * c + d * s) * h, b * h, z + (d * c - a * s) * h];
    return { x, z, h, hot: !i, turn, pts: [], at, caps: person(stride, .95, bend).map(q => [...at(q[0], q[1], q[2]), ...at(q[3], q[4], q[5]), q[6] * h]) };
  });

  const hit = (o, d, q) => { // ray against capsule, nearest distance or Infinity
    const bx = q[3] - q[0], by = q[4] - q[1], bz = q[5] - q[2], ox = o[0] - q[0], oy = o[1] - q[1], oz = o[2] - q[2], r = q[6];
    const bb = bx * bx + by * by + bz * bz, bd = bx * d[0] + by * d[1] + bz * d[2], bo = bx * ox + by * oy + bz * oz;
    const od = d[0] * ox + d[1] * oy + d[2] * oz, oo = ox * ox + oy * oy + oz * oz;
    const a = bb - bd * bd, b = bb * od - bo * bd, c = bb * oo - bo * bo - r * r * bb, h = b * b - a * c;
    if (h < 0) return Infinity;
    const t = (-b - Math.sqrt(h)) / a, y = bo + t * bd;
    if (y > 0 && y < bb) return t;
    const e = y <= 0 ? [ox, oy, oz] : [ox - bx, oy - by, oz - bz];
    const b2 = d[0] * e[0] + d[1] * e[1] + d[2] * e[2], h2 = b2 * b2 - (e[0] ** 2 + e[1] ** 2 + e[2] ** 2 - r * r);
    return h2 > 0 ? -b2 - Math.sqrt(h2) : Infinity;
  };

  const S = [.25, 1.62, .2], ground = [];
  const cast = fine => {
    const dAz = fine ? .0016 : .0024, dEl = fine ? .0042 : .0052;
    for (let az = -.95; az < .95; az += dAz) {
      const sa = Math.sin(az), ca = Math.cos(az), near = crowd.filter(p => {
        const x = p.x - S[0], z = p.z - S[2];
        return Math.abs(x * ca - z * sa) < .62 && x * sa + z * ca > 0;
      });
      let n = 0;
      for (let el = -.62; el < .06; el += dEl) {
        n++;
        const ce = Math.cos(el), d = [sa * ce, Math.sin(el), ca * ce];
        let t = el < 0 ? -S[1] / d[1] : Infinity, who = null;
        for (const p of near) for (const q of p.caps) { const u = hit(S, d, q); if (u > 0 && u < t) { t = u; who = p; } }
        if (t > 26) continue;
        t += (rnd() - .5) * .012;
        const P = [S[0] + d[0] * t, Math.max(0, S[1] + d[1] * t), S[2] + d[2] * t, (az + .95) / 1.9];
        if (who) who.pts.push(P);
        else if (n % 4 === 0 && rnd() < .62) ground.push(P);
      }
    }
  };

  let W, H, f, hy, cx, cam = [0, 1.22, 0], dpr;
  const px = (x, y, z) => { const k = f / (z - cam[2]); return [cx + (x - cam[0]) * k, hy - (y - cam[1]) * k, k]; };
  const wide = () => innerWidth > 820;

  const frame = (sweep, lean) => {
    const big = wide();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    cam[0] = (big ? 0 : 1.05) + lean;
    const dot = (P, size, base) => {
      if (P[2] < .9) return;
      const [x, y, k] = px(P[0], P[1], P[2]);
      if (x < -2 || x > W + 2 || y > H + 2) return;
      const lead = sweep - P[3];
      g.globalAlpha = lead < 0 ? base * .13 : base;
      const s = size * (lead > 0 && lead < .03 ? 1.8 : 1);
      g.fillRect(x, y, s, s);
    };
    g.fillStyle = INK;
    for (const P of ground) dot(P, 1.15, Math.max(.12, Math.min(.62, 3.6 / P[2])));
    for (const p of [...crowd].sort((a, b) => b.z - a.z)) {
      // paper-coloured body first, so nearer people hide the ones behind
      g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineCap = 'round';
      for (const q of p.caps) {
        const a = px(q[0], q[1], q[2]), b = px(q[3], q[4], q[5]);
        g.lineWidth = q[6] * 2 * a[2]; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1] + .01); g.stroke();
      }
      g.fillStyle = p.hot ? HOT : INK;
      const base = p.hot ? 1 : Math.max(.34, Math.min(1, 7.2 / p.z)), size = p.hot ? (big ? 2 : 1.7) : 1.35;
      for (const P of p.pts) dot(P, size, base);
      if (p.hot) box(p, sweep);
    }
    g.globalAlpha = 1;
  };

  const box = (p, sweep) => { // the wireframe an annotator would draw
    g.globalAlpha = sweep > .75 ? 1 : .15;
    const v = [];
    for (const y of [0, 1.84]) for (const [a, d] of [[-.42, -.4], [.42, -.4], [.42, .4], [-.42, .4]]) v.push(px(...p.at(a, y, d)));
    g.strokeStyle = INK; g.lineWidth = 1.5; g.lineCap = 'butt'; g.beginPath();
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) { g.moveTo(v[a][0], v[a][1]); g.lineTo(v[b][0], v[b][1]); }
    g.stroke();
    const L = Math.min(...v.map(q => q[0])), T = Math.min(...v.map(q => q[1]));
    g.font = '600 15px Archivo, Arial, sans-serif';
    const text = 'Structural biologist', w = g.measureText(text).width + 20;
    const x = Math.min(L, W - w - 8);
    g.fillStyle = INK; g.fillRect(x, T - 36, w, 28);
    g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(text, x + 10, T - 21.5);
  };

  const size = () => {
    const r = cv.getBoundingClientRect();
    W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    f = wide() ? Math.max(H * 1.42, W * .74) : H * 1.72;
    hy = H * (wide() ? .57 : .5); cx = W / 2;
  };

  cast(wide());
  let sweep = 0, lean = 0, aim = 0, run = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const tick = () => {
    run = 0;
    if (sweep < 1.05) sweep += .013;
    lean += (aim - lean) * .08;
    frame(sweep, lean);
    if (sweep < 1.05 || Math.abs(aim - lean) > .004) go();
  };
  const go = () => { if (!run) run = requestAnimationFrame(tick); };
  const start = () => { size(); if (still.matches || document.hidden) { sweep = 1.1; frame(sweep, 0); } else { frame(sweep, lean); go(); } };
  start();
  document.fonts?.ready.then(() => frame(sweep, lean));
  const watch = new ResizeObserver(() => { const r = cv.getBoundingClientRect(); if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) { size(); frame(sweep, lean); } });
  watch.observe(cv);
  if (matchMedia('(hover: hover)').matches) cv.parentElement.addEventListener('pointermove', e => { if (still.matches) return; aim = (e.clientX / innerWidth - .5) * .5; go(); });
}
