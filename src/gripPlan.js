// Where both hands and both boots of a climber are: the way the body faces, and four places in whole
// centimetres from the soles, left hand, right hand, left boot, right boot.
const limbs = 4, furthest = 300
const facing = ({ nx, nz }) => Math.round(1000 * Math.atan2(nx, nz)) / 1000, cm = d => Math.round(100 * d) || 0
export const writeGrip = c => [facing(c), ...c.limbs.flatMap(h => [cm(h.x - c.x), cm(h.y - c.y), cm(h.z - c.z)])]
// Going over an edge, both palms press on it, or the right hand is in a friend's. The right boot
// comes up first, and then the left one.
export function writePress({ x, y, z, nx, nz, rise, low, t, held }, body) {
  const at = (side, out, high) => [cm(x + nz * side + nx * out - body.x), cm(high - body.y), cm(z - nx * side + nz * out - body.z)]
  return [facing({ nx, nz }), ...at(-.25, -.08, y + rise[0]), ...(held ? [cm(held.x - body.x), cm(held.y - body.y), cm(held.z - body.z)] : at(.25, -.08, y + rise[1])),
    ...(t < .58 ? at(-.12, .06, Math.max(low, y - .95)) : at(-.13, -.22, y)), ...(t < .34 ? at(.12, .06, Math.max(low, y - .7)) : at(.16, -.14, y))]
}
export const readGrip = g => Array.isArray(g) && g.length === 1 + 3 * limbs && Number.isFinite(g[0]) && Math.abs(g[0]) <= 3.142 &&
  g.slice(1).every(d => Number.isInteger(d) && Math.abs(d) <= furthest)

// As high as somebody reaches who stretches, above the soles.
const stretched = 2.06
// Two friends of whom one is higher: where the hands meet, in front of the rock or above its edge.
// Everybody works it out the same way.
export function clasp(low, high) {
  const y = Math.min(low.y + stretched, high.y + .95), far = Math.hypot(high.x - low.x, high.z - low.z) || 1, part = y < high.y + .12 ? Math.min(.24, .5 * far) / far : .5
  return { x: low.x + (high.x - low.x) * part, y, z: low.z + (high.z - low.z) * part }
}
