// Named cuts drive the shared inspector, captions, preview and distribution render.
export function film(number, localSong, duration, cuts, beats) {
  const starts = Object.values(cuts)
  return {
    duration,
    fps: 30,
    size: [1920, 1080],
    localSong,
    ship: 'public/story/arkivet-' + number + '.mp4',
    shots: Object.fromEntries(Object.entries(cuts).map(([name, start], i) => [name, [start, starts[i + 1] ?? duration]])),
    beats,
  }
}

// Give the review sheets a sample at least every four seconds, even on long holds.
export function sequence(number, song, duration, cuts) {
  const marks = Object.values(cuts)
  return film(
    number,
    song,
    duration,
    cuts,
    Object.entries(cuts).flatMap(([name, a], i) => {
      const span = (marks[i + 1] ?? duration) - a
      return Array.from({ length: Math.ceil(span / 4) }, (_, j) => [a + (span * (j + 0.53)) / Math.ceil(span / 4), name])
    }),
  )
}
