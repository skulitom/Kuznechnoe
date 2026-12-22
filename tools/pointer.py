"""Keep browser tests away from the real mouse and keyboard."""


def ignore_real_mouse(page):
    # Even headless Chrome asks Windows for a real pointer lock. That traps
    # the cursor of whoever is using this computer inside a hidden window,
    # and their movements turn the camera. Stand in for the lock instead.
    # Playwright's own mouse still reports movement, and while the lock is
    # held only the locked element can be hit, as in the real thing.
    # Fullscreen keyboard lock hooks real keys in a similar way.
    page.add_init_script(
        """(() => {
    let held = null
    const sheet = new CSSStyleSheet()
    sheet.replaceSync('body *{pointer-events:none!important}[data-held]{pointer-events:auto!important}')
    const hold = element => setTimeout(() => {
      if (held === element) return
      held?.removeAttribute('data-held')
      held = element
      held?.setAttribute('data-held', '')
      document.adoptedStyleSheets = [...document.adoptedStyleSheets.filter(s => s !== sheet), ...(held ? [sheet] : [])]
      document.dispatchEvent(new Event('pointerlockchange'))
    })
    Element.prototype.requestPointerLock = async function () {
      if (!navigator.userActivation.hasBeenActive) {
        document.dispatchEvent(new Event('pointerlockerror'))
        throw new DOMException('Pointer lock needs a click or key press', 'NotAllowedError')
      }
      hold(this)
    }
    Document.prototype.exitPointerLock = () => hold(null)
    Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => held })
    if (navigator.keyboard) {
      navigator.keyboard.lock = async () => {}
      navigator.keyboard.unlock = () => {}
    }
  })()"""
    )
