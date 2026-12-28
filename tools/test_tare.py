"""Step off a loaded scale and choose to travel. Pass --friends to share just the catch."""
import json
import math
import subprocess
import sys

from story_crew import saved, story_crew
from test_crew_samovar import aim
from test_strand import state, sync_playwright, take, until


def plan():
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { latch, plate } from './src/tarePlan.js'
        import { unloading } from './src/tare.js'
        console.log(JSON.stringify({ latch, plate: {...plate, y: plate.y + 1.77},
          beside: { x: latch.x - .44, y: plate.y + 1.8, z: latch.z + 1.05 }, unloading }))
    """], text=True))


def board(p, at):
    until(p, "s.tare?.offer==='ride' && !s.jump")
    assert 'zero-load' not in saved(p).get('learned', [])
    take(p, 'ride to wagon 61543963')
    until(p, 's.loadHatch?.near && !s.tare')
    s = state(p)
    assert math.hypot(s['x'] - at['x'], s['z'] - at['z']) < .1
    assert 'zero-load' in saved(p)['learned']


def journey(pages):
    route = plan()
    passenger, jumper = pages[0], pages[-1]
    if len(pages) > 1:
        aim(passenger, route['beside'], route['latch'])
        until(passenger, "s.tare?.offer==='pull' && !s.tare.load")
    aim(jumper, route['plate'], route['latch'])
    for p in pages:
        until(p, "s.tare?.load===1 && s.tare.offer==='pull'")
    take(passenger, 'pull the scale ring')
    until(passenger, "s.tare?.needle<-.5 && !s.tare.free")
    jumper.keyboard.press('Space')
    for p in pages:
        until(p, 's.tare?.free && !s.jump && s.tare.needle===1')
        assert 'zero-load' not in saved(p).get('learned', [])
    board(passenger, route['unloading'][0])
    if passenger != jumper:
        assert state(jumper)['tare']['free']
        board(jumper, route['unloading'][1])
    # The handle is directly ahead for each arrival. Neither needs a second jump.
    take(jumper, 'open sample hatch')
    until(passenger, 's.loadHatch.open')
    take(passenger, 'examine granite')
    passenger.wait_for_selector('[data-layer="2"]')
    print('Each passenger chose the journey and faced the hatch,', len(pages), 'arrived.')


if __name__ == '__main__':
    pocket = {'neural': True, 'issued': True, 'weighbill': 1}
    with sync_playwright() as pw, story_crew(pw, pocket, pocket if '--friends' in sys.argv else None) as pages:
        journey(pages)
