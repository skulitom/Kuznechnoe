import { standing } from './walkView.js'

// The camera is shared with the walker and renderer. Only the page needs to
// know what is open over it, or where to return when a view is dismissed.
export function viewState(s, saved) {
  let stood = null
  const walkSpot = () => stood || saved()
  const views = {
    selected: null,
    marked: null,
    spot: null,
    pickError: null,
    overWalk: false,
    walkSpot,
    // Capture the floor and the ordinary lens before the player is reset.
    remember(player) {
      if (s.mode === 'walk') stood = standing(s, player)
    },
    // A reload resumes an active walk, including the map over it. Looking at
    // the town from above still keeps Resume available within this visit.
    checkpoint(player) {
      return s.mode === 'walk' ? standing(s, player) : views.overWalk && stood
    },
    enter(mode) {
      if (mode !== 'map') views.overWalk = false
      if (mode === 'walk') stood = null
      s.mode = mode
    },
    pick(where) {
      views.selected = null
      views.spot = where?.error ? null : where
      views.pickError = where?.error
      s.picking = true
    },
    clear(keepWalk = false) {
      views.selected = views.marked = views.spot = views.pickError = null
      s.picking = false
      s.target = s.orbitFov = null
      views.overWalk = keepWalk && (s.mode === 'walk' || views.overWalk)
      if (!keepWalk) {
        s.binoculars = null
        s.flashlight = false
      }
    },
    // Both M and the controller's View button toggle the map. A pending pin
    // only becomes a destination on an explicit Walk command.
    mapButton() {
      return s.mode === 'map' && !s.picking && walkSpot() ? 'walk' : 'map'
    },
    canResume(route) {
      return !route && !views.spot && !s.picking && s.mode !== 'photo' && s.mode !== 'walk' && !!walkSpot()
    },
  }
  return views
}
