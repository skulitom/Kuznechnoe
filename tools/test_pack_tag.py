"""Pull one overnight parcel through the worn pack without spending a return fare."""
from test_bin_route import get_up
from test_mounted_receiver import back_action
from test_railway_lead import today
from test_strand import browser, errors, state, sync_playwright, visit


def saved(p):
    return p.evaluate("JSON.parse(localStorage['kuznechnoe.tuesday.v2.pocket.v1'])")


def open_tag(p, rotate=False):
    panel = p.locator('dialog[open] [data-inspection][data-item=backpack]')
    tag = panel.locator('[data-pack-tag]:visible')
    tag.wait_for()
    if rotate and not p.locator('.paperOnly').count():
        first = tag.bounding_box()
        p.keyboard.press('ArrowRight')
        p.wait_for_function('''x => {
            const b = document.querySelector('[data-pack-tag]')
            return b && !b.hidden && Math.abs(b.getBoundingClientRect().x - x) > 1
        }''', arg=first['x'])
        for _ in range(5):
            p.keyboard.press('ArrowRight')
        tag.wait_for(state='hidden')
        p.keyboard.press('Home')
        tag.wait_for()
    assert tag.evaluate("""button => {
        if (button.closest('.paperOnly')) return true
        const canvas = button.closest('[data-inspection]').querySelector('canvas').getBoundingClientRect()
        const hit = button.getBoundingClientRect()
        return hit.width > 0 && hit.height > 0 && hit.left >= canvas.left && hit.right <= canvas.right &&
            hit.top >= canvas.top && hit.bottom <= canvas.bottom
    }""")
    tag.click()
    return panel


def exercise(p):
    get_up(p)
    today(p)
    before = saved(p)
    assert 'tag-ring' not in before.get('learned', [])
    p.click('.daySheet [data-examine=backpack]')
    panel = open_tag(p, rotate=True)
    panel.locator('[data-pull-luggage=buratino]').wait_for()
    assert 'tag-ring' in saved(p)['learned']
    assert 'ride back' not in panel.locator('.tagSlip').inner_text()
    assert panel.locator('.tagTimes span').all_text_contents() == ['Tue 14 · 23:59', 'Tue 14 · 06:00']
    panel.locator('[data-pull-luggage=alenka]').click()
    panel.locator('[data-delivered=alenka]').wait_for()
    panel.locator('[data-fact=bag-pull]').wait_for(state='attached')
    after = saved(p)
    assert after['luggageUsed'] and 'bag-pull' in after['learned']
    assert after['food']['alenka'] == 2 and 'buratino' not in after['food']
    assert after['parcels'] == [before['parcels'][1]]
    assert after['freight'] == before['freight'] and after['postmarks'] == before['postmarks']

    p.keyboard.press('Escape')
    panel.wait_for(state='detached')
    p.click('[data-today][aria-pressed=true]')
    p.wait_for_selector('.inventoryBag .slot[data-item=alenka]')
    assert state(p)['phone']['food']['alenka'] == 2
    back_action(p, '[data-examine=backpack]')
    panel = open_tag(p)
    panel.locator('[data-luggage-used]').wait_for()
    assert not panel.locator('[data-pull-luggage]:enabled').count()
    assert saved(p)['parcels'] == after['parcels']
    assert not errors, errors
    print('One parcel reached the pack. The other parcel and the return ride are still available.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""{
                const source = '118541,11423', dest = '118831,11534'
                localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                    neural:true, issued:true, pack:true, railway:3, matched:true, bay:true,
                    receipt:true, delivered:true, claim:{stage:'sent',mark:'pine'},
                    postmarks:{night:{id:'alenka',source,dest},express:{id:'buratino',source:dest,dest:source}},
                    freight:{id:'alenka',source:dest},
                    parcels:[{id:'alenka',count:2,source,ready:true,overnight:true},
                        {id:'buratino',count:3,source:dest,ready:true,overnight:true}]
                })
            }""")
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
