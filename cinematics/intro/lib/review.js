import { T, FLASH_AT, FPS, fade } from './timeline.js'

export const shots = {
  road: [T.shotA, T.shotB],
  interior: [T.shotB, T.shotC],
  departure: [T.shotC, T.lapse],
  lapse: [T.lapse, T.end],
  all: [0, T.end],
}

const beats = [
  [2, 'Dusk'], [6, 'Approach'], [T.shotB - 1 / FPS, 'Before cut'],
  [T.shotB, 'Cabin'], [T.phoneUp + 1.5, 'Game'], [T.appSwitch + .6, 'Playlist'],
  [T.tap, 'Play'], [T.floor + 1.3, 'Acceleration'], [T.phoneDown + .6, 'Clip'],
  [T.shotC - 1 / FPS, 'Before cut'], [T.shotC, 'Departure'], [FLASH_AT, 'Flash'],
  [T.tilt + 2, 'Tilt'], [T.titleIn + 2, 'Studio'], [T.lapse, 'Time-lapse'],
  [T.titleOut - 1, 'Trails'], [T.studioIn + 2, 'Title'], [T.end - 1.5, 'Fade'],
]

export function reviewPlan(mode, subject, opts) {
  const model = mode === 'inspect-model'
  const video = mode === 'preview-film' || mode === 'render-film'
  const width = Number(opts.width ?? (mode === 'render-film' ? 1920 : video ? 640 : 384))
  if (!Number.isInteger(width / 32) || width < 256 || width > (video ? 3840 : 960))
    throw Error('Use a width divisible by 32 between 256 and ' + (video ? 3840 : 960))
  const size = { width, height: width * 9 / 16 }
  if (model) {
    if (!['car', 'driver'].includes(subject)) throw Error('Choose car or driver')
    const t = Number(opts.time ?? T.tap)
    if (!(t >= 0 && t < T.end)) throw Error('Time outside film')
    const frames = ['Front', 'Front right', 'Right', 'Rear', 'Left', 'Above'].map(label => ({ t, label }))
    return { ...size, name: subject, model: subject, rig: !!opts.rig, frames }
  }
  const shot = subject ?? 'all'
  if (!Object.hasOwn(shots, shot)) throw Error('Choose ' + Object.keys(shots).join(', '))
  const [start, end] = shots[shot]
  if (video) {
    const fps = Number(opts.fps ?? (mode === 'render-film' ? FPS : 12))
    if (!Number.isInteger(fps) || fps < 1 || fps > 120) throw Error('Use 1–120 fps')
    const from = Math.ceil(start * fps), to = Math.ceil(end * fps)
    return { ...size, name: mode === 'render-film' ? 'intro' : 'preview-' + shot, fps, from, to }
  }
  if (mode === 'storyboard') return { ...size, name: mode, frames: beats.map(([t, label]) => ({ t, label })) }
  const step = Number(opts.every ?? 1)
  if (!(step >= .01 && Number.isFinite(step)) || (end - start) / step > 300)
    throw Error('Use --every of at least 0.01 seconds and at most 300 samples')
  const frames = []
  for (let i = 0; i < 300; i++) {
    const t = +(start + i * step).toFixed(6)
    if (t >= end) break
    frames.push({ t, label: shot })
  }
  return { ...size, name: shot, frames }
}

// Compare the image inside the letterbox. These are review hints, never pass/fail gates.
export function assess(pixels, previous, t) {
  let total = 0, change = 0
  for (let i = 0; i < pixels.length; i += 4) {
    total += .2126 * pixels[i] + .7152 * pixels[i + 1] + .0722 * pixels[i + 2]
    if (previous) for (let c = i; c < i + 3; c++) change += Math.abs(pixels[c] - previous[c])
  }
  const count = pixels.length / 4
  const brightness = +(total / count).toFixed(2)
  const delta = previous ? +(change / (3 * count)).toFixed(2) : null
  const flags = []
  if (brightness < 4 && fade(t) > .5) flags.push('dark')
  if (brightness > 250) flags.push('bright')
  if (delta !== null && delta < .5 && fade(t) > .5) flags.push('static')
  return { brightness, delta, flags }
}

// Limit the audio input alone. FFmpeg's -shortest can discard the last video frames on stream copy.
export function audioInput(path, from, frames, fps) {
  return ['-ss', String(from / fps), '-t', String(frames / fps), '-i', path]
}
