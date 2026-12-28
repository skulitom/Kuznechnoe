"""From the bed to the old TV and back without walk links or a prepared save.
The game supplies the pose. Only ordinary keys, mouse turns and clicks move the player.
Pass --recycling to pick up the empty carton on the way out.
"""
import json
import math
import subprocess
import sys

from story_crew import story_crew
from test_bin_route import draw_mark, examine
from test_home_carton import carton_route, collect, discard
from test_strand import state, sync_playwright, take, until


def route():
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { stairPoint as step, stairBay } from './src/stairPlan.js'
        import { spot } from './src/teaPlan.js'
        import { flatDepth } from './src/flatPlan.js'
        const bed = [[4.57, .02], [2.63, .2], [1.48, .09]].map(p => {
          const { x, z } = spot(p)
          return [x, z]
        })
        const a = step(.72, -flatDepth), b = step(.72, -1.47)
        const stairs = [a, b, step(-.72, -1.47), step(-.72, -flatDepth), a, b]
        const lane = [step(.72, 3.54), [1204.94, 86.38], [1201.98, 81.3], [1179.6, 81.3], [1179.6, 94],
          [1187, 98], [1186.62, 111.7], [1188.055, 113.765], [1190, 113.816]]
        console.log(JSON.stringify({ bed, stairs, lane, angle: stairBay.angle * 180 / Math.PI }))
    """], text=True))


# The mouse has the same delta filter as a live walk. Small strokes and feedback from the
# heading keep the turn independent of the window size. Brake a little before each corner.
follow = """async ({points, yaw, pitch, tolerance}) => {
  const read = () => JSON.parse(render_game_to_text())
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
  const rad = Math.PI / 180, delta = .0023 / rad
  const part = n => Math.max(-28, Math.min(28, n))
  function turn(direction, tilt) {
    const s = read()
    if (!s.mouseLocked) throw Error('Lost mouse in ' + s.mode)
    let x = Math.round(((direction - s.heading + 540) % 360 - 180) / delta)
    let y = Math.round((tilt - s.pitchDown) / delta)
    while (x || y) {
      const dx = part(x), dy = part(y)
      document.dispatchEvent(new PointerEvent('pointermove', {pointerType:'mouse', movementX:dx, movementY:dy}))
      x -= dx
      y -= dy
    }
  }
  const forward = type => window.dispatchEvent(new KeyboardEvent(type, {key:'w', code:'KeyW'}))
  let pressing = false
  try {
    for (const [i, [x, z]] of points.entries()) {
      const radius = i + 1 < points.length ? .2 : tolerance
      let nearest = Infinity, progress = performance.now()
      while (true) {
        const s = read(), d = Math.hypot(s.x - x, s.z - z)
        if (d < radius) break
        if (d < nearest - .03) {
          nearest = d
          progress = performance.now()
        }
        if (performance.now() - progress > 6000)
          throw Error('Stalled en route to ' + [x, z] + ' at ' + [s.x, s.z, s.heading, s.stairwell.step])
        turn(Math.atan2(x - s.x, s.z - z) / rad, 17)
        if (!pressing) forward('keydown')
        pressing = true
        await frame()
      }
    }
  } finally {
    if (pressing) forward('keyup')
  }
  await new Promise(resolve => setTimeout(resolve, 300))
  if (yaw != null) {
    for (let i = 0; i < 3; ++i) {
      turn(yaw, pitch)
      await frame()
    }
  }
}"""


def walk(p, points, heading=None, pitch=15, radius=.2):
    if not state(p).get('mouseLocked'):
        p.mouse.click(369, 239)
        until(p, 's.mouseLocked')
    p.evaluate(follow, dict(points=points, yaw=heading, pitch=pitch, tolerance=radius))


def look(p, x, z, pitch):
    s = state(p)
    walk(p, [], math.degrees(math.atan2(x - s['x'], s['z'] - z)) % 360, pitch)


def kitchen_walk(p, hall):
    plan = carton_route()
    walk(p, [*hall[:2], *plan['path']])
    x, z = plan['carton']['x'], plan['carton']['z']
    s = state(p)
    pitch = math.degrees(math.atan2(s['eyeHeight'] - .1, math.hypot(s['x'] - x, s['z'] - z)))
    look(p, x, z, pitch)
    collect(p)
    walk(p, [*plan['path'][-2::-1], *hall[1:]])
    print('Out of bed and into the kitchen. Leaving with the carton.', flush=True)


def exercise(p, recycling=False):
    plan = route()
    hall, stairs, lane = plan['bed'], plan['stairs'], plan['lane']
    assert state(p)['apartment']['room'] == 'computer'
    if recycling:
        kitchen_walk(p, hall)
    walk(p, [] if recycling else hall, plan['angle'] - 90, 19)
    take(p, 'open door')
    until(p, 's.apartment.door > .96')
    walk(p, stairs, plan['angle'] + 180, 16)
    take(p, 'open door')
    until(p, 's.stairwell.door > .96')
    walk(p, lane[:1])
    look(p, 1206.342, 87.437, 44)
    assert p.locator('#questTracker').is_hidden()
    if recycling:
        discard(p)
    examine(p, 'envelope')
    p.click('[data-paper-action]')
    line = draw_mark(p)
    p.click('.claimEnvelope [data-mark=pine]')
    p.locator('.claimDesk [role=status]').filter(has_text='another lid').wait_for()
    p.click('[data-fold]')

    # The wider way round the trees. No jump, move through an object or shortcut.
    walk(p, lane[1:-1])
    look(p, 1188.306, 115.343, 16)
    examine(p, 'duplicate')
    assert p.get_attribute('.looseSheet .carbonLabel path', 'd') == line
    p.click('[data-paper-flip]')
    p.locator('.looseSheet > svg').filter(has_text='СОЛНЫШКО').wait_for()
    p.keyboard.press('r')
    p.wait_for_selector('[data-inspection]', state='detached')
    walk(p, lane[-1:])
    look(p, 1189.498, 114.930, 40)
    take(p, 'tune the tv')
    knob = p.locator('[data-tune]')
    knob.click()
    knob.press('ArrowRight')
    p.wait_for_selector('.claimTube.lockedOn [data-blank-address]')
    p.click('[data-fold]')
    until(p, "s.phone.claim?.stage==='tuned'")

    walk(p, lane[-2::-1])
    walk(p, stairs[::-1])
    assert state(p)['stairwell']['step'] == 24
    walk(p, hall[::-1])
    walk(p, [[1212.68, 94.77], [1211.42, 94.29], [1210.955, 94.873]], 291.8, 32.83, .1)
    assert not state(p)['apartment']['printer']
    assert not state(p)['apartment']['calendar']
    take(p, 'feed the duplicate')
    examine(p, 'fax')
    assert p.get_attribute('.looseSheet .carbonLabel path', 'd') == line
    print('Back at the printer on foot.', state(p)['watch']['time'])


if __name__ == '__main__':
    with sync_playwright() as pw, story_crew(pw) as pages:
        exercise(pages[0], '--recycling' in sys.argv)
