import {
  field,
  court,
  trackWidth,
  trackEnd,
  bend,
  goalLine,
  touchLine,
  post,
  yardLinks,
  yardCircle,
} from './stadiumPlan.js'

// Shared field geometry for the three-dimensional surface and the map.
// Draw in metres, with the origin on the centre spot.
function arc(c, x, y, r, a = 0, b = Math.PI * 2) {
  c.beginPath()
  c.arc(x, y, r, a, b)
  c.stroke()
}
function perimeter(c, inset) {
  c.beginPath()
  c.roundRect(
    -trackWidth + inset,
    -trackEnd + inset,
    2 * (trackWidth - inset),
    2 * (trackEnd - inset),
    bend - inset,
  )
}
function pitch(c, scale) {
  const map = scale !== undefined
  perimeter(c, 0)
  c.fillStyle = map ? '#7f7976' : '#504b53'
  c.fill()
  c.strokeStyle = map ? '#dedbc9' : '#e5dac6'
  c.lineWidth = map ? 0.35 : 0.15
  perimeter(c, 0.13)
  c.stroke()
  if (!map) {
    c.strokeStyle = '#beb1a4'
    c.lineWidth = 0.065
    for (const d of [1.31, 2.51, 3.71]) {
      perimeter(c, d)
      c.stroke()
    }
    for (const sign of [-1, 1]) {
      for (let lane = 0; lane < 3; lane++) {
        const x = sign * (29.77 + lane * 1.2)
        c.fillStyle = '#f1e6cb'
        c.fillRect(x, sign * (41 - 3.77 * lane), sign * 1.2, 0.13)
        c.save()
        c.translate(x + sign * 0.6, sign * 43)
        c.rotate(sign < 0 ? Math.PI : 0)
        c.font = 'bold 1.1px Arial'
        c.textAlign = 'center'
        c.fillText(String(lane + 1), 0, 0.4)
        c.restore()
        for (let i = -40; i <= 40; i += 10) c.fillRect(x, i, sign * 0.41, 0.075)
      }
    }
  }
  perimeter(c, 3.88)
  c.fillStyle = map ? '#80b994' : '#517f4e'
  c.fill()
  if (!map) {
    for (let i = 0; i < 14; i++) {
      c.fillStyle = ['#398154', '#418957', '#398255', '#468d5e'][i % 4]
      c.fillRect(-28.9, -44.9 + (i * 89.8) / 14, 57.8, 89.8 / 14 + 0.03)
    }
    // Lighter worn goalmouths.
    for (const sign of [-1, 1]) {
      c.save()
      c.translate(0, 42.7 * sign)
      c.scale(1, 0.45)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 5.2)
      g.addColorStop(0, '#b2ac6e99')
      g.addColorStop(1, '#aeaa6a00')
      c.fillStyle = g
      c.fillRect(-6, -6, 12, 12)
      c.restore()
    }
  }
  // A second pad inside the southern bend is visible from overhead.
  c.fillStyle = map ? '#ac7d6d' : '#863f43'
  c.fillRect(-8, 50.6, 18.4, 9.3)
  c.strokeStyle = '#eadfc8'
  c.lineWidth = 0.095
  c.strokeRect(-7.5, 51.1, 17.4, 8.3)
  if (map && scale < 0.43) return
  c.strokeStyle = map ? '#fffef0' : '#f7f5de'
  c.fillStyle = c.strokeStyle
  c.lineWidth = map ? Math.max(0.15, 0.92 / scale) : 0.148
  c.strokeRect(-touchLine, -goalLine, touchLine * 2, goalLine * 2)
  const line = (x, y, X, Y) => {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(X, Y)
    c.stroke()
  }
  line(-touchLine, 0, touchLine, 0)
  arc(c, 0, 0, 9.15)
  c.fillRect(-0.17, -0.17, 0.34, 0.34)
  for (const end of [-1, 1]) {
    c.save()
    c.scale(1, end)
    for (const depth of [16.5, 5.5]) {
      const w = post + depth
      c.strokeRect(-w, goalLine - depth, w * 2, depth)
    }
    if (!map || scale > 1.25) {
      c.fillRect(-0.16, goalLine - 11.16, 0.32, 0.32)
      const a = Math.acos(5.5 / 9.15)
      arc(c, 0, goalLine - 11, 9.15, -Math.PI / 2 - a, -Math.PI / 2 + a)
      arc(c, -touchLine, goalLine, 1, -Math.PI / 2, 0)
      arc(c, touchLine, goalLine, 1, Math.PI, 1.5 * Math.PI)
      if (map) c.strokeRect(-post, goalLine, post * 2, 2)
    }
    c.restore()
  }
}

