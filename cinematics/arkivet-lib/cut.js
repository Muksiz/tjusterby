// What a film.js needs from its named cuts, for the shared inspector, captions, preview and distribution render.
// name: of its file in public/films/. The review sheets get a sample at least every four seconds, even on long holds.
export function sequence(name, localSong, duration, cuts) {
  const starts = Object.values(cuts), all = Object.entries(cuts), end = i => starts[i + 1] ?? duration
  return {
    duration,
    fps: 30,
    size: [1920, 1080],
    localSong,
    ship: 'public/films/' + name + '.mp4',
    shots: Object.fromEntries(all.map(([shot, start], i) => [shot, [start, end(i)]])),
    beats: all.flatMap(([shot, a], i) => {
      const span = end(i) - a, n = Math.ceil(span / 4)
      return Array.from({ length: n }, (_, j) => [a + (span * (j + 0.53)) / n, shot])
    }),
  }
}
