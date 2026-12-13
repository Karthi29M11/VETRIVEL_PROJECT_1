// Input rules used by every form. Spread them onto an <input>.
// Names: letters and spaces only (Tamil letters are allowed too). Phone: exactly 10 digits.

export const lettersOnly = (v) =>
  String(v).replace(/[^\p{L}\p{M} ]/gu, '').replace(/^ +/, '').replace(/ {2,}/g, ' ')
export const digitsOnly = (v, max) => String(v).replace(/\D/g, '').slice(0, max)

export const nameInput = (value, set) => ({
  type: 'text',
  value,
  autoComplete: 'off',
  pattern: '[\\p{L}\\p{M} ]+',
  title: 'Letters and spaces only',
  onChange: (e) => set(lettersOnly(e.target.value)),
})

export const phoneInput = (value, set) => ({
  type: 'tel',
  value,
  inputMode: 'numeric',
  maxLength: 10,
  pattern: '[0-9]{10}',
  title: 'Enter exactly 10 digits',
  onChange: (e) => set(digitsOnly(e.target.value, 10)),
})

// Whole numbers only, for example stock and quantity
export const intInput = (value, set, max = 7) => ({
  type: 'text',
  value,
  inputMode: 'numeric',
  maxLength: max,
  pattern: '[0-9]+',
  title: 'Whole numbers only',
  onChange: (e) => set(digitsOnly(e.target.value, max)),
})
