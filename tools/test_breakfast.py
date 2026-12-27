"""Take Grandma's two first-morning servings, finish breakfast and come back to the table."""
from game_start import loaded
from test_bin_route import get_up
from test_strand import browser, errors, shot, state, sync_playwright, take, until, visit


def table(p, yaw, pitch, action):
    # Between the counter and the bench, facing the near side of the table.
    x, z = 1210.40939, 91.12106
    p.evaluate("h => {location.hash=h}", f'walk={61.123-z/111430:.8f},{29.86+x/53890:.8f},{yaw},{pitch},65,25')
    until(p, f"s.tea.offer?.act==='{action}'")


def finish(p, item):
    until(p, f"s.food.held==='{item}' && s.food.left===4")
    if not state(p)['mouseLocked']:
        p.mouse.click(560, 330)
        until(p, 's.mouseLocked')
    before = state(p)['food']['goes']
    p.mouse.down()
    try:
        until(p, f"!s.food.bag['{item}'] && !s.food.eating")
    finally:
        p.mouse.up()
    assert state(p)['food']['goes'] == before + 4


def cleared(p):
    tea = state(p)['tea']
    assert not tea.get('breakfast') and not any(tea['cups']), tea
    assert not tea['pot'] and tea['boil'] is None, tea


def exercise(p):
    get_up(p)
    until(p, 's.watch.day===1 && s.tea.breakfast===3')
    p.mouse.move(560, 330)
    table(p, 201.8, 50.57, 'bun')
    shot(p, 'breakfast')
    take(p, 'curd bun')
    until(p, 's.tea.breakfast===1')
    finish(p, 'vatrushka')
    table(p, 187.77, 52.36, 'take')
    take(p, 'take the tea')
    finish(p, 'home-tea')
    cleared(p)
    p.reload(timeout=120000)
    loaded(p)
    until(p, 's.watch.day===1')
    cleared(p)
    assert not errors, errors
    print('Breakfast was ready without boiling, both servings were consumed and the table stayed clear after reload.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
