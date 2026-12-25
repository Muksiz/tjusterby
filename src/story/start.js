// The first script of the story's page: the film up at once (intro.js), then everything else fetched behind it.
import '../placethemes.css'
import './story.css'
// (for the line over the film: main.js has the rest)
import '@fontsource/rubik/latin-400.css'
import '../entry.css'
import { showScenes } from '../entry.js'
import './intro.js'
import { peekPlace } from './resume.js'

// (the loading screens from the very start, under the film: main.js goes on with them, on the same way)
const params = new URLSearchParams(location.search)
showScenes(document.querySelector('#veil'), peekPlace(sessionStorage) || params.has('dev') && params.get('place') || 'home')

import('./main.js').catch(err => { console.error(err); document.querySelector('#fail').hidden = false })
