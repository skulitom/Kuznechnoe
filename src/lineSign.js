// What stands on the line over the view: a few words, or a sign. A sign is made of pictures, with a
// number at most. Its words are only for those who have the page read out to them.
export const sign = (shapes, words, { count = '', badge = '' } = {}) => ({ shapes, words, count, badge })

export function putLine(line, what, icon, t = text => text) {
  const shown = !!what?.shapes
  line.classList.remove('alone')
  line.classList.toggle('sign', shown)
  line.hidden = !what
  if (!shown) return void (line.textContent = what ? t(what) : '')
  line.innerHTML = what.badge + what.shapes.map(shape => icon(shape, 22)).join('') + '<b aria-hidden="true"></b><span class="spoken"></span>'
  line.querySelector('b').textContent = what.count
  line.querySelector('.spoken').textContent = what.words
}
// All of it, so that two signs can be told apart, and only the words that can be seen.
export const lineText = line => line.hidden ? '' : line.textContent
export const lineWords = line => line.hidden || line.classList.contains('sign') ? null : line.textContent
