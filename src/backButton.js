// The browser's Back button steps out of whatever is open, one thing at a
// time: a window, then a place card or a walk, and only then the page itself.
// Each thing that opens gets an entry in the tab's history. Closing it by hand
// leaves the entry for the next thing to use, and Back passes over a spare one.
export function backButton({ open, close, browser = window, signal }) {
  const { history, location } = browser
  const entry = () => history.state?.depth || 0
  // What a link opened has no entry of its own. There is nothing behind it but
  // the page you came from.
  let linked, now, hash, moving = false
  const steps = () => open() - linked
  function arrive() {
    now = entry()
    linked = Math.max(0, open() - now)
    hash = location.hash
    moving = false
  }
  function sync() {
    if (moving) return
    hash = location.hash
    linked = Math.min(linked, open())
    try {
      while (now < steps()) history.pushState({ ...history.state, depth: ++now }, '')
    } catch {
      // Some browsers limit how often a page may do this. Try again next time.
      now = entry()
    }
  }
  browser.addEventListener('popstate', () => {
    // A new #walk or #view address opens its own place first.
    moving = location.hash !== hash
    if (moving) return
    // Something that opened since the last frame has no entry yet. It is the
    // first to close, and what lies under it keeps its own.
    const fresh = Math.max(0, steps() - now), before = now
    now = entry()
    if (now >= before) return
    const kept = now + fresh
    if (steps() <= now) return history.go(steps() - now - 1)
    for (let left = open(); steps() > kept; left = open()) {
      close()
      if (open() >= left) break
    }
  }, { signal })
  browser.addEventListener('hashchange', arrive, { signal })
  arrive()
  return { sync }
}
