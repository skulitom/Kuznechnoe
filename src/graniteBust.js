import * as T from 'three'
import { preparedDetail } from './cellMeshes.js'
import { noise } from './stoneSurface.js'
import { club, clubPoint, bustCentre } from './plazas.js'
import { unshaped } from './unshaped.js'

// Static granite bust at 8B. Heights above the dark joint in metres.
// The frontal reference gives the shoulder span, jaw and crown. The
// user's oblique view gives the nose projection and the collar profile.
// Each section is [height, half width, front, back, roundness exponent].
const head = [
  [0.475, 0, 0.2, 0.2, 1],
  [0.492, 0.062, 0.268, 0.156, 1],
  [0.511, 0.112, 0.283, 0.032, 0.87],
  [0.558, 0.162, 0.29, -0.11, 0.83],
  [0.625, 0.209, 0.29, -0.147, 0.81],
  [0.713, 0.232, 0.296, -0.192, 0.84],
  [0.79, 0.245, 0.288, -0.237, 0.87],
  [0.867, 0.262, 0.274, -0.269, 0.87],
  [0.927, 0.263, 0.263, -0.28, 0.89],
  [0.981, 0.262, 0.276, -0.28, 0.92],
  [1.047, 0.263, 0.267, -0.271, 0.94],
  [1.132, 0.252, 0.241, -0.258, 0.96],
  [1.213, 0.219, 0.185, -0.232, 1],
  [1.273, 0.17, 0.127, -0.185, 1],
  [1.316, 0.103, 0.061, -0.122, 1],
  [1.332, 0.057, 0.018, -0.079, 1],
  [1.339, 0, -0.03, -0.03, 1],
]

const coat = [
  [-0.002, 0.446, 0.404, -0.414, 0.19],
  [0.016, 0.487, 0.462, -0.458, 0.16],
  [0.058, 0.486, 0.451, -0.45, 0.22],
  [0.193, 0.474, 0.35, -0.372, 0.4],
  [0.246, 0.458, 0.314, -0.329, 0.47],
  [0.275, 0.43, 0.294, -0.302, 0.54],
  [0.318, 0.328, 0.258, -0.275, 0.65],
  [0.388, 0.238, 0.219, -0.242, 0.71],
  [0.453, 0.207, 0.194, -0.221, 0.89],
  [0.53, 0.19, 0.185, -0.196, 1],
  [0.715, 0.168, 0.151, -0.139, 1],
]

const curve = (n, e) => Math.sign(n) * Math.abs(n) ** e
const bell = (v, r) => Math.exp(-((v / r) ** 2))
const fade = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
const joint = 2.369

