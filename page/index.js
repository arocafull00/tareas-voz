import {
  pauseDropWristScreenOff,
  pausePalmScreenOff,
  resetDropWristScreenOff,
  resetPageBrightTime,
  resetPalmScreenOff,
  setPageBrightTime,
} from '@zos/display'
import { Vibrator, VIBRATOR_SCENE_SHORT_LIGHT, VIBRATOR_SCENE_SHORT_STRONG } from '@zos/sensor'
import { LocalStorage } from '@zos/storage'
import { align, createWidget, prop, setStatusBarVisible, text_style, widget } from '@zos/ui'
import { BasePage } from '@zeppos/zml/base-page'
import { createBubble } from '../utils/bubble.js'
import { askForMicrophone, createRecorder } from '../utils/recorder.js'
import { createLevelReader, recordingSize, removeRecording } from '../utils/recording.js'
import { COLORS, SCREEN } from '../utils/theme.js'
import { createNoteId, sendRecording } from '../utils/upload.js'

const PENDING_KEY = 'pendingNote'
const SCREEN_KEEP_MS = 2147483000
const MAX_RECORDING_MS = 120000
const RESULT_MS = 3000
const BUTTON = { y: 364, h: 64, radius: 14, text_size: 28, color: COLORS.text }

let session = null

function createSession(request) {
  const storage = new LocalStorage()
  const vibrator = new Vibrator()
  let recorder = null
  let state = 'idle'
  let timer = null
  let closed = false

  createWidget(widget.FILL_RECT, { x: 0, y: 0, w: SCREEN.w, h: SCREEN.h, color: COLORS.background })
  const bubble = createBubble(() => {
    if (state === 'idle') listen()
  })
  const messageStyle = (text, compact) => ({
    x: 20,
    y: compact ? 300 : 336,
    w: SCREEN.w - 40,
    h: compact ? 60 : 76,
    text,
    text_size: compact ? 24 : 30,
    color: COLORS.text,
    align_h: align.CENTER_H,
    align_v: align.CENTER_V,
    text_style: text_style.WRAP,
  })
  const message = createWidget(widget.TEXT, messageStyle('', false))
  const button = (x, w, text, normal_color, press_color, click_func) => {
    const item = createWidget(widget.BUTTON, { ...BUTTON, x, w, text, normal_color, press_color, click_func })
    item.setProperty(prop.VISIBLE, false)
    return item
  }
  const send = button(75, 240, 'Enviar', COLORS.primary, COLORS.primaryPressed, () => finish())
  const discard = button(24, 164, 'Descartar', COLORS.secondary, COLORS.secondaryPressed, () => {
    if (state !== 'failed') return
    forget()
    show('idle')
  })
  const retry = button(202, 164, 'Reintentar', COLORS.primary, COLORS.primaryPressed, () => {
    if (state === 'failed') upload()
  })

  function show(next, text = '') {
    state = next
    clearTimeout(timer)
    message.setProperty(prop.MORE, messageStyle(text, next === 'failed'))
    send.setProperty(prop.VISIBLE, next === 'listening')
    discard.setProperty(prop.VISIBLE, next === 'failed')
    retry.setProperty(prop.VISIBLE, next === 'failed')
    if (next === 'listening') bubble.setMode('listening', createLevelReader())
    else if (next === 'sending' || next === 'done') bubble.setMode(next)
    else bubble.setMode('idle')
  }

  function showResult(next, text) {
    show(next, text)
    timer = setTimeout(() => show('idle'), RESULT_MS)
  }

  function forget() {
    storage.removeItem(PENDING_KEY)
    removeRecording()
  }

  async function listen() {
    state = 'starting'
    try {
      const allowed = await askForMicrophone()
      if (closed) return
      if (!allowed) return showResult('notice', 'Permite el micrófono en los ajustes del reloj')
      removeRecording()
      recorder = recorder || createRecorder()
      await recorder.start()
    } catch (error) {
      if (!closed) showResult('notice', 'No se puede usar el micrófono')
      return
    }
    if (closed) return
    vibrator.start({ mode: VIBRATOR_SCENE_SHORT_LIGHT })
    show('listening')
    timer = setTimeout(finish, MAX_RECORDING_MS)
    request({ method: 'warm' }).catch(() => {})
  }

  async function finish() {
    if (state !== 'listening') return
    show('sending')
    await recorder.stop()
    if (closed) return
    if (!recordingSize()) return showResult('notice', 'No te he oído')
    storage.setItem(PENDING_KEY, createNoteId())
    upload()
  }

  async function upload() {
    show('sending')
    try {
      const created = await sendRecording(request, storage.getItem(PENDING_KEY))
      forget()
      if (closed) return
      if (!created) return showResult('notice', 'No he encontrado ninguna tarea')
      vibrator.start({ mode: VIBRATOR_SCENE_SHORT_STRONG })
      showResult('done', created === 1 ? 'Tarea creada' : 'Tareas creadas')
    } catch (error) {
      if (!closed) show('failed', error.message)
    }
  }

  if (storage.getItem(PENDING_KEY) && recordingSize()) show('failed', 'Nota sin enviar')

  return {
    close() {
      closed = true
      clearTimeout(timer)
      bubble.destroy()
      if (state === 'listening') recorder.stop()
      vibrator.stop()
    },
  }
}

Page(
  BasePage({
    build() {
      setStatusBarVisible(false)
      setPageBrightTime({ brightTime: SCREEN_KEEP_MS })
      pauseDropWristScreenOff({ duration: 0 })
      pausePalmScreenOff({ duration: 0 })
      session = createSession((data, options) => this.request(data, options))
    },

    onDestroy() {
      session.close()
      resetPageBrightTime()
      resetDropWristScreenOff()
      resetPalmScreenOff()
    },
  }),
)
