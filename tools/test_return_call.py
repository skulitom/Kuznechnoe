"""Catch both answers with the player on the strap, then check the morning reply."""
from story_crew import saved
from test_bin_route import get_up
from test_crew_direct_line import aim, desk
from test_strand import browser, errors, state, sync_playwright, take, until, visit


def heard(p, note):
    p.wait_for_function("""note => Object.keys(localStorage).some(key =>
        key.endsWith('.pocket.v1') && JSON.parse(localStorage[key]).learned?.includes(note))""", arg=note)


def exercise(p):
    at = desk()
    until(p, "s.dial.mine===3 && s.music.receiver && !s.seated")
    aim(p, at['caller'], at['black'])
    until(p, 's.music.air.call > .35')
    heard(p, 'signal')
    assert 'three-banks' not in saved(p)['learned']
    take(p, 'lift the handset')
    until(p, "s.line?.lamps?.join()==='2,1,1'")
    until(p, "s.line?.hour==='night'")
    heard(p, 'three-banks')
    assert 'return-call' not in saved(p)['learned']
    until(p, "s.line?.lamps?.join()==='2,4,1'")
    until(p, 's.line && !s.line.hour')
    assert state(p)['timeOfDay'] == 'morning'
    heard(p, 'return-call')
    take(p, 'hang up')
    p.click('#settings')
    p.click('#putBack')
    until(p, 's.watch.day===2 && s.seated && s.lying && s.music.receiver')
    assert 'dawn-call' not in saved(p)['learned']
    get_up(p)
    until(p, 's.music.air?.line===1')
    heard(p, 'dawn-call')
    assert state(p)['music']['receiver'] and not state(p)['music']['playing']
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""if (self === top && /^https?:$/.test(location.protocol)) {
                const saved = 'kuznechnoe.tuesday.v2.'
                localStorage[saved + 'pocket.v1'] ??= JSON.stringify({
                    neural: true, issued: true, pack: true, receiver: true,
                    food: {pogoda: 1}, dialParts: ['kondensator', 'plata', 'transformator']
                })
                localStorage[saved + 'town.v1'] ??= JSON.stringify({items: [], home: {tape: '0 0 0 b0 f0'}})
            }""")
            exercise(visit(c, '?game=tuesday&lang=en#walk=61.12192309,29.88189646,287.2,5,66'))
            print('Both answers, unchanged outdoor time and one morning echo on the strap.')
        finally:
            b.close()
