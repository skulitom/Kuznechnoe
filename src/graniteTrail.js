import * as T from 'three'
import { merge, part, plain } from './foodParts.js'
import { story } from './gameMode.js'
import { animalFloor } from './snowDepth.js'
import { railPoint } from './stationPlan.js'

// Along and across the station yard. Two spills are between the rails,
// where the walking floor is just above the sleeper rather than on the grit.
const spills = [
  [-9.82, -7.22, 1.05], [-17.1, -4.5, .87, .04], [-24.95, -1.65, 1],
  [-31.7, .38, .92], [-40.61, 3.63, 1.09, .04], [-47.8, 6.07, .78],
  [-51.6, 7, 1, 0, true], [-54.61, 12.77, .86],
]
const yellow = 0xf6bf46, cuff = 0x2a4649

function glove() {
  // A worn leather gauntlet, palm down, with the same paint on the cuff.
  const pad = (x, y, z, w, h, d, a, color) => part(new T.DodecahedronGeometry(1), color)
    .scale(w, h, d).rotateY(a).translate(x, y, z)
  const pieces = [
    pad(0, .018, .022, .081, .028, .093, 0, 0xd38326),
    pad(0, .026, .009, .079, .022, .084, 0, yellow),
    pad(-.072, .017, -.007, .026, .018, .071, .61, 0xe19725),
    pad(0, .019, .103, .075, .027, .05, 0, cuff),
    pad(0, .019, .125, .078, .027, .012, 0, yellow),
  ]
  for (const [i, length] of [.064, .071, .063, .048].entries()) {
    const x = (i - 1.5) * .036, z = -.028 - length
    pieces.push(pad(x, .014, z, .019, .016, length, -x * 3, i === 2 ? 0xf2ac31 : yellow))
    pieces.push(pad(x * 1.14, .014, z - length * .61, .019, .015, .018, 0, 0xb16825))
  }
  // From the wagon the near face of the block hides the cuff if the two
  // overlap. Lay the glove on the clear side, fingers towards the next spill.
  return merge(pieces).rotateY(1.71).translate(-.07, 0, .34)
}

// The blue and copper bands run right through the broken stone. Little
// curls of chipped safety paint recur near it and on the boarding ring.
function spill(i, size, lost) {
  const pieces = [], stone = [0x514d4e, 0x87766e, 0x454a51, 0x696a6c]
  for (let j = 0; j < 15; j++) {
    const angle = j * 2.4 + i, r = .03 + j * (.027 + .012 * Math.sin(j + i))
    const w = (.099 - j * .0055) * size
    const g = part(new T.IcosahedronGeometry(1), j % 6 === 4 ? yellow : stone[(i + j) % 4])
    pieces.push(g.rotateX(j).scale(w, .68 * w, .85 * w).rotateY(j)
      .translate(r * Math.cos(angle), .29 * w, r * Math.sin(angle)))
  }
  let y = 0
  for (const [h, color] of [[.06, stone[2]], [.011, 0xe39565], [.04, stone[3]], [.009, 0x81d0d4], [.03, stone[1]]]) {
    const radius = .12 - y * .28
    pieces.push(part(new T.CylinderGeometry(radius - h * .28, radius, h, 6), color)
      .translate(0, y + h / 2, 0).scale(size, size, .8 * size).rotateY(i * 1.7).rotateZ(-.18))
    y += h
  }
  if (lost) pieces.push(glove())
  return merge(pieces)
}

export function graniteTrail(scene, floor, snowDepth) {
  const sites = spills.map(([u, w, size, lower = 0, lost]) => {
    const [x, z] = railPoint(u, w)
    return { x, z, size, lower, lost }
  })
  return s => {
    const walking = story() && s.mode === 'walk'
    for (const [i, site] of sites.entries()) {
      const { x, z, size, lower, lost } = site
      if (!walking || (s.x - x) ** 2 + (s.z - z) ** 2 > 19 ** 2) {
        if (site.mesh) site.mesh.visible = false
        continue
      }
      if (!site.mesh) {
        site.y = floor(x, z) - lower
        const mesh = site.mesh = new T.Mesh(spill(i, size, lost), plain())
        mesh.name = lost ? 'quarry glove' : 'spilled granite'
        scene.add(mesh)
      }
      site.mesh.visible = true
      site.mesh.position.set(x, animalFloor(snowDepth, s, x, z, site.y, 'squirrel'), z)
    }
  }
}
