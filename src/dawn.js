// A new morning puts the whole town back as it was. On a walk with friends everybody who is there
// has to agree. The host asks around, counts the answers and says when it comes. One friend who
// would rather not, or who does not answer, is enough to leave everything as it is.
//
// `present` are the numbers of the friends who are looking at their page, and `leads` says whether
// this page answers for the town: alone, or as the host. `ask` sends a word to the host and `tell` one to
// all friends. `told` hears how a question ended, and `begin` brings the morning.
export const patience = 30

export function dawnVote({ self, present, leads, ask, tell, told = () => {}, begin }) {
  // Who asked, whose answer is still missing, and whether mine is.
  let open = null
  const mine = () => open?.by === self()
  function end(how, who) {
    if (!open) return
    const asked = mine()
    open = null
    told(how, who, asked)
  }
  function morning() {
    open = null
    tell('now')
    begin()
  }
  function settle() {
    if (open && !open.waiting.size) morning()
  }
  function start(by) {
    open = { by, left: patience, answered: by === self(), waiting: new Set([self(), ...present()].filter(n => n !== by)) }
    if (open.waiting.size) tell('ask ' + by)
    settle()
  }
  function refuse(by) {
    // Whoever asked has thought better of it.
    if (by === open.by) {
      tell('off ' + by)
      return end('off', by)
    }
    tell('no ' + by)
    end('no', by)
  }
  // What somebody on the walk says to the host, who may be that somebody.
  function said(word, by) {
    if (word === 'no') return void (open && refuse(by))
    if (!open) return void (word === 'ask' && start(by))
    // Asking for the same thing at the same moment is a yes as well.
    if (by === self()) open.answered = true
    open.waiting.delete(by)
    settle()
  }
  return {
    // Someone here would like a new morning. False if the host cannot be reached.
    propose() {
      if (open && open.answered) return true
      if (leads()) said('ask', self())
      else {
        const before = open
        open = { by: open?.by ?? self(), left: patience + 5, answered: true }
        if (!ask('ask')) {
          open = before
          return false
        }
      }
      return true
    },
    answer(yes) {
      if (!open) return
      const word = yes ? 'yes' : 'no'
      if (leads()) return said(word, self())
      const question = open
      question.answered = true
      if (!ask(word)) question.answered = false
    },
    // A word from a friend, for whoever leads, or from the host.
    heard(word, by) {
      if (leads()) return said(word, by)
      if (word === 'now') {
        open = null
        begin()
      } else if (word === 'ask') open = { by, left: patience + 5, answered: by === self() }
      else end(word, by)
    },
    step(dt) {
      if (!open) return
      open.left -= dt
      if (!leads()) return void (open.left <= 0 && end('late'))
      // A question that began on somebody else's walk.
      if (!open.waiting) return void (open = null)
      const here = present()
      for (const n of open.waiting) if (n !== self() && !here.includes(n)) open.waiting.delete(n)
      if (!mine() && !here.includes(open.by)) refuse(open.by)
      else if (open.left <= 0) {
        const [who] = open.waiting
        tell('late ' + who)
        end('late', who)
      } else settle()
    },
    // The walk is over, or somebody else leads it.
    forget() { open = null },
    // What there is to answer or to wait for.
    get question() { return open && { by: open.by, mine: mine(), answered: open.answered } },
  }
}
