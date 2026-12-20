import { courtFloor } from './shopPlan.js'

// Share wheel contact, bonnet and roof stations between the mesh and Walk.
// u is measured before shortening the hatchback and 4x4.
export function carPlan(x, z, angle, type, H) {
  const hatch = type === 'hatch',
    offroad = type === 'offroad'
  const wagon = type === 'wagon',
    crossover = type === 'suv'
  const suv = type !== 'car',
    van = type === 'van',
    short = type === '4x4'
  const width = hatch ? 0.874 : short ? 0.833 : van ? 0.885 : 0.895
  const roof = wagon
    ? 1.532
    : offroad
      ? 1.935
      : hatch
        ? 1.467
        : van
          ? 1.863
          : short
            ? 1.67
            : suv
              ? 1.703
              : 1.464
  const wheel = hatch ? 1.369 : short ? 1.196 : 1.324,
    r = hatch ? 0.301 : short ? 0.357 : wagon ? 0.309 : suv ? 0.344 : 0.309
  const cosine = Math.cos(angle), sine = Math.sin(angle)
  function ground(u, v) {
    const X = x + cosine * u - sine * v, Z = z + sine * u + cosine * v
    return courtFloor(X, Z, H(X, Z) + 0.066)
  }
  const a = ground(-wheel, -0.781),
    b = ground(-wheel, 0.781),
    c = ground(wheel, -0.781),
    d = ground(wheel, 0.781)
  const grade = (c + d - a - b) / (4 * wheel),
    cross = (b + d - a - c) / 3.124
  const base = (a + b + c + d) / 4
  const plane = (u, v) => base + grade * u + cross * v
  const stretch = hatch ? 0.824 : short ? 0.902 : 1
  const sill = hatch ? 0.146 : wagon ? 0.184 : suv ? 0.253 : 0.187,
    deck = hatch ? 0.912 : short ? 0.965 : van ? 1.035 : wagon ? 0.931 : suv ? 1.042 : 0.926
  const back = hatch ? -2.049 : van || offroad ? -2.096 : short ? -2.04 : suv ? -1.994 : -1.719
  const crown = hatch ? -1.511 : van || offroad ? -1.924 : short ? -1.51 : suv ? -1.586 : -0.983
  const front = hatch ? 0.226 : van || short ? 0.547 : 0.322,
    hood = hatch ? 1.152 : van || short ? 1.089 : 1.197
  function top(X, Z) {
    const u = ((X - x) * cosine + (Z - z) * sine) / stretch
    const v = (Z - z) * cosine - (X - x) * sine
    const rise = Math.max(0, Math.min(1, (u - back) / (crown - back), (hood - u) / (hood - front)))
    const nose = Math.max(0, u - 1.22)
    const bonnet = deck - (hatch ? 0.23 : 0.173) * nose ** 1.8
    return plane(u, v) + bonnet + rise * (roof - bonnet)
  }
  return {
    hatch, offroad, wagon, crossover, suv, van, short, width, roof, wheel, r, sill, deck,
    back, crown, front, hood, stretch, plane, top,
  }
}
