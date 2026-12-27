"""Send a real overnight parcel, bank the empty box, and ride it from across town."""
from test_bin_route import collect_stack, get_up, open_bin
from test_railway_lead import today
from test_strand import browser, errors, go, state, sync_playwright, take, until, visit


def exercise(p):
    get_up(p)
    open_bin(p)
    p.check('.binSort input[value=night]')
    p.click('[data-send-stack=alenka]')
    until(p, 's.phone.parcel?.nightOnly && !s.phone.freight')
    source = state(p)['phone']['parcel']['source']
    p.click('#settings')
    p.click('#putBack')
    until(p, 's.watch.day===2 && s.seated')
    get_up(p)
    collect_stack(p)
    until(p, "s.phone.held==='freight'")
    p.keyboard.press('r')
    assert 'Alyonka' in p.locator('.looseSheet > svg').text_content()
    p.click('[data-paper-action]')
    assert 'Alyonka' in p.inner_text('.boxManifest s')
    assert state(p)['phone']['freight'] == {'id': 'alenka', 'source': source}
    p.click('#dismiss')
    assert state(p)['phone']['held'] == 'freight'
    go(p, 438, -99, 437, -100.6, 6)
    today(p)
    assert p.locator('[data-freight-ride]').count() == 1
    p.click('[data-freight-ride]')
    until(p, 's.mode==="walk" && !s.phone.page && !s.phone.freight && s.phone.held!=="freight" && Math.hypot(s.x-1185.412,s.z-114.232)<=2')
    take(p, 'collection')
    assert '0 /' in p.inner_text('.collectionPanel h2')
    p.click('#dismiss')
    today(p)
    assert not p.locator('[data-freight-ride]').count()
    assert state(p)['phone']['food']['alenka'] == 2
    assert not errors, errors
    print('Collected a parcel, kept the tag, returned to the dispatch lid once and retained the supplies.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
              neural:true, issued:true, railway:3, matched:true, bay:true, receipt:true,
              postmarks:{night:{id:'alenka',source:'1,2',dest:'3,4'},express:{id:'buratino',source:'3,4',dest:'1,2'}},
              food:{alenka:2}})""")
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
