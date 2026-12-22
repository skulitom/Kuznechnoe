// Metre stones that follow the slope, with a lighter worn top. Some have settled.
// Tops go with the paving, which gathers snow. `cover` maps its concrete in metres.
export function kerbLayer({ H, V, solid, cover, rand }) {
  let laid = 0
  return (kerb) => {
    for (let i = 1; i < kerb.length; i++) {
      const [x, z] = kerb[i - 1], dx = kerb[i][0] - x, dz = kerb[i][1] - z, length = Math.hypot(dx, dz)
      const n = Math.max(1, Math.round(length)), u = -dz / length * .075, v = dx / length * .075
      for (let j = 0; j < n; j++) {
        const top = rand() < .16 ? .2 : .235, ends = [j / n, (j + 1) / n - .012 / length]
        const at = (k, side, h) => {
          const a = x + dx * ends[k], b = z + dz * ends[k]
          return V(a + side * u, H(a, b) + h, b + side * v)
        }
        const side = [0x98948a, 0x8f8b81, 0xa19c91][laid++ % 3]
        cover([at(0, 1, top), at(1, 1, top), at(1, -1, top), at(0, -1, top)], 0xd2cec4)
        solid.face([at(0, 1, -.06), at(1, 1, -.06), at(1, 1, top), at(0, 1, top)], side)
        solid.face([at(1, -1, -.06), at(0, -1, -.06), at(0, -1, top), at(1, -1, top)], side)
      }
    }
  }
}
