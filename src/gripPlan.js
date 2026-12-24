// Where both hands and both boots of a climber are: the way the body faces, and four places in whole
// centimetres from the soles, left hand, right hand, left boot, right boot.
const limbs = 4, furthest = 300
export const writeGrip = c => [Math.round(1000 * Math.atan2(c.nx, c.nz)) / 1000,
  ...c.limbs.flatMap(h => [h.x - c.x, h.y - c.y, h.z - c.z]).map(d => Math.round(100 * d))]
export const readGrip = g => Array.isArray(g) && g.length === 1 + 3 * limbs && Number.isFinite(g[0]) && Math.abs(g[0]) <= 3.142 &&
  g.slice(1).every(d => Number.isInteger(d) && Math.abs(d) <= furthest)
