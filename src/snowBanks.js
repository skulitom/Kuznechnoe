// Low drifts against the platform in winter, isolated patches on the hill at thaw.
// Each ring follows the ground. The irregular outer skirt ends below grade.
export function snowBanks({ scene, season, H, Batch }, patches, spring = false) {
  const batch = new Batch()
  for (const [x, z, a, b, angle, h] of patches) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    function point(i, r) {
      const t = (i * Math.PI) / 10
      const scale =
        r * (1 + 0.13 * Math.cos(5 * t + x) + 0.11 * Math.sin(3 * t + z) + 0.06 * Math.cos(8 * t - z))
      const u = scale * a * Math.cos(t),
        w = scale * b * Math.sin(t)
      const X = x + u * c - w * s,
        Z = z + u * s + w * c
      return [X, H(X, Z) + h * (1 - r * r) + 0.028 - 0.058 * r ** 5, Z]
    }
    const centre = point(0, 0)
    for (let i = 0; i < 20; i++) {
      batch.face([centre, point(i + 1, 0.38), point(i, 0.38)], 0xf1f4fb, null, [0, 1, 2])
      for (const [a, b] of [
        [0.38, 0.77],
        [0.77, 1],
      ])
        batch.face([point(i, a), point(i + 1, a), point(i + 1, b), point(i, b)], 0xf1f4fb)
    }
  }
  const m = batch.finish(scene).material
  m.userData.unpainted = true
  m.customProgramCacheKey = () => (spring ? 'thaw' : 'drifts')
  m.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.fragmentShader =
      'uniform vec3 season;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nif(season.' + (spring ? 'x' : 'z') + '<.5)discard;',
      )
  }
}
