import * as T from 'three'

// World metres on the north shore. The ice and sand share this imprint so
// tracks continue through the waterline without a second sheet of geometry.
// Red marks lost snow, green marks displaced snow and blue is exposed ice.
export function snowTracks() {
  const c = document.createElement('canvas')
  const scale = 20
  c.width = 86 * scale
  c.height = 72 * scale
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.scale(scale, scale)
  ctx.translate(854, 1560)
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  let seed = 13357
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const mark = (x, z, rx, rz, turn, color) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(x, z, rx, rz, turn, 0, Math.PI * 2)
    ctx.fill()
  }
  // A pair of tyre tracks from the gate curves around the court and
  // turns back along the clearing, keeping clear of both changing huts.
  for (const side of [-0.76, 0.76]) {
    ctx.beginPath()
    ctx.moveTo(-808 + side, -1557)
    ctx.bezierCurveTo(-810 + side, -1548, -817 + side, -1543, -819 + side, -1538)
    ctx.bezierCurveTo(-821 + side, -1533 - side, -826 - side, -1532 - side, -826 - side, -1537)
    ctx.bezierCurveTo(-826 - side, -1544, -827 - side, -1551, -829 - side, -1562)
    ctx.lineWidth = 0.23
    ctx.strokeStyle = '#230000'
    ctx.stroke()
    ctx.lineWidth = 0.145
    ctx.setLineDash([0.045, 0.074])
    ctx.strokeStyle = '#250000'
    ctx.stroke()
    ctx.setLineDash([])
  }
  // Several passes between the bare posts. Offset the edges of each rut
  // along the normal to the bend so the tracks don't widen on the turn.
  for (const offset of [-0.47, -0.28, 0.27, 0.45]) {
    for (let i = 0; i < 390; i++) {
      const t = i * 0.006 - 0.95
      const r = 6.62 + offset + 0.043 * Math.cos(5 * t) + 0.036 * rand()
      const x = -820.38 + r * Math.sin(t), z = -1529.71 - r * Math.cos(t)
      const edge = Math.cos(9 * t + 3 * offset) + Math.sin(34 * t) > 0.44
      mark(x, z, 0.065, 0.083, t, '#001000')
      mark(x, z, 0.044, 0.028, t, edge ? '#3d0000' : '#1d0000')
      if (rand() < 0.64) mark(x, z, 0.026, 0.069, t + 0.41, '#1f0000')
    }
  }
  // Alternating boots with an irregular stride and a rim of kicked snow.
  const boot = (u, v, turn) => {
    mark(u + 0.035, v - 0.04, 0.15, 0.081, turn, '#002800')
    mark(u, v, 0.103, 0.05, turn, rand() > 0.85 ? '#640000' : '#350000')
    mark(u - 0.103 * Math.cos(turn), v - 0.103 * Math.sin(turn), 0.049, 0.046, turn, '#380000')
  }
  for (let n = 0; n < 27; n++) {
    let x = n < 12 ? -806.5 + rand() * 3 : -844 + rand() * 55
    let z = n < 12 ? -1518 + rand() * 2 : -1521 - rand() * 6
    let a = n < 6 ? -1.8 + rand() * 0.5 : rand() * 6.28
    for (let i = 0; i < 52; i++) {
      const side = i % 2 ? 1 : -1
      const stride = 0.43 + rand() * 0.27
      a += (rand() - 0.5) * 0.38
      x += Math.cos(a) * stride
      z += Math.sin(a) * stride
      const turn = a + side * (0.12 + rand() * 0.24)
      const u = x - side * Math.sin(a) * 0.118
      const v = z + side * Math.cos(a) * 0.118
      boot(u, v, turn)
    }
  }
  // Overlapping skate cuts out from the water's edge.
  for (let i = 0; i < 156; i++) {
    const x = -806 + (rand() - 0.5) * 27
    const z = -1514 + rand() * 16
    const start = rand() * 6.28
    ctx.beginPath()
    ctx.ellipse(x, z, 0.6 + rand() * 4.3, 0.8 + rand() * 5.9, start, start, start + 0.24 + rand() * 1.17)
    ctx.lineWidth = 0.02 + rand() * 0.039
    ctx.strokeStyle = '#730023'
    ctx.stroke()
  }
  // Wind-scoured ice narrows and breaks up toward open water.
  for (let i = 0; i < 80; i++) {
    const t = i / 80
    mark(-789.1 - 1.6 * t + .24 * Math.sin(11 * t), -1516.3 + 10.5 * t,
      .35 + .56 * Math.sin(Math.PI * t), .31, -.11, '#000019')
  }
  for (let i = 0; i < 185; i++) {
    const x = -806.7 + (rand() + rand() - 1) * 1.8
    mark(x, -1516.26 + rand() * 0.74, 0.026 + rand() * 0.12, 0.05, rand() * 6, '#350041')
  }
  // Tracks fan out from the vehicle gate, passing to the west of the net.
  for (let j = 0; j < 11; j++) {
    const start = -807.6 + (rand() - 0.5) * 3
    const a = 1.97 + rand() * 0.2
    for (let d = rand(), foot = 1; d < 29; d += 0.47 + rand() * 0.28, foot *= -1) {
      const x = start + d * Math.cos(a) + 0.28 * Math.sin(d * 0.49 + j)
      const z = -1556 + d * Math.sin(a)
      boot(x + foot * 0.104, z + foot * 0.05, a + foot * rand() * 0.32)
    }
  }
  // Sand scuffed through the thin cover, clustered around the court.
  for (let i = 0; i < 520; i++) {
    const x = -816 + (rand() + rand() - 1) * 28
    const z = -1534 + (rand() + rand() - 1) * 18
    const a = rand() * Math.PI
    for (let j = 0; j < 14; j++) {
      const u = rand() * 0.76, v = rand() * 0.22
      mark(x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a),
        0.018 + rand() ** 3 * 0.11, 0.009 + rand() * 0.042, a, j % 3 ? '#470000' : '#003500')
    }
  }
  // Narrow paired runners curve away from the beach. A few broken
  // sections let the softer boot prints and the darker skate cuts cross.
  for (const side of [-0.24, 0.24]) {
    for (let i = 0; i < 370; i++) {
      const d = i * 0.051
      const x = -808.1 + d
      const z = -1515.49 + side + 0.13 * d + 0.22 * Math.sin(0.62 * d) + 0.035 * rand()
      if (rand() < 0.11) continue
      mark(x, z, 0.071, 0.036, 0.13, '#1a0012')
      mark(x, z + 0.069, 0.081, 0.048, 0.13, '#002500')
    }
  }
  // Sand kicked out onto the ice and under the net posts. Keep the
  // clusters small enough to show individual grains between the ruts.
  for (const [a, b, w, d, count] of [
    [-807.9, -1517.4, 4.1, 2.1, 133],
    [-818.8, -1516.8, 5.7, 1.8, 65],
    [-815, -1539.77, 0.69, 0.66, 41],
    [-819.8, -1531.83, 0.81, 0.67, 38],
    [-816, -1537.4, 7.8, 5.2, 138],
    [-814, -1545.2, 8.1, 7.8, 159],
  ]) {
    for (let i = 0; i < count; i++) {
      const x = a + (rand() - rand()) * w, z = b + (rand() - rand()) * d
      for (let j = 0; j < 12; j++) {
        const r = 0.017 + 0.045 * rand() ** 2
        mark(x + (rand() - 0.5) * 0.56, z + (rand() - 0.5) * 0.46,
          r * 1.34, r, rand() * 6.28, j % 5 ? '#720000' : '#003800')
      }
    }
  }
  const map = new T.CanvasTexture(c)
  map.flipY = false
  map.anisotropy = 4
  return map
}

