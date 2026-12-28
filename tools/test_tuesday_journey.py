"""Play one save all the way from breakfast to the press, with no progress or items seeded.

Walk links skip the long walks. Nothing relies on where the banknotes landed.
Actions, inventory, discoveries, fares, the train and dawn all run through the game.
"""
from playwright.sync_api import sync_playwright

from story_crew import saved, story_crew
from test_bin_route import (at_printer, collect_stack, get_up, install_chip, lay_reply,
                            open_bin, send_stack, take_token, tune_tv)
from test_breakfast import finish, table
from test_crew_breakfast import at
from test_crew_direct_line import exercise as answer_call
from test_crew_press_siding import journey, plan as train_plan
from test_crew_room_proof import come_home, plan as press_plan, read, turn
from test_crew_samovar import aim
from test_feeder import meter
from test_home_carton import carton_route, collect, discard
from test_quarry_shift import close_sheet, objective, read_sheet, works
from test_ridge_route import inspect_paper
from test_roll_call import school_ride
from test_strand import go, state, stow_paper, take, until
from test_tare import journey as ride_scales


def sleep(p, day):
    # With the mouse captured after drinking, take the ordinary way to bed.
    p.evaluate("location.hash='walk=61.12215401,29.88247935,350.84,52,65,25'")
    until(p, "s.apartment?.room==='computer' && !s.seated && Math.abs(s.pitchDown-52)<1")
    take(p, 'lie down')
    until(p, 's.lying')
    take(p, 'sleep until morning')
    until(p, f's.watch.day==={day} && s.seated')
    get_up(p)


def bring_empties(p, from_home):
    # The first two are beside the front steps. Across the square, a tin
    # lies just behind the second carton. Leave a sixth empty for later.
    finds = [
        (1206.336, 87.085, 'tushonka', 'tin'),
        (1205.869, 86.845, 'buratino', 'bottle'),
        (1186.101, 112.956, 'domik', 'carton'),
        (1187.041, 113.403, 'petmol', 'carton'),
        (1187.077, 113.612, 'goroshek', 'tin'),
    ]
    for x, z, item, kind in finds:
        if from_home and item == 'petmol':
            continue
        start = dict(x=1204.94, z=86.38, y=1.77) if x > 1200 else dict(x=1186.62, z=111.7, y=1.77)
        aim(p, start, dict(x=x, z=z, y=.035))
        until(p, f"s.forage.aimed==='rest-{item}'")
        take(p, 'empty ' + kind)
        until(p, f"s.phone.food['rest-{item}']===1")
    open_bin(p)
    assert state(p)['phone']['roubles'] == 0
    assert '+2,525 ₽' in p.inner_text('[data-tidy]')
    p.click('[data-tidy]')
    until(p, 's.phone.roubles===2525')
    assert len(saved(p)['swept']) == 5
    print('Five discarded packs. The fifth paid the daily bonus.', flush=True)


def first_delivery(p, from_home=False):
    if from_home:
        kitchen = carton_route()
        at(p, kitchen['aisle'][0], kitchen['carton'])
        collect(p)
        go(p, 1207.183, 86.869, 1206.342, 87.437, 44)
        discard(p)
    line = tune_tv(p, draw=True, porch=True)
    sleep(p, 2)
    at_printer(p)
    lay_reply(p)
    p.click('[data-lift-slip]')
    assert p.get_attribute('.returnUnder .carbonLabel path', 'd') == line
    p.click('[data-fold]')
    take_token(p)
    install_chip(p)
    assert not state(p)['apartment']['calendar']
    table(p, 187.77, 52.36, 'take')
    take(p, 'take the tea')
    table(p, 214.71, 46.26, 'sugar')
    take(p, 'add a sugar lump')
    until(p, 's.tea.lumps===1')
    assert 'lastTea' not in saved(p)
    finish(p, 'home-tea', 4)
    until(p, 's.phone.lastTea===1')
    print('Drank a glass with one sugar. Only the first sip registered.', flush=True)
    # Pack breakfast. No purchase, no extra pocket and no pre-owned stock.
    table(p, 201.8, 50.57, 'meal')
    take(p, 'take the pancakes')
    until(p, "s.food.bag['home-pancakes']===5")
    if from_home:
        at(p, kitchen['aisle'][0], kitchen['carton'])
        collect(p, first=False)
    go(p, 1190.3, 113.4, 1189.944, 114.790, 46)
    take(p, 'device')
    until(p, 's.mapper.mine')
    go(p, 1190.0, 113.816, 1189.498, 114.930, 40)
    take(p, 'activate bins')
    until(p, 's.phone.issued')
    bring_empties(p, from_home)
    send_stack(p, 'home-pancakes')
    sleep(p, 3)
    account = saved(p)
    assert account['earningsBonus'] == 2500 and not account.get('swept')
    assert sum(r['amount'] for r in account['earnings']) == 25
    if from_home:
        at_printer(p)
        take(p, 'take earnings fax')
        front = read_sheet(p, 'earnings')
        p.keyboard.press('f')
        back = p.locator('.looseSheet > svg').filter(has_text='Paid').text_content()
        assert 'Petmol milk1 × 5 ₽5 ₽' in front + back and '2,525 ₽' in back
        close_sheet(p)
        print('The carton paid nothing on day one and five roubles on day two.', flush=True)
    collect_stack(p)
    assert 'Passengers 1' in read_sheet(p, 'receipt')
    p.keyboard.press('f')
    p.locator('.looseSheet > svg').filter(has_text='Class 6B').wait_for()
    assert 'Lay over map' in p.inner_text('[data-paper-action]')
    p.keyboard.press('e')
    until(p, "s.mode==='map'")
    assert not {'school-rock', 'quarry'}.intersection(saved(p).get('visited', []))
    p.keyboard.press('m')
    until(p, "s.mode==='walk' && s.phone.held==='receipt'")
    stow_paper(p)
    assert state(p)['food']['bag']['home-pancakes'] == 5
    print('Found a mine check and posted breakfast overnight. That earned the receipt.', flush=True)
    return line


