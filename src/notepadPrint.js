import { image, make } from './desktopIcons.js'
import { printFace, printPages } from './homePrint.js'
import { tr } from './language.js'

// A single sheet from the in-game computer. No system print dialog,
// browser printing, external files or change to the document on disk.
export function printWindow(os, name, paper) {
  const selection = paper.value.slice(paper.selectionStart, paper.selectionEnd)
  const pages = printPages(selection || paper.value)
  const title = tr('Печать', 'Print')
  const w = os.open({ id: 'print', name: title, icon: 'printer', width: 445, height: 362, fixed: true })
  const preview = make('div', 'pcProof'), side = make('div', 'pcPrintOptions')
  const device = make('b', 'pcPrinter')
  device.append(image('printer', 32), make('span', '', tr('Домашний принтер', 'Home printer')))
  const bar = make('div', 'pcPages'), index = make('input'), total = make('span', '', '/ ' + pages.length)
  index.type = 'number'
  index.min = 1
  index.max = pages.length
  index.setAttribute('aria-label', tr('Страница', 'Page'))
  const before = make('button', 'pcButton', '‹'), after = make('button', 'pcButton', '›')
  before.setAttribute('aria-label', tr('Назад', 'Previous page'))
  after.setAttribute('aria-label', tr('Дальше', 'Next page'))
  bar.append(before, index, total, after)
  const note = make('div', 'pcPrintStatus')
  note.setAttribute('role', 'status')
  const issue = make('button', 'pcButton', title), cancel = make('button', 'pcButton', tr('Отмена', 'Cancel'))
  const actions = make('div', 'pcPrintActions')
  actions.append(issue, cancel)
  let page = 1
  const sheet = () => ({ name, date: os.dateStamp(), page, lines: pages[page - 1] })
  function show(value) {
    page = Math.min(pages.length, Math.max(1, Math.floor(value) || 1))
    before.disabled = page === 1
    after.disabled = page === pages.length
    index.value = page
    preview.innerHTML = printFace(sheet(), true)
    note.textContent = selection ? tr('Выделенный текст', 'Selection') : tr('Один лист', 'Single sheet')
  }
  index.onchange = () => show(index.valueAsNumber)
  before.onclick = () => show(page - 1)
  after.onclick = () => show(page + 1)
  cancel.onclick = () => w.close()
  issue.onclick = () => {
    const error = os.printPage(sheet())
    if (!error) return w.close()
    note.textContent = error === 'busy' ? tr('Заберите лист из лотка.', 'Take the page from the tray.')
      : error === 'offline' ? tr('Принтер отключён.', 'Printer offline.')
      : tr('Нет места для печати.', 'No space for this page.')
  }
  w.body.classList.add('pcPrint')
  side.append(device, bar, note, actions)
  w.body.replaceChildren(preview, side)
  w.frame.onkeydown = e => {
    if ((e.metaKey || e.ctrlKey) && e.code === 'KeyP') e.preventDefault()
    if (e.key === 'Enter' && e.target === index) {
      e.preventDefault()
      show(index.valueAsNumber)
      issue.focus()
    }
  }
  show(1)
  issue.focus()
}
