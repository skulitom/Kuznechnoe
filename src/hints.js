// Tips are for people who have not needed them yet. Count how often each one
// has been shown or followed in this browser, then keep quiet.
const key = 'kuznechnoe.hints.v1'
let counts = {}
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) counts = saved
} catch {
  /* Storage may be blocked or hold something else. Start with every tip. */
}

export const learned = (id, times = 1) => counts[id] >= times

export function learn(id) {
  counts[id] = (Number(counts[id]) || 0) + 1
  try {
    localStorage.setItem(key, JSON.stringify(counts))
  } catch {
    /* Remember for this visit. */
  }
}
