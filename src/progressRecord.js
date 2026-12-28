// A whole progress record cannot be merged like separate documents. Check
// what this walk opened before replacing it with a snapshot of its own.
export function progressRecord(key, storage) {
  let expected = null, changed = false
  function read() {
    expected = storage().getItem(key) ?? null
    changed = false
    return expected
  }
  return {
    read() {
      // A brief failure while opening a saved game needn't start it over.
      try { return read() } catch { return read() }
    },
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
