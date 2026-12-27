import { Group, Vector4 } from 'three'
import { chairs } from './chairPlan.js'
import { furniture } from './flatPlan.js'
import { chair } from './flatRooms.js'
import { swivelChair } from './flatStudy.js'

const upholstery = { spindle: 'quilting', sideChair: 'gingham', deskChair: 'gingham' }

// Keep each seat, its frame and its loose cushion in the same moving batch.
// Geometry is made at the original coordinates so a flat with no saved chair
// positions has exactly the original arrangement.
export function chairView() {
  const seats = chairs.map(plan => {
    const [left, front, right, back] = furniture[plan.name]
    // Centre and reciprocal half-spans for the soft shadow on floor or rug.
    const shadow = new Vector4(plan.x, plan.d, 2 / (right - left), 2 / (back - front))
    return { plan, group: new Group(), shadow }
  })
  return {
    shadows: seats.map(seat => seat.shadow),
    *furnish(root, draw) {
      for (const { plan: { name }, group } of seats) {
        const kit = draw(group)
        if (name === 'chair') swivelChair(kit)
        else chair(kit, name, name === 'spindle' ? 'x' : '-d', { loose: upholstery[name] })
        kit.finish()
        root.add(group)
        yield
      }
    },
    update(state) {
      for (const { plan, group, shadow } of seats) {
        const at = state[plan.at] ?? 0
        group.position.set(at * plan.dx, 0, -at * plan.dd)
        shadow.x = plan.x + group.position.x
        shadow.y = plan.d - group.position.z
      }
    },
  }
}
