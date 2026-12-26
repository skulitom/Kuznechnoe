// A button or a field shakes its head: this does not work just now.
const lasts = 450
const over = new WeakMap()
export function nudge(node) {
  if (!node?.classList) return
  clearTimeout(over.get(node))
  node.classList.remove('nudged')
  // Asking for its size begins the movement anew.
  void node.offsetWidth
  node.classList.add('nudged')
  over.set(node, setTimeout(() => node.classList.remove('nudged'), lasts))
}
