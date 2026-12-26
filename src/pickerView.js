import * as T from 'three'
import { tr, english } from './language.js'
import { groups } from './powerHousePlan.js'
import { mushrooms } from './mushroomPlan.js'
import { pickerModel } from './pickerModel.js'
import { strandKind } from './strandTools.js'
import { stash } from './pickerPlan.js'

const red = '#af3922', ink = '#243b3a', paper = '#ffedbd'
const { PI, sin, cos } = Math
// The field instrument has a replaceable paper slip and three banks of lamps.
export function exchangeFace(g, season, item, counts, seated = false) {
  g.fillStyle = '#284d45'
  g.fillRect(0, 0, 900, 600)
  const label = (word, x, y, font, color, width) => {
    g.fillStyle = color
    g.font = font
    g.textAlign = 'center'
    g.fillText(word, x, y, width)
  }
  function disc(x, y, r, color) {
    g.beginPath()
    g.arc(x, y, r, 0, 2 * PI)
    g.fillStyle = color
    g.fill()
  }
  label(tr('ГРИБНАЯ АТС   •   СТЕПАН ФОМИЧ', 'MUSHROOM EXCHANGE   •   STEPAN FOMICH'), 450, 71, 'bold 47px sans-serif', paper, 786)
  g.fillStyle = paper
  g.fillRect(27, 101, 846, 336)
  for (let i = 0; i < 9; i++) {
    g.fillStyle = '#40727730'
    g.fillRect(27, 126 + i * 35, 846, 2)
  }
  // Spore print with the finger holes of a rotary dial.
  disc(184, 268, 130, red)
  disc(184, 268, 113, paper)
  for (let i = 0; i < 90; i++) {
    const a = i * PI / 45
    g.beginPath()
    g.moveTo(184 + 33 * sin(a), 268 - 33 * cos(a))
    g.lineTo(184 + 109 * sin(a), 268 - 109 * cos(a))
    g.lineWidth = 2
    g.strokeStyle = ink
    g.stroke()
  }
  for (let i = 0; i < 10; i++) {
    const a = (i + 1) * .535, x = 184 + 79 * sin(a), y = 268 - 79 * cos(a)
    disc(x, y, 20, ink)
    disc(x, y, 15, paper)
  }
  disc(184, 268, 39, ink)
  disc(184, 268, 32, '#d9ad65')
  const kind = strandKind(item)
  if (kind) {
    disc(184, 268, 29, kind === 'hook' ? '#7096a1' : '#b05b42')
    disc(184, 268, 20, ink)
    g.fillStyle = paper
    if (seated) g.fillRect(172, 265, 24, 6)
    else g.fillRect(181, 256, 6, 24)
  }
  g.fillStyle = red
  g.fillRect(336, 102, 3, 334)
  const winter = season === 3, specimen = mushrooms[item]
  const crop = season === 1 || season === 2
  const reply = kind && (seated
    ? [tr('Гриб сидячий', 'Sitting bolete'), tr('Не шевелитесь.', 'Hold still.'), tr('У вас ножка растёт.', 'You’re growing a stem.')]
    : kind === 'hook'
      ? [tr('Сморчок обратный', 'Backwards morel'), tr('Видите синее кольцо?', 'See the blue ring?'), tr('Это он вас соберёт.', 'It picks you.')]
      : [tr('Дождевик парный', 'Paired puffball'), tr('Две красные шляпки.', 'Two red caps.'), tr('Дёрнете одну — встанут обе.', 'Pull one. Both stand up.')])
  const words = reply ? reply.slice(1) : !item
    ? crop ? [tr('Покажите гриб.', 'Show me a mushroom.'), tr('Шляпкой к уху.', 'Cap to your ear.')]
      : [tr('Грибы не отвечают.', 'No answer from the ceps.'), tr('Покажите прибор.', 'Show me your device.')]
    : winter ? [tr('Слышите?', 'Hear that?'), tr('Подо льдом звонят.', 'Ringing under the ice.')]
      : [tr('Медь в ивняке.', 'Copper in the willows.'), tr('Опять подслушивают.', 'Someone’s listening in.')]
  const name = reply ? reply[0] : specimen ? specimen.name[english ? 2 : 0] : item ? tr('гриб железный', 'iron bolete') : tr('приём с 7:20', 'office hours from 7:20')
  label(name.toUpperCase(), 605, 183, 'bold 40px monospace', red, 470)
  for (let i = 0; i < 2; i++) label(words[i], 605, 273 + i * 78, 'italic bold 50px Georgia, serif', ink, 477)
  for (let bank = 0; bank < 3; bank++) {
    const n = [4, 4, 6][bank]
    for (let i = 0; i < n; i++) {
      const x = 165 + bank * 275 + (i - (n - 1) / 2) * 43
      disc(x, 519, 20, '#132e28')
      disc(x, 518, 15, i < counts[bank] ? '#ffb240' : '#5b6853')
      disc(x - 4, 513, 6, i < counts[bank] ? '#fffdda' : '#81907d')
    }
  }
  for (const x of [28, 872]) for (const y of [31, 569]) {
    disc(x, y, 12, '#c59e67')
    g.fillStyle = ink
    g.fillRect(x - 8, y - 2, 16, 4)
  }
}

