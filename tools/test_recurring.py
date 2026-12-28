"""Try --calendar for three pages, --tremor for the quarry, --observer for the handwriting or --chalk for four mornings."""
import json
import subprocess
import sys

from test_bin_route import get_up
from test_crew_breakfast import at
from test_strand import browser, errors, state, sync_playwright, take, until, visit


def calendar_plan():
    # Distinct walk links let us approach the same page again after sleeping.
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { spot } from './src/teaPlan.js'
        console.log(JSON.stringify({
            approach: [0, .005, -.005].map(offset => spot([5.14, -1.65 + offset])),
            target: spot([6.28, -1.602], 1.73),
        }))
    """], text=True))


def tear_page(p, plan, day):
    at(p, plan['approach'][day - 1], plan['target'])
    before = state(p)
    assert before['routine']['pages'] == day - 1 and not before['routine']['torn'], before['routine']
    assert before['watch']['noticed'] == (day >= 3), before['watch']
    take(p, 'tear off the page')
    until(p, f's.routine.torn && s.routine.pages==={day}')
    after = state(p)
    assert after['watch']['noticed'] == (day >= 2), after['watch']
    print(f'Morning {day} · Tore a page. Date recognised = {after["watch"]["noticed"]}', flush=True)


def shudder(p):
    # Read the hands and sample the short movement in one turn, even on slow renderers.
    before, during, after = p.evaluate("""() => {
        function sample() {
            const {watch, routine} = JSON.parse(render_game_to_text())
            return [watch.time, routine.shake]
        }
        const [h, m] = sample()[0].split(':').map(Number)
        const toLastMinute = 9 * 60 + 59 - (h * 60 + m)
        if (toLastMinute > 0) advanceTime(toLastMinute * 1000 / 1.2)
        const before = sample()
        let during = before
        for (let i = 0; i < 12 && !during[1]; ++i) {
            advanceTime(100)
            during = sample()
        }
        advanceTime(5000)
        return [before, during, sample()]
    }""")
    assert before == ['09:59', 0], before
    assert during[0] == '10:00' and during[1] > 0, during
    assert after[1] == 0, after
    print('The quarry shudder started at 10:00 and subsided.', flush=True)


def read_wall(p, link, name, text, action=None):
    p.evaluate("h => { location.hash = h }", 'walk=' + link)
    # Consecutive links can have the same prompt on different walls.
    lat, lon = map(float, link.split(',')[:2])
    until(p, f'Math.hypot(s.x-{(lon-29.86)*53890},s.z-{(61.123-lat)*111430})<.5')
    take(p, 'read scribble')
    writing = p.locator(f'[data-wall-writing={name}]').filter(has_text=text)
    writing.locator('canvas').wait_for()
    if action:
        action(writing)
    p.click('#dismiss')


def draw(writing):
    pen = writing.locator('[data-pencil]')
    leave = writing.locator('[data-chalk=leave]')
    assert leave.is_disabled()
    pen.press('Space')
    pen.press('Backspace')
    assert leave.is_disabled()
    for key in ['Space', 'ArrowRight', 'ArrowUp', 'ArrowUp', 'Space', 'ArrowLeft', 'Space']:
        pen.press(key)
    leave.click()
    writing.locator('[data-chalk=wipe]').wait_for()


def fax_strip(writing, expected):
    writing.locator('[data-writer-fax]').click()
    paper = writing.locator('.writerFax')
    paper.locator(f'[data-strip={expected}]').wait_for()
    if expected == 'pair':
        slide = paper.locator('[data-align-fax]')
        for _ in range(3):
            slide.press('ArrowLeft')
        paper.locator('[data-strip=joined]').wait_for()
    if expected in ('pair', 'joined'):
        assert all(time in paper.inner_text() for time in ('05:59', '06:00', '06:01', '06:14'))


def exercise(p, tremor, calendar=False, observer=False, chalk=False):
    plan = calendar_plan() if calendar else None
    reading = "JSON.parse(localStorage['kuznechnoe.tuesday.v2.pocket.v1']).firstReading"
    drawing = "JSON.parse(localStorage['kuznechnoe.tuesday.v2.pocket.v1']).wallChalk"
    ruins = '61.12113432,29.88017704,299,32.75,51'
    stairs = '61.12221465,29.88248704,21.801,10.808,51,33'
    first = mark = None
    for day in range(1, 5 if chalk else 4):
        if day > 1:
            p.click('#settings')
            p.click('#putBack')
        until(p, f's.watch.day==={day} && s.seated && s.lying')
        get_up(p)
        s = state(p)
        routine = s['routine']
        assert (routine['day'], routine['rings']) == (day, min(day, 3)), routine
        if day == 1 and tremor:
            shudder(p)
        else:
            assert s['watch']['time'].startswith('06:'), s['watch']
        if observer or chalk:
            if day == 1:
                read_wall(p, '61.12220763,29.88248256,201.80,10.81,51,33', 'knock', 'I hid the spoon.')
                first = p.evaluate(reading)
                assert first['day'] == 1 and first['id'] == 'knock'
            elif day == 2:
                read_wall(p, '61.12220786,29.88248136,201.80,41.406,51,33', 'hiss', 'No batteries.')
                read_wall(p, '61.12112577,29.88016724,299,31.77,51', 'count', 'I cut one line.')
                read_wall(p, ruins, 'witness', f"Stairs {first['time']}. You were reading. I was there.",
                          draw if chalk else None)
                if chalk:
                    mark = p.evaluate(drawing)
                    assert mark['day'] == 2 and -1 in mark['line']
            elif chalk and day == 3:
                read_wall(p, stairs, 'reply', 'Copy destroyed.', lambda w: fax_strip(w, 'received'))
                read_wall(p, '61.12112577,29.88016724,299,31.77,51', 'count', 'Opposite the spoon.',
                          lambda w: fax_strip(w, 'pair'))
                read_wall(p, ruins, 'witness', first['time'], lambda w: w.locator('[data-chalk=wipe]').click())
                assert p.evaluate(drawing) == {**mark, 'wiped': 3, 'strip': 'joined'}
            elif chalk:
                read_wall(p, stairs, 'reply', 'It snowed in my room.', lambda w: fax_strip(w, 'joined'))
                assert p.evaluate(drawing)['line'] == mark['line']
            assert p.evaluate(reading) == first
        if calendar:
            tear_page(p, plan, day)
            continue
        # Nobody has checked a date or picked up a clue.
        assert not state(p)['watch']['noticed']
        leads = p.locator('#questList li:not(.done)').all_inner_texts()
        assert not leads, leads
        print(f'Morning {day} · {routine["rings"]} rings, no automatic discovery.', flush=True)
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            if '--calendar' in sys.argv:
                c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                  learned:['pinned-date']})""")
            tremor = '--tremor' in sys.argv
            if tremor:
                # At 09:46 there is time to get up before advancing to 09:59.
                c.add_init_script("localStorage['kuznechnoe.tuesday.v2.watch.v1'] ??= '1 565'")
            exercise(visit(c, '?game=tuesday&lang=en'), tremor, '--calendar' in sys.argv,
                     '--observer' in sys.argv, '--chalk' in sys.argv)
        finally:
            b.close()
