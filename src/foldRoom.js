import * as T from 'three'
import { part, merge, solid } from './foodParts.js'
import { foldRoom, foldInside } from './foldRoomPlan.js'
import { story } from './gameMode.js'

const { PI, sin, cos } = Math, tau = PI * 2, sides = [-1, 1]
const ink = 0x0b1125, steel = 0x404c54, concrete = 0xb2aa94, rust = 0x7f5033
const cream = 0xfff5de, lilac = 0xc4a6ff, ice = 0x38ffef, rose = 0xff458a, gold = 0xffb735
const box = (x, y, z, w, h, d, tint, roll = 0) =>
  part(new T.BoxGeometry(w, h, d).rotateZ(roll).translate(x, y, z), tint)
const bead = (x, y, z, r, tint, d = r) =>
  part(new T.SphereGeometry(1, 10, 6).scale(r, r, d).translate(x, y, z), tint)
const hoop = (r, diameter, tint, n = 48) => part(new T.TorusGeometry(r, diameter / 2, 6, n), tint)
const wire = (r, tint, ...path) => part(new T.TubeGeometry(
  new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p))), path.length * 3, r, 6), tint)
function mesh(group, pieces, material, x = 0, y = 0, z = 0) {
  const item = new T.Mesh(merge(pieces), material)
  item.position.set(x, y, z)
  group.add(item)
  return item
}

function cabinet(group, prepare) {
  const outside = new T.MeshLambertMaterial({ vertexColors: true })
  prepare(outside)
  const panels = [
    box(0, 1.52, 2.9, 7, 3.12, .2, concrete),
    box(0, 2.79, -2.9, 2.4, .62, .2, concrete),
    box(0, 3.1, 0, 7.88, .16, 6.88, 0x726c61),
    box(0, 3.17, 0, 7.91, .06, 6.91, steel),
    box(0, 2.545, -3.6, 4, .13, 1.2, steel),
    box(0, .027, -3.27, 2.66, .075, .58, 0x979284),
  ]
  for (let i = -19; i <= 19; i++)
    panels.push(box(i / 10, 2.62, -3.6, .06, .018, 1.18, 0x90948c))
  for (const side of sides) {
    const x = side * 3.4
    panels.push(
      box(x, 1.52, 0, .2, 3.12, 5.61, concrete),
      box(side * 2.35, 1.52, -2.9, 2.3, 3.12, .2, concrete),
      box(side * 3.44, .26, 0, .2, .58, 6.07, 0x78705b),
      box(side * 2.35, .26, -2.95, 2.3, .58, .18, 0x78705b),
      box(side * 1.24, 1.24, -3.02, .11, 2.48, .12, steel),
      box(side * 2.83, 1.95, -3.03, .86, .72, .09, 0x303534),
      box(side * 1.9, 2.55, -3.62, .085, .15, 1.24, rust),
      box(side * 3.32, 1.5, -3.08, .068, 3, .07, steel),
    )
    for (let i = 0; i < 8; i++) panels.push(box(side * 2.83, 1.66 + i * .083, -3.09, .85, .05, .055, 0x656e63))
    for (let i = -2; i <= 2; i++) {
      panels.push(box(side * 3.507, 1.78, i * 1.2, .02, 2.51, .023, 0x716f60))
      panels.push(box(side * 3.37, 1.85 + i * .55, -3.084, .135, .04, .098, rust))
    }
    panels.push(box(side * 1.85, 1.48, -3.03, .32, 1.9, .069, 0x717163))
    panels.push(box(side * 1.85, 1.49, -3.07, .135, 1.78, .03, ink))
  }
  mesh(group, panels, outside)
  const lamps = new T.MeshBasicMaterial({ vertexColors: true })
  const leaves = sides.map(side => {
    const parts = [
      box(side * .6, 1.24, -2.898, 1.196, 2.48, .095, 0x466263),
      box(side * .061, 1.24, -2.954, .1, 2.48, .016, 0x365253),
      box(side * .61, .235, -2.951, 1.16, .28, .012, 0x394c49),
    ]
    for (let i = 0; i < 5; i++) parts.push(box(side * (.2 + .207 * i), 1.385, -2.95, .041, 1.89, .022, 0x5e7470))
    for (const y of [.48, 1.31, 2.27]) parts.push(box(side * .6, y, -2.967, 1.08, .06, .016, 0x375458))
    const leaf = mesh(group, parts, outside)
    if (side === 1) {
      const sign = [
        box(.63, 1.77, -2.98, .51, .53, .02, 0xe9c071),
        hoop(.071, .021, ink, 20).scale(1.4, .71, 1).translate(.63, 1.801, -2.996),
        bead(.63, 1.801, -2.999, .031, ink, .011),
        box(.63, 1.694, -2.999, .256, .025, .01, ink),
      ]
      for (const side of sides) sign.push(box(.63 + .105 * side, 1.799, -3, .02, .235, .013, ink, -.16 * side))
      sign.push(box(.731, 1.642, -3, .02, .128, .014, ink), box(.629, 1.592, -3, .223, .041, .015, ink))
      mesh(leaf, sign, outside)
    }
    return leaf
  })
  const tumblers = sides.map((side, i) => mesh(group, [
    box(0, 0, 0, .12, .24, .04, i ? rose : ice),
    hoop(.085, .026, cream, 16).translate(0, 0, -.033),
  ], lamps, side * 1.85, .84, -3.11))
  return (slide, s) => {
    for (let i = 0; i < 2; i++) {
      leaves[i].position.x = sides[i] * 1.2 * slide
      tumblers[i].position.y = (i ? s.strandPower : s.strandLatch) ? 2.17 : .84
    }
  }
}

