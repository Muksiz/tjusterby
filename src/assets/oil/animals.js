// The refinery's animals in the story (story/sideworld.js), but for Bensa the cat (cat.js): a pike.
// In metres, built with the refinery's own kit (world/oil/oilkit.js) so it takes its light. part: a model as the list of its parts.
import { PAINT as C, createSite, paint } from '../../world/oil/oilkit.js'

export const part = fn => { const s = createSite(); s.chunk('m'); fn(s); const c = s.chunks.get('m'); return [c.main, c.fine] }

// a pike to give the cat
export const pike = () => part(s => { const G = paint(0x6f7c46, .6), P = paint(0xd8d4b0, .5); s.lathe(0, 0, 0, [[0, -.36], [.03, -.3], [.06, -.12], [.062, .06], [.035, .24], [.018, .28], [0, .29]], G, { seg: 10, axis: 'x' }); for (const e of [-1, 1]) { s.bar(.27, 0, 0, .36, e * .07, 0, .02, P); s.lathe(-.27, .018, e * .026, [[0, 0], [.009, .004], [0, .009]], C.black, { seg: 6 }) } for (let k = 0; k < 8; k++) s.box(-.2 + k * .055, .03, .045, .02, .012, .02, P, { fine: true }) })
