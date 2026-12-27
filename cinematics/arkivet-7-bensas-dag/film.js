// Film metadata, song path, shot ranges, and inspectable models for arkivet-7-bensas-dag. Goes with plan.js and main.js.
import { sequence } from '../arkivet-lib/cut.js'
import { duration, cuts } from './plan.js'

const config = sequence('arkivet-7', 'Music/Bill Withers - Simply the Best/02. Bill Withers - Lovely Day.flac', duration, cuts)
config.models = ['bensa', 'fox', 'pike', 'frog']
export default config