// The sealed side has its own light. View rays cross the faces continuously,
// so backing into a corner doesn't put a crease in the sky.
function lining(group, bloom) {
  const walls = new T.ShaderMaterial({
    uniforms: { bloom },
    vertexShader: `
      varying vec3 at, ray;
      void main() {
        at = position;
        ray = (modelMatrix * vec4(position, 1.)).xyz - cameraPosition;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 at, ray;
      uniform float bloom;
      void main() {
        vec3 n = normalize(ray);
        vec3 axis = normalize(vec3(.55, .38, .81));
        float f = distance(axis, n);
        float arc = 1. - smoothstep(.31, .314, f);
        float ring = abs(f - .312);
        float ribbon = n.y - .36*n.x - .11*n.z + .16;
        vec3 dusk = mix(vec3(.003,.004,.021), vec3(.051,.022,.19), .5+.5*n.y);
        dusk += vec3(.076,.135,.15) * exp(-abs(ribbon)*4.);
        dusk += vec3(.96,.33,.15) * exp(-ring*13.);
        dusk = mix(dusk, vec3(.035,.009,.07), arc);
        dusk += vec3(.98,.74,.39)*exp(-ring*155.);
        float band = abs(ribbon - .16);
        dusk += vec3(.44,.93,1.)*(.11*exp(-band*24.) + .54*exp(-band*320.));
        vec3 grid = 94.*n;
        float star = fract(sin(dot(floor(grid), vec3(25.61,12.11,5.22)))*815.46);
        dusk += (1.-smoothstep(.025,.136,length(fract(grid)-.5))) * step(.55,star);
        vec3 enamel = vec3(.005,.008,.025);
        enamel += mix(vec3(.08,.015,.06), vec3(0.,.091,.12), smoothstep(-2., 2., at.x))
          * pow(.5+.5*cos(at.y*2.6 + 1.42*at.z), 2.);
        vec2 uv = at.xy - vec2(0.,1.66);
        float halo = length(uv);
        enamel += vec3(.14,.045,.19) * exp(-abs(halo-1.2)*2.7) * smoothstep(2.1,2.7,at.z);
        gl_FragColor = vec4(mix(enamel, dusk, bloom), 1.);
        #include <colorspace_fragment>
      }`,
  })
  mesh(group, [
    box(0, 1.52, 2.799, 6.61, 3.03, .02, ink),
    box(0, 3.016, 0, 6.62, .02, 5.62, ink),
    ...sides.flatMap(s => [
      box(3.298*s, 1.52, 0, .02, 3.03, 5.6, ink),
      box(2.25*s, 1.52, -2.795, 2.1, 3.03, .02, ink),
    ]),
    box(0, 2.75, -2.795, 2.4, .54, .02, ink),
  ], walls)
}

