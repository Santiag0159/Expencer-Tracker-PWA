import { useEffect, useState } from 'react'

const SETTINGS_KEY = '@expensetracker/settings'

const DEFAULT_SETTINGS = {
  notifications: true,
  monthlySummary: false,
  compactView: false,
  darkMode: false,
}

function loadInitialSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw === null) return DEFAULT_SETTINGS

    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { ...DEFAULT_SETTINGS, ...parsed }
    }
    return DEFAULT_SETTINGS
  } catch (error) {
    console.warn('No se pudieron leer los ajustes desde localStorage:', error)
    return DEFAULT_SETTINGS
  }
}

function SettingsScreen() {
  const [settings, setSettings] = useState(loadInitialSettings)

  useEffect(() => {
    if (settings.darkMode) {
      document.documentElement.dataset.theme = 'dark'
    } else {
      delete document.documentElement.dataset.theme
    }

    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch (error) {
      console.warn('No se pudieron guardar los ajustes en localStorage:', error)
    }
  }, [settings])

  const handleToggle = (key) => {
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key],
    }))
  }

  return (
    <section>
      <div className="page-heading">
        <p className="eyebrow">Preferencias</p>
        <h1>Ajustes</h1>
        <p className="page-subtitle">
          Tus preferencias se guardan automáticamente en este dispositivo.
        </p>
      </div>

      <div className="settings-list">
        <label className="settings-item">
          <div className="settings-copy">
            <span className="settings-title">Modo oscuro</span>
            <span className="settings-desc">
              Usar una paleta oscura para reducir el cansancio visual.
            </span>
          </div>
          <input
            type="checkbox"
            role="switch"
            className="settings-switch"
            checked={settings.darkMode}
            onChange={() => handleToggle('darkMode')}
          />
        </label>
        <label className="settings-item">
          <div className="settings-copy">
            <span className="settings-title">Notificaciones de gastos</span>
            <span className="settings-desc">
              Recibir recordatorios para registrar movimientos diarios.
            </span>
          </div>
          <input
            type="checkbox"
            role="switch"
            className="settings-switch"
            checked={settings.notifications}
            onChange={() => handleToggle('notifications')}
          />
        </label>

        <label className="settings-item">
          <div className="settings-copy">
            <span className="settings-title">Resumen mensual</span>
            <span className="settings-desc">
              Mostrar alertas al superar tu promedio de gastos del mes.
            </span>
          </div>
          <input
            type="checkbox"
            role="switch"
            className="settings-switch"
            checked={settings.monthlySummary}
            onChange={() => handleToggle('monthlySummary')}
          />
        </label>

        <label className="settings-item">
          <div className="settings-copy">
            <span className="settings-title">Vista compacta</span>
            <span className="settings-desc">
              Reducir el espaciado en el listado de movimientos.
            </span>
          </div>
          <input
            type="checkbox"
            role="switch"
            className="settings-switch"
            checked={settings.compactView}
            onChange={() => handleToggle('compactView')}
          />
        </label>
      </div>
    </section>
  )
}

export default SettingsScreen