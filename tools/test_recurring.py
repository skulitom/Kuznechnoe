"""Wake three times. Pass --calendar to tear a page each morning, --tremor to catch the quarry shudder."""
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


def exercise(p, tremor, calendar=False):
    plan = calendar_plan() if calendar else None
    for day in (1, 2, 3):
        if day > 1:
            p.click('#settings')
            p.click('#putBack')
        until(p, f's.watch.day==={day} && s.seated && s.lying')
        get_up(p)
        s = state(p)
        routine = s['routine']
        assert (routine['day'], routine['rings']) == (day, day), routine
        if day == 1 and tremor:
            shudder(p)
        else:
            assert s['watch']['time'].startswith('06:'), s['watch']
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
            tremor = '--tremor' in sys.argv
            if tremor:
                # At 09:46 there is time to get up before advancing to 09:59.
                c.add_init_script("localStorage['kuznechnoe.tuesday.v2.watch.v1'] ??= '1 565'")
            exercise(visit(c, '?game=tuesday&lang=en'), tremor, '--calendar' in sys.argv)
        finally:
            b.close()
