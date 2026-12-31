// Standalone copies may lose local storage on refresh. Keep their fallback
// in this tab only, separate from the website's shared records.
export function offlineTab(browser = globalThis) {
  try {
    if (browser.location?.protocol === 'file:') return browser.sessionStorage
  } catch {
    // Some browser profiles disable both storage APIs.
  }
}

// A whole progress record cannot be merged like separate documents. Check
// what this walk opened before replacing it with a snapshot of its own.
export function progressRecord(key, storage) {
  let expected = null, changed = false
  function read(resuming) {
    const current = storage().getItem(key) ?? null
    // A refresh can restore a different snapshot from this tab. Only
    // replace a nonempty record if it matches the one we actually resumed.
    expected = current === null ? null : resuming ?? current
    changed = false
    return current
  }
  return {
    read(resuming) {
      // A brief failure while opening a saved game needn't start it over.
      expected = null
      try { return read(resuming) } catch { return read(resuming) }
    },
    get baseline() { return expected },
    get changed() { return changed },
    write(value) {
      try {
        const store = storage()
        const current = store.getItem(key) ?? null
        // A failed initial read leaves the expected value empty. Never
        // replace an unseen save when storage becomes available again.
        changed = current !== expected && current !== value
        if (changed) return false
        store.setItem(key, value)
        expected = value
        // Some stores accept a write without changing their contents.
        // Only keep the old baseline if we can still see that exact value.
        try {
          if ((store.getItem(key) ?? null) === current) expected = current
        } catch { /* The write itself succeeded. */ }
        return true
      } catch {
        return false
      }
    },
  }
}
