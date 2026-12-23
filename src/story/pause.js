// The computer and the pause menu share one map, including its camera and explored regions.
export function createPause(dialog, { pc, resume, escaping, settings, change, reload, reset }) {
  const $ = s => dialog.querySelector(s), buttons = [...dialog.querySelectorAll('nav button')]
  const map = $('#pauseMap'), volume = $('#volume')
  let panel = null
  function confirm(on) {
    $('#resetStory').hidden = on
    $('#confirmReset').hidden = !on
    if (on) $('#cancelReset').focus()
  }
  function select(button) {
    const next = $('#' + button.dataset.panel)
    if (next === panel) return
    if (panel === map) pc.pauseMap(null)
    if (panel) panel.hidden = true
    confirm(false)
    panel = next
    panel.hidden = false
    for (const b of buttons) b.setAttribute('aria-pressed', String(b === button))
    if (panel === map) pc.pauseMap(map)
  }
  for (const button of buttons) {
    button.onpointerenter = e => {
      if (e.pointerType === 'touch') return
      button.focus({ preventScroll: true })
      select(button)
    }
    button.onclick = () => select(button)
  }
  function back() {
    if (!$('#confirmReset').hidden) { confirm(false); $('#resetStory').focus() }
    else if (!escaping()) resume()
  }
  dialog.oncancel = e => { e.preventDefault(); back() }
  dialog.addEventListener('keydown', e => {
    e.stopPropagation()
    if (e.key === 'Escape') { e.preventDefault(); if (!e.repeat) back(); return }
    const i = buttons.indexOf(e.target)
    if (i < 0 || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    const next = buttons[(i + (e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1) + buttons.length) % buttons.length]
    next.focus()
    select(next)
  })
  function sync() {
    const { quality, renderer, master, restart } = settings()
    for (const radio of dialog.querySelectorAll('input[type=radio]')) radio.checked = radio.value === (radio.name === 'quality' ? quality : renderer)
    volume.value = master
    $('output').value = master + ' %'
    $('#restartNotice').hidden = !restart
  }
  function update(name, value) {
    $('#settingsError').textContent = change(name, value) ? '' : 'Inställningarna kunde inte sparas.'
    sync()
  }
  $('#options').onchange = e => { if (e.target.type === 'radio') update(e.target.name, e.target.value) }
  volume.oninput = () => update('master', volume.valueAsNumber)
  $('#reloadStory').onclick = reload
  $('#resetStory').onclick = () => confirm(true)
  $('#cancelReset').onclick = () => { confirm(false); $('#resetStory').focus() }
  $('#eraseStory').onclick = () => {
    try { reset() } catch { $('#settingsError').textContent = 'Spelet kunde inte återställas.' }
  }
  return {
    show() { sync(); dialog.showModal(); select(buttons[0]) },
    close() {
      if (panel === map) pc.pauseMap(null)
      panel.hidden = true
      panel = null
      dialog.close()
    },
  }
}
