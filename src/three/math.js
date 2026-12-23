// Petites fonctions partagées par les poses. Les quaternions sont des tableaux [x, y, z, w] : les
// poses se calculent et se testent sans three.

export const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));
export const lerp = (a, b, t) => a + (b - a) * t;
// Part du chemin entre a et b, de 0 à 1.
export const ramp = (x, a, b) => clamp((x - a) / (b - a));
export const smooth = (x, a = 0, b = 1) => {
  const t = ramp(x, a, b);
  return t * t * (3 - 2 * t);
};
export const easeIn = (t) => t * t * t;
export const easeOut = (t) => 1 - (1 - t) ** 3;
// Bosse : 0, puis 1 au milieu, puis 0.
export const bump = (x, a, b) => Math.sin(Math.PI * ramp(x, a, b));

// L'axe peut avoir n'importe quelle longueur.
export const axisAngle = (x, y, z, angle) => {
  const s = Math.sin(angle / 2) / Math.hypot(x, y, z);
  return [x * s, y * s, z * s, Math.cos(angle / 2)];
};

// Rotation b, puis rotation a.
export const multiply = ([ax, ay, az, aw], [bx, by, bz, bw]) => [
  aw * bx + ax * bw + ay * bz - az * by,
  aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw,
  aw * bw - ax * bx - ay * by - az * bz,
];

const normalize = (q) => {
  const length = Math.hypot(...q) || 1;
  return q.map((value) => value / length);
};

// Rotation intermédiaire, par le plus court chemin.
export function slerp(a, b, t) {
  let dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const sign = dot < 0 ? -1 : 1;
  dot *= sign;
  if (dot > 0.9995) return normalize(a.map((value, i) => lerp(value, b[i] * sign, t)));
  const angle = Math.acos(clamp(dot, -1, 1));
  const wa = Math.sin((1 - t) * angle) / Math.sin(angle);
  const wb = (Math.sin(t * angle) / Math.sin(angle)) * sign;
  return a.map((value, i) => value * wa + b[i] * wb);
}

// Ballon qui roule sans glisser le long d'une ligne [x, z] : position et rotation calculées une
// fois en `steps` étapes, puis lues à n'importe quel point du trajet (0 à 1).
export function rollingPath(point, { radius = 1, steps = 240, start = [0, 0, 0, 1] } = {}) {
  const spots = [{ x: point(0)[0], z: point(0)[1], q: start }];
  for (let i = 1; i <= steps; i += 1) {
    const [x, z] = point(i / steps);
    const last = spots[i - 1];
    const dx = x - last.x;
    const dz = z - last.z;
    const length = Math.hypot(dx, dz);
    const q = length > 1e-6 ? multiply(axisAngle(dz / length, 0, -dx / length, length / radius), last.q) : last.q;
    spots.push({ x, z, q: normalize(q) });
  }
  return (s) => {
    const at = clamp(s) * steps;
    const i = Math.min(steps - 1, Math.floor(at));
    const t = at - i;
    const a = spots[i];
    const b = spots[i + 1];
    return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), q: slerp(a.q, b.q, t) };
  };
}
