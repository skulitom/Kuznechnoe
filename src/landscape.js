import { findPlaces, placeWork, sharePlaces, withPlaces } from './groundPlaces.js'
import { snowPrints } from './lakeWinter.js'
import { groundNoise } from './stoneSurface.js'
import { looseGround } from './grit.js'
import { minerals } from './granite.js'
import { knollGround, knollLight } from './knollGround.js'
import { forestFloor } from './treeShade.js'
import { litterMap, fallenLeaves } from './forestFloor.js'
import { groveGLSL } from './creekWood.js'
import { courtOnGround, courtThaw } from './courtWinter.js'
import { groundUV, terrainSurface } from './terrainSurface.js'
import * as T from 'three'
import { tileBounds } from './terrainGrid.js'
import { terrainMeshes } from './terrainMeshes.js'

export { clamp, rand } from './scenery.js'
export { sampler } from './paving.js'
export { sky } from './sky.js'
export { water } from './lakeSurface.js'
export { forest, plantForest } from './forestScene.js'
export { verges } from './verges.js'

// Include the helpers in the draft so placeWork counts their cost. Once the
// places are known, leave out whole definitions with no remaining callers.
const localHelpers = [
  [courtThaw, /\b(?:thaw|band)\s*\(/],
  [snowPrints, /\b(?:imprints|snowTracks)\b/],
  [groveGLSL, /\bcreekGrove\b/],
]
function localSurface(source, keep, places) {
  let text = withPlaces(source, keep, places)
  for (const [helper, used] of localHelpers) {
    const rest = text.replace(helper, '')
    if (!used.test(rest)) text = rest
  }
  return text
}

export function turf(scene, heights, ground, season, assets, cover, tracks, shade, software = false) {
  cover.minFilter = cover.magFilter = T.NearestFilter
  cover.generateMipmaps = false
  ground.colorSpace = T.SRGBColorSpace
  ground.anisotropy = 8
  const litter = litterMap()
  const surface = (s) => {
    courtOnGround(s, season, assets)
    minerals(s, assets)
    s.vertexShader = groundUV +
      'attribute float wet; attribute vec4 grove; attribute vec4 fillDepth; varying float bankWet,sandFill; varying vec4 stand; varying vec3 woodland;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      bankWet=wet; stand=grove; sandFill=fillDepth.x; woodland=fillDepth.yzw;
      rockP=position;
      rockN=normal;
    `,
      )
    s.uniforms.season = season
    for (const [k, v] of Object.entries({
      cover,
      snowTracks: tracks,
      fen: assets.bog,
      geology: assets.geology,
      haul: assets.haul,
      grass: assets.grass_ground,
      rootShade: shade.map,
      shadeCentre: shade.centre,
      floorMap: assets.forrest_ground_01,
      litterMap: litter,
    }))
      s.uniforms[k] = { value: v }
    s.fragmentShader =
      groundNoise +
      '\n' +
      snowPrints +
      'varying float bankWet,sandFill; varying vec4 stand; varying vec3 woodland; float knollRise=0.; uniform sampler2D fen,haul,geology,cover,grass,floorMap; uniform vec3 season;\n' +
      forestFloor +
      fallenLeaves +
      groveGLSL +
      s.fragmentShader.replace('#include <map_fragment>', terrainSurface)
      // Its samplers are the ones of minerals(), which stand between the helpers above and main().
      .replace('void main() {', () => knollGround + 'void main() {')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + knollLight)
    looseGround(s, assets)
  }
  // Each tile's program holds the places that lie on it. The text before compiling
  // already shows where they are.
  const { vertexShader, fragmentShader } = T.ShaderLib.lambert, draft = { uniforms: {}, vertexShader, fragmentShader }
  surface(draft)
  const everywhere = findPlaces(draft.fragmentShader)
  // Hardware can compile four smaller programs in parallel. Software
  // draws every variant before play. Two avoid repeating most of the
  // shared code while keeping each view's set of local effects bounded.
  const { programs, uses } = sharePlaces(everywhere, tileBounds(), software ? 2 : 4, placeWork(draft.fragmentShader, everywhere))
  const grounds = programs.map((keep, i) => {
    const mat = new T.MeshLambertMaterial({ map: ground })
    mat.userData.terrain = true
    // Winter courts and granite use the same gravel. Share that sampler
    // to keep the shadowed terrain within WebGL 2's sixteen texture units.
    mat.defines = { ...mat.defines, TERRAIN_GRIT: 1 }
    mat.customProgramCacheKey = () => 'ground' + i
    // Reuse the spans in the Lambert draft for each program, including later
    // mist and context-restoration passes. Weather wraps this source afterwards.
    let fragment
    mat.onBeforeCompile = (s) => {
      if (s.vertexShader === vertexShader && s.fragmentShader === fragmentShader) {
        Object.assign(s.uniforms, draft.uniforms)
        s.vertexShader = draft.vertexShader
        fragment ??= localSurface(draft.fragmentShader, keep, everywhere)
        s.fragmentShader = fragment
      } else {
        // A caller supplied a different shader. The draft offsets no longer apply.
        surface(s)
        s.fragmentShader = localSurface(s.fragmentShader, keep)
      }
    }
    return mat
  })
  // The graphics driver takes seconds for each of these programs. They differ only in the places that lie on
  // their tiles, so far away one that is ready does for another. See programQueue.js.
  for (const mat of grounds) mat.standIns = grounds
  // A small square for each program, so they can start compiling early.
  const samples = grounds.map(material => {
    const m = new T.Mesh(new T.PlaneGeometry(), material)
    m.receiveShadow = true
    return m
  })
  return { samples, ...terrainMeshes(scene, Math.sqrt(heights.length), grounds, uses, software) }
}
