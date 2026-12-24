// "Lämna huset?": asked as the player steps off the edge of the home's surroundings (world/home/homeplan.js createHomeEdge),
// the game standing still behind it as behind the pause menu, whose look it has (story.css .askbox). Ja and Nej by mouse,
// by Tab and Enter or by the arrow keys; Esc is Nej.

// dialog: index.html #leave; answer(yes): once, the dialog shut; escaping(): this Esc is one that has done something already
export function createLeave(dialog, { answer, escaping = () => false }) {
  const [yes, no] = dialog.querySelectorAll('button')
  const close = said => { if (!dialog.open) return; dialog.close(); answer(said) }
  yes.onclick = () => close(true)
  no.onclick = () => close(false)
  dialog.oncancel = e => { e.preventDefault(); if (!escaping()) close(false) }
  dialog.addEventListener('keydown', e => {
    // (none of its keys are the game's)
    e.stopPropagation()
    if (e.key === 'Escape') { e.preventDefault(); if (!e.repeat && !escaping()) close(false); return }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    // (an arrow held to walk is no choice)
    if (!e.repeat) (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? yes : no).focus()
  })
  // (nothing is chosen from the start: the player was just walking, and any key may be down)
  return { get open() { return dialog.open }, ask: () => dialog.showModal() }
}