// A second highlight runs under the glaze, brightest near the silhouette.
function glaze(bloom) {
  return new T.ShaderMaterial({
    vertexColors: true, uniforms: { bloom }, side: T.DoubleSide,
    vertexShader: `
      varying vec3 tint, slope, eye;
      void main(){
        tint = color;
        eye = -(modelViewMatrix * vec4(position,1.)).xyz;
        slope = normalMatrix * normal;
        gl_Position = projectionMatrix * vec4(-eye,1.);
      }`,
    fragmentShader: `
      varying vec3 tint, slope, eye;
      uniform float bloom;
      void main(){
        vec3 n = normalize(slope), e = normalize(eye);
        vec3 ray = reflect(-e,n);
        float shell = pow(1.-min(1.,abs(dot(e,n))), 2.);
        float band = .5+.5*cos(11.*ray.y - 3.*ray.x + 3.*bloom);
        vec3 film = mix(vec3(.02,.88,1.),vec3(1.,.17,.52),.5+.5*sin(ray.x*5.3-ray.y*3.1));
        vec3 light = tint * (.54 + .24*n.y + .27*ray.y + .45*band);
        light += film * (.47*shell + .2*pow(band,6.));
        light += .55*pow(abs(dot(ray,normalize(vec3(.5,.64,.55)))),26.);
        gl_FragColor = vec4(light, 1.);
        #include <colorspace_fragment>
      }`,
  })
}

function pedestal(group, glaze, lights) {
  const plinth = [
    box(0, .04, -.02, 6.6, .042, 5.62, ink),
    solid([[0, 1.13], [.08, 1.22], [.17, 1.15], [.21, .93], [.27, .82], [.35, .47], [.57, .26], [.65, .33], [.67, 0]], lilac, 52).translate(0, 0, 1.6),
    solid([[.18, .24], [.23, .28], [.36, .13], [.95, .059], [1.12, .18], [1.17, .07]], cream, 18).translate(0, 0, .65),
    hoop(.229, .052, cream).translate(0, 1.18, .61),
    bead(0, 1.18, .58, .224, ink, .14),
  ]
  const markings = [
    hoop(.19, .012, cream).translate(0, 1.18, .48),
    hoop(.156, .018, gold).translate(0, 1.18, .45),
    hoop(.098, .02, gold).translate(0, 1.18, .442),
    bead(0, 1.18, .432, .07, gold, .039),
  ]
  for (const side of sides) {
    const hue = side > 0 ? rose : ice
    for (let i = 0; i < 4; i++) {
      const y = .068, x = side * (.66 + i * .075)
      markings.push(
        wire(.011, i % 2 ? cream : hue, [x, y, -2.81], [x, y, -1.85], [x + side * .64, y, -.79], [x + side * 1.18, y, 1.62]),
        box(0, 0, 0, .272, .013, .03, hue).rotateY(side * .44).translate(side * .13, y, -.8 - i * .57),
      )
    }
    for (let i = 0; i < 6; i++) {
      const z = 2.27 - i * .91, k = side * (i + 1)
      plinth.push(wire(.043, i % 2 ? 0x725eae : 0x4c749a, [side * 2.21, .064, z],
        [side * 3.03, .18, z + .19], [side * 3.17, 1.79, z + .31],
        [side * 2.96, 2.76, z + .11], [side * 1.4, 2.97, z + .57]))
      markings.push(bead(side * 3.1, 1.6 + .51 * sin(k), z + .3, .049, hue))
    }
    markings.push(box(1.182 * side, 1.265, -2.842, .025, 2.42, .06, hue))
  }
  for (const r of [.54, .91, 1.11]) markings.push(hoop(r, .025, r === .91 ? ice : gold).rotateX(PI / 2).translate(0, r === .54 ? .34 : .224, 1.6))
  mesh(group, plinth, glaze)
  mesh(group, markings, lights)
}

