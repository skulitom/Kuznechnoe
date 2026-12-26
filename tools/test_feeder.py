"""Follow a registered delivery through the substation and the next morning."""
from test_bin_route import browser, collect_stack, errors, get_up, go, send_stack, state, sync_playwright, take, until, visit


def meter(p):
    go(p, 458.327, -104.392, 457.629, -105.647, -2.8)


def exercise(p):
    get_up(p)
    send_stack(p, 'alenka')
    meter(p)
    take(p, 'check the meter')
    assert not state(p)['feeder']['ready']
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
    assert not errors, errors
    print('The first parcel arrived early, the second waited for dawn, and the line reset.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                food:{alenka:2,buratino:3},pack:true,neural:true,issued:true})""")
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
