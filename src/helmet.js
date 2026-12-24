import * as T from 'three'

const { PI, cos, max, sin } = Math
const shellOfHelmet = [[0.135, 0.012], [0.13, 0.05], [0.116, 0.082], [0.09, 0.108], [0.05, 0.123], [0, 0.128]]
let helmetShape
// A hard hat with a peak and a rib along the crown, with its opening at y = 0. It looks along -z.
export function helmetGeometry() {
  if (helmetShape) return helmetShape
  const n = 28, at = [], index = [], round = (r, y, i, k = 1) => { const a = i / n * 2 * PI, rib = Math.abs(cos(a)) < 0.16 && y > 0.05 ? 0.005 : 0; return [r * k * cos(a), y + rib, r * 1.14 * k * sin(a)] }
  const rows = [
    // The brim is widest ahead, where the peak is.
    Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 2 * PI, peak = max(0, -sin(a)) ** 2; return [0.146 * cos(a), -0.004 - 0.012 * peak, (0.163 + 0.04 * peak) * sin(a)] }),
    ...shellOfHelmet.map(([r, y]) => Array.from({ length: n + 1 }, (_, i) => round(r, y, i))),
  ]
  for (const row of rows) for (const p of row) at.push(...p)
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; index.push(a, b, a + 1, a + 1, b, b + 1) }
  helmetShape = new T.BufferGeometry()
  helmetShape.setAttribute('position', new T.Float32BufferAttribute(at, 3)); helmetShape.setIndex(index); helmetShape.computeVertexNormals()
  return helmetShape
}
