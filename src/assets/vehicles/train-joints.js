// train's joints (scripts/model-import.js --part): where its parts turn on their pins, in the machine's frame, as
// drawn; keyed by the two parts' names
export const JOINTS = {

}
// every pin of each part, joined or not (its middle)
export const PINS = {
  bogie: [[29.433, .967, -2.256]],
  lok: [[26.034, .967, 5.904], [17.088, .967, 5.904], [14.373, 1.216, 5.904]],
  vagnp: [[14.373, 1.216, -2.445], [11.661, .967, -2.445], [2.714, .967, -2.445], [-.001, 1.216, -2.445]],
  vagn: [[0, 1.216, -5.904], [-2.712, .967, -5.904], [-11.659, .967, -5.904], [-14.374, 1.216, -5.904]],
  bak: [[-14.373, 1.216, -4.649], [-17.088, .967, -4.649], [-26.034, .967, -4.649]],
}
