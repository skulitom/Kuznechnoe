"""Tend a real clearing and cook from pockets without switching away from another item."""
from test_context_home import choose
from test_strand import browser, errors, state, sync_playwright, take, until, visit


def exercise(p):
    p.keyboard.press('7')
    until(p, "s.phone.held==='alenka'")
    for n in range(4):
        take(p, 'add a stick')
        until(p, f's.campfire.fires[0].sticks==={n + 1}')
    take(p, 'light the campfire')
    until(p, 's.campfire.fires[0].lit')
    take(p, 'heat flask water')
    until(p, "s.flask?.kind==='hot' && s.forage.sticks===2")
    panel = choose(p)
    assert not panel.locator('[data-intent=muhomor]').count()
    panel.locator('[data-intent=bury]').click()
    until(p, "s.campfire.fires[0].potatoes.length===1 && !s.phone.food.potato && s.phone.held==='alenka'")
    panel = choose(p)
    assert panel.locator('[data-intent=maslenok]').count()
    panel.locator('[data-intent=osinovik]').click()
    until(p, "s.phone.heldId==='fire-mushroom' && s.forage.sticks===1")
    food = state(p)['phone']['food']
    assert food['maslenok'] == 5 and food['osinovik'] == 2 and food['muhomor'] == 1
    assert not errors, errors
    print('Four sticks, a hot flask, a buried potato and one exact mushroom on a stick.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                received:['sticks'], provisions:{sticks:6}, crafts:{flask:2}, flask:{kind:'cool',left:1},
                food:{alenka:2, potato:1, maslenok:5, osinovik:3, muhomor:1}, slots:{alenka:'7'}})""")
            camp = f'walk={61.123 + 478.5 / 111430:.8f},{29.86 + 1398.2 / 53890:.8f},0,45,65'
            p = visit(c, '?lang=en&game=tuesday#' + camp)
            try:
                exercise(p)
            except Exception:
                s = state(p)
                print(s['campfire'], s.get('flask'), s['food'], s['forage']['sticks'],
                      p.locator('#shopDoor').text_content(), errors)
                raise
        finally:
            b.close()
