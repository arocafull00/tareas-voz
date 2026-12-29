import { createWidget, event, prop, widget } from '@zos/ui'
import { BUBBLE, COLORS } from './theme.js'

const FRAME_MS = 50
const RADIUS = BUBBLE.size / 2
const VOICE_FRAMES_PER_TICK = 3
const MAX_QUEUED_FRAMES = 60
const RIPPLE_TICKS = 36

export function createBubble(onTap) {
  const halo = (alpha) =>
    createWidget(widget.CIRCLE, { center_x: BUBBLE.x, center_y: BUBBLE.y, radius: RADIUS, color: COLORS.haloIdle, alpha })
  const outer = halo(0)
  const inner = halo(0)
  const image = (src) => {
    const img = createWidget(widget.IMG, { x: BUBBLE.x - RADIUS, y: BUBBLE.y - RADIUS, src })
    img.addEventListener(event.CLICK_UP, onTap)
    return img
  }
  const idle = image('bubble-idle.png')
  const lit = image('bubble-lit.png')

  let mode = 'idle'
  let tick = 0
  let level = 0
  let queue = []
  let heardVoice = false
  let readLevels = null

  const paint = (circle, radius, alpha, color) =>
    circle.setProperty(prop.MORE, {
      center_x: BUBBLE.x,
      center_y: BUBBLE.y,
      radius: Math.round(radius),
      color,
      alpha: Math.round(alpha),
    })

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
    return heardVoice ? 0 : breath(24) * 0.5
  }

  const FRAMES = {
    idle() {
      paint(outer, RADIUS + 6 + breath(80) * 14, 70, COLORS.haloIdle)
      paint(inner, RADIUS + 2 + breath(80) * 6, 110, COLORS.haloIdle)
    },
    listening() {
      const target = voiceLevel()
      level += (target - level) * (target > level ? 0.6 : 0.22)
      paint(outer, RADIUS + 14 + level * 62, 60 + level * 50, COLORS.halo)
      paint(inner, RADIUS + 6 + level * 34, 110 + level * 70, COLORS.halo)
    },
    sending() {
      const ripple = (phase) => ((tick + phase) % RIPPLE_TICKS) / RIPPLE_TICKS
      const first = ripple(0)
      const second = ripple(RIPPLE_TICKS / 2)
      paint(outer, RADIUS + first * 70, (1 - first) * 130, COLORS.halo)
      paint(inner, RADIUS + second * 70, (1 - second) * 130, COLORS.halo)
    },
    done() {
      paint(outer, RADIUS + 34, 60, COLORS.halo)
      paint(inner, RADIUS + 16, 120, COLORS.halo)
    },
  }

  function setMode(next, reader = null) {
    mode = next
    tick = 0
    level = 0
    queue = []
    heardVoice = false
    readLevels = reader
    idle.setProperty(prop.VISIBLE, next === 'idle')
    lit.setProperty(prop.VISIBLE, next !== 'idle')
    FRAMES[mode]()
  }

  setMode('idle')
  const timer = setInterval(() => {
    tick += 1
    if (mode !== 'done') FRAMES[mode]()
  }, FRAME_MS)

  return { setMode, destroy: () => clearInterval(timer) }
}
