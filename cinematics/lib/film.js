// Each direct child folder can supply a film. Never import another film's scene to plan a render.
export function filmName(name = 'intro') {
  if (typeof name !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(name)) throw Error('Invalid film folder')
  return name
}

export async function loadFilm(name) {
  const id = filmName(name)
  const { default: film } = await import(`../${id}/film.js`)
  const { duration, shots = {}, beats, fps = 30, letterbox = 0, models = [] } = film
  if (!(Number.isFinite(duration) && duration > 0 && Number.isInteger(fps) && fps > 0 && fps <= 120))
    throw Error('Invalid duration or fps for ' + id)
  if (!(letterbox >= 0 && letterbox < .5)) throw Error('Invalid letterbox')
  for (const [shot, [start, end]] of Object.entries(shots)) {
    if (shot === 'all' || !(start >= 0 && start < end && end <= duration)) throw Error('Invalid shot ' + shot)
  }
  if (!beats?.length || beats.some(([t]) => !(t >= 0 && t < duration))) throw Error('Invalid storyboard beats')
  return { ...film, id, fps, models, letterbox, shots: { ...shots, all: [0, duration] } }
}
