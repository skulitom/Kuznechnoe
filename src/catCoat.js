import * as T from 'three'

const { lerp, smoothstep } = T.MathUtils
export const cream = 0xfff3db
// Base, markings and eyes. The mask is painted in model space, so it
// follows the head when the cat looks up or leans into a stroke.
const coats = {
  black: [0x26242e, 0x1b1a21, 0xebc545],
  ginger: [0xf49a41, 0xa13d17, 0x8fb64b],
  smoke: [0x9397a5, 0x464052, 0xb9db76],
  tuxedo: [0x333442, 0x161821, 0xffbd3e],
  calico: [0xfff1d8, 0x392c31, 0x95b061],
  brown: [0xb38159, 0x402b26, 0x9ac78a],
  silver: [0xe4e4ea, 0x727b94, 0x72d8be],
  tortie: [0x483237, 0xe58840, 0xffbe42],
  midnight: [0x3a4054, 0x232432, 0xd9ee76],
  snow: [0xfffaf0, 0xe1dbd7, 0x69caff],
  biscuit: [0xe8bc89, 0xb97250, 0x87c498],
  slate: [0x718496, 0x303848, 0xd8aa49],
  seal: [0xe9d9c3, 0x49383b, 0x75bcff],
  honey: [0xffcd66, 0xd76e28, 0xa2c949],
  magpie: [0xfff6e6, 0x262433, 0x93cdff],
  cream: [0xf8e3c2, 0xdcae78, 0x7fb573],
  apricot: [0xf8c794, 0xe08a50, 0x8fb0a0],
  ash: [0xcbc6c0, 0x8b837f, 0xd3c04e],
  soot: [0x4d4c54, 0x2d2c33, 0xf2a53a],
  patches: [0xf7f0e4, 0x8793a3, 0xa9bd58],
  brick: [0xb5583c, 0x702f22, 0xe3b84e],
  chocolate: [0x70492f, 0x40281c, 0xa6c65c],
  lynx: [0xcfb389, 0x5b4531, 0xb9c65a],
  ember: [0x3a3034, 0xc4532a, 0xffab36],
}

const tints = new Map()
export function linear(tint) {
  if (Array.isArray(tint)) return tint
  if (typeof tint !== 'number') return new T.Color(tint).toArray()
  if (!tints.has(tint)) tints.set(tint, new T.Color(tint).toArray())
  return tints.get(tint)
}

// One tile of fine, overlapping hairs. They follow the latitude of each
// part, stay put as it moves, and fade to a flat tint in the mipmaps.
let grain
export function catFur() {
  if (grain) return grain
  const n = 256, pixels = new Uint8Array(n * n * 4).fill(255)
  let seed = 143
  const roll = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < n * n / 2; i++) {
    const x = roll() * n, y = roll() * n, lean = .45 * Math.sin(x * Math.PI / 64) + .4 * (roll() - .5)
    const shade = 1 - .31 * roll(), length = 4 + 10 * roll()
    for (let j = 0; j < length; j++) {
      const k = 4 * (((y + j) & (n - 1)) * n + ((x + lean * j) & (n - 1)))
      const a = .64 * Math.sin(Math.PI * j / length)
      pixels[k] = pixels[k + 1] = pixels[k + 2] = lerp(pixels[k], 255 * shade, a)
    }
  }
  grain = new T.DataTexture(pixels, n, n)
  grain.repeat.set(2, 2)
  grain.name = 'Short fur'
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.magFilter = T.LinearFilter
  grain.minFilter = T.LinearMipmapLinearFilter
  grain.generateMipmaps = true
  grain.needsUpdate = true
  return grain
}

// Blend in linear light. A soft boundary keeps fine markings from
// breaking into steps where they cross a row of vertices.
export function mix(a, b, t) {
  if (t <= 0) return a
  if (t >= 1) return b
  const u = linear(a), v = linear(b)
  return [lerp(u[0], v[0], t), lerp(u[1], v[1], t), lerp(u[2], v[2], t)]
}

// Three pairs share a coat in the album. The pale ginger, the blue grey
// and the calico with a white blaze are recognisable from across the yard.
const variants = {
  Persik: [0xf7b671, 0xc25e2a, 0xd0a645],
  Sima: [0x78889c, 0x354158, 0x93cdb8],
  Sonya: [0xfff6e7, 0x372e33, 0xe2b54e],
}

