// The face of a high-detail road sign (sign.js): the old sign's colours and lettering, painted larger (a canvas, so a browser
// only), one material for each text, kept (a sign's text comes back whenever its cell does).
import { standardMat } from '../world/material.js'
import { signTexture } from '../world/kit.js'

const LOOK = {
  e18: { bg: '#127a3e', fg: '#fff', font: '700 128px Rubik, sans-serif', border: '#fff' },
  place: { bg: '#1d5fa8', fg: '#fff', font: '700 84px Rubik, sans-serif', border: '#fff' },
}
export function makeSignFace() {
  const made = new Map()
  return s => {
    const k = (s.kind === 'e18' ? 'e18' : 'place') + '|' + s.text
    let m = made.get(k)
    if (!m) made.set(k, m = standardMat({ map: signTexture(s.text, { w: 512, h: 256, ...LOOK[s.kind === 'e18' ? 'e18' : 'place'] }), roughness: .45, metalness: .1 }))
    return m
  }
}