function chair() {
  const parts = [
    box(0, 0, 0, .30, .048, .29, 0xff9850),
    box(0, .26, .14, .311, .115, .041, gold),
    box(0, .263, .117, .18, .029, .01, 0xa44f19),
  ]
  for (const side of sides) {
    parts.push(box(.118 * side, .02, .123, .033, .541, .03, cream),
      box(.126 * side, -.127, -.12, .03, .254, .03, cream, side * .095),
      box(.121 * side, -.11, 0, .022, .023, .235, cream))
  }
  return merge(parts)
}

function clockwork(group, glaze, lights) {
  const x = 0, y = 1.66, z = 1.57
  const seat = chair()
  const crown = [], scale = [], hairs = []
  for (let i = 0; i < 10; i++) {
    const a = i * tau / 10
    crown.push(seat.clone().rotateY(.6).rotateX(.17).translate(0, 1.03, 0).rotateZ(a))
    scale.push(hoop(.061, .022, i % 2 ? gold : cream, 12).translate(0, .745, 0).rotateZ(a))
  }
  for (let i = 0; i < 74; i++) {
    const a = i * tau / 74
    scale.push(box(0, .688, -.145, .009, i % 3 ? .026 : .068, .009, i < 37 ? ice : rose).rotateZ(a))
  }
  for (let i = 0; i < 4; i++) {
    const petal = new T.CatmullRomCurve3([
      new T.Vector3(.21, .14, 0), new T.Vector3(.54, 1.14, -.24),
      new T.Vector3(1.29, 1.19, .18), new T.Vector3(1.97, .64, .21),
      new T.Vector3(2.72, 1.15, 0),
    ])
    const g = new T.TubeGeometry(petal, 36, .092, 10)
    const { position, uv } = g.attributes, spot = new T.Vector3()
    for (let j = 0; j < position.count; j++) {
      const t = uv.getX(j)
      spot.fromBufferAttribute(position, j).lerp(petal.getPointAt(t), 1 - sin(PI * t) ** .66)
      position.setXYZ(j, spot.x, spot.y, spot.z)
    }
    g.computeVertexNormals()
    hairs.push(part(g.scale(i % 2 ? -1 : 1, i < 2 ? 1 : -1, 1), i % 2 ? cream : lilac))
  }
  mesh(group, hairs, glaze, x, y, z + .48)
  const orbit = mesh(group, crown, glaze, x, y, z)
  const ticks = mesh(group, scale, lights, x, y, z)
  const hoops = sides.map(side => mesh(group, [
    hoop(.84, .015, side === 1 ? ice : rose, 70),
    bead(.84, 0, 0, .052, gold), bead(.79, .28, 0, .028, cream),
  ], lights, x, y, z))
  const shell = sides.map(() => mesh(group, [
    part(new T.SphereGeometry(.573, 42, 18, 0, tau, 0, PI * .463), cream),
    hoop(.575, .041, lilac).rotateX(PI / 2).translate(0, .067, 0),
    hoop(.54, .042, ink).rotateX(PI / 2).translate(0, .097, 0),
  ], glaze, x, y, z))
  const person = [
    bead(0, .158, 0, .094, 0xf8be8c),
    bead(0, .204, .017, .096, ink),
    box(0, -.038, 0, .227, .241, .138, 0x27b3ca),
    box(0, -.031, -.071, .018, .203, .015, gold),
  ]
  for (const side of sides) {
    person.push(
      box(side * .064, -.265, 0, .077, .242, .083, 0x594ab5, .067 * side),
      box(side * .074, -.396, -.02, .097, .067, .149, cream),
      box(side * .15, .109, 0, .062, .266, .078, 0x27b3ca, -.31 * side),
      bead(side * .192, .238, 0, .04, 0xffbc7c), bead(side * .04, .154, -.088, .014, ink),
    )
  }
  const man = mesh(group, person, lights, x, y, z)
  const hat = mesh(group, [seat.clone().scale(1.31, 1.31, 1.31).rotateZ(PI)], glaze, x, y, z)
  return (t, b) => {
    orbit.rotation.set(.16 * sin(t * .34), .32 * cos(t * .41), t * .18)
    ticks.rotation.z = -t * .3
    man.visible = hat.visible = b > .001
    man.rotation.y = .28 + .51 * sin(t * .64)
    hat.rotation.y = man.rotation.y + .32
    hat.position.y = y + .81 - .5 * b + .012 * (1 + sin(t * 2.3))
    for (let i = 0; i < 2; i++) {
      const side = sides[i]
      shell[i].position.y = y + side * (b * .72 + .008)
      shell[i].position.z = z + .51 * b
      shell[i].rotation.set(i ? 0 : PI, .23 * t, .139 * sin(t * .75) + side * .83 * b)
      hoops[i].rotation.set(.59 + .42 * sin(t * .29), side * .47, side * (.83 + t * .58))
    }
  }
}

