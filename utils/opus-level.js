const GAIN = [
  [224, 112, 44, 15, 3, 2, 1, 0],
  [254, 237, 192, 132, 70, 23, 4, 0],
  [255, 252, 226, 155, 61, 11, 2, 0],
]
const UNIFORM = [224, 192, 160, 128, 96, 64, 32, 0]
const ACTIVE = [232, 158, 10, 0]
const INACTIVE = [230, 0]
const SILK_MAX_CONFIG = 11

export function frameGain(bytes, start, length) {
  if (length < 4 || bytes[start] >> 3 > SILK_MAX_CONFIG) return null
  const end = start + length
  let pos = start + 1
  const next = () => (pos < end ? bytes[pos++] : 0)
  let rem = next()
  let range = 128
  let value = 127 - (rem >> 1)

  const normalize = () => {
    while (range <= 0x800000) {
      const previous = rem
      rem = next()
      const symbol = (((previous << 8) | rem) >> 1) & 255
      range *= 256
      value = (value * 256 + (255 - symbol)) % 0x80000000
    }
  }
  const bit = () => {
    const half = Math.floor(range / 2)
    const set = value < half
    if (set) range = half
    else {
      value -= half
      range -= half
    }
    normalize()
    return set
  }
  const symbol = (table) => {
    const unit = Math.floor(range / 256)
    let low = range
    let high = range
    let k = -1
    do {
      high = low
      low = unit * table[++k]
    } while (value < low)
    value -= low
    range = high - low
    normalize()
    return k
  }

  normalize()
  const speaking = bit()
  if (bit()) return null
  const type = speaking ? (symbol(ACTIVE) + 2) >> 1 : symbol(INACTIVE) >> 1
  return symbol(GAIN[type]) * 8 + symbol(UNIFORM)
}
