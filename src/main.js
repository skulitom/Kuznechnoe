import './hypot.js'
import '@fontsource-variable/onest'
import './style.css'
import './mainMenu.css'
import './partyInvite.css'
import { mainMenu, showTitle } from './mainMenu.js'
import { rememberPlayed, watchStoryRemoval } from './menuSaves.js'
import './quickShapes.js'
import { badges, sealed } from './badges.js'
import { album, heldItem, pocket, slotKey, slotKeys } from './pocket.js'
import { craftStep, lensLimit } from './craftPlan.js'
import { handHistory, quickItems, titleOf } from './items.js'
import { stackPress, stepAlong } from './stackInput.js'
import { quickPicker } from './quickPicker.js'
import { walkChoices } from './walkChoices.js'
import { homeLabel, sinkOffer, stoveOffer, teaOffer } from './homeActions.js'
import { changeWear, collectRockets, fits, fitsDecoration, fitsSkewer, headReserved, lostPlay, tryOnLayer, tryOnPair } from './lostPlan.js'
import { restingGrip } from './restingGrip.js'
import { palPlay } from './pals.js'
import { handoffPlay } from './handoff.js'
import { helpUp } from './helpUp.js'
import { belayPlay } from './belay.js'
import { movables, sizeOf } from './solid.js'
import { heavyPlay } from './heavy.js'
import { angelPlay } from './angels.js'
import { leaveRussula } from './grandmaBasket.js'
import { grandmaPlay } from './grandmaPlay.js'
import { summitPlay } from './summits.js'
import { mapperPlay } from './mapperPlay.js'
import { canSet, dialId, sockets } from './dialPlan.js'
import { aidTogether } from './aidTogether.js'
import { benchOffer, fitAt, fitLabels, workbench } from './retrofit.js'
import { firstAid } from './firstAid.js'
import { fieldLabel, fieldOffer } from './fieldActions.js'
import { aidSign } from './aidView.js'
import { layerNames, layerNotes, linedName, shoeOffer, shoeNames, shoeNotes, shoeRack } from './shoes.js'
import { hatNames, hatNotes, isHat, wornHat } from './hats.js'
import { inPocket, isApparel, isLooseWear, starterTools } from './apparel.js'
import { receiverMeter } from './receiverSignal.js'
import { garmentOffer } from './garmentRack.js'
import { money } from './money.js'
import { roublePlay } from './roublePlan.js'
import { garments } from './garments.js'
import { resistance } from './resistance.js'
import { hatchClimate, hatchTarget } from './thermalHatches.js'
import { strandKind } from './strandTools.js'
import { strandPlay } from './strandPlay.js'
import { dialMenu } from './dialMenu.js'
import { mapperId } from './mapperPlan.js'
import { foldTool, mapEquipped, returnLanding, returnObstacle, returnStop, summitStops } from './returnVisit.js'
import { notebookPage } from './notebookPage.js'
import { collectionFrame, collectionInk } from './collectionRun.js'
import { insertRoll } from './rollPage.js'
import { insertSketch } from './summitSketch.js'
import { discoveryList } from './fieldNotes.js'
import { topOf } from './summitPlan.js'
import { looseRock } from './looseRock.js'
import { climbPlay, tired } from './climbPlay.js'
import { climbLog } from './climbLog.js'
import { snowmanPlay } from './snowmen.js'
import { snowLabel, snowOffer, winterLabel, winterOffer } from './snowActions.js'
import { footing, softGround } from './footing.js'
import { treadOf, wetnessOf } from './tread.js'
import { onRink } from './centralPlan.js'
import { actionPrompt, choices, choose, focusPosition, sameOffer, tappedOffer } from './offers.js'
import { warePosition } from './wares.js'
import { adjustField, gamepad, plugged } from './gamepad.js'
import { WalkKeys, walkControls } from './walkKeys.js'
import { walkKeyboard } from './walkKeyboard.js'
import { wristGlance } from './wristGlance.js'
import './wristGlance.css'
import { canInspect, itemInspector } from './inspectHeld.js'
import './inspectHeld.css'
import { freezeSummary, tune, tuning, tuningRange, tuningSheet, tuningTabs } from './tuning.js'
import { dialoguePanel, dialogueTitle } from './dialoguePanel.js'
import { fishPlay } from './fishing.js'
import { basketball } from './basketball.js'
import { sandcastles } from './sandcastles.js'
import { playgrounds } from './playgrounds.js'
import { openRung } from './monkeyBars.js'
import { rides } from './ridePlan.js'
import { cyclePlay } from './cycling.js'
import { sledPlay } from './sledding.js'
import { ropePlay } from './ropes.js'
import { ropeId } from './ropePlan.js'
import { Rope } from './ropeIcon.js'
import { Disc } from './discIcon.js'
import { discId, isSled, sledId } from './sledPlan.js'
import { Sled } from './sledIcon.js'
import { fish, rodId } from './fishPlan.js'
import { bareIce, byHoles } from './icePlan.js'
import { outings } from './outings.js'
import { feats } from './feats.js'
import { sitting } from './hiders.js'
import { posterOf, sheetHalf } from './posterPlan.js'
import { posterPlay } from './posterPlay.js'
import { cats as streetCats } from './cats.js'
import { signalGrade, signalRange } from './catSignal.js'
import { tishkaTarget } from './tishkaPlan.js'
import { markTrail } from './tishkaPoster.js'
import { trailBit, wholeTrail, canAnswerTishka, canMarkPoster } from './tishkaCase.js'
import { nextTrailLead, trailAction, trailDetail } from './tishkaNotes.js'
import { badgeIcons, makePhone } from './phone.js'
import { previewWalker } from './previewWalker.js'
import { together } from './together.js'
import { crewLobby } from './crewLobby.js'
import { closeInviteQR, networking } from './partyInvite.js'
import { holdScripts } from './pageVersion.js'
import { asset, binary, loadData, photoURL, previewURL } from './assets.js'
import {
  createElement,
  Box,
  Map as MapIcon,
  Footprints,
  Bandage,
  Fish as FishIcon,
  Flashlight,
  PawPrint,
  NotebookTabs,
  Smartphone,
  Backpack,
  Binoculars,
  Coffee,
  Banknote,
  CupSoda,
  Hammer,
  Hand,
  HandHelping,
  Megaphone,
  BottleWine,
  CircuitBoard,
  TrainFront,
  CircleDot,
  Armchair,
  BedSingle,
  BicepsFlexed,
  PersonStanding,
  Shirt,
  Camera,
  Keyboard,
  MessagesSquare,
  Monitor,
  Languages,
  Menu as MenuIcon,
  Copyright,
  Fullscreen,
  Maximize,
  Minimize,
  Sun,
  Cloud,
  CloudRain,
  CloudLightning,
  CloudSnow,
  CloudFog,
  Sunrise,
  Sunset,
  MoonStar,
  TreePine,
  Trees,
  AlarmClock,
  CircleOff,
  Leaf,
  Sprout,
  Snowflake,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  House,
  MapPin,
  MapPinOff,
  LocateFixed,
  Route,
  Play,
  ArrowDownToLine,
  X,
  Mountain,
  NotebookPen,
  Images,
  Link,
  Orbit,
  Scan,
  Apple,
  Cherry,
  Lightbulb,
  ShoppingBasket,
  Grape,
  Flower,
  Flame,
  CassetteTape,
  ShowerHead,
  Droplets,
  Toilet,
  Sofa,
  Tent,
  Castle,
  Square,
  PencilLine,
  FlameKindling,
  Trash2,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  HardHat,
  Phone,
  PhoneOff,
  Rocket,
  Bird,
  Check,
  Bike,
  FerrisWheel,
  ArrowDownRight,
  MoveVertical,
  RockingChair,
  Fish,
  LoaderCircle,
  Sparkles,
  Trophy,
  UsersRound,
  Waves,
  Zap,
  ChevronsUp,
  ScanSearch,
  MountainSnow,
} from 'lucide'
import { handCue } from './nearbySound.js'
import { walkAmbience, indoors } from './ambience.js'
import { quarryEvents } from './quarry.js'
import { thunderstorm } from './thunderstorm.js'
import { powerCut, powered } from './powerCut.js'
import { snowPlay } from './snowPlay.js'
import { groundMemory } from './groundMemory.js'
import { sandPrints } from './sandPrints.js'
import { tapePlay } from './tapePlay.js'
import { tapeLabel, tapeOffer } from './tapeActions.js'
import { waterPlay } from './waterPlay.js'
import { household } from './household.js'
import { kitchenStores, kitchenTarget } from './kitchenStore.js'
import { chairTarget } from './chairPlan.js'
import { drapeTarget } from './drapes.js'
import { furnishings } from './furnishings.js'
import { yardGate } from './yardGate.js'
import { fortPlay } from './fortPlay.js'
import { eyelids } from './eyelids.js'
import { readDeck } from './tapePlan.js'
import { deckId, isTape, tapeNumber } from './tapeList.js'
import { toolOf } from './fitPlan.js'
import { advanceSample, discoveryLog, takeStart } from './crewSave.js'
import { storyClock } from './storyClock.js'
import { skyClock } from './daylight.js'
import { canPrint, printerApproach, printerOrigin, printerTarget, printerTray, tokenTarget } from './mineToken.js'
import { isPaper } from './paperPlan.js'
import { readPaper } from './paperReading.js'
import { printerSheet } from './paperStock.js'
import { hasLight } from './wornTools.js'
import { scalePoint } from './quarryPath.js'
import { matchStep, scaleMarks, spareJaw, syncSpareJaw, worksLabel, worksSheet, worksTarget } from './quarryShift.js'
import './quarryShift.css'
import { openCarbon } from './shiftCarbon.js'
import './shiftCarbon.css'
import { copyPaper, copyTitle, useCopy } from './carbonStop.js'
import './carbonStop.css'
import { sketchTarget } from './readSketch.js'
import { openWriterRadio, writerRadioTarget } from './writerRadio.js'
import './writerRadio.css'
import { wallWords } from './notePlan.js'
import { wallDetail } from './notes.js'
import { chalkReply } from './chalkReply.js'
import { boardBench } from './benchTicket.js'
import { benchFare, clues, knowsRoute, knowsWorkshop, mountQuest, overnight, quarryStage, questBits, questMask } from './questTracker.js'
import './questTracker.css'
import { crew, discarded, discardStory, enterGame, game, games, story } from './gameMode.js'
import { bedside, occupiedBedding, studyWake } from './flatSeats.js'
import { markAt } from './rockShip.js'
import { tapeSpots } from './tapeSpots.js'
import { sprayPaint } from './spray.js'
import { sketchMap } from './sketch.js'
import { finderDial } from './fieldTools.js'
import { canTopUp, refillTea, useFlask } from './flask.js'
import { samovarLabel, samovarPlay } from './samovar.js'
import { tareLabel, tarePlay } from './tare.js'
import { teaLiftLabel, teaLiftPlay } from './teaLift.js'
import { coachLabel, coachPlay } from './coachGlass.js'
import { hatchLabel, hatchPlay, openLoad, ridePrint, trainLabel } from './loadHatch.js'
import { strideLabel, surveyOffer, surveyStride } from './surveyStep.js'
import { directLabel, directLine } from './directLine.js'
import { sidingLabel, sidingPlay } from './pressSiding.js'
import { foldRoom, replyTarget } from './roomReply.js'
import { openReply } from './roomCard.js'
import { pressBlocks } from './pressSidingPlan.js'
import { loadHatch, nearHatch } from './loadHatchPlan.js'
import './loadHatch.css'
import { makeFinder } from './pocketFinder.js'
import { biteDisplay } from './biteDisplay.js'
import './bite.css'
import { laserRange } from './catLaser.js'
import { pointPlay } from './pointing.js'
import { canRest, cans, canTall, isCan, nozzles } from './sprayPlan.js'
import { fireworks, grip as rocketGrip, nearbyThing } from './fireworks.js'
import { gripSound, thick, tossPlay } from './toss.js'
import { openings } from './bins.js'
import { binKey, collectionPanel, collectionStop, nightNotice } from './collection.js'
import { notebookInsert } from './routeSlip.js'
import './routeSlip.css'
import './collection.css'
import { boardFreight, collectParcel, freightPaper, freightStop } from './freightRide.js'
import './freightLabel.css'
import './postmarkDesk.css'
import { openPostmarks } from './postmarkDesk.js'
import { copyCall, mailCall } from './mailNotice.js'
import { openClaim, claimLabel, claimOffer, claimUseLabel, lidOffer, sheetLabel } from './claimDesk.js'
import { binLabel, binOffer } from './binActions.js'
import { lidPaper } from './claimPaper.js'
import './claimDesk.css'
import { railwayTarget, railwayLabel, openRailway } from './railwayLead.js'
import './railwayLead.css'
import { calendarTarget } from './wallCalendar.js'
import { hallClothesTarget } from './homeClothes.js'
import { carbonTarget, carbonLanding } from './carbonDoor.js'
import { carbonAction, carbonLabel, carbonObstacle, deskBeam, litCarbon } from './carbonLight.js'
import { townRoutine } from './townRoutine.js'
import { anomalyTarget } from './anomalyPlan.js'
import { openLoop, traceLabel } from './loopDesk.js'
import './loopDesk.css'
import { threadTarget } from './threadLine.js'
import { clockInLids, knockBeats, tickLids } from './binReply.js'
import { shiftAt, shiftTarget } from './shiftReader.js'
import { withstands } from './glassPlan.js'
import { newOpenings } from './litterPlan.js'
import { campfirePlay } from './campfire.js'
import { fireLabel, fireOffer } from './fireActions.js'
import { along, askFor } from './tossPlan.js'
import { drawnGround } from './surfaces.js'
import { drawnRooms } from './rooms.js'
import { crackerPlay } from './crackers.js'
import { foragePlay, foragePosition } from './forage.js'
import { likesOf } from './animalPlan.js'
import { animalLabel, animalOffer, catOffer } from './animalActions.js'
import { palLabel, palOffer } from './palActions.js'
import { foodPlay } from './foodPlay.js'
import { toyPlay } from './toyPlay.js'
import { popperPlay } from './popperPlay.js'
import { popperId, popperPack } from './popperPlan.js'
import { tuesday } from './partField.js'
import { isRare, rareIds, rareSpots } from './rarePlan.js'
import { cookPlay } from './cooking.js'
import { breakfastDishes, kitchenCarton, mealPrompt } from './teaPlan.js'
import { teaPlay } from './teaPlay.js'
import { food, foodCount, fromFire, isFood, isRest, keeps, roomFor } from './foodPlan.js'
import { partForecast } from './partForecast.js'
import { isPart } from './partPlan.js'
import { dryBurs, finds as wildItems, handful, isFind, mouthful } from './foragePlan.js'
import { pickerBlocks } from './pickerPlan.js'
import { instrumentLabel, instrumentTarget, readInstrument } from './instrumentPaper.js'
import './instrumentPaper.css'
import { Mushroom } from './mushroomIcon.js'
import { dandelionPlay } from './dandelion.js'
import { layTime, remedyPlay } from './remedy.js'
import { wildlife } from './wildlife.js'
import { itemReactions } from './disturbance.js'
import { pigeonInView, seedPlay } from './seedPlay.js'
import { seedId } from './feedPlan.js'
import { Plantain } from './plantainIcon.js'
import { Snowballs } from './snowmanIcon.js'
import { barPose, gesturePicture, thumbAction } from './walkPictures.js'
import { walkPrompt, freightPrompt } from './walkPrompt.js'
import { itemPicture } from './craftMaterials.js'
import { lineText, lineWords, putLine, sign } from './lineSign.js'
import { nudge } from './nudge.js'
import { staffClothes } from './staffPlan.js'
import { crackerKinds, isCracker } from './crackerPlan.js'
import { seasons, skies, periods, events, dawnConditions, loadPreferences, readPreference, savePreference } from './conditions.js'
import { readWalkLink, shareWalk, walkCoordinates } from './walkLink.js'
import { eastMap, eastGrade } from './eastRidge.js'
import { gradeSquare, treeVisit } from './plazas.js'
import { gradeStadium, onStadium } from './stadiumPlan.js'
import { aboard } from './stationPlan.js'
import { nearDiagram, readDiagram } from './railDiagram.js'
import { inStudy, nearTV } from './television.js'
import { nearComputer } from './computer.js'
import { desktop } from './desktop.js'
import { friendScreen } from './friendScreen.js'
import { atComputer } from './screenPlan.js'
import { powerAction, usePowerDoor } from './substationPlan.js'
import { inShop, doorAction, useDoor } from './marketPlan.js'
import { inStairs, stairDoor, apartmentDoor, flatRoom } from './stairPlan.js'
import { windowAction } from './casements.js'
import { lampInView, lampOn, toggleLamp } from './flatLamps.js'
import { flatStep } from './flatPlan.js'
import { shopAt, shopDoors, standingOpen } from './openShops.js'
import { openRelay } from './relay.js'
import './relay.css'
import { expressAvailable, flashAvailable, feederLabel, feederReading, feederState, feederSupply } from './feeder.js'
import { feederAt, feederTarget, heldHelmet, helmets, houseAction, phoneAt, powerHouse, useHouse } from './powerHousePlan.js'
import { inGrocer, grocerDoor, openAllDay } from './grocerPlan.js'
import { grocerLabel, grocerOffer } from './grocerActions.js'
import { inTicketOffice, ticketAction, useTicketDoor } from './ticketPlan.js'
import { inSunShop, sunAction, useSunDoor, sunStatus, sunPacks, sunFloor, crackerStand, popperStand, rocketStand } from './sunPlan.js'
import { shopPoint } from './shopPlan.js'
import { createWorld } from './world.js'
import { worldContext } from './worldRenderer.js'
import { journey } from './journey.js'
import { routePlayer } from './routePlayer.js'
import { sampler } from './paving.js'
import { clamp } from './scenery.js'
import { eyeHeight, walker } from './walk.js'
import { walkFrame } from './walkFrame.js'
import { under } from './dive.js'
import { lakeActivity } from './splash.js'
import { oldWest } from './hikePlan.js'
import { oldEast, oldNorth, oldSouth } from './outskirts.js'
import { captureMouse, mouseLook, walkCursor, walkLens } from './mouseLook.js'
import { touchWalk } from './touchWalk.js'
import { viewGestures } from './viewGestures.js'
import { touchLook } from './touch.js'
import { notches } from './wheel.js'
import { atlas } from './atlas.js'
import { dragMap, openingMap, openMapFirst, pinGestures, wheelZoom } from './openingMap.js'
import { mapGuide } from './mapGuide.js'
import { english, toggleLanguage, t, tr, nameOf, labelOf, streetName } from './language.js'
import { places } from './places.js'
import { sources, sphereViewer } from './photos.js'
import { makeGallery } from './gallery.js'
import { controlActivity, controlDemos, controlSheet } from './controls.js'
import { learn, learned } from './hints.js'
import { badgeLine, foundLine, lessons, lineUp } from './lessons.js'
import { mistiness } from './groundMist.js'
import { loadingBar } from './loadingBar.js'
import { tipReader } from './loadingTips.js'
import { exploreView, hadGroup, keepCheckpoint, keepForLater, keepPlace, lastPlace } from './resume.js'
import { walkView } from './walkView.js'
import { aerialFrame, firstStep, mapFrame, photoPosition, startsAtDoor, viewMode, windowView } from './viewModes.js'
import { aerialFlight, pose, stepRoute } from './cameraMotion.js'
import { viewState } from './viewState.js'
import { gameLoop } from './gameLoop.js'
import { freezeLog, saveFreezeLog } from './freezeLog.js'
import { simulation } from './simulation.js'
import { behindDialog, walkPicture } from './frameBudget.js'
import { drawTiming } from './drawTiming.js'
import { backButton } from './backButton.js'
import { bearing, compass } from './compass.js'
import { makeBelt } from './belt.js'
import { doingNow, useTime } from './busyPlan.js'

const $ = (q) => document.querySelector(q)
const el = (id) => document.getElementById(id)
const icon = (shape, w = 19) =>
  createElement(shape, { width: w, height: w, 'stroke-width': 1.9, 'aria-hidden': true }).outerHTML
const btn = (id, shape, label, cls = 'round glass') =>
  '<button class="' +
  cls +
  '" id="' +
  id +
  '" title="' +
  t(label) +
  '" aria-label="' +
  t(label) +
  '">' +
  icon(shape) +
  '</button>'
const { sin, cos, atan2, hypot, round } = Math
// Camera settings are sampled at startup. Interface cues can respond immediately.
const systemCalm = matchMedia('(prefers-reduced-motion: reduce)')
const quietUI = () => tuning.calm || systemCalm.matches
let reduced = quietUI()
const compact = () => innerWidth < 760
const local = window.localViews || []
const needle = compass(el('compass'))
const updateMeter = receiverMeter(el('receiverMeter'))
const canvas = el('world'),
  map = el('map'),
  bar = el('bottom'),
  modal = el('dialog')
const mySlot = () => friends?.slot ?? 0
const bag = pocket(award, undefined, undefined, found, mySlot, recipesFound)
// A short screen has room for one line of feedback at a time.
const shortView = matchMedia('(max-height: 460px), (max-width: 520px) and (max-height: 820px) and (pointer: coarse)')
function shareView() {
  el('app').classList.toggle('readingDialogue', shortView.matches && !el('grandmaCaption').hidden)
}
shortView.addEventListener('change', shareView)
const readingChat = () => el('app').classList.contains('readingChat')
const statusCovered = () => document.hidden || modal.open || !!el('loading') || menuOpen() ||
  readingChat() || el('app').classList.contains('readingDialogue') ||
  document.body.classList.contains('clean') && !el('status').classList.contains('alone')
// One hilltop can earn several things at once. They are told one after another.
const lines = lineUp({
  read: () => lineText(el('status')),
  write(what, lesson) {
    toastLeft = 0
    const cue = lesson === 'walk' && lastHand() !== 'keys' ? 'stick' : lesson
    showLine(what, cue)
  },
  // Nor does anybody read them in another tab.
  covered: statusCovered,
})
function recipesFound(ids) {
  phone?.learnedRecipes(ids)
  // Picking up packaging at breakfast can suggest several things at once.
  // Leave those cards in the book until someone opens it.
  if (story() && !bag.linked && s.stairStep === flatStep && flatRoom(s.x, s.z) === 'kitchen') return
  lines.news(() => {
    const where = lastHand() === 'keys' ? 'Tab' : tr('Инвентарь', 'Inventory')
    const label = ids.length === 1 ? tr('Новый рецепт · ', 'New recipe · ') + tr(...craftStep(ids[0], 1).name) :
      tr('Новые рецепты', 'New recipes') + ' · ' + ids.length
    return sign([Hammer], label + ' · ' + where + tr(' → Сборка', ' → Craft'))
  })
}
function award(id) {
  const first = bag.earned.size === 1
  // The phone buzzes in the pocket. What it was for can be read there.
  lines.news(() => {
    phoneRings()
    return sign([sealed.has(id) ? Sparkles : Trophy, badgeIcons[id]], badgeLine(badges[id], first, lastHand(), sealed.has(id)))
  }, first ? 4 : 2.6)
  phone?.won(id)
}
// What has been found, and how many of them there are.
function found(kind, id, count, goal) {
  const words = () => foundLine(kind, calledIt(kind, id), count, goal)
  if (kind === 'poster') lines.news(() => {
    phoneRings()
    return sign([badgeIcons.cats, ScanSearch], words())
  })
  else lines.news(() => {
    if (kind === 'missing') return sign([badgeIcons.cats, House], words())
    const badge = itemPicture(id)
    return sign(badge ? [] : [badgeIcons[kind]], words(), { badge, count: count + ' / ' + goal })
  })
  if (id === 'Tishka' && (kind === 'poster' || kind === 'missing')) trailNews()
}
function trailNews(id, shared = false) {
  if (bag.knowsRecipe('signal')) return
  phone?.trailChanged()
  // A clue needs visible words. Ordinary achievement signs only speak them.
  lines.news(() => {
    const keys = lastHand() === 'keys' ? 'Z → ' : ''
    if (canAnswerTishka(bag)) return (story() ? '' : keys) + nextTrailLead(bag)
    const clue = shared ? tr('Друг нашёл следы Тишки.', 'A friend found a clue about Tishka.') :
      id ? trailDetail(id) : nextTrailLead(bag)
    return clue + ' · ' + keys + tr('Кошки', 'Cats')
  }, 5)
}
function callCat(name) {
  const grade = bag.craftGrade('signal'), index = streetCats.findIndex(c => c.name === name)
  if (!grade || index < 0 || !bag.petted.has(name) || s.mode !== 'walk' || turningDay || friends.waiting ||
    player.onRoof || player.climbing || indoors(s.x, s.z) || world.cats.petting)
    return tr('Выйдите на улицу и встаньте на землю.', 'Stand outside on open ground.')
  const spot = world.cats.locations(s).find(c => c.name === name)
  if (!spot || hypot(spot.x - s.x, spot.z - s.z) > signalRange(grade)) return tr('Подойдите поближе.', 'Move closer.')
  if (!world.cats.canSignal(name, grade, s)) return tr('Дождитесь, пока кошка освободится. Проверьте, свободен ли путь.',
    'Wait for the cat to settle and check for a clear path.')
  if (friends.schedulesBlasts) world.cats.signal(name, grade)
  friends.sign(grade === 1 ? 'callone' : 'calltwo', index)
  ambience.forage('whistle', s)
}
let buzzing
function phoneRings() {
  ambience?.forage('buzz', s)
  const button = el('phoneButton')
  button.classList.add('ringing')
  clearTimeout(buzzing)
  buzzing = setTimeout(() => button.classList.remove('ringing'), 5000)
}
const calledIt = (kind, id) => kind === 'places' ? labelOf(places.find(p => p.id === id)) : kind === 'cats' || kind === 'missing' ? tr(album[id][0], id)
  : kind === 'poster' ? tr(...posterOf(id).title) + ' ' + tr(album[id][0], id)
  : kind === 'hills' ? tr('Холм выше 60 м', 'A hill above 60 m') : kind === 'rings' ? tr('Старое кострище', 'An old campfire')
  : kind === 'paint' ? tr(...cans.find(c => c.id === id).name) : titleOf(id)
let inspector, forecast, phone, showRailMap, chooseTape, pc, showComputer, showNotebook, syncTube
// Which of the two sets answers, 'study' or 'lounge'.
const nearSet = () => !player.onRoof && nearTV(s)
const canUseComputer = () => nearComputer(s) && !player.onRoof
const readingRailMap = () => modal.open && modal.classList.contains('railMap')
const readingNotebook = () => modal.open && modal.classList.contains('notebook')
const usingComputer = () => modal.open && modal.classList.contains('computer')
// What a friend at the computer plays can be watched over their shoulder.
let theirScreen, watching = false
function watchComputer() {
  s.pc = usingComputer() ? pc.screen : 0
  const friend = friends.others.length && !s.pc && inStudy(s) && atComputer(s, player.surface(s.x, s.z), friends.others)
  if (!friend && !watching) return
  theirScreen ??= friendScreen()
  if (theirScreen.step(friend ? friend.pc : 0, performance.now() / 1000)) dirty = true
  else if (friend) return
  watching = !!friend
  world.monitor.show(friend ? theirScreen.sketch : pc?.on && pc.sketch)
}
const canReadMap = () => nearDiagram(s) && !player.onRoof
const modes = [
  ['aerial', Box, '3D view'],
  ['map', MapIcon, 'Map'],
  ['walk', Footprints, 'Walk'],
]
if (local.length) modes.push(['photo', Camera, '360°'])
// In the story there is only the walk, and the map once somebody has found one. Nobody looks at the
// town from above, or starts a walk wherever they like.
const onFoot = () => story() && !!world
const carePaused = () => turningDay || modal.open || menuOpen() || pauseMenu || document.hidden
const canMap = () => !onFoot() || !!mapper?.at
const allowedMode = mode => viewMode(mode, onFoot(), canMap())
const modesNow = () => modes.filter(([id]) => allowedMode(id) === id)
const seasonIcons = [Sprout, Sun, Leaf, Snowflake]
const home = () => (compact() ? [1130, 261, -2.89, 0.54, 882, 2] : [1095, 125, -2.85, 0.43, 715, 4])
// Step sampling and action detection can both ask in the same frame.
// Resolve visible clips only after the pocket has changed.
let gearRevision, visibleGear
const s = { ...pose(home()), ...loadPreferences(), get shoes() { return story() ? bag.shoes : undefined },
  get hat() { return bag.hat },
  get gear() {
    if (gearRevision !== bag.revision) {
      visibleGear = bag.wornTools()
      gearRevision = bag.revision
    }
    return visibleGear
  },
  get lightGrade() { return bag.craftGrade('light') },
  get poleGrade() { return bag.craftGrade('pole') },
  get finsGrade() { return bag.craftGrade('fins') },
  get wrapGrade() { return bag.craftGrade('wraps') },
  get cleatsGrade() { return bag.cleatsGrade },
  get padGrade() { return bag.craftGrade('pads') },
  get flaskFire() { return campfire?.canHeatFlask ?? false },
  get viewerGrade() { return this.viewerOn ? bag.craftGrade('viewer') : 0 },
  get top() { return bag.top },
  get bottom() { return bag.bottom },
  get sheltered() { return !player?.onRoof && indoors(this.x, this.z) },
  get hasToken() { return bag.hasToken },
  get tokenOut() { return bag.tokenOut || bag.incoming.has('token') },
  get helmetPending() { return bag.incoming.has('helmet') },
  // The pegs of helmets that lie about stay empty as well.
  get looseHelmets() {
    const list = []
    for (const [, { k, r }] of friends?.drops ?? []) if (k === 'helmet') list.push(r)
    return list
  },
  get receiver() { return bag.receiver },
  get claimStage() { return this.feedingCopy != null ? 'tuned' : bag.claimStage },
  get hasFax() { return bag.hasPaper('fax') },
  get queuedPrint() { return bag.queuedPrint },
  get needsFax() { return this.feedingCopy == null && bag.needsFax },
  get hasDuplicate() { return bag.hasPaper('duplicate') },
  get pinnedDate() { return bag.pinnedDate },
  get hasEnvelope() { return bag.hasPaper('envelope') },
  get hasReply() { return bag.hasPaper('reply') },
  get replyFrom() {
    if (this.claimStage === 'posted') return bag.hasPaper('duplicate') ? undefined : bag.replyFrom
    return this.overnight?.gear ? bag.replyFrom : undefined
  },
  get firstReading() { return bag.firstReading },
  get wallChalk() { return bag.wallChalk },
  get checkedDate() { return bag.checkedDate },
  get claimMark() { return bag.claim.mark },
  get doorSketch() { return bag.knows('door-sketch') || bag.knows('carbon-door') },
  get coachPrint() { return bag.coachPrint },
  get pencil() { return bag.pencil },
  get calendar() { return bag.calendar },
  get loadInk() { return bag.loadInk },
  get roomPrint() { return bag.roomPrint },
  get trainReady() { return bag.trainReady(this.watch?.day) },
  get freightFriends() { return friends?.others ?? [] },
  get sleepers() { return this.watch && friends ? occupiedBedding(this.seat, friends.others) : 0 },
  get sharedJournal() { return !!friends?.sharedStory },
  get railPrint() { return bag.matched && !bag.bay },
  get railStage() { return bag.neural && (bag.issued || this.overnight?.gear) ? bag.railway : undefined },
  get luggageTag() { return bag.matched && !bag.bay && bag.railway === 3 && bag.neural && (bag.issued || !!this.overnight?.gear) },
  get loopMask() { return bag.loopMask },
  get threadMask() { return bag.threadMask },
  get watchTier() { return bag.watchTier },
  get neural() { return bag.neural },
  get worksOpen() { return modal.open && modal.classList.contains('quarryWorks') },
  get weighbill() { return bag.weighbill },
  get benchFare() { return benchFare(this.discoveries, bag) },
  get hasMail() { return bag.hasMail },
  get hasNotice() { return bag.hasPaper('mail') },
  get hasWaybill() { return bag.hasPaper('waybill') },
  get hasBenchTicket() { return bag.hasPaper('benchTicket') },
  get hasEarnings() { return bag.hasEarnings && !bag.hasPaper('earnings') },
  get stampCount() { return bag.stampCount },
  get sighted() { return bag.fitted('lens') },
  get padded() { return bag.fitted('felt') && bag.shoes === 'felt' },
  get hatchMask() { return bag.hatchMask },
  get lined() { return bag.fitted('coat') },
  get canvas() { return story() && bag.layer('coat') },
  get gloves() { return story() && bag.layer('hands') },
  get bareHands() { return bag.bareHands },
  get socks() { return bag.socks },
  get gaiters() { return story() && bag.layer('legs') },
  get cartonTaken() { return story() ? bag.swept(kitchenCarton.packKey) : undefined },
  get tishkaReported() { return story() ? bag.knowsRecipe('signal') : undefined },
  get dial() { return story() ? bag.dial : undefined }, mode: 'aerial', flashlight: false, petted: bag.petted, ...openAllDay, ...standingOpen }
// Keep a new phone's view clear until Places is opened. Honour either saved choice.
const savedStrip = readPreference('folded')
s.folded = savedStrip == null ? compact() || matchMedia('(pointer: coarse) and (max-height: 600px)').matches : savedStrip === 'true'
const look = mouseLook(s, tuning), cursor = walkCursor(canvas)
// The walk checks this several times per frame. The same query stays live
// when a different pointing device takes over.
const pointerQuery = matchMedia('(pointer:fine)')
const finePointer = () => pointerQuery.matches
// What they play with: whatever was used last. The first prompt is drawn while the page still loads.
let padded = false
const lastHand = () => padded ? 'pad' : finePointer() ? 'keys' : 'touch'
const finder = makeFinder({ s, bag, friends: () => friends, level: (x, z) => player.surface(x, z) })
const showFinder = finderDial(el('pocketSignal'), icon)
const showBite = biteDisplay(el('biteCue'))
const showOffer = walkPrompt(el('shopDoor').querySelector('span'), icon)
const prompt = actionPrompt(s, offer, shelfOffer, id => !friends.drops.has(id))
let player,
  releaseControls,
  friends,
  ambience,
  quarry,
  storm,
  outage,
  snow,
  treads,
  spray,
  fireworkShow,
  petards,
  tosses, collectionBins,
  pals, handoff,
  helping,
  belaying,
  finds, banknotes,
  heavy,
  angels,
  summits,
  mapper, strands, grandma, aid, care,
  climbs,
  climbing,
  teacher,
  snowmen,
  points,
  // Keep eating berries while the button is down.
  nibbling = false,
  wild,
  remedy,
  paperwork,
  seeds,
  meals, toys, poppers, fishing, sledding, cycling, playground, castles, baskets, ropes, loose,
  kitchen,
  tea,
  music,
  plumbing, fixtures, furniture,
  fort,
  campfire,
  fluff,
  outing,
  world,
  data,
  chart,
  sketch,
  H,
  trip,
  viewer,
  flight = null,
  folded = s.folded,
  dirty = true,
  photo = 0,
  compareModel = false,
  fov = 73
let route = null,
  toastLeft = 0,
  stripScroll = 0
const keys = new WalkKeys()
const keyboard = walkKeyboard({ s, modal, canvas, keys, tuning, hint })
let standStill = keyboard.standStill
const wrist = wristGlance(el('app'), s, bag)

const slots = () => quickItems(s, bag)
const shortcut = stackPress()
const context = walkChoices({ button: el('shopDoor'), modal, show: walkDialog, icon, device: lastHand, shortcut, prompt,
  describe: here => actionLabel(here, true), use: picked => interact(undefined, picked),
  available: () => canThrow() && !turningDay && !menuOpen() && !friends.waiting })
const picker = quickPicker({ modal, show: walkDialog, list: slots, pick: toggleItem, icon,
  device: lastHand, folder: () => phone.openStack('papers'), reduced: quietUI })
const belt = makeBelt({ reduced: quietUI, root: el('belt'), s, bag, icon, touch: () => !finePointer(),
  device: lastHand, pick: toggleItem, chooseStack: openStack, uses: beltActions, openBag: () => phone.open('inventory') })
// Words are for keys, and for what somebody would be stuck without. The rest is a sign.
const demo = { cycle: 'bike', climb: 'climb', rod: 'cast', icerod: 'down', reel: 'reel', icereel: 'reel' }
function showLine(text, cue, translate) {
  const line = el('status')
  line.classList.remove('rideTip')
  putLine(line, text, icon, translate)
  const drawing = cue && text && gesturePicture(cue)
  if (drawing) {
    line.dataset.cue = cue
    line.insertAdjacentHTML('afterbegin', drawing)
  } else if (line.dataset.cue) delete line.dataset.cue
}
function tell(text, ms = 3300, cue) {
  showLine(text, cue, t)
  toastLeft = ms / 1000
}
// A tip worth showing only until the player knows it.
function hint(id, text, ms, times = 1) {
  if (document.hidden || learned(id, times)) return
  learn(id)
  tell(text, ms, demo[id])
  if (id === 'ride' || id === 'spin' || id === 'rungs') el('status').classList.add('rideTip')
}
// The same as a sign: what helps here, or what is missing.
const tip = (id, shapes, words, ms = 3000, times = 3) => hint(id, sign(shapes, words), ms, times)
function walkDialog(html, kind) {
  if (!modal.open) cursor.suspend()
  dialog(html, kind)
}
function dialog(html, kind = '') {
  closeMenus()
  belt.hide()
  modal.className = 'glass ' + kind
  if (kind === 'phone') modal.setAttribute('aria-label', tr('Телефон', 'Phone'))
  else modal.removeAttribute('aria-label')
  modal.innerHTML = btn('dismiss', X, 'Close') + html
  for (const a of modal.querySelectorAll('a:not([download])')) {
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
  }
  el('dismiss').onclick = () => modal.close()
  // Help and settings can also open during a drag or a held touch.
  releaseControls?.(views.overWalk)
  if (!modal.open) modal.showModal()
  keyboard.sync()
  modal.scrollTop = 0
}
modal.onclick = (e) => {
  if (e.target === modal) {
    const b = modal.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) modal.close()
  }
}
async function fullscreen(e) {
  const button = e.currentTarget
  closeMenus()
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    nudge(button)
  }
}
document.addEventListener('fullscreenchange', () => {
  const full = !!document.fullscreenElement
  modal.querySelector('[data-tune=fullscreen]')?.setAttribute('aria-checked', String(full))
  if (el('fullscreen')) el('fullscreen').querySelector('svg').outerHTML = icon(full ? Minimize : Maximize)
  keyboard.sync()
})

const freezes = freezeLog(s, undefined, count => {
  const output = modal.open && el('freezeCount')
  if (output) {
    output.textContent = String(count)
    el('freezeLongest').textContent = freezeSummary(freezes.longestMs)
  }
}, () => modal.open && modal.classList.contains('preferences'))
document.addEventListener('visibilitychange', freezes.reset)

// The title and the in-game menu share the same preferences. Neither
// audio nor the landscape needs to load just to change a setting.
function settingsPage() {
  dialog(tuningSheet({
    freezes,
    touch: !finePointer(), sound: ambience?.supported ?? !!(window.AudioContext || window.webkitAudioContext),
    enabled: ambience?.enabled ?? (readPreference('nature') !== 'off'), labels: s.labels, playing: !!ambience,
    fullscreen: document.fullscreenEnabled ? !!document.fullscreenElement : undefined,
    icons: { controls: icon(SlidersHorizontal, 17), display: icon(Monitor, 17), audio: icon(Volume2, 17) },
  }), 'controls preferences')
  modal.setAttribute('aria-label', tr('Настройки', 'Settings'))
  tuningTabs(modal)
  el('recordFreezes').onclick = event => {
    freezes.set(!freezes.enabled)
    event.currentTarget.setAttribute('aria-checked', String(freezes.enabled))
  }
  el('saveFreezes').onclick = () => saveFreezeLog(freezes)
  const sliders = {
    sound: (volume, steps) => ambience?.loudness(volume, steps),
    lens(across) {
      s.autoLens = true
      if (s.mode !== 'walk') return
      s.walkLens = walkLens(innerWidth, innerHeight, across)
      if (s.fov !== s.walkLens) {
        s.fov = s.walkLens
        dirty = true
      }
    },
    resize(scale) {
      picture.clear()
      if (s.mode === 'walk' && !s.target) world?.requestResolution(scale)
      else world?.resize(scale)
      dirty = true
    },
  }
  for (const n of modal.querySelectorAll('[data-tune]')) {
    const key = n.dataset.tune
    if (n.type === 'range') tuningRange(n, sliders)
    else if (n.type === 'text') n.onchange = () => {
      tune(key, n.value)
      n.value = tuning[key]
    }
    else if (key === 'fullscreen') n.onclick = fullscreen
    else n.onclick = () => {
      const value = n.getAttribute('aria-checked') !== 'true'
      if (key === 'enabled') {
        if (ambience) ambience.setEnabled(value)
        else savePreference('nature', value ? 'on' : 'off')
      } else if (key === 'labels') {
        setLabels(value)
        savePreference('labels', value)
      } else {
        tune(key, value)
        if (key === 'calm') el('app').classList.toggle('quietCues', value)
        if (key === 'compass') showCompass()
      }
      n.setAttribute('aria-checked', String(value))
    }
  }
}
function readDialogue() {
  const recent = ambience?.recentDialogue
  if (!recent?.length || turningDay || friends.waiting) return
  dialoguePanel(modal, walkDialog, icon(MessagesSquare, 23), recent)
}
function help() {
  const button = el('shopDoor')
  const here = s.mode === 'walk' && !button.hidden && prompt.shown
  const example = here && { label: button.querySelector('span').textContent, more: here.more }
  const activity = controlActivity(s, here, friends?.others.length, story())
  walkDialog(controlSheet({ icon, touch: !finePointer(), mode: s.mode, pad: plugged(), activePad: padded, activity,
    tale: onFoot(), mapped: canMap() }), 'controls')
  controlDemos(modal, example)
}
const gallery = makeGallery({ dialog, btn, el })
function pageLanguage() {
  document.documentElement.lang = english ? 'en' : 'ru'
  document.title = story() ? tr('Снова вторник · Кузнечное', 'Tuesday Again · Kuznechnoe') : tr('Кузнечное · Прогулка в 3D', 'Kuznechnoe · 3D explorer')
  // Search engines list one page per language, not one per walk or season.
  let main = $('link[rel=canonical]')
  if (!main) {
    main = document.createElement('link')
    main.rel = 'canonical'
    document.head.append(main)
  }
  main.href = $(`link[hreflang=${english ? 'en' : 'ru'}]`).href
  $('meta[name=description]').content = tr(
    'Исследуйте Кузнечное в 3D. Пройдите от станции по лесной дороге к пляжу Окунёвки.',
    'Explore Kuznechnoe in 3D, from the railway station to the forest road and Okunovka Beach.',
  )
  el('brand').title = tr('Вернуться к общему виду', 'Return to the town overview')
  $('#brand span').innerHTML =
    t('Kuznechnoe') + '<small>' + tr('Ленинградская область', 'Leningrad Oblast, Russia') + '</small>'
  $('nav').setAttribute('aria-label', tr('Режим просмотра', 'View mode'))
  canvas.setAttribute(
    'aria-label',
    tr('Интерактивная 3D-модель Кузнечного', 'Interactive 3D model of Kuznechnoe'),
  )
  map.setAttribute('aria-label', tr('Карта Кузнечного', 'Map of Kuznechnoe'))
  syncDoor()
  syncJump()
  $('footer a').textContent = tr('© Участники OpenStreetMap', '© OpenStreetMap contributors')
  el('visitCounts').textContent = tr('Счётчик', 'Visits')
  if (el('loading')) {
    $('#loading b').textContent = story() ? tr('Снова вторник', 'Tuesday Again') : t('Kuznechnoe')
    $('#loading span').textContent = tr('Загружаем посёлок…', 'Loading the landscape…')
    $('#loading [role=progressbar]').setAttribute('aria-label', tr('Загрузка', 'Loading'))
  }
}
pageLanguage()

function changeLanguage() {
  toggleLanguage()
  translateGame()
  el('settings').focus({ preventScroll: true })
}
function translateGame() {
  if (el('strip')) stripScroll = el('strip').scrollLeft
  pageLanguage()
  el('status').hidden = true
  header()
  drawPins = pins()
  if (s.picking) startBar()
  else if (route) route.show()
  else if (s.mode === 'photo') photoBar()
  else if (views.selected) detail(views.selected)
  else dock()
  sync()
}

function flashlightButton() {
  const button = el('flashlight'), ready = hasLight(bag)
  if (!ready) s.flashlight = false
  button.disabled = el('menuFlashlight').disabled = !ready
  button.title = s.flashlight
    ? tr('Выключить фонарик (F)', 'Turn off flashlight (F)')
    : tr('Включить фонарик (F)', 'Turn on flashlight (F)')
  button.setAttribute('aria-pressed', String(s.flashlight))
  el('menuFlashlight').setAttribute('aria-checked', String(s.flashlight))
}

// The laser changes the empty-hand point only. A new item or a change of
// view puts the pointer away, and a late depth read cannot put it back.
function stowLaser() {
  if (!s.laserOn) return
  s.laserOn = false
  points?.cancel()
  dirty = true
}
function toggleLaser() {
  if (s.mode !== 'walk' || !bag.craftGrade('laser') || turningDay || friends.waiting) return false
  if (s.laserOn) releasePocketItem('laser')
  else {
    if (world.cats.petting || s.tapes || s.seat?.cycle || s.seat?.play || s.seat?.snow || player.climbing || s.hold || tosses.charging) {
      tell(tr('Сначала освободите руки.', 'Free your hands first.'))
      return false
    }
    putInHand('laser', 'stow', undefined, true)
    tell(tr('Укажите на землю рядом с кошкой.', 'Point at the ground near a cat.') +
      (lastHand() === 'keys' ? tr(' Shift+F — убрать.', ' Shift+F to stow.') : ''), 3300, 'laser')
    dirty = true
  }
  ambience.forage('clink', s, .35)
  return true
}

function toggleViewer() {
  const grade = bag.craftGrade('viewer')
  if (!grade || s.mode !== 'walk' || turningDay || friends.waiting) return false
  s.viewerOn = !s.viewerOn
  const night = s.timeOfDay === 'night'
  tell(!s.viewerOn ? tr('Лупа убрана.', 'Lens stowed.') :
    night && grade === 1 ? tr('Для этой лупы нужен дневной свет.', 'This lens needs daylight.') :
      night && !s.flashlight ? tr('Включите фонарик клавишей F.', 'Press F to light the lens.') :
        tr('Ищите блеск на купюрах · ', 'Look for a glint on banknotes · ') + grade * 10 + tr(' м', ' m'))
  dirty = true
  return true
}

function flaskAction(action) {
  if (turningDay || friends.waiting || world.cats.petting || !useFlask(s, bag, action)) return false
  ambience.forage(action === 'drink' ? 'sip' : 'clink', s)
  dirty = true
  return true
}

function toggleFlashlight() {
  if (!s.flashlight && !hasLight(bag)) return tell(tr('Фонарь в сумке. Закрепи его в ячейке фонаря.', 'Flashlight stowed. Equip it in the light slot.'))
  s.flashlight = !s.flashlight
  if (s.flashlight) bag.learn('light')
  flashlightButton()
  dirty = true
}

function soundButton() {
  const button = el('sound')
  const muted = !ambience.enabled
  button.querySelector('svg').outerHTML = icon(muted ? VolumeX : Volume2)
  button.setAttribute('aria-checked', String(!muted))
}

let drawPins, guide, showConditions, dial
const views = viewState(s, () => friends?.saved)
const { walkSpot } = views
let mapFolded = true
// The season menu and the general one. Only one is open at a time.
const menus = { season: 'menu', settings: 'settingsMenu' }
function openDial() {
  if (!dial || s.dial === undefined) return
  cursor.release()
  dial.sync()
  openMenu('season')
}
function retrofit(id) {
  if (turningDay || friends.waiting || !fitAt(s, walkEye, bag, id)) return false
  ambience.forage('upend', s)
  dirty = true
  return true
}
function fitDial(part) {
  if (!dial || s.mode !== 'walk' || s.dial === undefined) return
  if (!part && (foodCount(bag) >= roomFor || !fits(s, bag, sockets[s.dial - 1]))) return refuse()
  if (!bag.fitDial(part)) return refuse()
  if (part) bag.learn('dial')
  if (part && s.food === part) putInHand(dialId)
  ambience.forage(part ? 'clunk' : 'clink', s, .6)
  dial.sync()
  friends.moved(true)
  dirty = true
}
function openMenu(id) {
  if (id === 'season' && el('weather').hidden) return
  for (const [button, panel] of Object.entries(menus)) {
    el(panel).hidden = button !== id
    el(button).setAttribute('aria-expanded', String(button === id))
  }
  if (id) {
    if (s.mode === 'walk' && !finePointer()) releaseControls(true)
    belt.hide()
    el(menus[id]).scrollTop = 0
  }
  if (id === 'season') world?.prepareSeasons()
  if (id === 'settings' && el('menuDialogue')) el('menuDialogue').hidden = !ambience?.recentDialogue?.length
  // On a walk with friends it is the game of whoever invited them.
  for (const b of el('settingsMenu').querySelectorAll('[data-game]')) b.disabled = friends.active && b.dataset.game !== game
}
const menuOpen = () => Object.keys(menus).find((id) => el(menus[id]) && !el(menus[id]).hidden)
const closeMenus = () => {
  if (menuOpen()) openMenu()
}
let mapped
function showModes() {
  const list = modesNow()
  mapped = canMap()
  $('nav').hidden = list.length < 2
  $('nav').innerHTML = list
    .map(([id, img, text]) => `<button data-mode="${id}" aria-pressed="${id === s.mode}" title="${t(text)}" aria-label="${t(text)}">${icon(img, 18)}<span>${t(text)}</span></button>`)
    .join('')
}
function header(keepSearch = false) {
  if (!keepSearch) guide.mount()
  needle.print()
  showModes()
  $('nav').onclick = (e) => {
    const m = e.target.closest('button')?.dataset.mode
    if (m) switchMode(m)
  }
  el('brand').onclick = reset
  const skyNames = [tr('Ясно', 'Clear'), t('Overcast'), tr('Дождь', 'Rain'), tr('Снег', 'Snow'), tr('Туман', 'Mist'), tr('Гроза', 'Thunderstorm')]
  const dayNames = [tr('Утро', 'Morning'), tr('День', 'Daytime'), tr('Вечер', 'Evening'), tr('Ночь', 'Night')]
  const skyIcons = [Sun, Cloud, CloudRain, CloudSnow, CloudFog, CloudLightning]
  const dayIcons = [Sunrise, Sun, Sunset, MoonStar]
  const eventNames = [tr('Нет', 'None'), tr('Новый год', 'New Year')]
  const choices = (attr, values, icons, labels) =>
    `<div class="choices">${values.map((v, i) =>
      `<button ${v === 'overcast' ? 'id="overcast"' : ''} data-${attr}="${v}">${icon(icons[i], 21)}${labels[i]}</button>`
    ).join('')}</div>`
  const group = (heading, ...options) =>
    `<div role="group" aria-label="${heading}"><b>${heading}</b>${choices(...options)}</div>`
  const key = (k) => (finePointer() ? `<kbd aria-hidden="true">${k}</kbd>` : '')
  const row = (id, shape, label, end = '', attrs = '') =>
    `<button id="${id}" ${attrs}>${icon(shape)}<span>${label}</span>${end}</button>`
  const toggle = (id, shape, label, end = '', attrs = '') => row(id, shape, label, end + '<i class="switch"></i>', 'role="switch" ' + attrs)
  el('tools').innerHTML =
    `<div id="weather" class="dropdown"><button class="glass pill" id="season" aria-controls="menu" aria-expanded="false"></button>
    <div hidden class="glass menu" id="menu">
      ${group(tr('Время года', 'Season'), 'season', [0, 1, 2, 3], seasonIcons, seasons.map(t))}
      ${group(tr('Погода', 'Weather'), 'weather', skies, skyIcons, skyNames)}
      ${group(tr('Время суток', 'Time of day'), 'time', periods, dayIcons, dayNames)}
      ${group(tr('События', 'Events'), 'event', events, [CircleOff, TreePine], eventNames)}
      <button id="visitTree" hidden>${icon(MapPin, 19)}<span>${tr('К ёлке у Дома культуры', 'Visit the town Christmas tree')}
        <small>${tr('Салюты вечером и ночью', 'Fireworks in the evening and at night')}</small></span>${icon(ChevronRight, 17)}</button>
    </div></div>
    <div class="dropdown"><button class="round glass" id="settings" aria-controls="settingsMenu" aria-expanded="false" title="${t('Menu')}" aria-label="${t('Menu')}">${icon(MenuIcon)}${icon(X)}</button>
    <div hidden class="glass menu" id="settingsMenu">
      <div class="menuHeading"><b id="gameLabel">${tr('Игра', 'Game')}</b>
        ${row('language', Languages, tr('English', 'Русский'), '', `lang="${tr('en', 'ru')}"`)}
      </div>
      <div role="group" aria-labelledby="gameLabel">
        ${choices('game', games, [Trees, AlarmClock], [tr('Просто гулять', 'Explore'), tr('Снова вторник', 'Tuesday Again')])}
      </div>
      ${row('goMainMenu', House, tr('Главное меню', 'Main menu'), icon(ChevronRight, 17))}
      ${row('currentGroup', UsersRound, tr('Моя группа', 'Current group'), '<b id="groupCount"></b>' + icon(ChevronRight, 17), 'hidden aria-haspopup="dialog"')}
      ${story() ? row('storySaves', NotebookTabs, tr('Сохранения', 'Story saves'), '', 'aria-haspopup="dialog"') : ''}
      ${row('menuPhone', Smartphone, tr('Телефон', 'Phone'), key('Z'), 'class="onWalk" aria-keyshortcuts="Z"')}
      ${story() ? row('menuDialogue', MessagesSquare, dialogueTitle(), key('F2'), 'hidden aria-keyshortcuts="F2" aria-haspopup="dialog"') : ''}
      <div class="menuPair">
        ${row('help', Keyboard, tr('Управление', 'Controls'), key('F1'), 'aria-keyshortcuts="F1" aria-haspopup="dialog"')}
        ${row('tuning', SlidersHorizontal, tr('Настройки', 'Settings'), '', 'aria-haspopup="dialog"')}
      </div>
      <div class="menuSwitches">
        ${toggle('menuFlashlight', Flashlight, tr('Фонарик', 'Flashlight'), key('F'), 'class="onWalk" aria-keyshortcuts="F"')}
        ${toggle('sound', Volume2, tr('Звуки', 'Sounds'), key('N'))}
        ${toggle('labels', MapPin, tr('Названия мест', 'Place names'))}
      </div>
      <div class="menuPair">
        ${row('fullscreen', document.fullscreenElement ? Minimize : Maximize, t('Fullscreen'), key('G'), 'aria-keyshortcuts="G"')}
        ${row('credits', Copyright, tr('Источники', 'Credits'), '', 'aria-haspopup="dialog"')}
      </div>
      ${row('putBack', Sunrise, story() ? tr('Уснуть', 'Sleep') : tr('Вернуть всё на места', 'Put everything back'))}
    </div></div>`
  el('controls').innerHTML = `
    <button class="glass" id="north" aria-label="${t('Face north')}" title="${t('Face north')}">
    <svg width="42" height="42" viewBox="0 0 48 48"><text x="24" y="10" font-weight="700" fill="white" font-size="10" text-anchor="middle">${tr('С', 'N')}</text>
      <path fill="#ff7861" d="M24 13 30 28 24 26 18 28Z"/><path fill="#fff" d="M24 42 30 28 24 26 18 28Z"/></svg>
      ${icon(Fullscreen, 26)}</button>
    <div class="glass zoom">${btn('plus', Plus, 'Zoom in', 'round')}${btn('minus', Minus, 'Zoom out', 'round')}</div>
    ${btn('reset', House, 'Reset view')}
    ${btn('locate', LocateFixed, tr('Моя позиция', 'My position'))}
    ${btn('phoneButton', Smartphone, tr('Телефон · Z', 'Phone · Z'))}
    ${btn('bagButton', Backpack, tr('Предметы', 'Items'))}
    ${btn('flashlight', Flashlight, tr('Фонарик', 'Flashlight'))}`
  friends.mount()
  el('phoneButton').setAttribute('aria-keyshortcuts', 'Z')
  el('phoneButton').setAttribute('aria-haspopup', 'dialog')
  el('phoneButton').onclick = () => phone.open()
  el('bagButton').setAttribute('aria-controls', 'belt')
  belt.bind(el('bagButton'), () => {
    if (s.binoculars) useLens(true)
  })
  el('flashlight').setAttribute('aria-keyshortcuts', 'F')
  el('flashlight').onclick = el('menuFlashlight').onclick = toggleFlashlight
  el('menuPhone').onclick = () => phone.open()
  if (el('menuDialogue')) el('menuDialogue').onclick = readDialogue
  el('goMainMenu').onclick = openMainMenu
  if (el('storySaves')) el('storySaves').onclick = () => friends.saves()
  el('sound').setAttribute('aria-keyshortcuts', 'N')
  el('sound').onclick = ambience.toggle
  el('language').onclick = changeLanguage
  el('elevation')?.remove()
  document
    .querySelector('footer')
    .insertAdjacentHTML(
      'afterbegin',
      `<span id="elevation" title="${tr('Примерная высота над уровнем моря', 'Approximate elevation above sea level')}">` +
        icon(Mountain, 14) +
        '<span></span></span>',
    )
  el('fullscreen').onclick = fullscreen
  if (!document.fullscreenEnabled) el('fullscreen').hidden = true
  el('help').onclick = help
  el('tuning').onclick = settingsPage
  for (const b of el('settingsMenu').querySelectorAll('[data-game]')) {
    b.setAttribute('aria-pressed', b.dataset.game === game)
    b.onclick = () => b.dataset.game === game ? closeMenus() : enterGame(b.dataset.game)
  }
  el('putBack').hidden = !world
  el('putBack').onclick = fallAsleep
  el('credits').onclick = () => dialog(sources())
  el('reset').onclick = reset
  el('locate').onclick = () => {
    const p = walkSpot()
    if (!p) return
    clearMapFocus()
    Object.assign(chart.view, { x: p.x, z: p.z, scale: Math.max(chart.view.scale, .82) })
    dirty = true
  }
  el('north').onclick = () => {
    if (s.mode === 'map') {
      clearMapFocus()
      chart.home()
    } else {
      s.yaw = 0
      flight = null
    }
    dirty = true
  }
  setLabels(s.labels)
  el('labels').onclick = () => {
    setLabels(!s.labels)
    savePreference('labels', s.labels)
  }
  el('plus').onclick = () => zoom(1.35)
  el('minus').onclick = () => zoom(0.74)
  for (const id in menus) el(id).onclick = () => openMenu(menuOpen() === id ? null : id)
  document.onpointerdown = (e) => {
    if (e.target !== canvas) wantLock = false
    if (!e.target.closest('.dropdown')) closeMenus()
  }
  if (story()) dial = dialMenu({ s, bag, menu: el('menu'), company: () => friends.others, close: closeMenus, icon })
  showConditions = () => {
    dial?.sync()
    const txt = seasons[s.season], img = seasonIcons[s.season]
    const w = skies.indexOf(s.weather), p = periods.indexOf(s.timeOfDay)
    s.overcast = s.weather !== 'clear'
    const celebrating = s.event === 'new-year'
    const description = [t(txt), skyNames[w], dayNames[p], celebrating && eventNames[1]].filter(Boolean).join(' · ')
    el('visitTree').hidden = story() || !celebrating || !world
    const button = el('season')
    button.title = description
    button.setAttribute('aria-label', (dial ? tr(...food(dialId).name) : tr('Время года, погода, время суток и события', 'Season, weather, time of day and events')) + ' · ' + description)
    button.innerHTML = icon(celebrating ? TreePine : w ? skyIcons[w] : p !== 1 ? dayIcons[p] : img) + '<span>' + t(txt) + '</span>' + icon(ChevronDown, 15)
    for (const b of el('menu').querySelectorAll('.choices button')) {
      const { season, weather, time, event } = b.dataset
      b.setAttribute('aria-pressed', +season === s.season || weather === s.weather || time === s.timeOfDay || event === s.event)
    }
    if (s.season !== 3 && world?.season.value.z) snow?.clear()
    world?.season.value.set(+(s.season === 0), +(s.season === 2), +(s.season === 3))
    dirty = true
  }
  el('menu').onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    if (b.dataset.socket) return fitDial(b.dataset.socket)
    if (b.id === 'visitTree') {
      if (story()) return
      closeMenus()
      travel(treeVisit(friends.slot))
      return
    }
    const { season, weather, time, event } = b.dataset
    const key = event ? 'event' : weather ? 'weather' : time ? 'timeOfDay' : 'season'
    if (dial && !canSet(dial.level(), key)) return
    const value = weather === 'overcast' && s.weather === weather ? 'clear' : event || weather || time || Number(season)
    dial?.request(key, value)
    if (dial && !friends.schedulesBlasts) return friends.changeCondition(key, value)
    if (key === 'timeOfDay') s.watch?.set(value)
    savePreference(key, value)
    if (value !== s[key]) {
      dial?.confirm({ [key]: value })
      s[key] = value
      showConditions()
      friends.changeCondition(key, value)
    }
    if (event === 'new-year' && !story() && world) el('visitTree').scrollIntoView({ block: 'nearest' })
  }
  showConditions()
}
let lastSync, syncedBits
function syncNotebook() {
  if (!bag.neural || (lastSync === bag.revision && syncedBits === s.discoveries)) return
  bag.syncNotes(discoveryList(s, bag).flatMap(page => page.notes.map(note => note.id)))
  lastSync = bag.revision
  syncedBits = s.discoveries
}
function showCompass() {
  el('compass').hidden = !tuning.compass || s.mode !== 'walk' || story() && !s.neural
  if (s.neural && !el('compass').hidden) bag.learn('compass')
}
function setLabels(show) {
  s.labels = show
  if (!el('labels')) return
  el('labels').setAttribute('aria-checked', String(show))
  el('labels').querySelector('svg').outerHTML = icon(show ? MapPin : MapPinOff)
  dirty = true
}
function pinButtons(all, choose) {
  el('pins').innerHTML = all
    .map(
      (p) =>
        `<button hidden id="pin-${p.id}" class="pin" aria-label="${labelOf(p)}" title="${labelOf(p)}"><span>${icon(p.icon, 16)}<b>${labelOf(p)}</b></span><i></i></button>`,
    )
    .join('')
  for (const p of all) {
    p.node = el('pin-' + p.id)
    p.node.onclick = () => choose(p)
  }
}
function pins() {
  const stop = onFoot() && bag.carbonStop
  const all = places.concat(
    stop ? [{ id: 'carbon', icon: MapPin, label: copyTitle(), pose: [stop.x, stop.z] }] : [],
    onFoot() ? summitStops(bag) : [],
    local.map((p, i) => ({
      ...p,
      id: 'local' + i,
      icon: Camera,
      label: p.name,
      pose: [p.x, p.z],
      number: i,
    })),
  )
  pinButtons(all, p => p.id === 'carbon' ? openCopy() : p.number == null ? visit(p) : openPhoto(p.number))
  return () => {
    const onMap = s.mode === 'map'
    if (views.spot) {
      const [x, y] = chart.point(views.spot.x, views.spot.z)
      Object.assign(el('spawn').style, { left: x + 'px', top: y + 'px' })
    }
    if (onMap) {
      // Only the places somebody has come to are on the map of the story.
      const equipped = mapEquipped(bag)
      const there = p => p.id === 'carbon' ? equipped && views.overWalk
        : !onFoot() || !!p.summit || !!p.bench || !!p.press || bag.visited.has(p.id) || mapper.known(...p.pose)
      for (const p of all) {
        if (!there(p)) p.node.hidden = true
        p.node.toggleAttribute('data-teleport', equipped && (p.id === 'carbon' || !!p.summit || !!p.bench || !!p.press || bag.visited.has(p.id)))
      }
      return { ...guide.layout(s, all.filter(there), walkSpot(), friends.shown, views.spot, views.selected, views.marked, bag.signed), ...(onFoot() && { fog: mapper.fog() }) }
    }
    if (el('pins').hidden) return
    const used = []
    const W = innerWidth,
      H = innerHeight
    for (const p of all) {
      const node = p.node
      const [x, y, depth] = world.point(p.pose[0], p.pose[1], p.high || 1)
      const personal = p.number != null
      let show =
        s.labels &&
        s.mode !== 'photo' &&
        !route &&
        !views.selected &&
        s.mode !== 'walk' &&
        depth < 1 &&
        depth >= 0 &&
        x > 20 &&
        x < W - 24 &&
        y > (compact() ? 166 : 143) &&
        y < H - (folded ? 74 : 134)
      if (personal && s.r > 560) show = false
      // Keep distant pins off nearby buildings when orbiting at street level.
      if (s.r < 32 || hypot(p.pose[0] - s.x, p.pose[1] - s.z) > s.r * 5.5) show = false
      const half = labelOf(p).length * 3.5 + 27
      const [wide, tall] = s.r > 420 ? [46, 104] : [8, 65]
      let dot = personal || x < half + 5 || x > W - half - 5 || (x > W - 100 && y > H * 0.26 && y < H * 0.7)
      for (const [X, Y, r] of used) {
        if (Math.abs(y - Y) < tall && Math.abs(x - X) < half + r + wide) dot = true
        if (Math.abs(y - Y) < 41 && Math.abs(x - X) < 17 + r) show = false
      }
      if (dot && !personal) show = false
      node.hidden = !show
      if (show) {
        used.push([x, y, dot ? 18 : half])
        node.classList.toggle('dot', dot)
        node.style.left = x + 'px'
        node.style.top = y + 'px'
      }
    }
  }
}
// Swimmers can only jump onto the shoulders of a friend under water.
function paddling() {
  return !!s.swimming && !player.lift()
}
// On a wall the button leaps where the stick points, or away from it for whoever has turned round.
// Without a direction it waits, because letting go has a button of its own.
function grasp() {
  const c = s.climb
  return !c ? '' : c.lift > .3 || Math.abs(c.side) > .3 || cos(s.yaw - atan2(c.nx, c.nz)) < -.2 ? 'leap' : 'still'
}
// What the two buttons under the right thumb do now, in one number.
function thumbs() {
  const hold = grasp(), rung = s.hang?.rung
  return +paddling() + 2 * !!s.swimming + 4 * !!s.hang + 8 * keys.has('touchCrouch') + 16 * (hold === 'leap') + 32 * (hold === 'still')
    + 64 * !!(s.stuck && s.poleGrade === 2) + 128 * !!rung + 256 * !!rung?.end
}
function syncJump() {
  const button = el('jump'), low = el('duck'), swim = paddling(), grasped = button.dataset.grasp = grasp(), down = keys.has('touchCrouch')
  const high = s.stuck && s.poleGrade === 2 ? 'free' : swim ? 'fast' : s.hang ? barPose(s.hang) : grasped ? 'leap' : 'jump'
  const posture = s.hang || grasped ? 'release' : s.swimming ? down ? 'surface' : 'dive' : down ? 'stand' : 'crouch'
  thumbAction(button, high)
  button.classList.toggle('swim', swim)
  thumbAction(low, posture)
  low.classList.toggle('held', down)
  syncJump.shown = thumbs()
  if (!s.swimming) keys.stopSwimming()
}
function sync() {
  keyboard.sync()
  if (s.mode !== 'walk') cursor.release()
  // Pointer lock can outlast the switch by a frame. Show the map controls now.
  syncBare()
  el('app').dataset.mode = s.mode
  el('app').classList.toggle('picking', !!s.picking)
  el('spawn').hidden = !views.spot
  for (const b of document.querySelectorAll('nav [data-mode]')) {
    b.setAttribute('aria-pressed', b.dataset.mode === s.mode)
    if (b.dataset.mode === 'walk') {
      const resume = views.canResume(route)
      b.querySelector('span').textContent = resume ? tr('Продолжить', 'Resume') : t('Walk')
      b.title = b.ariaLabel = resume ? tr('Продолжить прогулку', 'Resume walk') : t('Walk')
    }
  }
  map.hidden = el('sketch').hidden = s.mode !== 'map'
  el('mapGuide').hidden = map.hidden || s.picking || onFoot()
  el('bezel').hidden = map.hidden || !onFoot()
  el('mapScale').hidden = map.hidden
  el('locate').hidden = map.hidden || !walkSpot()
  const northLabel = map.hidden ? t('Face north') : tr('Вся карта', 'Map overview')
  el('north').title = northLabel
  el('north').setAttribute('aria-label', northLabel)
  // The opaque map covers the walk. Leave its last frame on the page.
  canvas.inert = views.overWalk
  canvas.hidden = !map.hidden && !views.overWalk
  if (dial) dial.sync()
  else el('weather').hidden = s.mode === 'photo' || s.mode === 'map' || !world
  syncDoor()
  syncJump()
  el('jump').hidden = el('duck').hidden = el('joystick').hidden = s.mode !== 'walk'
  syncNozzle()
  el('phoneButton').hidden = el('bagButton').hidden = el('flashlight').hidden = s.mode !== 'walk'
  flashlightButton()
  el('sound').hidden = !ambience.supported
  ambience.sync()
  soundButton()
  el('controls').hidden = !!route
  el('labels').hidden = !!s.picking || s.mode === 'photo' || s.mode === 'walk'
  // On a walk there is a compass at the top instead.
  el('north').hidden = s.mode === 'photo' || s.mode === 'walk'
  showCompass()
  el('elevation').hidden = s.mode === 'photo' || s.picking
  syncReset()
  el('pins').hidden = !!s.picking || s.mode === 'photo' || s.mode === 'walk' || !!route
  if (!el('loading')) expectWalk()
  dirty = true
}
// Offer the way back only once there is somewhere to come back from.
function syncReset() {
  if (s.mode !== 'aerial' || route) {
    el('reset').toggleAttribute('hidden', true)
    return
  }
  const [x, z, yaw, pitch, r] = home()
  const settled = hypot(s.x - x, s.z - z) < 60 && Math.abs(s.r / r - 1) < 0.25 &&
    cos(s.yaw - yaw) > 0.9 && Math.abs(s.pitch - pitch) < 0.3
  el('reset').toggleAttribute('hidden', settled)
  // Walk goes back to your own spot, so a view of somewhere else offers this.
  const mine = walkSpot()
  el('walkView')?.toggleAttribute('hidden', !mine || s.r > 500 || hypot(mine.x - s.x, mine.z - s.z) < 60)
}
function fly(to) {
  flight = aerialFlight(s, to, reduced)
  dirty = true
}
// A map can cover the current walk without starting a new one. Keep the
// walker's own seat, footing and camera while dismissing the old controls.
function leave({ keepWalk = false } = {}) {
  if (!keepWalk && s.seat?.play) playground.leave()
  if (!keepWalk && s.seat?.cycle) cycling.park()
  if (!keepWalk && s.ride) sledding.leave()
  // A map keeps the last pose for friends. A walk link can start the
  // next walk before another simulation step. Let go before either.
  heavy?.release()
  seeds?.leave()
  views.remember(player)
  if (phone?.isOpen() || readingRailMap() || readingNotebook() || usingComputer()) modal.close()
  world?.tv.unload()
  if (s.laserOn) releasePocketItem('laser')
  s.viewerOn = false
  finder.stop()
  points?.cancel()
  views.clear(keepWalk)
  el('app').classList.remove('binoculars')
  releaseControls(keepWalk)
  friends?.remember()
  sketch?.close()
  route = null
  flight = null
  if (!keepWalk) player.reset()
  el('status').hidden = true
}
function reset() {
  if (onFoot()) return walkSpot() || s.mode === 'walk' ? switchMode('walk', false) : inOwnBed()
  leave()
  if (!world) {
    chart.home()
    guide.reset()
    sync()
    dock()
    return
  }
  const aerial = s.mode === 'aerial'
  views.enter('aerial')
  folded = s.folded
  stripScroll = 0
  if (aerial) fly(home())
  else Object.assign(s, pose(home()))
  sync()
  dock()
}
function closePlace() {
  views.selected = null
  sync()
  dock()
}
function clearMapFocus() {
  guide.reset()
  if (views.selected) closePlace()
}
function visit(p, { showCard = false } = {}) {
  if (!world) {
    gallery(p)
    return
  }
  if (el('strip')) stripScroll = el('strip').scrollLeft
  leave({ keepWalk: views.overWalk && !showCard })
  views.selected = p
  if (s.mode === 'walk' && !showCard) {
    startWalk({ place: p })
    return
  }
  // On the map a place opens where it is, and your walk waits underneath.
  if (s.mode === 'map' && !showCard) {
    sync()
    detail(p)
    chart.reveal(p.pose[0], p.pose[1], el('mapGuide').getBoundingClientRect().bottom, bar.getBoundingClientRect().top)
    return
  }
  if (s.mode !== 'aerial') Object.assign(s, pose(home()))
  views.enter('aerial')
  fly(p.pose)
  sync()
  detail(p)
}
// Start from a place, or from the middle of the 3D view.
function walkFrom(p) {
  leave()
  if (p) Object.assign(s, { x: p.pose[0], z: p.pose[1] })
  startWalk({ place: p })
}
// An explicit destination takes priority. Panning the map never prepares
// every place that happens to pass through the middle of the screen.
function expectWalk() {
  if (!world) return
  if ((s.mode === 'map' || s.mode === 'aerial') && !onFoot() && views.selected) {
    const [x, z] = views.selected.walk || views.selected.pose
    return world.expectWalk(x, z)
  }
  const start = views.spot || (startsAtDoor(s) && !route && !walkSpot() && firstStep)
  world.expectWalk(start?.x, start?.z)
}
// Where something is, marked on the map for as long as that stays open. Nothing on a walk points
// the way there, because finding it by the land is the game.
function showOnMap({ x, z, name }) {
  switchMode('map')
  views.marked = { x, z, name }
  mapAround([x, z, x, z])
}
// The map around a box in metres (left, top, right, bottom), with the walker in the picture as well and
// close enough to see the paths.
function mapAround([left, top, right, bottom]) {
  const at = walkSpot()
  if (at) [left, top, right, bottom] = [Math.min(left, at.x), Math.min(top, at.z), Math.max(right, at.x), Math.max(bottom, at.z)]
  Object.assign(chart.view, { x: (left + right) / 2, z: (top + bottom) / 2,
    scale: clamp(Math.min((innerWidth - 170) / (right - left), (innerHeight - 340) / (bottom - top)), .05, 1.1) })
  dirty = true
}
function pickStart(point) {
  sketch?.take(null)
  views.pick(point ? player.start(...point, 25, false, true) : null)
  sync()
  if (views.spot && !quietUI()) el('spawn').animate([
    { translate: '0 -7px', opacity: .6 }, { translate: '0 0', opacity: 1 },
  ], { duration: 180, easing: 'ease-out' })
  startBar()
}
function startBar() {
  const { spot, pickError } = views
  const message = t(pickError || 'Select a spot on the map')
  const origin = walkSpot()
  const distance = spot && origin ? round(hypot(origin.x - spot.x, origin.z - spot.z)) : null
  const hint = distance == null ? tr('Перенести отметку', 'Select to move pin') :
    distance + tr(' м по прямой', ' m straight line')
  const elevation = spot && round(H(spot.x, spot.z))
  const height = spot && `<span aria-label="${elevation}${tr(' м над уровнем моря', ' m elevation')}" role="img">${icon(Mountain, 14)}${elevation}${tr(' м', ' m')}</span>`
  bar.className = 'walkStart glass'
  bar.innerHTML = `<div aria-live="polite"><b>${spot ? (spot.offset ? tr('Ближайшее свободное место', 'Nearby open ground') : streetName(world.roads.street(spot.x, spot.z)) || tr('Точка старта', 'Starting point')) : message}</b>
    <small>${spot ? height + ' · ' + hint : icon(Hand, 14) + tr('Сдвиньте или приблизьте карту', 'Pan or zoom for precision')}</small></div>
    ${spot ? '<button class="pill accent" id="confirmWalk">' + icon(Footprints, 16) + t('Walk here') + '</button>' : ''}
    ${btn('cancelPick', X, 'Cancel selection', 'round')}`
  if (spot) el('confirmWalk').onclick = () => switchMode('walk')
  el('cancelPick').onclick = () => {
    leave({ keepWalk: views.overWalk })
    sync()
    dock()
  }
}
let wantLock = false, lockWorks = false, lockAsked = 0, resumed = false
// For how long somebody has walked on since the cursor was freed.
let strolled = 0
// With a free cursor, a click only takes the mouse back.
function paused() {
  return (lockWorks || resumed) && document.pointerLockElement !== canvas
}
// Whoever plays with a captured mouse or a gamepad has the whole window for the walk.
function syncBare() {
  const app = el('app'), captured = document.pointerLockElement === canvas
  const bare = s.mode === 'walk' && (captured || padded && !route && !modal.open && !menuOpen())
  if (app.classList.contains('locked') === bare) return
  app.classList.toggle('locked', bare)
  // Taking the mouse back only changes the controls. The lock handler
  // refreshes the aiming mark even if a gamepad already hid the menus.
  if (!captured || !bare) dirty = true
}
// Keys and mouse, or a gamepad: whatever has been touched last.
function playWith(pad) {
  if (padded === pad) return
  padded = pad
  document.documentElement.classList.toggle('padded', pad)
  lines.reword()
  syncBare()
  dirty = true
}
// Whoever has freed the cursor in a walk, or refreshed the page, is told how to get back into the view.
// Those who just walk on do without the mouse, and nothing stands in their view any longer. Before the
// first click the same line says what the click is for. It is the only prompt for a free cursor.
function syncGoOn() {
  const node = el('goOn'), before = finePointer() && !lockWorks && !resumed && document.pointerLockElement !== canvas
  const show = s.mode === 'walk' && (before || paused() && strolled < .7) && !route && !modal.open && !padded && performance.now() - lockAsked > 600
  const words = before ? t('Click the view to look around') : tr('Щёлкните, чтобы продолжить', 'Click to go on') +
    (friends.active ? '' : tr(' · Esc — главное меню', ' · Esc for main menu'))
  if (show && node.textContent !== words) node.textContent = words
  if (show === node.hidden) node.hidden = !show
}
function lockMouse(tries = 5) {
  if (!finePointer() || !cursor.request()) return
  wantLock = true
  lockAsked = performance.now()
  look.reset()
  captureMouse(canvas).catch(() => {
    cursor.denied()
    if (!wantLock || s.mode !== 'walk' || modal.open || document.pointerLockElement) return
    // Chrome refuses a new capture for about a second after Esc. Wait it out.
    if (tries) setTimeout(() => wantLock && s.mode === 'walk' && !modal.open && lockMouse(tries - 1), 320)
    else {
      resumed = false
    }
  })
}
function lookout(point) {
  leave()
  views.enter('aerial')
  Object.assign(s, windowView(point, H, innerWidth / innerHeight))
  folded = true
  sync()
  dock()
  dirty = true
}
function openLocation() {
  if (friends.acceptLink()) return
  if (location.hash === '#map') return switchMode('map')
  const metre = /^#route=(\d+(?:\.\d+)?)$/.exec(location.hash)
  if (onFoot() && !location.hash.startsWith('#walk=')) return
  if (world && metre) {
    beginRoute({ d: Number(metre[1]), playing: false, foot: true })
    Object.assign(s, route.update(0))
    return
  }
  if (world && location.hash.startsWith('#view=')) {
    const place = places.find((p) => p.id === location.hash.slice(6))
    if (place?.lookout) lookout(place.lookout)
    else if (place) visit(place, { showCard: true })
    return
  }
  if (!world) return
  const view = readWalkLink(location.hash)
  if (!view) return
  const position = player.start(view.x, view.z, 25, view.upper, true, view.stairStep)
  if (position.error) return tell(position.error)
  travel({ ...view, x: position.x, z: position.z })
}
function travel(position, capture = false) {
  s.passenger = null
  leave()
  startWalk({ position, capture })
  if (s.mode === 'walk') friends?.arrived()
}
function startHost() {
  if (s.mode !== 'walk') {
    if (s.mode === 'map' && !views.spot && !views.selected && !walkSpot()) {
      const at = player.start(chart.view.x, chart.view.z, 110, false, true)
      if (at.error) {
        modal.close()
        tell(at.error)
        return false
      }
      views.spot = at
    }
    switchMode('walk', false)
  }
  return s.mode === 'walk'
}
function startWalk({ place, position, capture = true } = {}) {
  const view = walkView(s, player, {
    place, position, portrait: innerWidth <= innerHeight, lens: walkLens(innerWidth, innerHeight, tuning.lens),
  })
  if (!view) {
    const { x, z } = position ?? s
    Object.assign(chart.view, { x, z, scale: 0.65 })
    views.enter('map')
    pickStart([x, z])
    return
  }
  Object.assign(s, view)
  prompt.clear()
  views.enter('walk')
  outing?.land()
  if (position?.roof) player.standOnRoof(position.y ?? true)
  player.refreshWater()
  sync()
  dock()
  teacher.begin()
  if (capture) lockMouse()
}
// A solo walk stays in memory under the title screen. Only changing games
// or choosing another save needs to load the town again.
const picture = walkPicture()
let pauseMenu, remember
function openMainMenu() {
  if (pauseMenu || modal.open || el('loading') || turningDay) return
  if (friends.active) return openMenu('settings')
  closeMenus()
  wantLock = false
  releaseControls()
  remember()
  ambience.pause(true)
  let visitedSettings = false
  pauseMenu = mainMenu({
    app: el('app'), icon, language: translateGame, multiplayer: !local.length, paused: true,
    settings() {
      visitedSettings = true
      settingsPage()
    },
    dialogue: ambience?.recentDialogue?.length ? { title: dialogueTitle, read: readDialogue } : undefined,
    save(refresh) {
      friends.saves()
      modal.addEventListener('close', refresh, { once: true })
    },
    discard: discardStory,
    begin() {
      pauseMenu = null
      // Let the first input share the next view instead of queuing a
      // stationary redraw on the very frame the menu comes down.
      if (s.mode === 'walk') picture.cover()
      if (visitedSettings) freezes.resumeFromSettings()
      ambience.pause(false)
      dirty = true
      if (s.mode === 'walk' && finePointer()) lockMouse()
    },
  })
}
// What Back would step out of, from the view up to the window on top of it.
const stepsIn = () => [
  s.mode !== (onFoot() ? 'walk' : 'aerial') || route || views.selected || s.orbitFov,
  views.overWalk && !onFoot(),
  s.mode === 'map' && views.selected,
  s.mode === 'map' && guide.searching,
  s.picking || sketch?.tool,
  belt.opened,
  menuOpen(),
  modal.open,
  el('inviteQR')?.open,
  phone.deep,
  phone.isOpen() && inspector?.active,
].filter(Boolean).length + (pauseMenu?.depth ?? 0)
// Step back once: out of a card, back from the map, off the route.
function stepBack() {
  if (s.mode === 'map' && guide.searching) guide.dismiss()
  else if (s.picking) el('cancelPick').click()
  else if (sketch?.tool) sketch.take(null)
  else if (belt.opened) belt.hide()
  else if (s.mode === 'walk') switchMode('aerial')
  else if (views.selected) closePlace()
  else if (views.overWalk) switchMode('walk', false)
  else reset()
}
function switchMode(request, capture = true) {
  closeMenus()
  const mode = allowedMode(request)
  if (!mode) return
  if (!world && mode !== 'map') return tell('3D needs WebGL 2. The map and pictures are available.')
  if (mode === 'photo') return openPhoto(photo)
  if (mode === s.mode && !route && !views.selected) {
    if (mode === 'walk' && capture) lockMouse()
    return
  }
  if (mode === 'walk') return enterWalk(capture)
  if (mode === 'map') {
    if (s.mode === 'map' && views.selected) return closePlace()
    enterMap()
  } else {
    if (s.mode === 'map' && views.selected) return visit(views.selected, { showCard: true })
    const frame = aerialFrame(s, chart.view, route) ?? pose(home())
    leave()
    Object.assign(s, frame)
    views.enter('aerial')
  }
  sync()
  dock()
}

// Opening the map stops a slide or a hook pull. Check before it does,
// then again when the walker asks to return.
const returnBlocked = (ticket = false) => returnObstacle(s, player, aid?.status().health, fort?.carrying(), ticket)
function rideRoom(home) {
  if (turningDay || friends.waiting) return
  const trip = foldRoom(s, bag, player, friends.others, friends.slot, home, returnBlocked('proof'))
  if (!trip || trip.error) return trip?.error
  if (foldTool(s.food)) putInHand(null, 'stow')
  if (modal.open) modal.close()
  travel({ ...trip.at, flashlight: s.flashlight, fov: s.fov, autoLens: s.autoLens })
  friends.moved(true)
  ambience.forage('rustle', s, .55)
}
let blockedOnEntry, blockedInBag, freightBlocked
function rideInParcel(blocked = freightBlocked) {
  if (friends.waiting || turningDay) return
  const ride = boardFreight(s, bag, collectionBins, player, friends.others, blocked || returnBlocked('freight'), friends.slot)
  if (ride.error) return ride.error
  if (s.paper === 'freight') putInHand(null, 'stow')
  modal.close()
  travel({ ...ride.at, flashlight: s.flashlight })
  s.passenger = { id: 'freight', source: ride.source, yaw: ride.at.yaw, left: 4 }
  friends.moved(true)
  ambience.forage('clunk', s)
  tell(tr('Тара возвращена. Содержимое может выйти.', 'Packaging returned. Contents may disembark.'), 3800)
}

function openCopy() {
  if (!views.overWalk || s.mode !== 'map' || !bag.counterfoil || !mapEquipped(bag) || friends.waiting || turningDay) return
  dialog(`<h2>${icon(MapPin, 17)}${titleOf(mapperId)}</h2><div class="copyPage">${copyPaper(s, bag)}</div>`, 'copyDesk')
  modal.setAttribute('aria-label', copyTitle())
  modal.querySelector('.copyPage').onclick = e => {
    const button = e.target.closest('[data-copy-stop]')
    if (button) handleCopy(button, true)
  }
}

function mapArrival() {
  if (!aid?.mapArrival()) return false
  tell(tr('Карта доставила вас дважды. Посидите на скамейке, пока не останется один.',
    'The map delivered you twice. Sit on a bench until there’s only one of you.'), 4200)
  return true
}

function handleCopy(button, map = false) {
  if (friends.waiting || turningDay || !modal.open || !modal.contains(button) ||
    (map ? !views.overWalk || s.mode !== 'map' : s.mode !== 'walk')) return
  const sheet = button.closest('.copyPaper'), action = button.dataset.copyStop
  const refresh = () => {
    const parent = sheet.parentElement
    sheet.outerHTML = copyPaper(s, bag, action === 'ask')
    parent.querySelector('[data-copy-stop]')?.focus({ preventScroll: true })
  }
  if (action === 'ask' || action === 'cancel') return refresh()
  const blocked = (map ? blockedOnEntry : blockedInBag) || returnBlocked()
  const walker = map ? { ...s, ...walkSpot(), mode: 'walk' } : s
  const result = useCopy(action, sheet.dataset.copyKey, walker, bag, player, friends.others, blocked)
  if (result.error) {
    sheet.querySelector('[role=status]').textContent = result.error
    return
  }
  drawPins = pins()
  dirty = true
  if (result.copied && !map) receivePaper('carbonCopy')
  if (result.at) {
    modal.close()
    travel({ ...result.at, flashlight: s.flashlight }, map)
    s.passenger = { id: 'carbon', x: s.x, z: s.z, yaw: s.yaw, left: 4 }
    friends.moved(true)
    ambience.forage('clunk', s)
    if (!mapArrival()) tell(tr('Копия погашена. Оригинал на месте.', 'Original delivered. Duplicate destroyed for your safety.'), 3300)
  } else {
    ambience.forage('rustle', s)
    refresh()
  }
}

function returnTo(id, via) {
  const map = via === 'map', rail = via === 'rail'
  if (friends.waiting || turningDay || (map ? !views.overWalk || s.mode !== 'map' : s.mode !== 'walk')) return
  if (rail && (bag.railway !== 3 || !bag.neural || id !== 'station' && id !== 'home')) return
  const blocked = (map ? blockedOnEntry : blockedInBag) || returnBlocked()
  if (blocked) return blocked
  const at = returnLanding(id, bag, player, friends.others, friends.slot, s)
  if (!at) return tr('Здесь пока нельзя встать.', 'No safe place to stand here right now.')
  const previous = bag.seatReturn
  if (rail && id === 'station') {
    const problem = coach.reserve(player, at)
    if (problem) return problem
  }
  travel({ ...at, flashlight: s.flashlight }, map)
  if (!previous && bag.seatReturn) {
    ambience.forage('clunk', s, .65)
    tell(tr('Вагон 01 · Место посадки забронировано.', 'Coach 01 · Boarding spot reserved.'))
  }
  const pass = rail || map && !mapEquipped(bag) && bag.railway === 3 && (id === 'station' || id === 'home')
  if (!pass) mapArrival()
  bag.learn(pass ? 'rail' : 'map')
  const summit = returnStop(id, bag)?.summit
  if (summit && s.mode === 'walk') {
    s.passenger = { id: summit, yaw: at.yaw, left: 4 }
    ambience.forage('clink', s, .65)
  }
}

function enterMap() {
  if (onFoot() && s.mode === 'walk') blockedOnEntry = returnBlocked()
  const frame = mapFrame(s, views.selected, route, onFoot() ? mapper.squares : null)
  const showNews = !views.selected
  leave({ keepWalk: s.mode === 'walk' })
  teacher?.did('map')
  guide.reset()
  chart.home()
  views.enter('map')
  if (frame) Object.assign(chart.view, frame)
  // Friends have drawn something, and that is what the map was opened for.
  if (showNews && sketch?.unseen) mapAround(sketch.unseen)
}

function enterWalk(capture) {
  // At a route stop or in a panorama, step into the view being shown.
  if (route || s.mode === 'photo') {
    const { x, z, yaw, pitch } = route ? trip.pose(route.d, H, true) : photoPosition(s, local[photo])
    return travel({ x, z, yaw, pitch: clamp(pitch, -1.5, 1.5), stairStep: 0 }, capture)
  }
  if (views.canResume(route)) {
    if (!views.overWalk) return travel(walkSpot(), capture)
    leave({ keepWalk: true })
    views.enter('walk')
    prompt.clear()
    // The phone may have turned or the lens setting changed over the map.
    s.walkLens = walkLens(innerWidth, innerHeight, tuning.lens)
    if (s.autoLens) s.fov = s.walkLens
    el('app').classList.toggle('binoculars', !!s.binoculars)
    sync()
    dock()
    if (capture) lockMouse()
    return
  }
  const { selected: place, spot } = views
  if (s.mode === 'map' && !spot && !place) return pickStart([chart.view.x, chart.view.z])
  leave()
  if (s.mode === 'map') {
    [s.x, s.z] = spot ? [spot.x, spot.z] : place.pose
    s.yaw = world.roads.direction(s.x, s.z, s.yaw)
  } else if (!place && startsAtDoor(s)) Object.assign(s, firstStep)
  startWalk({ place, capture })
}
function setTV(elapsed, set) {
  world.tv[set].power(powered(s) ? elapsed : null)
  dirty = true
}
function switchTV(on, set) {
  setTV(on ? 0 : null, set)
  friends.switchTV(on, set)
}
// Whatever was on goes off with the power. Lamps look at the mains by themselves.
function blackOut() {
  for (const set of ['study', 'lounge']) if (world?.tv[set].on) world.tv[set].power(null)
  if (pc?.on) pc.fail()
}
// What there is only one of is never lost. My own binoculars, a hidden cassette that I have found
// and a spray can are with me, or lie in my own town where I left them. Otherwise, as when a friend's
// town or the last day is over, they come back: the cans to their hiding places, the rest to the bag.
// Not while I am `away` on a walk, where they may lie as well.
function keepsakes({ items, home }, away) {
  const things = items.map(text => JSON.parse(text)), lies = new Set(things.map(i => i.k)), inside = readDeck(home.tape)?.deck.tape
  for (const { id } of cans) bag.cans.has(id) || lies.has(id) ? spray?.take(id) : spray?.bring(id)
  if (away) return
  if (!bag.lenses && !things.some(i => i.k === 'lens' && !i.by)) bag.takeLens()
  for (const id of starterTools) if (!bag.owned(id) && !things.some(i => i.k === id && !i.by)) bag.takeWear(id)
  for (const id of bag.noted.tapes) if (!bag.portions(id) && !lies.has(id) && tapeNumber(id) !== inside) bag.buyFood(id)
  for (const id of bag.noted.devices) if (!bag.portions(id) && !lies.has(id)) bag.buyFood(id)
}
// Whoever lies in one of the beds of the flat can sleep until the next morning.
let lids, abed = false
const inBed = () => !!s.seat?.lying && !s.seat.woken && !s.seat.fallen && !s.seat.snow && s.stairStep === flatStep
// The town changes hands only behind closed eyelids. An automatic dawn
// comes from the host. A player choosing to sleep early still asks everyone.
let turningDay = false
function nightPasses(turn, automatic, resumedDay) {
  turningDay = true
  const beforeDay = s.watch?.day, beforeShift = s.discoveries
  const next = dawnConditions(s, friends.others)
  lids.night(() => {
    turningDay = false
    if (turn() === false) return
    const lead = !resumedDay && friends.schedulesBlasts
    if (story() && !resumedDay) music.dawn()
    strands?.clear()
    care?.clear()
    aid?.dawn()
    bag.forgetHunts()
    wild.regrow()
    if (s.watch) {
      closeMenus()
      if (modal.open) modal.close()
      letGo()
      putInHand(null)
      handoff?.dawn()
      campfire?.dawn()
      ropes?.dawn()
      snowmen?.dawn()
      tea?.dawn()
      bag.nextDay(s)
      kitchen?.dawn()
      selection.clear()
      s.pack = bag.pack
      if (!s.neural) delete s.helmet
      delete s.packedHelmet
      for (const { id } of cans) spray?.bring(id)
      s.worn.length = 0
      remedy.clear()
      if (s.flashlight) toggleFlashlight()
      if (lead) {
        s.watch.dawn(!friends.visiting)
        const result = advanceSample(beforeShift, beforeDay, s.watch.day)
        if (result) friends.discover(result)
      }
      // Travel clears a fall, a climb, swimming, a ride and other motion
      // before putting the walker in bed. The eyelids already have a timer.
      wakeAtHome(friends.active ? friends.slot : undefined)
      keepPlace(views.checkpoint(player))
    }
    if (lead) {
      for (const set of ['study', 'lounge']) if (world.tv[set].on) switchTV(false, set)
      for (const [key, value] of Object.entries(next)) {
        if (s[key] === value) continue
        s[key] = value
        if (!friends.visiting) savePreference(key, value)
        friends.changeCondition(key, value)
      }
      showConditions()
    }
    if (!resumedDay) ambience.yard({ kind: 'cock', x: s.x + 70, z: s.z - 40, take: 0 })
    dirty = true
  })
}
function wakeAtHome(slot) {
  const seat = studyWake(slot)
  if (seat) {
    travel({ ...seat.exit, stairStep: flatStep, yaw: seat.lookYaw })
    player.rest(seat)
    // The group is already lying down when the room comes into view.
    s.seatMotion = null
    return
  }
  travel(bedside)
  const bed = player.seatAction([])
  if (bed?.lying) player.toggleSeat(undefined, { ...bed, woken: true })
}
function inOwnBed(loading = false) {
  wakeAtHome()
  // Nobody walked up to the pillow on a fresh start. Prepare the view
  // from the bed itself, keeping the ordinary glide for getting up.
  if (loading) s.seatMotion = null
  lids.open(loading)
}
// From the bed or the menu. With a friend's question open it is a yes.
function fallAsleep() {
  closeMenus()
  const { question } = friends
  if (question) return question.answered || friends.answer(true)
  abed = inBed()
  lids.doze(() => friends.propose())
}
// Snow on the screen, and the hiss that goes with it.
function tapeFailed(at) {
  if (ambience.enabled) ambience.forage('fuzz', at)
  dirty = true
}
const walkEye = () => player.surface(s.x, s.z) + eyeHeight(s)
const samovar = samovarPlay({ s, bag, eye: walkEye, offBy, sound: (...args) => ambience.forage(...args) })
const direct = directLine({ s, bag, eye: walkEye, offBy, sound: (...args) => ambience.forage(...args) })
const tare = tarePlay({ s, bag, eye: walkEye, offBy, travel, visit: slot => friends.visit(slot),
  blocked: () => returnBlocked('freight'), sound: (...args) => ambience.forage(...args) })
const teaLift = teaLiftPlay({ s, bag, eye: walkEye, offBy, travel, sound: (...args) => ambience.forage(...args) })
const coach = coachPlay({ s, bag, eye: walkEye, offBy, travel,
  blocked: () => returnBlocked('coach'), sound: (...args) => ambience.forage(...args) })
const siding = sidingPlay({ s, bag, eye: walkEye, offBy, sound: (...args) => ambience.forage(...args),
  onProof() { drawPins = pins() },
})
const loadTray = hatchPlay({ s, eye: walkEye, offBy, sound: (...args) => ambience.forage(...args) })
function trailTarget() {
  if (bag.tishkaTrail === wholeTrail || s.mode !== 'walk' || s.tear || s.wave || s.binoculars || s.swimming || player.climbing) return
  const mark = tishkaTarget(s, player.surface)
  if (mark && !(bag.tishkaTrail & trailBit[mark.id])) return mark
}
function pickupTarget() {
  return friends && (tosses?.aimed() ?? nearbyThing(friends.drops, s, player, friends.slot) ?? tosses?.top())
}
const selection = handHistory(s, bag)
// It was put on, or given away. What has just been thrown stays in the hand
// until the arm has swung.
const lostApparel = () => s.apparel && !inPocket(bag, s.apparel) && !(s.fling < Infinity)
function putInHand(item, pickup, origin, temporary = false) {
  if (item && s.seat?.play) playground.leave()
  if (item && s.seat?.cycle) cycling.park()
  if (s.binoculars) lowerLens()
  friends.stopWave()
  campfire?.release()
  // The lens and snowballs can also change hands outside this function.
  selection.sync()
  if (item === 'laser') s.laserOn = true
  else stowLaser()
  snow.takeInHand(item, pickup, origin)
  selection.sync(temporary)
  if (!temporary && (s.paper || s.food && (pickup === 'pocket' || pickup === 'swap')))
    bag.rememberItem(s.paper || s.food)
  meals?.held()
  if (pickup === 'reach' && origin && !origin.caught) {
    const touch = gripSound(item, s.foodLeft)
    if (touch) {
      const { x, z } = origin
      snow.onGrip(() => ambience.forage(touch.kind, { x, z }, 1, touch))
    }
  }
  tosses?.changed()
  nibbling = false
  syncNozzle()
  dirty = true
}
// Take something out, or put it away, and show what else there is.
function take(item, gained, origin) {
  const before = s.food ?? heldItem(s)
  const pickup = gained ? 'reach' : !item ? 'stow' : before && before !== item ? 'swap' : 'pocket'
  putInHand(item, pickup, origin)
  const after = s.food ?? heldItem(s)
  if (!gained && before !== after) ambience.forage(after ? 'drawItem' : 'stowItem', s)
  belt.show(item ? 2400 : 1500, gained)
}
function receivePaper(id, origin, data) {
  if (!story() || !isPaper(id) || turningDay || s.mode !== 'walk') return false
  const fresh = !bag.hasPaper(id) || id === 'printout' && !!bag.queuedPrint
  if (fresh && !bag.takePaper(id, data)) {
    tell(tr('Не удалось взять листок. Попробуйте ещё раз.', 'Couldn’t take the paper. Try again.'))
    return false
  }
  if (fresh || s.paper !== id) {
    ambience.forage('rustle', origin ?? s)
    take(id, fresh || origin ? { [id]: 1 } : undefined, origin)
  }
  return true
}

function paperAction(id, back) {
  if (!story() || turningDay || friends.waiting || s.mode !== 'walk' || !bag.hasPaper(id)) return
  return claimPaperAction(id) ?? travelPaperAction(id, back) ?? worksPaperAction(id)
}

// One control holds the current action. A different button can come up
// over the canvas without casting the rod or stopping a meal.
let usingButton
function letGo() {
  usingButton = undefined
  nibbling = false
  meals?.release()
  campfire?.release()
  snow?.releaseSparkler()
  spray?.release()
  angels?.release()
  fishing?.rest()
}
// The button or finger is up. A ball flies then, and everything else stops.
function endPress(button) {
  throwIt(button)
  if (usingButton !== button) return
  if (fishing?.release()) dirty = true
  letGo()
}
function cancelPress(button) {
  tosses?.cancel(button)
  if (usingButton === button) letGo()
}
// Only an exact item ever reaches the hand. A shortcut, the wheel and
// the belt all start at the same picture, including for a mixed slot.
function openStack(slot) {
  if (canThrow() && !route && !menuOpen() && !turningDay && !s.tapes) picker.open(slot)
}
function toggleItem(id) {
  if (world.cats.petting) return
  if (isPaper(id)) return bag.hasPaper(id) && take(s.paper === id ? null : id)
  if (isApparel(id)) return inPocket(bag, id) && take(s.apparel === id ? null : id)
  if (isFind(id)) return take(s.finds === id ? null : id)
  if (isFood(id)) return take(s.food === id ? null : id)
  if (heldItem(s) === id) return take(null)
  if (isCan(id)) return holdCan(id)
  // Nothing left of that. The bar shows what there is.
  if (id === 'snowball' ? !s.hasSnowball : isCracker(id) ? !bag.crackers(id) : !bag[id === 'lens' ? 'lenses' : id]) return belt.show()
  take(handItem(id))
}
const handItem = id => id === 'rockets' ? 'rocket' : id === 'sparklers' ? 'sparkler' : id
function finishTool() {
  const item = handItem(selection.recall())
  putInHand(item, item ? 'swap' : 'stow')
}
function releasePocketItem(id) {
  if (selection.temporary === id) finishTool()
}
const canUseTool = () => canThrow() && !turningDay && !s.crackerLit && !tosses.charging &&
  !(s.fling < Infinity) && !s.tapes && !underMe() && !s.seat?.cycle && !s.seat?.play
// E may use a tool from any pocket. Never interrupt an ongoing action or
// replace the player's selection just to display a prompt.
function canUsePocketTool(id) {
  return bag.portions(id) > 0 && handsAvailable()
}
function handsAvailable() {
  return canUseTool() && !friends.waiting && !selection.temporary && !s.binoculars && !s.cast && !s.offer && !s.tied &&
    !s.ride && !s.hold && !s.hang && !s.onShoulders && !s.swimming && !player.climbing &&
    !s.handoff && !(s.laying < layTime) &&
    !s.sparkTime && !s.spraying && !s.roasting && !s.wave && !s.laserOn && !tosses.usingItem &&
    (!s.line || s.line.stage === 'ready') && !player.reeling
}
function useNeck() {
  if (!canUseTool()) return
  if (s.binoculars || s.gear.neck === 'lens' || !s.gear.neck && s.lens) return useLens()
  if (s.gear.neck !== 'whistle' || s.swimming || player.climbing || meals.eating()) return
  if (s.food !== 'whistle') putInHand('whistle', 'pocket', undefined, true)
  if (meals.use()) dirty = true
  else if (selection.temporary === 'whistle') finishTool()
}
function swapHand() {
  if (!canThrow() || turningDay || s.crackerLit || tosses.charging || s.fling < Infinity || s.tapes) return
  if (s.laserOn) return toggleLaser()
  const id = selection.recall()
  if (id) toggleItem(id)
  else if (heldItem(s)) take(null)
}
function holdCan(id, pickup, origin) {
  putInHand(id, pickup, origin)
  belt.show(2400)
  // Not for one that only goes by under the wheel.
  setTimeout(() => s.can === id && ambience.rattle(), 1000 * canRest)
}
let capShown = 0
// Swap the cap for a thinner or wider line.
function changeNozzle(by) {
  if (!s.can || modal.open || !spray.change(by)) return
  ambience.capClick()
  // The ring around the crosshair shows the new width, even in the open.
  capShown = performance.now() + 1200
  setTimeout(() => { dirty = true }, 1250)
  syncNozzle()
  dirty = true
}
function syncNozzle() {
  const button = el('nozzle')
  button.hidden = s.mode !== 'walk' || !s.can
  if (button.hidden) return
  const { nozzle } = spray
  button.dataset.size = nozzle
  button.title = tr(...nozzles[nozzle].name)
  button.setAttribute('aria-label', tr('Толщина линии: ', 'Line width: ') + button.title.toLowerCase())
  button.style.setProperty('--paint', '#' + cans.find(c => c.id === s.can).paint.toString(16).padStart(6, '0'))
}
// Friends see at once what is no longer worn, and what it did stops with it.
function gearMoved() {
  s.pack = bag.pack
  flashlightButton()
  showCompass()
  friends.moved(true)
  phone?.refresh()
  dirty = true
}
// Lay down what is in the hand, or something straight from the bag.
function putDown(id, packed = false) {
  if (s.mode !== 'walk' || world.cats.petting) return
  if (!id && s.apparel) {
    id = s.apparel
    packed = true
  }
  if (!isApparel(id) && !isPaper(id) && (s.tapes || (id ?? s.food) === deckId)) return putDeck()
  if (!id && !heldItem(s)) return belt.show()
  if ((id ?? s.food) === 'thermos' && bag.thermosReserved) return tell(tr('Передаём чай…', 'Sending tea…'))
  const done = tosses.put(id, packed)
  if (done === 'full' || done === 'nowhere') refuse()
  if (isLooseWear(done)) gearMoved()
  if (done) dirty = true
  return done
}
// A mouthful straight from the bag. The rest of it stays in the hand.
function consume(id) {
  if (id === 'whistle' && s.gear.neck === id) return useNeck()
  if ((s.finds ?? s.food) !== id) take(id)
  primaryAction('bag')
  letGo()
}
function shop(stock, origin) {
  const result = meals.buy(stock, origin)
  if (!result) return
  dirty = true
  if (result === 'full') return refuse()
  if (result === 'owned') return tell(tr('Уже есть в инвентаре.', 'You already have one.'))
  if (result === 'offline') return tell(tr('Не удалось сохранить покупку. Деньги остались у тебя.', 'Could not save the purchase. No money was taken.'))
  if (result === 'poor') return tell(tr('Не хватает ', 'You need another ') + money(stock.ware.price - bag.roubles) +
    tr('. Поищи купюры на улице.', '. Look for banknotes outside.'))
  reachOut()
  if (story() && stock.ware.price) tell('−' + money(stock.ware.price) + ' · ' + tr('Баланс ', 'Balance ') + money(bag.roubles))
  belt.show(2400, { [result]: 1 })
}
function cook(what) {
  const result = kitchen.use(what)
  if (!result) return
  if (result.missing) return phone.open('cookbook')
  dirty = true
  if (result === 'full') return refuse()
  belt.show(2400, result.taken ? { [result.taken]: 1 } : {})
}
function serveTea() {
  const result = tea.use()
  if (!result) return
  dirty = true
  if (result === 'full') return refuse()
}
function tend(what) {
  const result = campfire.use(what)
  if (!result) return
  dirty = true
  if (result.no) return refuse()
  belt.show(result.gained ? 2400 : 1500, result.gained && { [result.gained]: 1 })
}
function gather(plant, origin) {
  const result = wild.pick(plant)
  if (!result) return
  dirty = true
  if (result === 'full') return refuse()
  if ((s.finds ?? s.food) !== result) putInHand(result, 'reach', origin)
  else snow.gatherMore(origin)
  belt.show()
}
function useWater(what) {
  // Leave the selection alone when drawing water. Washing still needs bare hands.
  if (what.act === 'on' && what.tap !== 'shower' && heldItem(s) &&
    !(what.tap === 'sink' && canTopUp(bag))) putInHand(null)
  if (plumbing.use() !== 'bathe') return
  el('status').hidden = true
  standStill()
}
// A plantain leaf goes on your own hand, or else on the friend you are looking at.
function layLeaf() {
  const result = remedy.lay()
  if (result === 'well') {
    const to = pals.target()
    if (to?.act === 'leaf') pals.use(to)
    else refuse()
  }
  if (result) dirty = true
}
function takeOffBurs() {
  const count = wild.pullOff()
  if (!count) return
  take('burs', { burs: count })
}
function takePack(kind) {
  // Centres of the five trays on the upstairs counter, as in sunStock.
  const stand = kind === 'poppers' ? popperStand : isCracker(kind) ? crackerStand : rocketStand
  const side = kind === 'poppers' ? 0 : kind === 'petards' || kind === 'rockets' ? -.224 : .224
  const [x, z] = shopPoint(stand.x + side, -stand.d)
  const origin = { x, y: sunFloor(x, z, true) + (stand === rocketStand ? 1.26 : 1.32), z }
  if (kind === 'poppers') {
    let got = 0
    while (got < popperPack && meals.stow(popperId)) got++
    return got ? take(popperId, { [popperId]: got }, origin) : refuse()
  }
  if (!fits(s, bag, ...(isCracker(kind) ? [kind] : ['rockets', 'sparklers']))) return refuse()
  if (isCracker(kind)) {
    const { pack } = crackerKinds[kind]
    bag.takeCrackers(kind, pack)
    return take(kind, { [kind]: pack }, origin)
  }
  const { pack } = rocketStand
  bag.takeRockets(pack)
  bag.takeSparklers(pack)
  take(kind === 'rockets' ? 'rocket' : 'sparkler', { rockets: pack, sparklers: pack }, origin)
}
// The host can confirm a catch after the object has already flown on. A rejected
// placement has no physical pickup, and may not even have a position.
function dropOrigin(thing) {
  if (thing.asked != null && thing.asked < thing.time) return ground(along(thing, thing.asked, {}), thick)
  const half = thing.k ? sizeOf(thing.k, thing.r, thing.n, s.season === 3).high / 2 : rocketGrip
  return ground(thing, thing.w ? .65 * half : half + (thing.lift ?? 0))
}
// Something thrown or put down is in the bag now, whoever it came from.
function pickedUp(thing, returned = false, required = false) {
  const result = tosses.collect(thing, returned, required)
  if (!result) return false
  const { item, gained, burning, equipped } = result
  if (isCan(item)) spray?.take(item)
  if (isLooseWear(thing.k)) {
    gearMoved()
    if (returned) return
    if (equipped) return tell((isHat(thing.k) ? tr('На голове · ', 'Wearing · ') : tr('Надето · ', 'Wearing · ')) + titleOf(thing.k))
  }
  // Handed over or caught while there is something else in the hand.
  if (heldItem(s) && !burning && (thing.to !== undefined || thing.asked !== undefined)) return belt.show(2400, gained)
  const spot = returned || !item || thing.x == null ? undefined : world?.pickupOrigin?.(thing) ?? dropOrigin(thing)
  // A catch or handover has its own contact sound.
  const origin = spot && (thing.to !== undefined || thing.asked !== undefined) ? { ...spot, caught: true } : spot
  if (isCan(item)) holdCan(item, 'reach', origin)
  else take(item, gained, origin)
  if (burning) s.sparkTime = burning
}
function pickUp(id) {
  const reason = tosses.refuses(friends.drops.get(id))
  if (reason === 'unlinked') return tell(tr('Прибор не отвечает. На корпусе — 7–20.', 'The device is silent. Stamped on the case, 7–20.'))
  if (reason) return refuse()
  friends.pickUp(id)
}
const canThrow = () => s.mode === 'walk' && !modal.open && !world.cats.petting
// Nobody throws what they are sitting on.
const underMe = () => !!s.ride && food(s.food)?.way === 'sled'
// The cassette player and its cassettes, in the hand or in front of you.
function tapes(done) {
  if (done === 'refused') return refuse()
  if (done) dirty = true
  return done
}
// Look for another cassette, or go on to the next one.
const leafTapes = by => tapes(music.flip(by))
// A tap puts it down, and a longer press throws it like anything else.
function putDeck() {
  tapes(s.tapes ? music.cancel() : music.put())
}
// Play or stop it, wherever it is within reach: in the hand, in the bag or beside you.
const playMusic = () => tapes(music?.toggle())
function examine() {
  if (!canThrow() || route || turningDay || underMe() || menuOpen()) return
  if (canInspect(s)) inspector.open()
  else if (!heldItem(s)) belt.show()
}
// Context actions for the quick selection bar.
function beltActions(manual) {
  const actions = heldActions()
  // A deliberate tap on the backpack also offers the middle-click action.
  if (!manual || finePointer()) return actions
  const { neck } = s.gear
  if (neck) actions.push({ shape: neck === 'lens' ? Binoculars : Megaphone, name: titleOf(neck), run: useNeck })
  return actions
}
function heldActions() {
  if (s.paper || s.apparel) return [{ key: lastHand() === 'pad' ? 'RT' : 'R', shape: Scan, name: tr('Осмотреть', 'Inspect'), run: examine }]
  if (!music?.mine()) return []
  const held = s.food === deckId, touch = !finePointer(), pad = lastHand() === 'pad', { on } = s.deck
  return [
    (held || on || touch) && { key: pad ? held ? 'RT' : '▸' : 'P', shape: on ? Square : Play, name: on ? tr('Остановить', 'Stop') : tr('Включить', 'Play'), run: playMusic },
    held !== touch && music.choices().length > 0 && { key: pad ? '◂ ▸' : 'K', shape: CassetteTape, name: tr('Кассета', 'Cassette'), run: () => tapes(music.change(1)) },
    held !== touch && { key: pad ? 'LT' : tr('ПКМ', 'RMB'), shape: ArrowDownToLine, name: tr('Поставить · бросить', 'Put down · throw'), run: putDeck },
  ].filter(Boolean)
}
function deckTip(done, back) {
  if (done === 'swap') bag.learn('tape')
  dirty = true
  belt.sync()
  phone?.refresh()
  if (done === 'take') {
    // The bar names its keys too, so it stays a little longer.
    belt.show(3600, { [deckId]: 1 })
  } else if (done === 'fit' || done === 'unfit') {
    // It has another name now, and what was in it is in the bag again.
    belt.show(3600, { [deckId]: 1, ...back && { [back]: 1 } })
  } else if (done === 'given') belt.show(3600, { [deckId]: 1 })
}
// Draw the arm back. A painted line or a stroke of light ends first.
function windUp(button) {
  if (canThrow() && s.tapes) return putDeck()
  if (!canThrow() || underMe()) return
  letGo()
  tosses.press(button)
  dirty = true
}
function throwIt(button) {
  const result = tosses?.release(button)
  if (!result) return
  dirty = true
  if (result === 'full') refuse()
}
// The rod: cast, strike, wind in, and put the fish in the bag.
function useRod() {
  const { id } = fishing.line, result = fishing.press()
  if (!result) return
  dirty = true
  if (result === 'full') refuse()
  else if (result === 'kept') belt.show(2400, { [id]: 1 })
  else if (result === 'ice') {
    refuse()
    tip('frozen', [Snowflake, Fish], tr('Озеро замёрзло. Ищите лунку во льду', 'The lake is frozen. Look for a hole in the ice'))
  } else if (result === 'dry') {
    refuse()
    tip('dry', [Waves, Fish], tr('Рыба в озере', 'The fish are in the lake'))
  }
}
// What to do next, the first few times.
function rodTip(stage) {
  if (fishing?.cue) return
  const hand = lastHand(), press = { keys: tr('ЛКМ', 'Click'), pad: 'RT', touch: tr('Коснитесь', 'Tap') }[hand]
  const hold = { keys: tr('Держите ЛКМ', 'Hold the left button'), pad: tr('Держите RT', 'Hold RT'), touch: tr('Держите палец', 'Hold a finger') }[hand]
  if (stage === 'ready') fishing.line.ice ? hint('icerod', press + tr(' — опустить леску', ' to let the line down'), 3600) : hint('rod', hold + tr(' и отпустите — забросить', ' and let go to cast'), 4200)
  // The right moment is short, so the word comes with it.
  else if (stage === 'bite') hint('strike', press + tr(' — подсечь', ' to strike'), 1600, 3)
  else if (stage === 'playing') hint(fishing.line.ice ? 'icereel' : 'reel', hold + tr(' — тянуть', ' to pull in'), 3000, 2)
  else if (stage === 'caught') hint('catch', press + tr(' — в рюкзак', ' to keep it'), 3600, 2)
}
function syncThrow() {
  el('inspectHeld').toggleAttribute('hidden', !canInspect(s) || underMe() || finePointer())
  const button = el('throw'), force = tosses?.charging ? .06 + .94 * tosses.force : 0, cast = fishing?.line.stage === 'swing' && .06 + .94 * fishing.line.force
  button.toggleAttribute('hidden', s.mode !== 'walk' || underMe() || !!s.tapes || !tosses?.inHand())
  if (!button.hidden) thumbAction(button, s.food === deckId ? 'place' : 'throw')
  el('leaf').toggleAttribute('hidden', s.mode !== 'walk' || s.tapes?.stage !== 'look' || finePointer())
  // Beside a friend or a bench the big button is for them.
  el('mixtape').toggleAttribute('hidden', s.mode !== 'walk' || !!s.tapes || finePointer() || !music?.more())
  for (const [ring, full] of [[button, force], [el('aim'), cast || force]]) {
    if (!full && !ring.classList.contains('power')) continue
    ring.classList.toggle('power', full > 0)
    ring.style.setProperty('--force', full.toFixed(3))
  }
}
function rocketAction(action) {
  if (s.mode !== 'walk' || world.cats.petting || modal.open) return
  if (action === 'sparkler') {
    if (!s.sparkler && !bag.sparklers) return belt.show()
    return take(s.sparkler ? null : 'sparkler')
  }
  const planted = action === 'hold' && fireworkShow.target()
  if (planted || action === 'collect') {
    if (!s.planted.length) return
    const gained = collectRockets(s, bag, planted)
    if (!gained) return refuse()
    dirty = true
    if (planted) return take(rareIds[planted.rare - 1] ?? 'rocket', gained, ground(planted, rocketGrip))
    return belt.show(2400, gained)
  }
  const rare = isRare(s.food) && s.food
  const ready = bag.rockets ? 'rocket' : rareIds.find(id => bag.portions(id))
  if (action !== 'launch' && !ready) return belt.show()
  if (action === 'hold') return take(s.rocket || rare ? null : ready)
  const result = fireworkShow.launch()
  if (!result) return
  if (result === 'empty' || result === 'closer') return belt.show()
  // Under a roof, in the water or with no room for it.
  if (result !== 'planted' && result !== 'lit') return refuse()
  // With the hand empty, the next press lights the rare one that you have just planted.
  if (rare) return putInHand(result === 'lit' ? rare : null)
  // Keep the next one ready, so several can go up in a row.
  putInHand(bag.rockets > 0 && (s.rocket || result === 'planted') ? 'rocket' : null)
}
// Nothing is said when something can't be done here. The hand shows it.
// The ring round the crosshair shakes: these arms have nothing left.
function strain() {
  nudge(el('aim'))
}
function refuse() {
  snow.refuse()
  dirty = true
}
// Everything E could do here. The key and its label both take the answer, so
// they always agree. The first of these goes first, unless it is off to the
// side and something else is right under the crosshair.
const level = () => Math.max(0, Math.abs(s.pitch) - .35)
function offBy({ x, y, z }) {
  const dx = x - s.x, dy = y - walkEye(), dz = z - s.z, c = Math.cos(s.pitch), d = Math.hypot(dx, dy, dz)
  return Math.acos(clamp((-dx * Math.sin(s.yaw) * c - dy * Math.sin(s.pitch) - dz * Math.cos(s.yaw) * c) / (d || 1), -1, 1))
}
const ground = (p, up) => ({ x: p.x, y: (p.y ?? player.surface(p.x, p.z)) + up, z: p.z })
// For what has no middle to look at. It never takes the place of another thing,
// but a seat does when that thing lies well to the side.
const near = .13, roomy = .12
// Keep the point used for aiming with the offer. Only the winning action
// needs projecting, and nothing else in the scene needs a second search.
function located(kind, what, at, allowance = 0) {
  return { kind, what, at, off: Math.max(0, offBy(at) - allowance) }
}
function shelfOffer() {
  const stock = meals?.target()
  return stock && { kind: 'ware', what: stock.ware, stock, at: warePosition(stock), off: 0 }
}
const providers = [
  () => {
    const what = playground?.target()
    if (!what || !handsAvailable()) return
    return located('playground', what, what, .39)
  },
  () => {
    const what = tosses?.basket()
    if (!what || !handsAvailable()) return
    return located('hoop', what, what, .25)
  },
  () => {
    const what = castles?.target()
    if (!what || !handsAvailable() || !s.food && heldItem(s)) return
    return located('sandcastle', what, what, .43)
  },
  () => {
    const what = cycling?.target()
    if (!what) return
    const bike = { ...located('cycle', what, what, .24), subject: what.id }
    if (what.steal) return { ...bike, intent: 'steal' }
    return choices([{ ...bike, intent: 'ride' }, { ...bike, intent: 'pushBike' }])
  },
  () => {
    if (!sledding || !friends.others.length) return
    const what = sledding.target(canUsePocketTool(discId))
    return what && { kind: 'sled', what, off: 0, intent: what.act, subject: friends.visit(what.slot) }
  },
  () => s.food === rodId && fishing?.line.stage === 'caught' && fishing.fishOffer(0, meals.hasRoom),
  () => {
    const what = heavy?.target()
    if (!what) return
    const at = what.at && { ...what.at, y: player.snowGround(what.at.x, what.at.z) + what.y }
    return { kind: 'heavy', what, off: at ? offBy(at) * .5 : 0,
      ...(what.act === 'push' && { at, intent: 'push', subject: what.id }) }
  },
  () => {
    const id = pickupTarget(), item = id && friends.drops.get(id)
    return id && { ...located('action', 'pickup', ground(item, .06)), id }
  },
  () => {
    const id = spray?.target()
    return id && { kind: 'action', what: 'can', id, off: 0 }
  },
  // Look at a handle to move the front, or at the contents to take them.
  () => s.stairStep === flatStep && kitchenTarget(s, walkEye(), offBy),
  () => replyTarget(s, walkEye, offBy),
  () => s.stairStep === flatStep && chairTarget(s, offBy),
  () => s.stairStep === flatStep && drapeTarget(s, walkEye(), offBy),
  () => {
    if (Math.abs(s.x - yardGate.x) > 5 || Math.abs(s.z - yardGate.z) > 5) return
    const what = yardGate.action(s, walkEye(), world?.terrain ?? H)
    return what && { kind: 'fixture', what, at: what.at, off: what.off }
  },
  // A switch often sits right beside a door. It goes first only when it is looked at.
  // How high the eyes are takes some finding out, so this is asked only in the flat.
  () => {
    const what = s.stairStep === flatStep && lampInView(s, walkEye())
    return what && { kind: 'lamp', what, at: what.at, off: what.off }
  },
  // A strip off a poster. It goes before a door beside it only while the poster is looked at.
  () => {
    if (paperwork?.busy) return { kind: 'strip', what: 'busy', off: 0 }
    const what = paperwork?.target()
    return what && { kind: 'strip', what, at: what, off: Math.max(0, Math.min(offBy(what), offBy({ ...what, y: what.y - sheetHalf[1] })) - .12) }
  },
  () => {
    const what = trailTarget()
    return what && located('paw', what, what, .14)
  },
  () => (s.attuned || s.loopMask) && anomalyTarget(s, player, walkEye(), reduced),
  () => calendarTarget(s, walkEye, offBy),
  () => hallClothesTarget(s, bag, walkEye, offBy),
  () => {
    const tab = carbonTarget(s, walkEye, offBy)
    if (tab) return { ...tab, act: carbonAction(s, tab.what) }
  },
  () => threadTarget(s, walkEye, offBy, world?.H),
  () => tokenTarget(s, walkEye, offBy),
  () => claimOffer(printerTarget(s, walkEye, offBy), bag),
  tare.target,
  () => worksTarget(s, walkEye, offBy),
  teaLift.target,
  coach.target,
  loadTray.target,
  () => s.binoculars && surveyOffer(s, player.surface, friends.others, offBy),
  siding.target,
  samovar.target,
  () => railwayTarget(s, bag, walkEye, offBy),
  () => writerRadioTarget(s, walkEye, offBy),
  () => sketchTarget(s, walkEye, offBy),
  () => grandma?.target(),
  () => world?.picker?.target(s, bag, walkEye, offBy, handsAvailable),
  () => garmentOffer(s, walkEye, offBy),
  () => {
    const offer = shoeOffer(s, walkEye, offBy)
    return offer && !bag.onRack(offer.what.id) ? undefined : offer
  },
  () => hatchTarget(s, walkEye, offBy),
  () => !care?.pending && aid?.target(offBy),
  direct.target,
  () => instrumentTarget(s, walkEye(), world, offBy),
  // The telephone and the helmets in the control house of the substation.
  () => {
    const what = powerHouse.inside(s.x, s.z) && houseAction(s, walkEye(), [...friends?.others.map(heldHelmet) ?? [], ...s.looseHelmets])
    return what && { kind: 'duty', what, off: what.off }
  },
  () => {
    const sun = sunAction(s)
    if (sunPacks.includes(sun)) return shelfOffer() ?? { kind: 'action', what: sun, off: level() }
    const what = nearSet() ? 'tv' : canUseComputer() ? 'computer' : canReadMap() ? 'diagram' : null
    if (what) return { kind: 'action', what, off: level() }
    if (s.seat) return
    const door = powerAction(s) || stairDoor.action(s) || apartmentDoor.action(s) || windowAction(s) || ticketAction(s) || grocerDoor.action(s) || shopDoors.action(s) || sun || doorAction(s)
    return door && { kind: 'action', what: door, off: level() }
  },
  // A cat on the set can be very close to the same sightline.
  () => world && shiftTarget(s, world.H, offBy),
  () => {
    if (!story() || s.seat || !canReachBin()) return
    const looking = !s.hasToken && s.claimStage !== 'sent'
    if (!looking && !collectionAvailable() && !isRest(s.food)) return
    const b = tosses?.opening()
    if (!b) return
    if (collectionAvailable()) return located('parcel', b, b, .1)
    if (looking) return lidOffer(located('claim', b, b, .1), bag, isRest(s.food) && s.food)
    const pack = tosses.looseEmpty()
    if (pack) return located('discard', pack, b, .12)
  },
  () => {
    const what = world?.cats.action(s, player.surface)
    if (what && (s.laserOn || handsAvailable()))
      return catOffer(located('cat', what, ground(what, .2 + (what.snowLift || 0))), meals, s, bag, world.cats)
  },
  () => {
    const what = world?.animals.action(s, kind => meals.snacks(likesOf(kind)).length)
    if (what && handsAvailable()) return animalOffer(located('animal', what, ground(what, { cow: 1.1, dog: .6 }[what.kind] ?? .15)),
      meals, what.kind === 'dog' && world.animals.canPet(what))
  },
  () => world?.ship.action(s, walkEye) && { kind: 'secret', what: true, off: 0 },
  () => {
    const what = strands?.target()
    return what && benchOffer(located('strand', what, what, .1), s, walkEye, bag, handsAvailable)
  },
  () => {
    const what = finds?.target()
    return what && located('find', what, ground(what, what.tall))
  },
  () => banknotes?.target(offBy),
  // A hand down to a friend, or theirs.
  () => {
    const what = helping?.target()
    return what && { kind: 'help', what, visit: what.friend && friends.visit(what.friend.slot), off: 0 }
  },
  // The rope that holds a friend who climbs. It goes before a rope to climb on.
  () => {
    const what = belaying?.target()
    return what && { kind: 'belay', what, visit: what.friend && friends.visit(what.friend.slot), off: { rest: 0, untie: roomy }[what.act] ?? near }
  },
  // The tin in a cairn on one of the tops.
  () => {
    const what = summits?.target()
    return what && located('tin', what, ground(what, .6), .3)
  },
  // A cushion of the house is taken even while a friend sits behind it.
  () => {
    const what = !s.seat && fort?.target()
    return what && (what.act === 'in' || s.fort.list[what.n].at !== 'home') && { kind: 'fort', what, off: what.off }
  },
  // Looking down to start or push a ball of snow takes priority over
  // giving it to the friend standing beside it. A raised hand still wins.
  () => {
    const what = snowmen?.target()
    if ((what?.act === 'roll' || what?.act === 'start') && !pals?.target()?.back)
      return { kind: 'lump', what, off: what.act === 'start' ? .05 : what.off }
  },
  () => care?.target(),
  () => !s.ride && pals && palOffer(pals.options(handsAvailable), friends.visit,
    friend => Math.max(0, offBy(ground(friend, 1.1)) - .35)),
  () => s.finds === 'leaves' && leafOffer(),
  // Next to a bin a bottle on the ground goes first while you look at the bottle, but no seat does.
  () => {
    if (!canReachBin() || story() && (isRest(s.food) || !s.hasToken && s.claimStage !== 'sent')) return
    const b = !s.seat && !collectionAvailable() && tosses?.bin()
    if (!b) return
    const target = { kind: 'bin', what: true, at: b, off: Math.min(.2, Math.max(0, offBy(b) - .12)) }
    if (bag.binCapacity(0, s.overnight?.gear)) return { ...target, count: tosses.empties() }
    return binOffer(target, bag, isRest(s.food) && s.food)
  },
  () => {
    const what = !s.seat && wild?.target()
    return what && located('plant', what, foragePosition(what))
  },
  () => campfire && handsAvailable() && fireOffer(campfire.options(true), fire => {
    const at = ground(fire, .15)
    return { at, off: Math.max(0, offBy(at) - .2) }
  }, near),
  shelfOffer,
  () => grocerOffer(s, bag, walkEye, offBy, handsAvailable),
  // The taps, the shower and the toilet. The kettle is offered from anywhere near it, so the sink
  // beside it goes first.
  () => {
    const what = plumbing?.target()
    if (what?.tap === 'sink') return sinkOffer(s, bag, what, handsAvailable)
    return what && { kind: 'water', what, off: what.off }
  },
  () => {
    // Looking down at the window stool can also put the kettle in front of you.
    const bowl = s.tea?.placemat && kitchen?.helping()
    if (bowl) return stoveOffer(kitchen, handsAvailable)
    return s.stairStep === flatStep && tea && teaOffer(s, bag, tea, handsAvailable)
  },
  () => music && tapeOffer(music.options(handsAvailable), s.deck),
  () => s.stairStep === flatStep && kitchen && stoveOffer(kitchen, handsAvailable),
  () => {
    const what = !s.seat && fort?.target()
    return what && { kind: 'fort', what, off: what.off }
  },
  // On a bench a step gets you up again, so the hand is free for the pigeons beside it.
  () => s.seat && scatterOffer(),
  () => s.season === 3 && snowmen && snowOffer(snowmen.options(handsAvailable())),
  () => inBed() && { kind: 'bed', what: true, off: roomy },
  // A seated angler can look down to cast, or look up to stand.
  () => s.seat && s.pitch > .2 && pocketCast(),
  () => {
    const what = s.seat || player?.seatAction(friends?.others)
    return what && { kind: 'seat', what, at: s.seat ? null : what, off: roomy }
  },
  () => {
    const what = !s.seat && player?.barAction(friends?.others)
    return what && { kind: 'bar', what, off: roomy }
  },
  // A rope goes before bare rock.
  () => {
    const what = ropes?.target()
    return what && { kind: 'rope', what, off: what.act === 'untie' ? offBy({ ...what.rope }) * .5 : near }
  },
  // Down over the edge of a cliff.
  () => climbing?.edge() && { kind: 'edge', what: true, off: roomy },
  // A fish from the bag can go back into the water too.
  () => fishing?.fishOffer(near, meals.hasRoom),
  () => !s.seat && s.food === seedId && scatterOffer(),
  () => !s.seat && s.mode === 'walk' && !s.binoculars && s.worn?.length && { kind: 'burs', what: s.worn.length, off: near },
  () => s.finds !== 'leaves' && leafOffer(),
  () => !s.seat && pocketCast(),
  () => !s.seat && s.food !== seedId && scatterOffer(),
  // Only when there is nothing else to do.
  () => fieldOffer(s, bag, player, aid, handsAvailable),
  () => s.season === 3 && winterOffer(s, bag, sledding, handsAvailable, angels?.target()),
]
function leafOffer() {
  if (remedy?.ready(true) && handsAvailable()) return { kind: 'leaf', what: true, intent: 'soothe', subject: s.sore, off: near }
}
function scatterOffer() {
  if (!seeds?.target(true) || !handsAvailable()) return
  const held = s.food === seedId
  if (held ? s.seat && !world.birds.about('pigeon', s, 45) : !pigeonInView(s, world.birds.list, offBy)) return
  return { kind: 'seeds', what: true, intent: 'scatter', subject: seedId, off: s.seat ? 0 : near }
}
function pocketCast() {
  if (!fishing || !canUsePocketTool(rodId)) return
  const cast = fishing.castTarget()
  if (cast) return { ...cast, off: near }
}
function offer() {
  if (s.mode !== 'walk' || !player) return
  if (s.seat?.wagon) return siding.target()
  if (s.seat?.play) return { kind: 'playground', what: { act: 'off', key: s.seat.play.key }, off: 0 }
  if (s.seat?.cycle) {
    const bike = { kind: 'cycle', what: 'park', off: 0, subject: s.seat.cycle.id }
    return choices([{ ...bike, intent: 'park' }, { ...bike, intent: s.seat.cycle.push ? 'remount' : 'walkBike' }])
  }
  // With a cushion of the sofa in both arms there is only one thing to do.
  if (fort?.carrying()) {
    const what = fort.target()
    return what && { kind: 'fort', what, off: 0 }
  }
  // Nor with a big ball of snow in front.
  if (snowmen?.rolling) {
    const what = snowmen.target()
    return what && { kind: 'lump', what, off: 0 }
  }
  if (s.hang) return { kind: 'bar', what: s.hang }
  if (s.tapes) return { kind: 'tape', what: music.target(), off: 0 }
  return choose(providers)
}
// Friends see a hand go out to whatever is opened, taken, lit or stroked.
const handled = new Set(['anomaly', 'hatch', 'calendar', 'thread', 'banknote', 'token', 'slip', 'claim', 'tune', 'railway', 'sketch', 'writerRadio', 'quarry', 'feeder', 'shift', 'parcel', 'rope', 'pal', 'duty', 'bin', 'discard', 'plant', 'hearth', 'dish', 'tea', 'tape', 'fort', 'carton', 'fixture', 'lamp', 'water', 'burs', 'animal', 'secret', 'find', 'tin', 'seeds', 'lump', 'strip', 'paw'])
function reachOut(left = useTime, door) {
  if (!friends?.others.length || !world?.sight) return
  const { from, way, distance } = world.sight()
  // Begin the gesture now. Shorten it to the surface once its depth
  // arrives, unless the hand has already moved on to something else.
  const hand = s.use = { left }, handle = door ? player.surface(s.x, s.z) + 1.1 : Infinity
  function reach(far) {
    hand.x = from.x + far * way.x
    hand.y = Math.min(from.y + far * way.y, handle)
    hand.z = from.z + far * way.z
  }
  reach(1.4)
  distance.then(far => {
    if (s.use === hand && far != null && far < 1.4) reach(far)
  })
}
function canReachBin() {
  return !s.ride && !s.jump && !s.hold && !s.onShoulders && !s.cast && s.fling === Infinity
}
function collectionAvailable() {
  return s.neural && s.overnight?.gear && canReachBin()
}

function stationDesk(what) {
  openRailway({ s, bag, what, modal, dialog: walkDialog, icon, receivePaper,
    sound: id => ambience.forage(id, what), blocked: () => turningDay || friends.waiting })
}

function useCoach(shown) {
  if (turningDay || friends.waiting) return
  const action = coach.use(shown, player, friends.others)
  if (typeof action === 'string') return tell(action)
  if (!action) return
  dirty = true
  prompt.clear()
  friends.moved(true)
}

function boardPrint(leaf) {
  if (turningDay || friends.waiting) return
  const ride = ridePrint(s, bag, leaf, player, friends.others, returnBlocked('calendar'), friends.slot)
  if (!ride) return
  if (ride.error) return tell(ride.error)
  if (s.paper === 'calendarLeaf') putInHand(null, 'stow')
  ambience.forage('rip', s, .55)
  travel({ ...ride.at, flashlight: s.flashlight, fov: s.fov, autoLens: s.autoLens })
  prompt.clear()
  friends.moved(true)
  ambience.forage('clunk', s, .65)
}

function travelPaperAction(id, back) {
  if (turningDay || friends.waiting || s.mode !== 'walk') return
  if (id === 'receipt' && back && canMap() && collectionInk(s, bag)) return {
    name: tr('Наложить на карту', 'Lay over map'),
    run() {
      switchMode('map')
      if (s.mode === 'map') Object.assign(chart.view, collectionFrame(innerWidth, innerHeight))
    },
  }
  if (id === 'calendarLeaf' && s.trainReady) {
    const leaf = bag.calendar
    return { name: trainLabel(), run: () => boardPrint(leaf) }
  }
  if (id === 'railTicket') {
    const ride = coach.target()
    if (ride?.act === 'ride') return { name: coachLabel(ride.act), run: () => useCoach(ride) }
  }
  if (id === 'railTicket' || id === 'postmarks' && bag.railway === 3) {
    const at = railwayTarget(s, bag, walkEye, offBy)?.what
    if (at && (!at.tray || bag.railway >= 2)) return { name: railwayLabel(at, bag), run: () => stationDesk(at) }
  }
  if ((id === 'postmarks' || id === 'receipt') && collectionAvailable() && !s.seat) {
    const bin = tosses.opening()
    if (!bin || !(bag.postmarks.night || bag.postmarks.express)) return
    return { name: tr('Штемпели', 'Postmarks'), run: () => checkPostmarks(bin) }
  }
  if (id === 'freight' && freightStop(s, bag, collectionBins)) return {
    name: tr('Посадка', 'Boarding'),
    run() {
      if (turningDay || friends.waiting || s.mode !== 'walk') return
      const label = freightPaper(s, bag, collectionBins)
      if (!label) return
      const blocked = returnBlocked('freight')
      const title = tr('Обратная тара', 'Returnable packaging')
      walkDialog(`<section class="collectionPanel slipPrinter"><h2>${title}</h2>${label}</section>`, 'collection')
      modal.setAttribute('aria-label', title)
      const board = modal.querySelector('[data-freight-ride]')
      board.onclick = () => {
        if (!modal.open || !modal.contains(board)) return
        const problem = rideInParcel(blocked || null)
        if (problem) modal.querySelector('[data-freight-status]').textContent = problem
      }
    },
  }
}

function checkPostmarks(bin) {
  const valid = () => s.mode === 'walk' && !turningDay && !friends.waiting && collectionAvailable() &&
    !s.seat && tosses.opening() === bin
  if (!valid()) return modal.close()
  openPostmarks({
    bag, icon, modal, dialog: walkDialog, valid, bins: collectionBins, sound: id => ambience.forage(id, bin),
    onMatch() {
      if (!valid() || !bag.matchPostmarks()) return false
      dirty = true
      return true
    },
  })
}

function openCollection(bin, paid, reserved) {
  const source = binKey(bin)
  const blockedAtLid = s.benchFare === 'held' && returnBlocked(true)
  walkDialog(collectionPanel(bin, bag, icon, tosses.empties(), s, friends.sharedStory, paid, reserved), 'collection')
  const panel = modal.querySelector('.collectionPanel')
  if (panel) bag.learn('bin')
  if (panel?.querySelector('[data-mail-clock]')) bag.learn('mail-clock')
  modal.setAttribute('aria-label', tr('Пункт сбора', 'Collection point'))
  if (paid) panel.querySelector('.routePaid').scrollIntoView({ block: 'nearest' })
  panel.onclick = e => {
    const button = e.target.closest('button')
    if (!button || !modal.open || turningDay) return
    // Recheck the same opening. A friend can wake the town while it is open.
    if (!collectionAvailable() || s.seat || tosses.opening() !== bin) return modal.close()
    if (button.hasAttribute('data-board-bench')) {
      if (friends.waiting) return
      const ride = boardBench(s, bag, player, friends.others, blockedAtLid || returnBlocked(true), friends.slot)
      if (!ride) return modal.close()
      if (ride.error) {
        const line = panel.querySelector('[data-board-status]')
        line.textContent = ride.error
        line.scrollIntoView({ block: 'nearest' })
        return
      }
      modal.close()
      travel({ ...ride.at, flashlight: s.flashlight })
      s.passenger = { id: 'bench', yaw: ride.at.yaw, left: 4 }
      friends.moved(true)
      ambience.forage('clunk', scalePoint)
      tell(tr('Свидетель доставлен. Верх и низ не перепутаны.', 'Witness delivered. This side up, as requested.'), 4100)
      return
    }
    if (button.hasAttribute('data-check-post')) return checkPostmarks(bin)
    if (button.hasAttribute('data-tidy')) {
      modal.close()
      return tosses.tidy()
    }
    const { limit, gear } = s.overnight
    const pending = button.dataset.useFlash
    const id = pending || button.dataset.sendStack
    const parcel = bag.parcels.find(p => p.id === button.dataset.reclaim)
    const fail = words => { panel.querySelector('[data-failure]').textContent = words }
    if (button.dataset.stamp) {
      if (e.detail > 1) return
      if (!bag.stampTop(button.dataset.stamp, knowsRoute(s.discoveries), gear))
        return fail(tr('Штамп не поставлен. Деньги остались у тебя.', 'Stamp declined. Your money is still yours.'))
      ambience.forage('clunk', bin)
      drawPins = pins()
      dirty = true
      receivePaper('summitPass', bin)
      openCollection(bin, button.dataset.stamp, panel.querySelector('input[value=night]')?.checked)
      return
    }
    const hadSlip = bag.receipt, hadExpress = !!bag.postmarks.express, hadBox = bag.freight?.source
    const nightOnly = panel.querySelector('input[value=night]')?.checked === true
    const flash = !!pending || !!id && !!panel.querySelector('input[value=flash]:checked')
    if (flash) {
      const waiting = bag.parcels.some(p => p.id === id && !p.ready && !p.nightOnly)
      if (waiting !== !!pending || !flashAvailable(s, bag) || !bag.flashPost(id, source, limit, gear))
        return fail(tr('Вспышка не удалась. Заряд остался в фонаре.', 'No flash. The charge is still in the flashlight.'))
      if (!pending && (s.food || heldItem(s)) === id) putInHand(null)
    } else if (id) {
      if (!bag.deposit(id, source, limit, gear, nightOnly)) return fail(tr('Отправление не принято. Припасы остались в сумке.',
        'Dispatch failed. The supplies are still in your bag.'))
      if ((s.food || heldItem(s)) === id) putInHand(null)
    } else if (button.hasAttribute('data-reclaim')) {
      if (!parcel || !fits(s, bag, parcel.id) || !collectParcel(bag, source, parcel.id, gear, collectionBins))
        return fail(tr('Проверь место в сумке. Отправление осталось в баке.', 'Check your bag space. The bin still has your parcel.'))
    } else return
    const early = flash || id && !nightOnly && expressAvailable(s, bag) && bag.expedite(s.overnight.gear)
    ambience.forage('clunk', bin)
    friends.moved(true)
    dirty = true
    if (pending && bag.parcels.some(p => p.id === pending && p.ready && p.source !== source)) {
      openCollection(bin)
      modal.querySelector('[data-reclaim="' + pending + '"]')?.focus()
      return
    }
    modal.close()
    if (bag.freight && hadBox !== bag.freight.source) return receivePaper('freight', bin)
    if (!hadSlip && bag.receipt) return receivePaper('receipt', bin)
    if (!hadExpress && bag.postmarks.express) return receivePaper('postmarks', bin)
    tell(flash ? tr('Вспышка. Выдано право забрать посылку в другом баке. Солнце на месте.',
      'Flash accepted. Collect at a different bin. Sunrise has been excused.')
      : early ? tr('Уже доставлено. Заберите в другом баке. Ожидание отменено за ненадобностью.',
      'Delivered. Collect at any other bin. Waiting has been declared redundant.')
      : id && nightOnly ? tr('Ночная почта. Раньше утра не будить.', 'Night post. Do not disturb before dawn.')
      : id ? tr('Выемка ночью. Выдача с 06:00 в другом баке.', 'Night pickup. Collect at a different bin from 06:00.')
      : !parcel.ready ? tr('Отправка отменена. Вчерашний день уведомят.', 'Dispatch cancelled. Yesterday will be notified.')
      : tr('Выдано. Во всех остальных баках одновременно закончилось.', 'Collected. Every other bin just ran out.'))
  }
}

let syncRelay
function connectFeeder() {
  if (turningDay || friends.waiting || !feederState(s).ready) return
  s.feederOn = true
  friends.moved(true)
  dirty = true
}
function useFeeder(what) {
  friends.discover(clues.meter)
  const sound = id => ambience.forage(id, feederAt, .55)
  if (what === 'connect') connectFeeder()
  else sound('clink')
  syncRelay = openRelay({ s, bag, modal, dialog: walkDialog, sound,
    valid: () => !turningDay && !friends.waiting && !!feederTarget(s, walkEye()),
    connect: connectFeeder,
    ground: () => aid?.applyEffect('grounded'),
  })
}

function worksPaperAction(id) {
  const valid = () => !turningDay && !friends.waiting && s.mode === 'walk' && s.overnight?.gear &&
    s.benchFare === 'tray' && bag.hasPaper('benchTicket')
  if (id !== 'benchTicket' || !valid()) return
  return { name: tr('Оторвать талон', 'Tear off ticket'), run() {
    if (!valid()) return
    if (!bag.changeTicket('held', true)) return tell(tr('Не удалось сохранить. Попробуй ещё раз.', 'Couldn’t save. Try again.'))
    receivePaper('benchTicket')
    tell(tr('Посадка у любого работающего бака.', 'Board at any active bin.'))
  } }
}

function openWorks(kind, at) {
  if (turningDay || friends.waiting || s.mode !== 'walk') return
  if (kind === 'dispatch' && quarryStage(s.discoveries, bag)) {
    if (worksTarget(s, walkEye, offBy)?.what !== kind) return
    const owned = bag.hasPaper('workOrder')
    if (receivePaper('workOrder', owned ? undefined : at) && owned) examine()
    return
  }
  const atPrinter = () => printerTarget(s, walkEye, offBy)?.what === kind
  if (kind === 'printer' || kind === 'mail' || kind === 'earnings' || kind === 'ticket') {
    if (!atPrinter() || kind === 'ticket' && !s.overnight?.gear) return
    if (kind !== 'printer' || bag.weighbill !== 3) {
      const sheet = printerSheet(kind)
      return receivePaper(sheet, printerOrigin(s, sheet))
    }
  }
  let step = 3, bits = s.discoveries
  function discover(bit) {
    friends.discover(bit)
    bits |= bit
    dirty = true
  }
  ambience.forage(kind === 'scale' ? 'clunk' : 'rustle', at, .7)
  walkDialog('<div class="worksPage"></div>', 'quarryWorks')
  const page = modal.querySelector('.worksPage')
  const spare = () => kind === 'scale' && s.sharedJournal && spareJaw(bits, friends.others)
  function render() {
    page.innerHTML = worksSheet(kind, bits, bag, step, s.sharedJournal)
    const second = page.querySelector('[data-second]')
    if (second) syncSpareJaw(second, bits, friends.others)
    modal.setAttribute('aria-label', page.querySelector('h2').textContent)
    const feeder = kind === 'meter' && feederTarget(s, walkEye())
    if (feeder && bag.weighbill === 1)
      page.querySelector('[data-leave]').insertAdjacentHTML('beforebegin', '<button data-operate>' + feederLabel(feeder.what) + '</button>')
  }
  function failed() {
    const note = page.querySelector('[role=status]')
    note.hidden = false
    note.textContent = tr('Не удалось записать. Попробуй ещё раз.', 'Couldn’t save. Please try again.')
  }
  render()
  page.onclick = e => {
    const button = e.target.closest('button')
    if (!button || !modal.open || !modal.contains(button) || turningDay || friends.waiting) return
    const cmd = button.dataset
    if ('leave' in cmd) return modal.close()
    bits |= s.discoveries
    const stage = quarryStage(bits, bag)
    if (kind === 'printer' && bag.weighbill === 3 && 'carbonRoll' in cmd) {
      if (!atPrinter()) return modal.close()
      bag.learn('roll-back')
      ambience.forage('rustle', at)
      openCarbon({ page, bag, failed,
        valid: () => modal.open && modal.contains(page) && !turningDay && !friends.waiting && bag.neural && atPrinter(),
        sound: id => ambience.forage(id, at),
        printed: () => {
          modal.close()
          receivePaper('counterfoil', printerOrigin(s, 'counterfoil'))
        },
        back: () => {
          render()
          page.querySelector('[data-carbon-roll]')?.focus({ preventScroll: true })
        },
      })
    } else if (kind === 'meter' && stage === 'meter') {
      if ('operate' in cmd) {
        const meter = feederTarget(s, walkEye())
        modal.close()
        if (meter) useFeeder(meter.what)
        return
      }
      if (!cmd.shift || !feederTarget(s, walkEye())) return
      step = Math.max(0, Math.min(6, step + Number(cmd.shift)))
      if (step === matchStep(bits)) {
        if (!bag.fileWeighing(2)) return failed()
        ambience.forage('clunk', at)
        modal.close()
        return receivePaper('meterStrip', at)
      }
      ambience.forage('clink', at, .45)
      render()
      const next = page.querySelector('[data-shift="' + cmd.shift + '"]:enabled') || page.querySelector('[data-shift]:enabled')
      if (next) next.focus({ preventScroll: true })
    } else if (kind === 'scale' && worksTarget(s, walkEye, offBy)?.what === kind) {
      if (cmd.chip && (stage === 'down' || stage === 'wait' && cmd.chip === spare())) {
        discover(cmd.chip === 'left' ? clues.left : clues.right)
        ambience.forage('clunk', at)
      } else if ('rubbing' in cmd && stage === 'collect') {
        if (!bag.fileWeighing()) return failed()
        discover(clues.weighed)
        drawPins = pins()
        modal.close()
        return receivePaper('rubbing', at)
      }
      render()
    }
    dirty = true
  }
}

function useCarbonDoor(door) {
  if (turningDay || friends.waiting) return
  const lit = litCarbon(s, walkEye, friends.awake, reduced)
  const show = prompt.shown
  // Don't turn a knock into a journey if a friend's beam just swept past.
  if (show?.what !== door || show.act !== carbonAction(s, door) || s.carbonDoor !== lit) return
  if (show.act !== 'cross') {
    if (s.carbonTap?.age < .45) return
    reachOut()
    s.carbonTap = { id: door.id, at: door.at, age: 0, pull: show.act === 'pull' }
    ambience.forage(s.carbonTap.pull ? 'rustle' : 'knock', door.at)
    return
  }
  const blocked = carbonObstacle(s, player)
  if (blocked) return tell(blocked)
  const at = carbonLanding(door, s, player, friends.others, friends.slot)
  if (!at) return tell(tr('С другой стороны занято.', 'Someone is blocking the other side.'))
  s.carbonTap = null
  s.carbonDoor = undefined
  ambience.forage('rustle', door.at)
  // The normal walk reset restores grip and stride. These few steps
  // through the cupboard are no substitute for a rest or a dressing.
  const { arms, limp } = s
  travel({ ...at, flashlight: s.flashlight, fov: s.fov, autoLens: s.autoLens })
  Object.assign(s, { arms, limp })
  bag.learn('carbon-door')
  friends.moved(true)
  ambience.forage('clink', s, .65)
}

function claimInReach(kind, what) {
  if (turningDay || friends.waiting || s.mode !== 'walk' || s.seat || s.hasToken && what !== 'printout') return false
  if (kind === 'claim') return !!what && tosses.opening() === what
  if (kind === 'tune') return shiftTarget(s, world.H, offBy)?.kind === kind
  return printerTarget(s, walkEye, offBy)?.what === what
}

function feedDuplicate() {
  if (!claimInReach('slip', 'duplicate')) return
  if (!bag.fileClaim('feed')) return tell(tr('Копия не прошла. Попробуй ещё раз.', 'The sheet didn’t go through. Try again.'))
  if (s.paper === 'duplicate') putInHand(null, 'stow')
  if (!reduced) s.feedingCopy = 0
  ambience.forage('rustle', printerTray)
  prompt.clear()
  dirty = true
}

function claimPaperAction(id) {
  if (id === 'fax' && bag.canPinDate && inStudy(s)) return {
    name: tr('Приколоть отрывной календарь к стене', 'Pin the tear-off calendar to the wall'),
    run() {
      if (!inStudy(s) || !bag.canPinDate) return
      if (!bag.pinDate()) return tell(tr('Не удалось сохранить. Попробуй ещё раз.', 'Couldn’t save. Try again.'))
      ambience.forage('rip', s)
      dirty = true
    },
  }
  if (id === 'duplicate' && claimInReach('slip', id)) return { name: claimUseLabel(id), run: feedDuplicate }
  if (id === 'envelope') {
    const lid = tosses.opening()
    if (claimInReach('claim', lid)) return {
      name: claimUseLabel(id), run: () => showClaim('claim', lid, lid),
    }
  }
  if (id === 'reply' && claimInReach('slip', id)) return {
    name: claimUseLabel(id), run: () => showClaim('slip', id, printerTray),
  }
  if (id === 'duplicate' && claimInReach('tune')) {
    const { at, what } = shiftTarget(s, world.H, offBy)
    return { name: claimLabel('tune', s.claimStage), run: () => showClaim('tune', what, at) }
  }
}

function showClaim(kind, what, at) {
  syncTube = openClaim({ kind, what, bag, day: s.watch.day, icon, modal, dialog: walkDialog,
    empties: tosses.empties(), tidy: () => tosses.tidy(),
    deskLight: () => powered(s) ? lampOn(s, 'desk') : null,
    torch: () => s.deskBeam,
    switchDesk() { toggleLamp(s, 'desk'); dirty = true },
    sound: id => ambience.forage(id, at),
    knock() {
      const next = collectionStop(collectionBins, what, { ready: true, source: binKey(what) })
      if (!next) return
      // Distant knocks travel up the pipe from the direction of the reply.
      const k = Math.min(1, 6 / Math.hypot(what.x - next.x, what.z - next.z))
      s.knock = { age: 0, day: s.watch.day, key: binKey(next), x: what.x + k * (next.x - what.x),
        z: what.z + k * (next.z - what.z), y: what.y + k * (next.y - what.y) }
    },
    valid: () => claimInReach(kind, what) })
}

function interact(expected, picked) {
  if (s.mode !== 'walk' || world.cats.petting || modal.open) return
  // Choosing a row closes the dialog between two multiplayer samples.
  // Refresh our hands now or the offer still sees a busy player.
  if (picked && friends.others.length) friends.remember()
  const { kind, what, id, stock, at, intent, sheet, pocket: fromBag } = prompt.action(expected, picked) ?? {}
  dirty = true
  if (!kind) return
  if (what === 'busy') return
  if (kind === 'flask' || kind === 'refill') {
    if (!(kind === 'flask' ? flaskAction(what) : refillTea(s, bag))) return refuse()
    if (kind === 'refill') ambience.forage('pour', s)
    reachOut()
    prompt.clear()
    return
  }
  if (kind === 'cast') {
    putInHand(rodId, 'pocket', undefined, true)
    useRod()
    if (fishing.line.stage === 'swing') fishing.release()
    prompt.clear()
    return
  }
  if (kind === 'hoop') {
    if (tosses.shoot(what.id) !== 'myach') return refuse()
    friends.moved()
    prompt.clear()
    dirty = true
    return
  }
  if (kind === 'sandcastle') {
    if (!castles.use(what)) return refuse()
    reachOut()
    friends.moved()
    prompt.clear()
    dirty = true
    return
  }
  if (kind === 'playground') {
    if (what.act === 'push' && s.nudge) return
    if (!playground.use(what)) return refuse()
    if (what.act === 'push') reachOut()
    else standStill()
    friends.moved()
    prompt.clear()
    syncJump()
    el('status').hidden = true
    if (s.seat?.play && !rides[what.key].track) {
      const spin = what.key === 'roundabout'
      hint(spin ? 'spin' : 'ride', lastHand() === 'keys'
        ? spin ? tr('A / D — крутить · S — тормоз', 'A / D spin · S brake')
          : tr('W — раскачиваться · S — тормоз', 'W pump · S brake')
        : spin ? tr('Стик вбок — крутить, назад — тормоз', 'Stick sideways to spin, back to brake')
          : tr('Стик вперёд — раскачиваться, назад — тормоз', 'Stick forward to pump, back to brake'), 4700, 2)
    }
    return
  }
  if (kind === 'cycle') {
    if (intent === 'park') cycling.park()
    else if (what === 'park' ? !cycling.push(intent === 'walkBike') : !cycling.mount(what.id, intent === 'pushBike')) {
      tell(intent === 'remount' ? tr('Выкатите велосипед на ровное место', 'Push onto level ground to ride')
        : tr('Не хватает места для велосипеда', 'Not enough room for the bike'), 1900)
      return
    }
    standStill()
    friends.moved()
    prompt.clear()
    syncJump()
    el('status').hidden = true
    if (s.seat?.cycle?.push) walkingBike()
    else if (s.seat?.cycle) hint('cycle', lastHand() === 'keys'
      ? tr('W — ехать · S — тормоз · Зажмите E, чтобы вести рядом', 'W pedal · S brake · Hold E to push')
      : tr('Стик вперёд — ехать, назад — тормоз', 'Stick forward to pedal, back to brake'), 5500, 2)
    return
  }
  if (kind === 'strand') {
    if (intent !== 'retrofit') return strands.fire(what)
    if (!retrofit(id)) return refuse()
    prompt.clear()
    reachOut()
    return
  }
  if (kind === 'grandma') {
    if (grandma.use(what, id)) reachOut()
    return
  }
  if (kind === 'specimen') {
    putInHand(what, 'pocket', undefined, true)
    if (s.food === what) world.picker.show(what, releasePocketItem)
    return
  }
  if (kind === 'aidFriend') {
    if (care.use(what)) {
      reachOut()
      if (what.act === 'ask') tell(tr('Заявка на перевязку принята.', 'Dressing request filed.'))
    }
    return
  }
  if (kind === 'dressings') {
    if (care?.pending) return
    aid.refill()
    tell(tr('Бинты выданы по норме · ', 'Dressing quota replenished · ') + aid.status().dressings)
    return
  }
  if (kind === 'hallClothes') {
    if (turningDay || friends.waiting || hallClothesTarget(s, bag, walkEye, offBy)?.what !== what) return
    const clothes = bag.hallItems
    if (!fits(s, bag, ...clothes)) return tell(tr('Освободи место в карманах.', 'Make room in your pockets.'))
    if (!bag.takeHallKit(what)) return refuse()
    reachOut()
    ambience.forage('rip', s, .32)
    belt.show(2400, Object.fromEntries(clothes.map(id => [id, 1])))
    dirty = true
    return
  }
  if (kind === 'garment') return phone.open('wardrobe', what.id)
  if (kind === 'shoes') {
    if (turningDay || friends.waiting) return
    if (what.hat) {
      const { id } = what
      if (s.helmet || shoeOffer(s, walkEye, offBy)?.what.id !== id) return
      const ok = bag.hat === id || bag.hats(id) ? changeWear(s, bag, 'head', bag.hat === id ? null : id)
        : !headReserved(s, bag) && (!bag.hat || fits(s, bag, bag.hat)) && bag.tryHat(id)
      if (!ok) return refuse()
      friends.moved(true)
      ambience.forage('rip', s, .32)
      tell(tr(...hatNames[id]) + ' · ' + (bag.hat === id ? tr(...hatNotes[id]) : tr('В сумке', 'Stowed')))
      return
    }
    if (what.layer && what.id !== 'hands') {
      const id = what.id
      if (!tryOnLayer(s, bag, id)) return refuse()
      ambience.forage('rip', s, .32)
      tell(sign([PersonStanding], bag.layer(id) ? id === 'coat' && s.lined ? tr(...linedName) : tr(...layerNotes[id])
        : tr('В рюкзаке', 'In your pack') + ' · ' + tr(...layerNames[id])))
      return
    }
    const place = what.layer ? 'hands' : 'feet'
    if (!tryOnPair(s, bag, place, what.id)) return refuse()
    friends.moved(true)
    ambience.forage('rip', s, .32)
    const surface = { studs: Snowflake, rubber: Waves, felt: CloudSnow }[what.id]
    const item = what.layer ? layerNames[what.id] : shoeNames[what.id]
    const note = what.layer ? layerNotes[what.id] : shoeNotes[what.id]
    tell(sign(what.layer ? [Hand] : [Footprints, surface], bag.wornPair(place) === what.id
      ? tr(...note) : tr('В сумке', 'Stowed') + ' · ' + tr(...item)))
    return
  }
  const passing = kind === 'pal' && (['five', 'clink', 'pour'].includes(what.act) || what.act === 'give' && what.k !== deckId)
  if (handled.has(kind) && !passing || kind === 'action' && what !== 'computer' && what !== 'diagram') reachOut(kind === 'animal' ? 1.6 : useTime, kind === 'action')
  if (kind === 'action') {
    if (what === 'pickup') return pickUp(id)
    if (what === 'can') {
      if (!fits(s, bag, id)) return refuse()
      const origin = ground(world.spray.place(id), canTall / 2)
      if (!spray.find(id)) return
      return holdCan(id, 'reach', origin)
    }
    if (sunPacks.includes(what)) return takePack(what)
    if (what === 'tv') {
      const set = nearSet(), tv = world.tv[set]
      if (!powered(s)) return ambience.forage('clunk', s, .3)
      return tv.needsTape ? chooseTape() : switchTV(!tv.on, set)
    }
    if (what === 'computer') return powered(s) ? showComputer() : ambience.forage('clunk', s, .3)
    if (what === 'diagram') return showRailMap()
    if (powerAction(s) && usePowerDoor(s)) {
      if (what === 'buzz') ambience.buzzer()
      return
    }
    if (what === 'openWindow' || what === 'closeWindow') {
      if (!player.openWindow(friends.others)) tell(tr('Нужно место у окна.', 'Make room by the window.'))
      return
    }
    stairDoor.use(s) || apartmentDoor.use(s) || useTicketDoor(s) || grocerDoor.use(s) || shopDoors.use(s) || useSunDoor(s) || useDoor(s)
  } else if (kind === 'cat') {
    if (intent === 'laser' || intent === 'stowLaser') return toggleLaser()
    if (!world.cats.pet(s, player.surface, id)) return
    if (id) {
      meals.share(undefined, id)
      ambience.forage('munch', what, .3)
    }
    el('status').hidden = true
    const oldFriend = bag.petted.has(what.name)
    bag.petCat(what.name)
    if (oldFriend && what.name === 'Tishka') trailNews()
    if (id) bag.unlock('catTreat')
  } else if (kind === 'animal') {
    if (!id) {
      if (world.animals.pet(what)) {
        el('status').hidden = true
        bag.unlock('dog')
      }
      return
    }
    if (!world.animals.feed(s, id, what)) return
    meals.share(likesOf(what.kind), id)
    if (what.kind !== 'hen' && what.kind !== 'dog') ambience.forage(what.kind === 'squirrel' ? 'patter' : 'munch', what, .3)
    el('status').hidden = true
  } else if (kind === 'secret') {
    if (!world.ship.activate(s, walkEye)) return
    ambience.rockSignal()
    bag.discover('granite')
  } else if (kind === 'find') takeFind(what, at)
  else if (kind === 'tin') showNotebook(what)
  else if (kind === 'strip' && canMarkPoster(what.name, bag)) {
    const day = s.watch?.day
    const atPoster = () => !turningDay && !friends.waiting && s.watch?.day === day && paperwork.target() === what
    if (!atPoster()) return
    markTrail({
      bag, valid: () => modal.open && atPoster(), sound: id => ambience.forage(id, what),
      open(html) {
        walkDialog(html, 'threadPoster')
        modal.setAttribute('aria-label', tr('По следам Тишки', 'On Tishka’s trail'))
        return modal.querySelector('.threadSheet')
      },
      collect() {
        modal.close()
        receivePaper('ownerNote', what)
        prompt.clear()
        dirty = true
      },
    })
  } else if (kind === 'strip') paperwork.pull(what)
  else if (kind === 'paw') {
    if (turningDay || friends.waiting || trailTarget() !== what) return
    if (!bag.followTishka(trailBit[what.id])) return tell(tr('Не удалось записать улику.', 'Couldn’t save the clue.'))
    friends.trail(bag.tishkaTrail)
    ambience.forage('rustle', what, .5)
    trailNews(what.id)
  }
  else if (kind === 'pal' && what.act === 'give' && what.k === deckId) tapes(music.give(what.friend.slot))
  else if (kind === 'pal') {
    // A raised hand is met with an empty one.
    if (what.act === 'five' && !what.cancel && heldItem(s)) putInHand(null)
    pals.use(what)
  }
  else if (kind === 'help') {
    el('status').hidden = true
    if (helping.use(what) !== 'rest') standStill()
    syncJump()
  }
  else if (kind === 'belay') {
    el('status').hidden = true
    if (what.act === 'belay' && heldItem(s)) putInHand(null)
    if (belaying.use(what) !== 'rest') standStill()
    syncJump()
  }
  else if (kind === 'rope') useRope(what)
  else if (kind === 'heavy') {
    const moved = heavy.use(what)
    if (what.act === 'push') {
      if (moved) reachOut()
      else tell(tr('Путь загорожен', 'The way is blocked'), 1400)
      prompt.clear()
    }
  }
  else if (kind === 'railway') stationDesk(what)
  else if (kind === 'slip' || kind === 'claim' || kind === 'tune') {
    if (!claimInReach(kind, what)) return
    if (intent === 'inspect') return inspector.open(sheet)
    if (kind === 'slip' && what === 'duplicate') return feedDuplicate()
    const id = kind === 'slip' ? what : kind === 'claim' && lidPaper(bag, what)
    if (!id) showClaim(kind, what, at)
    else if (id === 'printout' || !bag.hasPaper(id)) receivePaper(id, kind === 'slip' ? printerOrigin(s, id) : at, id === 'duplicate' ? binKey(what) : undefined)
    else if (id === 'envelope' || id === 'reply') showClaim(kind, what, at)
    else inspector.open(id)
  } else if (kind === 'hatch') {
    if (turningDay || friends.waiting || hatchTarget(s, walkEye, offBy)?.what !== what) return
    reachOut()
    if (!s.canvas || !s.lined) {
      bag.learn('cuff')
      ambience.forage('clunk', at, .4)
      return tell(what === 'cold'
        ? tr('Иней по рукаву до плеча. Автомат оставил у себя и сдачу, и тепло.', 'Frost all the way up my sleeve. The machine kept the change and the heat.')
        : tr('На манжете остался горячий медный завиток. Второй рукав отказался от испытаний.', 'A hot copper curl on my cuff. The other sleeve declined to volunteer.'))
    }
    const paid = bag.redeemHatch(what)
    if (!paid) return refuse()
    ambience.forage('clink', at)
    syncNotebook()
    receivePaper('coupons', at)
    tell('+' + money(paid))
  } else if (kind === 'anomaly') {
    const day = s.watch.day
    openLoop({ id: what, bag, modal, icon, sound: id => ambience.forage(id, at, .4),
      dialog: walkDialog,
      takeSlip: () => receivePaper('impressions', at),
      valid: () => !turningDay && !friends.waiting && s.watch.day === day &&
        anomalyTarget(s, player, walkEye(), reduced)?.what === what,
      recorded() {
        dirty = true
        syncNotebook()
      },
    })
  } else if (kind === 'stride') {
    if (turningDay || friends.waiting) return
    const step = surveyStride(s, prompt.shown, player, friends.others, friends.slot, offBy)
    if (!step) return
    if (step.error) return tell(step.error)
    const { arms, limp } = s
    putInHand(null, 'stow')
    travel({ ...step.at, flashlight: s.flashlight, fov: s.fov, autoLens: s.autoLens })
    Object.assign(s, { arms, limp })
    friends.moved(true)
    ambience.forage('clink', s, .6)
    if (bag.learn('sight-step')) syncNotebook()
  } else if (kind === 'roomReply') {
    if (turningDay || friends.waiting || replyTarget(s, walkEye, offBy)?.what !== what) return
    const day = s.watch.day
    openReply({ dialog: walkDialog, modal, bag,
      valid: () => !turningDay && !friends.waiting && s.watch.day === day && inStudy(s),
      sound: name => ambience.forage(name, at, .5), recorded: syncNotebook, leave: () => rideRoom(false) })
  } else if (kind === 'siding') {
    if (turningDay || friends.waiting) return
    if (prompt.shown.act === 'home') {
      if (siding.target()?.act !== 'home') return
      const error = rideRoom(true)
      if (error) tell(error)
      return
    }
    const result = siding.use(prompt.shown, world.freight, player, friends.others, friends.slot)
    if (!result) return
    if (typeof result === 'string') return tell(result)
    if (prompt.shown.act.startsWith('send-'))
      tell(tr('Комната принята. Получатель уже дома.', 'Room accepted. The addressee is already home.'))
    prompt.clear()
    friends.moved(true)
    syncJump()
  } else if (kind === 'loadHatch') {
    if (turningDay || friends.waiting) return
    const act = loadTray.use(prompt.shown)
    if (!act) return
    prompt.clear()
    friends.moved(true)
    if (act === 'examine') {
      const day = s.watch.day
      openLoad({ s, bag, icon, modal, dialog: walkDialog,
        valid: () => !turningDay && !friends.waiting && s.watch.day === day && s.loadOpen && nearHatch(s),
        sound: id => ambience.forage(id, loadHatch, .5) })
    }
  } else if (kind === 'coachGlass') {
    useCoach(prompt.shown)
  } else if (kind === 'tare' || kind === 'teaLift') {
    if (turningDay || friends.waiting) return
    const lift = kind === 'tare' ? tare : teaLift
    const action = lift.use(prompt.shown, player, friends.others, friends.slot)
    if (typeof action === 'string') return tell(action)
    if (!action) return
    prompt.clear()
    friends.moved(true)
  } else if (kind === 'direct') {
    if (turningDay || friends.waiting || !direct.use(prompt.shown)) return
    prompt.clear()
    friends.moved(true)
  } else if (kind === 'samovar') {
    if (turningDay || friends.waiting || !samovar.use(picked ?? prompt.shown)) return
    reachOut()
    prompt.clear()
    friends.moved(true)
  } else if (kind === 'carbonDoor') {
    useCarbonDoor(what)
  } else if (kind === 'calendar') {
    if (turningDay || friends.waiting || calendarTarget(s, walkEye, offBy)?.what !== what) return
    if (what === 'train') {
      if (prompt.shown?.what === 'train') boardPrint(bag.calendar)
      return
    }
    if (!bag.tearPage(s.watch.day, s.routine.departed)) return
    receivePaper('calendarLeaf', at)
    s.routine.turnPage()
    dirty = true
  } else if (kind === 'thread') {
    if (turningDay || friends.waiting || threadTarget(s, walkEye, offBy, world?.H)?.what !== what) return
    if (!fits(s, bag, what) || !bag.takeThread(what, s.watch.day)) return refuse()
    ambience.forage('rustle', at)
    putInHand(what, 'reach', at)
    belt.show(1800)
  } else if (kind === 'banknote') {
    if (turningDay || friends.waiting) return
    const paid = banknotes.collect(what)
    if (!paid) return tell(tr('Не удалось сохранить. Купюра осталась на месте.', 'Could not save. The banknote is still there.'))
    ambience.forage('rustle', at)
    tell('+' + money(paid) + ' · ' + tr('Баланс ', 'Balance ') + money(bag.roubles))
  } else if (kind === 'token') {
    if (turningDay || friends.waiting) return
    if (!fits(s, bag, 'token')) return tell(tr('Нужно место в сумке.', 'Make room in your bag.'))
    if (bag.takeToken()) {
      ambience.forage('clink', at)
      belt.show(1800)
      tell(tr('Латунный жетон · В сумке', 'Brass token · In your bag'))
    }
  } else if (kind === 'writerRadio') {
    const valid = () => !turningDay && !friends.waiting && writerRadioTarget(s, walkEye, offBy)
    if (valid()) openWriterRadio({ s, bag, modal, walkDialog, valid, sound: id => ambience.forage(id, at, .42) })
  } else if (kind === 'sketch') {
    if (turningDay || friends.waiting || sketchTarget(s, walkEye, offBy)?.what !== what) return
    const page = wallDetail(what, s), id = 'tracing-' + what.id
    const label = tr(...wallWords(what, s)).replaceAll('/', ' ')
    walkDialog(`<figure data-wall-writing="${what.id}"><figcaption>${label}</figcaption></figure>`, 'wallReading')
    const frame = modal.querySelector('figure')
    modal.setAttribute('aria-label', label)
    page.setAttribute('aria-hidden', 'true')
    frame.prepend(page)
    if (what.scribble) {
      bag.readInscription(what.id, s.watch)
      if (what.id === 'reply') ambience.forage('chalkKnock', at)
      chalkReply({ frame, note: what, s, bag, icon, sound: id => ambience.forage(id, at),
        valid: () => modal.open && !turningDay && !friends.waiting && sketchTarget(s, walkEye, offBy)?.what === what })
    }
    if (what.sketch) {
      if (what.id === 'air') bag.observeDate(s.watch.day)
      friends.discover(clues[what.id])
      const copy = document.createElement('button')
      copy.textContent = bag.hasPaper(id) ? tr('Достать копию', 'Hold tracing') : tr('Снять копию', 'Take tracing')
      copy.onclick = () => {
        if (modal.open && frame.isConnected && !friends.waiting && sketchTarget(s, walkEye, offBy)?.what === what &&
            receivePaper(id, at)) modal.close()
      }
      frame.append(copy)
    }
  } else if (kind === 'quarry') {
    if (!turningDay && !friends.waiting) openWorks(what, at)
  } else if (kind === 'instrument') {
    if (turningDay || friends.waiting || instrumentTarget(s, walkEye(), world, offBy)?.what !== what) return
    readInstrument(what, s, modal, walkDialog)
  } else if (kind === 'feeder') {
    if (turningDay || feederTarget(s, walkEye())?.what !== what) return
    if (quarryStage(s.discoveries, bag) === 'meter') openWorks('meter', at)
    else useFeeder(what)
  } else if (kind === 'shift') {
    if (shiftTarget(s, world.H, offBy) && bag.registerKit()) {
      ambience.forage('clunk', at)
      friends.discover(questBits(s, bag))
    }
  } else if (kind === 'parcel') openCollection(what)
  else if (kind === 'discard') {
    if (turningDay || friends.waiting) return
    const done = tosses.binOne(what, fromBag)
    if (done === 'full') return refuse()
    if (done && fromBag) reachOut()
    prompt.clear()
  }
  else if (kind === 'bin') {
    if (!turningDay && !friends.waiting) tosses.tidy()
  }
  else if (kind === 'plant') gather(what, at)
  else if (kind === 'leaf') {
    if (s.finds !== 'leaves') putInHand('leaves', 'pocket', undefined, true)
    layLeaf()
  }
  else if (kind === 'hearth') tend(what)
  else if (kind === 'ware') shop(stock, at)
  else if (kind === 'market') phone.open(what)
  else if (kind === 'dish') cook(what)
  else if (kind === 'tea') serveTea()
  else if (kind === 'tape') tapes(music.use(what))
  else if (kind === 'fort') dirty = !!fort.use(what) || dirty
  else if (kind === 'carton') {
    if (!story() || turningDay || friends.waiting) return
    const { food, packKey } = kitchenCarton
    if (!meals.stow(food, packKey)) return refuse()
    ambience.forage('rustle', at)
    take(food, { [food]: 1 }, at)
  }
  else if (kind === 'fixture') {
    const piece = ['pull', 'tuck', 'draw', 'part'].includes(what.act) ? furniture : fixtures
    if (!piece.use(what)) refuse()
    dirty = true
  }
  else if (kind === 'water') useWater(what)
  else if (kind === 'lump') {
    if (snowmen.use(what)) friends.moved()
  }
  else if (kind === 'lamp') toggleLamp(s, what.name)
  else if (kind === 'duty') {
    if (what.act === 'don' && headReserved(s, bag)) return refuse()
    useHouse(s, what)
  }
  else if (kind === 'burs') takeOffBurs()
  else if (kind === 'seeds') {
    const pocket = s.food !== seedId
    if (pocket) putInHand(seedId, 'pocket', undefined, true)
    if (!seeds.use(pocket) && pocket) finishTool()
  }
  else if (kind === 'bandage') {
    if (!aid.bandage()) return refuse()
    prompt.clear()
  }
  else if (kind === 'footwear') {
    if (!changeWear(s, bag, 'feet', what)) return refuse()
    if (s.apparel === what) putInHand(null, 'stow')
    ambience.forage('rip', s, .32)
    friends.moved(true)
    prompt.clear()
  }
  else if (kind === 'cleats') {
    if (!bag.wearCleats(what === 'fit')) return refuse()
    ambience.forage('clip', s, .45)
    prompt.clear()
  }
  else if (kind === 'sled' || kind === 'downhill') {
    const item = kind === 'downhill' ? what : what.act === 'train' ? discId : null
    const pocket = item && s.food !== item
    if (pocket) putInHand(item, 'pocket', undefined, true)
    if (!(kind === 'downhill' ? sledding.sitDown() : sledding.join(what))) {
      if (pocket) releasePocketItem(item)
      return
    }
    el('status').hidden = true
    standStill()
    friends.moved()
  } else if (kind === 'fish') {
    if (intent === 'keep') useRod()
    else if (!fishing.letGo(fromBag ? what : undefined)) return
    prompt.clear()
    el('status').hidden = true
  }
  else if (kind === 'snow') {
    if (!angels.use(what)) return
    el('status').hidden = true
    standStill()
  }
  else if (kind === 'bed') fallAsleep()
  else if (kind === 'seat') {
    const rising = !!s.seat
    if (!player.toggleSeat(friends.others)) return
    if (rising) return
    el('status').hidden = true
    if (!aboard(s.x, s.z) && !inTicketOffice(s.x, s.z) && !inStairs(s.x, s.z)) bag.unlock('bench')
    standStill()
  } else if (kind === 'edge') {
    if (!climbing.down()) return
    el('status').hidden = true
    standStill()
    syncJump()
  } else if (kind === 'bar') {
    const hanging = !!s.hang
    if (!player.useBar(friends.others)) return
    if (hanging) {
      friends.moved()
      syncJump()
      return
    }
    el('status').hidden = true
    if (s.hang?.rung) hint('rungs', lastHand() === 'keys'
      ? tr('W / S — по перекладинам · Пробел — спрыгнуть', 'W / S move along the bars · Space drop')
      : tr('Стик вперёд или назад — по перекладинам', 'Stick forward or back to cross the bars'), 4600, 2)
    if (s.binoculars) lowerLens()
    standStill()
    syncJump()
  }
}
// Tie a rope to the tree behind, take hold of one that hangs, or take it back.
function useRope(what) {
  if (what?.act === 'untie' && (bag.portions(ropeId) || !meals.hasRoom(ropeId))) return refuse()
  const done = ropes.act(what)
  if (done === 'bare') tip('bareRope', [Rope, TreePine], tr('Верёвку привязывают к дереву у края', 'The rope is tied to a tree near the edge'))
  else if (done === 'level') tip('levelRope', [Rope, MountainSnow], tr('Верёвку спускают с края обрыва', 'The rope goes over the edge of a cliff'))
  if (!done || done === 'bare' || done === 'level') return refuse()
  dirty = true
  el('status').hidden = true
  if (done === 'up' || done === 'down') {
    standStill()
    syncJump()
  } else {
    ambience.climb('cord', s)
    if (done !== 'tie') belt.show(2400, { [ropeId]: 1 })
  }
  friends.moved()
}
function writeNotebook({ remote = false, fresh = false } = {}) {
  const id = modal.dataset.top, top = topOf(id), held = modal.querySelector('.held'), page = held.querySelector('ol')
  // A receipt or rubbing sits on top. Lift it to see a friend's new line.
  if (remote && !page) return
  // Whoever is reading further up stays there while a friend writes.
  const place = remote && page.scrollTop + page.clientHeight < page.scrollHeight - 8 ? page.scrollTop : null
  const focus = document.activeElement, entries = summits.entries(id)
  notebookPage(held, { top, level: player.surface(top.x, top.z), entries, mine: summits.mine, ready: summits.ready(id), named: !!tuning.name })
  if (!page) insertNotebookSlips(held, top)
  const lines = held.querySelector('ol')
  if (entries.length) lines.scrollTop = place ?? lines.scrollHeight
  if (fresh) lines.lastElementChild.classList.add('fresh')
  const sign = held.querySelector('[data-sign]'), shut = held.querySelector('[data-shut]')
  if (sign) sign.onclick = () => {
    if (!summits.sign(id)) return
    ambience.forage('scratch', s)
    writeNotebook({ fresh: true })
  }
  else shut.onclick = e => {
    // A double click on the button that was here a moment ago would shut the book on the new line.
    if (e.detail > 1) return
    ambience.forage('clunk', s)
    modal.close()
  }
  if (!remote || !focus?.isConnected) (sign ?? shut).focus({ preventScroll: true })
}
function insertNotebookSlips(held, top) {
  const id = top.id
  const canRead = () => readingNotebook() && !turningDay && !friends.waiting
  const day = s.watch?.day
  const turningPage = {
    bag, back: () => writeNotebook(), sound: kind => ambience.forage(kind, s, .6),
    valid: () => canRead() && modal.dataset.top === id && s.watch?.day === day && summits.target() === top,
  }
  insertSketch(held, id, {
    ...turningPage, onSolved: () => receivePaper('summitSketch', ground(top, .6)),
  })
  if (onFoot() && id === 'school') {
    insertRoll(held, {
      ...turningPage, s, book: summits,
      board(roll) {
        const ride = roll.board(summits, player, friends.others, friends.slot, () => returnBlocked('school'))
        if (!ride?.at) return ride?.error
        modal.close()
        if (s.paper === 'receipt' || foldTool(s.food)) putInHand(null, 'stow')
        ambience.forage('rip', s, .5)
        travel(ride.at)
        bag.learn('class-seat')
        prompt.clear()
        friends.moved(true)
        ambience.forage('clink', s, .6)
      },
    })
  }
  if (onFoot() && id === 'cliff' && bag.neural) {
    held.querySelector('h2').insertAdjacentHTML('afterend',
      '<div class="paperFold">' + notebookInsert(bag.hasPaper('summitCopy')) + '</div>')
    held.querySelector('[data-carbon]').onclick = () => {
      if (!canRead() || !bag.neural) return
      if (!receivePaper('summitCopy', ground(top, .6))) return
      modal.close()
    }
  }
}
function takeFind({ id, day }, origin) {
  if (isRare(id) ? !meals.hasRoom(id) : id !== 'backpack' && !fits(s, bag, id)) return refuse()
  if (id === 'backpack' && !bag.takePack()) return
  ambience.forage('toss', s)
  if (id === 'backpack') {
    s.pack = true
    return belt.show(2400)
  }
  if (isRare(id)) bag.hunt(id, day)
  if (isTape(id)) bag.note('tapes', id)
  // One that a friend gave you is the same as this one.
  if (id === dialId) {
    bag.takeDial()
    dial.sync()
    ambience.forage('clunk', s, .5)
    friends.moved(true)
  } else if (!isTape(id) && id !== mapperId || !bag.portions(id)) bag.buyFood(id)
  if (id === mapperId) {
    mapper.found()
    ambience.forage('clunk', s, .5)
  }
  take(id, { [id]: 1 }, origin)
}
function walkingBike() {
  hint('walkBike', lastHand() === 'keys'
    ? tr('Ведёте велосипед · W / S — вперёд и назад · Зажмите E, чтобы сесть', 'Pushing bike · W / S forwards and back · Hold E to ride')
    : tr('Ведёте велосипед · Рулите стиком · Зажмите действие, чтобы сесть', 'Pushing bike · Steer with the stick · Hold the action to ride'), 4800, 3)
}
function actionLabel(here, menu = false) {
  if (here.kind === 'cycle') {
    if (here.intent === 'steal') return [tr('Угнать велосипед Коли', 'Steal Kolya’s bicycle'), Bike]
    if (here.intent === 'park') return s.seat?.cycle?.push
      ? [tr('Отпустить велосипед', 'Let go of bicycle'), Hand] : [tr('Слезть с велосипеда', 'Park bicycle'), Bike]
    if (here.intent === 'pushBike' || here.intent === 'walkBike') return [tr('Вести велосипед рядом', 'Push bicycle'), Footprints]
    return [tr('Сесть на велосипед', 'Ride bicycle'), Bike]
  }
  if (here.kind === 'hoop') {
    const n = baskets.score(here.what.id)
    return [tr('Бросить в кольцо', 'Shoot basket') + (n ? tr(' · Счёт ', ' · Score ') + n : ''), CircleDot, { pose: 'hoop' }]
  }
  if (here.kind === 'sandcastle') {
    const { kind, i } = here.what
    const name = i === 4 ? tr('Достроить замок', 'Finish the castle')
      : kind === 'truck' ? tr('Построить ворота грузовиком', 'Build a gate with the truck')
        : kind === 'pail' ? tr('Слепить башню ведёрком', 'Mould a bucket tower')
          : s.season === 3 ? tr('Слепить снежную башню', 'Build a snow tower') : tr('Слепить башню из песка', 'Build a sand tower')
    return [name, s.season === 3 ? Snowflake : Castle]
  }
  if (here.kind === 'playground') {
    const { key, act } = here.what, kind = rides[key].kind
    if (act === 'off') return [tr('Слезть', 'Get off'), Footprints]
    if (act === 'push') return [kind === 'swing' ? tr('Подтолкнуть качели', 'Push swing') : tr('Раскрутить карусель', 'Spin roundabout'), HandHelping]
    if (kind === 'slide') return [tr('Скатиться с горки', 'Ride slide'), ArrowDownRight, { pose: kind }]
    if (kind === 'swing') return [tr('Сесть на качели', 'Ride swing'), RockingChair, { pose: kind }]
    if (kind === 'seesaw') return [act === 'join' ? tr('Сесть напротив', 'Join seesaw') : tr('Сесть на балансир', 'Ride seesaw'), MoveVertical, { pose: kind }]
    return [act === 'join' ? tr('Сесть рядом', 'Join roundabout') : tr('Сесть на карусель', 'Ride roundabout'), FerrisWheel, { pose: kind }]
  }
  if (here.kind === 'cast')
    return [here.what === 'ice' ? tr('Опустить леску в лунку', 'Lower the line') : tr('Забросить удочку', 'Cast the line'), FishIcon, { item: rodId }]
  if (here.kind === 'fish') {
    const [, ru, en] = fish[here.what].name
    const name = here.intent === 'keep' ? tr('Положить ' + ru + ' в рюкзак', 'Keep the ' + en)
      : tr('Отпустить ' + ru, 'Let the ' + en + ' go')
    return [name, FishIcon, { item: here.what }]
  }
  if (here.kind === 'strand') {
    if (here.intent === 'retrofit')
      return [tr(...fitLabels[here.id]), Hand, here.id === 'felt' ? { garment: 'felt' } : { item: 'lens' }]
    const site = here.what
    const fit = here.bench ? tr(' · I — верстак', ' · I for workbench') : ''
    const name = {
      wire: tr('Протянуть провод', 'Run the wire'),
      span: tr('Проложить мостки', 'Lay the footbridge'),
      survey: s.surveyOn ? tr('Остановить самописец', 'Stop the recorder') + fit : tr('Включить самописец', 'Start the recorder'),
      rescue: tr('Подтянуться к другу', 'Reel in beside friend'),
      anchor: tr('Подтянуться', 'Reel yourself in'),
      a: tr('Нажать · I', 'Press · I'), b: tr('Нажать · II', 'Press · II'),
      latch: tr('Отодвинуть засов', 'Pull the bolt'),
      fold: s.foldOn ? tr('Вернуть стул', 'Put the chair back') + fit : tr('Повернуть ручку', 'Turn the dial'),
    }[site.act]
    return [name, Hand, { item: strands.toolFor(site) }]
  }
  if (here.kind === 'market') return grocerLabel(here.what)
  if (here.kind === 'specimen') return [tr('Показать Степану', 'Show Stepan') + ' · ' + titleOf(here.what),
    HandHelping, { item: here.what }]
  if (here.kind === 'grandma') {
    const { what: act, id } = here
    const name = act === 'tea' ? tr('Чокнуться с бабушкой', 'Toast Grandma')
      : act === 'show' ? tr('Показать бабушке', 'Show Grandma')
      : act === 'help' ? tr('Попросить бабушку перевязать', 'Ask Grandma for a bandage')
      : act === 'pie' ? tr('Угостить бабушку пирогом', 'Give Grandma a slice')
      : act === 'sew' ? tr('Спросить бабушку про 7–20', 'Ask Grandma about 7–20')
      : tr('Поздороваться с бабушкой', 'Greet Grandma')
    const item = id && (menu || act === 'show') ? ' · ' + titleOf(id) : ''
    return [name + item, act === 'tea' ? CupSoda : act === 'help' ? Bandage : HandHelping, { item: id }]
  }
  if (here.kind === 'tape') return tapeLabel(here.what, s.deck.fit, menu)
  if (here.kind === 'samovar') {
    const item = here.act === 'thermos' ? 'thermos' : ['fill', 'heat'].includes(here.act) ? 'flask' : undefined
    return [samovarLabel(here.act), Coffee, { item }]
  }
  if (here.kind === 'lump') return snowLabel(here)
  if (here.kind === 'snow' || here.kind === 'downhill') return winterLabel(here)
  if (here.kind === 'cleats' || here.kind === 'footwear' || here.kind === 'bandage') return fieldLabel(here)
  if (here.sheet) return [sheetLabel(here), here.intent === 'inspect' ? ScanSearch : NotebookPen, { item: here.sheet }]
  if (here.kind === 'claim') return [claimLabel('claim', s.claimStage, here.what, bag), NotebookPen]
  if (here.kind === 'discard' || here.kind === 'bin') return binLabel(here, menu)
  if (here.kind === 'pal') return palLabel(here, friends.nameOf)
  if (here.kind === 'cat' || here.kind === 'animal') return animalLabel(here)
  if (here.kind === 'hearth') return fireLabel(here, menu)
  if (['dish', 'flask', 'refill'].includes(here.kind) || here.subject === 'kettle' || here.subject === 'sink')
    return homeLabel(here, menu)
}
function syncDoor() {
  const quick = el('bagButton')
  if (quick) {
    belt.button(quick)
    belt.sync()
  }
  const button = el('shopDoor')
  const here = prompt.update(performance.now()), is = kind => here?.kind === kind && here.what
  context.sync(here)
  const cycle = is('cycle'), play = is('playground'), fixture = is('fixture')
  if (cycle && cycle !== 'park') ambience.expectCycle()
  const action = is('action'), pickup = here?.id, cat = is('cat'), beast = is('animal'), secret = is('secret'), bin = is('bin'), plant = is('plant'), hearth = is('hearth'), ware = is('ware'),
    dish = is('dish'), cuppa = is('tea'), tape = is('tape'), build = is('fort'), light = is('lamp'), wet = is('water'), duty = is('duty'), seat = is('seat'), bed = is('bed'), bar = is('bar'), edge = is('edge'), rope = is('rope'), belay = is('belay'), burs = is('burs'), snowy = is('snow'), pal = is('pal'), help = is('help'), find = is('find'), tin = is('tin'), strip = is('strip'), paw = is('paw'), load = is('heavy'), slippery = is('fish'), lift = is('sled'), soothing = is('leaf'), feeding = is('seeds')
  // During a ride nothing covers the view. E still gets up, and on a phone
  // there has to be something to press.
  const gliding = (s.ride?.speed > 1.2 || s.seat?.cycle?.speed > 1.2) && finePointer()
  const press = lastHand() === 'pad' ? 'X' : 'E', key = button.querySelector('kbd')
  if (key.textContent !== press) key.textContent = press
  button.classList.toggle('pad', press === 'X')
  button.toggleAttribute('hidden', !here || context.active() || gliding || cuppa?.act === 'wait' || tape?.act === 'wait' || strip === 'busy' || !!world?.cats.petting)
  button.classList.toggle('inspect', !!is('instrument') || !!is('anomaly') || !!is('sketch') || !!is('writerRadio') || !!is('quarry') || action === 'diagram' || action === 'tv' || action === 'computer')
  button.classList.toggle('rocket', sunPacks.includes(action) || action === 'pickup' || action === 'can')
  button.classList.toggle('gather', !!(strip || paw || bin || is('feeder') || is('shift') || is('parcel') || plant || burs || dish || cuppa || tape || build || is('lump') || fixture || light || wet || duty || hearth || pal || help || find || is('banknote') || tin || load || slippery || soothing || feeding))
  button.classList.toggle('buy', !!ware)
  // An offer is remembered for a moment, and by now they may have turned away from the screen.
  const tv = action === 'tv' ? world.tv[nearSet()] : null
  button.classList.toggle('watching', !!tv?.on)
  if (action === 'tv') button.title = tr('O · Выбрать видео на устройстве', 'O · Choose a video on this device')
  else button.removeAttribute('title')
  button.classList.toggle('pet', !!cat || !!beast || !!secret)
  button.classList.toggle('switch', !!secret)
  button.classList.toggle('bench', !!cycle || !!play || !!seat || !!bed || !!bar || !!edge || !!rope || !!belay || !!snowy || !!lift)
  button.classList.toggle('seated', !!s.seat)
  if (!ware) delete button.dataset.ware
  const pair = is('shoes'), garment = is('garment')
  const contextual = here && actionLabel(here)
  if (contextual) {
    showOffer(...contextual)
  } else if (is('aidFriend')) {
    const name = is('aidFriend').act === 'ask' ? tr('Попросить о перевязке', 'Ask for a dressing') : tr('Перевязать друга', 'Bandage friend')
    showOffer(name, Bandage)
  } else if (is('dressings')) {
    const name = tr('Взять бинты', 'Refill dressings')
    showOffer(name, Bandage)
  } else if (is('hatch')) {
    const name = tr('Вытянуть талон', 'Pull brass ticket')
    showOffer(name, HandHelping)
  } else if (is('hallClothes')) {
    const name = is('hallClothes') === 'summer' ? tr('Взять летнюю одежду', 'Take summer clothes')
      : tr('Взять тёплые вещи', 'Take warm clothes')
    showOffer(name, Shirt, { garment: bag.hallItems[0] })
  } else if (garment) {
    const item = garments[garment.id]
    const price = story() && !bag.ownsGarment(garment.id) ? ' · ' + money(item.price) : ''
    const name = tr('Примерить', 'Try on') + ' · ' + tr(...item.name) + price
    showOffer(name, Shirt, { garment: garment.id })
  } else if (pair) {
    const wearing = pair.hat ? s.hat === pair.id : pair.layer ? bag.layer(pair.id) : s.shoes === pair.id
    const item = pair.hat ? hatNames[pair.id] : pair.id === 'coat' && s.lined ? linedName :
      pair.layer ? layerNames[pair.id] : shoeNames[pair.id]
    const name = (wearing ? tr('Снять', 'Take off') : tr('Примерить', 'Try on')) + ' · ' + tr(...item)
    const symbol = pair.hat ? PersonStanding : !pair.layer ? Footprints : pair.id === 'hands' ? Hand : PersonStanding
    showOffer(name, symbol, { garment: pair.id })
  } else if (lift) {
    const name = lift.act === 'train' ? tr('Прицепиться сзади', 'Hold on behind') : lift.act === 'behind' ? tr('Сесть сзади', 'Sit behind') : tr('Сесть на санки', 'Sit on the sled')
    showOffer(name, lift.act === 'train' ? Disc : Sled, { item: lift.act === 'train' ? discId : undefined })
  } else if (soothing) {
    const name = tr('Приложить подорожник', 'Lay the plantain leaf on')
    showOffer(name, Plantain)
  } else if (paw) {
    const name = trailAction(paw.id)
    showOffer(name, PawPrint)
  } else if (strip) {
    const name = canMarkPoster(strip.name, bag) ? tr('Отметить путь Тишки', 'Trace Tishka’s trail') :
      tr('Оторвать листочек', 'Tear off a strip')
    showOffer(name, NotebookPen)
  } else if (tin) {
    const name = tr('Открыть коробку', 'Open the tin')
    showOffer(name, NotebookPen)
  } else if (feeding) {
    const name = tr('Насыпать семечек', 'Scatter seeds')
    showOffer(name, Bird, { pose: 'seeds' })
  } else if (load) {
    const name = load.act === 'push' ? tr(...load.label) : {
      release: tr('Отпустить', 'Let go'), feed: tr('Положить в костёр', 'Lay it on the fire'), log: tr('Поднять за конец', 'Lift one end'),
      car: tr('Толкать', 'Push'), stone: tr('Приподнять камень', 'Lift the stone'), climb: tr('Подняться', 'Climb up'),
      lower: tr('Спустить лестницу', 'Let the ladder down'), raise: tr('Убрать лестницу', 'Pull the ladder up'),
    }[load.act]
    showOffer(name, HandHelping)
  } else if (help) {
    const name = help.act === 'give' ? tr('Подать руку · ', 'Give a hand to ') + friends.nameOf(help.friend.slot) : help.act === 'take' ? tr('Взяться за руку', 'Take the hand') : tr('Убрать руку', 'Take your hand back')
    showOffer(name, HandHelping)
  } else if (find) {
    const verb = (isRare(find.id) || isTape(find.id) || find.id === dialId || strandKind(find.id)) ? tr('Взять ', 'Take the ') + tr(...food(find.id).ask) : { backpack: tr('Взять рюкзак', 'Take the backpack'), whistle: tr('Взять свисток', 'Take the whistle'), thermos: tr('Взять термос', 'Take the thermos'), [sledId]: tr('Взять санки', 'Take the sled'), [discId]: tr('Взять ледянку', 'Take the snow slider'), [mapperId]: tr('Взять прибор', 'Take the device') }[find.id]
    const name = story() && friends.others.length ? verb + tr(' · каждому', ' · one each') : verb
    showOffer(name, isRare(find.id) ? Rocket : isTape(find.id) ? CassetteTape : find.id === sledId ? Sled : find.id === discId ? Disc : find.id === 'backpack' ? Backpack : find.id === 'whistle' ? Megaphone : find.id === mapperId || find.id === dialId || strandKind(find.id) ? HandHelping : Coffee, { item: find.id })
  } else if (is('slip') || is('tune') || is('railway')) {
    const name = is('railway') ? railwayLabel(here.what, bag) : claimLabel(here.kind, s.claimStage, here.what, bag)
    showOffer(name, NotebookPen)
  } else if (is('anomaly')) {
    const name = traceLabel(here.what, s.loopMask)
    showOffer(name, NotebookPen)
  } else if (is('direct')) {
    showOffer(directLabel(here.act), here.act === 'answer' ? Phone : PhoneOff)
  } else if (is('teaLift')) {
    showOffer(teaLiftLabel(here.act), Coffee)
  } else if (is('stride')) {
    showOffer(strideLabel(here.metres), Footprints, { item: 'lens' })
  } else if (is('roomReply')) {
    showOffer(tr('Посмотреть записку на кресле', 'Read the slip on the chair'), NotebookPen)
  } else if (is('siding')) {
    const name = sidingLabel(here)
    showOffer(name, Hand, freightPrompt(here))
  } else if (is('carbonDoor') || is('coachGlass') || is('loadHatch')) {
    const name = is('loadHatch') ? hatchLabel(here.act) : is('coachGlass') ? coachLabel(here.act) : carbonLabel(here)
    showOffer(name, Hand)
  } else if (is('calendar')) {
    const name = here.what === 'train' ? trainLabel() : tr('Оторвать листок календаря', 'Tear off the page')
    showOffer(name, NotebookPen)
  } else if (is('thread')) {
    const name = tr('Взять ', 'Take ') + tr(...askFor(here.what))
    showOffer(name, HandHelping, { item: here.what })
  } else if (is('banknote')) {
    const name = tr('Поднять ', 'Pick up ') + money(here.what.value)
    showOffer(name, Banknote)
  } else if (is('token')) {
    const name = friends.others.length ? tr('Взять свой жетон', 'Take your token · one each')
      : tr('Взять шахтёрский жетон', 'Take the mine token')
    showOffer(name, HandHelping)
  } else if (is('writerRadio')) {
    const name = tr('Осмотреть приёмник', 'Inspect the radio')
    showOffer(name, Hand)
  } else if (is('sketch')) {
    const name = here.what.scribble ? tr('Прочитать надпись', 'Read scribble') : tr('Прочитать записку', 'Read note')
    showOffer(name, NotebookPen)
  } else if (is('tare')) {
    showOffer(tareLabel(is('tare')), is('tare') === 'ride' ? TrainFront : Hand)
  } else if (is('quarry')) {
    const name = worksLabel(is('quarry'), s.discoveries, bag)
    showOffer(name, NotebookPen)
  } else if (is('instrument')) {
    const name = instrumentLabel(here.what)
    showOffer(name, Scan)
  } else if (is('feeder')) {
    const name = quarryStage(s.discoveries, bag) === 'meter' ? worksLabel('meter') : feederLabel(is('feeder'))
    showOffer(name, Zap)
  } else if (is('shift') || is('parcel')) {
    const shift = is('shift')
    const name = !shift ? tr('Пункт сбора', 'Collection point')
      : tr('Подключить баки', 'Activate bins')
    showOffer(name, Trash2)
  } else if (plant || burs) {
    const name = burs ? tr('Снять репьи · ', 'Pull off burs · ') + burs : plant.kind === 'part' ? tr('Взять ', 'Take the ') + tr(...food(plant.food).ask) +
      (story() && friends.others.length ? tr(' · каждому', ' · one each') : '') : plant.food ? tr('Сорвать ', 'Pick a ') + tr(...food(plant.food).ask) : {
      strawberry: tr('Сорвать землянику', 'Pick a strawberry'), blueberry: tr('Собрать чернику', 'Pick blueberries'), lingonberry: tr('Собрать бруснику', 'Pick lingonberries'),
      raspberry: tr('Сорвать малину', 'Pick a raspberry'), dandelion: tr('Сорвать одуванчик', 'Pick a dandelion'), plantain: tr('Сорвать подорожник', 'Pick a plantain leaf'),
      burdock: tr('Оторвать репьи', 'Pull off burs'), branch: tr('Поднять палку', 'Pick up a stick'),
    }[plant.kind]
    showOffer(name, { strawberry: Cherry, raspberry: Cherry, lingonberry: Cherry, blueberry: Grape, dandelion: Flower, plantain: Plantain, branch: FlameKindling, mushroom: Mushroom, apple: Apple, part: isPart(plant?.food) ? CircuitBoard : food(plant?.food)?.kind === 'bottle' ? BottleWine : Trash2 }[plant?.kind] ?? Leaf, { item: burs ? 'burs' : plant.food || wildItems[plant.kind] })
  } else if (ware) {
    const name = tr('Купить ', 'Buy ') + tr(...food(ware.id).ask), price = money(ware.price)
    const portions = food(ware.id).portions - keeps(ware.id)
    const quantity = portions > 1 ? tr(' · порций ' + portions, ' · ' + portions + ' servings') : ''
    showOffer(name + quantity, ShoppingBasket, { item: ware.id, price })
    if (button.dataset.ware !== ware.id + price) button.dataset.ware = ware.id + price
  } else if (cuppa) {
    const { act, who } = cuppa
    const own = cuppa.breakfast && s.tea.settings
    const name = act === 'boil' ? tr('Поставить чайник', 'Put the kettle on')
      : act === 'brew' ? tr('Заварить чай', 'Brew the tea')
        : act === 'sugar' ? s.tea.lumps ? tr('Ещё кусочек', 'Add one more lump') : tr('Положить сахар', 'Add a sugar lump')
        : act === 'meal' ? tr(...mealPrompt(cuppa.breakfast.id, own))
        : act === 'take' ? own ? tr('Взять свой чай', 'Take your tea') : tr('Взять чай', 'Take the tea')
          : act === 'wait' ? ''
            : who?.me ? tr('Налить себе чаю', 'Pour yourself some tea')
              : who ? tr('Налить чаю · ', 'Pour tea for ') + friends.nameOf(who.slot) : tr('Налить стакан чая', 'Pour a glass of tea')
    showOffer(name, Coffee, { item: cuppa.breakfast?.id || (act === 'take' ? 'home-tea' : null) })
  } else if (build) {
    const { act, n, piece } = build
    const name = act === 'in' ? tr('Залезть внутрь', 'Crawl in')
      : act === 'home' ? tr('Вернуть на диван', 'Put it back on the sofa')
        : act === 'lift' ? s.fort.list[n].at === 'home' ? tr('Снять подушку с дивана', 'Take the cushion off') : tr('Взять подушку', 'Take the cushion')
          : piece.at === 'up' ? tr('Поставить', 'Stand it up') : piece.at === 'roof' ? tr('Положить сверху', 'Lay it across') : tr('Положить', 'Lay it down')
    showOffer(name, act === 'in' ? Tent : Sofa, { pose: piece && act !== 'in' && act !== 'lift' ? 'place' : null })
  } else if (is('carton')) {
    showOffer(tr('Взять пустой пакет из-под молока', 'Take the empty milk carton'), Hand, { item: kitchenCarton.food })
  } else if (fixture) {
    const { act, index, open } = fixture, store = kitchenStores[index]
    const name = act === 'gate' ? open ? tr('Закрыть калитку', 'Close gate') : tr('Открыть калитку', 'Open gate')
      : act === 'pull' ? tr('Отодвинуть стул', 'Pull out chair')
      : act === 'tuck' ? tr('Задвинуть стул', 'Tuck chair in')
      : act === 'draw' ? tr('Задёрнуть шторы', 'Close curtains')
      : act === 'part' ? tr('Раздвинуть шторы', 'Open curtains')
      : act === 'take' ? tr('Взять ', 'Take the ') + tr(...food(store.item).ask)
      : store.hinge ? act === 'open' ? tr('Открыть шкафчик', 'Open cupboard') : tr('Закрыть шкафчик', 'Close cupboard')
      : act === 'open' ? tr('Выдвинуть ящик', 'Open drawer') : tr('Задвинуть ящик', 'Close drawer')
    showOffer(name, Hand, { item: act === 'take' ? store.item : null })
  } else if (wet) {
    const { act, tap } = wet
    const name = act === 'flush' ? tr('Смыть', 'Flush') : act === 'bathe' ? tr('Встать под душ', 'Take a shower')
      : tap === 'shower' ? act === 'on' ? tr('Включить душ', 'Turn on the shower') : tr('Выключить душ', 'Turn off the shower')
        : act === 'on' ? tr('Открыть кран', 'Turn on the tap') : tr('Закрыть кран', 'Turn off the tap')
    showOffer(name, act === 'flush' ? Toilet : tap === 'basin' || tap === 'sink' ? Droplets : ShowerHead)
  } else if (light) {
    const name = light.flame ? light.on ? tr('Задуть свечу', 'Blow out the candle') : tr('Зажечь свечу', 'Light the candle')
      : light.on ? tr('Выключить свет', 'Turn off the light') : tr('Включить свет', 'Turn on the light')
    showOffer(name, light.flame ? Flame : Lightbulb)
  } else if (duty) {
    const hat = duty.act.startsWith('do') && helmets[duty.n - 1]
    const name = { lift: tr('Снять трубку', 'Lift the handset'), dial: tr('Набрать номер', 'Dial a number'), hang: tr('Положить трубку', 'Hang up'),
      light: tr('Включить свет', 'Turn on the light'), dark: tr('Выключить свет', 'Turn off the light'), don: hat && tr(`Надеть ${hat.ru} каску`, `Put on the ${hat.en} helmet`), doff: tr('Повесить каску', 'Hang the helmet up') }[duty.act]
    showOffer(name, hat ? HardHat : 'light dark'.includes(duty.act) ? Lightbulb : duty.act === 'hang' ? PhoneOff : Phone)
  } else if (rope) {
    const name = { tie: tr('Привязать верёвку', 'Tie the rope'), untie: tr('Снять верёвку', 'Take the rope'), up: tr('Лезть по верёвке', 'Climb the rope'), down: tr('Спуститься по верёвке', 'Go down the rope') }[rope.act]
    showOffer(name, Rope, { pose: rope.act, item: rope.act === 'tie' ? ropeId : undefined })
  } else if (belay) {
    const who = belay.friend ? friends.nameOf(belay.friend.slot) : ''
    const name = { belay: tr('Страховать · ', 'Belay ') + who, tie: tr('Привязаться · держит ', 'Tie in · held by ') + who, untie: tr('Отвязаться', 'Untie'), rest: tr('Отпустить верёвку', 'Let go of the rope') }[belay.act]
    showOffer(name, Rope, { pose: belay.act === 'rest' ? 'release' : belay.act })
  } else if (bar) {
    const rung = s.hang?.rung
    const name = !s.hang ? tr('Повиснуть', 'Hang on')
      : !rung ? tr('Подтянуться', 'Pull up') + (bar.count ? ' · ' + bar.count : '')
        : rung.end ? tr('Спрыгнуть', 'Drop down')
          : !rung.stride && !openRung(rung, friends.others) ? tr('Впереди занято', 'Next rung occupied')
            : tr('Перехватить', 'Next rung')
    showOffer(name, BicepsFlexed, { pose: barPose(s.hang) })
  } else if (edge) {
    const name = tr('Слезть', 'Climb down')
    showOffer(name, Mountain)
  } else if (bed) {
    const name = story() ? tr('Спать до утра', 'Sleep until morning') : tr('Спать до утра', 'Sleep until morning')
    showOffer(name, MoonStar)
  } else if (seat || secret) {
    const name = secret ? tr('Нажать на знак', 'Press the mark')
      : s.seat ? s.seat.tub ? tr('Выйти из ванны', 'Step out of the bath') : s.seat.lying ? tr('Встать', 'Get up') : tr('Встать', 'Stand up')
        : seat.lying ? tr('Прилечь', 'Lie down') : tr('Сесть', 'Sit down')
    showOffer(name, secret ? CircleDot : s.seat ? PersonStanding : seat.lying ? BedSingle : Armchair)
  } else if (action) {
    const name =
      action === 'rockets' ? tr('Взять ракету', 'Take rocket') :
      action === 'sparklers' ? tr('Взять бенгальский огонь', 'Take sparkler') :
      action === 'petards' ? tr('Взять петарды «Дятел»', 'Take Woodpecker firecrackers') :
      action === 'owls' ? tr('Взять петарды «Филин»', 'Take Eagle Owl bangers') :
      action === 'poppers' ? tr('Взять хлопушки', 'Take party poppers') :
      action === 'pickup' ? tr('Поднять ', 'Pick up ') + tr(...askFor(friends.drops.get(pickup).k)) :
      action === 'can' ? tr('Взять баллончик', 'Take spray can') :
      tv ? tv.needsTape ? tr('Вставить кассету', 'Insert tape')
        : tv.on ? tr('Выключить телевизор', 'Turn off TV') : tr('Включить телевизор', 'Turn on TV') :
      action === 'computer' ? pc?.on ? tr('Сесть за компьютер', 'Use computer') : tr('Включить компьютер', 'Turn on computer') :
      action === 'diagram' ? tr('Посмотреть схему', 'Read rail map') :
      action === 'buzz' ? tr('Нажать звонок', 'Buzz in') :
      action === 'raise' ? tr('Поднять прилавок', 'Lift counter hatch') :
      action === 'lower' ? tr('Опустить прилавок', 'Lower counter hatch') :
      action === 'openWindow' ? tr('Открыть окно', 'Open window') :
      action === 'closeWindow' ? tr('Закрыть окно', 'Close window') :
      action === 'open' ? tr('Открыть дверь', 'Open door') : tr('Закрыть дверь', 'Close door')
    const item = action === 'pickup' ? friends.drops.get(pickup).k : sunPacks.includes(action) ? action : null
    showOffer(name, null, { item })
  }
  return cat
}
function updateWalkInfo() {
  const [lat, lon] = walkCoordinates(s)
  const copy = el('copySpot')
  const title = t(location.protocol === 'file:' ? 'Copy coordinates' : 'Copy walk link') + ' · ' + lat + tr('° С, ', '° N, ') + lon + tr('° В', '° E')
  if (copy.title !== title) copy.title = title
  const address = world.roads.street(s.x, s.z)
  const car = aboard(s.x, s.z)
  const atStadium = onStadium(s.x, s.z, 5)
  const atPond = s.x > 1955 && s.x < 2110 && s.z > 91 && s.z < 291
  let name
  if (s.swimming) name = tr('Плавание', 'Swimming')
  else if (s.wading) name = tr('Мелководье', 'Wading')
  else if (s.onIce) name = tr('На льду', 'On the ice')
  else if (inStairs(s.x, s.z) && !player.onRoof) {
    const floor = Math.floor((s.stairStep + 16) / 16)
    name = tr('Новостроек, 4 · ' + floor + ' этаж', '4 Novostroyek · Floor ' + floor)
  } else if (inTicketOffice(s.x, s.z)) name = tr('Билетная касса', 'Ticket office')
  else if (inGrocer(s.x, s.z) && !player.onRoof) name = tr('Продукты у станции', 'Station grocery')
  else if (shopAt(s.x, s.z) && !player.onRoof) name = tr(...shopAt(s.x, s.z).title)
  else if (inSunShop(s.x, s.z) && !player.onRoof) {
    name = s.sunUpper
      ? tr('Солнышко · 2 этаж', 'Solnishko · Upstairs')
      : tr('Солнышко · 1 этаж', 'Solnishko · Ground floor')
  } else if (inShop(s.x, s.z) && !player.onRoof) name = tr('Пятёрочка', 'Pyaterochka')
  else if (car) name = tr('Электричка · Вагон ', 'Train · Car ') + car.number
  else if (atPond) name = tr('Лесной пруд', 'Forest pond')
  else if (atStadium) name = tr('Школьный стадион', 'School stadium')
  else if (s.x > 1289 && s.x < 1307 && s.z > -93 && s.z < -80)
    name = tr('Рынок на Юбилейной', 'Yubileynaya market')
  else if (Math.hypot(s.x + 56.7, s.z + 118.1) < 10.6) name = streetName('Кузнечное, КНИ')
  else name = streetName(address) || t('Kuznechnoe')
  const addressLabel = el('address')
  if (addressLabel.textContent !== name) addressLabel.textContent = name
}
function dock() {
  if (s.mode === 'map' && sketch?.tool) return sketch.show()
  if (s.mode === 'walk') {
    bar.className = 'walkInfo glass'
    // On a touchscreen the bar is a small label. Tap it for the walk link.
    const tag = finePointer() ? 'div' : 'button'
    bar.innerHTML =
      `<${tag} id="where"${finePointer() ? '' : ' aria-expanded="false"'}><b id="address"></b><small id="geo"></small></${tag}>` +
      btn('copySpot', Link, location.protocol === 'file:' ? 'Copy coordinates' : 'Copy walk link', 'round')
    updateWalkInfo()
    if (!finePointer()) el('where').onclick = () =>
      el('where').setAttribute('aria-expanded', String(bar.classList.toggle('open')))
    const button = el('copySpot')
    button.onclick = async () => {
      const { coordinates, text } = shareWalk(location.href, s, player)
      const offline = location.protocol === 'file:'
      try {
        await navigator.clipboard.writeText(text)
        // The button ticks it off. Its name says so to those who have the page read out.
        if (!button.isConnected) return
        button.innerHTML = icon(Check)
        button.ariaLabel = t(offline ? 'Coordinates copied' : 'Walk link copied')
        setTimeout(() => {
          if (el('copySpot') !== button) return
          button.innerHTML = icon(Link)
          button.ariaLabel = button.title
        }, 1800)
      } catch {
        // Permission can arrive after a change of view or a new walk.
        if (!button.isConnected) return
        el('geo').textContent = coordinates
        el('geo').className = 'spot'
        // They stand there picked out, ready for a copy by hand.
        getSelection().selectAllChildren(el('geo'))
      }
    }
    return
  }
  const onMap = s.mode === 'map'
  const draw = tr('Рисовать на карте', 'Draw on the map')
  const drawing = `<button id="draw" class="pill glass" aria-keyshortcuts="P" aria-label="${draw}" title="${draw} · P">${icon(PencilLine, 17)}<span>${tr('Рисовать', 'Draw')}</span></button>`
  if (onFoot()) {
    bar.className = 'places folded'
    const copy = onMap && views.overWalk && bag.counterfoil && mapEquipped(bag)
      ? `<button id="copyMenu" class="pill glass">${icon(MapPin, 17)}${copyTitle()}</button>` : ''
    bar.innerHTML = `<div class="dockHead">${copy}${onMap && sketch ? drawing : ''}</div>`
    if (copy) el('copyMenu').onclick = openCopy
    if (el('draw')) el('draw').onclick = () => sketch.take('pen')
    return
  }
  const collapsed = onMap ? mapFolded : folded
  bar.className = 'places' + (collapsed ? ' folded' : '')
  const fresh = !onMap && world && !walkSpot()
  const buttons = []
  if (fresh) buttons.push(`<button id="startWalk" class="pill accent">${icon(Footprints, 17)}${tr('Начать прогулку', 'Start walking')}</button>`)
  buttons.push(`<button class="pill glass" id="collapse" aria-expanded="${!collapsed}">${icon(Images, 17)} ${t('Places')} ${icon(collapsed ? ChevronUp : ChevronDown, 14)}</button>`)
  if (onMap) {
    if (world) {
      const resume = !!walkSpot()
      const pick = resume ? tr('Новый старт', 'New start') : tr('Выбрать старт', 'Pick walk start')
      buttons.push(`<button id="pick" class="pill ${resume ? 'glass' : 'accent'}">${icon(Footprints, 17)}${pick}</button>`)
    }
    if (sketch) buttons.push(drawing)
    if (world) {
      const length = (trip.length / 1000).toLocaleString(english ? 'en' : 'ru', { maximumFractionDigits: 1 })
      buttons.push(`<button id="mapRoute" class="pill glass">${t('Okunovka route')} · ${length}${tr(' км', ' km')}</button>`)
    }
  } else {
    if (world) {
      buttons.push(`<button id="route" class="pill ${fresh ? 'glass' : 'accent'}" aria-label="${tr('Маршрут к Окунёвке', 'Okunovka route')}">${icon(Route, 18)}<span>${t('Okunovka route')}</span><span class="shortRoute">${tr('Маршрут', 'Route')}</span></button>`)
      buttons.push(`<button hidden id="walkView" class="pill glass">${icon(Footprints, 17)}${t('Walk here')}</button>`)
    }
    if (!learned('orbit')) buttons.push(`<span class="instruction">${icon(Orbit, 15)}${tr(' Тяните для поворота <em></em> Колесо для масштаба', ' Drag to rotate <em></em> Scroll to zoom')}</span>`)
  }
  bar.innerHTML = `<div class="dockHead">${buttons.join('')}</div>
    ${
      collapsed
        ? ''
        : `<div class="rail">${btn('back', ChevronLeft, 'Previous places')}<div id="strip">` +
          places
            .map(
              (p) =>
                `<button class="tile" data-place="${p.id}" aria-label="${tr('Открыть', 'Visit')} ${nameOf(p)}"><img loading="lazy" decoding="async" alt="" src="${previewURL(p.photos[0])}"><b>${labelOf(p)}</b></button>`,
            )
            .join('') +
          '</div>' +
          btn('more', ChevronRight, 'More places') +
          '</div>'
    }`
  el('collapse').onclick = (e) => {
    if (el('strip')) stripScroll = el('strip').scrollLeft
    if (onMap) mapFolded = !mapFolded
    else {
      folded = !folded
      savePreference('folded', s.folded = folded)
    }
    dock()
    if (!e.detail) el('collapse').focus({ preventScroll: true })
    dirty = true
  }
  if (el('pick')) el('pick').onclick = () => pickStart()
  if (el('draw')) el('draw').onclick = () => sketch.take('pen')
  if (el('route')) el('route').onclick = () => beginRoute()
  if (el('startWalk')) el('startWalk').onclick = () => switchMode('walk')
  if (el('walkView')) {
    el('walkView').onclick = () => walkFrom()
    syncReset()
  }
  if (el('mapRoute')) el('mapRoute').onclick = () => beginRoute()
  if (!collapsed) {
    const strip = el('strip')
    strip.onclick = (e) => {
      const b = e.target.closest('.tile')
      if (b) visit(places.find((p) => p.id === b.dataset.place))
    }
    strip.onwheel = (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault()
        strip.scrollLeft += e.deltaY
      }
    }
    strip.onscroll = () => {
      if (!strip.isConnected) return
      el('back').hidden = strip.scrollLeft < 7
      el('more').hidden = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 7
    }
    strip.scrollLeft = stripScroll
    strip.onscroll()
    const shift = (d) =>
      strip.scrollBy({ left: d * strip.clientWidth * 0.73, behavior: reduced ? 'instant' : 'smooth' })
    el('back').onclick = () => shift(-1)
    el('more').onclick = () => shift(1)
  }
}
function detail(p) {
  const revisit = views.overWalk && returnStop(p.id, bag)
  const nearby = p.nearby && places.find((place) => place.id === p.nearby)
  bar.className = 'detail glass'
  const transfer = p.summit || p.bench || p.press
  const picture = transfer ? `<div class="summitStamp">${icon(p.icon, 33)}7–20</div>`
    : `<button id="photo" aria-label="${tr('Увеличить картинку', 'Enlarge picture')} · ${nameOf(p)}">
    <img src="${photoURL(p.photos[0])}" alt="${nameOf(p)}">${p.photos.length > 1
      ? `<span class="photoCount">${icon(Images, 15)}${p.photos.length}</span>` : icon(Scan, 17)}</button>`
  const description = !transfer ? tr(p.aboutRu, p.about) : p.press
    ? revisit ? tr('Обратный адрес отпечатался и на карте.', 'The return address rubbed off on the map.')
      : tr('Оттиск есть. Для поездки надень карту.', 'Proof on file. Equip the map to travel.')
    : p.bench && revisit
    ? tr('Спуск по наряду. Проезд бесплатный.', 'Shift transfer. No fare due.') : revisit
    ? tr('Проезд оплачен. Действителен каждый вторник.', 'Fare paid. Valid every Tuesday.')
    : tr('Проезд оплачен. Надень карту для поездки.', 'Fare paid. Equip your map to travel.')
  const about = transfer || onFoot() ? `<p>${description}</p>` :
    `<details class="placeAbout"><summary>${icon(p.icon || MapPin, 15)}${tr('О месте', 'About this place')}${icon(ChevronDown, 15)}</summary><p>${description}</p></details>`
  bar.innerHTML = `${picture}
    <section><h2>${tr(p.shortRu, p.name)}</h2>${!english && p.shortRu === p.ru ? '' : `<small lang="ru">${p.ru}</small>`}${about}
    <div class="actions">
    ${onFoot() ? '' : '<button id="walkHere" class="accent pill">' + icon(Footprints, 16) + t('Walk here') + '</button>'}
    ${revisit ? '<button id="returnHere" class="accent pill">' + icon(MapPin, 16) + tr('Переместиться сюда', 'Teleport here') + '</button>' : ''}
    ${p.id === 'station' ? `<button class="pill" id="railMapButton">${icon(TrainFront, 16)}${tr('Схема электрички', 'Rail map')}</button>` : ''}
    ${onFoot() ? '' : (p.otherWalk ? '<button id="otherWalk" class="pill">' + icon(Camera, 16) + tr(p.otherWalk.ru, p.otherWalk.en) + '</button>' : '') +
      (p.lookout ? '<button class="pill" id="lookout">' + icon(Camera, 16) + tr('Вид из окна', 'Window view') + '</button>' : '') +
      (p.stop ? '<button class="pill" id="join">' + icon(Route, 15) + tr('Маршрут', 'Route') + '</button>' : '') +
      (nearby ? '<button id="nearby" class="pill">' + icon(nearby.icon, 16) + labelOf(nearby) + '</button>' : '')}
    </div></section>${btn('close', X, 'Close place', 'round')}`
  if (!transfer) el('photo').onclick = () => gallery(p)
  const notes = bar.querySelector('.placeAbout')
  if (notes && s.mode === 'map') notes.ontoggle = () => {
    if (!notes.open || !notes.isConnected || views.selected !== p) return
    chart.reveal(p.pose[0], p.pose[1], el('mapGuide').getBoundingClientRect().bottom, bar.getBoundingClientRect().top)
    dirty = true
  }
  if (el('walkHere')) el('walkHere').onclick = () => walkFrom(p)
  if (revisit) el('returnHere').onclick = () => {
    if (s.mode !== 'map' || !views.overWalk || views.selected !== p || friends.waiting || turningDay) return
    const problem = returnTo(p.id, 'map')
    if (problem) tell(problem)
  }
  if (p.id === 'station') el('railMapButton').onclick = showRailMap
  if (el('otherWalk')) el('otherWalk').onclick = () => {
    leave()
    startWalk({ place: { id: p.id, pose: p.pose, ...p.otherWalk } })
  }
  el('close').onclick = closePlace
  if (el('nearby')) el('nearby').onclick = () => visit(nearby)
  if (el('lookout')) el('lookout').onclick = () => lookout(p.lookout)
  if (el('join'))
    el('join').onclick = () => beginRoute({ d: trip.stops.find(({ label }) => label === p.stop).d, playing: false })
}
async function openPhoto(i) {
  leave()
  photo = (i + local.length) % local.length
  const p = local[photo]
  compareModel = false
  views.enter('photo')
  s.x = p.x
  s.z = p.z
  s.yaw = p.yaw || 0
  s.pitch = 0
  fov = 72
  sync()
  photoBar()
  viewer ??= sphereViewer(world.renderer)
  tell(sign([LoaderCircle], t('Loading panorama…')), 20000)
  try {
    await viewer.load(asset(p.src))
    if (local[photo] !== p || s.mode !== 'photo') return
    el('status').hidden = true
    dirty = true
  } catch {
    if (local[photo] === p && s.mode === 'photo') tell('This local panorama could not be opened.')
  }
}
function photoBar() {
  const p = local[photo]
  bar.className = 'pano glass'
  bar.innerHTML =
    btn('prev360', ChevronLeft, 'Previous panorama') +
    `<div><b>${nameOf(p)}</b><small></small></div>` +
    btn('next360', ChevronRight, 'Next panorama') +
    btn('exit360', X, 'Leave panorama', 'round') +
    `<button class="pill glass" id="toggleModel" title="${tr('Сравнить панораму с моделью (C)', 'Switch between the panorama and approximate 3D view (C)')}"></button>`
  const toggle = el('toggleModel')
  toggle.onclick = () => {
    compareModel = !compareModel
    renderCompare()
  }
  function renderCompare() {
    toggle.setAttribute('aria-pressed', String(compareModel))
    toggle.innerHTML = compareModel
      ? icon(Camera, 16) + tr(' К панораме', ' Show 360°')
      : icon(Box, 16) + tr(' К модели', ' Show 3D')
    bar.querySelector('small').textContent = compareModel
      ? tr('Модель · ', 'Approximate view · ') + (photo + 1) + ' / ' + local.length
      : tr(p.dateRu || p.date, p.date) +
        ' · ' +
        (photo + 1) +
        ' / ' +
        local.length +
        tr(' · Локально', ' · Local only')
    dirty = true
  }
  renderCompare()
  el('prev360').onclick = () => openPhoto(photo - 1)
  el('next360').onclick = () => openPhoto(photo + 1)
  el('exit360').onclick = () => switchMode('aerial')
}

function beginRoute({ d = 0, playing = !reduced, foot = false } = {}) {
  leave()
  route = routePlayer({ trip, H, bar, icon, btn, exit: reset, redraw: () => { dirty = true } }, { d, playing, foot })
  views.enter('aerial')
  sync()
  route.show()
}
function zoom(factor, x, y) {
  if (route) return
  flight = null
  if (s.mode === 'map') chart.zoom(factor, x, y)
  else if (s.mode === 'photo') fov = clamp(fov / factor, 32, 95)
  else if (s.mode === 'walk') {
    const limit = s.binoculars ? lensLimit(bag.craftGrade('scope')) : 12
    s.fov = clamp(s.fov / factor, limit, s.binoculars ? s.walkLens / 1.5 : s.walkLens)
    // Two fingers do it without binoculars. All the way out is the usual lens again.
    if (!s.binoculars) s.pinched = !(s.autoLens = s.fov === s.walkLens)
  } else s.r = clamp(s.r / factor, 12, 1940)
  dirty = true
}
function learnOrbit() {
  if (learned('orbit')) return
  learn('orbit')
  document.querySelector('.instruction')?.remove()
}
function move(right, back) {
  if (s.mode === 'map') {
    chart.view.x += right / chart.view.scale
    chart.view.z += back / chart.view.scale
  } else {
    let X = s.x + cos(s.yaw) * right + sin(s.yaw) * back,
      Z = s.z - sin(s.yaw) * right + cos(s.yaw) * back
    // The outskirts can be visited, but the view does not wander off from there.
    s.x = clamp(X, Math.min(oldWest, s.x), Math.max(oldEast, s.x))
    s.z = clamp(Z, Math.min(oldNorth, s.z), Math.max(oldSouth, s.z))
  }
  flight = null
  dirty = true
}
function lowerLens() {
  s.autoLens = s.binoculars.autoLens
  s.fov = s.autoLens ? s.walkLens : s.binoculars.fov
  s.binoculars = null
  el('app').classList.remove('binoculars')
}
function useLens(keepHeld = false) {
  if (s.mode !== 'walk') return
  if (!s.binoculars && !bag.lenses) return belt.show()
  if (s.binoculars) {
    lowerLens()
    if (selection.temporary === 'lens') finishTool()
    else if (!keepHeld) s.lens = false
  } else {
    putInHand('lens', 'pocket', undefined, s.gear.neck === 'lens')
    belt.hide()
    s.binoculars = { fov: s.fov, autoLens: s.autoLens }
    s.autoLens = false
    const grade = bag.craftGrade('scope')
    s.fov = Math.max(lensLimit(grade), s.fov / (3 + grade))
    el('app').classList.add('binoculars')
  }
  dirty = true
}

// With nothing in hand, a click points at what you see for everyone on the walk.
function point(aim) {
  const grade = s.laserOn ? bag.craftGrade('laser') : 0
  if (grade && (s.hold || player.climbing || s.seat?.cycle || s.seat?.play || s.seat?.snow)) return
  if (!points.point(aim, grade)) return
  if (!grade && s.neural) bag.learn('marker')
  friends.stopWave()
  dirty = true
}

// `aim` is the spot under a finger. It is null while the click may turn into
// a drag, and nothing at all in the middle of the view.
function primaryAction(button, aim) {
  if (usingButton || !canThrow() || s.fling < Infinity) return
  if (s.paper || s.apparel) return examine()
  if (s.seat?.play) return playground.press()
  if (s.seat?.cycle) {
    if (cycling.ring()) {
      world.residents.bell(s)
      friends.sound?.('bikeBell')
    }
    return
  }
  if (tosses.charging) return tosses.cancel()
  usingButton = button
  if (s.tapes) return tapes(music.press())
  if (s.lens) return useLens(true)
  if (s.can) {
    if (spray.press()) dirty = true
    return
  }
  if (s.cracker) {
    if (petards.use()) dirty = true
    return
  }
  if (s.finds === 'sticks') {
    const result = campfire.stoke()
    if (result) dirty = true
    if (result?.no) refuse()
    return
  }
  if (s.finds === 'leaves') return layLeaf()
  if (s.finds) {
    nibbling = !!mouthful[s.finds]
    if (wild.use()) dirty = true
    return
  }
  if (s.food) {
    const { way } = food(s.food)
    if (way === 'play') windUp(button)
    else if (way === 'fish') useRod()
    else if (way === 'tie') useRope(ropes.tie())
    else if (way === 'sled') {
      if (!sledding.press()) return
      el('status').hidden = true
      dirty = true
      friends.moved()
    }
    else if (way === 'rocket') rocketAction('launch')
    else if (way === 'deck' || way === 'tape') {
      const done = music.press()
      done ? tapes(done) : way === 'tape' && belt.show()
    }
    else if (way === 'strand') {
      if (strands?.fire()) dirty = true
    }
    else if (way === 'dial') openDial()
    else if (isPart(s.food)) {
      if (dial && sockets[s.dial] === s.food) return fitDial(s.food)
      const done = music?.press()
      done ? tapes(done) : belt.show()
    }
    else if (way === 'map') switchMode('map')
    else if (['cook', 'rest', 'look'].includes(way)) belt.show()
    else if (campfire.press() || meals.press()) dirty = true
    return
  }
  if (s.sparkler) {
    if (snow.lightSparkler(bag)) dirty = true
    return
  }
  // Another stroke of the arms and legs.
  if (s.seat?.snow && !heldItem(s)) {
    if (angels.press()) dirty = true
    return
  }
  if (s.laserOn && !heldItem(s)) {
    if (aim !== null) point(aim)
    return
  }
  if (s.rocket || (!s.snowball && fireworkShow.target())) return rocketAction('launch')
  const action = s.season === 3 && snow.use()
  if (!action) {
    if (aim !== null && !heldItem(s)) point(aim)
    return
  }
  if (action === 'throw') friends.throwSnowball(snow.aimed)
  dirty = true
}

let markedOffer
function touchFocus(e) {
  if (!markedOffer || !canThrow() || paused() || s.wave || s.binoculars || s.tapes || s.seat?.snow ||
      heldItem(s) && markedOffer.kind !== 'strand' || tosses.charging || s.fling < Infinity) return
  return tappedOffer(markedOffer, el('focusMark'), e)
}

// The crosshair shows while there is something to aim, and around a spray can
// it is as wide as the line would be on that surface.
function syncAim(cat) {
  syncGoOn()
  const aim = el('aim')
  const looking = s.mode === 'walk' && !paused() && !world.cats.petting && !modal.open && !s.wave && !s.binoculars
  const free = looking && (!cat || s.laserOn)
  const hit = free && s.can && spray.aim()
  const ring = hit?.holds || (free && s.can && performance.now() < capShown)
  const laser = !!(free && s.laserOn && !heldItem(s) && !player.climbing)
  aim.classList.toggle('laser', laser)
  aim.toggleAttribute('data-ready', !!(laser || free && (heldItem(s) || snow.action() || fireworkShow.target())))
  aim.classList.toggle('ring', !!ring)
  // What the arms have left on a wall.
  const arms = s.mode === 'walk' && !modal.open ? climbing?.arms ?? null : null
  aim.classList.toggle('arms', arms !== null)
  const wraps = arms !== null && !s.climb?.rope && !s.tied && s.wrapGrade
  if (wraps) {
    const grips = player.gripsLeft
    if (aim.dataset.wraps !== String(wraps)) aim.dataset.wraps = wraps
    if (aim.dataset.grips !== String(grips)) aim.dataset.grips = grips
  } else if (aim.hasAttribute('data-wraps')) {
    delete aim.dataset.wraps
    delete aim.dataset.grips
  }
  const mark = el('focusMark')
  const position = looking && arms === null && !ring && (!heldItem(s) || prompt.shown?.kind === 'strand') && !el('shopDoor').hidden &&
    focusPosition(prompt.shown, world.project, innerWidth, innerHeight)
  markedOffer = position && prompt.shown
  if (position) mark.style.transform = `translate3d(${position[0]}px, ${position[1]}px, 0)`
  if (mark.hidden === !!position) mark.hidden = !position
  if (arms !== null) {
    aim.style.setProperty('--arms', arms)
    aim.classList.toggle('tired', arms < tired)
  }
  if (ring) aim.style.setProperty('--ring', Math.max(4, spray.spread(hit) * innerHeight / 2 / Math.tan(s.fov * Math.PI / 360)).toFixed(1) + 'px')
}

function navigate(groundStep, preview) {
  const gestures = viewGestures((finger, e) => {
    if (touchLook(finger, e, s, tuning, innerWidth, innerHeight)) dirty = true
  }, e => {
    if (sparkPointer === e.pointerId) cancelSpark()
    sketch?.cancel(e)
  })
  const touch = touchWalk({ el, modal, keys, s, paddling, grasp, interact, jumpOrStand,
    windUp: () => windUp('touch'), throwIt: () => throwIt('touch'), cancelThrow: () => tosses?.cancel('touch') })
  window.addEventListener('resize', () => touch.release(true))
  let sparkPointer, sparkButton
  // A held thumb or drag belongs to the view where it started.
  releaseControls = (keepWalk = false) => {
    shortcut.cancel()
    phone?.cancelDrag()
    sparkPointer = undefined
    letGo()
    tosses?.cancel()
    look.reset()
    if (keepWalk) keys.stopMoving()
    else keys.clear()
    touch.release(keepWalk)
    player.stop()
    sketch?.drop()
    gestures.reset()
    dirty = true
  }
  function showPanel(html, kind) {
    if (kind === 'phone' && s.watch) {
      blockedInBag = returnBlocked()
      freightBlocked = bag.freight && returnBlocked('freight')
    }
    walkDialog(html, kind)
    if (kind === 'phone') teacher.did('phone')
  }
  function strapReceiver(attach) {
    if (!story() || turningDay || friends.waiting || !music.mine() || !music.handy() || !bag.pack ||
      !toolOf(deckId, s.deck.fit)?.far || s.mode !== 'walk') return false
    if (!(attach ? bag.attachReceiver(s.deck.fit) : bag.detachReceiver())) return false
    if (attach && s.food === deckId) putInHand(null)
    ambience.forage('clink', s, .45)
    friends.moved(true)
    phone?.refresh()
    dirty = true
    return true
  }
  const canLine = () => !turningDay && !friends.waiting && s.mode === 'walk' && canSet(dial?.level(), 'season')
  function craft(id, grade, part, base) {
    if (base === 'tetrad' && s.food === base && Number.isFinite(s.mealAge)) return false
    if (turningDay || friends.waiting || s.mode !== 'walk' || !bag.craft(id, grade, part, base)) return false
    if (s.finds === 'sticks' && !s.sticks || s.food === base && !bag.portions(base)) putInHand(null)
    else if (base === 'tetrad' && s.food === base) meals.held()
    return finishFitting(part, true)
  }
  const atGrocer = () => s.mode === 'walk' && !player.onRoof && inGrocer(s.x, s.z)
  function sellFish(ids, expected) {
    if (turningDay || friends.waiting || !atGrocer() || bag.fishQuote(ids) !== expected) return 0
    const paid = bag.sellFish(ids)
    if (paid) {
      if (ids.includes(s.food)) {
        if (!bag.portions(s.food)) putInHand(null)
        else meals.held()
      }
      ambience.forage('coins', s)
      friends.moved(true)
      dirty = true
    }
    return paid
  }
  function returnContainers() {
    if (turningDay || friends.waiting || !atGrocer()) return 0
    const paid = bag.returnContainers()
    if (paid) {
      if (isRest(s.food) && !bag.portions(s.food)) putInHand(null)
      ambience.forage('coins', s)
      friends.moved(true)
      dirty = true
    }
    return paid
  }
  forecast = partForecast({ s, bag, nearby: (x, z, r) => world?.spareParts(x, z, r) ?? [],
    taken: p => wild.taken(p), blocked: () => turningDay || friends.waiting,
    sound: () => { ambience.forage('clink', s, .45); dirty = true } })
  inspector = itemInspector({ s, bag, modal, forecast, icon, dialog: walkDialog, reduced, mapPicture: () => mapper?.picture(),
    paperAction, bins: () => collectionBins,
    readOrder() {
      if (!turningDay && !friends.waiting && quarryStage(s.discoveries, bag) === 'rim') {
        friends.discover(clues.dispatch)
        dirty = true
      }
    },
    clink: () => ambience.forage('clink', s, .45),
    pullLuggage(id) {
      if (!story() || turningDay || friends.waiting || s.mode !== 'walk' || !bag.neural || !bag.pack || !bag.bay || bag.luggageUsed)
        return tr('Бирка не отзывается.', 'No answer from the tag.')
      if (!fits(s, bag, id)) return tr('Освободи место в рюкзаке.', 'Make room in your backpack.')
      if (!bag.pullLuggage(id, s.overnight?.gear))
        return tr('Выдача не удалась. Посылка в баке.', 'Delivery failed. Your parcel is still at the bin.')
      ambience.forage('clunk', s)
      friends.moved(true)
      dirty = true
    },
    equip() {
      if (turningDay || friends.waiting || s.mode !== 'walk' || !bag.installChip()) return false
      showCompass()
      syncNotebook()
      needle.turn(s.yaw, s.disoriented, reduced)
      ambience.forage('clunk', s)
      friends.moved(true)
      dirty = true
      return true
    },
    combine: { attachReceiver: () => strapReceiver(true), detachReceiver: () => strapReceiver(false),
      canLine, craft,
      baking: () => kitchen.baking(),
      bake() {
        if (turningDay || friends.waiting || !kitchen.bake()) return false
        dirty = true
        friends.moved(true)
        return true
      },
      skewer(from) {
        if (turningDay || friends.waiting || !campfire.skewer(from)) return false
        friends.moved(true)
        return true
      },
      fitCoat: part => finishFitting(part, bag.fitCoat(part, canLine())),
      fitWatch: part => finishFitting(part, !turningDay && !friends.waiting && s.mode === 'walk' && bag.fitWatch(part)),
      music: () => music, fitDial, hold: putInHand, refresh: () => phone?.refresh(),
      changeTape: tape => tapes(music.change(1, tape)), fitPart: part => tapes(music.refit(part)) } })
  function finishFitting(part, fitted) {
    if (!fitted) return false
    if (s.food === part && !bag.portions(part)) putInHand(null)
    ambience.forage('clink', s, .45)
    friends.moved(true)
    phone?.refresh()
    dirty = true
    return true
  }
  // Right-click belongs to the inventory even over an empty cell, the
  // portrait or a popup. Leave ordinary browser actions alone elsewhere.
  modal.addEventListener('contextmenu', e => {
    if (phone?.page === 'inventory' || inspector.active) e.preventDefault()
  })
  const inspectButton = el('inspectHeld')
  inspectButton.innerHTML = icon(Scan, 23)
  inspectButton.setAttribute('aria-label', tr('Осмотреть', 'Inspect'))
  inspectButton.onclick = examine
  // A saved outfit or party slot may have changed while the town loaded.
  if (world) preview.prepare()
  phone = makePhone({ modal, bag, s, icon, preview, quietUI, handoff: () => handoff, inspectItem: inspector.open, craft, toggleLaser, toggleViewer, flaskAction, finder, atGrocer, returnContainers, sellFish, reduced, aid, returnTo, travelBlock: () => blockedInBag || returnBlocked(), handleCopy, rideInParcel, toggleFlashlight, flashlightButton, bins: () => collectionBins,
    raiseWrist: wrist.toggle,
    gearChanged(sound) {
      if (lostApparel()) putInHand(null, 'stow')
      if (sound) ambience.forage(sound, s, sound === 'rip' ? .32 : 1)
      s.pack = bag.pack
      showCompass()
      friends.moved(true)
      dirty = true
    },
    slot: mySlot,
    bench: () => workbench(s, walkEye),
    retrofit,
    turnStamp() {
      if (turningDay || friends.waiting || !story() || !bag.neural || !bag.postmarks.night || bag.postmarks.express) return false
      // The phone shows the blue print before the player lifts the corner.
      if (!bag.markPaperSeen('postmarks', false, () => readPaper('postmarks', bag, s.watch?.day, true))) return false
      ambience.forage('rustle', s)
      syncNotebook()
      dirty = true
      return true
    },
    fitDial, openDial, useLens, toggleItem, putDown, consume, music: () => music, playMusic, changeTape: (by, tape) => tapes(music.change(by, tape)), fitPart: part => tapes(music.refit(part)), rocketAction, showOnMap, aimedRocket: () => fireworkShow.target(), quarry, mapped: canMap, openMap: () => switchMode('map', false), dialog: showPanel, catLocations: world?.cats.locations, callCat, level: player.surface })
  // A local tape replaces the channel on this device for this session only.
  chooseTape = () => {
    releaseControls()
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'video/mp4,video/webm'
    input.onchange = () => {
      const file = input.files[0], set = nearSet()
      if (!file || !set) return
      world.tv[set].insert(file)
      if (!world.tv[set].on) switchTV(true, set)
      world.tv.update(s, !ambience.enabled, tapeFailed)
      dirty = true
    }
    input.click()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      suspendControls()
      world?.tv.unload()
    } else dirty = true
  })
  showRailMap = () => {
    const title = tr('Схема электрички', 'Commuter rail map')
    showPanel(`<div class="railHeading">${icon(TrainFront, 21)}${title}
      <button id="railZoom" class="round"></button></div>
      <div class="railPaper" tabindex="0"><canvas role="img"></canvas></div>`, 'railMap')
    modal.setAttribute('aria-label', title)
    const paper = modal.querySelector('.railPaper'), zoom = el('railZoom')
    readDiagram(paper.firstChild, english)
    function size(large, x = 0, y = 0) {
      paper.classList.toggle('enlarged', large)
      paper.scrollTo(x * paper.scrollWidth - paper.clientWidth / 2, y * paper.scrollHeight - paper.clientHeight / 2)
      zoom.innerHTML = icon(large ? Minus : Plus)
      zoom.title = large ? tr('Уменьшить', 'Zoom out') : tr('Увеличить', 'Zoom in')
      zoom.setAttribute('aria-label', zoom.title)
      zoom.onclick = () => size(!large)
    }
    paper.firstChild.onclick = (e) => {
      size(!paper.classList.contains('enlarged'), e.offsetX / e.target.clientWidth, e.offsetY / e.target.clientHeight)
    }
    size(false)
    paper.focus({ preventScroll: true })
  }
  // The notebook from a cairn. New lines appear while the reader studies the inserts.
  showNotebook = top => {
    ambience.forage('clunk', s)
    showPanel('<div class="held"></div>', 'notebook')
    modal.setAttribute('aria-label', tr('Тетрадь на вершине', 'Summit notebook'))
    modal.dataset.top = top.id
    // Enter signs, and held a little too long it would shut the book as well.
    modal.querySelector('.held').onkeydown = e => {
      if (e.repeat && e.key === 'Enter') e.preventDefault()
    }
    writeNotebook()
  }
  // The computer stays as it was left, and shows its screen to the room.
  showComputer = () => {
    pc ??= desktop({
      watch: s.watch,
      printPage: s.watch && (page => {
        if (turningDay || friends.waiting || !powered(s)) return 'offline'
        if (!canPrint(s)) return 'busy'
        if (!bag.queuePrint(page)) return 'failed'
        s.printStarted = performance.now() / 1000
        ambience.forage('printer', printerTray)
        dirty = true
      }),
      reduced, powered: () => powered(s), sound: kind => ambience.forage(kind, s), hearing: () => ambience.enabled, toggleSound: () => ambience.toggle(),
      leave: () => usingComputer() && modal.close(),
      changed() {
        world.monitor.show(pc.on && pc.sketch)
        dirty = true
      },
    })
    showPanel(`<div class="pcGlass"></div><div class="pcRim"><span>${tr('Отойти', 'Step away')}</span><button id="pcPower"><i></i></button></div>`, 'computer')
    modal.setAttribute('aria-label', tr('Компьютер', 'Computer'))
    modal.querySelector('.pcRim span').onclick = () => modal.close()
    const power = el('pcPower')
    power.title = tr('Питание', 'Power')
    power.setAttribute('aria-label', power.title)
    power.onclick = () => pc.power()
    pc.enter(modal.querySelector('.pcGlass'))
    dirty = true
  }
  // Escape puts away an open menu or question before it leaves the desk.
  modal.addEventListener('cancel', e => usingComputer() && pc.back() && e.preventDefault())
  modal.addEventListener('cancel', e => {
    if (phone.isOpen() && phone.page === 'craft' && phone.back()) e.preventDefault()
  })
  function resumeWalk(fromSettings = false) {
    if (cursor.resume(s.mode === 'walk' && !pauseMenu && !menuOpen())) lockMouse()
    // Lens and resolution changes request their own pictures. Avoid
    // queuing a stationary street just before the first step back.
    else if (fromSettings && s.mode === 'walk') prompt.refresh()
    else dirty = true
  }
  modal.addEventListener('close', () => {
    if (!usingComputer() && pc?.exit()) {
      world.monitor.show(pc.on && pc.sketch)
      dirty = true
    }
    keyboard.sync()
    phone.close()
    // A queued close can belong to the previous use of the same dialog.
    if (modal.open) return
    resumeWalk(modal.classList.contains('preferences'))
    if (pauseMenu || s.mode !== 'walk') return
    // Focus goes back to the button that opened the panel, where Space would
    // open it again instead of jumping.
    setTimeout(() => modal.open || document.activeElement?.blur())
  })
  document.addEventListener('pointerlockerror', cursor.denied)
  document.addEventListener('pointerlockchange', () => {
    keyboard.sync()
    const escaped = cursor.changed(), locked = document.pointerLockElement === canvas
    strolled = 0
    syncBare()
    if (locked) {
      gestures.reset()
      document.activeElement?.blur()
      lockWorks = true
      if (s.mode !== 'walk' || pauseMenu) cursor.release()
      else if (modal.open) cursor.suspend()
      else prompt.refresh()
    } else {
      releaseControls(views.overWalk)
      lockAsked = 0
      if (s.mode === 'walk' && !modal.open) {
        if (!escaped) resumeWalk()
        document.body.classList.remove('clean')
        if (escaped && onFoot() && !pauseMenu && !menuOpen() && !belt.opened && !s.tapes &&
          !(friends.active && friends.talk.state().open)) openMainMenu()
      }
    }
    syncGoOn()
  })
  document.addEventListener(window.PointerEvent ? 'pointermove' : 'mousemove', (e) => {
    if (!modal.open && document.pointerLockElement === canvas && s.mode === 'walk' && look.move(e)) dirty = true
  })
  // The same mouse can press a menu button before its last click points.
  window.addEventListener('pointerdown', gestures.cancel, true)
  // For a mouse chord, pointerup comes only when the last button is up.
  // The left mouseup can finish the stroke while the middle is still held.
  function startSpark(id, button = 'finger') {
    if (usingButton) return
    sparkPointer = id
    sparkButton = button
    primaryAction(button)
  }
  function cancelSpark() {
    if (sparkPointer == null) return
    sparkPointer = undefined
    cancelPress(sparkButton)
  }
  window.addEventListener('pointerup', e => {
    gestures.checkCapture()
    if (sparkPointer !== e.pointerId) return
    sparkPointer = undefined
    endPress(sparkButton)
  }, true)
  // On a walk the wheel goes along the bar with your things.
  const count = notches()
  function roll(e) {
    const by = count(e)
    if (!by || route || !canThrow()) return
    if (s.tapes) return leafTapes(Math.sign(by))
    // Nothing leaves the hand in the middle of a press. While the paint flows, it gets another cap.
    if (e.buttons & 3) return s.can && changeNozzle(-Math.sign(by))
    shortcut.cancel()
    nextItem(by, slots())
  }
  el('nozzle').onclick = () => changeNozzle()
  el('mixtape').innerHTML = icon(CassetteTape, 21)
  el('mixtape').setAttribute('aria-label', tr('Выбрать кассету', 'Choose a cassette'))
  el('mixtape').onclick = () => leafTapes(1)
  for (const [i, [shape, label]] of [[ChevronLeft, tr('Предыдущая кассета', 'Previous cassette')], [X, tr('Убрать кассеты', 'Put the cassettes away')], [ChevronRight, tr('Следующая кассета', 'Next cassette')]].entries()) {
    const one = el('leaf').children[i]
    one.innerHTML = icon(shape, 21)
    one.setAttribute('aria-label', label)
  }
  el('leaf').onclick = e => {
    const by = Number(e.target.closest('button')?.value)
    by ? leafTapes(by) : tapes(music.cancel())
  }
  // A second mouse button makes no pointer events of its own while the first
  // is down, so the throw listens to the mouse.
  canvas.onmousedown = (e) => {
    if (route || s.mode !== 'walk' || !finePointer()) return
    if (e.button === 2) {
      if (paused()) return lockMouse()
      windUp('right')
    } else if (e.button === 0 && tosses.charging && tosses.button !== 'left') tosses.cancel()
  }
  window.addEventListener('mouseup', (e) => {
    // The primary pointer can have changed to touch since mousedown.
    if (e.button === 2) throwIt('right')
    else if (e.button === 0) endPress('left')
  }, true)
  // An interrupted mouse gesture may have no mouseup at all. Discard
  // either chord without casting or throwing, leaving other controls alone.
  window.addEventListener('pointercancel', e => {
    if (e.pointerType !== 'mouse') return
    cancelPress('left')
    cancelPress('right')
  }, true)
  // The right button draws or moves the view, and may be let go over a label or a button.
  window.addEventListener('contextmenu', e => {
    if ((s.mode === 'map' || s.mode === 'aerial') && !e.target.closest?.('input, a, dialog')) e.preventDefault()
  })
  for (const layer of [canvas, map]) {
    layer.oncontextmenu = (e) => e.preventDefault()
    layer.onpointerdown = (e) => {
      // The document closes the menu. That tap must not also pick a start,
      // use an item or take the mouse back for the walk.
      if (menuOpen()) return e.preventDefault()
      // A tap outside the suggestions dismisses them. A drag can still pan the map.
      const searching = layer === map && guide.searching
      if (searching) guide.dismiss()
      if (route) return
      flight = null
      const mouse = e.pointerType === 'mouse' && finePointer()
      // The click that takes the mouse back should not also use an item.
      if (s.mode === 'walk' && mouse && e.button === 0 && paused()) return lockMouse()
      if (e.button === 2 && document.pointerLockElement === canvas) return
      const walking = layer === canvas && s.mode === 'walk'
      if (walking && e.pointerType === 'mouse' && e.button === 1) {
        // Suppress browser autoscroll. An unlocked drag still turns the view.
        e.preventDefault()
        if (paused()) return lockMouse()
        if (document.pointerLockElement !== canvas) canvas.setPointerCapture(e.pointerId)
        gestures.down(e, { middle: true, capture: canvas })
        return
      }
      const viewTouch = walking && !mouse
      const draw = s.sparkler || s.can
      const spark = walking && !gestures.active && (fishing.urgent || mouse && draw) && e.button === 0
      if (spark) startSpark(e.pointerId, mouse ? 'left' : 'finger')
      let points = false
      if (s.mode === 'walk' && mouse && e.button === 0) {
        const empty = !heldItem(s), locked = document.pointerLockElement === canvas
        if (!spark) primaryAction('left', locked ? undefined : null)
        if (modal.open) return
        points = empty && !heldItem(s) && !s.seat?.cycle && !s.seat?.play
        if (document.pointerLockElement === canvas) return
        lockMouse()
      } else layer.setPointerCapture(e.pointerId)
      // Let a swipe or a pinch start without lighting a sparkler or leaving a
      // dab of paint. A short hold starts drawing, a longer one keeps eating.
      const chews = viewTouch && !spark && (draw || s.food || mouthful[s.finds] || (s.seat?.snow && !heldItem(s)))
      const many = gestures.down(e, {
        capture: layer, viewTouch, spark, points, searching, draw, pin: layer === map && e.target.closest('.pin'),
        focus: viewTouch && !spark && !gestures.active && touchFocus(e),
        hold: chews && startSpark,
      })
      if (many && viewTouch) cancelSpark()
      if (layer === map && !searching) sketch.down(e, many)
    }
    layer.onpointermove = (e) => {
      if (route || document.pointerLockElement === canvas) return
      const drag = gestures.drag(e, s.mode === 'map', layer === map && sketch.move)
      if (!drag) return
      const { dx, dy, two, pan, factor } = drag
      if (s.mode === 'map') {
        dragMap(chart, drag)
        dirty = true
        return
      }
      if (factor != null) zoom(factor)
      if (s.mode === 'aerial' && (pan || two)) {
        const k = (s.r * (two ? 0.45 : 0.91)) / innerHeight
        move(-dx * k, (-dy * k) / Math.max(0.28, sin(s.pitch)))
      } else if (!two && s.mode === 'walk') {
        look.drag(dx, dy)
      } else if (!two) {
        const orbit = s.mode === 'aerial'
        if (orbit) learnOrbit()
        const k = s.mode === 'photo' ? fov * 0.000052 : 0.0048
        s.yaw += (orbit ? -dx : dx) * k
        s.pitch = clamp(s.pitch + (orbit ? dy : -dy) * k, orbit ? 0.09 : -1.33, orbit ? 1.38 : 1.18)
      }
      dirty = true
    }
    layer.onlostpointercapture = layer.onpointercancel = (e) => {
      if (sparkPointer === e.pointerId) cancelSpark()
      gestures.cancel(e)
    }
    layer.onpointerup = (e) => {
      const f = gestures.up(e)
      if (layer === map && sketch.up(e)) return
      if (!f) return
      if (f.middle) {
        if (e.button !== 1 || route || menuOpen()) return
        return useNeck()
      }
      if (f.viewTouch && !f.spark) {
        if (f.focus) {
          if (sameOffer(f.focus, touchFocus(e))) interact(f.focus)
          return
        }
        primaryAction('finger', { x: e.clientX, y: e.clientY })
        endPress('finger')
      } else if (layer === canvas && f.points) {
        // The first click only takes the mouse. Where the browser won't give
        // it, the click points instead.
        gestures.pointLater(e, at => {
          if (document.pointerLockElement !== canvas && canThrow() && !heldItem(s)) point(at)
        })
      }
      if (layer === map) {
        if (f.pin) f.pin.click()
        else if (views.selected) clearMapFocus()
        else if (world && !onFoot()) pickStart(chart.unproject(e.clientX, e.clientY))
      }
    }
    layer.onwheel = (e) => {
      e.preventDefault()
      if (s.mode === 'walk' && !s.binoculars) return roll(e)
      zoom(wheelZoom(e), e.clientX, e.clientY)
    }
    layer.ondblclick = (e) => {
      if (route || s.mode !== 'aerial') return
      const p = world.groundAt(e.clientX, e.clientY)
      if (p) fly([...p, s.yaw, s.pitch, Math.max(22, s.r * 0.52), 0])
    }
  }
  // Capture map gestures on the canvas even when a finger starts on a moving label.
  const pins = el('pins')
  pinGestures(pins, {
    move: map.onpointermove, up: map.onpointerup, cancel: map.onpointercancel, active: () => s.mode === 'map',
  })
  pins.onpointerdown = e => {
    if (s.mode === 'map' && e.target.closest('.pin')) map.onpointerdown(e)
  }
  pins.onwheel = e => {
    if (s.mode === 'map') map.onwheel(e)
  }
  el('belt').onwheel = canvas.onwheel
  function jumpOrStand() {
    // The view from a bench can include food, a friend or the lake.
    // Space still means stand, even when E has a different job.
    if (s.seat?.play) { playground.leave(); friends.moved(); prompt.clear() }
    else if (s.seat && !s.seat.cycle && !s.seat.wagon && !s.ride && !s.seat.snow) player.toggleSeat(friends.others)
    else if (s.seat) interact()
    else if (!belaying?.clings()) player.jump()
    syncJump()
  }
  el('shopDoor').oncontextmenu = e => {
    if (prompt.shown?.more) return e.preventDefault()
    if (!nearSet()) return
    e.preventDefault()
    chooseTape()
  }
  document.addEventListener('focusin', e => {
    const open = menuOpen()
    if (open && !el(open).closest('.dropdown').contains(e.target)) closeMenus()
  })
  const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
  window.addEventListener('keyup', e => shortcut.release(e.code || e.key))
  window.addEventListener('pointerdown', () => shortcut.cancel(), true)
  keyboard.listen((e, k) => {
    if (s.seat?.woken && el('loading') && !modal.open) return
    if (k === 'escape' && (e.repeat || e.defaultPrevented)) return
    if (k === 'f2' && onFoot() && !e.ctrlKey && !e.altKey && !e.metaKey && !e.isComposing &&
        (!pauseMenu || pauseMenu.depth === 1) && (!modal.open || modal.classList.contains('transcript'))) {
      e.preventDefault()
      if (!e.repeat) modal.open ? modal.close() : readDialogue()
      return
    }
    if (pauseMenu) {
      if (k === 'escape' && !modal.open) pauseMenu.back()
      return
    }
    if (s.mode === 'map' && !e.altKey && !modal.open && !s.picking && !views.selected && e.target.tagName !== 'INPUT' && sketch.key(e, k)) {
      e.preventDefault()
      return
    }
    if (e.altKey || e.metaKey) return
    if (inspector.active) {
      if (!e.ctrlKey) inspector.key(e, k)
      return
    }
    // Plain Tab toggles the bag. Other pages and Shift+Tab keep focus navigation.
    const bagTab = k === 'tab' && s.mode === 'walk' && !e.shiftKey && !e.defaultPrevented &&
      !e.isComposing && (modal.open ? phone.page === 'inventory' : !menuOpen())
    if ((k === 'z' || k === 'i' || bagTab) && !e.ctrlKey && !e.isComposing && (!modal.open || phone.isOpen()) &&
        !e.target.isContentEditable && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) {
      e.preventDefault()
      if (!e.repeat) {
        if (phone.isOpen() && (k === 'z' || phone.page === 'inventory')) modal.close()
        else phone.open(k === 'z' ? 'home' : 'inventory')
      }
      return
    }
    if (k === 'e' && !e.ctrlKey && (readingRailMap() || readingNotebook())) {
      e.preventDefault()
      if (!e.repeat) modal.close()
      return
    }
    if (modal.open) {
      if (context.active()) return context.key(e, k)
      if (picker.active()) return picker.key(e, k)
      if (phone.isOpen()) phone.number(e)
      if (modal.classList.contains('gallery') && (k === 'arrowleft' || k === 'arrowright'))
        el(k === 'arrowleft' ? 'previous' : 'next')?.click()
      return
    }
    if (k === 'f1') {
      e.preventDefault()
      if (!e.repeat) help()
      return
    }
    // Use the same visible rows as the D-pad instead of steering the walk behind the menu.
    const open = k.startsWith('arrow') && !e.ctrlKey && menuOpen()
    if (open) {
      e.preventDefault()
      focusOn(el(menus[open]), ...directions[k.slice(5)])
      return
    }
    // A friend has asked for a new morning.
    if ((k === 'y' || k === 'n') && !e.ctrlKey && e.target.tagName !== 'INPUT' && friends.question && !friends.question.answered) {
      e.preventDefault()
      if (!e.repeat) friends.answer(k === 'y')
      return
    }
    if (k === 't' && !e.ctrlKey && s.mode === 'walk' && !route && !menuOpen() && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) {
      e.preventDefault()
      if (!e.repeat) {
        keys.add('t')
        wrist.toggle()
      }
      return
    }
    if (s.mode === 'walk' && !route && friends.talk.key(e, k)) {
      e.preventDefault()
      return
    }
    const digit = s.mode === 'walk' && !route && slotKey(e)
    if (digit) {
      e.preventDefault()
      if (e.repeat) return
      shortcut.cancel()
      const place = slots().find(i => i.key === digit)
      if (!place) return (heldItem(s) || s.laserOn) && !world.cats.petting ? take(null) : belt.show()
      if (place.items.length === 1 || s.tapes) return toggleItem(place.id)
      // A short tap draws the pictured item. Do not draw a replacement
      // if the stack changed while the key was down.
      shortcut.start(e.code || e.key, () => {
        if (canThrow() && !route && !menuOpen() && !turningDay &&
            slots().some(i => i.key === digit && i.id === place.id && i.held === place.held)) toggleItem(place.id)
      }, () => openStack(place.slot))
      return
    }
    if (!e.repeat && ['q', 'r', 'escape', 'x', 'e', 'b', 'p'].includes(k)) shortcut.cancel()
    if (s.mode === 'walk' && !route && !menuOpen() && !s.tapes && !e.ctrlKey && !e.isComposing &&
        !e.target.isContentEditable && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) &&
        (e.code === 'BracketLeft' || e.code === 'BracketRight')) {
      const group = slots().find(i => i.held)?.items
      if (group?.length > 1) {
        e.preventDefault()
        shortcut.cancel()
        if (!e.repeat) toggleItem(stepAlong(group, e.code === 'BracketLeft' ? -1 : 1).id)
        return
      }
    }
    if (s.mode === 'walk' && !e.ctrlKey && !e.isComposing && !e.target.isContentEditable &&
      !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && ['x', 'q', 'k', 'r', 'y'].includes(k)) {
      if (k === 'r' || k === 'q') {
        if (e.defaultPrevented || route || menuOpen()) return
        e.preventDefault()
        if (!e.repeat) k === 'r' ? examine() : swapHand()
        return
      }
      if (e.repeat) return
      if (k === 'k' && s.can) changeNozzle()
      else if (k === 'k' && s.tapes) putDeck()
      else if (k === 'k' && (s.food === deckId || isTape(s.food))) leafTapes(1)
      else rocketAction({ k: 'launch', x: 'hold', y: 'sparkler' }[k])
      return
    }
    if (k === 'p' && !e.ctrlKey && s.mode === 'walk' && e.target.tagName !== 'INPUT') {
      if (!e.repeat) playMusic()
      return
    }
    if (k === 'o' && !e.ctrlKey && nearSet() && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) {
      e.preventDefault()
      if (!e.repeat) chooseTape()
      return
    }
    if (s.mode === 'walk' && s.tapes && (k === 'arrowleft' || k === 'arrowright' || k === 'escape')) {
      e.preventDefault()
      k === 'escape' ? putDeck() : leafTapes(k === 'arrowleft' ? -1 : 1)
      return
    }
    if (k === 'b' && !e.ctrlKey && s.mode === 'walk') {
      if (!e.repeat) useLens()
      return
    }
    if (keyboard.crouch(e, k) || keyboard.browserShortcut(e, k)) return
    if (k === ' ' && e.target.closest?.('.menu')) return
    if (k === 'escape') {
      wantLock = false
      const open = menuOpen()
      if (open) {
        closeMenus()
        el(open).focus({ preventScroll: true })
        return
      }
      if (s.picking || sketch.tool || belt.opened) {
        stepBack()
        return
      }
      // Explore first reveals the view switcher. Tuesday stays on foot.
      const released = cursor.release()
      if (onFoot() && s.mode === 'walk') {
        document.body.classList.remove('clean')
        return openMainMenu()
      }
      if (released) return
      if (document.body.classList.contains('clean')) document.body.classList.remove('clean')
      else if (s.mode !== 'walk' && stepsIn() && (world || views.selected || guide.searching)) stepBack()
      else openMainMenu()
      return
    }
    if (k === 'f' || k === 'g') {
      if (e.repeat || e.target.tagName === 'INPUT') return
      if (k === 'f' && s.mode === 'walk' && e.shiftKey && bag.craftGrade('laser')) toggleLaser()
      else if (k === 'f' && s.mode === 'walk') toggleFlashlight()
      else el('fullscreen').click()
      return
    }
    if (k === 'v' && s.mode === 'walk' && e.target.tagName !== 'INPUT') {
      if (!e.repeat) friends.wave()
      return
    }
    if (k === 'n' && s.mode === 'walk' && ambience.supported) {
      if (!e.repeat) ambience.toggle()
      return
    }
    if (k === '/' && s.mode === 'map') {
      e.preventDefault()
      if (!s.picking && !onFoot()) guide.focus()
      return
    }
    if (k === 'm' && !e.repeat) {
      document.body.classList.remove('clean')
      switchMode(views.mapButton())
      return
    }
    if (k === 'e' && s.mode === 'walk' && e.target.tagName !== 'INPUT') {
      e.preventDefault()
      if (!e.repeat) context.start(e.code || e.key)
      return
    }
    if (k === ' ' && s.mode === 'walk') {
      e.preventDefault()
      if (!e.repeat) jumpOrStand()
      return
    }
    if (k === 'h') {
      if (e.repeat) return
      const bare = document.body.classList.toggle('clean'), line = el('status')
      dirty = true
      if (line.classList.contains('alone')) line.hidden = true
      if (bare && !learned('bare', 3)) {
        hint('bare', tr('H — вернуть интерфейс', 'H brings everything back'), 2600, 3)
        line.classList.add('alone')
      }
      return
    }
    if (k === 'home') {
      // Out of the walk only on purpose.
      if (s.mode !== 'walk') reset()
      return
    }
    if (k === 'c' && s.mode === 'photo' && !e.repeat) {
      el('toggleModel').click()
      return
    }
    if (route && k === ' ') {
      e.preventDefault()
      if (!e.repeat) el('play').click()
      return
    }
    if (e.target.tagName === 'INPUT' || route) return
    if (['+', '=', '-'].includes(k) && (s.mode !== 'walk' || s.binoculars)) zoom(k === '-' ? 0.81 : 1.25)
    if (keyboard.move(e, k) && s.mode === 'walk' && menuOpen()) {
      closeMenus()
      document.activeElement?.blur()
    }
  })
  const poll = gamepad()
  let focused = document.hasFocus(), pad = poll(focused && !document.hidden)
  const controls = walkControls(keyboard, keys, touch, () => pad)
  standStill = controls.standStill
  function suspendControls() {
    pad = poll(false)
    releaseControls()
  }
  // In a panel the D-pad goes from button to button by where they are on the screen.
  function focusOn(box, dx = 0, dy = 0) {
    const all = [...box.querySelectorAll('button:enabled, a[href], input:enabled, select:enabled, summary, .placing [role=button]')].filter(n => n.checkVisibility())
    const from = all.find(n => n === document.activeElement)
    const middle = n => {
      const b = n.getBoundingClientRect()
      return [b.x + b.width / 2, b.y + b.height / 2]
    }
    // The first button with a name. A cross or a small picture is not what somebody came for.
    let best = all.find(n => n.id !== 'dismiss' && n.innerText.trim()) ?? all.find(n => n.id !== 'dismiss'), least = Infinity
    if (from && from.id !== 'dismiss') {
      const [x, y] = middle(from)
      best = from
      for (const n of all) {
        const [u, v] = middle(n), along = (u - x) * dx + (v - y) * dy, aside = Math.abs((u - x) * dy) + Math.abs((v - y) * dx)
        if (along > 4 && along + 2.5 * aside < least) [best, least] = [n, along + 2.5 * aside]
      }
    }
    best?.focus()
    best?.scrollIntoView({ block: 'nearest' })
  }
  function leaf(by) {
    if (!by) return
    const box = inspector.focusScope ?? modal
    const page = [box, ...box.querySelectorAll('*')].find(n => n.scrollHeight > n.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(n).overflowY))
    page?.scrollBy(0, by * 1100)
  }
  function nextItem(by, things) {
    const list = things.filter(i => i.count !== 0 || i.held)
    const next = stepAlong(list, by, true)
    if (!list.length || next?.held) return belt.show()
    next ? toggleItem(next.id) : take(null)
  }
  function press(b) {
    if (lids.dozing) return lids.wake()
    const way = directions[b]
    if (inspector.press(b, way)) return
    if (picker.active() && (way || b === 'lb' || b === 'rb')) return picker.move(b)
    const box = inspector.focusScope ?? (modal.open ? modal.querySelector('.itemMenu, .slots.placing') ?? modal : menuOpen() && el(menus[menuOpen()]))
    if (b === 'menu') {
      if (modal.open) return modal.close()
      openMenu(menuOpen() ? null : 'settings')
      syncBare()
      return menuOpen() && focusOn(el(menus.settings))
    }
    if (b === 'y' && (!modal.open || phone.isOpen())) {
      if (phone.isOpen()) return modal.close()
      phone.open()
      return focusOn(modal)
    }
    if (box) {
      const at = document.activeElement
      if (way?.[0] && box.contains(at) && adjustField(at, way[0])) return
      if (way) focusOn(box, ...way)
      else if (b === 'a') box.contains(document.activeElement) && document.activeElement.click()
      else if (b === 'b') modal.open ? phone.back() || modal.close() : closeMenus()
      return
    }
    if (route) return b === 'a' ? el('play').click() : b === 'b' ? stepBack() : undefined
    if (b === 'view') return switchMode(views.mapButton(), false)
    if (s.mode === 'map' && (b === 'rt' || b === 'lt')) return sketch.press(b === 'rt' ? 'pen' : 'rubber')
    if (s.mode === 'map' && b === 'x') return sketch.undo()
    if (s.mode !== 'walk') return b === 'a' ? switchMode('walk', false) : b === 'b' && stepsIn() ? stepBack() : undefined
    // With cassettes in the hands these go through them.
    if (s.tapes && ['left', 'right', 'lb', 'rb', 'b'].includes(b)) return b === 'b' ? putDeck() : leafTapes(b === 'left' || b === 'lb' ? -1 : 1)
    if ((b === 'left' || b === 'right') && (s.food === deckId || isTape(s.food))) return leafTapes(b === 'left' ? -1 : 1)
    if (b === 'left') return putDown()
    if (b === 'right') return playMusic()
    if (b === 'a') paddling() ? keys.add('padSwim') : jumpOrStand()
    else if (b === 'b') keys.add('padDuck')
    else if (b === 'x') context.start(b, performance.now())
    else if (b === 'ls') keys.has('padRun') ? keys.delete('padRun') : keys.add('padRun')
    else if (b === 'rs') s.gear.neck || s.binoculars ? useNeck() : useLens()
    // Tap to step one slot like the wheel. Hold either shoulder on a
    // mixed slot to choose directly with the D-pad.
    else if (b === 'lb' || b === 'rb') {
      const list = slots(), current = list.find(i => i.held), by = b === 'rb' ? 1 : -1
      if (current?.items.length > 1) {
        shortcut.start(b, () => {
          if (canThrow() && !route && !menuOpen() && !turningDay) nextItem(by, slots())
        }, () => openStack(current.slot), performance.now())
      } else {
        shortcut.cancel()
        nextItem(by, list)
      }
    }
    else if (b === 'lt') windUp(b)
    else if (b === 'rt') primaryAction(b)
    else if (b === 'up') toggleFlashlight()
    else if (b === 'down') friends.wave()
  }
  function lift(b) {
    if (b === 'lb' || b === 'rb' || b === 'x') shortcut.release(b)
    if (b === 'rt' || b === 'lt') sketch.lift(b === 'rt' ? 'pen' : 'rubber', !pad.on || pad.switched)
    if (b === 'a') keys.delete('padSwim')
    else if (b === 'b') keys.delete('padDuck')
    // A disconnected or replaced pad releases its buttons for cleanup.
    // Only a release on the same controller can throw or cast.
    else if (!pad.on || pad.switched) {
      if (b === 'lt') tosses.cancel(b)
      if (b === 'rt') cancelPress(b)
    } else if (b === 'lt') throwIt(b)
    else if (b === 'rt') endPress(b)
  }
  // Every frame, in menus too.
  function readPad(dt) {
    // A hidden host still runs the shared simulation. A controller being
    // used in a different window must not steer it or operate its menus.
    if (!focused || document.hidden) return
    pad = poll()
    if (pad.switched || !pad.on && padded) shortcut.cancel()
    if (!pad.on && padded) playWith(false)
    if (pad.switched) keys.delete('padRun')
    if (pad.on && (pad.pressed.length || Math.hypot(...pad.move, ...pad.look) > .3)) {
      playWith(true)
      nudged = 0
    }
    // Let go of the old tool before starting another one in the same frame.
    pad.released.forEach(lift)
    pad.pressed.forEach(press)
    if (pad.on) shortcut.frame(performance.now())
    if (padded) syncBare()
    // A run lasts until the stick comes back.
    if (Math.hypot(...pad.move) < .3) keys.delete('padRun')
    const [x, y] = pad.look
    // A long page has few buttons to go to, so either stick moves it.
    if (modal.open) return leaf((y || pad.move[1]) * dt)
    if ((!x && !y) || route) return
    if (s.mode === 'walk') {
      const slow = Math.min(1, s.fov / s.walkLens) * tuning.look
      s.yaw -= x * 2.8 * slow * dt
      s.pitch = clamp(s.pitch + (tuning.invert ? -y : y) * 1.9 * slow * dt, -1.5, 1.5)
    } else if (s.mode === 'aerial') {
      flight = null
      s.yaw -= x * 1.6 * dt
      s.pitch = clamp(s.pitch + y * dt, .09, 1.38)
    } else if (s.mode === 'map') chart.zoom(Math.exp(-y * 1.6 * dt), innerWidth / 2, innerHeight / 2)
    else return
    dirty = true
  }
  window.onblur = () => {
    focused = false
    suspendControls()
  }
  window.onfocus = () => { focused = true }
  for (const type of ['keydown', 'pointerdown']) window.addEventListener(type, () => playWith(false), true)
  // A knock at the table moves the mouse as well. Whoever really takes it finds the buttons again.
  let nudged = 0
  window.addEventListener('pointermove', e => { if (padded && (nudged += Math.abs(e.movementX) + Math.abs(e.movementY)) > 80) playWith(false) }, true)
  const walk = walkFrame({
    s, reduced, surfaces: world?.surfaces, player, friends, ambience, bag, teacher, outing, dialLevel: () => dial?.level(),
    heavy, snowmen, belaying, sledding, cycling, playground, helping, climbing, groundStep,
    stepped() {
      touch.stepped()
      if (syncJump.shown !== thumbs()) syncJump()
    },
  })
  return (dt) => {
    if (gestures.active) gestures.checkCapture()
    readPad(dt)
    if (route || modal.open) return
    const { x, z, turn } = controls.sample(dt)
    const speed = dt * (keys.shiftHeld ? 3 : 1) * (s.mode === 'map' ? 405 : s.r * 0.56)
    if (turn && s.mode !== 'map') {
      s.yaw += turn * dt
      dirty = true
    }
    if (s.mode === 'walk') {
      if ((x || z) && paused()) strolled += dt
      const duck = keyboard.ctrlHeld() || keys.has('c') || keys.has('padDuck') || keys.has('touchCrouch')
      if (walk(dt, x, z, keys.fast, duck)) dirty = true
      return
    }
    if (s.offer === 'hand') helping.cancel()
    if (!x && !z) return
    if (s.mode === 'photo') {
      s.yaw -= x * dt
      s.pitch = clamp(s.pitch + dt * z, -1, 1)
      dirty = true
    } else move(x * speed, z * speed)
  }
}

// Where the visit begins and where it is likely to go on, as far as that is known before there is a town.
function beginning() {
  const place = lastPlace()
  if (place) return [{ ...place, mode: 'walk' }]
  if (story() && !location.hash) return [{ ...bedside, mode: 'walk' }]
  if (!location.hash || location.hash.startsWith('#together=')) return [s, { ...firstStep, mode: 'walk' }]
  const view = readWalkLink(location.hash)
  return view ? [{ mode: 'walk', x: view.x, z: view.z, yaw: view.yaw }] : []
}
let opening, startupFailed = false, earlyBack
// Join and the invitation QR can open before the town exists. Retire
// their listeners when the live page takes over the same history.
function followBack(open, close) {
  const events = new AbortController()
  const { signal } = events
  const back = backButton({ open, close, signal })
  // A phone can go Back before the next frame.
  for (const type of ['click', 'keydown']) window.addEventListener(type, back.sync, { signal })
  return { sync: back.sync, stop: () => events.abort() }
}
// A direct map link is one history level. A search opened while waiting
// adds another, just as it does once the rest of the town is visible.
function pageHistory() {
  earlyBack?.stop()
  earlyBack = null
  window.addEventListener('hashchange', () => {
    if (!opening) openLocation()
  })
  const back = followBack(
    () => opening ? opening.depth() : stepsIn(),
    () => {
      if (el('inviteQR')?.open) return closeInviteQR()
      if (opening) return opening.back()
      if (inspector?.active) inspector.close()
      else if (modal.open) phone.back() || modal.close()
      else if (pauseMenu) pauseMenu.back()
      else if (menuOpen()) closeMenus()
      else stepBack()
    },
  )
  document.addEventListener('pointerlockchange', back.sync)
  return back
}
function makeMap(town, sample) {
  chart = atlas(map, town, sample, () => { dirty = true })
  guide = mapGuide(places, chart, icon, result => {
    if (opening) return opening.redraw()
    if (result?.lines && views.selected) closePlace()
    if (result && !result.lines && world) visit(result)
    dirty = true
  })
}
async function start(resumeView, intent, lobby) {
  // Paint the invitation before even the first WebGL context can stall input.
  if (lobby) await new Promise(resolve => {
    const late = setTimeout(resolve, 100)
    requestAnimationFrame(() => setTimeout(() => { clearTimeout(late); resolve() }))
  })
  if (resumeView?.mode === 'aerial') Object.assign(s, resumeView)
  const preview = previewWalker({ s, bag, slot: mySlot, reduced })
  let back
  const townData = loadData('geo/town.json', 'json').then(eastMap).then(town => {
    if (!startupFailed && !resumeView && openMapFirst(location.hash, story(), lastPlace(), hadGroup())) {
      makeMap(town)
      pinButtons(places, guide.choose)
      opening = openingMap({
        app: el('app'), map, pins: el('pins'), chart, guide,
        draw: () => chart.draw(s, guide.layout(s, places, null, [], null, guide.selected, null, bag.signed)),
        sync: () => back?.sync(),
      })
      back = pageHistory()
    }
    return town
  })
  if (location.hash.startsWith('#together=') || hadGroup()) networking().catch(() => {})
  if (worldContext(canvas)) {
    // Only a 3D visit needs to warm the wardrobe portrait while the town loads.
    preview.prepare()
    const progress = loadingBar(el('loading'), { report: lobby?.loading })
    const scale = tuning.resolution
    world = await createWorld(canvas, townData, progress, mistiness(s) > 0, beginning(), reduced, scale)
    if (tuning.resolution !== scale) world.resize(tuning.resolution)
    if (world.software) el('app').classList.add('software')
    // A lost graphics card comes back with an empty picture, even when nobody moves.
    canvas.addEventListener('webglcontextlost', picture.clear)
    canvas.addEventListener('webglcontextrestored', () => { picture.clear(); dirty = true })
    world.nature.snowDepth.weather(s)
    data = world.data
    H = world.H
  } else {
    if (lobby) return lobby.failed(tr('Для совместной игры нужен WebGL 2. Включите аппаратное ускорение или попробуйте другой браузер.',
      'Playing together requires WebGL 2. Enable hardware acceleration or try another browser.'))
    const [town, height] = await Promise.all([townData, binary('height')])
    data = town
    const grid = new Int16Array(height)
    eastGrade(grid, data)
    gradeSquare(grid)
    gradeStadium(grid)
    H = sampler(grid)
    views.enter('map')
    tell('WebGL 2 is unavailable. Showing the interactive map.', 6000)
  }
  trip = journey(data.route)
  const underfoot = footing(data, world?.pathSurface)
  if (onFoot()) {
    s.watch = storyClock(window, () => bag.watchTier, () => friends?.others ?? [])
    s.timeOfDay = s.watch.period
  }
  bag.bindForage(s)
  aid = onFoot() ? firstAid({ s, bag, sound: (...args) => ambience.forage(...args) }) : null
  const showAid = aid && aidSign(el('app'), s, aid, icon, () => phone.open('inventory'))
  const water = { s, shore: (x, z) => player.waterAt.shore(x, z), brook: world?.nature.brook }
  player = walker(data, s, reduced, world?.H ?? H, world?.terrain, world?.handrails, world?.roof, { ...world?.nature, sitting,
    impact: aid?.impact,
    tread: treadOf({ ...water, underfoot, snowDepth: world?.nature.snowDepth, stand: () => player.stand() }),
    rock: world && { ...world.nature.rock,
      // Whoever is tied in has the rope at the waist, and it hangs nowhere else.
      ropes: (...at) => s.tied ? belaying.knots(...at) : ropes?.knots(...at), ropeBy: (...at) => s.tied ? belaying.stop(...at) : ropes?.by(...at),
      belay: { stop: (...at) => belaying.stop(...at), caught: () => belaying.caught(), draws: (...at) => belaying.draws(...at) }, wet: wetnessOf(water), tell: (kind, limb) => climbing?.tell(kind, limb) },
    // Small things meet the car and the cushions as they are drawn.
    blocked: (x, z, drawn) => !drawn && (!!heavy?.blocks(x, z) || !!fort?.blocks(x, z) || !!snowmen?.blocks(x, z)) || pressBlocks(x, z) || !!world?.freight?.blocked(x, z) || !!world?.animals.blocks(x, z) || !!world?.picker && pickerBlocks(s.season, x, z, s),
    movable: movables({ s, lying: () => tosses?.solid, heavy: () => heavy, fort: () => fort, snowmen: () => snowmen }) })
  ambience = walkAmbience(data, s, (muted) => {
    soundButton()
    if (muted !== undefined && !menuOpen() && !modal.open && !pauseMenu)
      tell(sign([muted ? VolumeX : Volume2], muted ? tr('Звуки игры выключены', 'Game sounds off') : tr('Звуки игры включены', 'Game sounds on')), 1400)
  }, () => walkEye() + s.jump, underfoot, world?.puddles, onFoot() && {
    pickerPose: world.picker?.pose, reduced, subtitleScale: () => tuning.subtitles,
    covered: () => carePaused() || !!el('loading') || readingChat() || document.body.classList.contains('clean'),
    caption(who, words) {
      const label = el('grandmaCaption')
      label.hidden = !words
      label.firstElementChild.textContent = who || ''
      label.lastElementChild.textContent = words || ''
      shareView()
    },
  })
  climbs = climbLog({ s, player, bag })
  climbing = climbPlay({ s, player, sound: ambience.climb, hint, strain, hand: lastHand,
    live() {
      aid?.applyEffect('shocked')
      refuse()
      tip('live', [Zap], tr('Высокое напряжение', 'High voltage'), 2400)
    },
    log(kind, limb) {
      climbs.tell(kind, limb)
      loose.tell(kind, limb)
    },
    moved() {
      dirty = true
      friends?.moved()
    } })
  teacher = lessons({ s, player, lines, hand: lastHand, looking: () => lastHand() !== 'keys' || document.pointerLockElement === canvas, company: () => !!friends?.others.length, mapped: canMap })
  lids = eyelids(el('app'))
  // Anything that is pressed wakes whoever is falling asleep.
  window.addEventListener('keydown', e => !e.repeat && lids.wake(), true)
  window.addEventListener('pointerdown', () => lids.wake(), true)
  const ringEars = close => aid?.blast(close)
  quarry = quarryEvents({
    ringEars,
    state: s,
    buildings: data.buildings,
    inside: () => !player.onRoof && indoors(s.x, s.z),
    hear: ambience.blast,
    feel(event) {
      s.routine?.shudder()
      ambience.groundShake(event)
    },
    send: () => friends.blast(),
  })
  storm = thunderstorm({
    state: s, reduced,
    play: strike => ambience.thunder(strike, player.onRoof),
    send: strike => {
      friends.lightning(strike)
      outage.struck()
    },
  })
  outage = powerCut({ state: s, reduced, send: (left, age) => friends.dark(left, age) })
  const rooms = world && drawnRooms(world.surfaces)
  const reactions = itemReactions(world, () => friends.slot, ambience.splashInPool, (kind, at) => friends?.notice(kind, at))
  snow = snowPlay(s, player, ambience.snowEffect, reduced, rooms, reactions.snow)
  if (world) spray = sprayPaint({
    s, player, bag, view: world.spray, surfaces: world.surfaces, found: new Set(),
    blocked: () => modal.open || !!world.cats.petting,
    // Anything thrown indoors has to land on the shelves and counters you see.
    needed: () => petards.live.length > 0 || snow.balls.length > 0 || tosses.needed || friends.others.some(p => p.cracker || p.food === popperId) || s.food === popperId || s.food === deckId ||
      s.finds === 'burs' || (s.snowball && indoors(s.x, s.z)),
  })
  // These features start before Together connects. Read the current group
  // on each use, including after a visitor becomes the host.
  const company = () => friends?.others ?? []
  fireworkShow = fireworks({ s, player, bag, ringEars, inside: indoors, friends: company,
    sound(kind, at, rare, seed) {
      reactions.firework(kind, at)
      ambience.firework(kind, at, rare, seed)
    }, send: shot => friends.launchRocket(shot) })
  const groundSeen = (x, y, z) => world && Math.hypot(x - s.x, z - s.z) < 40 ? drawnGround(world.surfaces, x, y, z) : undefined
  const underPaws = (x, y, z) => world && Math.hypot(x - s.x, z - s.z) < 40 ? world.sheets(x, y, z, s) : undefined
  const iced = (x, z) => s.season === 3 && byHoles(x, z)
  world?.cats.explore({ iced, lasers: () => points?.lasers ?? [], open: (x, z) => !player.start(x, z, 0, false, iced(x, z)).error, thawed: (x, z) => s.season !== 3 && !!player.waterAt(x, z), level: player.surface, drawn: (x, y, z) => groundSeen(x, y, z) ?? underPaws(x, y, z), aloft: () => player.onRoof || player.climbing, prey: world.birds.prey, trust: bag.catTrust })
  world?.birds.explore({ open: (x, z) => !player.start(x, z, 0).error, level: player.surface, drawn: underPaws })
  world?.animals.explore({ open: (x, z) => !player.start(x, z, 0).error, level: player.surface, drawn: underPaws })
  petards = crackerPlay({ s, player, bag, rooms, reduced, ringEars, force: () => tosses?.force ?? 0,
    spent() {
      // Nothing goes back into the bag after throwing the last one.
      putInHand(null, 'pocket')
      belt.show(1500)
    },
    sound: ambience.cracker, send: shot => friends.throwCracker(shot), bangs(at) {
      reactions.cracker(at)
      friends?.startle(at, at.kind === 'owls' ? 13 : 5)
    },
    drawn: groundSeen })
  fluff = dandelionPlay({ s, player, inside: indoors,
    friends: () => friends.others, touch: (slot, point) => friends.touch(slot, point), cling: (slot, hit) => friends.fluff(slot, hit),
    sound: ambience.forage, send: shot => friends.blowSeeds(shot) })
  const room = id => fits(s, bag, id)
  // Use the instant of the action, even if this walker has sound muted.
  // Throws, whistles and gestures already have their own shared events.
  function handSound(kind, at, loud) {
    ambience.forage(kind, at, loud)
    if (at === s && handCue(kind)) friends?.sound?.(kind)
  }
  function tasted(id, lumps) {
    grandma?.tasted(id)
    if (id === 'home-tea' || id === 'vatrushka' || breakfastDishes.includes(id)) bag.learn(id)
    bag.taste(id)
    if (isPart(id)) {
      if (aid?.salvage(id)) tell(tr('Антенна шепчет. Кто-то называет завтрашнюю дату.', 'The aerial whispers tomorrow’s date.'), 4200)
    } else aid?.taste(id, id === 'home-tea' ? tea.sip(lumps) : 0)
    if (fromFire(id)) bag.unlock('campfire')
  }
  wild = foragePlay({ s, player, bag, rooms, fits: room, blow: fluff.blow, plants: world?.forage ?? [], more: world?.litter, basket: (id, key) => meals.stow(id, key), swept: bag.swept, behind: world?.woods.between, clothes: staffClothes(),
    friends: () => friends.others, touch: (slot, point) => friends.touch(slot, point),
    sound: handSound, send: shot => friends.throwBur(shot), stick: (slot, bur, seed) => friends.stickBur(slot, bur, seed),
    leave: thing => friends.toss({ ...thing, legs: null }), tasted,
    onSnag: () => aid?.applyEffect('entangled'),
    onFreed: () => aid?.clearEffect('entangled'),
    drawn: groundSeen })
  const guest = () => !!friends && !friends.schedulesBlasts
  const homeMessages = kind => ({
    send: text => friends?.tellHome(kind + ' ' + text),
    ask: text => friends.askHome(kind + ' ' + text),
  })
  remedy = remedyPlay({ s, player, near: wild.around, friends: company, sound: ambience.forage,
    paused: carePaused,
    cried(friend) {
      ambience.forage('sting', friend)
      // Their number shows what would help.
      friends.mark(friend.slot, 'leaf', 5)
    },
    said(kind) {
      ambience.forage('ouch', s)
      tip(kind === 'graze' ? 'graze' : 'nettles', [Hand, Plantain], tr('Ай! Поможет подорожник', 'Ouch! A plantain leaf helps'), 4200)
    },
    eased: () => bag.unlock('plantain') })
  paperwork = posterPlay({ s, player, bag, sound: ambience.forage, sign: what => friends.sign(what) })
  function whistle(who) {
    ambience.forage('whistle', who)
    if (!world || indoors(who.x, who.z) || (who === s ? player.onRoof : who.upper || who.roof)) return
    world.animals.whistle(who)
    world.residents.whistle(who)
    world.cats.whistle(who === s ? undefined : who.slot)
  }
  meals = foodPlay({ s, player, bag, fits: room, refuse,
    blow() {
      whistle(s)
      friends.sign('whistle')
    },
    pop: () => poppers.pop(),
    inside: indoors, hold: putInHand, sound: handSound,
    tasted,
    after: id => campfire.after(id) })
  seeds = seedPlay({ s, player, meals, inside: indoors, carried: (x, z) => !!aboard(x, z), sound: (name, at) => ambience.forage(name, at, s.season === 3 ? .5 : 1),
    strew: shot => world?.birds.strew(shot, s.snowDepth ? player.surface(s.x, s.z) + s.snowLift + 1.05 : undefined),
    send: shot => friends.strewSeeds(shot),
    open: (x, z) => !player.start(x, z, 0).error })
  // They would all wait for the first picture that somebody sees.
  const splash = event => { if (!document.hidden) world?.splash(event) }
  toys = toyPlay({ s, player, friends: company, sound: ambience.forage, splash, impact: reactions.squirt })
  poppers = popperPlay({ s, player, rooms, friends: company, sound: ambience.cracker,
    cling: (slot, color, from) => friends.dust(slot, color, from), heard(at, who) {
      reactions.popper(at)
      friends?.startle(at, 4, who)
    } })
  fishing = fishPlay({ s, player, bag, friends: company, hold: putInHand, stow: id => meals.stow(id), sound: ambience.forage, splash, turned: rodTip })
  campfire = campfirePlay({ s, player, bag, fits: (id, from) => from ? fitsSkewer(s, bag, from) : room(id),
    clear: world?.hearthSpot, drawn: groundSeen, hold: putInHand, sound: ambience.forage,
    guest, send: news => friends?.tellFire(news), ask: deed => friends.askFire(deed) })
  kitchen = cookPlay({ s, bag, fits: room, offBy, hold: putInHand, sound: ambience.forage })
  tea = teaPlay({ s, bag, fits: room, offBy, sound: ambience.forage,
    hold(id, pickup, origin) {
      putInHand(id, pickup, origin)
      belt.show(2400, { [id]: 1 })
    },
    friends: company, slot: mySlot, guest,
    send: text => friends?.tellTea(text), ask: text => friends.askTea(text),
    treated: slot => friends.mark(slot, 'tea') })
  // What there is to hear with an aerial. The line is quiet once somebody has lifted the receiver, and
  // without power.
  const openBins = world ? openings(world.terrain, data.roads, newOpenings(data)) : []
  collectionBins = openBins
  const ringing = { call: [phoneAt], stone: [markAt], bin: openBins }, quiet = { ...ringing, call: [] }
  const inTheAir = () => feederSupply(s) > .5 && !s.dutyPhoneOpen ? ringing : quiet
  music = tapePlay({ s, player, bag, offBy, reduced, sound: ambience.forage, eye: () => walkEye() + (s.jump || 0), touch: rooms && ((...ray) => rooms.touch(...ray)), changed: deckTip, places: inTheAir, pile: () => tosses?.solid,
    drops: () => friends?.drops ?? [], friends: company, slot: mySlot, guest,
    hold(id, source, origin, temporary) {
      if (!id && selection.temporary === deckId) finishTool()
      else putInHand(id, source, origin, temporary)
    },
    ...homeMessages('tape') })
  fort = fortPlay({ s, player, offBy, friends: company, slot: mySlot, guest,
    ...homeMessages('sofa'), empty: () => putInHand(null), sound: ambience.forage })
  furniture = furnishings({ s, guest, slot: mySlot, others: company, reduced, sound: ambience.forage, ...homeMessages('furniture') })
  fixtures = household({ s, guest, slot: mySlot, others: company, terrain: world?.terrain ?? H, reduced,
    ...homeMessages('household'), sound: ambience.forage, fits: room,
    // Foil, cups and cartons go into the same bundle as the packaging left after a meal.
    take(id, at) {
      bag.buyFood(id)
      take(id, { [id]: 1 }, at)
    } })
  plumbing = waterPlay({ s, player, offBy, free: () => !heldItem(s), sound: ambience.forage, friends: company, slot: mySlot,
    guest, ...homeMessages('water'),
    // Everything goes red or blue for a moment, and the friend at the other tap shows at their number.
    felt(how, by) {
      ambience.forage('ouch', s)
      friends?.mark(by, 'water')
      const view = el('app')
      view.classList.remove('hot', 'cold')
      void view.offsetWidth
      view.classList.add(how)
      setTimeout(() => view.classList.remove(how), 1600)
    },
    clean(what) {
      bag.note('clean', what)
      if (what === 'shower' && aid?.clearEffect('contaminated'))
        tell(tr('Пыль смыта. Максимум здоровья восстановлен.', 'Dust rinsed away. Maximum health restored.'))
      if (what === 'flush') tip('hands', [Hand, Droplets], tr('А руки помыть?', 'Now wash your hands'))
    } })
  heavy = heavyPlay({ s, player, reduced, friends: company, slot: mySlot, guest,
    loads: { ...homeMessages('loads'), indoors, bikes: () => cycling, loose: () => tosses?.solid,
      syncSupports: () => tosses?.solidify() },
    empty: () => putInHand(null), sound: ambience.forage, fires: campfire.around, feed: campfire.feed })
  const groundAt = (x, z, stand = player.stand(x, z)) => underfoot({ x, z, season: s.season }, false, stand)
  player.groundAt = groundAt
  const paths = world?.grass.paths, branches = world?.groundLife.branches
  branches?.bind(stick => !player.waterAt(stick.x, stick.z) && friends?.windfall(stick))
  paths?.bind(H, (x, z) => groundAt(x, z) === 'grass' && !player.waterAt(x, z))
  treads = sandPrints(s, player, groundAt)
  sledding = sledPlay({ s, player, reduced, indoors, friends: company, slot: mySlot, underfoot: groundAt,
    drawn: underPaws, sound: ambience.forage, puff: snow.puff, splash })
  castles = sandcastles({ s, player, H, slot: mySlot, guest, sound: ambience.forage, ...homeMessages('castles') })
  const playCues = { sit: 'rockBoard', land: 'thump', push: 'rustle' }
  playground = playgrounds({ s, player, H, hinges: world?.hinges, friends: company, slot: mySlot,
    sound: (cue, at) => ambience.forage(playCues[cue] ?? cue, at, cue === 'land' ? .18 : .8),
    empty: () => putInHand(null),
    blocked: () => hint('seatTaken', tr('Здесь уже сидят', 'That seat is taken'), 2200, 2) })
  cycling = cyclePlay({ s, player, reduced, indoors, friends: company, slot: mySlot, underfoot: groundAt,
    npcBike: () => world?.residents?.bike(), walking: walkingBike,
    drawn: underPaws, empty: () => putInHand(null), sound: ambience.cycle, guest, ...homeMessages('bikes'),
    blocked: () => hint('cycleTurn', lastHand() === 'keys'
      ? tr('A / D — развернуть велосипед на месте', 'A / D turn the bike on the spot')
      : tr('Стик вбок — развернуть велосипед на месте', 'Stick sideways to turn the bike on the spot'), 4500, 2) })
  // Untouched snow, on land and on the lakes.
  const deepSnow = (x, z) => !indoors(x, z) && (player.waterAt(x, z) ? bareIce(x, z) : !onRink(x, z) && softGround(groundAt(x, z), s.season))
  angels = angelPlay({ s, player, reduced, friends: company, fires: campfire.around, guest,
    soft: deepSnow,
    send: text => friends.tellAngel(text), ask: text => friends.askAngel(text), empty: () => putInHand(null), sound: ambience.forage, puff: snow.puff })
  ropes = ropePlay({ s, player, bag, trees: world?.nature.trunks, faces: world?.nature.rock.faces, friends: company, busy: path => belaying?.busy(path), guest,
    canTie: () => canUsePocketTool(ropeId),
    send: text => friends?.tellRope(text), ask: text => friends.askRope(text), gain: () => bag.buyFood(ropeId),
    spend() {
      bag.eatFood(ropeId)
      if (s.food === ropeId) putInHand(null)
    }, lose: () => bag.eatFood(ropeId) })
  mapper = onFoot() ? mapperPlay({ s, data, bag, friends: () => friends?.shown ?? [], company, things: () => friends ? [...friends.drops.values()] : [] }) : null
  summits = summitPlay({ s, player, bag, friends: company, slot: mySlot, guest, visiting: () => friends?.visiting, name: () => tuning.name,
    send: text => friends.tellSummit(text), ask: text => friends.askSummit(text),
    signed(entry, by) { if (by) friends.mark(by.slot, 'signed', 3.6) },
    synced(top, fresh) {
      if (readingNotebook() && modal.dataset.top === top) writeNotebook({ remote: true, fresh })
    } })
  snowmen = snowmanPlay({ s, player, offBy, reduced, friends: company, slot: mySlot, guest,
    soft: (x, z) => deepSnow(x, z) && snow.loose(x, z),
    open: (x, z) => !indoors(x, z) && (!player.waterAt(x, z) || bareIce(x, z)),
    ...homeMessages('snow'), empty: () => putInHand(null), moved: () => friends.moved(), sound: ambience.forage, puff: snow.puff,
    whole: (id, n) => isFind(id) ? s[id] >= n : !bag.lent.has(id) && bag.portions(id) >= n * food(id).portions,
    fits: (id, n) => fitsDecoration(s, bag, id, n),
    reserve: (id, n) => bag.reserve(id, n * (food(id)?.portions ?? 1)),
    spend(id, n) {
      if (id === 'snowball') return void (s.hasSnowball = false)
      if (isFind(id)) s[id] -= n
      else bag.eatFood(id, n * food(id).portions)
      if ((s.finds ?? s.food) === id && !(isFind(id) ? s[id] : bag.portions(id))) putInHand(null)
      dirty = true
    },
    give(id, n, refund) {
      if (id === 'burs' && !s.burs) s.burDry = true
      if (isFind(id)) s[id] = Math.min(handful[id], s[id] + n)
      else bag.buyFood(id, n * food(id).portions)
      if (refund) dirty = true
      else take(id, { [id]: n })
    },
    tell(why) {
      refuse()
      if (why === 'full') return
      ambience.climb('heave', s)
      if (why === 'heavy') tip('heavyBall', [UsersRound, ChevronsUp], tr('Тяжёлый. Поднимите его вдвоём', 'Too heavy. Lift it with a friend'))
      else tip('bigBall', [Snowballs], tr('Наверх нужен ком поменьше', 'The top needs a smaller one'))
    },
    done: () => bag.unlock('snowman') })
  snow.men = snowmen
  s.pack = bag.pack
  strands = onFoot() ? strandPlay({ s, player, learned: id => bag.learn(id),
    canBorrow: canUsePocketTool,
    borrow(id) {
      putInHand(id, 'pocket', undefined, true)
      return s.food === id
    },
    release: releasePocketItem,
    folded: () => aid?.applyEffect('disoriented'), eye: () => walkEye() + s.jump, friends: () => friends, sound: ambience.forage, reduced }) : null
  grandma = onFoot() ? grandmaPlay({ s, bag, aid, hold: putInHand, nyusha: () => world.cats.nyusha, eye: walkEye, sound: ambience.forage, friends: company,
    speak: ambience.speak,
    available: handsAvailable, release: releasePocketItem, guest, slot: mySlot, reduced, ...homeMessages('grandma'),
    terrain: world?.H, feet: () => player.surface(s.x, s.z) + s.jump, gather: wild.gather, leave: () => leaveRussula(friends),
    changed(act, pocket) {
      dirty = true
      phone?.refresh()
      if (act === 'sew') tell(bag.portions(mapperId)
        ? tr('Открыт путь домой. Расстояние подало жалобу.', 'Return home unlocked. Distance has filed a complaint.')
        : tr('Адрес запомнили. Осталось раздобыть свою карту.', 'Home address saved. Map sold separately.'))
      // Spoken clues already have their own caption. Keep rewards separate.
      else if (pocket) tell(tr('Сложить пополам. Ещё раз пополам. Вместимость +1 бинт.', 'Fold in half. And again. Room for one more dressing.'))
      else if (act === 'help') tell(tr('Бабушка остановила кровь. Без записи.', 'Grandma stopped the bleeding. No appointment necessary.'))
    },
  }) : null
  finds = world && lostPlay({ s, player, bag, ground: world.terrain, hidden: [...rareSpots(tuesday), ...tapeSpots] })
  if (onFoot()) banknotes = roublePlay(s, player, bag, world.terrain)
  baskets = basketball({ s, H, reduced, hinges: world?.hinges, guest, ...homeMessages('baskets'),
    sound: ambience.forage,
    cheer: slot => tell(slot == null || slot === mySlot() ? tr('Попадание!', 'Basket!')
      : friends.nameOf(slot) + tr(' · Попадание!', ' · Basket!'), 1850) })
  tosses = tossPlay({ s, player, bag, rooms, basketball: baskets, fits: room, self: () => friends.slot, take: id => friends.pickUp(id), hold: putInHand, stop: () => meals.release(),
    drops: () => friends.drops, send: (thing, confirmed) => friends.toss(thing, confirmed), remove: id => friends.clear(id), hosting: () => friends.schedulesBlasts,
    bases: () => [...heavy?.boxes() ?? [], ...fort?.boxes() ?? [], ...music ? [['deck', music.box()]] : []],
    crack: petards.hurl, prick: wild.toss, impact: reactions.landing,
    slingBusy: () => !canThrow() || !!friends?.waiting,
    deck: { ready: () => !!music?.throwable(), fling: at => tapes(music.fling(at)), put: putDeck },
    recycled(earned, at) {
      if (!earned) return tell(tr('Касса не отвечает. Попробуй ещё раз.', 'Cashier offline. Try again.'))
      ambience.forage('coins', at)
      tell(tr('Утиль принят. ', 'Waste accepted. ') + '+' + money(earned) + ' · ' + tr('Баланс ', 'Balance ') + money(bag.roubles))
      dirty = true
    },
    lob(speed) {
      if (snow.use(speed) !== 'throw') return false
      friends.throwSnowball(snow.aimed)
      return true
    },
    strength: (x, z, high) => withstands(high ? 'stone' : bareIce(x, z) ? 'ice' : underfoot({ x, z, season: s.season, stairStep: s.stairStep }, false, player.stand(x, z)), s.season === 3 && !indoors(x, z) && !bareIce(x, z)),
    friends: () => friends.others, sound: ambience.forage, drawn: groundSeen, bins: openBins })
  if (opening) chart.heights(H)
  else makeMap(data, H)
  points = pointPlay({ s, player, reduced, sight: world?.sight,
    miss(reason) {
      const metres = laserRange(bag.craftGrade('laser'))
      tell(reason === 'range' ? tr('Дальность указки ', 'Laser range ') + metres + tr(' м', ' m')
        : tr('Направьте указку на сухую землю.', 'Aim at dry ground.'), 1600)
    },
    busy: () => player.climbing || !!world.cats.petting, send: at => friends.point(at) })
  sketch = sketchMap({ s, chart, icon, bar, reduced, mouse: finePointer, padded: () => padded, friends: () => friends, walker: walkSpot, drew: () => teacher?.did('draw'),
    refresh() {
      dock()
      dirty = true
    } })
  // Friends have moved while the map is open: they are drawn again, and later its labels.
  let stirred = false, crowded = false
  function groundStep(at, pace, landing, surface) {
    if (!world || reduced) return
    world.puddles.ripple(at, landing ? 1.4 : .55 + .08 * pace)
    world.groundLife.footfall(at, pace, landing, surface)
  }
  const journal = onFoot() ? discoveryLog(questMask) : null
  let milestones
  function progress(found) {
    if (!journal) return
    const bits = journal.bits | found
    if (milestones === bits) return
    const before = s.overnight, routeKnown = knowsRoute(s.discoveries)
    s.discoveries = milestones = bits
    s.workshopKnown = knowsWorkshop(bits)
    s.overnight = overnight(bits)
    if (!before) return
    const openSheet = s.worksOpen && modal.querySelector('[data-works="scale"]')
    if (openSheet && Number(openSheet.dataset.cuts) !== scaleMarks(bits))
      openWorks('scale', scalePoint)
    if (!routeKnown && knowsRoute(bits) && modal.open && modal.querySelector('.collectionPanel [data-failure]')) {
      const bin = tosses.opening()
      if (bin && collectionAvailable()) openCollection(bin, undefined, modal.querySelector('input[value=night]')?.checked)
    }
    if (!before.gear && s.overnight.gear && s.neural) {
      const tv = shiftAt(world.H)
      if (s.mode === 'walk' && Math.hypot(s.x - tv.x, s.z - tv.z) < 9)
        s.lidResponse = clockInLids(collectionBins, tv)
    } else if (before.limit < s.overnight.limit && s.neural && s.overnight.gear &&
      (bag.knows('bin') || bag.parcel || bag.delivered))
      tell(tr('Бак стал больше внутри. Мест для посылок · ', 'The bin grew on the inside. Parcel slots · ') + bag.binCapacity(s.overnight.limit, true), 5500)
    if (phone?.page === 'inventory') phone.refresh()
  }
  if (journal) progress(questBits(s, bag))
  friends = together({
    lobby, journal, watch: s.watch,
    trailNow: () => bag.tishkaTrail,
    onTrail(bits) {
      if (!bag.followTishka(bits)) return false
      trailNews(null, true)
      return true
    },
    bagSaved() {
      if (friends.schedulesBlasts && !friends.visiting) s.watch?.save()
      if (!bag.save() || !s.watch?.saved) return false
      if (friends.visiting || friends.active && !friends.schedulesBlasts) return true
      return rememberPlayed() && (friends.active || keepCheckpoint(views.checkpoint(player), window, { watch: s.watch.row() }))
    },
    keepSky() {
      if (!friends.visiting) s.watch?.save()
      bag.keepForage()
      for (const key of ['season', 'weather', 'timeOfDay', 'event']) savePreference(key, s[key])
    },
    ground: groundMemory(s, snow, treads, { paths, branches }),
    sketch,
    doing: () => doingNow({ hidden: document.hidden, mode: s.mode, dialog: modal.open && (['railMap', 'computer', 'phone'].find(kind => modal.classList.contains(kind)) ?? 'page'),
      page: phone.page, belt: belt.opened, menu: menuOpen(), fov: s.fov, lens: s.binoculars, moving: Math.hypot(player.velocity().x, player.velocity().z) > .3 }),
    world, s, player, indoors, playground: () => playground, sledding: () => sledding, ropes: () => ropes, belaying: () => belaying, dialog, modal, icon, tell, startHost, travel, reduced, points,
    onHandoff: (text, slot) => handoff?.receive(text, slot),
    onShowHandoff: (text, from, to) => handoff?.show(text, from, to),
    onAid(what, friend, token) {
      const handled = care?.receive(what, friend, token)
      if (handled && what === 'ask' && aid.status().dressings && !care.pending) {
        tell(sign([HandHelping, Bandage], friends.nameOf(friend.slot) + tr(' просит о перевязке · Повернитесь к другу', ' asks for a dressing · Face them to help')))
      }
      if (handled && phone?.page === 'inventory') phone.refresh()
      return handled
    },
    onThrow: snow.receive,
    onPaint: (strokes, link) => spray?.receive(strokes, link),
    nextPaint: (link, own) => spray?.next(link, own),
    onSound(cue, friend) {
      if (cue.kind === 'bikeBell') {
        world?.residents.bell(friend)
        return ambience.cycle('ring', friend)
      }
      if (cue.surface && !friend.roof) groundStep(friend, cue.pace, cue.landing, cue.surface)
      ambience.nearby(cue, friend, player.surface(s.x, s.z) + s.jump, player.onRoof)
    },
    onSign(what, friend, mine, catIndex) {
      const grade = signalGrade(what)
      if (grade && streetCats[catIndex]) {
        if (friends.schedulesBlasts) world.cats.signal(streetCats[catIndex].name, grade, friend.slot)
        return ambience.forage('whistle', friend)
      }
      if (what === 'whistle') return whistle(friend)
      if (what === 'tear') {
        paperwork.theirs(friend)
        return ambience.forage('tear', friend)
      }
      if (what === 'leaf') {
        if (!mine) return ambience.forage('soothe', friend)
        if (remedy.tend()) friends.mark(friend.slot, 'leaf')
        return
      }
      if (what === 'hand') {
        if (!mine) return ambience.forage('clap', friend)
        bag.unlock('lentHand')
        return helping.met(friend)
      }
      if (what === 'held') return mine ? belaying.met(friend) : ambience.climb('cord', friend)
      if (mine) return pals.met(what, friend)
      ambience.forage({ five: 'clap', clink: 'cheers', bur: 'rip' }[what], friend)
    },
    onDawn: nightPasses,
    onWake(slot, open) {
      if (s.seat?.wakeSlot !== slot) wakeAtHome(slot)
      if (open && !turningDay) lids.open()
      dirty = true
    },
    onTown: keepsakes,
    onRocket: (shot, slot) => { if (!document.hidden) fireworkShow.receive(shot, slot) },
    onCracker: shot => { if (!document.hidden) petards.receive(shot) },
    onBur: (shot, slot) => { if (!document.hidden) wild.receive(shot, slot) },
    onStick: (bur, seed) => wild.wear(bur, seed),
    onBlow: (shot, slot) => { if (!document.hidden) fluff.receive(shot, slot) },
    onFeed(shot) {
      if (document.hidden) return
      world?.birds.strew(shot)
      ambience.forage('strew', shot, s.season === 3 ? .5 : 1)
      dirty = true
    },
    onReserve: thing => tosses.reserve(thing),
    onPickup: pickedUp,
    // There was no room for it there.
    onReturn: thing => pickedUp(thing, true),
    onFire(text, pose, tell) {
      if (pose) return campfire.requested(text, pose, tell)
      const { gained } = campfire.receive(text) ?? {}
      if (gained) belt.show(2400, { [gained]: 1 })
    },
    fires: () => campfire,
    heavy: () => heavy,
    angels: () => angels,
    summits: () => summits,
    walked: () => mapper,
    tea: () => tea,
    home: () => ({ tape: music, sofa: fort, water: plumbing, household: fixtures, furniture, snow: snowmen, bikes: cycling, loads: heavy.loads, castles, baskets, ...(grandma && { grandma }) }),
    onThing(thing) {
      if (thing.k === 'burs' && !thing.legs) wild.settled(thing.s)
      if (thing.legs && thing.by !== friends.slot && !document.hidden) ambience.forage('toss', along(thing, 0, {}))
    },
    onSpark() {
      dirty = true
      const lit = snow.igniteSparkler(bag)
      if (lit) bag.unlock('spark')
      return lit
    },
    onTV: setTV,
    // The phone in the pocket: somebody has come, or has found me.
    onNear: () => ambience.forage('buzz', s),
    onWords: at => ambience.forage('psst', at),
    chatCovered: carePaused,
    letGo: () => keys.clear(),
    lockMouse,
    onBlast: () => { if (!document.hidden) quarry.trigger(true) },
    onLightning: strike => { if (!document.hidden) storm.receive(strike) },
    darkness: () => outage.now,
    onDark: (left, age) => outage.receive(left, age),
    onConditions(changes, trials) {
      dial?.confirm(changes, trials)
      if (changes.timeOfDay && friends?.schedulesBlasts) s.watch?.set(changes.timeOfDay)
      if (crew && friends.schedulesBlasts) {
        for (const [key, value] of Object.entries(changes)) if (s[key] !== value) savePreference(key, value)
      }
      if (!Object.keys(changes).some(k => s[k] !== changes[k])) return
      Object.assign(s, changes)
      showConditions()
    },
    invalidate() {
      if (s.mode === 'map') stirred = crowded = true
      else dirty = true
    },
  })
  care = aid && aidTogether({ s, player, aid, friends: () => friends.awake, send: friends.aid, visit: friends.visit })
  handoff = handoffPlay({ s, player, bag, friends, tosses, pickedUp,
    approach: friend => pals.approach(friend),
    poured: () => ambience.forage('pour', s),
    blocked: () => turningDay || friends.waiting || world?.cats.petting || !!fort?.carrying() || snowmen?.rolling || document.hidden,
    changed(item) {
      if (item.k !== 'roubles') friends.moved(true)
      phone?.refresh()
      dirty = true
    },
    notify(result, slot, item) {
      if (result === 'received' || result === 'done') {
        const cash = item.k === 'roubles', amount = cash ? money(item.amount) : titleOf(item.k) + (item.n > 1 ? ' × ' + item.n : '')
        ambience.forage(cash ? 'rustle' : 'grasp', s)
        const name = friends.nameOf(slot)
        tell(result === 'received' ? name + ' → ' + amount : amount + ' → ' + name)
      } else if (result === 'far') tell(tr('Подойди ближе к другу.', 'Move closer to your friend.'))
      else if (result === 'busy') tell(tr('Руки заняты. Попробуй ещё раз.', 'Hands full. Try again in a moment.'))
      else if (result === 'missing') tell(tr('Проверь, что осталось в сумке.', 'Check what’s left in your bag.'))
      else if (result === 'waiting') tell(tr('Ждём подтверждения передачи…', 'Waiting for the handoff to be confirmed…'))
      else if (result === 'confirmed') tell(tr('Передача подтверждена.', 'Handoff confirmed.'))
      else if (result === 'refunding') tell(tr('Не удалось сохранить возврат. Не закрывай вкладку, пока мы пробуем ещё раз.', 'Couldn’t save the refund. Keep this tab open while we retry.'), 6000)
      else if (result === 'refunded') tell(tr('Деньги вернулись в кошелёк', 'Returned to your wallet') + ' · ' + money(item.amount))
      else if (result === 'expired') tell(tr('Не успели передать. Всё осталось у тебя.', 'Handoff timed out. You kept the gift.'))
      else if (result === 'unknown') tell(tr('Нет подтверждения. Уточни у друга перед повторной передачей.', 'No receipt. Check with your friend before sending again.'), 6000)
      else if (result === 'wallet') tell(tr('Не удалось сохранить перевод.', 'Couldn’t save the transfer.'))
      else if (['bag', 'hand', 'can', 'snowball', 'unlinked'].includes(result)) tell(tr('Друг не может взять эту вещь. Она осталась у тебя.', 'Your friend can’t carry that. You kept it.'))
      else tell(tr('Передать не удалось. Проверьте соединение.', 'Couldn’t give this. Check your connection.'))
    },
  })
  pals = palPlay({ s, player, bag, visit: friends.visit, give: handoff.give, pour: handoff.pour, canPour: handoff.canPour,
    friends: () => friends.awake, slot: () => friends.slot, tosses: () => tosses, sign: friends.sign, sound: ambience.forage,
    spend() {
      remedy.spend()
      bag.unlock('plantain')
    },
    pick() {
      if (!s.burs) s.burDry = dryBurs(s.season)
      s.burs = Math.min(handful.burs, s.burs + 1)
      take('burs', { burs: 1 })
    } })
  helping = helpUp({ s, player, friends: () => friends.awake, slot: () => friends.slot, sign: friends.sign, sound: ambience.forage, moved() {
    dirty = true
    friends.moved()
  } })
  belaying = belayPlay({ s, player, ropes: () => ropes, faces: world?.nature.rock.faces, friends: () => friends.others, slot: () => friends.slot, mark: friends.mark, sign: friends.sign,
    sound: ambience.climb, held: () => bag.unlock('safeHands'), moved() {
      dirty = true
      friends.moved()
    } })
  loose = looseRock({ s, player, ground: world?.terrain, faces: world?.nature.rock.faces, ropes: () => ropes.hung.filter(way => !belaying?.busy(way.path)), friends: () => friends.others, sound: ambience.climb,
    // A bare head. The helmet comes to mind on its own.
    hurt() {
      ambience.forage('ouch', s)
      tip('helmet', [HardHat], tr('Нужна каска', 'You need a helmet'))
    },
    startle: p => friends.startle(p, .5), call: slot => friends.talk.receive(tr('Камень!', 'Rock!'), slot) })
  outing = outings({ s, player, bag, data, friends, snow, quarry,
    also: feats({ s, player, bag, friends, fishing, sledding, campfire, cats: () => world?.cats, animals: () => world?.animals }).step })
  ambience.loudness(tuning.volume, tuning.footsteps)
  // Keep the map interactive through the last WebGL uploads. Do not
  // replace its search field or reset the view when the world takes over.
  const early = opening?.active
  if (early) {
    views.enter('map')
    await world?.ready(s)
  }
  const keepMap = opening?.active && location.hash === '#map'
  opening?.stop()
  opening = null
  if (early && !keepMap && world) views.enter('aerial')
  if (resumeView?.mode === 'map') {
    const { x, z, scale } = resumeView
    views.enter('map')
    Object.assign(chart.view, { x, z, scale })
  }
  header(keepMap)
  drawPins = pins()
  const input = navigate((pace, landing, stand) => {
    if (!world || reduced) return
    const v = player.velocity()
    const surface = s.season !== 3 && (landing || pace > 4) && underfoot(s, false, stand)
    groundStep({ x: s.x, y: player.surface(s.x, s.z), z: s.z, yaw: Math.atan2(-v.x, -v.z) }, pace, landing, surface)
  }, preview)
  dock()
  sync()
  const place = !lobby && world && lastPlace()
  if (place) {
    travel(place)
    resumed = finePointer()
  } else if (lobby) {
    // The shared wake-up waits for the host's release, even on a fast PC.
    inOwnBed(true)
  } else if (!resumeView) {
    // An invitation is answered in bed, too.
    if (onFoot() && !location.hash.startsWith('#walk=')) inOwnBed(!location.hash && !hadGroup())
    // A title-screen join to an ordinary walk connects after the first frame.
    if (intent !== 'join') openLocation()
    // An incomplete walk link or a point outside town left us above the
    // landscape. The story has no aerial controls to start a walk from here.
    if (onFoot() && s.mode === 'aerial') inOwnBed(true)
    if (keepMap && world && guide.selected && !guide.selected.lines) visit(guide.selected)
  }
  friends.resume(intent)
  // An invitation or returning group needs the live loop to synchronise.
  const solo = () => !friends.active && !friends.waiting && !modal.open
  let waking = s.seat?.woken && !location.hash && solo()
  const track = journal && mountQuest({ app: el('app'), icon, s, bag })
  back ??= pageHistory()
  back.sync()
  const rememberPlace = (place, closing = false) => {
    keepPlace(place || exploreView(s.mode === 'map' ? { mode: 'map', ...chart.view } : s))
    if (closing || !friends.active) keepForLater(s, window, closing)
  }
  remember = (closing = false) => {
    if (discarded || lobby?.open) return
    handoff.retryRefund()
    const place = views.checkpoint(player)
    rememberPlace(place, closing)
    if (s.watch && friends.schedulesBlasts && !friends.visiting) {
      s.watch.save()
      if (s.watch.saved) {
        rememberPlayed()
        // Keep a manually saved solo story in step with its watch on exit.
        if (!friends.active) keepCheckpoint(place, window, { existingOnly: true, watch: s.watch.row() })
      }
    }
    bag.keepForage()
    mapper?.save()
  }
  window.addEventListener('pagehide', e => remember(!e.persisted))
  document.addEventListener('visibilitychange', () => document.hidden && remember())
  window.onresize = () => {
    picture.clear()
    world?.resize()
    if (s.mode === 'map') chart.resize()
    if (s.mode === 'walk') {
      s.walkLens = walkLens(innerWidth, innerHeight, tuning.lens)
      if (s.autoLens) s.fov = s.walkLens
    }
    dirty = true
    el('strip')?.onscroll()
  }
  if (s.watch) s.routine = townRoutine(s, openBins, ambience.forage, quarry, reduced)
  const stirWater = lakeActivity({ s, world, friends, player, ambience, splash })
  const stepWildlife = wildlife({ s, world, friends, ambience, bag, seeds, wild, player, cycling })
  const simulate = simulation({
    s, world, friends, player, ambience, reduced, stirWater, stepWildlife,
    sledding, storm, outage, fireworkShow, petards, points, tosses, pals, heavy, angels,
    summits, mapper, strands, grandma, climbs, snowmen, kitchen, tea, music, fort, plumbing, fixtures, meals, seeds,
    toys, poppers, fishing, ropes, belaying, loose, remedy, paperwork, wild, campfire,
    fluff, quarry, snow, treads, spray,
  }, {
    blackOut, putInHand, tapeFailed,
    get borrowed() { return selection.temporary },
    get nibbling() { return nibbling },
    get compareModel() { return compareModel },
    get flying() { return !!flight },
    get covered() { return modal.open },
    syncSleep(question) {
      if (lids.dozing && abed && !inBed()) lids.wake()
      lids.heavy(question ? question.answered ? .38 : .2 : 0)
    },
    restorePower() {
      if (usingComputer() && !pc.on) pc.power()
    },
    syncMap() {
      dial?.sync()
      if (mapped === canMap()) return
      showModes()
      if (s.mode === 'map' && !mapped) switchMode('walk', false)
    },
    syncDeck: () => phone?.syncDeck(),
  })
  let warnedTonight = false, connected, linked = false
  function syncFeeder() {
    if (turningDay || !s.watch) return
    // A joining walker can receive the contacts before the crew journal.
    const on = !!s.feederOn, registered = on && s.neural && !!s.overnight?.gear
    if (connected === on && linked === registered) return
    const switched = connected === false && on
    connected = on
    linked = registered
    if (!on) return
    const early = expressAvailable(s, bag) && bag.expedite(s.overnight.gear)
    if (modal.open && modal.querySelector('.collectionPanel:not(.slipPrinter)')) {
      const bin = tosses.opening()
      if (bin && collectionAvailable()) openCollection(bin, undefined, modal.querySelector('input[value=night]')?.checked)
      else modal.close()
    }
    if (phone?.page === 'inventory') phone.refresh()
    if (switched) ambience.forage('clunk', feederAt)
    if (early) tell(tr('Карьер дал обратный ток. Твоя посылка прибыла досрочно. Проверь другой бак.',
      'The quarry is feeding the line. Your parcel arrived early. Check another bin.'), 5600)
    else if (switched && !(modal.open && modal.querySelector('.relayPanel')) && (Math.hypot(s.x - feederAt.x, s.z - feederAt.z) < 5 || s.neural))
      tell(feederReading(s, bag), 5200)
  }
  const idleHand = restingGrip()
  const followLight = skyClock()
  const canHearLid = () => canReachBin() && !menuOpen() && !s.binoculars
  const answerMail = mailCall(canHearLid)
  const answerCopy = copyCall(canHearLid)
  const update = (dt, time, now) => {
    if (selection.temporary === 'whistle' && s.food === 'whistle' && !meals.eating()) finishTool()
    if (selection.temporary === seedId && s.food === seedId && !seeds.throwing()) finishTool()
    if (selection.temporary === 'leaves' && s.finds === 'leaves' && s.laying >= layTime) finishTool()
    if (selection.temporary === rodId && s.food === rodId && fishing.line.stage === 'ready') finishTool()
    if (selection.temporary === deckId && !music.changing) selection.keep()
    if (isSled(selection.temporary) && s.food === selection.temporary && !s.ride) finishTool()
    if (s.paper && !bag.hasPaper(s.paper) && !(s.fling < Infinity) || lostApparel()) putInHand(null, 'stow')
    if (syncRelay && !syncRelay()) syncRelay = undefined
    if (s.lidResponse) {
      s.lidResponse = turningDay || s.mode !== 'walk' ? null :
        tickLids(s.lidResponse, dt, bin => ambience.forage('clunk', bin, .75))
      dirty = true
    }
    if (s.watch && !s.knock && !turningDay && !friends.waiting && !modal.open) {
      const answer = s.hasMail ? answerMail(s, collectionBins, walkEye, bag.mailFrom) :
        answerCopy(s, collectionBins, walkEye)
      if (answer) s.knock = answer
    }
    if (s.knock) {
      const knock = s.knock
      const live = knock.mail ? s.hasMail && bag.mailFrom !== knock.key :
        s.claimStage === 'posted' && s.replyFrom && s.replyFrom !== knock.key
      if (turningDay || s.watch?.day !== knock.day || !live) s.knock = null
      else if (!modal.open) {
        const before = knock.age
        knock.age += dt
        for (const beat of knockBeats) if (before < beat && knock.age >= beat) ambience.forage('clunk', knock, .7)
        if (knock.age >= .9) s.knock = null
        dirty = true
      }
    }
    if (s.passenger) {
      if (s.mode !== 'walk' || (s.passenger.left -= dt) <= 0) s.passenger = null
      dirty = true
    }
    handoff.step()
    if (inspector?.active) inspector.sync()
    if (syncTube && !syncTube()) syncTube = undefined
    s.restGrip = idleHand(dt, s, friends.slot, !reduced && s.mode === 'walk' && !friends.waiting &&
      !turningDay && !document.hidden && !modal.open && !menuOpen() && !phone.isOpen() &&
      !wrist.active && !s.binoculars && !world?.cats.petting)
    if (friends.waiting) {
      if (wrist.active) dirty = wrist.clear()
      friends.update(dt, now)
      back.sync()
      track?.(journal.bits, false)
      return
    }
    if (s.watch && friends.schedulesBlasts && !turningDay &&
      (friends.others.length || !document.hidden && !modal.open && !menuOpen())) {
      if (s.watch.step(dt, !friends.visiting)) friends.rollover()
      else if (s.timeOfDay !== s.watch.period) {
        s.timeOfDay = s.watch.period
        if (!friends.visiting) savePreference('timeOfDay', s.timeOfDay)
        showConditions()
        friends.changeCondition('timeOfDay', s.timeOfDay)
      }
    }
    if (s.watch) followLight(s, dt, !friends.schedulesBlasts, reduced || turningDay || document.hidden)
    if (s.watch && !turningDay) {
      if (s.routine.step(dt, friends.schedulesBlasts)) dirty = true
      if (!warnedTonight && s.watch.late) {
        const notice = nightNotice(s, bag)
        if (notice) tell(notice, 6000)
      }
      warnedTonight = s.watch.late
    }
    if (!waking) input(dt)
    lines.step(dt)
    const status = el('status')
    if (toastLeft > 0 && !statusCovered() && (toastLeft -= dt) <= 0) status.hidden = true
    if (!status.hidden && status.dataset.cue) {
      const cue = status.dataset.cue
      if (cue === 'bike' && (!s.seat?.cycle || Math.abs(s.seat.cycle.speed) > 1) ||
        cue === 'climb' && (!s.climb || s.climb.lift > .3) ||
        cue === 'cast' && fishing.line.stage !== 'ready' ||
        cue === 'reel' && (fishing.line.stage !== 'playing' || fishing.line.winding)) status.hidden = true
    }
    back.sync()
    watchComputer()
    if (simulate(dt, time, now, redraw.lastFrame)) dirty = true
    if (direct.step(dt, reduced, turningDay)) dirty = true
    const riding = s.seat?.wagon
    if (siding.step(dt, world?.freight, player, friends.awake, friends.slot, turningDay, reduced)) {
      dirty = true
      if (riding) {
        friends.moved(!s.seat?.wagon)
        if (!s.seat?.wagon) syncJump()
      }
    }
    const hot = s.samovarHot
    if (samovar.step(dt, friends.awake, reduced, turningDay)) dirty = true
    if (hot !== s.samovarHot) prompt.clear()
    const free = s.tare?.free
    if (tare.step(dt, friends.awake, turningDay, player, reduced)) dirty = true
    if (free !== s.tare?.free) prompt.clear()
    const warm = s.teaLiftWarm
    if (teaLift.step(dt, friends.awake, turningDay, reduced)) dirty = true
    if (warm !== s.teaLiftWarm) prompt.clear()
    const mist = s.coachMist
    if (coach.step(dt, friends.awake, turningDay)) dirty = true
    if (mist !== s.coachMist) prompt.clear()
    const hatchOpen = s.loadOpen
    if (loadTray.step(dt, friends.awake, turningDay, reduced, modal.open && modal.classList.contains('graniteTray'))) dirty = true
    if (hatchOpen !== s.loadOpen) prompt.clear()
    const beam = !!s.watch && !turningDay && deskBeam(s, walkEye, friends.awake, reduced, syncTube)
    if (beam !== s.deskBeam) {
      s.deskBeam = beam
      dirty = true
    }
    const lit = !turningDay && s.watch ? litCarbon(s, walkEye, friends.awake, reduced) : undefined
    if (s.carbonDoor !== lit) {
      s.carbonDoor = lit
      prompt.clear()
      dirty = true
    }
    if (s.carbonTap) {
      const tap = s.carbonTap
      if (turningDay || s.mode !== 'walk' || (tap.age += dt) >= 1) s.carbonTap = null
      else if (tap.age >= .36 && tap.age - dt < .36) ambience.forage(tap.pull ? 'clink' : 'knock', tap.at, .55)
      dirty = true
    }
    if (ambience.stepDialogue?.(dt)) dirty = true
    forecast?.step()
    if (s.watch) syncNotebook()
    updateMeter(s)
    if (wrist.active && wrist.step(dt, keys.has('t'), reduced, modal.open || menuOpen() || turningDay || route || world?.cats.petting || document.hidden)) dirty = true
    syncFeeder()
    if (care?.step(dt)) dirty = true
    if (aid && !carePaused()) {
      if (s.feedingCopy != null) {
        s.feedingCopy += dt / 1.56
        if (s.feedingCopy >= 1) s.feedingCopy = undefined
        dirty = true
      }
      if (printerApproach(s, time)) {
        ambience.forage('printer', printerTray)
        dirty = true
      }
      s.thermal.zone = s.foldOn ? hatchClimate(s, player.surface(s.x, s.z) + s.jump) : null
      if (aid.step(dt)) dirty = true
    }
    showAid?.()
    if (track) {
      const found = questBits(s, bag)
      friends.discover(found)
      progress(found)
      if (s.sharedJournal && s.worksOpen) {
        const second = modal.querySelector('[data-second]')
        if (second) syncSpareJaw(second, s.discoveries, friends.others)
      }
      track(journal.bits, s.mode === 'walk' && !modal.open && !s.binoculars && !s.picking && !phone.isOpen())
    }
    if (flight) {
      if (flight.step(time)) flight = null
      dirty = true
    }
    if (route && stepRoute(s, route, dt, dirty, document.hidden || phone.isOpen())) dirty = true
  }
  // The water closes over the view from below.
  let murky = 0
  function syncMurk() {
    const dive = s.mode === 'walk' ? under({ crouch: s.crouch, depth: s.immersion }) : 0
    const cover = clamp((dive - .4) / .5, 0, 1)
    if (cover === murky) return
    murky = cover
    el('murk').hidden = !cover
    el('murk').style.setProperty('--cover', cover.toFixed(3))
  }
  const redraw = drawTiming(s, world, reduced)
  function draw(time, force = false) {
    if (force) {
      // A deterministic step draws even with reduced motion enabled.
      dirty = true
      redraw.forceWalkInfo()
      prompt.clear()
    }
    syncMurk()
    // Friends walk about on top of the map. Its labels make way for them now and then.
    if (crowded && redraw.labelsDue(time)) dirty = true
    let redrawn = stirred
    stirred = false
    // The walker may have come to a stop just after the last question.
    const asking = prompt.due(performance.now())
    if (redraw.walkInfoDue(time, document.pointerLockElement)) updateWalkInfo()
    if (dirty || redraw.animationDue(time)) {
      if (s.mode === 'map') {
        chart.constrain()
        chart.draw(s, drawPins())
        redrawn = true
      } else if (s.mode === 'photo' && compareModel) {
        const p = local[photo]
        const [x, z, heading] = p.match || [p.x, p.z, 270]
        const yaw = s.yaw - (p.yaw || 0) - (heading * Math.PI) / 180
        world.render(
          { ...s, watch: null, weather: p.overcast ? 'overcast' : 'clear', overcast: !!p.overcast, timeOfDay: 'daytime',
            mode: 'walk', x, z, yaw, fov, r: 15, jump: 0, bob: 0, crouch: 0 },
          time * 0.001,
        )
      } else if (s.mode === 'photo') viewer.render(s.yaw, s.pitch, fov)
      else world.render(s, time * 0.001, {
        diagnostics: freezes, player, walkSurface: player.surface, wrist: wrist.pose, slot: friends.slot, others: friends.others, things: friends.drops,
        onReading: s.binoculars && s.sighted && !bag.knows('measured') ? () => bag.learn('measured') : undefined,
        blast: quarry.event, shells: fireworkShow.shells, crackers: petards, poppers,
        gathered: wild, drifting: fluff.seeds, meals, hearth: campfire, finds, banknotes,
        snow, snowmen, angels, sledding, cycling, castles, treads, points, heavy, toys, ropes, belaying, loose,
      })
      if (dirty || asking) {
        const cat = syncDoor()
        syncAim(cat)
        syncThrow()
        if (s.mode !== 'map') drawPins()
        syncReset()
        const at = s.mode === 'map' ? views.spot || chart.view : s
        const altitude = s.mode === 'walk' ? player.surface(s.x, s.z) + s.jump : H(at.x, at.z)
        const elevation = $('#elevation span'), metres = round(altitude) + tr(' м', ' m')
        if (elevation.textContent !== metres) elevation.textContent = metres
        showBite(fishing, lastHand())
        const target = finder.current()
        showFinder(s, target, Number.isFinite(target?.y) && (target.kind === 'beacon' || bag.craftGrade('finder') === 2) ?
          s.seat?.y ?? s.climb?.y ?? (altitude + (s.snowLift || 0)) : undefined)
        if (s.mode === 'walk' && (!story() || s.neural)) needle.turn(s.yaw, s.disoriented, reduced)
        else $('#north svg').style.transform = 'rotate(' + (s.mode === 'map' ? 0 : s.yaw) + 'rad)'
      }
      picture.drawn(s, views.overWalk)
      redraw.drawn(time, dirty)
      dirty = crowded = false
    } else if (asking) {
      // A delayed reach check or returning to a still view only needs
      // the action button and the aiming mark.
      syncAim(syncDoor())
    }
    const dt = redraw.sketchDelta(time)
    if (s.mode === 'map') sketch.step(dt, redrawn)
  }
  const restScene = behindDialog()
  const loop = gameLoop({
    s, friends, draw, diagnostics: freezes, paused: () => !!pauseMenu || discarded || !!lobby?.open,
    update: world ? world.surfaces.limitPreparation(update) : update,
    skipDraw(stamp) {
      const open = modal.open, phoneOpen = open && phone?.isOpen()
      const covered = open && (phoneOpen || !finePointer() || inspector?.active)
      return restScene(stamp, s.mode, covered, phoneOpen && world?.frames?.overloaded) ||
        (s.mode === 'walk' && world?.resizing) || world?.frames?.busy(s.mode, s.weather, s) || picture.uncover(s) ||
        // On a very slow desktop, keep the street until the grip comes up.
        // A step, turn, lens change or bite still requests a fresh view.
        (!world?.software && world?.frames?.overloaded && snow.liftingSnack && picture.matches(s))
    },
  })
  window.advanceTime = ms => {
    world?.whole()
    loop.advance(ms)
  }
  window.render_game_to_text = part => {
    // A turn can advance while the compass is waiting for a draw.
    // Sample it without doing all the interaction searches mid-swipe.
    const facing = bearing(s.yaw)
    if (part === 'heading') return JSON.stringify({ heading: +facing.toFixed(3) })
    const { x, z } = s.mode === 'map' ? chart.view : s
    return JSON.stringify(
      {
        mode: s.mode,
        line: lineWords(el('status')), sign: el('status').hidden || lineWords(el('status')) !== null ? null : el('status').querySelector('.spoken').textContent,
        together: friends.state(),
        fireworks: { rockets: bag.rockets, held: !!s.rocket, pickup: pickupTarget() || null,
          sparklers: bag.sparklers, sparkler: !!s.sparkler, burning: s.sparkTime || 0, reaching: !!s.reaching,
          planted: s.planted, aimed: s.planted.indexOf(fireworkShow.target()),
          drops: Array.from(friends.drops).filter(([, item]) => !item.k).map(([id, point]) => ({ id, ...point })),
          active: fireworkShow.shells.map(({ seed, age, peak, rare }) => ({ seed, age, peak, rare })) },
        crackers: { ...Object.fromEntries(Object.keys(crackerKinds).map(id => [id, bag.crackers(id)])), ...petards.status() },
        spray: spray?.status(),
        forage: { ...wild.status(), ...fluff.status() },
        remedy: remedy.status(),
        posters: paperwork.status(),
        seeds: seeds.status(),
        food: meals.status(),
        toys: toys.status(),
        poppers: poppers.status(),
        ...(loose.stones.length && { stones: loose.stones.length }),
        fishing: fishing.status(),
        following: finder.current(),
        sledding: sledding.status(),
        cycling: cycling.status(),
        loads: heavy.loads.status(),
        playground: playground.status(),
        sandcastles: castles.status(),
        baskets: baskets.rings.map(r => baskets.score(r.id)),
        ropes: ropes.status(),
        belay: belaying.status(),
        kitchen: kitchen.status(),
        tea: tea.status(),
        music: music.status(),
        ...(s.dutyLine && { line: { group: s.dutyLine.group, left: s.dutyLine.left, hour: s.dutyLine.hour, lamps: s.dutyLine.lamps } }),
        fort: fort.status(),
        water: plumbing.status(),
        household: fixtures.row(),
        furniture: furniture.row(),
        snowmen: snowmen.status(),
        campfire: campfire.status(),
        toss: tosses.status(),
        pointing: points.status(),
        ...(bag.craftGrade('cleats') && { cleatsGrade: s.cleatsGrade }),
        ...(bag.markedDish && { markedDish: bag.markedDish }),
        ...(s.laserOn && { laser: bag.craftGrade('laser') }),
        ...(s.viewerGrade && { viewerGrade: s.viewerGrade }),
        ...(bag.craftGrade('flask') && { flask: bag.flask }),
        ...(s.watch && { samovar: { hot: !!s.samovarHot, pouring: !!s.samovarPour, rattling: !!s.samovarRattle } }),
        ...(s.knock && { answeringLid: { key: s.knock.key, mail: !!s.knock.mail } }),
        ...(s.watch && { pressSiding: { act: prompt.shown?.kind === 'siding' ? prompt.shown.act : null,
          direction: s.shunt?.direction ?? null, phase: s.shunt?.phase ?? null, riding: !!s.seat?.wagon,
          proof: s.roomProof, order: bag.roomOrder?.place, print: bag.roomPrint?.place,
          cycle: s.pressCycle ?? null, mark: !!s.pressInk, printed: bag.knows('day-press') || bag.knows('blank-press'), blank: !!s.blankProof, visited: bag.knows('granite-run') } }),
        ...(s.watch && { loadHatch: { open: !!s.loadOpen, lit: !!s.loadLit, near: nearHatch(s),
          pending: !!bag.loadPending, printed: !!bag.loadInk, ready: s.trainReady,
          used: !!bag.calendar?.punched && bag.calendar.day === s.watch.day } }),
        ...(s.watch && { coachGlass: { side: s.coachSide ?? null, mist: !!s.coachMist, print: bag.coachPrint,
          touching: !!s.coachTouch, reservation: bag.seatReturn, used: bag.seatUsed } }),
        ...(s.tare && { tare: { load: s.tare.load, free: s.tare.free, needle: s.tare.needle,
          offer: prompt.shown?.kind === 'tare' ? prompt.shown.what : null } }),
        ...(s.watch && { teaLift: { site: s.teaLiftSite ?? null, warm: !!s.teaLiftWarm, lit: !!s.teaLiftLit,
          knocking: !!s.teaLiftKnock, arrived: !!s.teaLiftArrival } }),
        railMap: readingRailMap() ? 'open' : canReadMap() ? 'nearby' : null,
        ...((s.mode === 'walk' || s.mode === 'aerial') && { freight: world?.freight?.status() ?? null }),
        tv: world?.tv.on ? ['study', 'lounge'].filter(set => world.tv[set].on).join(' ') + ' on' : nearSet() ? 'nearby' : null,
        computer: { state: pc?.state ?? 'off', using: usingComputer(), nearby: canUseComputer(), programs: pc?.programs ?? [], game: pc?.playing?.status },
        outing: outing.status(),
        phone: { page: phone.page, ...bag.state(), ...(bag.claimStage && { claim: bag.claim }), hat: wornHat(s), resistance: resistance(s), parcel: bag.parcel, parcels: bag.parcels, roubles: bag.roubles, binoculars: !!s.binoculars,
          held: heldItem(s) ?? null, heldId: s.food || heldItem(s) || null, shortcuts: (list => Array.from(slotKeys, key => list.find(i => i.key === key)?.slot))(quickItems(s, bag)),
          nearbySecret: world?.ship.action(s, walkEye) ? 'granite' : null },
        rockShip: world?.ship.status(),
        season: seasons[s.season],
        labels: s.labels,
        ...(grandma && { grandma: { ...s.grandma, offer: prompt.shown?.kind === 'grandma' ? prompt.shown.what : null, visits: bag.visits || null } }),
        ...(world?.picker?.pose.visible && { picker: { item: world.picker.pose.item, pointing: world.picker.pose.point > .95, speaking: world.picker.pose.speaking } }),
        ...(strands && { strand: { power: !!s.strandPower, bridge: !!s.strandSpan, survey: !!s.surveyOn, pulse: !!s.quarryPulse, latch: !!s.strandLatch, opened: !!s.foldOpen, on: !!s.foldOn, reeling: player.reeling, target: prompt.shown?.kind === 'strand' ? prompt.shown.what.act : null } }),
        ...(mapper && { dial: { mine: s.dial ?? -1, shared: dial.level() }, mapper: { mine: !!s.mapper, opens: canMap(), squares: mapper.squares } }),
        overcast: !!s.overcast,
        weather: s.weather,
        ...(s.weather === 'thunderstorm' && { storm: { lightning: s.lightning ?? null, thunderIn: storm.delay } }),
        ...(!powered(s) && { power: 'out' }),
        ...(s.partForecast && { partForecast: s.partForecast }),
        ...(s.watch && { feeder: { ...feederState(s), expressUsed: bag.expressUsed } }),
        timeOfDay: s.timeOfDay,
        ...(s.watch && { routine: s.routine.status(), watch: { day: s.watch.day, time: s.watch.time, left: s.watch.left, tier: s.watch.tier, duration: s.watch.duration, grade: bag.watchGrade, noticed: bag.noticedRepeat, ...s.overnight, kept: bag.parcels.map(p => p.id) } }),
        event: s.event,
        place: views.selected?.name,
        axes: 'Metres from 61.123 N, 29.86 E. +x east, +z south. Heading clockwise from north.',
        x,
        z,
        elevation: s.mode === 'walk' ? player.surface(x, z) : H(x, z),
        heading: facing,
        pitchDown: (s.pitch * 180) / Math.PI,
        ...(s.mode === 'walk' ? { verticalFov: s.fov } : {}),
        ...(s.mode === 'map' ? { scale: chart.view.scale, picking: !!s.picking, start: views.spot, marked: views.marked, sketch: sketch.status() } : {}),
        ...(s.mode === 'walk'
          ? {
              jump: s.jump,
              onShoulders: s.onShoulders,
              flip: s.flip,
              crouching: s.crouch > 0,
              trainCar: aboard(x, z)?.number ?? null,
              apartment: { room: !player.onRoof && flatRoom(x, z) || null, door: s.apartmentSwing || 0, action: apartmentDoor.action(s) || null,
                printer: s.feedingCopy != null ? 'input' : s.queuedPrint ? 'printout' : s.printerFeed?.id ?? null, calendar: s.pinnedDate,
                deskLamp: lampOn(s, 'desk'), deskBeam: !!s.deskBeam, carbonDoor: s.carbonDoor ?? null, carbonTap: s.carbonTap?.id ?? null,
                window: windowAction(s) || null, windowsOpen: Object.keys(s.windows ?? {}).filter(name => s.windows[name].open) },
              stairwell: { inside: inStairs(x, z) && !player.onRoof, step: s.stairStep, door: s.stairSwing || 0, action: stairDoor.action(s) || null },
              powerGate: { door: s.powerSwing || 0, action: powerAction(s) || null },
              ticketOffice: { inside: inTicketOffice(x, z), door: s.ticketSwing || 0, action: ticketAction(s) || null },
              grocery: { inside: inGrocer(x, z) && !player.onRoof, door: s.grocerSwing || 0, action: grocerDoor.action(s) || null },
              openShop: { inside: !player.onRoof && shopAt(x, z)?.title[1] || null, doors: (shopAt(x, z)?.doors ?? []).map(({ name }) => s[name + 'Swing'] || 0), action: shopDoors.action(s) || null },
              seated: !!s.seat,
              lying: !!s.seat?.lying,
              pullUps: s.hang ? { count: s.hang.count, lift: s.hang.lift, rung: s.hang.rung?.i } : null,
              canHang: !world.cats.petting && !!player.barAction(friends.others),
              canSit: !world.cats.petting && !canReadMap() && !!player.seatAction(friends.others),
              swimming: s.swimming,
              wading: s.wading,
              onIce: s.onIce,
              ...(aid && { condition: aid.status(), thermal: { ...s.thermal, lined: s.lined, hatchMask: s.hatchMask }, sighted: s.sighted, padded: s.padded,
                canvas: s.canvas, gloves: s.gloves, gaiters: s.gaiters, stuck: s.stuck, struggle: s.struggle, shoes: s.shoes, pairs: shoeRack.filter(pair => bag.hasPair(pair.id)).map(pair => pair.id) }),
              waterLevel: s.waterLevel,
              eyeHeight: eyeHeight(s),
              // How the ground gives way: the share of the usual pace, the depth of the boots and the hold.
              tread: { ...player.tread, depth: s.sink, snowDepth: s.snowDepth, snowLift: s.snowLift, sliding: player.sliding },
              climbing: player.climbing,
              rock: s.climb ? { height: s.jump, hold: s.climb.hold, foot: s.climb.foot, lean: s.climb.lean, stuck: s.climb.stuck } : null,
              arms: s.arms,
              ...(s.wrapGrade && { gripsLeft: player.gripsLeft }),
              limping: s.limp > 0,
              canClimbDown: !!climbing.edge(),
              onRoof: player.onRoof,
              flashlight: s.flashlight,
              nature: ambience.status(),
              quarry: { event: quarry.event, cooldown: quarry.cooldown, cameraMotion: !reduced },
              snow: snow.status(),
              angels: angels.list.length,
              summits: { signed: [...bag.signed], lines: summits.count },
              cat: world.cats.status(s, player.surface),
              cats: world.cats.locations(s),
              residents: world.residents.activities,
              snakes: world.snakes.status(s),
              insects: world.insects.status(s),
              dragonflies: world.dragonflies.status(s),
              glowworms: world.glowworms.status(s),
              crickets: world.crickets.status(s),
              birds: world.birds.status(s),
              animals: world.animals.status(s),
              shop: sunStatus(s) ?? { inside: inShop(x, z), door: s.doorSlide || 0, action: doorAction(s) || null },
              velocity: player.velocity(),
              mouseLocked: document.pointerLockElement === canvas,
              wasdLocked: keyboard.wasdLocked,
              controls: 'WASD or arrows, swim automatically in lakes, Shift run or swim faster, hold C to crouch with WASD or Ctrl with arrows, Space jump, jump facing a nearby roof to pull up, jump and keep moving toward a fence or ledge to climb, E sit down, lie on a bed in the flat or get up, hang from the pull-up bars at the lake beach and press again for each pull-up, any step lets go, use a door or window or pet a nearby cat, in winter left-click or tap loose snow in a nearby drift to scoop and again to throw, F flashlight, G fullscreen, N game sounds, ' + (onFoot() ? 'Esc menu' : 'Esc release, Esc again for menu') + ', M map',
            }
          : {}),
        ...(route ? { routeMetres: route.d, playing: route.playing, onFoot: route.foot } : {}),
      },
      (_, v) => (typeof v === 'number' ? +v.toFixed(3) : v),
    )
  }
  if (!early) await world?.ready(s, waking || !!lobby)
  lobby?.loading(.96, tr('Готовим первый кадр…', 'Preparing the first view…'))
  // A fence for the opening view cannot cover later automatic draws.
  // Keep a solo walk at its initial pose until the player has control.
  // Leave the map, guided travel and live sessions ticking as before.
  const primed = waking || lobby || s.mode === 'walk' && !s.target && solo()
  if (primed) loop.prime()
  else loop.start()
  function drawOpening() {
    dirty = true
    loop.draw()
  }
  if (await world?.complete()) drawOpening()
  lobby?.loading(.98, tr('Последние штрихи…', 'Finishing touches…'))
  // While the solo camera is held still, finish a pending change of
  // resolution at the same game time. One extra picture is enough.
  if (await world?.shown(primed && !lobby ? s : null)) {
    drawOpening()
    await world.shown()
  }
  // A browser may close a busy tab before the final pagehide reaches us.
  // Have a starting point ready even if the player leaves immediately.
  if (!discarded && !friends.active && !lobby) rememberPlace(views.checkpoint(player))
  closeTips()
  friends.loaded()
  el('loading').remove()
  if (!lobby && intent === 'join') friends.acceptLink(true)
  freezes.ready(world?.software)
  if (primed) {
    waking = false
    if (!lobby && s.mode === 'walk' && !s.target) world?.frames?.startWalk()
    loop.start()
  }
  expectWalk()
  // Prepare bare branches and any remaining pictures after the first playable frame.
  setTimeout(() => world?.prepare())
  setTimeout(() => globalThis.downloads?.keep(), 10000)
  setTimeout(holdScripts, 10000)
}
let closeTips
function begin(interrupted) {
  earlyBack?.stop()
  earlyBack = null
  if (interrupted?.sky) Object.assign(s, interrupted.sky)
  reduced = quietUI()
  el('app').classList.toggle('quietCues', tuning.calm)
  const intent = takeStart()
  const lobby = crewLobby({ app: el('app'), icon, start: intent })
  if (lobby) earlyBack = followBack(() => Number(!!el('inviteQR')?.open), closeInviteQR)
  closeTips = lobby ? () => {} : tipReader(el('tip'))
  start(interrupted?.view, intent, lobby).catch(e => failed(e, lobby))
}
function failed(e, lobby) {
  // The separate town download can still be pending. Leave Retry visible.
  startupFailed = true
  opening?.stop()
  el('loading').classList.remove('overMap')
  // Logs it, and lets the published page report that the game did not start.
  ;(globalThis.reportError ?? console.error)(e)
  closeTips()
  if (lobby?.open) return lobby.failed(tr('Не удалось загрузить посёлок. Проверьте подключение и повторите попытку.',
    'The town couldn’t load. Check your connection and try again.'))
  el('loading').innerHTML = tr(
    '<b>Не удалось загрузить посёлок</b><span>Проверьте подключение к сети и повторите попытку.</span><button class="accent pill">Повторить</button>',
    '<b>Couldn’t load the landscape</b><span>Check your connection and try again.</span><button class="accent pill">Retry</button>',
  )
  $('#loading button').onclick = () => location.reload()
}
watchStoryRemoval(s, discardStory)
if (showTitle(window)) {
  const menu = mainMenu({ app: el('app'), icon, language: pageLanguage, settings: settingsPage, multiplayer: !local.length, begin, discard: discardStory })
  earlyBack = followBack(() => menu.depth - 1 + Number(modal.open), () => modal.open ? modal.close() : menu.back())
} else begin()
