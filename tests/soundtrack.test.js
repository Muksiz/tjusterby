// The intro film's soundtrack as a WAV (cinematics/game-intro/film/soundtrack.js wav): the header and the samples, clipped and interleaved.
import { expect, test } from 'bun:test'
import { wav } from '../cinematics/game-intro/film/soundtrack.js'

test('an audio buffer as a 16-bit stereo WAV', () => {
  const L = new Float32Array([0, .5, -1, 2]), R = new Float32Array([1, -.5, 0, -3])
  const out = new DataView(wav({ numberOfChannels: 2, length: 4, sampleRate: 48000, getChannelData: c => (c ? R : L) }))
  const str = (o, n) => String.fromCharCode(...Array.from({ length: n }, (_, i) => out.getUint8(o + i)))
  expect(str(0, 4)).toBe('RIFF')
  expect(str(8, 8)).toBe('WAVEfmt ')
  expect(out.getUint16(22, true)).toBe(2)
  expect(out.getUint32(24, true)).toBe(48000)
  expect(out.getUint32(40, true)).toBe(16)
  const s = i => out.getInt16(44 + i * 2, true)
  expect([s(0), s(1), s(2), s(3), s(4), s(5), s(6), s(7)]).toEqual([0, 32767, 16383, -16383, -32767, 0, 32767, -32767])
})
