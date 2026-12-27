import * as T from 'three'
import { carbonInk } from './carbonInk.js'
import { marks } from './claimPlan.js'
import { merge, part } from './foodParts.js'
import { story } from './gameMode.js'
import { depot, planCoordinates } from './plazas.js'
import { ticketTrays } from './railwayLead.js'
import { lamplit } from './roomLamps.js'
import { booths, hallLevel, inTicketOffice } from './ticketPlan.js'

// Millimetres, face up. The inset border follows the rounded corners.
function outline(inset) {
  const x = 40 - inset, y = 51 - inset
  return new T.Shape().moveTo(-28, y).lineTo(28, y).quadraticCurveTo(x, y, x, 39)
    .lineTo(x, -39).quadraticCurveTo(x, -y, 28, -y).lineTo(-28, -y)
    .quadraticCurveTo(-x, -y, -x, -39).lineTo(-x, 39).quadraticCurveTo(-x, y, -28, y)
}

function check(mark) {
  const blank = outline(0), edge = outline(4), ink = 0x623d1c
  blank.holes.push(new T.Path().absarc(0, 35, 6.5, 0, Math.PI * 2))
  edge.holes.push(outline(5.2))
  const body = new T.ExtrudeGeometry(blank, { depth: 3, bevelThickness: .8, bevelSize: 1, bevelSegments: 1, curveSegments: 6 })
  const bits = [
    part(body, (x, y, z) => z < 0 ? 0x6e421f : z <= 3 ? 0xa26d39 : x - y * .2 < 0 ? 0xffdf8e : 0xd5a250),
    part(new T.ShapeGeometry(edge, 6).translate(0, 0, 4), 0x98642e),
    part(new T.RingGeometry(7.5, 9, 20).translate(0, 35, 4), ink),
  ]
  function stroke(points, width = 2.6) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1], [u, v] = points[i]
      bits.push(part(new T.BoxGeometry(Math.hypot(u - x, v - y) + width, width, .6), ink)
        .rotateZ(Math.atan2(v - y, u - x)).translate((x + u) / 2, (y + v) / 2, 4.2))
    }
  }
  stroke([[-23, -27], [-14, -27], [-20, -40]])
  stroke([[-10, -33], [-5, -33]])
  stroke([[0, -27], [8, -27], [8, -33], [0, -33], [0, -40], [8, -40]])
  stroke([[14, -27], [22, -27], [22, -40], [14, -40], [14, -27]])
  if (mark) bits.push(carbonInk(mark).scale(.74, .74, 1).translate(0, 0, 4.2))
  else {
    stroke([[-18, -13], [-18, 13], [-2, -13], [-2, 13]], 4)
    stroke([[6, -4], [18, -4]])
    bits.push(part(new T.RingGeometry(4.5, 7.5, 16).translate(12, 7, 4.2), ink))
  }
  return merge(bits).scale(.001, .001, .001).rotateX(-Math.PI / 2).rotateY(-depot.angle)
}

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
