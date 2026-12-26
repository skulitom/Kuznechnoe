import * as T from 'three'
import { block, merge, part, plain } from './foodParts.js'
import { late } from './liquid.js'
import { skewerModel } from './stickModel.js'
import { roastBody } from './fishModel.js'

const { sin, cos, abs, max, min, hypot, PI } = Math
const clamp = t => min(1, max(0, t))
const grain = (x, y, z = 0) => sin(7.13 * x + 9.7 * y + 3.14 * z) * cos(x * 3.5 - y * 4.3 + z)

// One shader for every skewer. The surface pattern follows the food as it
// turns. The finer features fade out when a fragment spans several millimetres.
const rye = 0, casing = 1, perch = 2, steak = 3, cap = 4
function toastPaint(style) {
  const toast = { value: 0 }, paint = new T.MeshLambertMaterial({ userData: late, vertexColors: true, side: T.DoubleSide })
  paint.customProgramCacheKey = () => 'toasted'
  paint.onBeforeCompile = shader => {
    shader.uniforms.toast = toast
    shader.uniforms.skewerStyle = { value: style }
    shader.vertexShader = 'varying vec3 vCrumb;\nvarying vec2 vSlice;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvCrumb = position * 1000.;\nvSlice = uv;')
    shader.fragmentShader = `uniform float toast;
      uniform int skewerStyle;
      varying vec3 vCrumb;
      varying vec2 vSlice;
      float speck(vec3 p) {
        p = fract(floor(p) * vec3(.1031, .103, .0973));
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }
      float patches(vec3 p) {
        vec3 i = floor(p), f = p - i;
        f *= f * (3. - 2. * f);
        return mix(mix(mix(speck(i), speck(i + vec3(1, 0, 0)), f.x), mix(speck(i + vec3(0, 1, 0)), speck(i + vec3(1, 1, 0)), f.x), f.y),
          mix(mix(speck(i + vec3(0, 0, 1)), speck(i + vec3(1, 0, 1)), f.x), mix(speck(i + vec3(0, 1, 1)), speck(i + 1.), f.x), f.y), f.z);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 p = vCrumb;
      float detail = 1. - smoothstep(.7, 3.3, length(fwidth(p)));
      float freckles = (speck(p * 1.9) - .5) * detail;
      float mottling = patches(p * .145);
      float heat = 0.;
      vec3 surface = diffuseColor.rgb;
      if (skewerStyle == ${rye}) {
        // Fine, irregular air pockets on both sides of the rye crumb.
        vec2 grid = p.xy * vec2(.34, .4) + mottling * .45;
        float seed = speck(vec3(grid, 4.));
        vec2 q = fract(grid) - .25 - .5 * vec2(seed, fract(seed * 71.));
        float d = length(q) - .24 * seed * seed;
        float crumb = smoothstep(8., 10., abs(p.z)) * detail;
        surface *= 1. + crumb * (.29 * freckles - .68 * (1. - smoothstep(-.025, .068, d))
          + .14 * (1. - smoothstep(0., .06, abs(d - .086))));
        heat = .07 * smoothstep(35., 42., max(abs(p.x), abs(p.y)));
      } else if (skewerStyle == ${casing}) {
        // Tiny blisters on the casing and faster browning at the ends.
        surface *= 1. + .09 * freckles + .14 * (mottling - .5);
        heat = .07 * smoothstep(36., 51., abs(p.y));
      } else if (skewerStyle == ${cap}) {
        float h = mod(p.y + 16.5, 33.) - 16.5;
        float stem = 1. - smoothstep(-7., -4., h);
        float fibres = sin(18. * atan(p.x, p.z) + .17 * p.y);
        surface *= 1. + .13 * freckles + .22 * (mottling - .5) + stem * .15 * fibres * detail;
        heat = .06 * smoothstep(13., 19., length(p.xz)) - .11 * stem;
      } else {
        // Staggered rows of scales, visible on the skin of the steaks too.
        bool whole = skewerStyle == ${perch};
        float skin = whole ? 1. - smoothstep(19., 31., p.y) : smoothstep(.88, .97, length(vSlice));
        vec2 cells = vec2((p.x + .35 * p.z) * .26, p.y * .34);
        cells.x += floor(cells.y) * .5;
        vec2 q = fract(cells) - .5;
        float seam = abs(q.y - .19 + q.x * q.x * 1.5);
        surface *= 1. + skin * detail * (.19 * q.y - .24 * (1. - smoothstep(.015, .12, seam))) + .13 * freckles;
        if (whole) {
          float score = abs(mod(p.y + .50 * p.x + 9., 25.2) - 12.6);
          float cut = (1. - smoothstep(1.1, 2., score)) * (1. - smoothstep(32., 36., abs(p.y + .50 * p.x)));
          cut *= smoothstep(4.5, 8., abs(p.z));
          surface = mix(surface, vec3(.84, .61, .41), cut);
          heat = -.12 * cut;
        } else {
          float fibres = abs(fract(7. * (vSlice.x + .55 * abs(vSlice.y)) + .17 * mottling) - .5);
          surface *= 1. + (1. - skin) * detail * .27 * (1. - smoothstep(.02, .11, fibres));
          heat = .1 * skin - .07;
        }
      }
      if (toast > 0.) {
        float fleck = patches(p * .48);
        float t = toast + (.32 * (mottling - .5) + .21 * (fleck - .5) + heat + .05 * freckles) * smoothstep(0., .35, toast);
        vec3 golden = surface * vec3(.99, .62, .31) + vec3(.046, .012, .001);
        surface = mix(surface, golden, smoothstep(.05, .46, t));
        surface = mix(surface, surface * vec3(.28, .17, .12) + vec3(.025, .006, .002), smoothstep(.46, .83, t));
        vec3 charred = vec3(.013, .011, .010) * (.52 + fleck + .38 * freckles);
        surface = mix(surface, charred, smoothstep(.71, .97, t));
      }
      diffuseColor.rgb = surface;`)
  }
  return { paint, toast }
}

