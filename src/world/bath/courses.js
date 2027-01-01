// One eastbound run. Points are surveyed in bathplan.js coordinates. Each row gives the two
// door centres, the obstacle rhythm and the bends [x,z,height above deck] between the doors.
import { obstacles } from './obstacles.js'
import { ROOMS } from './bathplan.js'

export const INTERVAL = 9, SCALE = 2, PASSAGE = 6, HALF_WIDTH = .95, HEAD = 2.65
// | balance beam, ~ moving float, ! sinking float, ^ spring, . steady float.
// The two sauna doors over benches need a higher landing.
const lines = [
  ['gron', null,-54,'.....', [[55,-54],[73,-54]]],
  ['kanal',-87,-87,'...|...|', [[-3,-87],[12,-87],[19,-88],[33,-86.5],[47,-87]]],
  ['vinter',-79,-80,'..~..', [[-44,-79],[-37,-79],[-33,-81],[-25,-78],[-21,-76],[-13,-80]]],
  ['aula',11,5,'..|...', [[-3,11],[8,10],[14,6],[21,8],[29,5],[39,5]]],
  ['gang',25.6,25.6,'.||..', [[-46,25.6],[-35,25.6],[-28,26],[-18,25.4],[-9,25.6]]],
  ['fot',-23,4,'|.|.', [[-98.7,-23],[-98.7,1],[-97,4]]],
  ['neon',3,5,'.~..~', [[16,3],[20,5],[18,10],[21,15],[19,19],[23,18],[23,7],[25,5]]],
  ['rosa',25.8,25.8,'.!.', [[18.8,25.8],[20,25],[21.3,25.8]]],
  ['vita',4,17,'...|', [[-2,4],[-2,11,.95],[4,13,1.35],[7,17,.75]]],
  ['blakalla',7,17,'~~...', [[-24,7],[-18,11],[-21,16],[-16,18],[-11,17]]],
  ['grotta',9,12,'!!..', [[-46,9],[-43,7],[-40,9],[-42,14],[-37,15],[-34,12]]],
  ['dOmk',21.9,21.9,'..~..', [[-22,21.9],[-19,20],[-18,14],[-16,15],[-14,20],[-12,21.9]]],
  ['dDusch',2.4,9.6,'.|.!!', [[-19,2.4],[-14,2.4],[-14,9.6],[-10,9.6]]],
  ['dBastu',8.4,8.4,'..|..', [[-26.3,8.4,.95],[-26,7.15,.84],[-23.2,7.15,.84],[-23,8.4,.8]]],
  ['dAnga',2,3,'.!.', [[-25.8,2,.85],[-23.3,2],[-22.7,3]]],
  ['dom',-45,-45,'.~..!.|', [[-78,-45],[-75,-49],[-68,-53],[-62,-48],[-64,-42],[-69,-39],[-72,-43],[-68,-46],[-61,-45]]],
  ['spiral',-29,-29,'.||.~~.!!', [[55,-29],[56,-33],[63,-37],[70,-33],[69,-28],[66,-23],[62,-21],[58,-24],[59,-27],[62,-24],[69,-25],[72,-29]]],
  ['lykta',-25,-36,'|!.|...', [[57,-25],[57,-33],[58,-36],[68,-36]]],
  ['trapp',-67,-67,'.^...', [[-83,-67],[-77,-71],[-71,-74],[-64,-73],[-63,-69],[-57,-67]]],
  ['lutande',7,9,'.|~..', [[-84,7],[-77,11],[-73,10],[-70,7],[-66,7],[-60,12],[-57,9]]],
  ['kolonnad',-7,-15,'|.~..', [[-81,-7],[-77,-14],[-76,-18],[-73,-17],[-69,-18],[-66,-16],[-65,-12],[-62,-10],[-60,-14],[-57,-15]]],
  ['labyrint',-47.5,-47.5,'.|...', [[-119.1,-47.5],[-107.5,-47.5],[-107.5,-41.7],[-95.9,-41.7],[-95.9,-47.5],[-90.1,-47.5]]],
  ['hOmk',21.9,21.9,'.|!.', [[-46,21.9],[-43,19.5],[-43,15.2],[-41,14.4],[-39,15.8],[-39,19],[-37,21.9]]],
  ['hDusch',9.6,2.4,'.!~..', [[-47,9.6],[-42,9.6],[-42,4.7],[-41,2.4],[-36,2.4]]],
  ['hBastu',8.4,8.4,'!!!.', [[-33.5,8.4,.8],[-33.4,7.15,.84],[-30.2,7.15,.84],[-30.2,8.4,.95]]],
  ['hAnga',3,2,'|!.', [[-33.6,3],[-33,2],[-30.6,2,.76]]],
  ['is',7,6,'.^~.!~.', [[34,7],[37,13],[42,18],[39,20],[36,18],[42,12],[47,6]]],
  ['skymning',-29,-27,'!^.~|.', [[81,-29],[85,-31],[88,-28],[95,-27],[99,-26],[103,-24],[106,-27]]],
  ['djungel',-88.4,-87.6,'..!.|.~!.', [[-116,-88.4],[-110,-80],[-110,-72],[-104,-76],[-107,-83],[-104,-86],[-97,-84],[-96,-80],[-99,-74],[-94,-76],[-91,-87.6]]],
  ['manet',-8,1,'.^!.|~..', [[61,-8],[69,-8],[76,-7],[79,-4],[75,3],[67,3],[62,9],[69,10],[79,7],[84,1]]],
  ['strom',-51,-46,'.~~|.!!..', [[87,-51],[88,-55],[92,-57],[104,-56],[106,-52],[102,-46],[94,-46],[87,-48],[89,-44],[104,-44]]],
  ['aero',-75,-78,'.^~.!..', [[61,-75],[64,-78],[65,-82],[71,-87],[79,-84],[81,-80],[78,-77],[71,-74],[64,-71],[68,-68],[78,-72],[84,-78]]],
  ['hall',-45,null,'.|!~..^.~.!!|...', [[-45,-45],[-39,-38],[-30,-33],[-24,-39],[-25,-51],[-15,-54],[-2,-54],[10,-53],[22,-48],[33,-52],[41,-50],[43,-46],[36,-42],[28,-40],[14,-42],[6,-42]]],
]

