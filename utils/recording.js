import { closeSync, openSync, O_RDONLY, readSync, rmSync, statSync } from '@zos/fs'
import { frameGain } from './opus-level.js'

export const RECORDING_PATH = 'data://nota.opus'
export const CHUNK_BYTES = 3072
const HEADER_BYTES = 8
const MAX_READ_BYTES = 2048
const QUIET_GAIN = 24
const LOUD_GAIN = 40

export function recordingSize() {
  try {
    const stat = statSync({ path: RECORDING_PATH })
    return stat ? stat.size : 0
  } catch (error) {
    return 0
  }
}

export function removeRecording() {
  if (recordingSize()) rmSync({ path: RECORDING_PATH })
}

function readBytes(position, length) {
  const buffer = new ArrayBuffer(length)
  const fd = openSync({ path: RECORDING_PATH, flag: O_RDONLY })
  try {
    readSync({ fd, buffer, options: { position, length } })
  } finally {
    closeSync({ fd })
  }
  return new Uint8Array(buffer)
}

export function readChunk(index) {
  const position = index * CHUNK_BYTES
  return readBytes(position, Math.min(CHUNK_BYTES, recordingSize() - position))
}

export function createLevelReader() {
  let offset = 0

  return function read() {
    const available = Math.min(recordingSize() - offset, MAX_READ_BYTES)
    if (available <= HEADER_BYTES) return []
    const bytes = readBytes(offset, available)
    const levels = []
    let pos = 0
    while (pos + HEADER_BYTES < available) {
      const length = bytes[pos + 2] * 256 + bytes[pos + 3]
      const end = pos + HEADER_BYTES + length
      if (!length || end > available) break
      const gain = frameGain(bytes, pos + HEADER_BYTES, length)
      if (gain !== null) levels.push(Math.max(0, Math.min(1, (gain - QUIET_GAIN) / (LOUD_GAIN - QUIET_GAIN))))
      pos = end
    }
    offset += pos
    return levels
  }
}
