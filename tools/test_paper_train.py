"""Pin the freight on one morning and the empty tracks on the next."""
from test_bin_route import get_up
from test_recurring import calendar_plan, tear_page
from test_strand import browser, errors, state, sync_playwright, until, visit


def no_objectives(p):
    leads = p.locator('#questList li:not(.done)').all_inner_texts()
    assert not leads, leads


def cross(p, hour, minute):
    # Sample both minutes in one turn so a slow renderer can't move the hands between reads.
    before, after = p.evaluate("""target => {
        function sample() {
            const { watch, routine } = JSON.parse(render_game_to_text())
            return { time: watch.time, noticed: watch.noticed, duration: watch.duration, ...routine }
        }
        const start = sample()
        const [h, m] = start.time.split(':').map(Number)
        const ms = start.duration * 1000 / (18 * 60)
        advanceTime((target - 1 - h * 60 - m) * ms)
        const before = sample()
        advanceTime(ms)
        return [before, sample()]
    }""", hour * 60 + minute)
    assert before['time'] == f'{hour:02}:{minute-1:02}', before
    assert after['time'] == f'{hour:02}:{minute:02}', after
    for s in (before, after):
        assert s['pinnedTrains'] == 1, s
        assert s['noticed'] == (s['pages'] == 2), s
    no_objectives(p)
    return before, after


def exercise(p):
    plan = calendar_plan()
    for day in (1, 2):
        if day == 2:
            p.click('#settings')
            p.click('#putBack')
        until(p, f's.watch.day==={day} && s.seated && s.lying')
        get_up(p)
        s = state(p)
        r = s['routine']
        assert not r['departed'] and not r['collection'], r
        assert not s['watch']['noticed'], s['watch']
        assert r['pinnedTrains'] == day - 1 and r['pages'] == day - 1, r
        no_objectives(p)
        if day == 1:
            tear_page(p, plan, day)
            no_objectives(p)
        before, after = cross(p, 7, 15)
        assert not before['departed'] and after['departed'], (before, after)
        assert not before['collection'] and not after['collection'], (before, after)
        assert before['torn'] == after['torn'] == (day == 1), (before, after)
        assert not after['noticed'], after
        if day == 2:
            tear_page(p, plan, day)
            no_objectives(p)
    # The second tear recognises the date but leaves just the first train under its tack.
    before, after = cross(p, 8, 30)
    assert before['departed'] and after['departed'], (before, after)
    assert not before['collection'] and after['collection'], (before, after)
    assert after['pages'] == 2 and after['noticed'], after
    assert not errors, errors
    print('The first page kept its train. The second kept empty tracks. No automatic objectives.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
