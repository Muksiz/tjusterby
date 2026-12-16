// airliner's joints (scripts/model-import.js --part): where its parts turn on their pins, in the machine's frame, as
// drawn; keyed by the two parts' names
export const JOINTS = {
  'gear|main': [3.005, 1.491, 0],
}
// every pin of each part, joined or not (its middle)
export const PINS = {
  main: [[3.005, 1.491, 0]],
  gear: [[3.005, 1.491, 0]],
}
