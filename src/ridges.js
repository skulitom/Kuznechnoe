import * as T from 'three'
import { gridIndex, preparedDetail } from './cellMeshes.js'
import { planCoordinates } from './plazas.js'
import { undergrowth } from './undergrowth.js'
import { pineSprays } from './bogForest.js'
import { rockShip } from './rockShip.js'
import { forestRuins } from './forestRuins.js'
import { ruinsZone, ruinsLocal, ruinsFloor, pitEdge, trackMargin, ridge, ridgeCaps, ridgePoint } from './forestPlan.js'

import { hill, shelf } from './lookout.js'
import { schoolRock } from './schoolRock.js'

function cap(x, z, u, v, a, b, h) {
  const f = 1 - ((x - u) / a) ** 2 - ((z - v) / b) ** 2
  return f > 0 ? h * Math.sqrt(f) : f * 2
}
function rise(u, v) {
  const noise =
    0.075 * Math.sin(0.77 * u + 0.91 * v) +
    0.05 * Math.sin(v * 2.8 - u * 0.62) +
    0.025 * Math.cos(3.2 * u + v * 2.4)
  let top = -Infinity
  for (const lobe of ridgeCaps) top = Math.max(top, cap(u, v, ...lobe))
  return top + noise - 0.21
}

export function inClearing(x, z) {
  if (ruinsZone(x, z)) {
    const [u, v] = ruinsLocal(x, z)
    if (pitEdge(u, v) < 3.7) return true
  }
  if (trackMargin(x, z) < 2.04) return true
  if (x > 1062 && x < 1121 && z > -57 && z < -7) return true
  if (x < 1065 || x > 1154 || z < -48 || z > 236) return false
  for (const s of [hill, ridge]) {
    const [u, v] = planCoordinates(s, x, z)
    if ((u / s.rx) ** 2 + (v / s.rz) ** 2 < 1) return true
  }
  return false
}

