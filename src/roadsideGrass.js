import { inGarden } from './allotmentPlan.js'
import { onAlmazFloor } from './almazPlan.js'
import { onBackyard } from './backyardPlan.js'
import { onExercisePad } from './centralPlan.js'
import { onCentreBay } from './centrePlan.js'
import { onFireStation, stationGrounds } from './fireStationPlan.js'
import { inCourt } from './fountainPlan.js'
import { onGardenFloor } from './gardenStreetsPlan.js'
import { inGrocer } from './grocerPlan.js'
import { onHospital } from './hospitalPlan.js'
import { onLadozhskayaFloor } from './ladozhskayaPlan.js'
import { onMilka } from './milkaPlan.js'
import { byYard } from './novYards.js'
import { onEastSite } from './novostroyekPlan.js'
import { onPineRoad } from './pineRoadPlan.js'
import { onPioneerPaving } from './pioneerGreen.js'
import { trodden } from './pionerskayaPlan.js'
import { onPlaza } from './plazas.js'
import { gardenMargin } from './pondGardens.js'
import { onBendPaving } from './railBendPlan.js'
import { onRestHouse } from './restHousePlan.js'
import { onShkolnayaFloor } from './shkolnayaPlan.js'
import { onShopBay } from './shopApproaches.js'
import { atShop } from './shopPlan.js'
import { beachClearing } from './shoreAccess.js'
import { onSouthRoad } from './southRoadPlan.js'
import { onStadium } from './stadiumPlan.js'
import { onForecourt, onYardDrive } from './stationPlan.js'
import { onPowerApron } from './substationPlan.js'
import { onMiddleFloor } from './tsentralnayaHomesPlan.js'
import { onCorner } from './tsentralnayaPlan.js'
import { onLakeFloor } from './zaozyornayaPlan.js'
import { onRailApron } from './zelyonaya.js'

// The grass along all roads, four numbers to a tuft: its place and its height. Nothing else is needed for
// it, so the worker for the ground can settle it. `sown` says where the sequence of numbers has got to.
export function roadsideGrass(lines, H, roads) {
  // A sequence of its own. With the shared one, a tree planted anywhere moved every flower by the roads.
  let sown = 48271
  const rand = () => (sown = (Math.imul(sown, 1664525) + 1013904223) >>> 0) / 4294967296
  const positions = []
  for (const [line, w, dirt] of lines) {
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        dx = line[j][0] - x,
        dz = line[j][1] - z
      const l = Math.hypot(dx, dz)
      if (Math.max(Math.abs(x), Math.abs(z)) > 2100 || l < 0.4) continue
      for (let i = 0; i < l; i += 0.68 + rand() * 0.44) {
        for (let side of [-1, 1]) {
          const off = (w * 0.5 + 0.54 + rand() * 2.7) * side
          const a = x + (dx * i - dz * off) / l,
            b = z + (dz * i + dx * off) / l
          const h = (0.13 + rand() ** 3 * 0.71) * (dirt ? 1.16 : 0.68)
          if (
            a > -298 &&
            a < -250 &&
            b > -427 &&
            b < -376 &&
            Math.abs((a + 274) * 0.895 - (b + 400) * 0.446) < 10.85 &&
            Math.abs((a + 274) * 0.446 + (b + 400) * 0.895) < 17.4
          )
            continue
          if (a > 1067 && a < 1075 && b > -76 && b < -70.5) continue
          if (a > -185 && a < -154 && b > -229 && b < -202) continue
          if (a > 344 && a < 407 && b > -3 && b < 29 && roads.blocked(a, b, null, 2.35)) continue
          if (a > 310 && a < 333 && b > 18 && b < 38) continue
          if (a > 254 && a < 300 && b > -152 && b < -80) continue
          if (a > 570 && a < 594 && b > -139 && b < -110) continue
          if (onRailApron(a, b, 0.14) || onYardDrive(a, b) || gardenMargin(a, b) || onPowerApron(a, b, 0.24)) continue
          if (a > 592 && a < 645 && b > -110 + (a - 596) * 0.45 && roads.blocked(a, b, null, 2.4)) continue
          if (
            onPioneerPaving(a, b, 0.22) || onShopBay(a, b, 0.32) || onCentreBay(a, b, 0.55) || onBendPaving(a, b, .38) ||
            onHospital(a, b, 0.2) || onRestHouse(a, b, 0.15) || onCorner(a, b, 0.15) || onPineRoad(a, b, 0.1) || onSouthRoad(a, b, 0.1) || onMilka(a, b, 0.05) || onLakeFloor(a, b, 0.1) || onLadozhskayaFloor(a, b, 0.1) || onShkolnayaFloor(a, b, 0.1) || onAlmazFloor(a, b, 0.1) || onBackyard(a, b) || onGardenFloor(a, b, 0.1) || onMiddleFloor(a, b, 0.1) || onFireStation(a, b, 0.2) || stationGrounds(a, b) ||
            onStadium(a, b, 1.3) ||
            inCourt(a, b, 0.16) ||
            byYard(a, b, 0.16) ||
            beachClearing(a, b, 0.12)
          )
            continue
          if (a > -847 && a < -772 && b > -1554 && b < -1507) continue
          if (onEastSite(a, b) || atShop(a, b) || onExercisePad(a, b) || inGrocer(a, b)) continue
          if (inGarden(a, b, 0.61) || onPlaza(a, b) || trodden(a, b) || roads.blocked(a, b, line, 1.12)) continue
          positions.push(a, H(a, b) - 0.06, b, h)
          // Low tufts reach the worn margins in clumps, with clear runs
          // between them. Reuse the verge samples to keep the planting seed.
          if (dirt && w < 5 && Math.sin(a * .97 + b * .68) + Math.cos(b * 1.3 - a * .38) > -.2) {
            const inset = (w * .5 + .11 + h * .34) * side
            const X = x + (dx * i - dz * inset) / l
            const Z = z + (dz * i + dx * inset) / l
            if (!roads.blocked(X, Z, line, .74) && !onStadium(X, Z, 1) && !onPowerApron(X, Z, .24)
                && !onForecourt(X, Z) && !beachClearing(X, Z, .2) && !onPioneerPaving(X, Z, .28)
                && !onShopBay(X, Z, .16) && !onCentreBay(X, Z, .18) && !onBendPaving(X, Z, .18) && !inGrocer(X, Z))
              positions.push(X, H(X, Z) - .019, Z, .11 + .36 * h)
          }
        }
      }
    }
  }
  return { tufts: new Float64Array(positions), sown }
}
