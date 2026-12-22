"""Keep the physical mouse out of the browser tests."""


def ignore_real_mouse(page):
    # Raw pointer lock reads the physical mouse even in headless Chrome, so
    # anyone using this computer would turn the camera. Refuse it, and the
    # game falls back to normal lock, which only sees Playwright's mouse.
    page.add_init_script(
        """const lock=Element.prototype.requestPointerLock
    Element.prototype.requestPointerLock=function(options){
      if(options?.unadjustedMovement)return Promise.reject(new DOMException('No raw input in tests','NotSupportedError'))
      return lock.call(this,options)}"""
    )
