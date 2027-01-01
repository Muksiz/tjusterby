// How money is written, in Tycoon (main.js) and where a level pays it (story/parkour.js).
export const nf0 = new Intl.NumberFormat('sv-FI', { maximumFractionDigits: 0 })
export const nf1 = new Intl.NumberFormat('sv-FI', { maximumFractionDigits: 1 })
const nf2 = new Intl.NumberFormat('sv-FI', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const eur = n => n >= 1e6 ? `${nf2.format(n / 1e6)} milj. €` : `${(n < 10 && n % 1 ? nf1 : nf0).format(n)} €`