const fieldNotes = [
  [['Пень сняли с учёта.', 'Номер за ним оставлю.', 'Вдруг перезвонит.'], ['They struck the stump off the list.', 'I’ll hold its number for it.', 'It might call back.']],
  [['Снова насчитали шесть лисичек.', 'Записываю ещё раз.', 'Грибница одна. Телефонов шесть.'], ['They’ve counted six chanterelles again.', 'For the last time.', 'One mycelium. Six telephones.']],
  [['Опенку не звонить.', 'Трубку берёт вся родня.', 'До ужина не отделаться.'], ['Never ring a honey fungus.', 'The whole family picks up.', 'You’ll be there till supper.']],
  [['Просверлил две лунки.', 'В одну кашлянул.', 'Из другой пожелали здоровья.'], ['Drilled two holes in the ice.', 'Coughed into one.', 'The other said bless you.']],
]
export function fieldSlip(g, season, seated = false, recording = false) {
  g.fillStyle = paper
  g.fillRect(0, 0, 900, 600)
  g.fillStyle = '#476e8038'
  for (let i = 1; i < 11; i++) g.fillRect(0, i * 58, 900, 2)
  g.fillStyle = '#ae392275'
  g.fillRect(66, 0, 3, 600)
  g.font = 'bold 38px monospace'
  g.fillStyle = red
  g.fillText(tr('ВТ   /   ЖУРНАЛ ВЫЗОВОВ', 'TUE   /   CALL LOG'), 101, 105)
  g.fillStyle = ink
  g.font = 'italic 52px Georgia, serif'
  const note = recording ? [
    tr('Карьер «Ровное». Смена № 7.', 'Rovnoye quarry. Shift seven.'),
    tr('Из гранита вынули образец.', 'They took a sample of granite.'),
    tr('Мой почерк. Изнутри.', 'My handwriting. On the inside.'),
  ] : seated ? [
    tr('В 7:20 звонил стул.', 'A chair rang at 7:20.'),
    tr('Спрашивал вас по росту.', 'Asked for you by height.'),
    tr('Перезвонить на карьер «Ровное».', 'Call back at Rovnoye quarry.'),
  ] : fieldNotes[season][Number(english)]
  for (let i = 0; i < 3; i++) g.fillText(note[i], 96, 223 + 116 * i, 755)
  g.font = 'italic bold 52px Georgia, serif'
  g.fillText(tr('С. Ф.', 'S. F.'), 680, 559)
  g.fillStyle = red
  g.fillRect(95, 469, 292, 5)
}

export function pickerView(scene, ground, prepare) {
  let man, post, paint, mark, stamp
  function build() {
    man = pickerModel()
    const canvas = document.createElement('canvas')
    canvas.width = 900
    canvas.height = 600
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const slip = canvas.cloneNode()
    const back = new T.CanvasTexture(slip)
    back.colorSpace = T.SRGBColorSpace
    back.anisotropy = 4
    paint = (...args) => {
      fieldSlip(slip.getContext('2d'), args[0], args[3], args[4])
      back.needsUpdate = true
      exchangeFace(canvas.getContext('2d'), ...args)
      map.needsUpdate = true
    }
    const wood = new T.MeshLambertMaterial({ color: 0x835438 })
    const box = (w, h, d, material, y) => {
      const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), material)
      mesh.position.y = y
      return mesh
    }
    post = new T.Group()
    const face = new T.Mesh(new T.PlaneGeometry(.651, .434), new T.MeshLambertMaterial({ map }))
    const frame = box(.69, .473, .105, wood, 1.22)
    frame.rotation.x = -.28
    face.position.z = .053
    const page = new T.Mesh(new T.PlaneGeometry(.54, .36), new T.MeshLambertMaterial({ map: back }))
    page.rotation.set(0, PI, -.043)
    page.position.z = -.053
    frame.add(face, page)
    post.add(frame, box(.09, 1.32, .09, wood, .56))
    mark = new T.Group()
    mark.position.set(stash[0] + .4, ground(stash[0] + .4, stash[1]), stash[1])
    mark.add(box(.047, .58, .047, wood, .19), box(.05, .12, .05, new T.MeshLambertMaterial({ color: 0xe04e21 }), .416))
    for (const model of [man, post, mark]) {
      model.traverse(o => { if (o.material) prepare(o.material) })
      scene.add(model)
    }
  }
  return (s, pose) => {
    const visible = !!pose?.visible && s.mode === 'walk'
    if (!man && !visible) return
    if (!man) build()
    man.visible = post.visible = visible
    mark.visible = s.mode === 'walk' && Math.hypot(s.x - stash[0], s.z - stash[1]) < 36
    if (!visible) return
    const { at, item } = pose
    man.position.set(at.x, pose.y, at.z)
    man.rotation.y = pose.yaw
    man.userData.pose(pose.time, pose.interest, pose.point, !!item)
    post.position.set(at.board.x, ground(at.board.x, at.board.z), at.board.z)
    post.rotation.y = at.yaw
    const key = [s.season, s.timeOfDay, s.weather, item, s.foldOn, s.surveyOn, english].join()
    if (stamp !== key) {
      stamp = key
      paint(s.season, item, groups(s), s.foldOn, s.surveyOn)
    }
  }
}