def sign_summit(p):
    school_ride(p)
    assert not state(p)['phone'].get('held')
    go(p, 1191.65, -1498, 1193, -1498, 39)
    take(p, 'open the tin')
    p.click('[data-carbon]')
    inspect_paper(p, 'summitCopy', 'Carbon copy')
    take(p, 'open the tin')
    p.click('[data-sign]')
    until(p, "s.summits.signed.includes('cliff')")
    p.click('[data-shut]')
    open_bin(p)
    p.click('[data-stamp="cliff"]')
    until(p, 's.phone.roubles===25')
    p.click('#dismiss')
    inspect_paper(p, 'summitPass', '1 / 12')
    print('The recycling paid for one summit stamp with 25 roubles left.', flush=True)


def weigh(p, line, prior_load=None):
    go(p, 583, -1324.5, 583, -1326, 21)
    take(p, 'take shift order')
    inspect_paper(p, 'workOrder', 'Yellow posts')
    go(p, 573, -1481.5, 573, -1483, 21)
    # Keep mouse-look on through the walk. The scales must let go of the
    # cursor to take the click, then hand it back when the panel closes.
    until(p, 's.mouseLocked')
    works(p, 'use the scales', 'scale')
    p.click('[data-chip=right]')
    assert '19.960 kg' in p.text_content('[data-works=scale] output')
    assert p.get_attribute('.worksPage .sealPen path', 'd') == line
    seal = p.locator('.worksPage .returnSeal').inner_html()
    p.click('[data-leave]')
    until(p, 's.mouseLocked')
    sleep(p, 4)
    at_printer(p)
    take(p, 'take return ticket')
    assert '19.960 kg' in read_sheet(p, 'benchTicket')
    assert p.locator('.looseSheet .returnSeal').inner_html() == seal
    p.click('[data-paper-action]')
    until(p, "s.phone.benchTicket==='held'")
    p.wait_for_selector('[data-inspection]', state='detached')
    open_bin(p)
    p.click('[data-board-bench]')
    until(p, "s.phone.benchTicket==='used' && Math.hypot(s.x-573,s.z+1483)<2.2")
    works(p, 'take a rubbing', 'scale')
    p.click('[data-rubbing]')
    until(p, 's.phone.weighbill===1')
    inspect_paper(p, 'rubbing', '19.960 kg', '20.000 kg', 'Duty room meter')
    objective(p, 'Check the duty room meter')
    ride_scales([p])
    if prior_load is None:
        scratch(p, look_at_train=True)
    else:
        p.click('[data-layer="2"]')
        assert 'Home fax' in p.get_attribute('[data-rock] svg', 'aria-label')
        assert saved(p)['loadInk'] == prior_load and not state(p)['loadHatch']['pending']
        p.click('#dismiss')
    meter(p)
    works(p, 'compare strips', 'meter')
    p.click('[data-shift="1"]')
    p.click('[data-shift="1"]')
    until(p, 's.phone.weighbill===2')
    inspect_paper(p, 'meterStrip', 'Home printer')
    at_printer(p)
    take(p, 'take the waybill')
    assert '+1 Tuesday' in read_sheet(p, 'waybill')
    assert p.get_attribute('.looseSheet .paperPencil path', 'd') == line
    until(p, 's.phone.weighbill===3')
    p.click('[data-paper-flip]')
    until(p, "s.phone.learned?.includes('roll-back')")
    close_sheet(p)
    stow_paper(p)
    print('The mark from day one came back from the scales on the waybill.', flush=True)


def scratch(p, look_at_train=False):
    assert 'sample' in saved(p)['learned'] and 'spill' not in saved(p)['learned']
    if look_at_train:
        p.click('[data-layer="1"]')
        assert 'yellow glove' in p.get_attribute('[data-rock] svg', 'aria-label')
        assert 'spill' in saved(p)['learned']
    p.click('[data-layer="2"]')
    # Leave a different mark on the granite from the one on the envelope.
    pencil = p.locator('[data-pencil]')
    pencil.focus()
    for key in ['Space'] + ['ArrowRight', 'ArrowUp'] * 5 + ['ArrowDown', 'ArrowRight'] * 8 + ['Space']:
        pencil.press(key)
    p.click('[data-load-send]')
    until(p, 's.loadHatch.pending')
    if look_at_train:
        p.locator('#questList').filter(has_text='Follow the spilled granite').wait_for(state='attached')
    else:
        assert 'spill' not in saved(p)['learned']


def play(p):
    line = first_delivery(p, from_home=True)
    sign_summit(p)
    weigh(p, line)
    answer_call([p])
    journey(p, train_plan(), 1)
    signature = saved(p)['loadPending']
    print('One fresh save reached the press with all three observations.', flush=True)
    site = press_plan()
    turn(p, site, 0, False, signature=signature, sugar=1)
    assert state(p)['phone']['held'] == 'nitka'
    come_home(p, site, 0)
    assert not state(p)['phone']['held']
    assert not saved(p).get('roomPrint')
    sleep(p, 5)
    assert not saved(p).get('roomOrder')
    read(p, site, 0, False, signature, 'Just the one sugar?', address=line)
    print('The fifth morning. The wagon on the front, the first envelope on the back.', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        with story_crew(pw) as crew:
            play(crew[0])
