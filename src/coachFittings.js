import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Interior light is local to the carriage. The two continuous diffusers
// give a soft highlight on vinyl, even when the station is dark.
export function cabinMaterial(day) {
  const mat = new T.MeshBasicMaterial()
  mat.userData.cabin = true
  mat.onBeforeCompile = shader => {
    shader.uniforms.skyFill = day
    const varyings = 'varying vec3 coachN, coachP, coachView;\n'
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      mat3 axes=mat3(instanceMatrix);
      coachP=(instanceMatrix*vec4(position,1.)).xyz;
      coachN=normalize(axes*(normal/vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]))));
      coachView=(-(modelViewMatrix*vec4(coachP,1.)).xyz)*mat3(modelViewMatrix);
    `)
    shader.fragmentShader = varyings+'uniform float skyFill;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 n=normalize(coachN);
      vec3 v=normalize(coachView);
      float y=coachP.y;
      float w=abs(coachP.z);
      float bank=smoothstep(.24,1.05,w);
      float occlusion=mix(.44,1.,smoothstep(-.05,.76,y));
      float light=.64+.23*n.y+.075*n.x;
      light+=skyFill*(.09+.46*bank)*smoothstep(.05,1.1,y)*(1.-smoothstep(1.85,2.4,y));
      float glow=exp(-6.8*abs(w-.62))*smoothstep(2.24,2.53,y);
      light+=.51*smoothstep(2.14,2.55,y)+glow*.49;
      vec3 r=reflect(-v,n);
      float gleam=pow(max(0.,r.y*.86+abs(r.z)*.508),18.)*.095;
      gleam+=skyFill*.105*pow(abs(r.z),14.)*smoothstep(.32,.9,y);
      float floorFade=smoothstep(-.01,.07,y);
      float pools=.84+.13*cos(coachP.x*3.08)+.035*cos(coachP.x*16.);
      float grain=fract(sin(dot(floor(coachP.xz*245.),vec2(12.9,19.7)))*4375.);
      float floorLight=(1.04-.77*bank)*(pools+.19*grain);
      outgoingLight=outgoingLight*mix(floorLight,light*occlusion,floorFade)+
        vec3(1.,.96,.89)*(gleam+.036*glow)*floorFade;
      #include <opaque_fragment>
    `)
  }
  return mat
}

// The carriage material uses local position and normal only. Share
// vertices across upholstery seams without smoothing sharp edges.
function indexed(shape) {
  shape.deleteAttribute('uv')
  return mergeVertices(shape, 1e-6)
}

// At a distance each rounded edge is less than two pixels wide. Keep
// the six broad faces, one bevel along each edge and a cap at each corner.
// Sharing their vertices lets the cabin light follow the curve as before.
function upholstery(width, height, depth, radius, distant, segments = 1) {
  if (!distant) return new RoundedBoxGeometry(width, height, depth, segments, radius)
  const shape = new T.BoxGeometry(width, height, depth)
  const { position, normal } = shape.attributes, faces = [...shape.index.array]
  const corners = Array.from({ length: 8 }, () => [])
  for (let i = 0; i < position.count; i++) {
    const p = new T.Vector3().fromBufferAttribute(position, i)
    const corner = (p.x > 0 ? 1 : 0) + (p.y > 0 ? 2 : 0) + (p.z > 0 ? 4 : 0)
    for (let axis = 0; axis < 3; axis++) {
      if (normal.getComponent(i, axis)) corners[corner][axis] = i
      else position.setComponent(i, axis, p.getComponent(axis) - Math.sign(p.getComponent(axis)) * radius * .8)
    }
  }
  // Each edge has one end with an even number of positive coordinates.
  // Cap those corners and their opposites with reversed winding.
  for (const i of [0, 3, 5, 6]) {
    const start = corners[i], [x, y, z] = start
    faces.push(x, z, y, ...corners[7 - i])
    for (let axis = 0; axis < 3; axis++) {
      const end = corners[i ^ (1 << axis)]
      const a = (axis + 1) % 3, b = (axis + 2) % 3
      faces.push(start[a], start[b], end[b], start[a], end[b], end[a])
    }
  }
  shape.clearGroups()
  shape.setIndex(faces)
  return shape
}

function backrest(width, height, distant = false) {
  const geo = upholstery(0.098, height, width, 0.047, distant, 2)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / height + 0.5, z = pos.getZ(i)
    pos.setX(i, pos.getX(i) - t * 0.117 + z * z * 0.49)
    pos.setZ(i, z * (1 - t * t * 0.2 - 0.075 * T.MathUtils.smoothstep(t, 0.92, 1)))
  }
  return indexed(geo)
}