// Fixed in world space, with the high frequencies fading at grazing angles.
export const snowPrints = `
  uniform sampler2D snowTracks;
  vec3 imprints(vec2 p) {
    vec2 uv=(p+vec2(854.,1560.))/vec2(86.,72.);
    vec2 fade=smoothstep(vec2(0.),vec2(.069),min(uv,1.-uv));
    return texture2D(snowTracks,uv).rgb*fade.x*fade.y;
  }
`

export const winterSand = `
  if (season.z>.5 && rockP.x> -854. && rockP.x< -768. && rockP.z> -1560. && rockP.z< -1488.) {
    vec2 p=rockP.xz;
    float grain=texture2D(sand,p*.62).r;
    float chaff=texture2D(floorMap,p.yx*.37).g;
    float grit=texture2D(fragments,p*.93).r;
    float drifts=noise(p*1.95);
    vec3 marks=imprints(p+vec2(grit-.35,chaff-.3)*.071);
    float heel=clamp(marks.r*(.39+grain+.87*grit+.33*drifts)+marks.g*.04,0.,1.);
    float radius=length((p-vec2(-814.,-1534.))/vec2(34.,23.));
    float cover=1.-smoothstep(.58,1.,radius);
    float debris=smoothstep(.64,.86,chaff*.57+grit*.74+drifts*.22);
    float earth=smoothstep(.57,.9,heel+debris*.29+grit*.28);
    vec3 crust=vec3(.642,.69,.728)*(.84+.17*grain+.11*chaff+.13*drifts);
    diffuseColor.rgb=mix(diffuseColor.rgb,crust,cover*.86);
    vec3 sandPrint=mix(vec3(.276,.31,.336),vec3(.194,.112,.054)*(.6+1.2*grain),earth);
    float wear=clamp(heel*.58+earth*.41+cover*debris*.33,0.,1.);
    diffuseColor.rgb=mix(diffuseColor.rgb,sandPrint,wear)+marks.g*.081;
  }
`

