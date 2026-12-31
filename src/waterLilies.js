import * as T from 'three'
import { waterField } from './swimming.js'
import { laterShape } from './warmUp.js'

// Small colonies outside the reeds. The gaps between them leave the path
// down to the pond, the bridge and the open channel clear.
const pondBeds = [
  [1980, 172.1], [1978, 171.4], [1975.5, 170], [1988, 174.8], [1991, 177.2],
  [1962.8, 178.4], [1966, 185.2], [1978, 192.7], [2009, 203.6], [2012, 203.5],
  [2022, 185], [2021.4, 182],
]
const lakeBeds = [
  [274.2, -100.5], [272, -107.3], [274.1, -110], [262, -120], [269, -128],
  [252, -156], [251, -157.6], [262, -184], [247, -214], [235, -227],
  [240, -256], [224, -246], [255, -185], [237, -286], [270, -366], [262, -371], [196, -312],
]

export function lilyBeds(lake, garden) {
  const water = waterField([lake])
  let seed = 71045
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pads = []
  for (const [u, v] of garden ? pondBeds : lakeBeds) {
    const angle = rand() * Math.PI
    const count = 17 + Math.floor(26 * rand())
    for (let i = 0; i < count; i++) {
      const a = angle + 2.4 * i, reach = 0.235 * Math.sqrt(i) * (0.84 + rand() * 0.58)
      const x = u + Math.sin(a) * reach, z = v + Math.cos(a) * reach * 0.74
      const r = 0.079 + rand() * 0.109
      if (!(water(x, z)?.depth > 0.03) || [[0, r], [0, -r], [r, 0], [-r, 0]].some(([a, b]) => !water(x + a, z + b))) continue
      if (pads.some(p => (x - p.x) ** 2 + (z - p.z) ** 2 < (r + p.r + 0.022) ** 2)) continue
      pads.push({ x, z, r, yaw: rand() * 6.28, tint: rand(), flower: !i || rand() < 0.084 })
    }
  }
  return pads
}

// One indexed mesh per stretch of water. Keep the centre of each leaf
// fixed so its notch, rim and flower all ride the same small ripple.
function bedGeometry(lake, garden) {
  const positions = [], colours = [], roots = [], index = []
  for (const { x, z, r, yaw, tint, flower } of lilyBeds(lake, garden)) {
    function vertex(dx, h, dz, colour, light, bloom = 0) {
      positions.push(x + dx, h, z + dz)
      colours.push(colour.r * light, colour.g * light, colour.b * light)
      roots.push(x, z, tint, bloom)
      return positions.length / 3 - 1
    }
    const leaf = new T.Color(0x396339).lerp(new T.Color(0x8f9e44), tint)
    const base = vertex(0, 0.01, 0, leaf, 0.46)
    for (let i = 0; i <= 24; i++) {
      const a = i * (Math.PI * 2 - 0.34) / 24, b = a + yaw
      const length = r * (0.89 - 0.18 * Math.cos(a + 0.17) + 0.04 * Math.sin(4 * a))
      const dx = Math.cos(b) * length, dz = Math.sin(b) * length
      const light = (i % 2 ? 0.89 : 1.15) + 0.17 * Math.cos(b)
      const j = vertex(dx * 0.91, 0.011, dz * 0.91, leaf, light)
      vertex(dx, 0.014 + 0.005 * Math.sin(3 * a + tint), dz, leaf, light * 1.22)
      if (i) index.push(base, j, j - 2, j - 2, j, j + 1, j - 2, j + 1, j - 1)
    }
    if (!flower) continue
    const ivory = new T.Color(0xfffce6), gold = new T.Color(0xffb621)
    for (let k = 0; k < 3; k++) {
      const size = [0.096, 0.067, 0.029][k] * (0.74 + tint * 0.35)
      const ink = k === 2 ? gold : ivory
      for (let i = 0; i < 9; i++) {
        const a = yaw + i * 6.283 / 9 + k * 0.35, c = Math.cos(a), s = Math.sin(a)
        const petal = (t, side, h, light) => vertex(
          size * (c * t - s * side), h, size * (s * t + c * side), ink, light, 1,
        )
        const height = [0.055, 0.084, 0.071][k] + 0.01 * Math.sin(a * 4)
        const j = petal(0, 0, k === 2 ? 0.063 : 0.018, 0.64)
        petal(0.57, -0.23, height * 0.76, 0.8)
        petal(0.62, 0, height * 0.66, 0.98)
        petal(0.57, 0.23, height * 0.76, 0.88)
        petal(1, 0, height, 1)
        index.push(j, j + 2, j + 1, j, j + 3, j + 2, j + 1, j + 2, j + 4, j + 2, j + 3, j + 4)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setAttribute('root', new T.Float32BufferAttribute(roots, 4))
  geometry.setIndex(index)
  return geometry
}

export function waterLilies(scene, season, breeze, pond, lake) {
  const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
  mat.onBeforeCompile = s => {
    s.uniforms.clock = breeze
    s.uniforms.season = season
    s.vertexShader = 'attribute vec4 root; uniform float clock; uniform vec3 season;\n' +
      s.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float wave=sin(dot(root.xy,vec2(1.27,-2.4))+clock*1.56);
        vec2 p=position.xz-root.xy;
        float size=1.-.37*season.x-.16*season.y;
        if((root.w>.5 && season.x+season.y>.5) || root.z<.32*season.y) size=0.;
        size*=1.-smoothstep(34.,55.,distance(cameraPosition.xz,root.xy));
        transformed.xz=root.xy+p*size+vec2(.005,.003)*wave;
        transformed.y=position.y*size+wave*(.003+p.x*.016);
        vColor.rgb=mix(vColor.rgb,vec3(.33,.135,.026)*(.48+root.z),season.y*.73);
        vColor.rgb*=vec3(1.)+vec3(.14,.22,.01)*season.x;
      `)
  }
  function bed(lake, garden) {
    if (!lake) return
    const mesh = new T.Mesh(laterShape({ color: 3, root: 4 }), mat)
    mesh.position.y = lake[0]
    mesh.visible = false
    scene.add(mesh)
    return distance => {
      mesh.visible = !season.value.z && distance < (garden ? 100 : 156)
      if (mesh.visible && !mesh.geometry.index) mesh.geometry = bedGeometry(lake, garden)
    }
  }
  const garden = bed(pond, true), railway = bed(lake, false)
  return (x, z) => {
    garden?.(Math.hypot(x - 1990, z - 185))
    railway?.(Math.hypot(x - 257, z + 194))
  }
}
