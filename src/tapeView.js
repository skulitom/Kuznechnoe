import { caseSpots, home } from './tapePlan.js'
import { cassetteModel, deckModel, syncDecks } from './tapeModel.js'

// The cassette player where it stands, or held up by a friend who changes the cassette, and the
// cassettes that belong beside it. Whoever carries it has it in their hand instead.
const far = 70, across = 14
export function tapeView(scene) {
  let player
  const beside = []
  const near = (p, eye, most) => !!eye && Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z) < most
  function prepare() {
    if (!player) {
      player = deckModel(true).group
      player.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = o.receiveShadow = true })
      player.visible = false
      scene.add(player)
    }
    return player
  }
  function update(state, eye, time) {
    const { deck } = state, { flight } = deck
    const at = deck.raised ?? (deck.by === null ? deck : null), seen = !!at && near(at, eye, deck.home ? across : far)
    if (seen && !player) prepare()
    if (player) {
      player.visible = seen
      if (seen) {
        player.position.set(at.x, at.y, at.z)
        player.rotation.set(deck.raised ? -0.3 : 0, at.a, 0, 'YXZ')
        if (flight) {
          // It turns over once on the way and comes down on its feet.
          const t = Math.max(0, flight.age / flight.time), left = 1 - t
          player.visible = flight.age >= 0
          player.position.set(flight.x + (at.x - flight.x) * t, flight.y + (at.y - flight.y) * t + 4.9 * flight.time ** 2 * t * left, flight.z + (at.z - flight.z) * t)
          player.rotation.set(-2 * Math.PI * left, at.a + 1.2 * left, 0, 'YXZ')
        }
      }
    }
    const inside = near(home, eye, across)
    caseSpots.forEach((spot, i) => {
      const there = inside && !!deck.beside?.[i]
      if (there && !beside[i]) {
        const one = beside[i] = cassetteModel(spot.tape)
        one.position.set(spot.x, spot.y, spot.z)
        one.rotation.set(-Math.PI / 2, spot.a, 0, 'YXZ')
        one.receiveShadow = true
        scene.add(one)
      }
      if (beside[i]) beside[i].visible = there
    })
    syncDecks(deck, time)
  }
  return Object.assign(update, { prepare })
}
