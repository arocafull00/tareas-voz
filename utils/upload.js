import { toBase64 } from './base64.js'
import { CHUNK_BYTES, readChunk, recordingSize } from './recording.js'

const CHUNK_TIMEOUT_MS = 15000
const FINISH_TIMEOUT_MS = 180000

export function createNoteId() {
  return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16))
}

function unwrap(reply) {
  if (!reply || reply.error) throw new Error(reply ? reply.error : 'Sin conexión con el móvil')
  return reply
}

export async function sendRecording(request, id) {
  const total = Math.ceil(recordingSize() / CHUNK_BYTES)
  const send = (method, params, timeout) =>
    request({ method, params }, { timeout }).catch(() => {
      throw new Error('Sin conexión con el móvil')
    })

  for (let index = 0; index < total; index++) {
    const params = { id, index, data: toBase64(readChunk(index)) }
    unwrap(await send('chunk', params, CHUNK_TIMEOUT_MS).catch(() => send('chunk', params, CHUNK_TIMEOUT_MS)))
  }
  return unwrap(await send('finish', { id, total }, FINISH_TIMEOUT_MS)).created
}