export const bustDetail = 0.05
export function bustGeometry() {
  const points = [],
    shades = [],
    indices = []
  // Wrap horizontal rows through the back so there is no UV or normal
  // split at either temple. More cuts in the face than the back of the head.
  function loft(sections, sides, sample, rotate = false) {
    let previous
    const yaw = rotate ? 0.155 : 0
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    for (let i = 0; i < sections.length; i++) {
      // A zero-radius section closes the mesh with a fan, with one
      // shared vertex and normal at the tip.
      const row = points.length / 3
      const cap = sections[i][1] === 0
      for (let j = 0; j < (cap ? 1 : sides); j++) {
        const t = ((j / sides) * 2 - 1) * Math.PI
        const [x, y, z, light] = sample(sections[i], t, j)
        points.push(x * c + z * s, y + joint, z * c - x * s)
        shades.push(light, light, light)
      }
      if (i)
        for (let j = 0; j < sides; j++) {
          const next = (j + 1) % sides
          const before = sections[i - 1][1] === 0
          if (!before) indices.push(previous + j, previous + next, cap ? row : row + j)
          if (!cap) indices.push(row + j, before ? previous : previous + next, row + next)
        }
      previous = row
    }
  }

  // Tool-cut bevels around the base and a recessed mortar seam. Keep the
  // flat stone faces flat by giving every bevel its own finishing cut.
  function block(bottom, top, w, d, bevel, shade) {
    const ring = (h, inset, l) => [h - joint, w - inset, d - inset, l * shade]
    loft(
      [
        ring(bottom, bevel, 0.54),
        ring(bottom + bevel, 0, 0.87),
        ring(bottom + bevel + 0.001, 0, 0.89),
        ring(top - bevel - 0.001, 0, 0.98),
        ring(top - bevel, 0, 0.98),
        ring(top, bevel, 1.09),
        ring(top, bevel + 0.002, 1),
        ring(top, Math.min(w, d) * 0.9, 0.82),
        [top - joint, 0, 0, 0.82 * shade],
      ],
      16,
      ([y, x, z, l], t, j) => {
        const b = Math.min(bevel, x, z)
        const [u, v] = [
          [-x + 2 * b, z],
          [x - 2 * b, z],
          [x - b, z],
          [x, z - b],
        ][j % 4]
        const k = Math.floor(j / 4)
        if (k % 2) {
          // Swap the long and short sides on the returns.
          const f = [
            [-z + 2 * b, x],
            [z - 2 * b, x],
            [z - b, x],
            [z, x - b],
          ][j % 4]
          return k === 1 ? [f[1], y, -f[0], l] : [-f[1], y, f[0], l]
        }
        return k === 0 ? [u, y, v, l] : [-u, y, -v, l]
      },
    )
  }
  block(-0.28, 0.181, 0.97, 0.91, 0.015, 0.97)
  block(0.18, joint - 0.009, 0.47, 0.47, 0.009, 1.04)
  block(joint - 0.011, joint + 0.006, 0.465, 0.465, 0.003, 0.32)

  function section(profile, step, sides, sculpt) {
    const rows = []
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1],
        b = profile[i]
      const count = Math.ceil((b[0] - a[0]) / step)
      for (let k = 0; k < count; k++) rows.push(a.map((v, j) => v + ((b[j] - v) * k) / count))
    }
    rows.push(profile.at(-1))
    loft(
      rows,
      sides,
      ([y, r, front, back, e], t) => {
        const angle = t - 0.4 * Math.sin(t)
        // Sample across the width at
        // the nearly rectangular foot, where the lapels are narrowest.
        const sin = Math.sin(angle),
          cos = Math.cos(angle)
        const f = curve(sin, profile === coat ? 0.97 : e)
        const x = r * f
        const radial =
          profile === coat ? Math.sign(cos) * (1 - Math.abs(f) ** (2 / e)) ** (e / 2) : curve(cos, e)
        const z = (front + back + (front - back) * radial) * 0.5
        return sculpt(x, y, z, Math.cos(angle))
      },
      profile === head,
    )
  }

  // Coat, folded lapels, shirt collar and tie. The folds continue over
  // the shoulder line and the collar stands proud at the nape.
  section(coat, 0.01, 104, (x, y, z, direction) => {
    const u = Math.abs(x)
    const roll = bell(y - 0.396, 0.063)
    const front = fade(0.04, 0.62, direction)
    const cut = 1 - fade(0.39, 0.475, y)
    const lapel = u - (0.089 + 0.303 * y)
    const notch = 0.112 - 0.045 * bell(y - 0.215, 0.019)
    const ridge = fade(-0.014, 0.012, lapel) * (1 - fade(notch - 0.02, notch, lapel))
    const tie = 0.05 + 0.019 * bell(y - 0.3, 0.037) - 0.015 * bell(y - 0.228, 0.04)
    const knot = (1 - fade(tie - 0.014, tie, u)) * (1 - fade(0.33, 0.38, y))
    const crease = (bell(lapel, 0.014) + 0.58 * bell(lapel - notch, 0.014) + 0.55 * bell(u - tie, 0.01)) * cut
    const folds = (0.064 * ridge + 0.033 * knot - 0.019 * crease) * front * cut * fade(0, 0.025, y)
    const collar = 0.032 * roll
    const tone = 0.87 + front * (0.27 * ridge - 0.49 * crease - 0.28 * knot) - 0.44 * bell(y - 0.487, 0.117)
    return [x * (1 + collar * 4), y, z + folds + collar * direction, tone]
  })

  section(head, 0.0065, 120, (x, y, z, direction) => {
    const u = Math.abs(x),
      front = fade(0.12, 0.72, direction)
    const pad = (a, b, w, h) => bell(u - a, w) * bell(y - b, h)
    const brow = pad(0.118, 0.97 + 0.025 * bell(u - 0.15, 0.068), 0.089, 0.022)
    const orbit = pad(0.117, 0.929, 0.089, 0.044)
    const eye = pad(0.114, 0.918, 0.051, 0.017)
    const iris = pad(0.113, 0.923, 0.013, 0.011)
    const lid = pad(0.112, 0.938 - 0.013 * ((u - 0.112) / 0.061) ** 2, 0.064, 0.008)
    const cheek = pad(0.154, 0.853, 0.093, 0.055)
    const hollow = pad(0.181, 0.759, 0.059, 0.071)
    const nose = pad(0, 0.87, 0.04, 0.113)
    const tip = pad(0, 0.801, 0.047, 0.041)
    const wing = pad(0.047, 0.786, 0.024, 0.028)
    const nostril = pad(0.038, 0.774, 0.017, 0.01)
    const smile = 0.697 - 0.008 * (u / 0.105) ** 2
    const mouth = pad(0, smile, 0.105, 0.009)
    const lip = pad(0, smile - 0.021, 0.091, 0.016)
    const whisker = 0.742 - 0.042 * (u / 0.142) ** 2
    const moustache = pad(0.068, whisker, 0.078, 0.029)
    const under = pad(0.075, whisker - 0.026, 0.08, 0.012)
    const chin = pad(0, 0.579, 0.122, 0.073)
    const fold = pad(0.087 + (0.79 - y) * 0.62, 0.73, 0.012, 0.064)
    const temple = pad(0.242, 0.946, 0.028, 0.081)
    const depth =
      0.037 * brow -
      0.032 * orbit +
      0.037 * eye +
      0.017 * lid -
      0.004 * iris +
      0.036 * cheek -
      0.018 * hollow +
      0.079 * nose +
      0.059 * tip +
      0.041 * wing -
      0.017 * nostril +
      0.061 * moustache -
      0.015 * mouth +
      0.026 * lip +
      0.043 * chin -
      0.012 * fold -
      0.025 * temple
    const shade =
      0.56 * orbit +
      0.63 * mouth +
      0.69 * nostril +
      0.3 * fold +
      0.12 * hollow +
      -0.16 * moustache +
      0.42 * under +
      0.12 * chin -
      0.22 * brow -
      0.65 * eye +
      0.69 * iris -
      0.16 * cheek -
      0.12 * nose +
      0.28 * pad(0, 0.759, 0.064, 0.018) +
      0.33 * pad(0, 0.645, 0.082, 0.012)
    const hair =
      fade(0.69, 0.78, y) * (1 - fade(1.034, 1.059, y + direction * 0.128)) * (1 - fade(0.12, 0.28, direction))
    const tone = Math.max(0.08, 1 - front * shade - 0.17 * hair) * (0.53 + 0.47 * fade(0.481, 0.574, y))
    const marks = Math.sin(u * 303 - y * 103) * (0.0009 * chin + 0.0018 * moustache)
    return [x * (1 + 0.026 * hair), y, z + (depth + marks) * front, tone]
  })
  // Ears are integral to the profile, with a ridge around the carved hollow.
  for (const sign of [-1, 1]) {
    const ear = [
      [0.741, 0],
      [0.754, 0.62],
      [0.793, 0.76],
      [0.85, 0.92],
      [0.898, 1],
      [0.93, 0.8],
      [0.948, 0.43],
      [0.951, 0],
    ]
    loft(
      ear,
      20,
      ([y, r], t) => {
        const recess = bell(y - 0.855, 0.044) * bell(Math.cos(t), 0.5)
        const x = sign * (0.249 + (y - 0.83) * 0.18) + r * (0.053 - 0.029 * recess) * Math.sin(t)
        return [x, y, 0.037 + 0.058 * r * Math.cos(t), 0.88 - 0.49 * recess]
      },
      true,
    )
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// Cut and polished areas share the same mineral grain. Use local metres
// so the grain carries over the corners without a seam. Filter out the
// small crystals when they subtend less than a pixel.
export function graniteBust({ scene, H, season, assets }) {
  const [x, z] = clubPoint(...bustCentre)
  const mat = new T.MeshLambertMaterial({ color: 0xa99e97, vertexColors: true })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.season = season
    shader.uniforms.hallPhoto = { value: assets.town }
    const vary = 'varying vec3 stonePoint, stoneNormal;\n'
    shader.vertexShader =
      vary +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      stonePoint=position;
      stoneNormal=normal;`,
      )
    shader.fragmentShader =
      vary +
      noise +
      '\nuniform vec3 season; uniform sampler2D hallPhoto;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 p=stonePoint;
      vec3 n=normalize(stoneNormal);
      vec3 w=pow(abs(n),vec3(3.));
      w/=w.x+w.y+w.z;
      float area=length(fwidth(p));
      float carving=smoothstep(2.34,2.38,p.y);
      float m=fbm(p.xy*4.+p.z*vec2(1.6,-1.7));
      vec3 q=p*117.;
      float fleck=dot(w,vec3(noise(q.zy),noise(q.xz),noise(q.xy)));
      float rough=dot(w,vec3(noise(q.zy*2.73),noise(q.xz*2.73),noise(q.xy*2.73)));
      float light=smoothstep(.55,.78,fleck);
      float dark=1.-smoothstep(.2,.42,fleck*.76+rough*.24);
      vec3 grain=vec3(.981)+light*vec3(.36,.27,.22)-dark*.52+(rough-.5)*.61;
      diffuseColor.rgb *= mix(vec3(1.),grain,(1.-smoothstep(.005,.023,area))*(1.-.56*carving));
      diffuseColor.rgb *= .78+.41*m;
      // Directional sky exposure inside the cuts, even on cloudy days.
      float sky=dot(n,normalize(vec3(-.37,1.,.27)));
      diffuseColor.rgb *= mix(.95,clamp(.84+.61*sky,.37,1.31),carving);
      // Transfer only tonal detail from the same front view as the hall.
      // Fade into sculpted stone before the temples.
      float h=p.y-2.369;
      vec2 face=vec2(dot(p.xz,vec2(.988,-.154)),dot(p.xz,vec2(.154,.988)));
      if(h>.48 && face.y>.1){
        float weight=(1.-smoothstep(.109,.207,abs(face.x)))*smoothstep(.1,.22,face.y);
        weight*=smoothstep(.479,.568,h)*(1.-smoothstep(1.06,1.2,h));
        vec2 px=vec2(650.+61.*face.x-43.*face.x*face.x,303.5+(1.339-h)*65.9);
        float tone=texture2D(hallPhoto,vec2(px.x/960.,1.-px.y/586.)).g;
        diffuseColor.rgb*=mix(1.,clamp(.17+5.16*tone,.29,1.77),.81*weight);
      }
      float stain=abs(p.x+.046+.006*noise(p.yy*11.));
      if(p.z>.46 && p.y<.86 && p.y>.18){
        float rust=1.-smoothstep(.007,.028+area,stain);
        diffuseColor.rgb*=1.-rust*(.19+.68*smoothstep(.25,.76,p.y))*(1.-smoothstep(.734,.803,p.y));
      }
      float rim=max(abs(p.x),abs(p.z));
      if(p.y<.183) diffuseColor.rgb*=.49+.51*smoothstep(.457,.62,rim);
      else if(p.y<2.37) diffuseColor.rgb*=.61+.39*smoothstep(0.,.13,min(p.y-.18,2.37-p.y));
      float snow=smoothstep(.49,.79,n.y+.28*(m-.5));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.836,.89)*(.86+.28*fleck),snow*season.z);
      `,
      )
  }
  const mesh = unshaped('bust', ['position', 'normal', 'color'], mat, sparse => preparedDetail(mesh, bustDetail, sparse))
  mesh.position.set(x, H(x, z) + 0.103, z)
  mesh.rotation.y = -club.angle
  mesh.receiveShadow = mesh.castShadow = true
  // It never moves, so the index of drawn faces can keep its 51 000 triangles sorted.
  mesh.updateMatrix()
  mesh.matrixAutoUpdate = false
  scene.add(mesh)
}
