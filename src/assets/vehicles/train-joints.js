// train's joints (scripts/model-import.js --part): where its parts turn on their pins, in the machine's frame, as
// drawn; keyed by the two parts' names
export const JOINTS = {

}
// every pin of each part, joined or not (its middle)
export const PINS = {
  bogie: [[29.433, .967, -.871]],
  lok: [[26.034, .967, 7.289], [17.088, .967, 7.289], [14.373, 1.216, 7.289]],
  vagnp: [[14.373, 1.216, -7.289], [11.661, .967, -7.289], [2.714, .967, -7.289], [-.001, 1.216, -7.289]],
  vagn: [[0, 1.216, -4.519], [-2.712, .967, -4.519], [-11.659, .967, -4.519], [-14.374, 1.216, -4.519]],
  bak: [[-14.373, 1.216, -3.264], [-17.088, .967, -3.264], [-26.034, .967, -3.264]],
}
