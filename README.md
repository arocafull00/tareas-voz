# Tareas para Amazfit Bip 6

Toca la burbuja, habla y pulsa **Enviar**. La nota de voz se convierte en tareas dentro de la app Tareas.

El reloj graba en Opus y pasa el audio al móvil por Bluetooth. El servicio del móvil lo envía a `/api/voice` de la app Tareas, que lo transcribe con Whisper y usa Claude para repartirlo en tareas y proyectos.

## Instalar

1. `npm install`
2. `zeus preview` y escanear el QR desde la app Zepp (Perfil, Bip 6, Modo desarrollador)
3. En los ajustes de la mini app, dentro de Zepp, pegar una clave de API creada en Tareas (avatar, Gestionar cuenta, API keys)

Las imágenes se generan con `python scripts/generate-images.py`.
