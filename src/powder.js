import * as T from 'three'
import { driftNear, driftFar, packedDepth } from './snowDepth.js'

// Compression is measured downwards from undisturbed snow. Keep the same
// metre coordinates for the wind furrows and crystals as the mesh moves.
export function powder(grits, shade) {
  const material = new T.MeshLambertMaterial({ transparent: true })
  material.userData.unpainted = true
  material.customProgramCacheKey = () => 'snowDrifts'
  material.onBeforeCompile = shader => {
    shader.uniforms.snowGrain = { value: grits }
    shader.uniforms.rootShade = { value: shade.map }
    shader.uniforms.shadeCentre = { value: shade.centre }
    shader.vertexShader = 'attribute float thickness, compression; varying vec4 drift;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        // Rejoin the distant winter terrain beyond the walking area.
        float edge = smoothstep(${driftNear}., ${driftFar}., distance(position.xz, cameraPosition.xz));
        transformed.y -= edge * (thickness + .04);
        drift = vec4(position.xz, thickness - edge * (thickness + .04), compression);
      `)
    shader.fragmentShader = `
      varying vec4 drift;
      uniform mediump sampler2DArray snowGrain;
      uniform sampler2D rootShade;
      uniform vec2 shadeCentre;
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
        if (drift.z <= ${packedDepth}) discard;
        vec2 wind = mat2(.8,.6,-.6,.8) * drift.xy;
        vec4 folds = texture(snowGrain, vec3(wind * vec2(.64,.125), 1.));
        // Let the winter ground show through the thin edge of the bank.
        diffuseColor.a *= smoothstep(${packedDepth}, .095 + .04*(folds.a-.5), drift.z);
        vec4 ice = texture(snowGrain, vec3(drift.xy * 1.36, 0.));
        float range = length(vViewPosition);
        float nearSnow = 1. - smoothstep(21.,32.,range);
        float shadow = texture2D(rootShade,(drift.xy-shadeCentre)/80.+.5).r;
        // Wind packs the shallow troughs. The crests stay soft white.
        float soft = smoothstep(.012,.21, drift.z + .042 * (folds.a - .5));
        float hollow = smoothstep(.002,.052,drift.w);
        float deep = smoothstep(.035,.16,drift.w);
        float lip = smoothstep(.001,.019,-drift.w);
        float grain = nearSnow * .076 * (folds.a - .5) + .16 * (ice.b - .47);
        diffuseColor.rgb = mix(vec3(.61,.70,.81), vec3(.86,.918,.99), soft);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.,1.035,1.055), lip);
        diffuseColor.rgb *= (1. + grain * (1. - .62 * hollow)) * (1. - .54 * nearSnow * shadow);
        // The bottom of the imprint sees less sky. Blue light scattered
        // through the wall reaches farther down than the warm sunlight.
        diffuseColor.rgb *= mix(vec3(1.), vec3(.66,.79,.94), hollow);
      `).replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        vec2 ridges = mat2(.8,-.6,.6,.8) * ((folds.rg - .5) * vec2(.64,.17));
        vec2 facets = ice.rg - .5;
        vec2 slope = nearSnow * (ridges + .28 * facets) * (1. - .63 * hollow);
        normal = normalize(normal - mat3(viewMatrix) * vec3(slope.x,0.,slope.y));
      `).replace('#include <lights_fragment_end>', `
        #include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= 1. + .16 * lip - .29 * deep;
        reflectedLight.directDiffuse *= 1. - .24 * hollow - .36 * deep;
        // Small facets flash as the eye moves, only in direct light. Mip
        // filtering and the short range keep the distance free of shimmer.
        #if NUM_DIR_LIGHTS > 0
          if (range < 7.) {
            vec3 halfRay = normalize(directionalLights[0].direction + normalize(vViewPosition));
            vec3 crystal = normalize(normal - mat3(viewMatrix) * vec3(facets.x,0.,facets.y) * 3.);
            float shine = smoothstep(.97,.999,dot(crystal,halfRay)) * smoothstep(.64,.96,ice.b);
            float glint = shine * shine * (1. - smoothstep(2.,7.,range));
            reflectedLight.directDiffuse *= 1. + 1.3 * glint * (1. - hollow);
          }
        #endif
      `)
  }
  return material
}
