// GitHub Pages dates every file anew with each publication, so a browser would fetch
// every picture and the whole terrain again, though hardly any of them have changed.
// Keep them in a store of our own as well, under a mark made from their contents.
//
// The build puts this function into the head of the page, along with the marks, so that it
// begins before the script is here. It must not use anything from outside.
export function downloads(marks, first, scripts, { caches, fetch, crypto, location } = globalThis) {
  const early = {}, used = new Set()
  const key = path => new URL(path + '?' + marks[path], location.href.split(/[?#]/)[0]).href
  // A private window may have no store, or refuse to open it.
  const store = Promise.resolve().then(() => caches.open('kuznechnoe')).catch(() => null)
  function get(url, options) {
    const path = url.replace(/^\.\//, ''), begun = early[path]
    if (begun) {
      delete early[path]
      return begun
    }
    if (!marks[path]) return fetch(url, options)
    used.add(path)
    return store.then(kept => kept?.match(key(path))).catch(() => null).then(found => found || fetch(url, options))
  }
  // Call this once the walk has begun. It takes the files from the browser's own cache,
  // where they are from a moment ago, and never asks for one again.
  async function keep(pause = () => new Promise(resolve => setTimeout(resolve, 100))) {
    const kept = await store
    if (!kept) return
    const current = new Set(Object.keys(marks).map(key)), there = new Set()
    for (const { url } of await kept.keys()) {
      if (current.has(url)) there.add(url)
      else await kept.delete(url)
    }
    for (const path of used) {
      if (there.has(key(path))) continue
      await pause()
      try {
        const file = await fetch('./' + path, { cache: 'only-if-cached', mode: 'same-origin' })
        if (!file.ok) continue
        const bytes = await file.arrayBuffer(), sum = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
        // Shortly after a publication the browser can still hold the file from before.
        if (btoa(String.fromCharCode(...sum.subarray(0, 9))) !== marks[path]) continue
        await kept.put(key(path), new Response(bytes, { headers: { 'Content-Type': file.headers.get('Content-Type') ?? '' } }))
      } catch {
        // It is no longer in the cache, or there is no room.
      }
    }
  }
  for (const path of first) {
    const file = get(path)
    file.catch(() => {})
    early[path] = file
  }
  // The workers find their scripts in the browser's own cache. They have nothing to do
  // before the land is there, so ask for these after it: a slow line takes one by one.
  Promise.allSettled(Object.values(early)).then(() => {
    for (const path of scripts) fetch('./' + path).then(file => file.blob()).catch(() => {})
  })
  return { get, keep }
}
