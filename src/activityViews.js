import { heldItem } from './pocket.js'
import { carbonArrivalView } from './carbonArrival.js'
import { anomalyView } from './anomalyView.js'
import { splinterView } from './splinterView.js'
import { freightArrivalView } from './freightArrival.js'
import { binReplyView } from './binReply.js'
import { binCircuitView } from './binCircuit.js'
import { foldRoomView, chairView, arrivalView } from './foldRoom.js'
import { hatchView } from './thermalHatches.js'
import { strandShots } from './strandPlay.js'
import { strandKind } from './strandTools.js'
import { strandView, strandMuzzle } from './strandModel.js'
import { staffView } from './surveyStaff.js'
import { sightMarks } from './sightMarks.js'
import { quarryWorks } from './quarryWorks.js'
import { teaLiftView } from './teaLiftView.js'
import { coachGlassView } from './coachGlassView.js'
import { pressSidingView } from './pressSidingView.js'
import { graniteTrail } from './graniteTrail.js'
import { loadHatchView } from './loadHatchView.js'
import { surveyBoxView } from './surveyBox.js'
import { shiftReaderView } from './shiftReaderModel.js'
import { calendarView } from './wallCalendar.js'
import { threadLineView } from './threadLine.js'
import { tokenView } from './mineToken.js'
import { dutyCableView } from './dutyCable.js'
import { localCloud } from './localCloud.js'
import { railwayClues } from './railwayClues.js'
import { samovarView } from './samovarView.js'
import { luggageTagView } from './luggageTag.js'
import { strandMarkers } from './strandMarkers.js'
import { grandmaView } from './grandmaView.js'
import { pickerView } from './pickerView.js'
import { notesView } from './notes.js'
import { observerView } from './observerView.js'
import { postersView } from './posterView.js'
import { tishkaTrail } from './tishkaTrail.js'
import { lostView } from './lostModel.js'
import { roubleView } from './roubleView.js'
import { tapeView } from './tapeView.js'
import { heavyView } from './heavyView.js'
import { beaconView } from './beacons.js'
import { graspView } from './gripView.js'
import { washView } from './washHands.js'

// Only the story has the mushroom picker and the folding room. Leave their
// meshes out of other visits.
function storyViews(scene, camera, reduced, prepare, floor, picker, calm, snowDepth) {
  const showStaffs = staffView(scene, floor, prepare)
  const showSight = sightMarks(floor)
  const showWorks = quarryWorks(scene, floor, reduced, prepare)
  const showLift = teaLiftView(scene, reduced)
  const showCoach = coachGlassView(scene, reduced)
  const showSiding = pressSidingView(scene, reduced)
  const showTrail = graniteTrail(scene, floor, snowDepth)
  const showHatch = loadHatchView(scene, reduced)
  const showSurvey = surveyBoxView(scene, floor, prepare, reduced)
  const showShift = shiftReaderView(scene, floor, prepare, reduced)
  const showBox = freightArrivalView(scene, reduced)
  const showCarbon = carbonArrivalView(scene, camera, reduced)
  const showSplinter = splinterView(scene, reduced || calm)
  const showAnomalies = anomalyView(scene, reduced || calm)
  const showReply = binReplyView(scene, reduced)
  const showCircuits = binCircuitView(scene, reduced)
  const showToken = tokenView(scene, reduced)
  const showDutyCable = dutyCableView(scene, floor)
  const showCloud = localCloud(scene, reduced)
  const showRailway = railwayClues(scene)
  const showSamovar = samovarView(scene, reduced)
  const showLuggage = luggageTagView(scene)
  const showCalendar = calendarView(scene, reduced)
  const showObserver = observerView(scene)
  const showThread = threadLineView(scene, floor, reduced)
  const showRoom = foldRoomView(scene, reduced, prepare)
  const showHatches = hatchView(scene, reduced)
  const showChairs = chairView(scene, reduced)
  const showArrival = arrivalView(scene, floor, reduced, prepare)
  const showSites = strandMarkers(scene, floor, prepare, reduced)
  const showCasts = strandView(scene, reduced)
  const showPicker = pickerView(scene, floor, prepare)
  return (state, time, others, slot, player, onReading) => {
    showPicker(state, picker.pose)
    showRoom(state, time)
    showHatches(state, time)
    showSurvey(state, time)
    showStaffs(state)
    showWorks(state, time)
    showLift(state, time)
    showCoach(state, time)
    showHatch(state, time)
    showSiding(state, time)
    showTrail(state)
    showShift(state, time)
    showReply(state)
    showCircuits(state, time, camera.position.y)
    showBox(state, time)
    showCarbon(state, time)
    showSplinter(state, slot, player)
    showAnomalies(state, player)
    showToken(state, time)
    showDutyCable(state)
    showCloud(state, time)
    showRailway(state, camera.position.y)
    showSamovar(state, time)
    showLuggage(state, camera.position.y)
    showCalendar(state)
    showObserver(state)
    showThread(state, time)
    showArrival(state, time)
    showSight(state, camera, others, onReading)
    showSites(state, time, camera.position.y)
    const muzzle = state.cast && strandMuzzle(camera, strandKind(state.food))
    const shots = strandShots(state, others, camera.position, muzzle)
    showCasts(shots, time)
    showChairs(state.foldOn ? shots : [], time)
  }
}

export function activityViews({ scene, camera, reduced, calm, prepare, floor, picker, stuckCar, climate, snowDepth }) {
  const showStory = picker && storyViews(scene, camera, reduced, prepare, floor, picker, calm, snowDepth)
  const showGrandma = picker && grandmaView(scene, reduced, prepare)
  const showNotes = notesView(scene, reduced)
  const showPosters = postersView(scene, reduced)
  const showTrail = tishkaTrail(scene)
  const showLost = lostView(scene, reduced)
  const showBanknotes = roubleView(scene, reduced, camera)
  const showTapes = tapeView(scene)
  const showHeavy = heavyView(scene, floor, stuckCar)
  const showGrasp = graspView(scene)
  const showBeacons = beaconView(scene, climate)
  let showWash

  function update(state, time, { slot, others = [], heavy, snowmen, sledding, finds, banknotes, hearth, player, onReading }) {
    const walking = state.mode === 'walk', eye = walking ? camera.position : null
    showNotes(state)
    showGrandma?.(state, camera)
    showStory?.(state, time, others, slot, player, onReading)
    showPosters(state)
    showTrail(state, walking)
    if (state.heavy) showHeavy(state.heavy, time, eye, state.ladder)
    if (state.rub) showWash ??= washView(scene)
    showWash?.(walking && !state.target ? state.rub : null, camera, slot, state)
    showGrasp(walking && (heavy?.hands(state) || snowmen?.hands(state) || !heldItem(state) && sledding?.hands()), camera, slot, state)
    showBeacons(others, hearth?.around(), eye, time, reduced)
    if (finds) showLost(finds.spots, eye, finds.gone, time)
    showBanknotes(banknotes, eye, time, state, player)
    if (state.deck) showTapes(state, eye, time)
  }
  return Object.assign(update, {
    preparePosters: showPosters.prepare, prepareNotes: showNotes.prepare,
    prepareFinds: showLost.prepare, prepareDeck: showTapes.prepare, prepareGrandma: showGrandma?.prepare,
  })
}
