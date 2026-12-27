import * as T from 'three'
import { luggageCheck } from './luggageCheck.js'
import { marks } from './claimPlan.js'
import { story } from './gameMode.js'
import { depot, planCoordinates } from './plazas.js'
import { ticketTrays } from './railwayLead.js'
import { lamplit } from './roomLamps.js'
import { booths, hallLevel, inTicketOffice } from './ticketPlan.js'

const check = mark => luggageCheck(mark).rotateX(-Math.PI / 2).rotateY(-depot.angle)

export function luggageTagView(scene) {
  let pair, last
  return (s, eye) => {
    const near = s.mode === 'walk' && story() && inTicketOffice(s.x, s.z) && s.luggageTag &&
      Math.abs(eye - ticketTrays[0].y) < 1.88 && planCoordinates(depot, s.x, s.z)[1] > booths.front &&
      ticketTrays.some(at => Math.hypot(s.x - at.x, s.z - at.z) < 4)
    if (pair) pair.visible = !!near
    if (!near) return
    const found = s.claimMark, mark = marks.includes(found) ? found : null
    if (!pair) {
      const paint = new T.MeshBasicMaterial({ vertexColors: true, userData: { cabin: true } })
      pair = lamplit(new T.InstancedMesh(check(mark), paint, ticketTrays.length))
      // The cream tickets end at 1.054 m. Allow for the underside bevel.
      ticketTrays.forEach(({ x, z }, i) => pair.setMatrixAt(i, new T.Matrix4().makeTranslation(x, hallLevel + 1.0548, z)))
      scene.add(pair)
    } else if (mark !== last) {
      pair.geometry.dispose()
      pair.geometry = check(mark)
    }
    last = mark
  }
}
