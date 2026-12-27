import { CanvasTexture, Mesh, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { story } from './gameMode.js'
import { bed, returnedSignal } from './observerPlan.js'
import { observerProps } from './observerProps.js'

// The oldest cuts are nearly rubbed away. Every morning another pair turns
// up together. Once the slab fills, the writer starts over in the old grooves.
function countDays(g, day) {
  g.clearRect(0, 0, 660, 440)
  g.lineCap = 'round'
  const end = 240 + day * 2, space = 450
  const wobble = i => Math.sin(i * 79.7)
  for (let i = 0; i < Math.min(end, space); i++) {
    const age = (end - 1 - i) % space
    const group = Math.floor(i / 5), k = i % 5, row = Math.floor(group / 10)
    const x = 27 + (group % 10) * 65 + 6 * wobble(group) + 4 * wobble(row)
    const y = 27 + row * 48 + 4 * wobble(group + 93) + 2 * wobble(i)
    const a = k === 4 ? x - 9 : x + k * 9 + wobble(i + 28)
    const b = k === 4 ? x + 35 : a + 4 * wobble(i + 50)
    g.strokeStyle = age < 2 ? '#9a3623' : '#201f20'
    g.globalAlpha = age < 2 ? .98 : Math.max(.38, .89 - age * .0018 + .09 * wobble(i))
    g.lineWidth = (age < 2 ? 4.8 : 3.3) + .6 * wobble(i + 40)
    g.beginPath()
    g.moveTo(a, y + (k === 4 ? 10 : -17))
    g.lineTo((a + b) / 2 + wobble(i + 20), y)
    g.lineTo(b, y + (k === 4 ? -12 : 16 + 3 * wobble(i + 30)))
    g.stroke()
  }
}

function make(scene) {
  const root = observerProps()
  root.position.set(bed.x, bed.y, bed.z)
  root.rotation.y = bed.face
  const canvas = document.createElement('canvas')
  canvas.width = 660
  canvas.height = 440
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  const marks = new Mesh(new PlaneGeometry(1.56, 1.04), new MeshLambertMaterial({
    map, transparent: true, depthWrite: false, userData: { late: true, streetObjects: true },
  }))
  marks.position.set(-1.68, .84, 0)
  root.add(marks)
  scene.add(root)
  return { root, map }
}

export function observerView(scene) {
  let site, counted
  return s => {
    if (s.mode !== 'walk' || !story() || (s.x - bed.x) ** 2 + (s.z - bed.z) ** 2 > 38 ** 2) {
      if (site) site.root.visible = false
      return
    }
    site ??= make(scene)
    site.root.visible = true
    site.root.userData.showSpoon(!!returnedSignal(s))
    if (counted !== s.watch.day) {
      counted = s.watch.day
      countDays(site.map.image.getContext('2d'), counted)
      site.map.needsUpdate = true
    }
  }
}
