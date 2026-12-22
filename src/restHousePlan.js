import { outside } from './hospitalPlan.js'

// Rest house for locomotive crews, Privokzalnaya 3 (OSM 137880282). Local +u
// runs southeast along the entrance front from its west corner, +w points out
// towards the drive. Heights are metres above the ground at the entrance.
// The front, back and north end follow the 2025 street panoramas. The south
// end is hidden in all of them, so it repeats the north end.
export const restHouseId = 137880282
export const front = { x: 740.3, z: 807.7, a: Math.atan2(23.9, 15.9), length: 28.71, depth: 12.84 }
export const groundLevel = 12.72

const c = Math.cos(front.a), s = Math.sin(front.a)
export const restPoint = (u, w) => [front.x + c * u - s * w, front.z + s * u + c * w]
export const restCoords = (x, z) => {
  const dx = x - front.x, dz = z - front.z
  return [dx * c + dz * s, dz * c - dx * s]
}

export const plinth = 0.5, storey = 3.55, eaves = 7.52, pitch = 0.53
export const ridge = eaves + pitch * front.depth / 2
export const roofAt = w => ridge - pitch * Math.abs(w + front.depth / 2)

// The map draws the stair tower 5.5 m wide. In the photographs the entrance
// stands where its last metre would be, so the tower ends sooner.
export const tower = { left: 9.4, right: 13.7, out: 1.7, brick: 8.6, ridge: 10.55, pitch: 0.48, lap: 0.5 }
export const towerRoof = u => tower.ridge - tower.pitch * Math.abs(u - (tower.left + tower.right) / 2)

// Window centres along each wall, and sill and head heights by storey.
export const levels = [[1.46, 2.86], [4.67, 6.17]]
export const frontWindows = [[2.4, 5.3, 8.1, 17.6, 20.5, 23.5, 26.5], [2.4, 5.3, 8.1, 14.47, 17.5, 20.5, 23.5, 26.5]]
export const stairWindows = [[1.4, 2.7], [3.06, 4.26], [4.68, 5.92], [6.39, 7.74]]
// These run from the north corner, as seen from behind the house.
const bays = Array.from({ length: 9 }, (_, i) => 2.6 + 2.8 * i)
export const backWindows = [bays.slice(1), bays]
export const endWindows = [[2, 6.3, 10.6], [2, 6.3, 10.6]]

export const porch = { left: tower.right, right: 16.5, landing: 1.35, top: groundLevel + 0.57, rise: 0.19, treads: 2, run: 0.3 }
export const porchLevel = w => porch.top - (w > porch.landing ? porch.rise * Math.min(porch.treads, Math.ceil((w - porch.landing) / porch.run)) : 0)
export const door = [13.9, 15.3]
export const sideDoor = [3.25, 4.2]

// Convex pieces of the worn turning area at the head of the drive.
export const pavingLift = 0.061
export const turning = [
  [[12.4, 1.7], [20.4, 1.7], [20.6, 5.7], [12, 4.7]],
  [[12, 4.7], [20.6, 5.7], [18.4, 8.4], [10.3, 6.9]],
  [[10.3, 6.9], [18.4, 8.4], [17.2, 11.6], [13.6, 12.6], [10.4, 9.7]],
]
// Open grass with dandelions between the lilac and the asphalt.
export const lawn = [4.2, 12.2, 0.4, 11.4]
export const onLawn = (x, z) => {
  const [u, w] = restCoords(x, z)
  return u > lawn[0] && u < lawn[1] && w > 3.2 && w < lawn[3]
}
export const bench = [...restPoint(11.5, 3.8), front.a + Math.PI / 2]
export const birches = [[8.4, 12.6, 12.8], [20.8, 10.4, 11.6]]
// Slim saplings close to the north end and the back wall. Their number and
// positions are estimates, the panoramas only show that they are there.
export const saplings = [
  [-7, 0.4, 7.6], [-8.4, -10.6, 8.3], [-4.6, -12.4, 6.9], [-3.9, -16.8, 7.4], [3.2, -18.6, 8.1], [8.4, -17.2, 7],
  [13.1, -19.4, 8.7], [18.7, -17.6, 7.3], [24.6, -19.1, 8], [-12.6, -13.6, 8.6],
]
// Parked nose-in under the grilled window, seen from behind in 2025.
const [carX, carZ] = restPoint(17.5, 2.24)
export const visitorCar = [carX, carZ, front.a - Math.PI / 2, 0x8c2328, 'hatch']

// Birch and aspen saplings surround the house in every panorama. Returns the
// share of the scanned trees to keep, or zero outside the grove.
export function restGrove(x, z) {
  if (x < 690 || x > 806 || z < 756 || z > 862) return 0
  const [u, w] = restCoords(x, z)
  if (u < -46 || u > 42 || w < -48 || w > 44) return 0
  return w < 0 && w > -36 && u > -34 && u < 34 ? 0.35 : 0.8
}

const nearest = (rings, u, w) => Math.min(...rings.map(ring => outside(ring, u, w)))
const porchEnd = porch.landing + porch.treads * porch.run
export function restHouseFloor(x, z, ground) {
  if (x < 728 || x > 762 || z < 803 || z > 836) return ground
  const [u, w] = restCoords(x, z)
  if (u >= porch.left && u <= porch.right && w >= -0.2 && w <= porchEnd) return Math.max(ground, porchLevel(w))
  return onTurning(u, w) ? ground + pavingLift : ground
}

export const onTurning = (u, w, pad = 0) => nearest(turning, u, w) < pad + 1e-6
export function onRestHouse(x, z, pad = 0) {
  if (x < 720 || x > 780 || z < 788 || z > 846) return false
  const [u, w] = restCoords(x, z)
  return u > -pad && u < front.length + pad && w < pad && w > -front.depth - pad ||
    u > tower.left - pad && u < porch.right + pad && w > 0 && w < porchEnd + pad ||
    onTurning(u, w, pad)
}

const quad = (l, r, near, far) => [[l, near], [r, near], [r, far], [l, far]].map(p => restPoint(...p))
export function restHouseObstacles() {
  return [
    { ring: quad(0, front.length, -front.depth, 0) },
    { ring: quad(tower.left, tower.right, -0.1, tower.out) },
    ...[...birches, ...saplings].map(([u, w]) => ({ ring: quad(u - 0.14, u + 0.14, w - 0.14, w + 0.14) })),
  ]
}