function hardCourt(c, map) {
  c.fillStyle = map ? '#b07668' : '#833e46'
  c.fillRect(-13, -7.2, 26, 14.4)
  c.fillStyle = '#994d45'
  c.fillRect(-11.5, -6, 23, 12)
  c.lineWidth = map ? 0.28 : 0.085
  c.strokeStyle = '#f3dfc1'
  c.strokeRect(-11.5, -6, 23, 12)
  c.beginPath()
  c.moveTo(0, -6)
  c.lineTo(0, 6)
  c.stroke()
  arc(c, 0, 0, 1.65)
  for (const end of [-1, 1]) {
    c.save()
    c.scale(end, 1)
    c.fillStyle = '#495e61'
    c.fillRect(-11.46, -2.18, 5.06, 4.36)
    c.strokeRect(-11.5, -2.2, 5.1, 4.4)
    arc(c, -6.4, 0, 1.65)
    arc(c, -10.5, 0, 5.65, -1.747, 1.747)
    c.restore()
  }
}

export function mapStadium(c, scale) {
  c.save()
  c.strokeStyle = '#ebe6d7'
  c.lineWidth = 1.85
  for (const link of yardLinks) {
    c.beginPath()
    for (const point of link) c.lineTo(...point)
    c.stroke()
  }
  c.fillStyle = c.strokeStyle
  c.beginPath()
  c.arc(...yardCircle, 3.6, 0, Math.PI * 2)
  c.fill()
  for (const site of [field, court]) {
    c.save()
    c.translate(site.x, site.z)
    c.rotate(site.angle)
    if (site === court) hardCourt(c, true)
    else pitch(c, scale)
    c.restore()
  }
  c.restore()
}

export function sportsSurface({ Batch, scene, surface, season, assets }) {
  const deck = new Batch()
  const tex = surface(1472, 2048, (c, w, h) => {
    // One atlas, both courts. Triangulate the curved perimeter to avoid
    // drawing opaque corners over the trees and the bank.
    const sheet = (site, x, y, ring, draw) => {
      c.save()
      c.translate(x, y)
      c.scale(15, 15)
      draw(c)
      c.restore()
      const corners = [[0, 0], ...ring]
      const p = corners.map(([u, v]) => {
        const [X, Z] = site.point(u, v)
        return [X, site.height + 0.044, Z]
      })
      const uv = corners.flatMap(([u, v]) => [(x + u * 15) / w, 1 - (y + v * 15) / h])
      deck.face(
        p,
        0xffffff,
        uv,
        ring.flatMap((_, i) => [0, ((i + 1) % ring.length) + 1, i + 1]),
      )
    }
    const rim = []
    for (let k = 0; k < 4; k++) {
      const x = (k === 0 || k === 3 ? 1 : -1) * (trackWidth - bend),
        y = (k < 2 ? 1 : -1) * (trackEnd - bend)
      for (let j = 0; j <= 20; j++) {
        const a = ((k + j / 20) * Math.PI) / 2
        rim.push([x + bend * Math.cos(a), y + bend * Math.sin(a)])
      }
    }
    sheet(field, 512, 1024, rim, pitch)
    sheet(
      court,
      1240,
      142,
      [
        [-13, -7.2],
        [13, -7.2],
        [13, 7.2],
        [-13, 7.2],
      ],
      hardCourt,
    )
  })
  const mesh = deck.finish(scene, tex)
  mesh.userData.ground = true
  mesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.timeOfYear = season
    shader.uniforms.fibres = { value: assets.grass_ground }
    shader.uniforms.cinder = { value: assets.asphalt_02 }
    shader.fragmentShader =
      'uniform vec3 timeOfYear; uniform sampler2D fibres,cinder;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 p=vMapUv*vec2(1472.,-2048.)/15.;
      vec3 paint=texture2D(map,vMapUv).rgb;
      float turf=smoothstep(.01,.12,paint.g-paint.r);
      float hard=texture2D(cinder,p/3.1).g;
      float grass=texture2D(fibres,p/3.43).g;
      float grain=texture2D(cinder,p/1.57).r;
      float patches=texture2D(fibres,p/19.23).r;
      float wear=mix(hard,grass,turf);
      // Short synthetic blades and fine rubber granules resolve at walking distance.
      vec2 cell=floor(p*vec2(254.,167.));
      vec3 hash=fract(cell.xyx*vec3(.1031,.1030,.0973));
      hash+=dot(hash,hash.yzx+33.33);
      float fibre=fract((hash.x+hash.y)*hash.z)-.5;
      float local=1.-smoothstep(.003,.034,fwidth(p.y)+fwidth(p.x));
      float nap=texture2D(fibres,p*1.31).r;
      float base=.25+.47*patches+1.03*wear+.33*grain+.26*nap;
      paint*=clamp(base,.5,1.65)*(1.+local*.72*fibre);
      paint*=mix(vec3(1.),vec3(1.,.94,1.04),turf);
      paint*=mix(vec3(1.),vec3(1.24,.94,.81),turf*timeOfYear.y);
      vec3 snow=vec3(.71,.79,.9)*(.68+.32*grain+.26*patches);
      diffuseColor.rgb=mix(paint,snow,timeOfYear.z*(.78+.18*turf+.035*wear));
    `,
      )
  }
}
