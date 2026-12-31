// The car's keys, shown the first time the player sits at its wheel out on the map (main.js tellCar), the game standing
// still behind it as behind the pause menu, whose look it has (story.css .askbox, .carbox). Closed with Kör, Enter or Esc.
// By touch (touch.js) it tells of the stick and the buttons instead. The keys themselves are read in world/index.js, world/keys.js and world/m5drive.js driveKey.
import { touching } from '../touch.js'
import { CAR, CAR_NAMES } from './cars.js'

// kind: the car (cars.js CARS), which decides its name and what its stability control is called; touch: by touch
export function carKeys(kind = CAR, touch = false) {
  const supra = kind === 'supra', avant = kind === 'avant', title = `Så kör du ${CAR_NAMES[kind] ?? 'M5:an'}`
  if (touch) return {
    title,
    groups: [
      ['Körning', [
        [['Spaken'], 'Styr'],
        [['Gas'], 'Gasa'],
        [['Broms'], 'Bromsa och backa'],
        [['Handbroms'], 'Handbroms'],
        [['Koppling'], 'Trampa ner, gasa och släpp: bakhjulen släpper'],
        [['Handbroms', 'Gas'], 'Snabbstart: håll båda när bilen står still och släpp sedan handbromsen'],
      ]],
      ['Övrigt', [
        [['Dra'], 'Se dig omkring'],
        [['Vy'], 'Byt kameravy'],
        [['Bärga'], 'Sitter du fast: tillbaka till närmaste väg'],
        [['Kliv ur'], 'Uppe till höger'],
      ]],
    ],
  }
  return {
    title,
    groups: [
      ['Körning', [
        [['W', '↑'], 'Gasa'],
        [['S', '↓'], 'Bromsa och backa'],
        [['A', 'D', '←', '→'], 'Styr'],
        [['Mellanslag'], 'Handbroms'],
        [['Shift'], 'Koppling: håll ner, gasa och släpp, så släpper bakhjulen'],
        ...avant ? [[['W', 'S'], 'Gas och broms samtidigt: bromsa mitt i sladden']] : [[['V'], `Antisladd (${supra ? 'VSC' : 'DSC'}) av och på`], [['W', 'S'], 'Gas och broms samtidigt: bränn gummi (med antisladden av)']],
        [['Mellanslag', 'W'], 'Snabbstart: håll båda när bilen står still och släpp sedan mellanslag'],
      ]],
      ['Växellåda', [
        [['R'], 'Automat eller manuell'],
        [['Q', 'E'], 'Automat: farthållare − och +'],
        [['Q', 'E'], 'Manuell: växla ner och upp'],
      ]],
      ['Övrigt', [
        [['C'], 'Byt kameravy'],
        [['B'], 'Bärga: sitter du fast ställs bilen på närmaste väg'],
        [['F'], 'Kliv ur'],
        [['Esc'], 'Paus'],
      ]],
    ],
  }
}

// an arrow key's arrow is drawn, as heavy and as tall as the letters beside it: the font has none of its own
const ARROWS = { '↑': [0, 'Pil upp'], '→': [90, 'Pil höger'], '↓': [180, 'Pil ner'], '←': [270, 'Pil vänster'] }
function keyCap(k) {
  const cap = document.createElement('kbd')
  if (!ARROWS[k]) { cap.textContent = k; return cap }
  const [turn, name] = ARROWS[k]
  cap.innerHTML = `<svg viewBox="0 0 12 12" role="img" aria-label="${name}"><path d="M6 10.4V1.8M2.4 5.3 6 1.7l3.6 3.6" transform="rotate(${turn} 6 6)"/></svg>`
  return cap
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
      const { title, groups } = carKeys(kind, touching())
      dialog.querySelector('h2').textContent = title
      dialog.querySelector('.carkeys').replaceChildren(...groups.map(([name, rows]) => make('section', make('h3', name),
        make('dl', ...rows.flatMap(([keys, does]) => [make('dt', ...keys.map(keyCap)), make('dd', does)])))))
      dialog.showModal()
    },
  }
}