export const winterIce = `
  if(season.z>.5 && p.x>248. && p.x<284. && p.y> -147. && p.y< -89.) {
    // Scattered straw, windblown powder and the soft shadow of the
    // bridge on the frozen inlet. Blend out before the open lake.
    vec2 deck=p-vec2(273.8,-104.15);
    float shade=abs(dot(deck,vec2(.205,.979)));
    float drift=noise(p*vec2(1.48,.57)+a*.86);
    float crust=noise(p*7.52);
    float stems=noise(vec2(1.8*p.x+4.4*p.y,32.*p.x-13.*p.y)+drift*5.);
    float bits=smoothstep(.87,.99,stems+.14*(crust-.5));
    float cover=1.-smoothstep(.53,1.69+.27*drift,shade);
    vec3 snow=vec3(.62,.675,.727)*(.812+.19*drift+.12*crust-.35*cover-.47*bits);
    c=mix(c,snow,smoothstep(-147.,-122.,p.y));
  }
  if(season.z>.5 && okunovka) {
    float bands=noise(p*vec2(.064,.38)+a*1.3);
    float flecks=noise(p*6.8);
    float nearIce=1.-smoothstep(12.,46.,dist);
    vec3 snow=vec3(.548,.681,.779)*(.954+.047*a+.047*bands+.052*nearIce*(flecks-.5));
    if(p.x> -854. && p.x< -768. && p.y< -1488.){
      vec3 marks=imprints(p+.054*(flecks-.5)+.112*(bands-.5));
      // Narrow irregular fracture along the curve of the beach.
      float edge=mix(-1511.4,-1515.3,clamp((p.x+828.2)/9.5,0.,1.));
      edge-=1.8*clamp((p.x+818.7)/15.9,0.,1.)+3.1*clamp((-838.7-p.x)/9.8,0.,1.);
      edge+=.2*clamp((p.x+802.8)/8.8,0.,1.)+2.9*clamp((p.x+794.)/19.,0.,1.);
      float offset=p.y-edge-.49;
      float seam=abs(offset+.36*(noise(p*1.41)-.5)+.12*(flecks-.5)+.33*(bands-.5));
      float dark=(1.-smoothstep(.009,.054,seam))*(.21+.55*flecks)*nearIce;
      dark*=smoothstep(-849.,-836.,p.x)*(1.-smoothstep(-794.,-784.,p.x));
      float scuff=marks.r*(.49+.82*flecks);
      float glass=marks.b*(.79+.37*bands);
      snow+=.14*marks.g;
      snow=mix(snow,vec3(.12,.21,.26),min(.91,.65*scuff+glass+dark));
    }
    c=snow;
  }
`