// Build irregular sections in millimetres with shared normals all the way
// around. As with other food, cut() takes unindexed triangles.
function sections(profile, sides, sculpt) {
  const points = [], colors = [], uv = [], indices = [], tint = new T.Color()
  for (const [h, r] of profile) {
    const start = points.length / 3
    for (let i = 0; i < sides; i++) {
      const a = 2 * PI * i / sides
      const [x, y, z, paint, light = 1, u = 0, v = 0] = sculpt(h, r, a)
      points.push(.001 * x, .001 * y, .001 * z)
      tint.set(paint).multiplyScalar(light)
      colors.push(tint.r, tint.g, tint.b)
      uv.push(u, v)
      if (!start) continue
      const p = start + i, q = start + (i + 1) % sides
      indices.push(p - sides, q - sides, p, p, q - sides, q)
    }
  }
  const g = new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g.toNonIndexed()
}

function bread() {
  // A loaf rises in the middle and curls in above the sides of the tin.
  const skin = block(.084, .088, .021, (x, y, z) => {
    const n = grain(x * 1000, y * 1000, z * 1000)
    if (y > .038 || abs(x) > .039 || y < -.041) return y > .038 || n < -.5 ? 0x502b18 : 0x764422
    if (abs(x) > .036 || y > .035 || y < -.038) return 0x996438
    return n < -.58 ? 0x895a37 : n > .63 ? 0xb98b5e : 0xa7754c
  }, { soft: .0054, fine: .0038 })
  const { position: p } = skin.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const rise = max(0, y / .044) ** 3, fleck = grain(x * 1000, y * 1000, z * 1000)
    p.setXYZ(i, x * (1 - .065 * rise - .012 * abs(fleck)), y - .007 * rise * (x / .042) ** 2,
      z * (.988 + .012 * fleck))
  }
  const flesh = (x, z) => abs(x) > .037 ? 0x70401f : grain(x * 1000, z * 1000) < -.5 ? 0x8b603f : 0xb3895b
  return { style: rye, middle: .335, tall: .088, skin, flesh, crumb: 0x6a4a30 }
}

