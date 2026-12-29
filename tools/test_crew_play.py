"""Two Tuesday wallets, a trip to the toy shelves, one shared castle and a gift."""
from playwright.sync_api import sync_playwright
from story_crew import saved, story_crew
from test_strand import go, state, take, until


def face(p, link):
    p.evaluate('link=>{location.hash="walk="+link}', link)


def shop(buyer, other, link, item, left):
    face(buyer, link)
    buyer.locator(f'#shopDoor[data-ware^="{item}"]').wait_for()
    buyer.keyboard.press('e')
    until(buyer, f"s.food.held==='{item}' && s.phone.roubles==={left}")
    until(other, f"t.players[0].food==='{item}'")
    bag = saved(buyer)
    assert bag.get('roubles', 0) == left and bag['food'][item] == 1
    assert not saved(other).get('food', {}).get(item)


def cancel_payment(p, friend):
    # A digit on a preset must not move the selected tool to a new hotkey.
    p.keyboard.press('i')
    p.focus('.slots > [data-item="pail-blue"]')
    slots = p.locator('.slots > .slot')
    layout = 'tiles => tiles.map(t => [t.dataset.item, t.dataset.key])'
    before = slots.evaluate_all(layout)
    p.click('.giveMoney')
    p.click('[data-amount="50"]')
    p.keyboard.press('8')
    assert p.input_value('[name=amount]') == '50'
    assert slots.evaluate_all(layout) == before
    p.keyboard.press('Tab')
    assert p.locator('.giveMenu :focus').count()
    p.click('[data-handoff] h3')
    p.fill('[name=amount]', '17')
    # Walking out of reach disables the focused button while the form is open.
    send = p.locator('[data-handoff] [type=submit]')
    send.focus()
    assert send.is_enabled()
    go(friend, 1103, -124, 1108.56, -124, 12)
    p.wait_for_selector('[data-handoff] [type=submit]:disabled')
    assert p.locator('.giveMenu :focus').count()
    p.keyboard.press('Enter')
    go(friend, 1107, -124, 1108.56, -124, 12)
    p.wait_for_selector('[data-handoff] [type=submit]:enabled')
    assert p.input_value('[name=amount]') == '17'
    p.focus('[name=amount]')
    p.keyboard.press('Escape')
    assert not p.locator('.giveMenu').count() and p.locator('.giveMoney:focus').count()
    assert saved(p)['roubles'] == 50
    p.click('#dismiss')


def exercise(host, guest):
    face(guest, '61.12402746,29.88253578,22.500,29.483,65')
    green = guest.locator('#shopDoor[data-ware^="truck-green"]')
    green.wait_for()
    guest.keyboard.press('e')
    guest.locator('#status').filter(has_text='You need another 110').wait_for()
    assert green.is_visible() and saved(guest)['roubles'] == 240
    assert not state(guest)['food']['bag'].get('truck-green')

    shop(guest, host, '61.12403111,29.88251656,22.500,47.652,65', 'pail-blue', 50)
    shop(host, guest, '61.12247227,29.88207709,22.500,30.933,65,2', 'truck-red', 540)

    face(host, '61.12647137,29.85496719,333.472,38,65')
    face(guest, '61.12650252,29.85493504,153.472,38,65')
    turns = [(host, 'gate'), (guest, 'bucket tower')] * 2 + [(host, 'finish the castle')]
    for n, (p, prompt) in enumerate(turns, 1):
        take(p, prompt)
        for q in (host, guest):
            until(q, f's.sandcastles[0].filter(Boolean).length==={n}')
    cells = state(host)['sandcastles'][0]
    assert cells == state(guest)['sandcastles'][0]
    assert sorted(cells) == [6, 6, 9, 9, 9]  # Two blue bucket towers, three red truck gates.

    # The ride frees both pairs of hands without losing either purchase.
    face(host, '61.12659845,29.85499424,63.426,28,65')
    face(guest, '61.12657630,29.85501715,63.426,28,65')
    take(host, 'ride seesaw')
    take(guest, 'join seesaw')
    until(host, "t.players[0]?.play?.key==='seesaw'")
    host.keyboard.press('Space')
    until(guest, '!t.players[0]?.play && s.playground')
    take(guest, 'get off')
    until(host, '!t.players[0]?.play && !s.playground')

    shop(host, guest, '61.12413101,29.88426372,270.000,36.962,65', 'flowers-yellow', 0)
    go(guest, 1108.56, -124, 1107, -124, 12)
    go(host, 1107, -124, 1108.56, -124, 12)
    take(host, 'give')
    until(guest, "s.food.bag['flowers-yellow']===1")
    until(host, "!s.food.bag['flowers-yellow']")
    giver, receiver = saved(host), saved(guest)
    assert not giver.get('roubles') and receiver['roubles'] == 50
    assert not giver['food'].get('flowers-yellow') and receiver['food']['flowers-yellow'] == 1
    assert giver['food']['truck-red'] == receiver['food']['pail-blue'] == 1
    for p in (host, guest):
        p.evaluate('advanceTime(1800)')
    cancel_payment(guest, host)
    print('Separate purchases, five shared pieces, both tools kept and one bouquet given.', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        host_bag = dict(currency=2, roubles=890, pack=True)
        guest_bag = dict(currency=2, roubles=240, pack=True)
        with story_crew(pw, host_bag, guest_bag) as pages:
            exercise(*pages)
