const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

export function toBase64(bytes) {
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const left = bytes.length - i
    const a = bytes[i]
    const b = left > 1 ? bytes[i + 1] : 0
    const c = left > 2 ? bytes[i + 2] : 0
    out += ALPHABET[a >> 2] + ALPHABET[((a & 3) << 4) | (b >> 4)]
    out += left > 1 ? ALPHABET[((b & 15) << 2) | (c >> 6)] : '='
    out += left > 2 ? ALPHABET[c & 63] : '='
  }
  return out
}
