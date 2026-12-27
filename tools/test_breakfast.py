"""Finish Grandma's breakfast. Pass --seasons to change the menu with a fitted dial and wake again."""
import sys

from game_start import loaded
from test_bin_route import get_up
from test_strand import browser, errors, shot, state, sync_playwright, take, until, visit


def table(p, yaw, pitch, action):
    # Between the counter and the bench, facing the near side of the table.
    x, z = 1210.40939, 91.12106
    p.evaluate("h => {location.hash=h}", f'walk={61.123-z/111430:.8f},{29.86+x/53890:.8f},{yaw},{pitch},65,25')
    until(p, f"s.tea.offer?.act==='{action}'")


def finish(p, item, portions):
    until(p, f"s.food.held==='{item}' && s.food.left==={portions}")
    if not state(p)['mouseLocked']:
        p.mouse.click(560, 330)
        until(p, 's.mouseLocked')
    before = state(p)['food']['goes']
    p.mouse.down()
    try:
        until(p, f"!s.food.bag['{item}'] && !s.food.eating")
    finally:
        p.mouse.up()
    assert state(p)['food']['goes'] == before + portions


def cleared(p):
    tea = state(p)['tea']
    assert not tea.get('breakfast') and not any(tea['cups']), tea
    assert not tea['pot'] and tea['boil'] is None, tea


def fit_dial(context):
    context.add_init_script("""{
        const crew = new URLSearchParams(location.search).get('crew')
        const prefix = 'kuznechnoe.tuesday.v2.' + (crew ? 'crew.' + crew + '.' : '')
        localStorage[prefix + 'pocket.v1'] ??= JSON.stringify({
            neural:true, food:{pogoda:1}, clips:{watch:'pogoda'}, notes:{devices:['pogoda']},
            dialParts:['kondensator','plata','transformator']})
    }""")


def turn_dial(p, index):
    p.click('#season')
    p.click(f'#menu [data-season="{index}"]')
    p.keyboard.press('Escape')


def change_menu(p):
    until(p, 's.dial.mine===3')
    turn_dial(p, 0)
    until(p, "s.season==='Spring' && s.tea.dish==='home-borsch'")
    table(p, 201.8, 50.57, 'meal')
    p.wait_for_function("/borscht/i.test(document.querySelector('#shopDoor').textContent)")
    turn_dial(p, 2)
    until(p, "s.season==='Autumn' && s.tea.dish==='home-peppers'")
    take(p, 'stuffed peppers')
    until(p, "s.tea.breakfast===1 && s.food.bag['home-peppers']===6")

    # A different season must not refill a collected plate or change what's in the bag.
    turn_dial(p, 3)
    until(p, "s.season==='Winter'")
    table(p, 187.77, 52.36, 'take')
    s = state(p)
    assert s['tea']['breakfast'] == 1 and s['food']['bag']['home-peppers'] == 6, s['tea']
    p.click('#settings')
    p.click('#putBack')
    until(p, "s.watch.day===2 && s.seated && s.dial.mine===3 && s.season==='Winter' && s.tea.breakfast===3 && s.tea.dish==='home-olivier'")
    assert 'home-peppers' not in state(p)['food']['bag']
    get_up(p)


def exercise(p, seasons):
    get_up(p)
    until(p, "s.watch.day===1 && s.season==='Summer' && s.tea.breakfast===3 && s.tea.dish==='home-pancakes'")
    if seasons:
        change_menu(p)
        day, dish, prompt, portions = 2, 'home-olivier', 'olivier salad', 6
    else:
        day, dish, prompt, portions = 1, 'home-pancakes', 'take the pancakes', 5
    p.mouse.move(560, 330)
    table(p, 201.8, 50.57, 'meal')
    shot(p, 'breakfast-winter' if seasons else 'breakfast')
    take(p, prompt)
    until(p, 's.tea.breakfast===1')
    finish(p, dish, portions)
    table(p, 187.77, 52.36, 'take')
    take(p, 'take the tea')
    finish(p, 'home-tea', 4)
    cleared(p)
    p.reload(timeout=120000)
    loaded(p)
    until(p, f's.watch.day==={day}')
    cleared(p)
    assert not errors, errors
    print(f'Day {day} · Finished {dish} and tea. The table stayed clear after reload.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            seasons = '--seasons' in sys.argv
            if seasons:
                fit_dial(c)
            exercise(visit(c, '?game=tuesday&lang=en'), seasons)
        finally:
            b.close()
