"""Compare two dispatches, or turn a night stamp at the bin (--night) or on the phone (--copy)."""
import sys
from game_start import loaded
from test_bin_route import browser, collect_stack, errors, get_up, go, open_bin, state, stow_paper, sync_playwright, take, until, visit
from test_feeder import meter


def night_first(p):
    get_up(p)
    open_bin(p)
    p.check('.binSort input[value=night]')
    p.click('[data-send-stack=alenka]')
    until(p, 's.phone.parcel?.nightOnly')
    p.click('#settings')
    p.click('#putBack')
    until(p, 's.watch.day===2 && s.seated')
    get_up(p)
    collect_stack(p)
    until(p, "s.phone.held==='receipt'")
    p.keyboard.press('r')
    p.click('[data-paper-action]')
    corner = p.locator('[data-lift-post]')
    corner.wait_for()
    until(p, "s.phone.archive.includes('post-night')")
    assert 'class-list' not in state(p)['phone']['archive']
    assert not p.locator('[data-post-line]').count()
    assert 'post-line' not in state(p)['phone'].get('learned', [])
    if '--copy' in sys.argv:
        return phone_copy(p)
    corner.press('Enter')
    assert 'Old substation' in p.inner_text('[data-post-line] [role=status]')
    assert state(p)['phone']['paperSeen']['postmarks'] == 3
    assert 'post-line' in state(p)['phone']['learned']
    corner.click()
    assert not p.locator('[data-post-line]').count()
    p.click('[data-fold]')
    take(p, 'collection')
    p.click('[data-check-post]')
    p.wait_for_selector('[data-post-line] .postPencil')
    p.click('[data-fold]')
    assert not state(p)['phone'].get('matched')
    assert not state(p)['feeder']['engaged']
    p.keyboard.press('i')
    p.click('[data-today]')
    p.click('.otherLeads summary')
    extra = p.locator('.otherLeads [data-focus-lead]').first
    hidden = extra.get_attribute('data-focus-lead')
    extra.click()
    selected = f'.dayLeads li:first-child [data-focus-lead="{hidden}"][aria-pressed=true]'
    p.wait_for_selector(selected)
    assert p.locator('.otherLeads[open]').count() == 1
    p.click(selected)
    assert not p.locator('[data-focus-lead][aria-pressed=true]').count()
    key = '[data-focus-lead="post-line"]'
    p.click(key)
    p.wait_for_selector('.dayLeads li:first-child ' + key + '[aria-pressed=true]')
    assert 'rotary phone' in p.get_attribute('.dayLeads .meterSketch', 'aria-label')
    p.click('#dismiss')
    p.locator('#questList li:not(.done)').first.filter(has_text='Find the meter in the sketch').wait_for()
    meter(p)
    take(p, 'check the meter')
    p.wait_for_selector('.relayCard')
    p.click('#dismiss')
    p.locator('#questList li').filter(has_text='Power the yard').wait_for()
    assert not errors, errors
    print('Turned a night postmark over, reopened it and visited the meter.')


def phone_copy(p):
    mark = state(p)['phone']['postmarks']
    assert list(mark) == ['night']
    p.click('[data-fold]')
    p.keyboard.press('i')
    p.click('[data-today]')
    copy = p.locator('[data-turn-stamp]')
    copy.locator('.bluePlate').wait_for()
    assert 'Alyonka chocolate' in copy.inner_text()
    assert not p.locator('.meterSketch, [data-stamp-back]').count()
    assert 'post-line' not in state(p)['phone'].get('learned', [])
    copy.press('Enter')
    sketch = p.locator('.dayLeads li').filter(has=p.locator('.meterSketch'))
    sketch.locator('.meterSketch:focus').wait_for()
    assert 'Find the meter in the sketch' in sketch.inner_text()
    assert state(p)['phone']['paperSeen']['postmarks'] == 3
    assert 'Buzzer gate' in sketch.inner_text() and '°' in sketch.inner_text()
    assert not copy.count()
    assert not state(p)['feeder']['engaged']
    assert state(p)['phone']['postmarks'] == mark
    p.click('#dismiss')
    p.reload(timeout=120000)
    loaded(p)
    until(p, "s.phone.learned?.includes('post-line')")
    assert state(p)['phone']['postmarks'] == mark
    open_bin(p)
    p.click('[data-check-post]')
    p.wait_for_selector('[data-post-line] .postPencil')
    assert not errors, errors
    print('Closed the original stamp, turned the copy on the phone and reopened the sketch after a reload.')