function chamber(root) {
  const group = new T.Group(), bloom = { value: 0 }
  const enamel = glaze(bloom), lights = new T.MeshBasicMaterial({ vertexColors: true })
  lining(group, bloom)
  pedestal(group, enamel, lights)
  const clock = clockwork(group, enamel, lights)
  root.add(group)
  return (visible, t, b) => {
    group.visible = visible
    if (!visible) return
    bloom.value = b
    clock(t, b)
  }
}

export function foldRoomView(scene, reduced, prepare) {
  let root, draw, inside
  return (s, time) => {
    const d = (s.x - foldRoom.x) ** 2 + (s.z - foldRoom.z) ** 2
    const near = story() && s.mode === 'walk' && d < 155 ** 2
    if (root) root.visible = near
    if (!near) return
    if (!root) {
      root = new T.Group()
      root.position.set(foldRoom.x, foldRoom.y, foldRoom.z)
      draw = cabinet(root, prepare)
      scene.add(root)
    }
    const slide = s.foldSlide ?? Number(!!s.foldOpen)
    draw(slide, s)
    const visible = d < 52 ** 2 && (slide > 0 || foldInside(s.x, s.z))
    if (visible && !inside) inside = chamber(root)
    inside?.(visible, reduced ? 0 : time, s.foldBloom ?? Number(!!s.foldOn))
  }
}

// Seat the prop just on the near side of the impact. It never touches the
// physics of a shot or extends the path that can be reeled in.
export function chairView(scene, reduced) {
  const pool = []
  let shape, paint, count = 0
  return (shots, seconds = 0) => {
    let used = 0
    for (const { from, to, kind, edge, progress = 1, edgeProgress = .4 } of shots) {
      if (!edge || progress < 1 || !story()) continue
      if (!shape) {
        shape = chair()
        paint = new T.MeshBasicMaterial({ vertexColors: true })
      }
      const item = pool[used++] ??= mesh(scene, [shape], paint)
      const side = kind === 'hook' ? -1 : 1
      const a = Math.atan2(from.x - to.x, from.z - to.z)
      const t = reduced ? 1 : Math.min(1, edgeProgress * 3.5)
      const swing = reduced ? 0 : .42 * sin(seconds * 6) * (1 - edgeProgress)
      const offset = side * (.28 + .22 * t)
      item.visible = true
      item.position.set(to.x + offset * cos(a) + .44 * sin(a), to.y + .1 + .24 * sin(t * PI),
        to.z - offset * sin(a) + .44 * cos(a))
      item.rotation.set(.24, a + PI + .61 * side, side * (PI * (.5 + .5 * t) + swing), 'YXZ')
      item.scale.setScalar(1.36 * (.4 + .6 * t))
    }
    for (let i = used; i < count; i++) pool[i].visible = false
    count = used
  }
}
