"""Send two personal parcels, line up the paperwork and use the extra space after another morning."""
from test_bin_route import browser, collect_stack, errors, get_up, go, open_bin, state, sync_playwright, take, until, visit
from test_feeder import meter


def exercise(p):
    get_up(p)
    open_bin(p)
    assert not p.locator('[data-check-post]').count()
    p.check('.binSort input[value=night]')
    p.click('[data-send-stack=alenka]')
    until(p, 's.phone.parcel?.nightOnly')
    go(p, 435, -108.5, 435.5, -110, 20)
    take(p, 'rocket')
    until(p, "s.phone.held==='nitka'")
    go(p, 438, -99, 437, -100.6, 6)
    until(p, "s.strand.target==='wire'")
    p.keyboard.press('e')
    until(p, 's.strand.power && s.feeder.ready')
    meter(p)
    take(p, 'connect return line')
    until(p, 's.feeder.engaged')
    assert not state(p)['phone']['parcel']['ready']
    assert not state(p)['feeder']['expressUsed']
    open_bin(p)
    assert 'Express' in p.inner_text('.binSort')
    p.click('[data-send-stack=buratino]')
    until(p, 's.feeder.expressUsed && s.phone.parcels.length===2 && s.phone.parcels[1].ready')
    go(p, 1188.055, 113.765, 1188.306, 115.343, 15.38)
    take(p, 'collection')
    assert not p.locator('[data-reclaim=alenka]').count()
    p.click('[data-reclaim=buratino]')
    until(p, 's.phone.parcels.length===1 && s.phone.postmarks?.express')
    take(p, 'collection')
    p.click('[data-check-post]')
    assert not p.locator('[data-postmarks] input').count()
    p.click('[data-fold]')
    p.click('#settings')
    p.click('#putBack')
    until(p, 's.watch.day===2 && s.seated')
    get_up(p)
    open_bin(p)
    assert not p.locator('[data-reclaim=alenka]').count()
    p.click('#dismiss')
    collect_stack(p)
    p.wait_for_selector('[data-file-slip]')
    p.click('[data-check-post]')
    slider = p.locator('[data-postmarks] input')
    slider.wait_for()
    for _ in range(8):
        slider.press('ArrowLeft')
    assert not state(p)['phone'].get('matched')
    slider.press('ArrowLeft')
    p.wait_for_selector('[data-postmarks][data-aligned]')
    until(p, 's.phone.matched && !s.phone.bay')
    p.click('[data-fold]')
    p.locator('#questList li').filter(has_text='Show the print at the station').wait_for()
    go(p, 803.596, 1071.358, 804.617, 1070.637, 29.6)
    take(p, 'collect luggage tag')
    assert not state(p)['phone'].get('bay')
    p.click('[data-tag]')
    p.wait_for_selector('[data-issued]')
    p.click('[data-file]')
    until(p, 's.phone.bay')
    p.click('#settings')
    p.click('#putBack')
    until(p, 's.watch.day===3 && s.seated')
    get_up(p)
    open_bin(p)
    assert '0 / 3' in p.inner_text('.collectionPanel h2')
    assert p.locator('.binBay').count()
    p.click('[data-check-post]')
    p.wait_for_selector('[data-postmarks][data-aligned]')
    p.click('[data-fold]')
    assert not errors, errors
    print('Held, expressed, compared, claimed and checked a third morning.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
              neural:true, issued:true, claim:{stage:'sent',mark:'fish'}, railway:3,
              food:{alenka:2,buratino:3,pogoda:1}, notes:{devices:['pogoda']},
              dialParts:['kondensator']})""")
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