def exercise(p):
    get_up(p)
    assert 'mail-clock' not in state(p)['phone'].get('learned', [])
    open_bin(p)
    assert p.get_attribute('[data-mail-clock]', 'aria-label') == 'Parcel · Clock'
    until(p, "s.phone.learned?.includes('mail-clock')")
    assert 'Many openings' not in p.inner_text('.collectionPanel')
    assert not p.locator('[data-check-post]').count()
    p.check('.binSort input[value=night]')
    p.click('[data-send-stack=alenka]')
    until(p, 's.phone.parcel?.nightOnly')
    go(p, 435, -108.5, 435.5, -110, 20)
    take(p, 'rocket')
    until(p, "s.phone.held==='nitka'")
    go(p, 438, -99, 437, -100.6, 6)
    until(p, "s.strand.target==='wire'")
    p.keyboard.press('e')
    until(p, 's.strand.power && s.feeder.ready')
    meter(p)
    take(p, 'connect return line')
    until(p, 's.feeder.engaged')
    assert not state(p)['phone']['parcel']['ready']
    assert not state(p)['feeder']['expressUsed']
    open_bin(p)
    assert 'Express' in p.inner_text('.binSort')
    p.click('[data-send-stack=buratino]')
    until(p, 's.feeder.expressUsed && s.phone.parcels.length===2 && s.phone.parcels[1].ready')
    go(p, 1188.055, 113.765, 1188.306, 115.343, 15.38)
    take(p, 'collection')
    assert not p.locator('[data-reclaim=alenka]').count()
    p.click('[data-reclaim=buratino]')
    until(p, 's.phone.parcels.length===1 && s.phone.postmarks?.express')
    assert 'post-express' not in state(p)['phone']['archive']
    take(p, 'collection')
    p.click('[data-check-post]')
    assert not p.locator('[data-postmarks] input, [data-lift-post]').count()
    until(p, "s.phone.archive.includes('post-express')")
    p.click('[data-fold]')
    p.click('#settings')
    p.click('#putBack')
    until(p, 's.watch.day===2 && s.seated')
    get_up(p)
    open_bin(p)
    assert not p.locator('[data-reclaim=alenka]').count()
    p.click('#dismiss')
    collect_stack(p)
    until(p, "s.phone.held==='receipt'")
    p.keyboard.press('r')
    p.click('[data-paper-action]')
    slider = p.locator('[data-postmarks] input')
    slider.wait_for()
    until(p, "s.phone.archive.includes('post-night')")
    assert 'post-express' in state(p)['phone']['archive']
    assert 'post-match' not in state(p)['phone']['archive']
    assert not p.locator('[data-lift-post]').count()
    for _ in range(8):
        slider.press('ArrowLeft')
    assert not state(p)['phone'].get('matched')
    slider.press('ArrowLeft')
    p.wait_for_selector('[data-postmarks][data-aligned]')
    until(p, 's.phone.matched && !s.phone.bay')
    p.click('[data-fold]')
    p.locator('#questList li').filter(has_text='Show the print at the station').wait_for()
    go(p, 803.596, 1071.358, 804.617, 1070.637, 29.6)
    take(p, 'collect luggage tag')
    assert not state(p)['phone'].get('bay')
    p.click('[data-tag]')
    until(p, "s.phone.bay && s.phone.held==='luggageTag'")
    p.keyboard.press('r')
    assert '+1 bin slot' in p.locator('.looseSheet > svg').text_content()
    assert p.locator('.looseSheet [aria-label*="right buckle"]').count() == 1
    assert not p.locator('.looseSheet .boxStamp').count()
    until(p, "s.phone.archive.includes('bag-tag')")
    assert 'tag-ring' not in state(p)['phone']['archive']
    p.keyboard.press('r')
    p.wait_for_selector('[data-inspection]', state='detached')
    stow_paper(p)
    p.click('#settings')
    p.click('#putBack')
    until(p, 's.watch.day===3 && s.seated')
    get_up(p)
    open_bin(p)
    assert '0 / 3' in p.inner_text('.collectionPanel h2')
    assert p.locator('.binBay').count()
    assert 'Luggage' in p.get_attribute('.slotStamps', 'aria-label')
    assert 'Many openings' in p.inner_text('.collectionPanel')
    p.click('[data-check-post]')
    p.wait_for_selector('[data-postmarks][data-aligned]')
    p.click('[data-fold]')
    assert not errors, errors
    print('Held, expressed, compared, claimed and checked a third morning.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
              neural:true, issued:true, claim:{stage:'sent',mark:'fish'}, railway:3,
              food:{alenka:2,buratino:3,pogoda:1}, notes:{devices:['pogoda']},
              dialParts:['kondensator']})""")
            run = night_first if '--night' in sys.argv or '--copy' in sys.argv else exercise
            run(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
