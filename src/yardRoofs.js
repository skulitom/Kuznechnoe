import * as T from 'three'
import { boundInstances, edgeDetail } from './spatialBatches.js'

// Local +X runs along the eave, +Z down the slope. A sheet contains
// six waves. Share the curved silhouette and the thin exposed cut edges.
export function fibreCementSheet() {
  const positions = [],
    normals = [],
    uv = [],
    indices = []
  const steps = 48,
    height = 0.021
  for (let i = 0; i <= steps; i++) {
    const x = i / steps,
      angle = 12 * Math.PI * x
    const y = height * (1 - Math.cos(angle))
    const normal = new T.Vector3(-height * 12 * Math.PI * Math.sin(angle), 1, 0).normalize()
    for (const z of [0, 1]) {
      positions.push(x, y, z)
      normals.push(...normal)
      uv.push(x, z)
    }
    const n = i * 2
    if (i) indices.push(n - 2, n - 1, n, n, n - 1, n + 1)
  }
  const surfaceCount = indices.length
  for (const z of [0, 1]) {
    const start = positions.length / 3
    for (let i = 0; i <= steps; i++) {
      const x = i / steps,
        y = positions[i * 6 + 1]
      for (const h of [-0.009, 0]) {
        positions.push(x, y + h, z)
        normals.push(0, 0, z ? 1 : -1)
        uv.push(x, z)
      }
      const n = start + i * 2
      if (i) indices.push(...(z ? [n - 2, n, n - 1, n - 1, n, n + 1] : [n - 2, n - 1, n, n, n - 1, n + 1]))
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.userData.surfaceCount = surfaceCount
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return geometry
}

export function yardRoofs() {
  const groups = new Map()
  function cover(first, last, opposite, tint) {
    const across = last.clone().sub(first),
      run = opposite.clone().sub(first)
    const n = Math.max(1, Math.round(across.length() / 0.975))
    across.divideScalar(n)
    const up = run.clone().cross(across).normalize()
    // Keep all transforms right handed, even on the opposite gable slope.
    if (up.y < 0) {
      first = last
      across.negate()
      up.negate()
    }
    const key = Math.floor(first.x / 170) + ',' + Math.floor(first.z / 170)
    if (!groups.has(key)) groups.set(key, [])
    const sheets = groups.get(key)
    for (let i = 0; i < n; i++) {
      const origin = first.clone().addScaledVector(across, i)
      const transform = new T.Matrix4().makeBasis(across, up, run).setPosition(origin)
      const colour = new T.Color(tint).lerp(new T.Color(0x929490), 0.78)
      colour.multiplyScalar(1 + 0.09 * Math.sin(i * 83 + first.x))
      sheets.push([transform, colour])
    }
  }
  function finish(scene, assets, season) {
    const geometry = fibreCementSheet()
    const surface = new T.Uint16BufferAttribute(geometry.index.array.subarray(0, geometry.userData.surfaceCount), 1)
    // At range the ridges are smaller than a pixel. Keep the sheet's
    // endpoints, UVs, staining and winter coating on the same roof plane.
    const last = geometry.userData.surfaceCount / 3
    const flat = new T.Uint16BufferAttribute([0, 1, last, last, 1, last + 1], 1)
    const material = new T.MeshLambertMaterial({ map: assets.concrete_wall_004, side: T.DoubleSide })
    material.onBeforeCompile = (shader) => {
      shader.uniforms.season = season
      shader.uniforms.lichen = { value: assets.lichen_rock }
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
        #include <uv_vertex>
        vMapUv=uv*vec2(1.,length(instanceMatrix[2].xyz));
        vRoofFace=normal.y;
        vSheetOffset=instanceMatrix[3].xz*.367;
      `,
      )
      shader.vertexShader = 'varying vec2 vSheetOffset; varying float vRoofFace;\n' + shader.vertexShader
      shader.fragmentShader =
        'uniform sampler2D lichen; uniform vec3 season; varying vec2 vSheetOffset; varying float vRoofFace;\n' +
        shader.fragmentShader.replace('#include <map_fragment>', '').replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          vec2 pos=vMapUv;
          vec2 tile=pos*.56+vSheetOffset;
          float rock=texture2D(map,tile).r;
          float speck=texture2D(lichen,tile*1.24).g;
          float stain=texture2D(lichen,tile*.56).g;
          // Pale mineral crust and darker water streaks between the waves.
          float trough=.5+.5*cos(pos.x*37.6991);
          float lap=smoothstep(.963,.995,fract(pos.y/1.72));
          float dirt=1.+(rock-.46)*3.6+(stain-.22)*1.05+(speck-.22)*1.47;
          diffuseColor.rgb*=clamp(dirt,.47,1.65)*(1.-.16*trough);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.104,.094,.052),smoothstep(.28,.54,stain)*.59);
          float weather=smoothstep(.27,.52,speck+stain*.11);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.62,.58),weather*.68);
          if(gl_FrontFacing && vRoofFace>.5){
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.78,.80),season.z*.92);
          }else diffuseColor.rgb*=.47;
          diffuseColor.rgb*=1.-.29*lap;
        `,
        )
    }
    for (const sheets of groups.values()) {
      const mesh = new T.InstancedMesh(geometry, material, sheets.length)
      mesh.name = 'Corrugated fibre cement'
      for (const [i, [matrix, color]] of sheets.entries()) {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, color)
      }
      // A long row of sheds can wrap the camera in its bounding sphere
      // even when the whole row is across the yard or behind the player.
      boundInstances(mesh)
      edgeDetail(mesh, surface, 36, flat, 105, mesh.boundingBox)
      mesh.castShadow = true
      mesh.receiveShadow = true
      scene.add(mesh)
    }
  }
  return { cover, finish }
}

// Two slopes of sheet from a ridge between the points `a` and `b`. `half` is half the width
// between the walls and `reach` runs on to the eaves.
export function gableRoof({ cover, solid, rod }, a, b, { half, reach, rise, over, tint, trim, ridge }) {
  const axis = b.clone().sub(a).normalize()
  // Allow for slightly different gable widths and seat the corrugations
  // on a dark soffit so the upper brick course cannot poke through.
  const from = a.clone().addScaledVector(axis, -over), to = b.clone().addScaledVector(axis, over)
  from.y += 0.043
  to.y += 0.043
  for (const sign of [-1, 1]) {
    const lip = from.clone()
    lip.x -= axis.z * reach * sign
    lip.z += axis.x * reach * sign
    lip.y -= rise * reach / half
    const farLip = lip.clone().sub(from).add(to)
    const underside = [from, to, farLip, lip].map((v) => {
      const p = v.clone()
      p.y -= 0.031
      return p
    })
    solid.face(underside, trim)
    cover(from, to, lip, tint)
    for (const start of [from, to]) rod(start, lip.clone().sub(from).add(start), 0.052, trim)
  }
  rod(from, to, 0.079, ridge)
}
