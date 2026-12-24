import * as T from 'three'
import { bumped, minerals, rockOrder, weathering } from './granite.js'
import { indexedNormals } from './meshNormals.js'
import { stonesOf, tops } from './summitPlan.js'

const { sin, cos, PI, min } = Math
// Tins that tea and biscuits came in, faded by the weather.
const tins = [0x4f7358, 0x9c4634, 0x3d6179, 0xb08d45].map(hex => new T.Color(hex)), dull = new T.Color(0x9da2a1)
const corners = 7

// A flat stone as it breaks along its layers: straight sides, sharp corners, a chipped upper edge.
function slab(out, base, { x, y, z, yaw, lean, way, w, h, d, hue }, ground) {
  const first = out.position.length / 3, chance = k => { const v = sin(91.7 * hue + 12.9 * k) * 437.5; return v - Math.floor(v) }
  const across = Math.tan(lean)
  for (const [level, size] of [[-.5, .95], [.22, 1], [.5, .9]]) for (let i = 0; i < corners; i++) {
    const a = (i + .55 * (chance(i) - .5)) / corners * 2 * PI
    // Nearer to a brick than to a coin.
    const r = .5 * min(1.16, 1 / Math.max(Math.abs(cos(a)), Math.abs(sin(a)))) * (.8 + .22 * chance(i + 9)) * (size - (level > .4 ? .12 * chance(i + 20) : 0))
    const u = r * w * cos(a), v = r * d * sin(a)
    const X = u * cos(yaw) + v * sin(yaw), Z = v * cos(yaw) - u * sin(yaw)
    // Leaning a little out from the middle, as they lie in a real pile.
    out.position.push(base.x + x + X, ground + y + level * h - across * (X * sin(way) + Z * cos(way)), base.z + z + Z)
    // Hardly any light gets in between the courses, so a stone is dark at its lower edge.
    out.paint.push(255 * hue, level < 0 ? 255 : 0, 0, 0)
  }
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < corners; i++) {
    const a = first + ring * corners + i, b = first + ring * corners + (i + 1) % corners
    out.index.push(a, a + corners, b, b, a + corners, b + corners)
  }
  for (let i = 1; i < corners - 1; i++) {
    out.index.push(first, first + i, first + i + 1)
    out.index.push(first + 2 * corners, first + 2 * corners + i + 1, first + 2 * corners + i)
  }
}
function box(out, base, { x, y, z, yaw, w, h, d }, ground, color, rise = 0) {
  const first = out.position.length / 3
  for (const v of [-.5, .5]) for (const [a, b] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) {
    const X = a * w * cos(yaw) + b * d * sin(yaw), Z = b * d * cos(yaw) - a * w * sin(yaw)
    out.position.push(base.x + x + X, ground + y + rise + v * h, base.z + z + Z)
    out.paint.push(...color.toArray().map(c => Math.round(255 * c)), 255)
  }
  for (const [a, b, c, e] of [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]])
    out.index.push(first + a, first + b, first + c, first + a, first + c, first + e)
}

export function cairnGeometry(ground) {
  const out = { position: [], paint: [], index: [] }
  tops.forEach((top, i) => {
    const { stones, tin } = stonesOf(i), level = ground(top.x, top.z)
    // The outer stones of the lowest course follow the rock, a finger deep in it.
    for (const stone of stones) {
      const low = stone.y < .1 ? min(level, ground(top.x + stone.x, top.z + stone.z)) - level - .04 : 0
      slab(out, top, low ? { ...stone, y: stone.y + low / 2, h: stone.h - low } : stone, level)
    }
    box(out, top, tin, level, tins[tin.colour])
    // The lid sits over the edge, bare metal along the seam.
    box(out, top, { ...tin, w: tin.w + .008, d: tin.d + .008, h: .008 }, level, dull, .012)
    box(out, top, { ...tin, w: tin.w + .008, d: tin.d + .008, h: .03 }, level, tins[tin.colour], .031)
  })
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(out.position, 3))
  geometry.setAttribute('paint', new T.Uint8BufferAttribute(out.paint, 4, true))
  geometry.setIndex(out.index)
  indexedNormals(geometry)
  return geometry
}

// The granite of the cliffs, with snow on it in winter. Every stone has its own grain.
function cairnMaterial(season, assets) {
  const mat = new T.MeshLambertMaterial({ flatShading: true })
  mat.userData.rock = true
  mat.onBeforeCompile = s => {
    minerals(s, assets)
    s.uniforms.season = season
    s.vertexShader = 'attribute vec4 paint; varying vec4 cairnPaint;\n' + s.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      rockP=position; rockN=normal; cairnPaint=paint;`)
    s.fragmentShader = 'varying vec4 cairnPaint; uniform vec3 season;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `
      vec3 flatN=normalize(cross(dFdx(rockP),dFdy(rockP)));
      float dist=vViewPosition.z;
      vec3 grain=rockP+cairnPaint.r*vec3(37.,11.,23.);
      vec3 stone=weathered(granite(grain,flatN,.1,season.z,dist),.2+.6*cairnPaint.r,grain,flatN,0.,grain.x+grain.z,.5,0.,season,dist);
      // Scratched paint, and rust where it has gone.
      float worn=texture2D(crust,rockP.xy*1.9+rockP.z).g;
      vec3 tin=mix(cairnPaint.rgb,vec3(.16,.075,.035),smoothstep(.46,.6,worn))*(.7+.8*worn);
      // Dark gneiss between pale granite, as the stones came to hand. That tells the pile from the
      // rock it stands on. The snow on them is the same.
      stone=mix(vec3(1.03,1.,.95)*dot(stone,vec3(.3,.55,.15)),stone,.45+.4*season.z);
      stone*=mix(.46+1.24*cairnPaint.r,1.,.85*season.z)*(1.-.72*cairnPaint.g*cairnPaint.g);
      diffuseColor.rgb=mix(stone,tin,step(.5,cairnPaint.a));`)
      .replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      if(cairnPaint.a<.5)${bumped('flatN')}`)
      .replace('void main() {', weathering + 'void main() {')
  }
  mat.customProgramCacheKey = () => 'cairns'
  return mat
}

// All of them in one mesh, so they take a single draw call.
export function cairns(scene, ground, season, assets) {
  const mesh = new T.Mesh(cairnGeometry(ground), cairnMaterial(season, assets))
  mesh.name = 'cairns'
  mesh.castShadow = mesh.receiveShadow = true
  mesh.renderOrder = rockOrder
  mesh.matrixAutoUpdate = false
  scene.add(mesh)
  return mesh
}
