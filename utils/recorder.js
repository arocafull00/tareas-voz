import { queryPermission, requestPermission } from '@zos/app'
import { codec, create, id } from '@zos/media'
import { RECORDING_PATH } from './recording.js'

const MIC = 'device:os.mic'
const GRANTED = 2
const START_TIMEOUT_MS = 2500
const STOP_TIMEOUT_MS = 1500

export function askForMicrophone() {
  return new Promise((resolve) => {
    if (queryPermission({ permissions: [MIC] })[0] === GRANTED) return resolve(true)
    const result = requestPermission({
      permissions: [MIC],
      callback: (values) => resolve(values[0] === GRANTED),
    })
    if (result === GRANTED) resolve(true)
    if (result === 1) resolve(false)
  })
}

export function createRecorder() {
  const recorder = create(id.RECORDER)
  let onStart = null
  let onStop = null

  recorder.addEventListener(recorder.event.START, (ok) => onStart && onStart(ok))
  recorder.addEventListener(recorder.event.STOP, () => onStop && onStop())

  return {
    start() {
      return new Promise((resolve, reject) => {
        const fail = () => {
          onStart = null
          recorder.stop()
          reject(new Error('No se puede usar el micrófono'))
        }
        const timer = setTimeout(fail, START_TIMEOUT_MS)
        onStart = (ok) => {
          clearTimeout(timer)
          onStart = null
          if (ok) resolve()
          else fail()
        }
        recorder.setFormat(codec.OPUS, { target_file: RECORDING_PATH })
        recorder.start()
      })
    },
    stop() {
      return new Promise((resolve) => {
        const finish = () => {
          clearTimeout(timer)
          onStop = null
          resolve()
        }
        const timer = setTimeout(finish, STOP_TIMEOUT_MS)
        onStop = finish
        recorder.stop()
      })
    },
  }
}
