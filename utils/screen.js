import {
  pauseDropWristScreenOff,
  pausePalmScreenOff,
  resetDropWristScreenOff,
  resetPageBrightTime,
  resetPalmScreenOff,
  setPageBrightTime,
} from '@zos/display'

const MAX_AWAKE_MS = 360000

let awake = false

export function keepScreenOn(on) {
  if (on === awake) return
  awake = on
  if (on) {
    setPageBrightTime({ brightTime: MAX_AWAKE_MS })
    pauseDropWristScreenOff({ duration: 0 })
    pausePalmScreenOff({ duration: 0 })
  } else {
    resetPageBrightTime()
    resetDropWristScreenOff()
    resetPalmScreenOff()
  }
}
