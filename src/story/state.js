// The story's rules (docs/story-mode.md): the mail that comes to the player's computer, the missions and what of the map is
// explored. A plain JSON object, kept by main.js. No DOM, no three.js (tests/story.test.js).
import { freshNaste } from './naste.js'

export const SAVE = 'tjusterby-story'
export const TIP_AT = 14 // seconds at home before the first mission's mail comes

// Each mail: when(S) it comes; from, address, subject, body (paragraphs); mission: the mission it gives
export const MAILS = [
  {
    id: 'jobbet', from: 'Redaktören', address: 'redaktoren@gupibladet.fi', subject: 'Välkommen till Gupibladet', when: () => true,
    body: [
      'Hej!',
      'Grattis till jobbet. Du är nu Gupibladets hela nyhetsredaktion. Borgåbladet har fjorton journalister och en kaffeautomat. Vi har dig.',
      'Uppdragen kommer hit till datorn. På kartan ser du vart du ska. Det mörka har du inte varit i än, så där vet vi ingenting. Det brukar inte hindra Borgåbladet, men vi har principer.',
      'Jag är på spa i Haiko till torsdag och läser ingen post.',
      '/Redaktören',
      'PS. Tjusterby Tycoon följde med datorn. Spela inte på arbetstid.',
    ],
  },
  {
    // (the address gives it away, to whoever looks: the editor never wrote it)
    id: 'naste', from: 'Redaktören', address: 'redaktoren@gupibladet.fi.naste.fi', subject: 'Tips: ingen slutar på Näste', mission: 'naste', when: S => S.t >= TIP_AT,
    body: [
      'Hej!',
      'Jag har fått ett tips om Nästes raffinaderi i Sköldvik. Ingen har sagt upp sig där sedan 1965. Inte en enda. Folk börjar, men ingen slutar.',
      'Åk dit i kväll och se dig omkring. Porten brukar stå öppen vid skiftbytet. Ta bilder på allt som verkar konstigt.',
      'Skynda dig, innan Borgåbladet får nys om det.',
      '/Redaktören',
      'PS. Ät ingenting innan. De bjuder säkert.',
    ],
  },
  {
    id: 'torsdag', from: 'Redaktören', address: 'redaktoren@gupibladet.fi', subject: 'Var har du varit?', when: S => S.missions.naste.done,
    body: [
      'Hej!',
      'Det är torsdag. Jag är tillbaka från spaet och du har inte svarat på tre dagar.',
      'Din artikel låg i brevlådan i morse, färdig och korrekturläst: ”Näste – en arbetsplats man aldrig lämnar”. Fyra sidor. Den är väldigt bra. Det är det som oroar mig.',
      'Jag har förresten aldrig skickat dig till Sköldvik. Vem gjorde det?',
      '/Redaktören',
    ],
  },
]
export const mailOf = id => MAILS.find(m => m.id === id)

// at: the place on the map (world units) and its region
export const MISSIONS = {
  naste: { title: 'Välkommen till familjen', place: 'Nästes raffinaderi, Sköldvik', at: [784, 1556], world: 'raffinaderi', blurb: 'Ingen har slutat på Näste sedan 1965. Ta reda på varför.' },
}

export const freshStory = () => ({ v: 1, t: 0, mails: {}, open: ['vast'], missions: { naste: freshNaste() } })

// a kept story made whole (a broken one: a new one)
export function restoreStory(kept) {
  const S = freshStory()
  if (!kept || typeof kept !== 'object' || kept.v !== S.v) return S
  const n = kept.missions?.naste
  return {
    ...S, t: +kept.t || 0, open: [...new Set(['vast', ...(Array.isArray(kept.open) ? kept.open : [])])],
    mails: Object.fromEntries(MAILS.filter(m => kept.mails?.[m.id]).map(m => [m.id, { read: !!kept.mails[m.id].read }])),
    missions: { naste: { ...S.missions.naste, ...(n && typeof n === 'object' ? n : {}), photos: { ...n?.photos }, clues: Array.isArray(n?.clues) ? n.clues : [] } },
  }
}

// dt seconds at home: the mails that came meanwhile
export function tickStory(S, dt) {
  S.t += dt
  const came = MAILS.filter(m => !S.mails[m.id] && m.when(S))
  for (const m of came) S.mails[m.id] = { read: false }
  return came
}
// newest first
export const inbox = S => MAILS.filter(m => S.mails[m.id]).reverse()
export const unread = S => inbox(S).filter(m => !S.mails[m.id].read).length
export function readMail(S, id) { if (!S.mails[id] || S.mails[id].read) return false; S.mails[id].read = true; return true }
// the missions given so far: { id, state: 'new' | 'begun' | 'done', ... }
export const missionsOf = S => inbox(S).filter(m => m.mission).map(({ mission: id }) => ({ id, ...MISSIONS[id], state: S.missions[id].done ? 'done' : S.missions[id].begun ? 'begun' : 'new' }))
