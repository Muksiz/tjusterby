// Borgå's sights (sevärdheter): real buildings with models of their own (src/assets/buildings/sights.js) among the
// map's houses. Each stands as near its real address as the game's big houses and widened streets leave room for, its
// front (+z) to the street. w, d: its footprint. They are kept clear by townplan.js and named in the tips (main.js).
// No DOM, no three.js.
export const SIGHTS = [
  { id: 'kvarnbacken', name: 'Kvarnbackens vattentorn', tip: 'Från 1966. Borgås bästa utsikt, om man är vatten', x: 1762.7, z: 149.4, a: -.292, w: 12, d: 12 },
  { id: 'hammars', name: 'Hammars vattentorn', tip: 'I bruk sedan 1978. Fick nya stödbalkar 2014, så nu står det nog kvar', x: 1562.5, z: 792.6, a: 2.946, w: 12, d: 12 },
  { id: 'holm', name: 'Holmska huset', tip: 'Köpmansgård från 1700-talet vid Rådhustorget, numera museum', x: 1712.77, z: 208.17, a: -1.62, w: 10.8, d: 6.4 },
  { id: 'bibliotek', name: 'Borgå huvudbibliotek', tip: 'Lärk, glas och tystnad. Kommunens planer finns under skönlitteratur', x: 1819.8, z: 267.7, a: 1.479, w: 20, d: 12 },
  { id: 'sparre', name: 'Hotell Sparre', tip: 'Rött tegel under koppartak. Fullmäktige har stambord', x: 1763.4, z: 300.8, a: .418, w: 14, d: 11 },
  { id: 'runeberg', name: 'Runebergs hem', tip: 'Här bodde nationalskalden från 1852. Tårtan bakades av Fredrika', x: 1795.6, z: 377, a: -1.144, w: 14, d: 7 },
  { id: 'staty', name: 'J. L. Runebergs staty', tip: 'Skalden i brons, gjord av sonen Walter 1885', x: 1742.7, z: 335.2, a: 2.068, w: 5, d: 5 },
  { id: 'ortodox', name: 'Kristi förklarings kyrka', tip: 'Borgås ortodoxa kyrka, i tegel från 1989', x: 1614.6, z: 362.6, a: -2.581, w: 7.5, d: 16 },
  { id: 'konst', name: 'Konstfabriken', tip: 'Gammal fabrik i rött tegel. Tillverkar numera kultur', x: 1697.6, z: 373.6, a: -1.124, w: 22, d: 14 },
  // Kullo's restaurants (diners.js), w × d their lots. level: the height the lot and the ground round it are laid at (lotPads,
  // lotBeds), by its road's; plot: how far round it that ground is flat [x0, x1, z0, z1], in its own frame
  { id: 'ebin', name: 'Restaurang Ebin', tip: 'Pizza, kebab och oljebyte medan du väntar. Fråga vad som är i såsen', x: 487.7, z: 1063.3, a: 1.742, w: 18, d: 12.5, level: 2.4, plot: [-11, 10, -7.5, 7] },
  { id: 'gupitupa', name: 'Kullo Gupi-tupa', tip: 'Lunch vid E18 sedan urminnes tider. Ärtsoppan är från samma kastrull', x: 495.6, z: 1244.5, a: 1.72, w: 14, d: 13.8, level: 6.3, plot: [-17, 12, -9.5, 7.5] },
]
export const sightOf = id => SIGHTS.find(s => s.id === id)

// their ground as townplan.js siteList has it: squares over each one's circle, nothing grows or is built there
export const sightCells = () => SIGHTS.map(s => { const r = Math.hypot(s.w, s.d) / 2 * 1.42; return { x: s.x, z: s.z, w: r, d: r } })

// The ground of the sights on a lot of their own, flat and level round it as the game's other places have theirs: the
// circles level.js levelPads levels, covering its plot
export function lotPads() {
  const out = [], r = 4
  for (const s of SIGHTS) {
    if (!s.plot) continue
    const [x0, x1, z0, z1] = s.plot, nx = Math.ceil((x1 - x0 - 2 * r) / 4), nz = Math.ceil((z1 - z0 - 2 * r) / 4)
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const [x, z] = onLot(s, x0 + r + (x1 - x0 - 2 * r) * i / nx, z0 + r + (z1 - z0 - 2 * r) * j / nz)
      out.push({ x, z, r, key: s.id, h: s.level })
    }
  }
  return out
}
// and the lot itself as beds among the roads' (roadland.js groundOf's pads, as land.js sitePads), so a road's bank beside it
// neither covers it nor falls away under it. up: the roads' surface over their ground (ground.js ROAD_UP)
export function lotBeds(up) {
  const W = 3, out = []
  for (const s of SIGHTS) {
    if (!s.plot) continue
    const n = Math.ceil((s.d - W) / 2)
    for (let k = 0; k <= n; k++) {
      const z = -s.d / 2 + W / 2 + (s.d - W) * k / n, pt = x => { const p = onLot(s, x, z); return { 0: p[0], 1: p[1], y: s.level + up, w: W } }
      out.push({ line: [pt(-s.w / 2 + W / 2), pt(s.w / 2 - W / 2)], w: W, disc: true })
    }
  }
  return out
}
// a point of its own frame on the map (turned as three.js rotation.y)
const onLot = (s, x, z) => { const c = Math.cos(s.a), n = Math.sin(s.a); return [s.x + x * c + z * n, s.z - x * n + z * c] }