export function ridgeDetails(scene, H, season, assets, plants, roads, reduced, overcast) {
  const ship = rockShip(H, rise, reduced)
  const { sin, cos } = Math
  // Keep the forest clearing independent of the garden on the hill.
  let seed = 2777965128
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function world(s, u, v) {
    return [s.x + u * cos(s.angle) - v * sin(s.angle), s.z + u * sin(s.angle) + v * cos(s.angle)]
  }
  for (const site of [hill, ridge]) {
    const width = site.rx * 2,
      depth = site.rz * 2
    const rate = site === hill ? 9 : 5
    const geo = new T.PlaneGeometry(width, depth, width * rate, depth * rate)
    geo.rotateX(-Math.PI / 2)
    const { position, uv } = geo.attributes
    const relief = site === ridge ? new Float32Array(position.count) : null
    for (let i = 0; i < position.count; i++) {
      const u = position.getX(i),
        v = position.getZ(i),
        [x, z] = world(site, u, v)
      const y = H(x, z)
      const top = site === hill ? shelf(u, v) : y + rise(u, v)
      if (relief) relief[i] = top - y
      position.setXYZ(i, x, Math.max(y - 0.45, top), z)
      uv.setXY(i, u / 5, v / 5)
    }
    if (relief) geo.setAttribute('relief', new T.BufferAttribute(relief, 1))
    geo.computeVertexNormals()
    const tex = site === hill ? 'rock_pitted_mossy' : 'lichen_rock'
    const mat = new T.MeshLambertMaterial({
      map: assets[tex],
      normalMap: assets[tex + '_n'],
      normalScale: new T.Vector2().setScalar(site === hill ? 0.39 : 0.56),
    })
    mat.defines = { PALE: site === hill ? 1 : 0 }
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.season = season
      shader.uniforms.moss = { value: assets.concrete_moss }
      shader.fragmentShader =
        'uniform vec3 season; uniform sampler2D moss;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
        vec3 rock=texture2D(map,vMapUv).rgb;
        vec3 detail=texture2D(map,vMapUv*4.37).rgb;
        float l=dot(rock,vec3(.24,.55,.21));
        float fine=dot(detail,vec3(.24,.55,.21));
        vec3 green=texture2D(moss,vMapUv*.64).rgb;
        #if PALE
          vec2 m=vMapUv*5.;
          float mineral=texture2D(map,vMapUv*11.7).g;
          float cloud=texture2D(moss,vMapUv*1.84).g;
          float split=m.y-.76*m.x-.622-.14*sin(m.x*.92);
          float flaw=m.y+.096*m.x+.064*sin(1.32*m.x)+.042*sin(3.034*m.x);
          float vein=min(abs(flaw),abs(m.y-.69*m.x+3.+.143*cos(m.x)));
          float shade=1.-smoothstep(.03,.31,abs(split));
          float pit=1.-smoothstep(.012,.079,vein+.083*(fine-.56));
          float grit=clamp((mineral-.42)*1.25+1.56*fine,.17,1.67);
          float weather=smoothstep(.42,.71,cloud+.16*l-.13*fine+.17*shade);
          vec2 g=m*149.;
          vec4 seed=fract(floor(g.xyxy*vec4(1.,1.,.47,.47))*vec4(.1031,.11369,.13535,.19697));
          seed+=dot(seed,seed.zywx+33.33);
          float dust=fract((seed.x+seed.y)*seed.z);
          float sand=fract((seed.z+seed.w)*seed.x);
          float contrast=1.-smoothstep(1.35,4.,length(fwidth(g)));
          float pepper=1.+contrast*(.66*(dust-.5)+.58*(sand-.5));
          vec3 stone=vec3(1.195,1.08,1.028)*pow(l,1.79)*(.74+.38*grit)*pepper;
          stone=mix(stone,vec3(.14,.143,.084)*grit,weather*.76);
          float grass=smoothstep(2.6,5.,-m.x)*(1.-smoothstep(4.85,7.86,-m.x));
          float damp=smoothstep(.39,.58,green.g+cloud*.19+grass*.18+.13*(grit-.76));
          stone=mix(stone,vec3(.194,.16,.089)*(.16+.73*grit)*pepper,damp*.68);
          // Wet ledges retain shaggy moss. Break the broad lichen coat at
          // the lip and leave the steeper joint faces dark in autumn.
          float coat=texture2D(moss,vMapUv*3.4+fine*.19).g;
          float pockets=smoothstep(.31,.53,.41*cloud+.39*green.r+.42*coat+.19*grass+.18*shade);
          float fall=season.y*(.29+.44*pockets);
          stone=mix(stone,stone*vec3(.49,.42,.38),fall);
          vec3 matGreen=mix(vec3(.056,.082,.028),vec3(.239,.207,.06),season.y);
          stone=mix(stone,matGreen*(.211+2.46*coat)*pepper,pockets*.71);
          stone*=1.-.59*pit-.27*shade;
        #else
          float fleck=texture2D(moss,vMapUv*2.74).r;
          float lichen=smoothstep(.30,.58,l+.29*fine+.22*fleck);
          float soft=smoothstep(.313,.513,green.g+.14*fleck+.14*fine-.23*l);
          vec3 granite=vec3(1.09,1.01,.994)*pow(l,1.27)*(.6+fine*1.68);
          vec3 gold=mix(vec3(.188,.148,.078),vec3(.504,.42,.121),smoothstep(.28,.48,green.r));
          vec3 stone=mix(granite,gold*(.44+fine+fleck*.94),soft*.8);
          stone=mix(stone,vec3(.73,.72,.708)*(.37+1.23*fine),lichen*.8);
          vec2 m=vMapUv*5.;
          float vein=abs(m.y-.67*sin(m.x*.63)-.28);
          float tuft=1.-smoothstep(.14,.98,vein-.38*cos(m.x*.863)+1.7*(fine-.18));
          // Broken turf widens towards the two eastern pines.
          tuft=max(tuft,smoothstep(1.8,8.,m.x)*smoothstep(.19,.53,green.g+.30*fleck-.23*l+.21*(fine-.18)));
          tuft*=smoothstep(-7.9,-5.9,m.x);
          stone=mix(stone,vec3(.226,.256,.068)*(.41+1.47*fine+fleck),tuft*.85);
        #endif
        diffuseColor.rgb=mix(stone,vec3(.59,.66,.78)*(.69+.46*l),season.z*.93);
      `,
        )
      if (site === ridge) ship.shade(shader)
    }
    const mesh = new T.Mesh(geo, mat)
    mesh.receiveShadow = mesh.castShadow = true
    preparedDetail(mesh, 0.4, gridIndex(geo, site === hill ? 4 : 2))
    scene.add(mesh)
  }
  const schoolLevel = schoolRock(scene, H, season, assets, plants, overcast)
  function level(x, z, base) {
    if (z < -505) return schoolLevel(x, z, base)
    if (ruinsZone(x, z)) return ruinsFloor(x, z, base)
    if (x < 1064 || x > 1154 || z < -47 || z > 180) return base
    for (const s of [hill, ridge]) {
      const [u, v] = planCoordinates(s, x, z)
      if (Math.abs(u) > s.rx || Math.abs(v) > s.rz) continue
      return s === hill ? Math.max(base, shelf(u, v)) : base + Math.max(0, rise(u, v))
    }
    return base
  }
  forestRuins(scene, H, season, assets, plants, rand)
  const needles = undergrowth(scene, H, season, assets, plants, roads, rand, ridgePoint, (x, z) => level(x, z, H(x, z)))
  pineSprays(scene, needles, season, overcast, rand)
  return { level, ship }
}
