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
