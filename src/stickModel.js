import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { late } from './liquid.js'

// Dead wood off the forest floor: lying about, in a bundle in the hand, on the
// fire, and sharpened to hold bread and sausages in the flames.
const { sin, cos, PI, min, max } = Math
const dice = n => {
  const v = sin(n * 127.1 + 3.7) * 43758.5453
  return v - Math.floor(v)
}
const swatch = new T.Color(), other = new T.Color()

// A crooked limb through some points, with a pale break at either end. The
// second attribute runs along it, for the bark and the char.
export function limb(points, thick, thin, { sides = 7, bark = 0x8f775e, moss = 0x969c80, wood = 0xc9a673, seed = 1 } = {}) {
  const at = points.map(p => new T.Vector3(...p)), n = at.length, place = [], colour = [], grain = [], index = []
  const along = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), ref = new T.Vector3()
  const put = (x, y, z, c) => {
    place.push(x, y, z)
    colour.push(c.r, c.g, c.b)
    return place.length / 3 - 1
  }
  const rims = []
  let length = 0
  at.forEach((p, i) => {
    if (i) length += p.distanceTo(at[i - 1])
    along.subVectors(at[min(n - 1, i + 1)], at[max(0, i - 1)]).normalize()
    ref.set(0, 0, 1)
    if (Math.abs(along.z) > .8) ref.set(0, 1, 0)
    a.crossVectors(along, ref).normalize()
    b.crossVectors(along, a)
    const r = thick + (thin - thick) * i / (n - 1), rim = []
    for (let k = 0; k < sides; k++) {
      const turn = 2 * PI * k / sides, bump = r * (.86 + .28 * dice(seed * 31 + i * 7.3 + k * 3.1)), u = cos(turn) * bump, v = sin(turn) * bump
      swatch.set(bark).multiplyScalar(.72 + .5 * dice(seed + i * 5.9 + k * 1.7))
      if (dice(seed * 3 + i * 1.9 + k * .37) > .8) swatch.lerp(other.set(moss), .55)
      rim.push([p.x + a.x * u + b.x * v, p.y + a.y * u + b.y * v, p.z + a.z * u + b.z * v])
      put(...rim[k], swatch)
      grain.push(u * 1000, v * 1000, length * 1000)
    }
    rims.push(rim)
  })
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) {
    const q = i * sides + k, r = i * sides + (k + 1) % sides
    index.push(q, r, q + sides, r, r + sides, q + sides)
  }
  for (const [i, way] of [[0, 1], [n - 1, 0]]) {
    swatch.set(wood)
    const middle = put(at[i].x, at[i].y, at[i].z, swatch), first = place.length / 3
    // A negative length marks the exposed end grain.
    grain.push(0, 0, -1)
    for (let k = 0; k < sides; k++) {
      const j = (i * sides + k) * 3
      put(...rims[i][k], swatch)
      grain.push(grain[j], grain[j + 1], -1)
    }
    for (let k = 0; k < sides; k++) {
      const q = first + k, r = first + (k + 1) % sides
      index.push(...(way ? [middle, r, q] : [middle, q, r]))
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(place, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  g.setAttribute('wood', new T.Float32BufferAttribute(grain, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// About a metre long, lying along X with its thick end to the left.
export function branchGeometry(seed = 1, { twigs = 3, thick = .025, thin = .011, length = 1, sides = 7 } = {}) {
  const bend = k => .05 * length * (dice(seed * 9 + k) - .5), spine = Array.from({ length: 8 }, (_, i) => {
    const f = i / 7
    return [length * (f - .5), i && i < 7 ? bend(i) * .8 : 0, bend(i + 20) + .035 * length * sin(f * 5 + seed)]
  })
  const parts = [limb(spine, thick, thin, { seed, sides })]
  for (let i = 0; i < twigs; i++) {
    const k = 2 + (i * 2 + Math.floor(seed)) % 5, [x, y, z] = spine[k], side = i % 2 ? -1 : 1, reach = (i ? .1 : .27) * length * (.7 + .6 * dice(seed + i * 3.3))
    parts.push(limb([[x, y, z], [x + reach * .5, y + .02 * dice(i + seed), z + side * reach * .42], [x + reach * .95, y + .05 * dice(i * 5 + seed), z + side * reach * .72]],
      thick * (i ? .42 : .52), thick * .2, { sides: 5, seed: seed + i * 11 }))
  }
  return mergeGeometries(parts)
}

// Grain follows the crooked limb in the hand. Distant twigs and the pile
// in the fire use their own materials, without this close-up detail.
let paint
export function barkPaint() {
  if (paint) return paint
  paint = new T.MeshLambertMaterial({ userData: late, vertexColors: true })
  paint.customProgramCacheKey = () => 'bark'
  paint.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec3 wood; varying vec3 vWood;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWood = wood;')
    shader.fragmentShader = 'varying vec3 vWood;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 p = vWood;
      float footprint = length(fwidth(p));
      float detail = 1. - smoothstep(1., 4., footprint);
      float fibre = sin(p.x * 1.7 + p.y * 2.2 + .04 * p.z) * cos(p.y * 1.2 - p.x * 1.7 + .05 * p.z);
      if (p.z < 0.) {
        float ring = sin(3.7 * length(p.xy + vec2(1., .3)) + .45 * fibre);
        diffuseColor.rgb *= 1. - detail * (.22 * smoothstep(.53, .94, ring) + .09 * fibre);
      } else {
        float coarse = 1. - smoothstep(5., 12., footprint);
        float warp = sin(.13 * p.z + .25 * p.y) + .45 * sin(.7 * p.x - .14 * p.z);
        float bark = sin(.49 * p.x + .35 * p.y + .04 * p.z + warp) * sin(.41 * p.y - .36 * p.x + .015 * p.z);
        float crack = smoothstep(.45, .89, bark + detail * .28 * fibre);
        float lichen = smoothstep(.58, .91, -bark + .25 * warp);
        diffuseColor.rgb *= 1. + detail * .22 * fibre + coarse * (.23 * bark - .78 * crack);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.31, .34, .2), .62 * lichen * coarse);
      }`)
  }
  return paint
}

let single
export const stickModel = () => new T.Mesh(single ??= branchGeometry(2, { length: .78 }), barkPaint())

// A few of them in the fist, upright. More are shown as more are carried.
const armful = { twigs: 2, length: .82, thick: .0125, thin: .0062 }
export function bundleModel() {
  const bundle = new T.Group(), shapes = [1, 2, 3].map(seed => branchGeometry(seed, armful).rotateZ(PI / 2))
  const sticks = Array.from({ length: 9 }, (_, i) => {
    const ring = i ? i < 5 ? .0125 : .02 : 0, a = i * 2.2, stick = new T.Mesh(shapes[i % 3], barkPaint())
    stick.position.set(cos(a) * ring, .07 + .07 * (dice(i * 3.7) - .5), sin(a) * ring)
    stick.rotation.set(.13 * (dice(i + 2) - .5) + ring * 3 * sin(a), i * 2.4, .13 * (dice(i + 5) - .5) - ring * 3 * cos(a))
    bundle.add(stick)
    return stick
  })
  // The same sticks without their twigs, for the hand that closes on them.
  bundle.userData.bare = count => {
    const bare = new T.Group()
    for (const [i, { position, quaternion }] of sticks.slice(0, count).entries()) {
      const stick = new T.Mesh(branchGeometry(i % 3 + 1, { ...armful, twigs: 0 }).rotateZ(PI / 2))
      stick.position.copy(position)
      stick.quaternion.copy(quaternion)
      bare.add(stick)
    }
    return bare
  }
  bundle.userData.show = count => sticks.forEach((stick, i) => { stick.visible = i < count })
  return bundle
}

// The straightest one, with its end cut to a point. Along Y, from the grip up.
export const skewer = { below: .13, above: .4 }
let peeled
export function skewerModel() {
  if (!peeled) {
    const { below, above } = skewer, cut = above - .1
    peeled = mergeGeometries([
      limb([[0, -below, 0], [.002, -.02, .002], [-.002, .1, -.002], [.003, .2, .001], [0, cut, 0]], .0078, .0062, { seed: 5 }),
      limb([[0, cut - .004, 0], [0, above - .035, 0], [0, above, 0]], .0056, .0012, { bark: 0xd8bd8c, moss: 0xcaa873, seed: 6 }),
      limb([[0, .1, 0], [.012, .125, .006], [.021, .148, .009]], .0036, .0018, { sides: 5, seed: 8 }),
    ])
  }
  return new T.Mesh(peeled, barkPaint())
}

// The ones that lie under the trees around the camera.
export function stickView(scene, camera, near, ground, season, small) {
  const count = small ? 60 : 120, reach = small ? 17 : 27
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  material.customProgramCacheKey = () => 'fallen-sticks'
  material.onBeforeCompile = shader => {
    shader.uniforms.season = season
    shader.fragmentShader = 'uniform vec3 season;\n' + shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      // Snow lies along the top of them.
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .84, .9), season.z * smoothstep(.45, .8, (vec4(normal, 0.) * viewMatrix).y));`)
  }
  const meshes = [1, 2].map(seed => {
    const mesh = new T.InstancedMesh(branchGeometry(seed, { sides: small ? 5 : 7 }), material, count)
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.name = 'fallen sticks'
    scene.add(mesh)
    return mesh
  })
  const eye = new T.Vector3(Infinity, 0, 0), matrix = new T.Matrix4(), turn = new T.Quaternion(), tilt = new T.Euler(0, 0, 0, 'YXZ'), at = new T.Vector3(), size = new T.Vector3()
  let revision = -1, lying = []
  // How each of them lies follows the ground under its two ends.
  function rest(p) {
    return p.rest ??= [0, 1, 2].map(i => {
      const a = p.yaw + i * 1.15 + .6 * dice(p.seed * 90 + i), away = .16 + .2 * dice(p.seed * 50 + i), b = i * 2.1 + p.yaw
      const x = p.x + cos(b) * away * (i > 0), z = p.z + sin(b) * away * (i > 0), dx = cos(a) * .4, dz = -sin(a) * .4
      const low = ground(x - dx, z - dz), high = ground(x + dx, z + dz)
      return { x, z, y: max((low + high) / 2, ground(x, z)) + .022 + .02 * i, a, slope: Math.atan2(high - low, .8), roll: 6.28 * dice(p.seed * 20 + i), size: p.size * (.82 + .3 * dice(p.seed * 70 + i)) }
    })
  }
  return play => {
    const moved = eye.distanceTo(camera.position) > 2.5
    if (!moved && revision === (play?.revision ?? 0)) return
    if (moved) {
      eye.copy(camera.position)
      lying = near(eye.x, eye.z, reach).filter(p => Math.abs(p.y - eye.y) < reach)
    }
    revision = play?.revision ?? 0
    for (const mesh of meshes) mesh.count = 0
    for (const p of lying) {
      const left = p.crop & ~(play?.taken(p) ?? 0)
      rest(p).forEach((stick, i) => {
        const mesh = meshes[(i + Math.floor(p.seed * 8)) % 2]
        if (!(left & 1 << i) || mesh.count === count) return
        tilt.set(0, stick.a, stick.slope)
        matrix.compose(at.set(stick.x, stick.y, stick.z), turn.setFromEuler(tilt), size.setScalar(stick.size))
        mesh.setMatrixAt(mesh.count++, matrix)
      })
    }
    for (const mesh of meshes) {
      mesh.visible = mesh.count > 0
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}
