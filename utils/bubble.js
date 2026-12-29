import { createWidget, event, prop, widget } from '@zos/ui'
import { BUBBLE } from './theme.js'

const FRAME_MS = 50
const IDLE_TICKS = 2
const VOICE_FRAMES_PER_TICK = 3
const MAX_QUEUED_FRAMES = 60
const EASE = 0.24

const LOOKS = {
  idle: { flow: 115, mist: 55, glass: 170, near: 45, far: 0, spin: 0.5 },
  listening: { flow: 255, mist: 170, glass: 255, near: 150, far: 25, spin: 1.6 },
  sending: { flow: 255, mist: 255, glass: 255, near: 190, far: 70, spin: 9 },
  done: { flow: 255, mist: 200, glass: 255, near: 255, far: 190, spin: 1 },
}

export function createBubble(onTap) {
  const layer = (src, size) => {
    const box = {
      x: BUBBLE.x - size / 2,
      y: BUBBLE.y - size / 2,
      w: size,
      h: size,
      pos_x: 0,
      pos_y: 0,
      center_x: size / 2,
      center_y: size / 2,
      src,
    }
    const img = createWidget(widget.IMG, { ...box, angle: 0, alpha: 0 })
    let last = ''
    return {
      img,
      paint(alpha, angle = 0) {
        const next = { alpha: Math.round(Math.min(255, Math.max(0, alpha))), angle: Math.round(angle * 10) / 10 }
        const key = `${next.alpha}/${next.angle}`
        if (key === last) return
        last = key
        img.setProperty(prop.MORE, { ...box, ...next })
      },
    }
  }

  const far = layer('glow-far.png', BUBBLE.farGlow)
  const near = layer('glow-near.png', BUBBLE.nearGlow)
  const flow = layer('orb-flow.png', BUBBLE.size)
  const mist = layer('orb-mist.png', BUBBLE.size)
  const glass = layer('orb-glass.png', BUBBLE.size)
  glass.img.addEventListener(event.CLICK_UP, onTap)

  const look = { ...LOOKS.idle }
  let mode = 'idle'
  let tick = 0
  let level = 0
  let flowAngle = 0
  let mistAngle = 0
  let queue = []
  let heardVoice = false
  let readLevels = null

  const breath = (period) => (1 - Math.cos((tick / period) * Math.PI * 2)) / 2

  function voiceLevel() {
    if (readLevels && tick % 2 === 0) {
      try {
        queue = queue.concat(readLevels()).slice(-MAX_QUEUED_FRAMES)
      } catch (error) {
        readLevels = null
      }
    }
    if (queue.length) {
      heardVoice = true
      return Math.max(...queue.splice(0, VOICE_FRAMES_PER_TICK))
    }
    return heardVoice ? 0 : breath(24) * 0.4
  }

  function targetLevel() {
    if (mode === 'listening') return voiceLevel()
    if (mode === 'sending') return breath(22) * 0.6
    return mode === 'idle' ? breath(90) * 0.25 : 0
  }

  function draw() {
    const target = targetLevel()
    level += (target - level) * (target > level ? 0.6 : 0.2)
    Object.keys(look).forEach((key) => {
      look[key] += (LOOKS[mode][key] - look[key]) * EASE
    })
    const spin = look.spin + (mode === 'listening' ? level * 7 : 0)
    flowAngle = (flowAngle + spin) % 360
    mistAngle = (mistAngle + 360 - spin * 0.7) % 360
    far.paint(look.far + level * (mode === 'idle' ? 0 : 230))
    near.paint(look.near + level * 105)
    flow.paint(look.flow, flowAngle)
    mist.paint(look.mist + level * 85, mistAngle)
    glass.paint(look.glass)
  }

  function setMode(next, reader = null) {
    mode = next
    tick = 0
    queue = []
    heardVoice = false
    readLevels = reader
  }

  const settled = () => mode === 'idle' && Math.abs(look.flow - LOOKS.idle.flow) < 2

  draw()
  const timer = setInterval(() => {
    tick += 1
    if (!settled() || tick % IDLE_TICKS === 0) draw()
  }, FRAME_MS)

  return { setMode, destroy: () => clearInterval(timer) }
}
