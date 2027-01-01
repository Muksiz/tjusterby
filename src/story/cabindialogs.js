// The two things in the cabin on Emsalö one works with the hands (emsalo.js): an octave of the piano, and the cupboard's lock
// with four wheels. By mouse, touch or keys (the piano: A to K, or Tab and Enter; the lock: the arrows). Esc closes them, as the
// browser does any dialog.
import './cabindialogs.css'
import { BLACK_AFTER, CODE } from '../world/cabin/cabinclues.js'
import { strike, tryCode } from './emsalo.js'

const ROW = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK'], NOTES = ['C', 'D', 'E', 'F', 'G', 'A', 'H', 'höga C']

// dialog: index.html #puzzledlg; sound(name, n); solved(kind): the panel or the cupboard has come open, the dialog shut
export function createCabinDialogs(dialog, { sound, solved }) {
  let M = null, kind = null, n = 0, wheels = CODE.map(() => 0), over = 0
  // (so that the last tone, or the wheel, is taken in first)
  const done = () => { const was = kind; kind = null; over = setTimeout(() => { dialog.close(); solved(was) }, 650) }
  function play(key) {
    if (kind !== 'piano') return
    sound('piano', key)
    n = strike(M, n, key)
    if (M.panel) done()
  }
  function turn(i, by) {
    if (kind !== 'las') return
    wheels[i] = (wheels[i] + by + 10) % 10; sound('tick')
    dialog.querySelectorAll('output')[i].textContent = wheels[i]
    if (tryCode(M, wheels)) done()
  }
  dialog.addEventListener('click', e => {
    if (e.target === dialog) return dialog.close()
    const b = e.target.closest('button')
    if (!b) return
    if (b.dataset.key) { if (e.detail === 0) play(+b.dataset.key) } else turn(+b.dataset.wheel, +b.dataset.by)
  })
  // (a key sounds as it goes down, not as it is let go)
  dialog.addEventListener('pointerdown', e => { const b = e.target.closest('button[data-key]'); if (b) play(+b.dataset.key) })
  dialog.addEventListener('keydown', e => {
    e.stopPropagation()
    if (kind === 'piano') { const i = e.ctrlKey || e.metaKey || e.altKey ? -1 : ROW.indexOf(e.code); if (i >= 0 && !e.repeat) { const b = dialog.querySelector(`[data-key="${i}"]`); b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 140); play(i) } }
    if (kind !== 'las' || !e.key.startsWith('Arrow')) return
    e.preventDefault()
    const all = [...dialog.querySelectorAll('button')], i = +(document.activeElement?.dataset.wheel ?? 0), up = e.key === 'ArrowUp'
    if (up || e.key === 'ArrowDown') { all[i * 2 + +!up].focus(); turn(i, up ? 1 : -1) } else all[(i + (e.key === 'ArrowRight' ? 1 : CODE.length - 1)) % CODE.length * 2].focus()
  })
  dialog.addEventListener('close', () => { clearTimeout(over); kind = null })
  return {
    open(what, mission) {
      M = mission; kind = what; n = 0
      const key = (k, name, black) => `<button type="button" data-key="${k}" aria-label="${name}"${black ? ` class="sharp" style="--n:${Math.floor(k)}"` : ''}></button>`
      dialog.setAttribute('aria-label', what === 'piano' ? 'Pianot' : 'Kodlåset')
      dialog.innerHTML = `<div tabindex="-1" autofocus class="${what === 'piano' ? 'pianokeys' : 'wheels'}">${what === 'piano'
        ? NOTES.map((t, i) => key(i, t)).join('') + BLACK_AFTER.map(i => key(i + .5, `${NOTES[i]}iss`, true)).join('')
        : wheels.map((v, i) => `<span><button type="button" data-wheel="${i}" data-by="1" aria-label="Hjul ${i + 1} upp"></button><output>${v}</output><button type="button" data-wheel="${i}" data-by="-1" aria-label="Hjul ${i + 1} ner"></button></span>`).join('')}</div>`
      if (!dialog.open) dialog.showModal()
    },
  }
}
