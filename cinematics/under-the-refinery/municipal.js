// The town clerk's office and the papers on the blotter in career.js.
import * as T from 'three'
import { box, cyl, bar, group, steel, white, dark } from '../arkivet-lib/model.js'
import { sign, rng } from '../arkivet-lib/fabrication.js'
import { hoop, slab, turn, walnut, finish, drum, tube, oval, surfaceMat, fit } from '../trailer/art/workshop.js'

const brass = finish(0xd19c52, .31, .62), leather = 0x223631, ink = 0x11151c
const wood = 0x573523

export function officeFurniture(room) {
  const rand = rng(153)
  slab(room, walnut, 0, .7, .97, 3.5, .17, 1.3, .019)
  slab(room, surfaceMat(leather, 'linen', .52, .59, .002), 0, .792, .91, .758, .012, .49, .006)
  for (const z of [.682, 1.139]) box(room, 0xbe955f, 0, .7986, z, .72, .0005, .001)
  for (const x of [-.36, .36]) box(room, 0xbe955f, x, .7986, .911, .001, .0005, .458)
  for (const y of [.835, .986]) box(room, 0xb18448, 0, y, 1.393, .63, .009, .018)
  slab(room, walnut, 0, .89, 1.379, .626, .208, .038, .01)
  slab(room, brass, 0, .792, 1.38, .68, .014, .118, .006)
  // Index files on the left. Each spine has a tab and a finger hole.
  for (const side of [-1, 1]) {
    const shelf = group(room, 1.37 * side, 0, -.99)
    box(shelf, 0x251916, 0, 1.3, -.22, 1.31, 2.6, .07)
    for (const x of [-.63, .63]) box(shelf, wood, x, 1.3, 0, .068, 2.61, .45)
    for (let j = 0; j < 5; j++) {
      const y = .4 + j * .44
      box(shelf, wood, 0, y, 0, 1.29, .049, .46)
      box(shelf, 0xa57944, 0, y, .233, 1.22, .008, .015)
      for (let i = 0; i < 13; i++) {
        const x = -.542 + i * .09
        const h = rand.range(.326, .37)
        box(shelf, rand.pick([0x42545b, 0x5d3633, 0x4e4b38, 0x29443a]), x, y + .026 + h / 2, .034, .084, h, .314)
        box(shelf, 0xd7c9a6, x, y + .267, .194, .061, .104, .006)
        cyl(shelf, ink, x, y + .105, .194, .016, .009).rotation.x = Math.PI / 2
      }
    }
  }
  // Sunburst clock on the panelling.
  drum(room, brass, 0, 2.139, -1.244, .239, .105, 'z')
  drum(room, 0xe7d9b2, 0, 2.139, -1.187, .215, .015, 'z')
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    box(room, ink, .18 * Math.sin(a), 2.139 + .18 * Math.cos(a), -1.172, .009, .033, .007).rotation.z = -a
  }
  for (const [x, y] of [[-.105, .072], [.135, .068]]) bar(room, ink, [0, 2.139, -1.162], [x, 2.139 + y, -1.162], .007)
  for (let i = 0; i < 6; i++) {
    const pile = group(room, -.91 + rand.range(-.025, .025), .789 + i * .034, 1.01)
    pile.rotation.y = rand.range(-.19, .19)
    box(pile, i % 2 ? dark : 0x985e39, 0, .016, 0, .335, .031, .25)
    box(pile, white, .008, .016, 0, .33, .022, .256)
  }
  // Banker's lamp and brass pull-chain.
  const lamp = group(room, .68, .786, .75)
  turn(lamp, brass, 0, 0, 0, [[0, 0], [.143, .008], [.135, .035], [.055, .052], [.016, .098], [.013, .42]])
  tube(lamp, brass, .01, [-.184, .49, 0], [-.167, .38, 0], [0, .35, 0], [.167, .38, 0], [.184, .49, 0])
  slab(lamp, finish(0x126146, .24, .12, { emissive: 0x064532 }), 0, .516, 0, .36, .138, .188, .057)
  slab(lamp, finish(white, .31, 0, { emissive: 0xffc167, emissiveIntensity: 2 }), 0, .449, 0, .315, .016, .146, .008)
  cyl(lamp, 0xd7ac68, .146, .351, .045, .002, .2)
  oval(lamp, brass, .146, .245, .045, .009, .015, .009)
  const glow = new T.PointLight(0xffc471, .53, 2.65, 1.65)
  glow.position.set(.56, 1.16, .786)
  room.add(glow)
  const edge = new T.PointLight(0xffba57, 2.4, 4)
  edge.position.set(-.54, 1.99, -.46)
  room.add(edge)
  cyl(room, steel, .448, .875, .57, .057, .18)
  for (let i = 0; i < 8; i++) {
    const x = .448 + rand.range(-.035, .035)
    cyl(room, rand.pick([0xcc9a41, ink, 0x64371d]), x, .962, .57, .007, .178).rotation.z = (.448 - x) * 7
  }
  for (const x of [-.308, .308]) {
    const pen = group(room, x, .808, .9)
    pen.rotation.y = -.08
    cyl(pen, x < 0 ? 0x274445 : 0x89251b, 0, 0, 0, .007, .145).rotation.x = Math.PI / 2
    for (const z of [-.066, -.031, .067]) cyl(pen, 0xd2a153, 0, 0, z, .0076, .005).rotation.x = Math.PI / 2
  }
}

