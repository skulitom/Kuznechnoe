// Which build of the page this is: the name of its published script. The
// development server and the single-file edition have none.
const named = /\bindex-([\w-]{6,})\.js/
export const page = named.exec(import.meta.url)?.[1] ?? ''
export async function newestPage() {
  try {
    const answer = await fetch(location.pathname, { cache: 'no-store' })
    return named.exec(await answer.text())?.[1] ?? ''
  } catch { return '' }
}
// A new version of the page takes the old scripts away, also those that this page only runs on
// demand. The page fetches them at the start, but Safari 16 lets go of them after ten minutes, and
// Firefox 114 does not fetch them, though it says it can. What has run stays in every browser, so
// run them once the walk has begun. PeerJS has to wait, because it probes WebRTC when it runs, but
// its script hardly ever changes.
export const holdScripts = () => Promise.allSettled([import('./oldGames.js'), import('./walkPeer.js'), import('./tapeTunes.js'), import('./previewWorker.js?worker&inline')])