// Only the room meshes and their baked light stay in local coordinates. Physics, the clock
// and all landings share a single expanded coordinate system across the whole hall.
export const sections = [], track = []
let east = 0, centre = 0, checkpoint = 0
for (const [room, entry, exit, pattern, bends] of lines) {
  const { box: [west, end], y } = ROOMS[room], index = sections.length
  const dx = east - west, dz = centre - (entry ?? bends[0][1])
  const section = { room, index, entry, exit, dx, dz, y, height: ROOMS[room].h * SCALE, first: track.length }
  sections.push(section)
  const points = [...bends]
  if (entry !== null) points.unshift([west, entry, room === 'dBastu' ? 1.04 : .75])
  if (exit !== null) points.push([end, exit, room === 'hBastu' ? 1.04 : .75])
  let n = 0
  function pad(x, z, h, kind) {
    if (!track.length) kind = 'start'
    else if (track.length - checkpoint >= INTERVAL) { kind = '+'; checkpoint = track.length }
    track.push({ x: (x + dx) * SCALE, z: (z + dz) * SCALE, y: h * SCALE, kind, section })
  }
  for (let i = 0; i < points.length; i++) {
    const [x, z, h = .48] = points[i]
    if (!i) { pad(x, z, h, '.'); continue }
    const [a, b, k = .48] = points[i - 1], distance = Math.hypot(x - a, z - b)
    const steps = Math.max(1, Math.round(distance / 1.94))
    for (let j = 1; j <= steps; j++) {
      const t = j / steps
      let kind = i === points.length - 1 ? '.' : pattern[n++ % pattern.length]
      // Leave a double gap on a straight for each springboard.
      if (kind === '^' && j + 2 > steps) kind = '.'
      pad(a + (x - a) * t, b + (z - b) * t, k + (h - k) * t, kind)
      if (track.at(-1).kind === '^') j++
    }
  }
  if (exit !== null) {
    for (let j = 1; j <= 2; j++) pad(end + j * PASSAGE / 3, exit, .75, '.')
    east = end + dx + PASSAGE
    centre = exit + dz
  }
  section.end = track.length
}
track.at(-1).kind = 'finish'
for (const section of sections) obstacles(track, section)
for (const [i, p] of track.entries()) {
  const q = track[i + 1] ?? p, prev = track[i - 1] ?? p
  p.yaw = q === p ? prev.yaw : Math.atan2(p.x - q.x, p.z - q.z)
  const distance = Math.hypot(p.x - q.x, p.z - q.z)
  const size = Math.min(2.35, Math.max(1.35, Math.min(distance || 4, Math.hypot(p.x - prev.x, p.z - prev.z) || 4) * .63))
  const big = ['start', 'finish', '+'].includes(p.kind)
  p.w = size * (p.kind === '|' ? .54 : big ? 1.2 : 1)
  p.d = size * (p.kind === '|' ? 1.32 : big ? 1.2 : 1)
  p.distance = distance
}

// A shared cross section keeps the flume watertight through a bend. Interpolate the
// side vectors, so opposite edges meet in the same place in the model and on foot.
for (const [i, p] of track.entries()) {
  if (p.move !== 'surf' && track[i-1]?.move !== 'surf') continue
  const prev = track[i-1]
  const a = prev.move === 'surf' ? prev.yaw : p.yaw, b = p.move === 'surf' ? p.yaw : a
  const k = 1 / Math.max(1, 1 + Math.cos(a - b))
  p.bankX = (Math.cos(a) + Math.cos(b)) * k
  p.bankZ = -(Math.sin(a) + Math.sin(b)) * k
  p.banked = prev.move === 'surf' && p.move === 'surf' && p.kind !== '+'
}
