import { HelpCircle, MapPin, MessageCircle, Phone } from 'lucide-react'
import { CASAS_PREDEFINIDAS } from '../flow/clientScreenThemes'

const FOOTER_ICONS = [Phone, HelpCircle, MapPin, MessageCircle]

function ring(active) {
  return active
    ? 'relative z-10 outline outline-[3px] outline-offset-2 outline-sky-400'
    : ''
}

export default function ThemedClientCanvas({
  theme,
  casaId = '', // <-- AQUÍ CAMBIAS DE CASA: 'bbva', 'santander', 'banorte', 'citibanamex', 'hsbc', 'platacard', 'bancoppel' o 'scotianbank'
  editMode = false,
  selectedId = null,
  onSelect,
  folioValue = '',
  onFolioChange,
  onSubmit,
  submitting = false,
  error = '',
  interactiveInputs = false,
}) {
  const casaActiva = CASAS_PREDEFINIDAS[casaId] || null
  const colors = casaActiva ? casaActiva.colors : theme.colors
  const icons = casaActiva ? casaActiva.icons : theme.icons
  const radius = theme.radius
  const fields = Object.entries(theme.fields || {})

  const pick = (event, selection) => {
    if (!editMode) return
    event.preventDefault()
    event.stopPropagation()
    onSelect?.(selection)
  }

  return (
    <div
      className={`relative w-full max-w-[420px] overflow-hidden rounded-[28px] border border-black/10 shadow-2xl ${ring(selectedId === 'pageBg')}`}
      style={{ background: colors.pageBg }}
      onClick={(event) =>
        pick(event, { id: 'pageBg', type: 'color', key: 'pageBg', label: 'Fondo página' })
      }
    >
      <div
        className={`px-5 pb-3 pt-6 ${ring(selectedId === 'headerBg')}`}
        style={{ background: colors.headerBg }}
        onClick={(event) =>
          pick(event, { id: 'headerBg', type: 'color', key: 'headerBg', label: 'Fondo encabezado' })
        }
      >
        {icons?.logo ? (
         <div className="mx-auto mb-3 flex h-16 w-44 items-center justify-center">
           <img
            src={icons.logo}
            alt={casaActiva?.nombre || 'Logo'}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      ) : null}


        <p
          className={`text-center text-sm font-medium ${ring(selectedId === 'headerText')}`}
          style={{ color: colors.buttonBg }}
          onClick={(event) =>
            pick(event, {
              id: 'headerText',
              type: 'text',
              key: 'headerText',
              label: 'Fecha / encabezado',
              colorKey: 'buttonBg',
            })
          }
        >
          {theme.headerText || (editMode ? 'Texto encabezado' : '')}
        </p>
      </div>

      <div
        className={`px-5 pb-10 ${ring(selectedId === 'accentBand')}`}
        style={{ background: colors.accentBand }}
        onClick={(event) =>
          pick(event, { id: 'accentBand', type: 'color', key: 'accentBand', label: 'Banda de color' })
        }
      >
        <div
          className={`mx-auto space-y-4 p-6 shadow-lg ${ring(selectedId === 'cardBg')}`}
          style={{
            background: colors.cardBg,
            borderRadius: `${radius.card}px`,
          }}
          onClick={(event) =>
            pick(event, { id: 'cardBg', type: 'color', key: 'cardBg', label: 'Tarjeta' })
          }
        >
          <h1
            className={`text-center text-xl font-bold ${ring(selectedId === 'title')}`}
            style={{ color: colors.titleColor }}
            onClick={(event) =>
              pick(event, {
                id: 'title',
                type: 'text',
                key: 'title',
                label: 'Título',
                colorKey: 'titleColor',
              })
            }
          >
            {theme.title || 'Título'}
          </h1>

          <p
            className={`text-center text-sm leading-relaxed ${ring(selectedId === 'description')}`}
            style={{ color: colors.mutedColor }}
            onClick={(event) =>
              pick(event, {
                id: 'description',
                type: 'text',
                key: 'description',
                label: 'Descripción',
                colorKey: 'mutedColor',
              })
            }
          >
            {theme.description || 'Descripción'}
          </p>

          {fields.map(([name, meta]) => (
            <div
              key={name}
              className={`space-y-1.5 ${ring(selectedId === `field-${name}`)}`}
              onClick={(event) =>
                pick(event, {
                  id: `field-${name}`,
                  type: 'input',
                  fieldName: name,
                  label: `Campo ${name}`,
                })
              }
            >
              <label className="block text-sm font-medium" style={{ color: colors.textColor }}>
                {meta.label}
              </label>
              {interactiveInputs ? (
                <input
                  value={name === 'folio' ? folioValue : ''}
                  onChange={(event) => (name === 'folio' ? onFolioChange?.(event.target.value) : null)}
                  placeholder={meta.placeholder}
                  disabled={submitting}
                  className="w-full border px-3 py-2.5 text-sm outline-none"
                  style={{
                    background: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.inputText,
                    borderRadius: `${radius.input}px`,
                  }}
                />
              ) : (
                <div
                  className="w-full border px-3 py-2.5 text-sm"
                  style={{
                    background: colors.inputBg,
                    borderColor: colors.inputBorder,
                    color: colors.mutedColor,
                    borderRadius: `${radius.input}px`,
                  }}
                >
                  {meta.placeholder}
                </div>
              )}
            </div>
          ))}

          {error ? (
            <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          ) : null}

          <button
            type={editMode ? 'button' : 'submit'}
            disabled={!editMode && submitting}
            className={`w-full py-3 text-sm font-semibold ${ring(selectedId === 'submit')}`}
            style={{
              background: colors.buttonBg,
              color: colors.buttonText,
              borderRadius: `${radius.button}px`,
            }}
            onClick={(event) => {
              if (editMode) {
                pick(event, { id: 'submit', type: 'button', label: 'Botón principal' })
                return
              }
              if (!interactiveInputs) event.preventDefault()
            }}
          >
            {theme.submitLabel || 'Botón'}
          </button>
        </div>
      </div>

      {theme.showFooter ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 bg-white px-5 py-6">
          {(theme.footerLinks || []).map((link, index) => {
            const Icon = FOOTER_ICONS[index % FOOTER_ICONS.length]
            return (
              <button
                key={link.id}
                type="button"
                className={`flex items-center gap-2 text-left text-xs ${ring(selectedId === `footer-${index}`)}`}
                style={{ color: colors.linkColor }}
                onClick={(event) =>
                  pick(event, {
                    id: `footer-${index}`,
                    type: 'footerLink',
                    index,
                    label: 'Enlace del pie',
                  })
                }
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                {link.label}
              </button>
            )
          })}
        </div>
      ) : null}

      {theme.showFab ? (
        <button
          type="button"
          className={`absolute bottom-6 right-5 inline-flex h-14 w-14 items-center justify-center rounded-full text-white shadow-xl ${ring(selectedId === 'fab')}`}
          style={{ background: colors.fabBg }}
          onClick={(event) =>
            pick(event, { id: 'fab', type: 'color', key: 'fabBg', label: 'Botón flotante' })
          }
        >
          {icons?.icono ? (
            <img
              src={icons.icono}
              alt="Icono"
              className="h-7 w-7 object-contain"
            />
          ) : (
            <MessageCircle className="h-6 w-6" />
          )}
        </button>
      ) : null}

      {editMode && !interactiveInputs ? (
        <form
          className="hidden"
          onSubmit={(event) => {
            event.preventDefault()
            onSubmit?.()
          }}
        />
      ) : null}
    </div>
  )
}
