import * as T from 'three'
import { preparedDetail } from './cellMeshes.js'
import { planCoordinates } from './plazas.js'
import { undergrowth } from './undergrowth.js'
import { pineSprays } from './bogForest.js'
import { rockShip } from './rockShip.js'
import { forestRuins } from './forestRuins.js'
import { ruinsZone, ruinsLocal, ruinsFloor, pitEdge, trackMargin, ridge, ridgePoint } from './forestPlan.js'
import { ridgeDice, rise } from './ridgeShapes.js'
import { unshaped } from './unshaped.js'

import { hill, hillRock, hillTrees } from './lookout.js'
import { schoolSide } from './rockWork.js'
import { bankTrees } from './gagarinaFork.js'
import { outcrop, rockRoots } from './outcrop.js'
import { schoolRock } from './schoolRock.js'
import { school, schoolPines } from './stadiumPlan.js'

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

export function ridgeDetails(scene, H, season, assets, plants, roads, reduced, overcast, [hillShape, schoolShape] = []) {
  const ship = rockShip(H, rise, reduced)
  const rand = ridgeDice()
  function material() {
    const tex = 'lichen_rock'
    const mat = new T.MeshLambertMaterial({
      map: assets[tex],
      normalMap: assets[tex + '_n'],
      normalScale: new T.Vector2().setScalar(0.56),
    })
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
        diffuseColor.rgb=mix(stone,vec3(.59,.66,.78)*(.69+.46*l),season.z*.93);
      `,
        )
      ship.shade(shader)
    }
    return mat
  }
  const bare = unshaped('rock', ['position', 'normal', 'uv', 'relief'], material(), sparse => preparedDetail(bare, 0.4, sparse))
  bare.receiveShadow = bare.castShadow = true
  scene.add(bare)
  const hillLevel = outcrop(scene, hillRock, H, season, assets, hillShape)
  const schoolLevel = schoolRock(scene, H, season, assets, plants, overcast, schoolShape)
  function level(x, z, base) {
    if (z < schoolSide) return schoolLevel(x, z, base)
    if (ruinsZone(x, z)) return ruinsFloor(x, z, base)
    if (z < -7) return hillLevel(x, z, base)
    if (x < 1064 || x > 1154 || z > 180) return base
    for (const s of [ridge]) {
      const [u, v] = planCoordinates(s, x, z)
      if (Math.abs(u) > s.rx || Math.abs(v) > s.rz) continue
      return base + Math.max(0, rise(u, v))
    }
    return base
  }
  forestRuins(scene, H, season, assets, plants, rand)
  const needles = undergrowth(scene, H, season, assets, plants, roads, rand, ridgePoint, (x, z) => level(x, z, H(x, z)))
  pineSprays(scene, needles, season, overcast, rand)
  const rooted = [...hillTrees, ...bankTrees].filter((t) => t[4]).map(([x, z, , r]) => [x, z, r])
  rooted.push(...schoolPines.map(([u, v, , r]) => [...school.point(u, v), r]))
  rockRoots(scene, rooted, (x, z) => level(x, z, H(x, z)), assets)
  const faces = (...box) => {
    hillLevel.faces(...box)
    schoolLevel.faces(...box)
  }
  return { level, faces, ship }
}
