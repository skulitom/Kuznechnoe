import * as T from 'three'

const { sin, cos, PI } = Math

function sheet(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d')
  const line = (x, y, u, v, w, tone) => {
    c.strokeStyle = tone
    c.lineWidth = w
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  draw(c, line)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// Boughs of an old Scots pine seen from below and from the side: domed
// cushions of needles, dark inside and a little lighter along the top.
export function needleCushions(scene, needles, season, overcast, rand) {
  const greens = ['#10160f', '#171f14', '#1f2a1a', '#293621', '#35432a', '#455233']
  const map = sheet(512, 320, (c, line) => {
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < 46; i++) {
      // Shoots end all over the dome and bend up at the tips.
      const a = PI * (0.03 + 0.94 * rand()), k = Math.sqrt(rand()) * (0.62 + 0.34 * pass / 2)
      const x = 256 + cos(a) * 214 * k, y = 268 - sin(a) * 214 * k
      line(256 + (x - 256) * 0.66, 274 + (y - 274) * 0.58, x, y, 2.6, '#3a2c20')
      const top = (268 - y) / 214
      for (let j = 0; j < 46; j++) {
        const t = rand(), px = x + (256 - x) * 0.17 * t, py = y + (274 - y) * 0.17 * t
        const b = -PI / 2 + (x - 256) * 0.0024 + (rand() - 0.5) * 3.5, r = 12 + 24 * rand()
        line(px, py, px + cos(b) * r, py + sin(b) * r, 0.8 + rand() * 0.9, greens[Math.min(5, Math.floor((0.25 * pass + 0.45 * top + 0.5 * rand()) * 5))])
      }
    }
  })
  const material = new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.36 })
  material.customProgramCacheKey = () => 'needle cushions'
  material.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.uniforms.overcast = overcast
    s.fragmentShader = 'uniform vec3 season;uniform float overcast;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      // The wind has shaken most of the snow off. A little stays on the upper tips.
      float frost=smoothstep(.035,.1,diffuseColor.g)*smoothstep(.3,.8,vMapUv.y);
      diffuseColor.rgb*=1.25-.45*overcast;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.51,.55),season.z*frost*.2);
    `)
  }
  const cards = 4, mesh = new T.InstancedMesh(new T.PlaneGeometry(1.75, 1.1), material, needles.length * cards)
  const at = new T.Object3D(), tone = new T.Color()
  let i = 0
  for (const [x, y, z, size] of needles) {
    const turn = rand() * PI, shade = 0.78 + 0.5 * rand()
    for (let j = 0; j < cards; j++) {
      at.position.set(x, y + size * 0.16, z)
      at.scale.setScalar(size * (0.88 + 0.3 * rand()))
      // Three upright cards cross. The fourth lies across them as a lid.
      if (j < 3) at.rotation.set((rand() - 0.5) * 0.5, turn + j * PI / 3, (rand() - 0.5) * 0.34, 'YXZ')
      else at.rotation.set(-PI / 2 + (rand() - 0.5) * 0.7, turn, 0, 'YXZ')
      at.updateMatrix()
      mesh.setMatrixAt(i, at.matrix)
      mesh.setColorAt(i++, tone.setScalar(shade * (j < 3 ? 1 : 0.86)))
    }
  }
  mesh.name = 'pine crowns'
  scene.add(mesh)
  return mesh
}

// Clipped stems, bare in winter. Each card is four ground points and a stretch of the picture.
export function hedgeCards(scene, cards, season, overcast, rand) {
  const tones = ['#271c17', '#33261f', '#402e25', '#4c382d', '#594536', '#4b4138']
  const map = sheet(1024, 512, (c, line) => {
    for (let i = 0; i < 520; i++) {
      let x = rand() * 1024, y = 512, a = (rand() - 0.5) * 0.24
      const end = 14 + 190 * rand() * rand() + 50 * rand(), n = 7, tone = tones[Math.floor(rand() * tones.length)]
      for (let k = 0; k < n; k++) {
        const len = (512 - end) / n, u = x + sin(a) * len, v = y - len
        for (const shift of [-1024, 0, 1024]) line(x + shift, y, u + shift, v, 3.1 - 2.2 * k / n, tone)
        if (k > 0) for (let j = 0; j < 2; j++) {
          const b = a + (rand() < 0.5 ? -1 : 1) * (0.3 + 0.5 * rand()), r = 26 + 54 * rand()
          for (const shift of [-1024, 0, 1024]) line(u + shift, v, u + shift + sin(b) * r, v - cos(b) * r, 1.15, tones[Math.floor(rand() * tones.length)])
        }
        x = u
        y = v
        a += (rand() - 0.5) * 0.3
      }
    }
  })
  map.wrapS = T.RepeatWrapping
  // Small leaves in greys, which the season colours. They have dice of their own, so
  // that everything drawn after the hedge stays as it was.
  let seed = 5113
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const foliage = sheet(1024, 512, (c) => {
    for (let i = 0; i < 5200; i++) {
      const x = roll() * 1024, y = 26 + 480 * roll() ** 1.15, r = 7 + 8 * roll(), a = roll() * PI, tone = Math.floor(88 + 132 * roll() ** 1.4)
      c.fillStyle = `rgb(${tone},${tone},${tone})`
      for (const shift of [-1024, 0, 1024]) {
        c.beginPath()
        c.ellipse(x + shift, y, r, r * 0.56, a, 0, 2 * PI)
        c.fill()
      }
    }
  })
  foliage.wrapS = T.RepeatWrapping
  const points = [], uv = [], index = []
  for (const [a, b, c, d, from, to] of cards) {
    const j = points.length / 3
    points.push(...a, ...b, ...c, ...d)
    uv.push(from, 0, to, 0, to, 1, from, 1)
    index.push(j, j + 1, j + 2, j, j + 2, j + 3)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  const material = new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.4 })
  material.customProgramCacheKey = () => 'hedge cards'
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { season, overcast, foliage: { value: foliage } })
    s.fragmentShader = 'uniform vec3 season;uniform float overcast;uniform sampler2D foliage;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec4 leaf=texture2D(foliage,vMapUv);
      if(season.z<.5 && leaf.a>.5)
        diffuseColor=vec4(leaf.rgb*mix(mix(vec3(.21,.44,.115),vec3(.3,.52,.13),season.x),vec3(.78,.33,.055),season.y*step(.16,leaf.g)),1.);
      // Little light reaches the foot between the stems.
      diffuseColor.rgb*=(1.35-.35*overcast)*mix(.5,1.12,smoothstep(0.,.75,vMapUv.y));
    `)
  }
  const mesh = new T.Mesh(geometry, material)
  mesh.name = 'hedges'
  scene.add(mesh)
  return mesh
}
