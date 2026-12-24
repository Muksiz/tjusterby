// The car's keys, shown the first time the player sits at its wheel out on the map (main.js tellCar), the game standing
// still behind it as behind the pause menu, whose look it has (story.css .askbox, .carbox). Closed with Kör, Enter or Esc.
// The keys themselves are read in world/index.js, world/keys.js and world/m5drive.js driveKey.
import { CAR } from './cars.js'

// kind: the car (cars.js CARS), which decides its name and what its stability control is called
export function carKeys(kind = CAR) {
  const supra = kind === 'supra'
  return {
    title: supra ? 'Så kör du Supran' : 'Så kör du M5:an',
    groups: [
      ['Körning', [
        [['W'], 'Gasa'],
        [['S'], 'Bromsa och backa'],
        [['A', 'D'], 'Styr'],
        [['Skift'], 'Handbroms'],
        [['V'], `Antisladd (${supra ? 'VSC' : 'DSC'}) av och på`],
        [['Skift', 'W'], 'Snabbstart: håll båda när bilen står still och släpp sedan Skift'],
      ]],
      ['Växellåda', [
        [['R'], 'Automat eller manuell'],
        [['Q', 'E'], 'Automat: farthållare − och +'],
        [['Q', 'E'], 'Manuell: växla ner och upp'],
      ]],
      ['Övrigt', [
        [['C'], 'Se bilen inifrån eller utifrån'],
        [['Mus'], 'Se dig omkring'],
        [['F'], 'Kliv ur'],
        [['Esc'], 'Paus'],
      ]],
    ],
  }
}

// dialog: index.html #carbox; closed(): once, when the player has shut it
export function createCarBox(dialog, { closed }) {
  const make = (tag, ...inside) => { const e = document.createElement(tag); e.append(...inside); return e }
  const close = () => { if (!dialog.open) return; dialog.close(); closed() }
  dialog.querySelector('button').onclick = close
  dialog.oncancel = e => { e.preventDefault(); close() }
  dialog.addEventListener('keydown', e => {
    // (none of its keys are the game's; and one held since before it came up closes nothing)
    e.stopPropagation()
    if (e.key !== 'Escape' && e.key !== 'Enter') return
    e.preventDefault()
    if (!e.repeat) close()
  })
  return {
    get open() { return dialog.open },
    show(kind) {
      const { title, groups } = carKeys(kind)
      dialog.querySelector('h2').textContent = title
      dialog.querySelector('.carkeys').replaceChildren(...groups.map(([name, rows]) => make('section', make('h3', name),
        make('dl', ...rows.flatMap(([keys, does]) => [make('dt', ...keys.map(k => make('kbd', k))), make('dd', does)])))))
      dialog.showModal()
    },
  }
}
