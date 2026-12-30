// The visitors, swimming challenges and sky outside Sista simmaren. Positions belong to lastswimmer.js.
import * as T from 'three/webgpu'
import { merge, part } from '../../world/kit.js'
import { workerHead } from '../people/worker.js'
import { gates, people, rings } from '../../story/lastswimmer.js'

function figure(role) {
  const builder = role === 'builder', cleaner = role === 'cleaner'
  const coat = builder ? 0x694736 : cleaner ? 0x207c92 : 0xe23328
  const parts = workerHead(0, { hat: builder ? 0xfffefa : false, hair: 0x43332a, glasses: !builder })
  function box(c, x, y, z, w, h, d, rz = 0) { parts.push(part(new T.BoxGeometry(w, h, d), c, { x, y, z, rz })) }
  parts.push(part(new T.CylinderGeometry(.224, .198, .62, 10), coat, { y: 1.1, sz: .65 }))
  box(0xe4aa88, 0, 1.43, 0, .13, .14, .12)
  box(0xffffff, 0, 1.25, .143, builder ? .11 : .32, .21, .018)
  if (builder) box(0xb62419, 0, 1.2, .157, .04, .29, .016)
  else if (cleaner) {
    box(0xe4ddbb, .35, .91, .15, .035, 1.8, .035)
    box(0x369395, .35, .045, .15, .48, .09, .17)
  } else {
    box(coat, 0, 1.25, .16, .15, .05, .01)
    box(coat, 0, 1.25, .16, .05, .15, .01)
  }
  for (const s of [-1, 1]) {
    box(builder ? coat : 0x193358, .1 * s, .45, 0, .17, .76, .2)
    box(0x171625, .1 * s, .06, .04, .18, .12, .29)
    box(coat, .26 * s, 1.12, 0, .125, .55, .15, .18 * s)
    box(0xe4aa88, .31 * s, .8, 0, .1, .14, .12)
  }
  return new T.Mesh(merge(parts), new T.MeshStandardMaterial({ vertexColors: true, emissive: 0x241815, color: new T.Color(1.65, 1.65, 1.65) }))
}

// One inside-out sphere, including the horizon below the windows. The blue arcs give way to a star field.
function orbit(scene) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048; canvas.height = 1024
  const g = canvas.getContext('2d')
  g.fillStyle = '#020519'; g.fillRect(0, 0, 2048, 1024)
  let seed = 7
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < 6900; i++) {
    const x = rnd() * 2048, y = rnd() * 1024, r = .38 + rnd() ** 8 * .92
    g.fillStyle = i % 3 ? '#c7e6ff' : '#ffe4ba'
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
  }
  for (const x of [256, 1280]) {
    const y = 754, r = 312
    const glow = g.createRadialGradient(x, y, r - 1, x, y, r + 47)
    glow.addColorStop(0, '#67bcff'); glow.addColorStop(.14, '#2673c999'); glow.addColorStop(1, '#11338800')
    g.fillStyle = glow; g.fillRect(x - 360, y - 360, 720, 720)
    const sea = g.createRadialGradient(x, y, 0, x, y, r)
    sea.addColorStop(0, '#060c24'); sea.addColorStop(.7, '#132e70'); sea.addColorStop(.94, '#147dcc'); sea.addColorStop(.99, '#75eaff'); sea.addColorStop(1, '#ffffff')
    g.fillStyle = sea; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
    g.save(); g.clip()
    for (let i = 0; i < 900; i++) {
      const a = rnd() * 6.28, d = rnd() * r
      g.beginPath(); g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, 4 + rnd() * 35, .6 + rnd() * 4, a + 1.5, 0, Math.PI * 2)
      g.fillStyle = '#bbecff28'; g.fill()
    }
    g.restore()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const sky = new T.Mesh(new T.SphereGeometry(1100, 48, 32), new T.MeshBasicMaterial({ map, side: T.BackSide, fog: false, toneMapped: false }))
  scene.add(sky)
  return sky
}

export function swimmers(scene, rooms, story) {
  const add = (room, obj, x, y, z) => { rooms[room].group.add(obj); obj.position.set(x, y, z); return obj }
  const guard = add('hall', figure('guard'), people.hall[0], 0, people.hall[1])
  const man = add('hall', figure('builder'), story.actor.x, -1.41, story.actor.z)
  const cleaner = add('kanal', figure('cleaner'), people.kanal[0], 0, people.kanal[1])
  const gold = new T.MeshBasicMaterial({ color: 0xffbb29 })
  const targets = rings.map(([x, z]) => add('gron', new T.Mesh(new T.TorusGeometry(.37, .065, 6, 24), gold), x, -.72, z))
  for (const [x, z] of gates) {
    const hoop = add('strom', new T.Mesh(new T.TorusGeometry(1.48, .09, 6, 28), gold), x, -.1, z)
    hoop.rotation.y = Math.PI / 2; targets.push(hoop)
  }
  const hat = new T.Mesh(new T.SphereGeometry(.26, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff }))
  hat.add(new T.Mesh(new T.CylinderGeometry(.33, .33, .04, 16), hat.material))
  add('vinter', hat, -30, -.1, -78)
  let sky
  return {
    update(me, room, clock) {
      const { phase, actor, mask } = story
      const space = phase === 2 || phase === 3
      if (space && !sky) sky = orbit(scene)
      if (sky) { sky.visible = space; sky.rotation.y = phase === 3 ? Math.PI / 2 : 0 }
      guard.visible = phase < 3
      man.visible = phase === 3
      man.position.set(actor.x, -1.41 - actor.sink * .55 + Math.sin(clock * 2) * .025, actor.z)
      const person = room === 'kanal' ? cleaner : room === 'hall' ? phase === 3 ? man : guard : null
      if (person) person.rotation.y = Math.atan2(me.x - person.position.x, me.z - person.position.z)
      for (let i = 0; i < targets.length; i++) targets[i].visible = !(mask & 1 << i)
      return space
    },
    dispose() { sky?.material.map.dispose() },
  }
}
