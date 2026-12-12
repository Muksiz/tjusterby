// CLI for cinematic renders. Only expose switches that apply to the requested artifact.
import { parseArgs } from 'node:util'
import { join } from 'node:path'
import { loadFilm } from './lib/film.js'
import { reviewPlan } from './lib/review.js'

const [mode, ...args] = process.argv.slice(2)
const video = ['preview-film', 'render-film'].includes(mode)
const keys = ['film', 'width', 'out', 'chrome', 'gl', 'q']
if (video) keys.push('fps', 'song')
if (mode === 'inspect') keys.push('every')
if (mode === 'inspect-model') keys.push('time')
const { values, positionals } = parseArgs({
  args, allowPositionals: true, options: {
    ...Object.fromEntries(keys.map(k => [k, { type: 'string' }])),
    ...(mode === 'inspect-model' && { rig: { type: 'boolean' } }),
  },
})
if (positionals.length > (['storyboard', 'render-film'].includes(mode) ? 0 : 1)) throw Error('Unexpected argument')
const film = await loadFilm(values.film)
const plan = reviewPlan(film, mode, positionals[0], values)
const out = values.out ?? join(import.meta.dir, film.id, 'out', plan.name + (video ? '.mp4' : ''))
const render = [process.execPath, join(import.meta.dir, 'render.js'), '--film', film.id, '--w', plan.width, '--h', plan.height, '--out', out]
for (const k of ['chrome', 'gl', 'q', 'song']) if (values[k]) render.push('--' + k, values[k])
if (video) render.push('--fps', plan.fps, '--from', plan.from, '--to', plan.to)
else render.push('--review', JSON.stringify(plan))
const child = Bun.spawn(render.map(String), { stdout: 'inherit', stderr: 'inherit' })
process.exit(await child.exited)
