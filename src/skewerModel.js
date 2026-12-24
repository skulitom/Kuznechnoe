import * as T from 'three'
import { block, merge, part, plain, solid } from './foodParts.js'
import { late } from './liquid.js'
import { skewerModel } from './stickModel.js'
import { roastBody } from './fishModel.js'

const { sin, cos, abs } = Math

// It browns in patches, first where it sticks out, and turns to charcoal in
// the end. Each one keeps its own shade.
function toastPaint() {
  const toast = { value: 0 }, paint = new T.MeshLambertMaterial({ userData: late, vertexColors: true, side: T.DoubleSide })
  paint.customProgramCacheKey = () => 'toasted'
  paint.onBeforeCompile = shader => {
    shader.uniforms.toast = toast
    shader.vertexShader = 'varying vec3 vCrumb;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCrumb = position;')
    shader.fragmentShader = `uniform float toast;
      varying vec3 vCrumb;
      float speck(vec3 p) { return fract(sin(dot(floor(p), vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float patches(vec3 p) {
        vec3 i = floor(p), f = p - i;
        f *= f * (3. - 2. * f);
        return mix(mix(mix(speck(i), speck(i + vec3(1, 0, 0)), f.x), mix(speck(i + vec3(0, 1, 0)), speck(i + vec3(1, 1, 0)), f.x), f.y),
          mix(mix(speck(i + vec3(0, 0, 1)), speck(i + vec3(1, 0, 1)), f.x), mix(speck(i + vec3(0, 1, 1)), speck(i + 1.), f.x), f.y), f.z);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      if (toast > 0.) {
        float t = toast + (patches(vCrumb * 130.) * .6 + patches(vCrumb * 420.) * .4 - .5) * .42 * min(1., toast * 5.);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.82, .5, .22) + vec3(.05, .017, 0.), smoothstep(.06, .4, t));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .036, .012), .82 * smoothstep(.42, .8, t));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .011, .011), smoothstep(.72, .98, t));
      }`)
  }
  return { paint, toast }
}

// A thick slice of rye with the stick through it, a sausage slid on lengthways
// with three cuts across it, a small fish the same way, and pieces of a big one. The bitten end is cut off by `cut`.
const shapes = {
  'fire-bread': () => ({
    middle: .335, tall: .088, flesh: 0x8a5f3e, crumb: 0x6a4a30,
    skin: block(.084, .088, .021, (x, y) => {
      const crust = abs(x) > .037 || y > .036 || y < -.04, seed = sin(x * 811 + y * 1277) * cos(x * 377 - y * 541)
      return crust ? 0x3a2115 : seed > .82 ? 0xb99a6b : seed < -.8 ? 0x5d3c26 : 0x7d5538
    }, { soft: .006, fine: .0036 }),
  }),
  'fire-sausage': () => {
    const long = .106, r = .0125, skin = new T.CapsuleGeometry(r, long - 2 * r, 10, 26, 46).toNonIndexed(), { position: p } = skin.attributes
    for (let i = 0; i < p.count; i++) {
      // The cuts open a little, and it is slightly curved.
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), slit = [-.026, 0, .026].reduce((n, at) => Math.max(n, 1 - abs(y - at - x * .55) / .0032), 0) * (z > .002 ? 1 : 0)
      p.setXYZ(i, x * (1 - .16 * slit), y, z * (1 - .2 * slit))
    }
    skin.deleteAttribute('normal')
    skin.computeVertexNormals()
    const cuts = (x, y, z) => z > .002 && [-.026, 0, .026].some(at => abs(y - at - x * .55) < .0022) ? 0xf0b9a4 : 0xd98873
    return { middle: .343, tall: long, flesh: 0xeba896, skin: part(skin, cuts) }
  },
  'fire-fish': () => ({ middle: .33, tall: .15, flesh: 0xf1dfc6, crumb: 0xe9d3b4, skin: roastBody(.18) }),
  'fire-chunks': () => ({
    middle: .34, tall: .1, flesh: 0xf3e2cb, crumb: 0xe9d3b4,
    skin: merge([-.0355, 0, .0355].map((y, i) => {
      const w = .029 - .002 * i, paint = (x, h, z) => {
        const r = Math.hypot(x, z / .74)
        return abs(h) < .0125 && r > w - .003 ? z > .012 || z < -.012 ? 0xb9b27a : 0x59632f : r < .006 ? 0xcbb595 : r > w - .004 ? 0x8f8a58 : 0xf0dcc4
      }
      return solid([[-.014, 0], [-.014, .006], [-.014, .016], [-.0135, w - .003], [-.0115, w], [0, w + .0006], [.0115, w], [.0135, w - .003], [.014, .016], [.014, .006], [.014, 0]], paint, 28).scale(1, 1, .74).rotateY(i * .5).translate(0, y, 0)
    })),
  }),
  // Three caps in a row, one for each bite.
  'fire-mushroom': () => ({
    middle: .34, tall: .0945, flesh: 0xf1e7cf, crumb: 0xd9c7a0,
    skin: merge([-.033, 0, .033].map((y, i) => {
      const cap = (_, h) => h < -.003 ? 0xeadfc4 : h < .001 ? 0xc79a62 : [0x8a5328, 0xa5642c, 0x7c4a26][i]
      return solid([[-.014, 0], [-.014, .006], [-.006, .0066], [-.0045, .0165], [-.0015, .0192], [.004, .0186], [.0095, .0138], [.0132, .0065], [.0145, 0]], cap, 26).rotateY(i).translate(0, y, 0)
    })),
  }),
}

// `show(left, open, toast)` like any other food, along the stick from the
// grip up. `turn` rolls the stick between the fingers.
const made = {}
export function onSkewer(id, portions, cut) {
  const { middle, tall, flesh, crumb, skin } = made[id] ??= shapes[id](), group = new T.Group(), food = new T.Group(), { paint, toast } = toastPaint(), stages = new Map()
  const stick = skewerModel(), lips = new T.Vector3()
  food.position.y = middle
  group.add(stick, food)
  function stage(eaten) {
    if (stages.has(eaten)) return stages.get(eaten)
    const share = eaten / portions * .9 + (eaten ? .05 : 0), one = new T.Group(), key = 'stage' + eaten
    const { skin: rest, face } = made[id][key] ??= eaten ? cut(skin, { axis: 'y', way: 1, share, arcs: Math.min(.011, tall * .1), phase: eaten * .37, flesh }) : { skin }
    if (rest) one.add(new T.Mesh(rest, paint))
    if (face) one.add(new T.Mesh(face, plain()))
    one.userData.end = tall * (.5 - share)
    food.add(one)
    stages.set(eaten, one)
    return one
  }
  return {
    group, lips, crumb, show(left, open, browned = 0) {
      const now = left > 0 && stage(portions - left)
      for (const one of stages.values()) one.visible = one === now
      if (now) lips.set(0, middle + now.userData.end, 0)
      // Shades rather than a smooth change, so that friends see the same.
      toast.value = browned
      // It is turned over the fire as it browns.
      food.rotation.y = stick.rotation.y = 1.1 * sin(23 * browned)
    },
  }
}
