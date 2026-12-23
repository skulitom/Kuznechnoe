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
