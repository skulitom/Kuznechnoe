import * as T from 'three'
import { carPlan } from './carPlan.js'
import { cell, drawParts, dull, rack, shell, towBar, trim, wheels } from './carShape.js'
import { preparedDetail } from './cellMeshes.js'
import { parked } from './eastLayout.js'
import { cellKey } from './spatialBatches.js'
import { tipper } from './stationGardens.js'
import { lorries } from './stationRoadsPlan.js'

// The orange three-axle truck between the two timber sheds. Axles are
// placed from the local grade, including the slight fall towards the drive.
function parkedTipper({ frame, H, rod, shade }, { xz: [x, z], angle }) {
  const y = H(x, z)
  const { local: p, box } = frame(x, y, z, angle)
  const tyre = 0x272729, steel = 0x39393a, glass = 0x37474c, red = 0xb4391b
  shade(x, z, 4.46, 1.25, 2.12, angle)
  box(0, 0.92, 0, 6.94, 0.39, 1.86, steel)
  for (const u of [-2.54, -1.18, 2.25]) {
    rod(p(u, 0.5, -1), p(u, 0.5, 1), 0.124, steel)
    for (const k of [-1, 1]) {
      const q = p(u, 0, k)
      const h = H(q.x, q.z) - y + 0.531
      const hub = (a, b, r, c) => rod(p(u, h, k * a), p(u, h, k * b), r, c)
      hub(u < 0 ? 0.49 : 0.82, 1.19, 0.545, tyre)
      hub(1.18, 1.21, 0.324, 0x696561)
      hub(1.20, 1.24, 0.247, steel)
      hub(1.23, 1.27, 0.131, 0x7e7d78)
      shade(q.x, q.z, 0.69, 0.91, 0.36, angle)
    }
  }
  box(2.38, 1.66, 0, 2.16, 1.04, 2.34, red)
  box(2.36, 2.48, 0, 2.09, 0.71, 2.27, glass)
  box(2.36, 2.91, 0, 2.23, 0.164, 2.39, 0xd14a23)
  box(3.47, 0.97, 0, 0.19, 0.27, 2.42, steel)
  for (let i = 0; i < 5; i++) box(3.47, 1.24 + i * 0.092, 0, 0.062, 0.054, 1.53, tyre)
  box(3.42, 2.46, 0, 0.049, 0.76, 0.036, steel)
  box(-1.22, 1.34, 0, 4.52, 0.21, 2.27, 0x6d4436)
  for (const k of [-1, 1]) {
    box(3.575, 0.99, k * 0.96, 0.048, 0.164, 0.29, 0xe2d3bc)
    box(2.27, 1.15, k * 1.08, 1.39, 0.14, 0.34, steel)
    for (const u of [1.41, 1.96, 3.36]) box(u, 2.49, k * 1.109, 0.105, 0.74, 0.135, red)
    box(2.71, 1.65, k * 1.181, 1.36, 0.85, 0.035, 0xcb421c)
    box(2.18, 1.96, k * 1.206, 0.23, 0.064, 0.037, steel)
    rod(p(3.29, 2.75, k * 1.13), p(3.4, 2.69, k * 1.39), 0.026, steel)
    box(3.39, 2.48, k * 1.39, 0.088, 0.39, 0.21, tyre)
    box(-1.24, 1.98, k * 1.127, 4.51, 1.12, 0.11, red)
    for (let i = 0; i < 6; i++) box(-3.39 + i * 0.871, 1.98, k * 1.19, 0.131, 1.15, 0.1, 0xc94a20)
    box(-1.24, 2.55, k * 1.13, 4.59, 0.102, 0.19, 0x884630)
    box(-1.24 + 2.21 * k, 2.01, 0, 0.13, 1.19, 2.28, 0xa33419)
    box(-3.51, 1.14, 0.92 * k, 0.08, 0.17, 0.28, 0xb52a20)
  }
}

