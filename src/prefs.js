// The settings both pages share (index.html's pause menu, story/main.js, writes them; the map in its frame,
// tycoon/main.js, follows): where they are kept, and what each is until the player chooses something else. Nothing is
// guessed from the computer: only where WebGPU is missing does the game run on WebGL 2 instead (createWorldRenderer in
// world/material.js). Återställ spelet removes them all, so these are what one gets back (tests/prefs.test.js).
// (carView: not in the menu: where the player last had the camera, with C, in whatever they drive)
export const PREFS = 'tjusterby-3d-prefs'
export const DEFAULTS = Object.freeze({ quality: 'high', dynamicRes: true, storyFps: 'on', renderer: 'webgpu', autoFollow: true, clouds: true, carView: 'inside' })
const VOLUME = 100
const CHOICES = { quality: ['low', 'high'], dynamicRes: [true, false], storyFps: ['off', 'on'], renderer: ['webgl', 'webgpu'], autoFollow: [true, false], clouds: [true, false], carView: ['inside', 'outside'] }

// kept: what was stored (null: nothing). Anything not chosen, or not one of the choices, is the default; the rest is kept
export function prefsOf(kept) {
  const prefs = kept && typeof kept === 'object' ? { ...kept } : {}
  for (const name in DEFAULTS) if (!CHOICES[name].includes(prefs[name])) prefs[name] = DEFAULTS[name]
  // (one volume for everything: sound.js has how loud the kinds of sound are to each other)
  const master = prefs.vol?.master
  prefs.vol = { master: Number.isFinite(master) ? Math.min(VOLUME, Math.max(0, master)) : VOLUME }
  return prefs
}
