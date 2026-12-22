import * as T from 'three'

const crusts = { borodinsky: [0x4a2a17, 0x33190c], darnitsky: [0x96602f, 0x7b461c], kirpich: [0xe0a350, 0xbd6f25] }

// The length, height and depth of a loaf on the shelf.
export const loafSize = { nareznoy: [0.34, 0.15, 0.15], bublik: [0.16, 0.17, 0.17], borodinsky: [0.25, 0.15, 0.14], darnitsky: [0.25, 0.15, 0.14], kirpich: [0.25, 0.15, 0.14] }

// Tin loaves with a domed crust, long loaves with slashes, and rings. They
// lie along x, with the base at y.
export function loaf({ box, produce }, kind, u, y, z, baked = 1) {
  const shade = color => new T.Color(color).multiplyScalar(baked)
  if (kind === 'nareznoy') {
    produce(u, y + 0.085, z, 0.17, 0.062, 0.077, shade(0xd98f3c))
    for (let i = -1; i <= 2; i++) box(u + i * 0.055, y + 0.141 - 0.005 * i * i, z, 0.017, 0.011, 0.07, 0xf6cd87)
  } else if (kind === 'bublik') {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      produce(u + 0.08, y + 0.088 + 0.052 * Math.cos(a), z + 0.052 * Math.sin(a), 0.025, 0.03, 0.03, shade(i % 2 ? 0xc87a2c : 0xd48a38))
    }
  } else {
    const [side, top] = crusts[kind]
    box(u, y + 0.055, z, 0.24, 0.11, 0.132, shade(side))
    produce(u, y + 0.108, z, 0.126, 0.04, 0.071, shade(top))
    if (kind === 'borodinsky')
      for (let i = 0; i < 6; i++)
        box(u + 0.09 - 0.035 * (i % 3), y + (i % 3 ? 0.147 : 0.138), z + (i > 2 ? 0.02 : -0.018), 0.008, 0.005, 0.007, 0xc9a56b)
  }
}
