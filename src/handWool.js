import { CylinderGeometry, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshLambertMaterial } from 'three'
import { summerTee } from './garments.js'
import { jacketColor, skinColor } from './partyPlayers.js'

// The close-up sleeves have their own UVs and often fill half the screen.
// Modulate the same dye as the walker's skin with a small shared weave.
// The greys here are linear light multipliers, not display colours.
const cloth = new Map()
function weave(top) {
  const size = 128, pixels = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const row = y % 32, stitch = (x + (x & 4 ? -y : y)) & 3
    let light = 255 - stitch * 11
    if (top === 'stripeKnit' && row < 15) light *= y % 64 < 32 ? .29 : .5
    if (top === 'puffer') {
      const fold = Math.sin(row * Math.PI / 32)
      light = 125 + 125 * Math.sqrt(fold) - (row === 0 && (x & 4) ? 28 : 0)
    }
    const i = 4 * (x + size * y)
    pixels[i] = pixels[i + 1] = pixels[i + 2] = light
    pixels[i + 3] = 255
  }
  const pattern = new DataTexture(pixels, size, size)
  pattern.magFilter = LinearFilter
  pattern.minFilter = LinearMipmapLinearFilter
  pattern.generateMipmaps = true
  pattern.needsUpdate = true
  return pattern
}

export const shortSleeves = state => !state?.canvas && state?.top === summerTee.id
export const forearmColor = (slot, state) => shortSleeves(state) ? skinColor(slot) : jacketColor(slot, state)

export function dressSleeve(material, slot, state, parts) {
  const bare = shortSleeves(state)
  if (parts) for (const part of parts) part.scale.x = part.scale.z = bare ? .7 : 1
  dressFabric(material, slot, state, bare)
}

export function dressFabric(material, slot, state, bare = false) {
  material.color.setHex(bare ? skinColor(slot) : jacketColor(slot, state))
  const top = !bare && !state?.canvas && state?.top
  const pattern = top === 'stripeKnit' || top === 'puffer' ? top : top ? 'knit' : null
  if (pattern && !cloth.has(pattern)) cloth.set(pattern, weave(pattern))
  const next = cloth.get(pattern) ?? null
  if (!!material.map !== !!next) material.needsUpdate = true
  material.map = next
}

// The opening hands wear the plain jacket. A jumper changes the
// shader the first time a sleeve comes up. All three weaves share
// one program and the wrist already has the sleeve's normals and UVs.
export function sleeveSample() {
  const jacket = new MeshLambertMaterial({ userData: { held: true } })
  dressFabric(jacket, 0, { top: 'teal' })
  return new Mesh(wristShape(), jacket)
}

// Both the close-up glove and the walker's vertex-coloured hands wear this wool.
export const woolColor = 0x334b64, trimColor = 0xffbf54
export const wool = new MeshLambertMaterial({ userData: { held: true }, color: woolColor })
export const trim = new MeshLambertMaterial({ userData: { held: true }, color: trimColor })

// The same knitted cuff on every sleeve. The wrist is at the origin
// and the sleeve runs down -Y. All three bands share their geometry
// across both arms, held items and gestures.
let bands, wrist
export function wristShape() {
  return wrist ??= new CylinderGeometry(.034, .039, .067, 24).scale(1, 1, .84)
}
export function cuffBands() {
  return bands ??= [
    [-.019, new CylinderGeometry(.044, .057, .067, 24), wool],
    [-.015, new CylinderGeometry(.052, .053, .006, 24), trim],
    [-.028, new CylinderGeometry(.054, .055, .004, 24), trim],
  ]
}
export function addCuff(parent, hand = wool) {
  const [cuff, ...stripes] = cuffBands().map(([y, geometry, material]) => {
    const mesh = new Mesh(geometry, material === wool ? hand : material)
    mesh.position.y = y
    parent.add(mesh)
    return mesh
  })
  return bare => {
    cuff.geometry = bare ? wristShape() : cuffBands()[0][1]
    for (const stripe of stripes) stripe.visible = !bare
  }
}