export function rotary(phone, receiver) {
  const bakelite = finish(ink, .24, .16)
  slab(phone, bakelite, 0, .046, 0, .281, .123, .218, .024)
  drum(phone, brass, 0, .107, .042, .058, .009)
  drum(phone, ink, 0, .113, .042, .032, .007)
  drum(phone, white, 0, .117, .042, .024, .002)
  for (let i = 0; i < 10; i++) {
    const a = i * .56
    cyl(phone, ink, .045 * Math.cos(a), .112, .042 + .045 * Math.sin(a), .0084, .005)
  }
  tube(receiver, bakelite, .026, [-.122, -.024, 0], [-.099, .004, 0], [0, .012, 0], [.099, .004, 0], [.122, -.024, 0])
  for (const side of [-1, 1]) {
    drum(receiver, bakelite, .122 * side, -.03, 0, .045, .049)
    hoop(receiver, brass, .122 * side, -.049, 0, .045, .003, 'y')
    box(phone, ink, .087 * side, .129, -.047, .024, .055, .082)
  }
  // Fit the hanging cord to the moving receiver on each seek.
  const cord = new T.Mesh(new T.CylinderGeometry(.006, .006, 1, 10), bakelite)
  const plug = new T.Vector3(-.133, .075, -.045), jack = new T.Vector3()
  phone.add(cord)
  tube(phone, bakelite, .006, [-.13, .075, -.045], [-.183, .016, -.036], [-.174, -.006, .086], [-.26, -.006, .12])
  return () => {
    jack.set(-.138, 0, 0).applyEuler(receiver.rotation).add(receiver.position)
    fit(cord, jack, plug)
  }
}

export function paperwork(c, key, title, detail) {
  const news = key === 'paper', rand = rng(1849)
  c.fillStyle = news ? '#e2ddcd' : '#f1e7c9'
  c.fillRect(0, 0, 1024, 640)
  c.fillStyle = '#79513514'
  for (let i = 0; i < 15500; i++) c.fillRect(rand() * 1024, rand() * 640, rand() * 3, 1)
  c.fillStyle = '#222231'
  c.textAlign = 'center'
  c.font = news ? 'bold italic 103px Georgia, serif' : 'bold 76px Georgia, serif'
  c.fillText(title, 512, 122)
  c.fillRect(49, 144, 926, 6)
  c.fillRect(49, 156, 926, 2)
  c.font = key === 'rival' ? 'bold 62px Georgia, serif' : 'bold 51px Georgia, serif'
  const firm = news ? 'Hårt arbete bakom framgången' : key === 'rival' ? 'Östra Nylands Hallbyggen Ab' : ''
  c.fillText(detail, 512, firm ? 234 : 258, 925)
  c.font = 'italic 43px Georgia, serif'
  c.fillText(firm, 512, 296)
  c.font = '600 19px Rubik'
  c.fillText(news ? 'EKONOMI' : 'BORGÅ', 112, 108)
  c.fillText(news ? 'SIDA  7' : '§  104', 913, 108)
  c.fillRect(49, 328, 926, 2)
  c.fillStyle = '#282430bb'
  // Vary the column measure, indents and paragraph breaks.
  for (let j = 0; j < (news ? 4 : 3); j++) {
    const w = news ? 234 : 312
    for (let i = 0; i < 19; i++) {
      let x = 56 + j * w + (i % 7 ? 0 : 21)
      const end = 56 + j * w + (w - 24) * (i % 7 === 6 ? .57 : 1)
      while (x < end) {
        const n = rand.range(11, 48)
        c.fillRect(x, 355 + 13 * i, Math.min(end - x, n), 4.5)
        x += n + 4
      }
    }
  }
  if (!news) {
    c.strokeStyle = '#243c6077'
    for (const r of [62, 69]) {
      c.beginPath()
      c.arc(197, 465, r, 0, Math.PI * 2)
      c.lineWidth = r === 62 ? 2 : 5
      c.stroke()
    }
    c.fillStyle = c.strokeStyle
    c.font = 'bold 26px Georgia, serif'
    c.fillText('BORGÅ', 197, 474)
  }
}

export function award(hall, trophy) {
  for (const y of [2.26, 3.89]) box(hall, 0xb58036, 0, y, -1.7, 6.29, .052, .083)
  for (const side of [-1, 1]) {
    const x = side * 3.21
    box(hall, 0xaf7730, x, 3.09, -1.68, .128, 1.75, .126)
    for (let i = 0; i < 8; i++) {
      oval(hall, 0xe1b15d, x, 2.33 + i * .213, -1.58, .049)
    }
    for (let i = 0; i < 6; i++) {
      const y = .71 + .222 * i
      const u = side * (2.49 - .147 * i)
      drum(hall, brass, u, y / 2, -.81, .026, y)
      oval(hall, finish(white, .8, 0, { emissive: 0xffb35f, emissiveIntensity: 2.4 }), u, y, -.81, .065)
      hoop(hall, brass, u, y, -.81, .115, .01)
    }
    const back = new T.PointLight(0xff9629, 3.1, 4.75)
    back.position.set(side * 1.73, 1.16, -1.27)
    hall.add(back)
  }
  trophyCup(trophy)
  for (let j = -6; j <= 6; j++) box(hall, 0x7d4631, j * .067, .53, .833, .039, .981, .034)
  hoop(hall, brass, 0, .705, .873, .173, .014)
  sign(hall, 'BORGÅ', 0, .7, .883, .318, .094, 0, null, '#ffe18a')
}

export function trophyCup(trophy) {
  for (const side of [-1, 1]) tube(trophy, brass, .013, [side * .114, .31, 0], [side * .211, .35, 0], [side * .202, .223, 0], [side * .067, .163, 0])
  turn(trophy, brass, 0, 0, 0, [[0, -.113], [.103, -.108], [.103, -.078], [.039, -.057], [.026, .112],
    [.092, .183], [.127, .265], [.135, .34], [.149, .354], [.14, .367], [.118, .35], [.09, .25], [0, .18]])
  hoop(trophy, brass, 0, .329, 0, .134, .004, 'y')
}
