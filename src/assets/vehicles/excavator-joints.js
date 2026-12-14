// excavator's joints (scripts/model-import.js --part): where its parts turn on their pins, in the machine's frame, as
// drawn; keyed by the two parts' names
export const JOINTS = {
  'stick|stickCyl': [4.949, 2.434, .598],
  'boom|stick': [4.299, 2.3, .599],
  'bucketCyl|stick': [3.989, 1.302, .598],
  'link|stick': [1.848, .982, .599],
  'bucket|stick': [1.418, .817, .599],
  'boom|boomCyl': [.64, 2.967, .599],
  'boomCyl|cab': [-.943, 1.896, .599],
  'cab|under': [-2.123, 1.156, 0],
  'boom|stickCyl': [2.411, 3.396, .599],
  'bucketCyl|link': [1.42, .444, .599],
  'bucket|link': [.828, .988, .633],
  'boom|cab': [-1.599, 2.139, .599],
}