function windowSeal(distant = false) {
  const shape = new T.Shape(), hole = new T.Path()
  function outline(path, w, h, r) {
    path.moveTo(w - r, h)
    path.lineTo(r - w, h)
    path.quadraticCurveTo(-w, h, -w, h - r)
    path.lineTo(-w, r - h)
    path.quadraticCurveTo(-w, -h, r - w, -h)
    path.lineTo(w - r, -h)
    path.quadraticCurveTo(w, -h, w, r - h)
    path.lineTo(w, h - r)
    path.quadraticCurveTo(w, h, w - r, h)
  }
  outline(shape, 0.783, 0.687, 0.04)
  outline(hole, 0.701, 0.606, 0.126)
  shape.holes.push(hole)
  return indexed(new T.ExtrudeGeometry(shape, {
    bevelEnabled: !distant,
    depth: 0.149, bevelThickness: 0.012, bevelSize: 0.011, bevelSegments: 2, curveSegments: distant ? 3 : 5,
  }).translate(0, 0, -0.0745))
}

// Group identical fittings in one draw per shape. Geometry is shared by
// all six cars and culled one car at a time along the line.
export function fittings() {
  const base = far => indexed(upholstery(0.534, 0.109, 0.492, 0.046, far))
  const cushion = far => indexed(upholstery(0.453, 0.079, 0.457, 0.039, far))
  const loop = new T.CatmullRomCurve3([
    [0, -0.122, 0], [0, -0.014, 0.018], [0, 0.09, 0.073], [0, 0.125, 0.156],
    [0, 0.102, 0.224], [0, 0.019, 0.262], [0, -0.076, 0.237], [0, -0.117, 0.162],
  ].map(p => new T.Vector3(...p)))
  return {
    box: new T.BoxGeometry(), rod: new T.CylinderGeometry(1, 1, 1, 9),
    seal: windowSeal(),
    shell: backrest(0.492, 0.925),
    vinyl: backrest(0.456, 0.866),
    base: base(false),
    cushion: cushion(false),
    loop: new T.TubeGeometry(loop, 14, 0.021, 7, false),
    distant: {
      shell: backrest(0.492, 0.925, true),
      vinyl: backrest(0.456, 0.866, true),
      base: base(true),
      cushion: cushion(true),
      seal: windowSeal(true),
      loop: new T.TubeGeometry(loop, 8, 0.021, 4, false),
    },
    tube: new T.CylinderGeometry(0.043, 0.043, 1, 10).rotateZ(Math.PI / 2),
  }
}

export function fixtures() {
  const up = new T.Vector3(0, 1, 0)
  const batches = new Map()
  function put(key, x, y, z, colour, w = 1, h = 1, d = 1, rotation = new T.Quaternion()) {
    if (!batches.has(key)) batches.set(key, [])
    const matrix = new T.Matrix4().compose(new T.Vector3(x, y, z), rotation, new T.Vector3(w, h, d))
    batches.get(key).push([matrix, colour])
  }
  function rod(a, b, radius, colour) {
    const point = new T.Vector3(...a), delta = new T.Vector3(...b).sub(point)
    point.addScaledVector(delta, 0.5)
    put('rod', ...point, colour, radius, delta.length(), radius, new T.Quaternion().setFromUnitVectors(up, delta.normalize()))
  }
  function box(x, y, z, w, h, d, colour, roll = 0) {
    put('box', x, y, z, colour, w, h, d, new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), roll))
  }
  function finish(group, shapes, material) {
    const curved = []
    for (const [name, list] of batches) {
      const mesh = new T.InstancedMesh(shapes[name], material, list.length)
      list.forEach(([mat, colour], i) => {
        mesh.setMatrixAt(i, mat)
        mesh.setColorAt(i, new T.Color(colour))
      })
      if (shapes.distant[name]) curved.push([mesh, shapes[name], shapes.distant[name]])
      group.add(mesh)
    }
    batches.clear()
    // One choice for a whole coach. The same instance buffers, colours
    // and seating plan are used at both distances.
    let simplified = false
    return far => {
      if (simplified === far) return
      simplified = far
      for (const [mesh, nearShape, farShape] of curved) mesh.geometry = far ? farShape : nearShape
    }
  }
  return { box, rod, put, finish }
}

export function saloonSeats({ box, put }, car) {
  const cream = car.number % 2 === 0
  const shell = cream ? 0xe3ddce : 0x108998
  const grab = cream ? 0x22334e : 0x16a2ad
  for (const { u, dir } of car.rows) {
    const rotation = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), dir < 0 ? Math.PI : 0)
    for (const side of [-1, 1]) {
      const w = side * 0.96
      box(u, 0.03, w, 0.38, 0.06, 0.38, 0x383739)
      box(u, 0.187, w, 0.215, 0.308, 0.176, 0x4c4a49)
      box(u, 0.31, w, 0.325, 0.07, 0.89, 0x5e5c56)
      for (const offset of [0.71, 1.21]) {
        const z = side * offset
        const ink = cream ? 0x243b63 : 0x174969
        put('base', u, 0.351, z, shell)
        put('cushion', u + dir * 0.036, 0.423, z, ink)
        put('shell', u - dir * 0.213, 0.827, z, shell, 1, 1, 1, rotation)
        put('vinyl', u - dir * 0.17, 0.833, z, ink, 1, 1, 1, rotation)
        put('vinyl', u - dir * 0.235, 0.833, z, ink, 1, 1, 1, rotation)
      }
      put('loop', u - dir * 0.303, 1.149, side * 0.657, grab, 1, 1, 1,
        new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), side > 0 ? Math.PI : 0))
    }
  }
}
