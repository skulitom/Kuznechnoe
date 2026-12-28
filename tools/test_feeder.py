"""Follow a registered delivery through the substation and the next morning."""
from test_bin_route import browser, collect_stack, errors, get_up, go, open_bin, send_stack, state, stow_paper, sync_playwright, take, until, visit


def meter(p):
    go(p, 458.327, -104.392, 457.629, -105.647, -2.8)


def exercise(p):
    get_up(p)
    send_stack(p, 'alenka')
    meter(p)
    take(p, 'check the meter')
    p.wait_for_selector('.relayCard')
    assert not state(p)['feeder']['ready']
    assert not p.locator('[data-charge-light]').is_visible()
    p.click('[data-probe=a]')
    assert 'Yard circuit open' in p.inner_text('.relayPanel [role=status]')
    p.click('#dismiss')
    go(p, 435, -108.5, 435.5, -110, 20)
    take(p, 'rocket')
    until(p, "s.phone.held==='nitka'")
    go(p, 438, -99, 437, -100.6, 6)
    until(p, "s.strand.target==='wire'")
    p.keyboard.press('e')
    until(p, 's.strand.power && s.feeder.ready')
    assert not state(p)['phone']['parcel']['ready']
    meter(p)
    take(p, 'connect return line')
    until(p, 's.feeder.engaged && s.feeder.expressUsed && s.phone.parcel.ready')
    p.wait_for_selector('.relayPanel[data-live]')
    assert p.locator('.relayCard [data-on]').count() == 2
    assert p.locator('[data-charge-light]').is_enabled()
    assert not p.locator('[data-charge-light] .flashStamp').is_visible()
    assert not p.locator('[data-reserve]').is_visible()
    p.click('[data-charge-light]')
    until(p, 's.phone.flashCell')
    assert p.locator('[data-charge-light]').is_disabled()
    assert 'Your express run is complete' in p.inner_text('[data-reading]')
    stamp = p.locator('[data-charge-light] .flashStamp')
    assert stamp.is_visible()
    seal = stamp.get_attribute('aria-label')
    assert 'lightning bolt' in seal and 'envelope' in seal
    assert 'red lightning bolt' in p.inner_text('[data-reserve]')
    assert 'morning' not in p.inner_text('[data-reserve]').lower()
    p.click('#dismiss')
    take(p, 'check return line')
    p.wait_for_selector('.relayPanel[data-live][data-charged]')
    assert p.locator('[data-charge-light]').is_disabled()
    p.click('#dismiss')
    collect_stack(p)
    assert state(p)['watch']['day'] == 1
    send_stack(p, 'buratino')
    assert not state(p)['phone']['parcel']['ready']
    p.click('#settings')
    p.click('#putBack')
    until(p, 's.watch.day===2 && s.seated')
    morning = state(p)
    assert not morning['feeder']['engaged'] and not morning['feeder']['expressUsed']
    assert morning['phone']['parcel']['ready']
    assert morning['phone']['flashCell']
    get_up(p)
    collect_stack(p)
    until(p, "s.phone.held==='receipt'")
    stow_paper(p)
    open_bin(p)
    assert p.locator('.collectionStamp .flashStamp').get_attribute('aria-label') == seal
    flash = p.locator('.binSort input[value=flash]')
    assert not flash.is_checked()
    flash.check()
    assert 'one flashlight charge' in p.inner_text('.binSchedule')
    p.click('[data-send-stack=buratino]')
    until(p, '!s.feeder.engaged && s.feeder.expressUsed && s.phone.parcel.ready && !s.phone.flashCell')
    collect_stack(p)
    assert not errors, errors
    print('Meter test, live express, overnight collection and one stored charge at a dark bin passed.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                food:{alenka:2,buratino:3},pack:true,neural:true,issued:true})""")
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
