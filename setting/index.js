AppSettingsPage({
  build({ settingsStorage }) {
    return View({ style: { padding: '24px 20px' } }, [
      Text({ bold: true, style: { fontSize: '24px', display: 'block', marginBottom: '20px' } }, 'Tareas'),
      TextInput({
        label: 'Clave de API',
        placeholder: 'Pega aquí tu clave',
        settingsKey: 'apiKey',
        labelStyle: { fontSize: '14px', color: '#344054', marginBottom: '6px' },
        subStyle: {
          height: '44px',
          lineHeight: '44px',
          padding: '0 12px',
          border: '1px solid #d0d5dd',
          borderRadius: '8px',
          fontSize: '16px',
          overflow: 'hidden',
        },
      }),
      Text(
        { style: { fontSize: '14px', color: '#475467', display: 'block', marginTop: '12px' } },
        settingsStorage.getItem('apiKey')
          ? 'Clave guardada'
          : 'Créala en la app Tareas: avatar, Gestionar cuenta, API keys',
      ),
    ])
  },
})
