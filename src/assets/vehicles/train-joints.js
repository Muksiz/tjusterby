// train's joints (scripts/model-import.js --part): where its parts turn on their pins, in the machine's frame, as
// drawn; keyed by the two parts' names
export const JOINTS = {

}
// every pin of each part, joined or not (its middle)
export const PINS = {
  bogie: [[29.433, .967, -4.716]],
  lok: [[26.034, .967, 3.444], [17.088, .967, 3.444], [14.373, 1.216, 3.444]],
  vagnp: [[14.373, 1.216, 11.133], [11.661, .967, 11.133], [2.714, .967, 11.133], [-.001, 1.216, 11.133]],
  vagn: [[0, 1.216, -7.555], [-2.712, .967, -7.555], [-11.659, .967, -7.555], [-14.374, 1.216, -7.555]],
  bak: [[-14.373, 1.216, -11.134], [-17.088, .967, -11.134], [-26.034, .967, -11.134]],
}
