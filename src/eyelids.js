import './eyelids.css'

// How long it takes to fall asleep, in seconds. Whoever did not mean it only has to press something.
export const dozing = 3

// The walker's own eyes. They close slowly over the view for a night, and get heavy while friends
// make up their minds about one, see dawn.js.
export function eyelids(parent, later = setTimeout, clock = () => performance.now()) {
  const lids = document.createElement('div')
  lids.id = 'eyelids'
  lids.setAttribute('aria-hidden', 'true')
  lids.innerHTML = '<i></i><i></i>'
  parent.append(lids)
  let level = 0, doing = null, turn = 0, woken = -Infinity
  function to(shut, seconds) {
    level = shut
    parent.style.setProperty('--lids', seconds + 's')
    lids.style.setProperty('--shut', shut)
    parent.classList.toggle('asleep', shut === 1)
  }
  // What was begun after this does not go on any more.
  const after = (seconds, run) => {
    const mine = ++turn
    later(() => mine === turn && run(), 1000 * seconds)
  }
  return {
    get dozing() { return doing === 'doze' },
    get shut() { return level },
    // Falls asleep, and `then` goes on with the eyes shut.
    doze(then) {
      // The press that woke them up is not another wish to sleep.
      if (doing || clock() - woken < 400) return
      doing = 'doze'
      to(1, dozing)
      after(dozing, () => {
        doing = null
        then()
      })
    },
    wake() {
      if (doing !== 'doze') return
      doing = null
      turn++
      woken = clock()
      to(0, .3)
    },
    // The first thing of a visit that begins in bed.
    open(ready = false) {
      // On a cold start the loading screen covers the change of view.
      if (ready) return to(0, 0)
      doing = 'night'
      to(1, 0)
      after(1, () => {
        doing = null
        to(0, 2.4)
      })
    },
    // The night: `dark` runs while nothing can be seen.
    night(dark) {
      const closing = level === 1 ? .2 : .9
      doing = 'night'
      to(1, closing)
      after(closing, () => {
        dark()
        after(1.1, () => {
          doing = null
          to(0, 2)
        })
      })
    },
    // Called in every frame, with how far they are to droop.
    heavy(droop) {
      if (!doing && level !== droop) to(droop, .8)
    },
  }
}
