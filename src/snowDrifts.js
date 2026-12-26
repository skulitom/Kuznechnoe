import * as T from 'three'

export const driftNear = 27, driftFar = 42

// The snow is lit by the same sun, sky, lamps and tree shadows as the soil.
// In thin spots the dull, compacted base shows through. Stretch the grain
// across the wind, with a much finer skin on top of each rounded crest.
function powder(grits, shade) {
  const material = new T.MeshLambertMaterial()
  material.userData.unpainted = true
  material.customProgramCacheKey = () => 'snowDrifts'
  material.onBeforeCompile = shader => {
    shader.uniforms.snowGrain = { value: grits }
    shader.uniforms.rootShade = { value: shade.map }
    shader.uniforms.shadeCentre = { value: shade.centre }
    shader.vertexShader = 'attribute float thickness; varying vec3 drift;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        // Rejoin the distant winter terrain beyond the walking area.
        float edge = smoothstep(${driftNear}., ${driftFar}., distance(position.xz, cameraPosition.xz));
        transformed.y -= edge * (thickness + .04);
        drift = vec3(position.xz, thickness - edge * (thickness + .04));
      `)
    shader.fragmentShader = `
      varying vec3 drift;
      uniform mediump sampler2DArray snowGrain;
      uniform sampler2D rootShade;
      uniform vec2 shadeCentre;
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
        if (drift.z < .006) discard;
        vec2 wind = mat2(.8,.6,-.6,.8) * drift.xy;
        vec4 folds = texture(snowGrain, vec3(wind * vec2(.19,.078),1.));
        vec4 grains = texture(snowGrain, vec3(drift.xy*.83,1.));
        float soft = smoothstep(.018,.38,drift.z+.18*(folds.a-.5));
        float shadow = texture2D(rootShade,(drift.xy-shadeCentre)/80.+.5).r;
        float nearSnow = 1.-smoothstep(21.,32.,length(vViewPosition));
        diffuseColor.rgb = mix(vec3(.46,.55,.66), vec3(.84,.89,.96), soft);
        diffuseColor.rgb *= (1.+.52*(folds.b-.486)+.64*(grains.b-.486))*(1.-.54*nearSnow*shadow);
      `).replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        vec2 ridges = mat2(.8,-.6,.6,.8) * (folds.rg-.5) * vec2(.44,.19);
        vec2 grain = nearSnow * (ridges + .34*(grains.rg-.5));
        normal = normalize(normal + mat3(viewMatrix) * vec3(grain.x,0.,grain.y));
      `)
  }
  return material
}

// Reuse one indexed patch. Its triangles have the same diagonal as the
// height survey. Only the outside skirt depends on the camera position.
export function snowDrifts(scene, depth, grits, shade) {
  const span = 96
  const geometry = new T.PlaneGeometry(span, span, span, span)
  const { position, normal } = geometry.attributes
  const thickness = new T.BufferAttribute(new Float32Array(position.count), 1)
  geometry.setAttribute('thickness', thickness)
  // The normal pass reads the index each time. Keep its CPU copy on mobile.
  for (const attribute of [position, normal, geometry.index, thickness]) attribute.setUsage(T.DynamicDrawUsage)
  const mesh = new T.Mesh(geometry, powder(grits, shade))
  mesh.visible = mesh.frustumCulled = false
  mesh.receiveShadow = true
  scene.add(mesh)
  let west, north, last
  const start = x => 8 * Math.round(x / 8) - span / 2
  return (state, eye) => {
    depth.weather(state)
    mesh.visible = state.season === 3 && state.mode === 'walk'
    if (!mesh.visible) return
    const x = start(eye.x), z = start(eye.z), fresh = Math.round((state.freshSnow || 0) * 255)
    if (x === west && z === north && last === fresh) return
    west = x
    north = z
    last = fresh
    for (let j = 0, k = 0; j <= span; j++) for (let i = 0; i <= span; i++, k++) {
      const p = depth.vertex(x + i, z + j)
      const snow = p.bed + p.loose * fresh / 255
      thickness.setX(k, snow)
      position.setXYZ(k, p.x, p.y + snow, p.z)
    }
    geometry.computeVertexNormals()
    position.needsUpdate = thickness.needsUpdate = true
  }
}
