"""A second fresh story. Visit the siding before giving the service an address.

Walk links skip the approaches, as in test_tuesday_journey. Keep the very first
engraving for four nights, do the power work before mining and tuck the chair in.
"""
from story_crew import saved, story_crew
from test_crew_load_hatch import wagon_plan
from test_crew_press_siding import journey, plan as train_plan, print_sample, use
from test_crew_room_proof import come_home, plan as press_plan, read, turn
from test_crew_samovar import aim
from test_strand import state, sync_playwright, take, until
from test_tuesday_journey import answer_call, first_delivery, scratch, sign_summit, sleep, weigh


def no_address(p):
    wagon = wagon_plan()
    aim(p, wagon['host'], wagon['hatch'])
    take(p, 'open sample hatch')
    take(p, 'examine granite')
    scratch(p)
    signature = saved(p)['loadPending']
    route = train_plan()
    journey(p, route, 1)
    print_sample(p)
    assert not saved(p).get('roomPrint') and not saved(p).get('roomOrder')
    journey(p, route, -1)
    assert not state(p)['phone'].get('claim')
    assert {'blank-granite', 'blank-press'} <= set(saved(p)['learned'])
    print('A scratch, two rides, no address. The printer is still idle.', flush=True)
    return signature


def early_visit(p, site):
    def press(key, act):
        aim(p, site['stops'][0], site['controls'][key])
        use(p, act)

    press('lever', 'print')
    until(p, 's.pressSiding.proof?.stamps===0 && s.pressSiding.mark && !s.pressSiding.blank')
    press('slip', 'fold')
    until(p, 's.pressSiding.proof?.filed')
    assert 'direct-line' not in saved(p)['learned']
    press('lamp', 'light')
    until(p, "s.pressSiding.proof?.cue==='ivory-mark' && !s.pressSiding.proof.lit")
    press('wheel', 'wind')
    until(p, "s.pressSiding.proof?.cue==='balance-mark' && !s.pressSiding.proof.stamps")
    evidence = set(saved(p)['learned'])
    assert {'ivory-mark', 'balance-mark', 'proof-fold'} <= evidence
    assert {'proof-light', 'proof-clock'}.isdisjoint(evidence)
    assert not saved(p).get('roomOrder')
    print('The hanging paper worked. The lamp and the wheel both left clues.', flush=True)


def play(p):
    signature = no_address(p)
    address = first_delivery(p)
    site = press_plan()
    early_visit(p, site)
    answer_call([p])
    until(p, "s.phone.held==='nitka'")
    sign_summit(p)
    weigh(p, address, signature)
    assert 'direct-line' in saved(p)['learned']
    assert saved(p)['loadInk'] == signature
    turn(p, site, 0, True, signature=signature)
    come_home(p, site, 0)
    assert not saved(p).get('roomPrint')
    sleep(p, 5)
    read(p, site, 0, True, signature, address=address)
    print('The first mark came back. The other signature belongs to the envelope.', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw, story_crew(pw) as crew:
        play(crew[0])
