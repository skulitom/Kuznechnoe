import * as T from 'three'
import { urns } from './bins.js'
import { binKey } from './claimPlan.js'
import { centreBin, centreLift, forestBin } from './centrePlan.js'
import { merge, part } from './foodParts.js'
import { streetLine, streetPoint } from './gagarinaPlan.js'
import { story } from './gameMode.js'
import { grocerAngle, grocerPoint, lot } from './grocerPlan.js'
import { litterBins } from './kniPlan.js'
import { containers } from './litterPlan.js'
import { bin as grounds } from './molodyozhnayaPlan.js'
import { market, marketLift, yardBins } from './novostroyekPlan.js'
import { club, clubPoint, hallBin } from './plazas.js'
import { litterBin, platformHeight } from './railBendPlan.js'
import { bins as court } from './retailPlan.js'
import { binSpots, openBins, shopAngle, shopPoint } from './shopPlan.js'
import { containerPoint } from './shoreAccess.js'
import { boundFurniture, cellKey } from './spatialBatches.js'
import { bearing, datum, railPoint, stationBins } from './stationPlan.js'

// A narrow hinged cover on the lip, leaving the mouth of the bin open.
// Coordinates in millimetres from the rim, facing the street (+Z).
function cover() {
  const box = (x, y, z, w, h, d, color) => part(new T.BoxGeometry(w, h, d).translate(x, y, z), color)
  const rod = (top, bottom, height, y, color) =>
    part(new T.CylinderGeometry(top, bottom, height, 6).translate(0, y, 0), color)
  const cord = 0xc8ad7d
  const pencil = merge([
    rod(6, 6, 129, -64.5, x => x > 1 ? 0xe4a937 : 0xc28425),
    rod(6, 6, 12, 6, 0x9b392b), rod(6.2, 6.2, 3, -2, 0xe9cd97),
    rod(6, 1.7, 17, -137.5, 0xe8be89), rod(1.75, .3, 5, -148.5, 0x373432),
    rod(7.7, 7.5, 8, -10, cord), rod(7.8, 7.8, 1.5, -9, 0x926f4c),
  ]).rotateZ(-.07).translate(112, -98, 36)
  const string = new T.CatmullRomCurve3([[100, 9, 22], [103, 7, 36], [106, -32, 39],
    [109, -81, 38], [111, -108, 42]].map(p => new T.Vector3(...p)))
  // The envelope hangs at a slight angle. The flap has a folded edge
  // with a darker crease below it, visible even looking down from above.
  const paper = merge([
    box(0, -43, 0, 161, 91, 3, 0xe1d5b8),
    ...[-1, 1].map(s => part(new T.BoxGeometry(89, 2, 1.4).rotateZ(.48 * s).translate(s * 40, -21, 2), 0xa79a7f)),
    part(new T.CircleGeometry(1, 3).rotateZ(-Math.PI / 2).scale(91, 28, 1).translate(0, -14, 2.9), 0xeee3c7),
  ]).rotateZ(-.055).rotateX(-.32).translate(-19, 12, 23)
  return merge([
    box(0, 3, -1, 245, 8, 65, 0x384940),
    box(0, 13, -2, 249, 7, 68, (x, y) => y < 13 ? 0x44564c : x > 0 ? 0x6b7769 : 0x657265),
    box(0, 10, 31, 247, 11, 5, 0x595e51),
    ...[-86, 86].map(x => part(new T.CylinderGeometry(8, 8, 41, 7).rotateZ(Math.PI / 2).translate(x, 11, -31), 0x6d5040)),
    box(99, 11, 34, 15, 13, 8, 0x946c42),
    part(new T.TubeGeometry(string, 7, 2, 5), cord), pencil, paper,
  ]).scale(.001, .001, .001)
}

const mounts = new WeakMap()
export const lidMounts = scene => mounts.get(scene)

// Pivot on the two pins at the back. Keep the rest pose intact for
// deliveries, which use the same mounting point as the moving cover.
const hinge = new T.Matrix4().makeTranslation(0, .011, -.031)
const back = hinge.clone().invert(), swing = new T.Matrix4(), turn = new T.Matrix4()
export function tiltLid({ mesh, index, pose }, angle) {
  if (angle) swing.multiplyMatrices(pose, hinge).multiply(turn.makeRotationX(-angle)).multiply(back)
  mesh.setMatrixAt(index, angle ? swing : pose)
  mesh.instanceMatrix.needsUpdate = true
}

// Each kind of street furniture has a different rim. Use its actual
// orientation and height, including the raised platform and the shop yards.
export function drawBinLids(scene, data, H, bins, material) {
  if (!story()) return
  const cells = new Map(), lips = []
  mounts.set(scene, lips)
  function lip([x, z], turn, depth, height, face = 'flat', level = H(x, z)) {
    const key = cellKey(x, z, 256)
    if (!cells.has(key)) cells.set(key, [])
    const pose = new T.Matrix4().makeRotationY(-turn)
      .setPosition(x - Math.sin(turn) * depth, level + height, z + Math.cos(turn) * depth)
    const mount = { x, z, key: binKey({ x, z }), pose, face, depth }
    cells.get(key).push(mount)
    lips.push(mount)
  }
  for (const { x, z, a, height, lift, depth, kind } of bins)
    lip([x, z], a, depth / 2, height + lift, kind === 'urn' || kind === 'white' ? 'stone' : 'box')
  for (const { x, z, a, height, depth, lift, rimRise } of containers)
    lip([x, z], a, depth / 2 + .025, height + lift + rimRise, 'container')
  for (const { x, z, a, rim } of urns) lip([x, z], a, .19, rim, 'round')
  for (const i of openBins) lip(shopPoint(binSpots[i], 49.533), shopAngle + Math.PI, .607, 1.33, 'shop')
  for (const p of yardBins) lip(market.point(...p), market.a, .59, marketLift + 1.222, 'market')
  for (const [x, z, a] of litterBins) lip([x, z], a, .209, .726, 'stop')
  for (const { x, z, a } of [centreBin, forestBin]) lip([x, z], a, .21, centreLift + .746, 'garden')
  for (const { x, z, a } of court) lip([x, z], a, .208, .652)
  for (const [u, w, h] of stationBins) lip(railPoint(u, w), bearing, .208, h + .699, 'flat', datum)
  for (const p of data.beach?.waste_disposal ?? []) lip(containerPoint(p), -.24, .435, 1.094)
  lip([litterBin.x, litterBin.z], litterBin.a, .19, platformHeight + .694)
  lip(grocerPoint(2.095, -.57), grocerAngle, .244, .674, 'flat', lot.level)
  lip(clubPoint(...hallBin), club.angle, .195, .004, 'flat', 22.43)
  lip(grounds, .35, .37, .684)
  const street = streetLine(data.roads)
  if (street) {
    const [x, z, turn] = streetPoint(street, -138.7, -6)
    lip([x, z], turn, .21, .944)
  }
  const shape = cover()
  for (const list of cells.values()) {
    const mesh = new T.InstancedMesh(shape, material, list.length)
    mesh.name = 'bin lids'
    list.forEach((mount, index) => {
      mount.mesh = mesh
      mount.index = index
      mesh.setMatrixAt(index, mount.pose)
    })
    mesh.receiveShadow = true
    boundFurniture(mesh, .045)
    scene.add(mesh)
  }
}