function sausage() {
  // Align the rings with the diagonal slits, so the pink flesh is visible
  // between the rolled edges of the casing without a stair-step at each cut.
  const tip = [[40, 12.5], [44, 11.9], [47.5, 10.3], [50.5, 7.4], [52, 4.2], [53, 2.4], [52.4, .01]]
  const profile = tip.map(([h, r]) => [-h, r]).reverse()
  for (const at of [-26, 0, 26]) {
    for (const d of [-10, -5, -3.3, -2.1, -1.1, 0, 1.1, 2.1, 3.3, 5, 10]) profile.push([at + d, 12.5])
  }
  profile.push(...tip)
  const skin = sections(profile, 32, (h, r, a) => {
    const x = sin(a) * r, z = cos(a) * r, d = abs(h - Math.round(h / 26) * 26)
    const front = clamp(cos(a) * 1.2) * clamp((40 - abs(h)) / 9)
    const cut = front * clamp(1 - d / 2.75)
    const bend = 1.9 * max(0, 1 - (h / 40) ** 2), pinch = clamp((abs(h) - 47) / 6)
    const paint = cut > .28 ? 0xf5c4a6 : d < 3 && front > .22 ? 0x9d4730 : 0xc9694f
    const shine = 1 + .06 * sin(5 * a + .06 * h) + .12 * pinch * cos(8 * a) + .045 * grain(x, h)
    return [x + bend, h + .47 * x * clamp((40 - abs(h)) / 9), z - 3 * cut, paint, shine]
  })
  const flesh = (x, z) => hypot(x - .0016, z) > .011 ? 0xa9593c : grain(x * 1000, z * 1000) > .55 ? 0xfad2ae : 0xe8a489
  return { style: casing, middle: .343, tall: .106, skin, flesh }
}

function fish() {
  const body = roastBody(.18)
  const { position: p, color: c } = body.attributes
  for (let i = 0; i < p.count; i++) {
    // Sink the cross-cuts into the skin. Their fine edge is drawn per pixel.
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const d = y + .5 * x - .0036
    const slit = clamp(1 - abs(d - Math.round(d / .0252) * .0252) / .004)
    if (abs(d) < .033 && abs(z) > .005) p.setZ(i, z * (1 - .116 * slit))
    // Fit the narrow tail around the unpeeled end of the stick.
    if (y < -.04) {
      const tail = clamp((-.04 - y) / .0347)
      p.setX(i, x * (1 + .38 * tail) + .0019 * tail)
      p.setZ(i, z / (1 - .71 * tail))
    }
    if (abs(c.getX(i) - .82) < .00001) {
      const v = clamp(.54 + x / .04)
      c.setXYZ(i, .08 + .58 * v, .096 + .56 * v, .036 + .28 * v)
    }
  }
  const eyes = [-1, 1].map(s => {
    const eye = new T.SphereGeometry(1, 16, 12).rotateX(.5 * PI)
    return part(eye, (x, y, z) => {
      if (s * z < 0) return 0x494533
      if (hypot(x + .19, y - .21) < .17) return 0xfff4d6
      return hypot(x, y) < .53 ? 0x19191b : hypot(x, y) < .9 ? 0xe2b761 : 0x423e2b
    }).scale(.0039, .0039, .0017).translate(-.0052, .0522, s * .0091)
  })
  const flesh = (x, z) => abs(z) < .0018 ? 0xd4ae8e : grain(x * 1000, z * 1000) < -.24 ? 0xe7cbb1 : 0xf1dfc6
  return { style: perch, middle: .33, tall: .15, skin: merge([body, ...eyes]), body, flesh, crumb: 0xe9d3b4 }
}

function fishSteak(y, i) {
  const w = 29 - i * 2
  // The dark back tapers into a split belly. Local coordinates keep the
  // pale seams of muscle on the cut faces as each steak turns on the stick.
  return sections([[-14, .01], [-14, .3], [-14, .71], [-13.5, .91], [-12.6, .994],
    [-11.7, 1], [0, 1.02], [11.7, 1], [12.6, .994], [13.5, .91], [14, .71], [14, .3], [14, .01]], 32,
  (h, r, a) => {
    const u = sin(a), v = cos(a), split = max(0, cos(a - .98)) ** 52
    const skew = 1 - .39 * split - .008 * sin(3 * a + i) ** 2
    const x = u * r * w * skew, z = v * r * w * .74 * skew
    const cut = abs(h) >= 12.6
    const paint = cut ? r < .4 ? 0xc89073 : 0xe8c2a1 :
      u < -.5 ? 0x34403a : u > .62 || split > .28 ? 0xd2cfb8 : 0x828a7a
    return [x, h + .76 * sin(3 * a + i) * r + .029 * x, z, paint,
      1 + .17 * grain(x, z, h) - .13 * split, u * r, v * r]
  }).rotateY(i * .5).translate(0, y, 0)
}

