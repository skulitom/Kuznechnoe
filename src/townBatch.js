import * as T from 'three'
import { groundNormals, indexedNormals } from './meshNormals.js'
import { Numbers } from './numbers.js'

// Thousands of faces share a few colours, and reading one takes three powers.
const tones = new Map()
function tone(colour) {
  if (typeof colour === 'object') return colour
  let found = tones.get(colour)
  if (!found) tones.set(colour, found = new T.Color(colour))
  return found
}
const square = [0, 1, 2, 0, 2, 3]

// The paving follows this town's terrain. A custom floor (steps, a deck)
// keeps its own normals even while another town is under construction.
export function batchesFor(ground) {
  return class Batch {
    static ground = ground
    constructor(Kind) {
      this.Kind = Kind
      this.clear()
    }
    clear() {
      this.draped = [] // the runs of vertices that follow the ground
      this.vertices = new Numbers(this.Kind)
      this.uv = new Numbers(this.Kind)
      this.colours = new Numbers(this.Kind)
      this.index = new Numbers(Uint32Array)
    }
    face(pts, colour, uv, indices = square) {
      this.roof?.face(pts, indices)
      const { vertices, colours, index } = this, start = vertices.length / 3
      const { r, g, b } = tone(colour)
      let k = vertices.room(3 * pts.length), c = colours.room(3 * pts.length)
      const places = vertices.array, tints = colours.array
      for (const p of pts) {
        if (p.isVector3) {
          places[k++] = p.x
          places[k++] = p.y
          places[k++] = p.z
        } else {
          places[k++] = p[0]
          places[k++] = p[1]
          places[k++] = p[2]
        }
        tints[c++] = r
        tints[c++] = g
        tints[c++] = b
      }
      if (uv) {
        k = this.uv.room(uv.length)
        const { array } = this.uv
        for (let i = 0; i < uv.length; i++) array[k++] = uv[i]
      }
      k = index.room(indices.length)
      const { array } = index
      for (let i = 0; i < indices.length; i++) array[k++] = start + indices[i]
    }
    finish(scene, map = null, options = {}, cast = false, sharedMaterial = null) {
      const geo = new T.BufferGeometry()
      for (const [k, v, s] of [
        ['position', this.vertices, 3],
        ['color', this.colours, 3],
        ['uv', this.uv, 2],
      ]) {
        if (v.length) geo.setAttribute(k, new (this.Kind ? T.Float32BufferAttribute : T.BufferAttribute)(v.used, s))
      }
      const Index = this.vertices.length > 3 * 65535 ? T.Uint32BufferAttribute : T.Uint16BufferAttribute
      geo.setIndex(new Index(this.index.used, 1))
      indexedNormals(geo)
      for (const part of this.draped) groundNormals(geo, part)
      this.clear()
      const material = sharedMaterial ?? new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide, ...options })
      const mesh = new T.Mesh(geo, material)
      mesh.castShadow = cast
      mesh.receiveShadow = true
      scene.add(mesh)
      return mesh
    }
  }
}
