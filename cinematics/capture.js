// Shared headless entry point. Films only build a scene and draw a given instant.
const q = new URLSearchParams(location.search)
const fail = error => fetch('/__fail', { method: 'POST', body: String(error?.stack ?? error) })
addEventListener('error', e => fail(e.error ?? e.message))
addEventListener('unhandledrejection', e => fail(e.reason))

async function capture() {
  const film = q.get('film')
  const { init } = await import(/* @vite-ignore */ `./${film}/main.js`)
  const width = Number(q.get('w')), height = Number(q.get('h'))
  const plan = q.has('review') ? await fetch('/__plan').then(r => r.json()) : null
  const app = await init({ width, height, plan })
  if (app.renderer.domElement.width !== width || app.renderer.domElement.height !== height)
    throw Error('Set renderer pixel ratio to 1 and use the requested capture dimensions')
  if (plan) {
    const { default: config } = await import(/* @vite-ignore */ `./${film}/film.js`)
    const { sheets } = await import('./sheets.js')
    return sheets(app, plan, config)
  }
  if (app.audio && !q.has('noaudio')) {
    const song = await fetch('/__song').then(r => r.ok ? r.arrayBuffer() : null)
    await fetch('/__audio', { method: 'POST', body: await app.audio(song) })
  }
  const gl = app.renderer.getContext()
  const px = new Uint8Array(width * height * 4)
  async function frame(t, key) {
    await app.frame(t)
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, px)
    await fetch('/__frame?' + key, { method: 'POST', body: px })
  }
  if (q.has('stills')) {
    for (const t of q.get('stills').split(',').map(Number)) await frame(t, 't=' + t)
  } else {
    const fps = Number(q.get('fps')), to = Number(q.get('to'))
    for (let i = Number(q.get('from')); i < to; i++) await frame(i / fps, 'i=' + i)
  }
}

capture().then(() => fetch('/__done', { method: 'POST' })).catch(fail)