function mushroom(y, i) {
  // Radial ridges under the cap, a rolled pale edge and an off-centre stem.
  return sections([[-14, .01], [-14, 7.95], [-12, 8.1], [-8, 7.7], [-5.8, 8.1],
    [-5.5, 11], [-4.5, 16.5], [-3.5, 18.1], [-2.8, 18.7], [-1.2, 19.2],
    [2.6, 18.9], [6.7, 16.9], [10.4, 13], [13.2, 7], [14.5, .01]], 32, (h, r, a) => {
    const stem = h < -5.7, gills = !stem && h < -3
    const fold = cos(16 * a), wave = sin(a * 3 + i) + .57 * cos(5 * a - i)
    const capRadius = r * (1 - .004 * abs(wave)) + (r > 1 ? .22 * sin(a * 4 + i) : 0)
    const color = stem ? 0xe5d6b8 : gills ? 0xc9aa81 : h < -2 ? 0xe2bb86 : [0x935629, 0xb37136, 0x78401f][i]
    const shade = gills ? .83 + .3 * fold : 1 + .12 * wave + .14 * grain(h, a)
    return [sin(a) * capRadius + (stem ? .7 : 0), h + wave * r * .04 + (gills ? .37 * fold : 0),
      cos(a) * capRadius, color, shade]
  }).rotateY(i).translate(0, y, 0)
}

const shapes = {
  'fire-bread': bread,
  'fire-sausage': sausage,
  'fire-fish': fish,
  'fire-chunks': () => ({ style: steak, middle: .34, tall: .1, crumb: 0xe9d3b4, pieces: [-.0355, 0, .0355].map(fishSteak) }),
  'fire-mushroom': () => ({ style: cap, middle: .34, tall: .0945, crumb: 0xd9c7a0, pieces: [-.033, 0, .033].map(mushroom) }),
}

// `show(left, open, toast, turn)` like any other food, along the stick from the
// grip up. `turn` rolls the stick between the fingers.
const made = {}
export function onSkewer(id, portions, cut) {
  const { style, middle, tall, flesh, crumb, skin, body, pieces } = made[id] ??= shapes[id]()
  const group = new T.Group(), food = new T.Group(), { paint, toast } = toastPaint(style), stages = new Map()
  const stick = skewerModel(), lips = new T.Vector3()
  food.position.y = middle
  group.add(stick, food)
  function stage(eaten) {
    if (stages.has(eaten)) return stages.get(eaten)
    const share = eaten / portions * .9 + (eaten ? .05 : 0), one = new T.Group(), key = 'stage' + eaten
    // A mushroom or a steak comes off whole. Only bite across continuous food.
    const { skin: rest, face } = made[id][key] ??= pieces
      ? { skin: merge(pieces.slice(0, portions - eaten)) }
      : eaten ? cut(body ?? skin, { axis: 'y', way: 1, share, arcs: Math.min(.011, tall * .1), phase: eaten * .37, flesh }) : { skin }
    if (rest) one.add(new T.Mesh(rest, paint))
    if (face) one.add(new T.Mesh(face, plain()))
    one.userData.end = tall * (.5 - share)
    food.add(one)
    stages.set(eaten, one)
    return one
  }
  return {
    group, lips, crumb, show(left, open, browned = 0, turn = true) {
      const now = left > 0 && stage(portions - left)
      for (const one of stages.values()) one.visible = one === now
      if (now) lips.set(0, middle + now.userData.end, 0)
      // Shades rather than a smooth change, so that friends see the same.
      toast.value = browned
      // It is turned over the fire as it browns.
      food.rotation.y = stick.rotation.y = turn ? 1.1 * sin(23 * browned) : 0
    },
  }
}
