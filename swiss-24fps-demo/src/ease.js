// Precise easing curves for Swiss Motion Graphics:
// strictly cubic-bezier(0.7, 0, 0.2, 1) snaps + linear for the Exception and wipe lines.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));

export function cubicBezier(x1, y1, x2, y2) {
  const bx = (u) => 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u;
  const by = (u) => 3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u;
  return (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let u = t;
    for (let i = 0; i < 28; i++) {
      const x = bx(u);
      if (Math.abs(x - t) < 1e-6) break;
      if (x < t) lo = u;
      else hi = u;
      u = (lo + hi) * 0.5;
    }
    return by(u);
  };
}

export const E = cubicBezier(0.7, 0.0, 0.2, 1.0);

export const snap = (t, tArrive, dur = 0.23) => E(seg(t, tArrive - dur, tArrive));
export const lin = (t, a, b) => seg(t, a, b);

export function steps(t, a, b, n) {
  const p = seg(t, a, b) * n;
  const i = Math.floor(p);
  if (i >= n) return 1;
  return (i + E(p - i)) / n;
}

export function track(keys) {
  return (t) => {
    let v = keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1, d = 0.23] = keys[i];
      if (t < t1 - d) break;
      const p = snap(t, t1, d);
      v = Array.isArray(v1) ? v1.map((x, j) => lerp(v[j], x, p)) : lerp(v, v1, p);
      if (p < 1) break;
    }
    return v;
  };
}
