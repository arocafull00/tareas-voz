import { BaseSideService } from '@zeppos/zml/base-side'

const API_URL = 'https://tareas-roan.vercel.app/api/voice'
const KEY = 'apiKey'

const uploads = {}

const apiKey = () => (settings.settingsStorage.getItem(KEY) || '').trim()

async function callApi(options) {
  const key = apiKey()
  if (!key) return { error: 'Falta la clave en los ajustes de Zepp' }
  const res = await fetch({
    url: API_URL,
    ...options,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
  })
  let body = res.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch (error) {
      body = null
    }
  }
  if (res.status === 401 || (body && body.error === 'No autorizado')) return { error: 'La clave no es válida' }
  if (!body || typeof body.created !== 'number') return { error: (body && body.error) || 'No se han podido crear las tareas' }
  return { created: body.created }
}

const HANDLERS = {
  warm() {
    if (apiKey()) callApi({ method: 'GET' }).catch(() => {})
    return { ok: true }
  },
  chunk({ id, index, data }) {
    if (index === 0) {
      Object.keys(uploads).forEach((key) => delete uploads[key])
      uploads[id] = []
    }
    if (!uploads[id]) return { error: 'Se ha cortado el envío' }
    uploads[id][index] = data
    return { ok: true }
  },
  async finish({ id, total }) {
    const chunks = uploads[id]
    if (!chunks || chunks.filter(Boolean).length !== total) return { error: 'Se ha cortado el envío' }
    const result = await callApi({ method: 'POST', body: JSON.stringify({ id, audio: chunks.join('') }) })
    if (!result.error) delete uploads[id]
    return result
  },
}

AppSideService(
  BaseSideService({
    async onRequest(req, reply) {
      try {
        reply(null, await HANDLERS[req.method](req.params || {}))
      } catch (error) {
        reply(null, { error: 'Sin conexión' })
      }
    },
  }),
)