// The cars of the July photographs, about as large as there. No marks or logos
// from the source pictures. One of them can also be drawn by itself, to be pushed about.
// Each body is modelled once, and copied to where its cars stand.
const models = new Map()
const model = body => models.get(body) ?? models.set(body, {
  bodywork: shell(body), tyres: wheels(body), bars: rack(body), hook: towBar(body), far: [shell(body, true), wheels(body, true)],
}).get(body)
export function parkedCars({ scene, season, H, frame, rod, shade, assets, surface, cars = parked }) {
  if (cars === parked) for (const lorry of [tipper, ...lorries]) parkedTipper({ frame, H, rod, shade }, lorry)
  const areas = new Map()
  for (const [x, z, angle, colour, type, lift] of cars) {
    const plan = carPlan(x, z, angle, type, H, lift), { body, wheel, track } = plan, key = cellKey(x, z, 128)
    const dice = Math.abs(Math.round(x * 17 + z * 31))
    if (!areas.has(key)) areas.set(key, { near: [], far: [] })
    const car = { ...plan, x, z, dye: new T.Color(colour), plain: body.square || dice % 3 === 1, kind: body.square ? 0 : [0, 1, 1, 2][dice % 4] }
    const { bodywork, tyres, bars, hook, far } = model(body)
    areas.get(key).near.push([bodywork, car], [tyres, car, true], ...dice % 7 === 3 ? [[bars, car]] : [], ...dice % 9 === 4 ? [[hook, car]] : [])
    areas.get(key).far.push(...far.map(part => [part, car]))
    shade(x, z, body.nose + 1.24, 1.42, 1.93, angle)
    for (const u of [-wheel, wheel]) {
      shade(...plan.point(u, 0), 1.372, 0.782, 1.591, angle)
      for (const w of [-track, track]) shade(...plan.point(u, w), 0.68, 0.931, 0.397, angle)
    }
  }
  const material = coachwork(season, assets, surface)
  for (const { near, far } of areas.values()) {
    const all = [...near, ...far], count = all.reduce((n, [{ skins }]) => n + skins.length, 0)
    const geometry = new T.BufferGeometry(), Index = count > 65535 ? Uint32Array : Uint16Array
    const add = (name, size) => geometry.setAttribute(name, new T.BufferAttribute(new Float32Array(count * size), size)).attributes[name].array
    const position = add('position', 3), normal = add('normal', 3), color = add('color', 3), uv = add('uv', 2)
    let first = 0
    const lists = [near, far].map(list => {
      const index = new Index(list.reduce((n, [part]) => n + part.index.length, 0))
      let filled = 0
      for (const [part, { x, z, cosine: c, sine: s, grade, cross, twist, plane, dye, plain, kind }, rolls] of list) {
        for (const i of part.index) index[filled++] = first + i
        part.skins.forEach((skin, i) => {
          const j = 3 * first, k = 3 * i, u = part.position[k], h = part.position[k + 1], w = part.position[k + 2]
          position[j] = x + c * u - s * w
          position[j + 1] = plane(u, w) + h + (rolls ? twist * Math.sign(u * w) : 0)
          position[j + 2] = z + s * u + c * w
          const b = part.normal[k + 1], a = part.normal[k] - grade * b, d = part.normal[k + 2] - cross * b, l = Math.sqrt(a * a + b * b + d * d)
          normal[j] = (c * a - s * d) / l
          normal[j + 1] = b / l
          normal[j + 2] = (s * a + c * d) / l
          const raw = plain && skin.dye === 2, { r, g, b: blue } = raw ? trim : skin.dye ? dye : skin
          color[j] = r
          color[j + 1] = g
          color[j + 2] = blue
          uv[2 * first] = raw ? dull : part.uv[2 * i] + (rolls && !skin.u ? kind / 4 : 0)
          uv[2 * first++ + 1] = part.uv[2 * i + 1]
        })
      }
      return new T.BufferAttribute(index, 1)
    })
    geometry.setIndex(lists[0])
    const mesh = new T.Mesh(geometry, material)
    mesh.castShadow = mesh.receiveShadow = true
    preparedDetail(mesh, 0.105, lists[1])
    scene.add(mesh)
  }
}

// Paint, glass and rubber in one, with the weather on them.
function coachwork(season, assets, surface) {
  const material = new T.MeshPhongMaterial({ map: surface(4 * cell, 4 * cell, drawParts), vertexColors: true, shininess: 60, specular: 0x4a4e52, shadowSide: T.DoubleSide })
  material.userData.streetObjects = true
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { winterPaint: season, grit: { value: assets.rocky_gravel }, leaves: { value: assets.foliage } })
    shader.vertexShader = 'varying vec3 body;varying float incline;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      body=position;
      incline=normal.y;`)
    shader.fragmentShader = 'varying vec3 body;varying float incline;uniform sampler2D grit,leaves;uniform vec3 winterPaint;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `
      vec4 drawn=texture2D(map,vMapUv);
      bool glazed=vMapUv.x>1.5&&vMapUv.x<3.5,polished=vMapUv.x>3.5&&vMapUv.x<5.5;
      if(vMapUv.x<1.5)diffuseColor*=drawn;
      float snowy=0.;`)
      // A thin cap of snow on the roof and the bonnet, blown against the lower
      // edge of the windows, and salt with dirt along the sills.
      .replace('#include <alphamap_fragment>', `
      #include <alphamap_fragment>
      if(winterPaint.z>.01){
        float frost=texture2D(grit,body.xz*1.7+vec2(.33,.25)*body.y).g;
        float flakes=texture2D(grit,body.zy*2.63).r;
        float film=vMapUv.x>6.5?0.:smoothstep(.88,1.02,incline+.46*(frost-.202));
        float dust=smoothstep(.356,.62,frost+.43*flakes)*smoothstep(.1,.6,incline);
        float edge=glazed?smoothstep(.8,.976,vMapUv.y)*.445+(1.-smoothstep(.049,.14,vMapUv.y))*.852:0.;
        float low=vMapUv.x>3.5?1.-smoothstep(.25,.62,vMapUv.y+.2*(flakes-.3)):0.;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.35,.33)*(.73+frost),low*.5*winterPaint.z);
        snowy=clamp(.092*dust+film*.86+edge*(.301+1.12*frost),0.,1.)*winterPaint.z;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.808,.844)*(.764+.635*frost),snowy);
      }`)
      .replace('#include <specularmap_fragment>', `
      #include <specularmap_fragment>
      specularStrength=vMapUv.x>5.5?.12:(glazed?.2:1.)*(1.-snowy);`)
      // The panes and the paint mirror the sky above a line of trees.
      .replace('#include <opaque_fragment>', `
      if(glazed||polished){
        vec3 eye=normalize(vViewPosition),ray=reflect(-eye,normal)*mat3(viewMatrix);
        float grazing=pow(1.-saturate(dot(eye,normal)),4.);
        float twigs=texture2D(leaves,vec2(.31*(ray.x+ray.z)+.1,.27*ray.y+.35),4.).a;
        float open=smoothstep(.05,.62,ray.y-.3*twigs);
        vec3 sky=mix(vec3(.05,.062,.05),mix(vec3(.62,.7,.76),vec3(.34,.46,.6),ray.y),open);
        outgoingLight+=sky*(glazed?.1+.7*grazing:.03+.34*grazing)*(1.-snowy);
      }
      #include <opaque_fragment>`)
  }
  return material
}
