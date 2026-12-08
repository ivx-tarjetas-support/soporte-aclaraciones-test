import { useState } from 'react'
import ThemedClientCanvas from '../../components/ThemedClientCanvas'
import { useApp } from '../../context/AppContext'
import { getScreenTheme } from '../../flow/clientScreenThemes'

export default function FolioAccessScreen({ onSubmit, submitting }) {
  const { clientScreenThemes } = useApp()
  const theme = getScreenTheme(clientScreenThemes, 'folio_acceso')
  const [folio, setFolio] = useState('')
  const [error, setError] = useState('')

  const parametrosUrl = new URLSearchParams(window.location.search)
  const casaElegida = parametrosUrl.get('casa') || ''

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    const value = folio.trim()
    if (!value) {
      setError('Ingresa el número de folio')
      return
    }
    try {
      await onSubmit(value)
    } catch (err) {
      setError(err.message || 'Folio incorrecto')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full justify-center">
      <ThemedClientCanvas
        theme={theme}
        casaId={casaElegida}
        interactiveInputs
        folioValue={folio}
        onFolioChange={setFolio}
        submitting={submitting}
        error={error}
      />
    </form>
  )
}