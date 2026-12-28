"""Delete an open note, reuse the desk for drawing and undo across a save."""
from playwright.sync_api import sync_playwright

from story_crew import story_crew
from test_home_print import desk


def exercise(p):
    desk(p)
    icons = p.locator('.pcIcons .pcTile')
    files = p.locator('.pcGrid .pcTile')
    yes = p.locator('.pcAnswers button').first

    def name(text):
        field = p.locator('.pcWindow.front input')
        field.fill(text)
        field.press('Enter')

    icons.filter(has_text='Notepad').dblclick()
    note = p.locator('.pcWindow textarea')
    note.fill('Walk to the lake')
    note.press('Control+s')
    name('Route')
    icons.filter(has_text='My Documents').press('Enter')
    files.filter(has_text='Route').press('Delete')
    yes.click()
    icons.filter(has_text='Recycle Bin').press('Enter')
    p.locator('.pcAside button').filter(has_text='Empty the bin').click()
    yes.click()
    assert not files.count()

    icons.filter(has_text='Paint').press('Enter')
    canvas = p.locator('.pcEasel canvas')
    close = p.locator('.pcWindow.front .shut')
    canvas.click(position={'x': 45, 'y': 45})
    first = canvas.evaluate('c => c.toDataURL()')
    canvas.click(position={'x': 110, 'y': 80})
    assert canvas.evaluate('c => c.toDataURL()') != first
    # Shortcuts go to the canvas, even with another editor behind it.
    p.keyboard.press('Control+s')
    name('Lake')
    p.keyboard.press('Control+z')
    assert canvas.evaluate('c => c.toDataURL()') == first
    close.click()
    yes.click()
    canvas.wait_for(state='detached')

    # Saving the deleted note must leave the drawing intact.
    note.fill('Go fishing')
    note.press('Control+s')
    p.locator('.pcWindow:has(textarea) .shut').press('Enter')
    icons.filter(has_text='My Documents').press('Enter')
    lake = files.filter(has_text='Lake')
    # Open and hit Save in the same turn, before the PNG can load. A second
    # open checks the file itself, not just the delayed on-screen image.
    lake.evaluate("""tile => {
        tile.click()
        document.querySelector('.pcEasel canvas').dispatchEvent(
            new KeyboardEvent('keydown', { bubbles: true, ctrlKey: true, code: 'KeyS' }))
    }""")
    drawn = "data => document.querySelector('.pcEasel canvas')?.toDataURL() === data"
    p.wait_for_function(drawn, arg=first)
    close.click()
    lake.press('Enter')
    p.wait_for_function(drawn, arg=first)
    canvas.click(position={'x': 70, 'y': 60})
    p.keyboard.press('Control+z')
    close.click()
    assert not yes.count() and not canvas.count()
    files.filter(has_text='Route').press('Enter')
    assert note.input_value() == 'Go fishing'
    print('Kept the drawing, saved an undo, reverted cleanly and recovered an open note.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        with story_crew(pw, {}) as pages:
            exercise(pages[0])
