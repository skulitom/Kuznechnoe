"""Answer the joined fax at the batteryless radio and follow the knock through dawn."""
from test_bin_route import get_up
from test_strand import browser, errors, state, sync_playwright, take, until, visit


def radio(p):
    p.evaluate("location.hash='walk=61.12113532,29.88018519,299,51.55,51'")
    until(p, 'Math.hypot(s.x-1087.78, s.z-207.78)<.5')
    take(p, 'inspect the radio')
    p.wait_for_selector('.writerRadio')
    return p.locator('[data-band-key]')


def answer(p):
    pocket = "JSON.parse(localStorage['kuznechnoe.tuesday.v2.pocket.v1']).wallChalk"
    until(p, 's.watch.day===3 && s.lying')
    get_up(p)
    rows = radio(p)
    assert rows.count() == 6 and p.is_disabled('[data-transmit]')
    rows.first.click()
    p.click('#dismiss')
    assert 'signal' not in p.evaluate(pocket)
    take(p, 'inspect the radio')
    for i in (0, 2, 5):
        rows.nth(i).press('Space')
    p.click('[data-listen]')
    p.wait_for_selector('[data-listen][aria-pressed=false]')
    p.click('[data-transmit]')
    signal = p.evaluate(pocket)['signal']
    assert signal['keys'] == 37 and signal['day'] == 3
    assert '06:14' in p.inner_text('[data-radio-note]')
    p.click('#dismiss')
    print('Left keys 1, 3 and 6 at', signal['time'], flush=True)
    p.click('#settings')
    p.click('#putBack')
    until(p, 's.watch.day===4 && s.lying')
    get_up(p)
    until(p, 's.routine.signalKeys===37')
    assert not state(p)['watch']['noticed']
    rows = radio(p)
    assert all(rows.nth(i).is_disabled() for i in range(6))
    assert [i for i in range(6) if rows.nth(i).get_attribute('aria-pressed') == 'true'] == [0, 2, 5]
    note = p.inner_text('[data-radio-note]')
    assert all(t in note for t in ['05:59', signal['time'], 'spoon', 'twice']), note
    assert not p.locator('[data-transmit]').count()
    p.click('[data-listen]')
    p.click('#dismiss')
    assert p.evaluate(pocket)['signal'] == signal and not errors, errors
    print('The calendar and the writer both answered after dawn.', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.watch.v1'] ??= '3 0'
                localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                firstReading:{day:1,id:'knock',time:'06:12'},wallChalk:{day:2,line:[614],strip:'joined'}})""")
            answer(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
