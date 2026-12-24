// The first script of the story's page: the film up at once (intro.js), then everything else fetched behind it.
import '../placethemes.css'
import './story.css'
import './intro.js'

import('./main.js').catch(err => { console.error(err); document.querySelector('#fail').hidden = false })