export function pelt(coat, name) {
  const [fur, dark, iris] = variants[name] ?? coats[coat]
  const blazeWidth = name === 'Sonya' ? .027 : name === 'Sima' ? .019 : name === 'Persik' ? .014 : .008
  const tabby = !['black', 'tuxedo', 'calico', 'magpie', 'seal', 'snow', 'patches', 'lynx', 'tortie'].includes(coat)
  const point = coat === 'seal', black = coat === 'black'
  const muzzle = black ? 0x413f49 : point ? 0x806357 : cream
  const paws = black ? fur : point ? dark : cream
  const mottling = (x, y, z) => Math.sin(43 * x + 26 * z) + Math.cos(58 * y - 31 * x) + .19 * Math.sin(115 * y + 78 * x)
  const shade = (x, y, z) => {
    if (coat === 'tortie') return mix(fur, dark, smoothstep(mottling(x, y, z), .36, .89))
    if (coat === 'magpie') return mix(fur, dark, smoothstep(y - .055 * Math.cos(z * 31 + x * 17), -.026, -.004))
    if (coat === 'calico' || coat === 'patches') {
      const red = coat === 'calico', angle = .052 * Math.sin(y * 36 + z * 15 + (name === 'Sonya' ? 2 : 0)) + .01 * Math.cos(z * 81)
      const orange = smoothstep(x + angle, .025, .054)
      const patch = smoothstep(.06 * Math.cos(z * 27 + y * 17) - x, .027, .052)
      return mix(mix(fur, red ? 0xdf8538 : dark, orange), red ? dark : 0xe8aa7a, patch)
    }
    if (coat === 'lynx') return mix(fur, dark, smoothstep(Math.sin(71 * x + 19 * z) * Math.cos(63 * y - 47 * z), .22, .77))
    if (!tabby) return fur
    const stripe = Math.cos(78 * z + 20 * y + 2.7 * Math.sin(y * 14 + z * 7) - 145 * x * x)
    return mix(fur, dark, smoothstep(stripe, .02, .97) * (.52 + .38 * smoothstep(y, -.1, .07)))
  }
  const bib = (x, y, z) => {
    const edge = z - .058 - .60 * Math.abs(x) + .34 * y + .005 * Math.cos(x * 170)
    return mix(shade(x, y, z), cream, (black || point ? 0 : 1) * smoothstep(edge, -.012, .021))
  }
  function face(x, y, z) {
    const a = Math.abs(x)
    if (black) return mix(fur, dark, smoothstep(y, .02, .09))
    if (point) return mix(fur, dark, 1 - smoothstep(a * a + (y + .018) ** 2, .003, .009))
    let tint = fur
    if (coat === 'magpie') {
      const mask = Math.hypot(x + .057, y - .037) - .069 + .009 * Math.sin(71 * x - 39 * y)
      tint = mix(dark, fur, smoothstep(mask, -.01, .008))
    }
    if (coat === 'tortie') tint = mix(fur, dark, smoothstep(mottling(x, y, z), .2, .9) * smoothstep(x, -.02, .025))
    if (coat === 'calico') {
      const boundary = .008 * Math.sin(63 * y + 14 * z) + (name === 'Sonya' ? .022 : -.007)
      tint = mix(0xe48334, dark, smoothstep(x - boundary, -.005, .005))
    }
    if (coat === 'patches') tint = mix(fur, dark, smoothstep(y - x * .38, .01, .042))
    if (tabby) {
      // The forked M over the eyes, and a pair of sweeping cheek stripes.
      const brow = y - .031 + .008 * Math.cos(135 * x)
      const mark = Math.cos(202 * (a - .31 * y) + .52 * Math.sin(180 * a))
      const forehead = smoothstep(brow, -.007, .018) * smoothstep(mark, -.2, .96)
      const sweep = y - .47 * (a - .069) + .009 * Math.sin(z * 24)
      const cheek = smoothstep(a, .05, .086) * smoothstep(z, -.018, .041) *
        (1 - smoothstep(Math.min(Math.abs(sweep), Math.abs(sweep + .021)), .001, .01))
      tint = mix(fur, dark, Math.max(forehead, cheek) * .92)
    }
    // Lighter fur below the eyes merges into the whisker pads and throat.
    const under = 1 - smoothstep(Math.hypot(a - .041, (y + .004) * 1.6), .017, .034)
    if (tabby && z > .032) tint = mix(tint, cream, .47 * under)
    const blaze = Math.max(-y - .039, blazeWidth - .51 * y - a)
    return mix(tint, muzzle, smoothstep(blaze, -.013, .015) * smoothstep(z, .005, .067))
  }
  return { fur, dark, iris, paws, muzzle, shade, bib, face }
}
