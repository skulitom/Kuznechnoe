import { passengerTrains } from './passengerTrains.js'
import { panels, photoPlane } from './projection.js'
import { bearing, blueW, blueTurn, cabStart, cars, carLength, datum, railPoint, serviceWagons } from './stationPlan.js'

// ET2ML-078. The two ends use the same view of the cab from Никич,
// CC BY-SA 3.0. Crop tightly to the metalwork and windows, excluding
// the platform and passengers. The underframe and lights have real depth.
export function rollingStock(ctx) {
  const { scene, assets, solid, frame, rod } = ctx

  const face = panels(scene, assets.train)
  const enamel = 0x234871,
    dark = 0x24292a,
    shadow = 0x172025,
    silver = 0x849397,
    rust = 0x483e36
  function truck({ local, box }, x) {
    box(x, 0.92, 0, 3.53, 0.54, 2.43, dark)
    for (const j of [-1, 1]) {
      const p = x + j * 1.18
      rod(local(p, 0.74, -1.21), local(p, 0.74, 1.21), 0.18, shadow)
      for (const side of [-1, 1]) {
        rod(local(p, 0.758, 0.66 * side), local(p, 0.758, 0.862 * side), 0.474, 0x544b42)
        rod(local(p, 0.758, 0.861 * side), local(p, 0.758, 0.889 * side), 0.405, 0x211f1f)
        box(p, 0.751, 1.238 * side, 0.52, 0.38, 0.284, rust)
        rod(local(p, 0.763, 1.36 * side), local(p, 0.763, 1.458 * side), 0.147, dark)
        box(x, 0.79, 1.146 * side, 2.4, 0.29, 0.17, 0x353431)
      }
    }
  }
  function cab(u, w, sign) {
    const [x, z] = railPoint(u, w)
    const { box, local } = frame(x, datum, z, bearing + (sign > 0 ? 0 : Math.PI))
    box(0.93, 2.715, 0, 1.51, 2.6, 3.31, enamel)
    const bow = (t) => 0.048 + 0.106 * (2 * t - 1) ** 4
    face.add(
      (s, t) => local(bow(s), 3.99 - 2.56 * t, (s - 0.5) * 3.32),
      photoPlane([467, 282], [609, 282], [611, 406], [469, 406]),
      20,
      6,
    )
    face.add(
      (s, t) =>
        local(
          0.08 + 0.11 * (2 * s - 1) ** 4,
          4.47 - 0.386 * (2 * s - 1) ** 2 - t * (0.501 - 0.386 * (2 * s - 1) ** 2),
          3.32 * (s - 0.5),
        ),
      (s, t) => [469 + 139 * s, 261 + 17 * (2 * s - 1) ** 2 + (22 - 17 * (2 * s - 1) ** 2) * t],
      16,
      2,
    )
    // The projecting headlamp visor, wing mirrors and cowcatcher
    rod(local(-0.024, 4.365, 0), local(0.515, 4.365, 0), 0.241, 0x293843)
    rod(local(-0.042, 4.365, 0), local(-0.025, 4.365, 0), 0.164, 0x757b7b)
    rod(local(-0.059, 4.365, 0), local(-0.042, 4.365, 0), 0.103, 0xa4a696)
    box(0.17, 1.17, 0, 0.47, 0.55, 2.76, dark)
    box(0.114, 0.832, 0, 0.17, 0.74, 2.44, shadow)
    box(0.012, 0.49, 0, 0.16, 0.127, 2.42, 0xad3023)
    for (let k = 0; k < 5; k++) box(0.015, 0.622 + 0.12 * k, 0, 0.049, 0.036, 2.44 + k * 0.07, silver)
    for (const side of [-1, 1]) {
      box(0.002, 0.847, side * 0.52, 0.068, 0.65, 0.047, dark)
      rod(local(0.039, 0.53, 1.22 * side), local(0.039, 1.21, 1.39 * side), 0.052, enamel)
      rod(local(0.28, 3.03, 1.61 * side), local(0.25, 3.1, 1.85 * side), 0.027, 0xbcb8a8)
      box(0.24, 3.11, side * 1.856, 0.09, 0.395, 0.16, silver)
      box(0.26, 3.02, side * 1.663, 0.49, 0.88, 0.074, 0x203342)
      box(0.89, 1.615, side * 1.661, 1.429, 0.45, 0.029, 0xb1372d)
      rod(local(-0.066, 2.163, 0.993 * side), local(0.06, 2.163, 0.993 * side), 0.112, shadow)
      rod(local(-0.075, 2.163, 0.993 * side), local(-0.065, 2.163, 0.993 * side), 0.078, 0xa5a590)
    }
    box(-0.097, 1.36, 0, 0.57, 0.44, 0.706, 0x17191b)
    box(-0.415, 1.338, 0, 0.226, 0.286, 0.403, 0x302d2c)
  }
  for (let i = 0; i < cars; i++) {
    const u = cabStart + (i + 0.5) * carLength,
      w = blueW(u)
    const [x, z] = railPoint(u, w),
      f = frame(x, datum, z, bearing + blueTurn),
      { local, box } = f
    const first = i === 0,
      last = i === cars - 1
    if (first) cab(cabStart, blueW(cabStart), 1)
    if (last) cab(cabStart + cars * carLength, blueW(cabStart + cars * carLength), -1)
    const a = first ? -9.04 : -10.32,
      b = last ? 9.04 : 10.32,
      l = b - a,
      mid = (a + b) / 2
    box(mid, 2.697, 0, l, 2.62, 3.442, enamel)
    box(0, 1.315, 0, 20.44, 0.277, 3.17, dark)
    box(0, 0.956, 0, 8.71, 0.536, 2.22, shadow)
    for (const sign of [-1, 1]) truck(f, 7.06 * sign)
    if (!last) box(10.52, 2.602, 0, 0.52, 2.51, 2.48, dark)
    const cap = (t, x) => local(x, 4.47 - 0.483 * t * t, t * 1.723)
    const front = first ? -10.37 : a,
      rear = last ? 10.37 : b
    for (let k = -6; k < 6; k++) {
      let p = k / 6,
        q = (k + 1) / 6
      solid.face([cap(p, front), cap(p, rear), cap(q, rear), cap(q, front)], 0x77828a)
      for (let side of [rear, front])
        solid.face(
          [cap(p, side), cap(q, side), local(side, 3.95, q * 1.722), local(side, 3.95, p * 1.722)],
          enamel,
        )
    }
    for (let j = -7; j <= 7; j += 3.5) box(j, 4.474, 0, 0.887, 0.151, 1.242, 0x5d666a)
    for (const side of [-1, 1]) {
      box(mid, 2.962, side * 1.724, l, 1.348, 0.034, 0xb4bdb6)
      for (const dy of [1.55, 1.627, 1.756, 1.841, 2.078, 2.22, 3.745, 3.832])
        box(mid, dy, side * 1.727, l, 0.029, 0.036, 0x38628a)
      for (let j = 0; j < 10; j++) {
        const p = (j - 4.5) * 1.469
        box(p, 2.987, side * 1.752, 1.185, 1.107, 0.045, 0x152128)
        box(p, 2.991, side * 1.778, 1.087, 1.011, 0.019, [0x344650, 0x374749, 0x29383f][(i + j) % 3])
        box(p, 3.294, side * 1.794, 1.134, 0.048, 0.016, 0x182126)
        box(p, 3.436, side * 1.794, 1.098, 0.113, 0.015, 0x44565e)
      }
      for (let end of [-1, 1]) {
        const p = end * ((end < 0 && first) || (end > 0 && last) ? 8.145 : 8.846)
        box(p, 2.56, side * 1.751, 1.602, 2.42, 0.042, shadow)
        for (const dir of [-1, 1]) {
          box(p + dir * 0.369, 2.58, side * 1.779, 0.703, 2.318, 0.029, 0x28547e)
          box(p + dir * 0.369, 2.951, side * 1.8, 0.521, 0.967, 0.027, 0x16272f)
          box(p + dir * 0.369, 2.951, side * 1.816, 0.448, 0.881, 0.026, 0x34424a)
        }
        box(p, 1.431, side * 1.738, 1.599, 0.076, 0.213, silver)
      }
    }
    if (i % 2) {
      for (let j of [-1, 1]) {
        box(2.8, 4.66, j * 0.53, 3.3, 0.157, 0.132, dark)
        for (const k of [-1, 1]) {
          rod(local(2.8 + k * 0.45, 4.71, j * 0.49), local(2.8 + k * 1.53, 5.618, j * 0.49), 0.055, rust)
          rod(local(2.8 + k * 1.53, 5.618, j * 0.49), local(2.8 + k * 0.138, 6.727, j * 0.49), 0.043, dark)
        }
      }
      box(2.8, 6.755, 0, 0.378, 0.082, 2.42, dark)
    }
  }
  face.finish()
  for (const [i, [u, w, turn]] of serviceWagons.entries()) {
    const [x, z] = railPoint(u, w),
      f = frame(x, datum, z, bearing + turn),
      { box, local } = f
    const coat = [0x394a3c, 0x484e39, 0x344c41, 0x443934, 0x4c5241, 0x334437, 0x424136, 0x663e2d, 0x63392b][i]
    truck(f, -4.37)
    truck(f, 4.37)
    box(0, 1.39, 0, 13.46, 0.41, 2.89, 0x322e29)
    box(0, 1.347, 0, 14, 0.22, 0.458, dark)
    for (let side of [-1, 1]) {
      box(0, 2.568, 1.467 * side, 13.464, 2.344, 0.112, coat)
      for (const y of [1.52, 2.38, 3.74]) box(0, y, 1.52 * side, 13.49, 0.087, 0.109, rust)
      for (let j = -6.62; j <= 6.64; j += 1.324) box(j, 2.55, 1.555 * side, 0.132, 2.447, 0.144, coat)
      box(6.63 * side, 2.598, 0, 0.136, 2.358, 3.044, coat)
      for (const z of [-1.39, 0, 1.39]) box(6.742 * side, 2.572, z, 0.122, 2.395, 0.119, rust)
      for (let j = 0; j < 4; j++) box(6.762 * side, 1.72 + j * 0.49, 0, 0.14, 0.144, 2.899, coat)
      rod(local(-6.58, 1.58, 1.53 * side), local(-5.34, 3.67, 1.53 * side), 0.075, rust)
      rod(local(6.58, 1.58, 1.53 * side), local(5.34, 3.67, 1.53 * side), 0.075, rust)
      for (let j = 0; j < 5; j++)
        box(-4.588, 3.192 - j * 0.096, 1.531 * side, 0.674 - (j % 3) * 0.095, 0.041, 0.021, 0x9a9887)
    }
  }
  return passengerTrains(ctx, truck)
}
