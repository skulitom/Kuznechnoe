import * as T from 'three'

// One soft spot shared by all the trays. Paint it on the tray, not the
// item, but include it in the purchase so it leaves with the bottom layer.
let shade
function shadow() {
  const n = 32, data = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x + .5 - n / 2, y + .5 - n / 2) * 2 / n
    data[(y * n + x) * 4 + 3] = 138 * (1 - T.MathUtils.smoothstep(r, .12, 1))
  }
  const map = new T.DataTexture(data, n, n)
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
}

export function shelfContact({ panel }, x, y, d, w, l, angle, slopeX, slopeD) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const at = (u, v) => {
    const dx = u * c - v * s, dd = u * s + v * c
    return [x + dx, y + dx * slopeX + dd * slopeD + .001, d + dd]
  }
  panel(shade ??= shadow(), [at(-w, -l), at(w, -l), at(w, l), at(-w, l)])
}
