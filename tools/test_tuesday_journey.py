"""Play one save all the way from breakfast to the press, with no progress or items seeded.

Only the daily scatter of banknotes is fixed. Walk links skip the long walks.
Actions, inventory, discoveries, fares, the train and dawn all run through the game.
"""
from playwright.sync_api import sync_playwright

from story_crew import saved, story_crew
from test_bin_route import (at_printer, collect_stack, install_chip, lay_reply,
                            open_bin, send_stack, take_token, tune_tv)
from test_breakfast import table
from test_crew_direct_line import exercise as answer_call
from test_crew_load_hatch import wagon_plan
from test_crew_press_siding import journey, plan as train_plan
from test_crew_room_proof import come_home, plan as press_plan, read, turn
from test_crew_samovar import aim
from test_feeder import meter
from test_quarry_shift import close_sheet, read_sheet, works
from test_ridge_route import inspect_paper
from test_strand import go, state, stow_paper, take, until
from test_thread_line import sleep


def first_delivery(p):
    line = tune_tv(p, draw=True)
    sleep(p, 2)
    at_printer(p)
    lay_reply(p)
    p.click('[data-lift-slip]')
    assert p.get_attribute('.returnUnder .carbonLabel path', 'd') == line
    p.click('[data-fold]')
    take_token(p)
    install_chip(p)
    assert not state(p)['apartment']['calendar']
    # Pack breakfast. No purchase, no extra pocket and no pre-owned stock.
    table(p, 201.8, 50.57, 'meal')
    take(p, 'take the pancakes')
    until(p, "s.food.bag['home-pancakes']===5")
    go(p, 1190.3, 113.4, 1189.944, 114.790, 46)
    take(p, 'device')
    until(p, 's.mapper.mine')
    go(p, 1190.0, 113.816, 1189.498, 114.930, 40)
    take(p, 'activate bins')
    until(p, 's.phone.issued')
    go(p, 1249, 69.9, 1249, 69, 63)
    take(p, 'pick up')
    until(p, 's.phone.roubles===5000')
    send_stack(p, 'home-pancakes')
    sleep(p, 3)
    collect_stack(p)
    inspect_paper(p, 'receipt', 'Passengers 1')
    assert state(p)['food']['bag']['home-pancakes'] == 5
    print('Found a mine check and posted breakfast overnight. That earned the receipt.', flush=True)
    return line


def sign_summit(p):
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
    until(p, 's.phone.roubles===2500')
    p.click('#dismiss')
    inspect_paper(p, 'summitPass', '1 / 12')
    print('The money from the pavement paid for one summit stamp.', flush=True)


def weigh(p, line):
    go(p, 583, -1324.5, 583, -1326, 21)
    take(p, 'take shift order')
    inspect_paper(p, 'workOrder', 'Yellow posts')
    go(p, 573, -1481.5, 573, -1483, 21)
    works(p, 'use the scales', 'scale')
    p.click('[data-chip=right]')
    assert '19.960 kg' in p.text_content('[data-works=scale] output')
    p.click('[data-leave]')
    sleep(p, 4)
    at_printer(p)
    take(p, 'take return ticket')
    assert '19.960 kg' in read_sheet(p, 'benchTicket')
    p.click('[data-paper-action]')
    until(p, "s.phone.benchTicket==='held'")
    p.wait_for_selector('[data-inspection]', state='detached')
    open_bin(p)
    p.click('[data-board-bench]')
    until(p, "s.phone.benchTicket==='used' && Math.hypot(s.x-573,s.z+1483)<2.2")
    works(p, 'take a rubbing', 'scale')
    p.click('[data-rubbing]')
    until(p, 's.phone.weighbill===1')
    inspect_paper(p, 'rubbing', '19.960 kg', '20.000 kg')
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


def freight(p):
    wagon = wagon_plan()
    aim(p, wagon['host'], wagon['hatch'])
    take(p, 'open sample hatch')
    take(p, 'examine granite')
    p.click('[data-layer="2"]')
    # Leave a different mark on the granite from the one on the envelope.
    pencil = p.locator('[data-pencil]')
    pencil.focus()
    for key in ['Space'] + ['ArrowRight', 'ArrowUp'] * 5 + ['ArrowDown', 'ArrowRight'] * 8 + ['Space']:
        pencil.press(key)
    p.click('[data-load-send]')
    until(p, 's.loadHatch.pending')
    journey(p, train_plan(), 1)
    return saved(p)['loadPending']


def play(p):
    line = first_delivery(p)
    sign_summit(p)
    weigh(p, line)
    answer_call([p])
    signature = freight(p)
    print('One fresh save reached the press with all three observations.', flush=True)
    site = press_plan()
    turn(p, site, 0, False, signature=signature)
    assert state(p)['phone']['held'] == 'nitka'
    come_home(p, site, 0)
    assert not state(p)['phone']['held']
    assert not saved(p).get('roomPrint')
    sleep(p, 5)
    assert not saved(p).get('roomOrder')
    read(p, site, 0, False, signature)
    print('The fifth morning. The signature on the slip is the one from the wagon.', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        with story_crew(pw, dict(noteSeed=37)) as crew:
            play(crew[0])
