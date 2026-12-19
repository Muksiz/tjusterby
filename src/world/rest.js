// A board put to rest while the player is far out on the E18 between the boards (tripdrive.js): everything of it hidden,
// so that nothing is culled, walked or drawn for a place behind the fog. What goes with the player instead (the lights,
// the sky, the weather, the smoke: keep, or userData.roams) stays, and so does anything put in the scene later.
export function createRest(scene, keep = []) {
  const kept = new Set(keep), roots = scene.children.filter(o => !kept.has(o) && !o.isLight && !o.userData.roams), hid = []
  return {
    roots,
    get on() { return hid.length > 0 },
    set(on) {
      if (on === this.on) return
      if (on) { for (const o of roots) if (o.visible && o.parent === scene) { o.visible = false; hid.push(o) } } else { for (const o of hid) o.visible = true; hid.length = 0 }
    },
  }
}
