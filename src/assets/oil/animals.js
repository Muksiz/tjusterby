// The refinery's animals in the story (story/sideworld.js), but for Bensa the cat (cat.js): how their models are put together.
// In metres, built with the refinery's own kit (world/oil/oilkit.js) so it takes its light. part: a model as the list of its parts.
import { createSite } from '../../world/oil/oilkit.js'

export const part = fn => { const s = createSite(); s.chunk('m'); fn(s); const c = s.chunks.get('m'); return [c.main, c.fine] }

