// A rope hangs down from its knot. On the wire it is one row: its number, the place of the knot, the
// way it falls and its length.
const { round, abs } = Math
// Thirty metres, with a knot every 35 cm for bare hands.
export const ropeId = 'verevka', ropePrice = 890
export const mostRopes = 8, longestRope = 30
const place = '(-?\\d{1,4}(?:\\.\\d{1,2})?)', shape = `${place} ${place} ${place} (-?\\d(?:\\.\\d{1,3})?) (\\d{1,2}(?:\\.\\d)?)`
const row = new RegExp(`^([1-9]\\d{0,9}) ${shape}$`), wish = new RegExp(`^tie ${shape}$`)
const to = (v, n) => round(v * n) / n
const write = r => [to(r.x, 100), to(r.y, 100), to(r.z, 100), to(r.yaw, 1000), to(r.length, 10)].join(' ')
function read(parts) {
  const [x, y, z, yaw, length] = parts.map(Number)
  if (abs(yaw) <= 3.142 && length >= 1 && length <= longestRope && y > -50 && y < 300) return { x, y, z, yaw, length }
}
export const writeRope = r => r.id + ' ' + write(r)
export function readRope(text) {
  const parts = row.exec(text), rope = parts && read(parts.slice(2))
  return rope && { id: Number(parts[1]), ...rope }
}
export const writeKnot = deed => deed.id ? 'take ' + deed.id : 'tie ' + write(deed)
export function readKnot(text) {
  const taken = /^take ([1-9]\d{0,9})$/.exec(text), parts = wish.exec(text)
  return taken ? { id: Number(taken[1]) } : parts ? read(parts.slice(1)) : undefined
}
