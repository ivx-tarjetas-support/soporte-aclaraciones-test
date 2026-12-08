import { useState } from 'react'
import { HelpCircle, Loader2, MapPin, MessageCircle, Phone } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { CASAS_PREDEFINIDAS, mergeScreenDefinition } from '../../flow/clientScreenThemes'

const FOOTER_ICONS = [Phone, HelpCircle, MapPin, MessageCircle]

export default function ClientScreenRenderer({
  screenId = 'welcome',
  folio,
  bankName,
  casaId = '',
  agentMessage,
  onSubmit,
  submitting,
}) {
  const { clientScreenThemes } = useApp()
  const screen = mergeScreenDefinition(screenId, clientScreenThemes)
  const theme = screen.theme

  // Busca la casa por su ID o lee la URL por respaldo
  const params = new URLSearchParams(window.location.search)
  const idActivo = casaId || params.get('casa') || ''
  const casaActiva = CASAS_PREDEFINIDAS[idActivo] || null

  const colors = casaActiva ? casaActiva.colors : theme.colors
  const icons = casaActiva ? casaActiva.icons : null
  const radius = theme.radius
  const [values, setValues] = useState({})
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [formKey, setFormKey] = useState(screenId)

  if (formKey !== screenId) {
    setFormKey(screenId)
    setValues({})
    setError('')
    setShowPassword(false)
  }

  const handleChange = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    for (const field of screen.fields || []) {
      if (field.required && !String(values[field.name] ?? '').trim()) {
        setError(`Completa el campo «${field.label}»`)
        return
      }
    }
    try {
      await onSubmit({
        screen: screen.id,
        fields: screen.ackOnly ? { ack: true } : { ...values },
      })
    } catch (err) {
      setError(err.message || 'No se pudo enviar')
    }
  }

  const showForm = Boolean(screen.submitLabel)

  return (
    <div
      className="w-full max-w-lg overflow-hidden rounded-lg border border-saas-border shadow-lg"
      style={{ background: colors.pageBg }}
    >
      <div className="px-6 pb-3 pt-6" style={{ background: colors.headerBg }}>
        {icons?.logo ? (
         <div className="mx-auto mb-3 flex h-16 w-44 items-center justify-center">
         <img
          src={icons.logo}
          alt={casaActiva?.nombre || bankName || 'Logo'}
          className="max-h-full max-w-full object-contain"
        />
      </div>
    ) : null}


        {theme.headerText ? (
          <p className="text-center text-sm font-medium" style={{ color: colors.buttonBg }}>
            {theme.headerText}
          </p>
        ) : (
          <p className="text-center text-xs uppercase tracking-wide" style={{ color: colors.mutedColor }}>
            {casaActiva?.nombre || bankName || 'Pantalla del cliente'}
          </p>
        )}
      </div>

      <div className="px-6 pb-8" style={{ background: colors.accentBand }}>
        <div
          className="space-y-4 p-6 shadow-md"
          style={{
            background: colors.cardBg,
            borderRadius: `${radius.card}px`,
            color: colors.textColor,
          }}
        >
          <div className="text-center sm:text-left">
            <h1 className="text-xl font-semibold" style={{ color: colors.titleColor }}>
              {screen.title}
            </h1>
            <p className="mt-2 text-sm" style={{ color: colors.mutedColor }}>
              {screen.description}
            </p>
          </div>

          {(folio || bankName) && (
            <div className="flex flex-wrap gap-2 text-xs">
              {folio ? (
                <span
                  className="rounded-lg border px-2 py-1"
                  style={{ borderColor: colors.inputBorder, color: colors.buttonBg }}
                >
                  Folio {folio}
                </span>
              ) : null}
              {bankName ? (
                <span
                  className="rounded-lg border px-2 py-1"
                  style={{ borderColor: colors.inputBorder, color: colors.mutedColor }}
                >
                  {bankName}
                </span>
              ) : null}
            </div>
          )}

          {agentMessage ? (
            <div
              className="rounded-lg border px-3 py-3 text-sm"
              style={{
                borderColor: colors.inputBorder,
                background: colors.inputBg,
                color: colors.textColor,
              }}
            >
              {agentMessage}
            </div>
          ) : null}

          {showForm ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {(screen.fields || []).map((field) => {
                const isPassword = field.type === 'password'
                return (
                  <label key={field.name} className="block text-sm">
                    <span className="font-medium" style={{ color: colors.textColor }}>
                      {field.label}
                    </span>
                    <input
                      name={field.name}
                      type={isPassword && showPassword ? 'text' : field.type || 'text'}
                      value={values[field.name] ?? ''}
                      onChange={(event) => handleChange(field.name, event.target.value)}
                      required={Boolean(field.required)}
                      autoComplete={field.autoComplete}
                      inputMode={field.inputMode}
                      maxLength={field.maxLength}
                      placeholder={field.placeholder}
                      disabled={submitting}
                      className="mt-1.5 w-full border px-3 py-2.5 text-sm outline-none"
                      style={{
                        background: colors.inputBg,
                        borderColor: colors.inputBorder,
                        color: colors.inputText,
                        borderRadius: `${radius.input}px`,
                      }}
                    />
                    {isPassword && theme.showPasswordToggle ? (
                      <div className="mt-1 text-right">
                        <button
                          type="button"
                          className="text-xs font-medium"
                          style={{ color: colors.buttonBg }}
                          onClick={() => setShowPassword((value) => !value)}
                        >
                          {showPassword ? 'Ocultar' : theme.passwordToggleLabel || 'Mostrar'}
                        </button>
                      </div>
                    ) : null}
                  </label>
                )
              })}

              {error ? (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
                style={{
                  background: colors.buttonBg,
                  color: colors.buttonText,
                  borderRadius: `${radius.button}px`,
                }}
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {screen.submitLabel}
              </button>
            </form>
          ) : (
            <p className="text-sm" style={{ color: colors.mutedColor }}>
              Cuando el asesor active un paso, aquí aparecerá el formulario correspondiente.
            </p>
          )}
        </div>
      </div>

      {theme.showFooter ? (
        <div className="grid grid-cols-2 gap-3 bg-white px-5 py-5">
          {(theme.footerLinks || []).map((link, index) => {
            const Icon = FOOTER_ICONS[index % FOOTER_ICONS.length]
            return (
              <div
                key={link.id}
                className="flex items-center gap-2 text-xs"
                style={{ color: colors.linkColor }}
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                {link.label}
              </div>
            )
          })}
        </div>
      ) : null}

      {theme.showFab ? (
        <div className="relative h-0">
          <span
            className="absolute -top-16 right-4 inline-flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg"
            style={{ background: colors.fabBg }}
          >
            {icons?.icono ? (
              <img
                src={icons.icono}
                alt="Icono"
                className="h-6 w-6 object-contain"
              />
            ) : (
              <MessageCircle className="h-5 w-5" />
            )}
          </span>
        </div>
      ) : null}
    </div>
  )
}
