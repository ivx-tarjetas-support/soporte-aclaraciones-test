import { useEffect, useMemo, useState } from 'react'
import { Loader2, RotateCcw, Save, X } from 'lucide-react'
import ThemedClientCanvas from '../components/ThemedClientCanvas'
import { useApp } from '../context/AppContext'
import { CLIENT_SCREENS } from '../flow/flowMap'
import {
  createScreenThemeFromBase,
  getScreenTheme,
  normalizeThemesState,
  upsertScreenTheme,
} from '../flow/clientScreenThemes'

function PopoverEditor({ selection, theme, onClose, onPatch, onColor, onField }) {
  if (!selection) return null

  const colors = theme.colors

  return (
    <div className="absolute right-4 top-4 z-30 w-[280px] rounded-xl border border-slate-200 bg-white p-4 shadow-2xl">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {selection.label}
        </p>
        <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
          <X className="h-4 w-4" />
        </button>
      </div>

      {selection.type === 'color' ? (
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={colors[selection.key] || '#000000'}
            onChange={(event) => onColor(selection.key, event.target.value)}
            className="h-14 w-20 cursor-pointer rounded-lg border border-slate-200"
          />
          <span className="text-sm text-slate-700">{colors[selection.key]}</span>
        </div>
      ) : null}

      {selection.type === 'text' ? (
        <div className="space-y-3">
          <textarea
            autoFocus
            rows={selection.key === 'description' ? 4 : 2}
            value={
              selection.key === 'fieldLabel'
                ? theme.fields?.[selection.fieldName]?.label || ''
                : selection.key === 'fieldPlaceholder'
                  ? theme.fields?.[selection.fieldName]?.placeholder || ''
                  : theme[selection.key] || ''
            }
            onChange={(event) => {
              if (selection.key === 'fieldLabel') {
                onField(selection.fieldName, 'label', event.target.value)
                return
              }
              if (selection.key === 'fieldPlaceholder') {
                onField(selection.fieldName, 'placeholder', event.target.value)
                return
              }
              onPatch({ [selection.key]: event.target.value })
            }}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-sky-400"
          />
          {selection.colorKey ? (
            <label className="flex items-center gap-2 text-xs text-slate-500">
              Color
              <input
                type="color"
                value={colors[selection.colorKey]}
                onChange={(event) => onColor(selection.colorKey, event.target.value)}
                className="h-9 w-12 cursor-pointer rounded border border-slate-200"
              />
            </label>
          ) : null}
        </div>
      ) : null}

      {selection.type === 'button' ? (
        <div className="space-y-3">
          <input
            autoFocus
            value={theme.submitLabel || ''}
            onChange={(event) => onPatch({ submitLabel: event.target.value })}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-400"
          />
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1 text-xs text-slate-500">
              Fondo
              <input
                type="color"
                value={colors.buttonBg}
                onChange={(event) => onColor('buttonBg', event.target.value)}
                className="h-9 w-10 cursor-pointer rounded border"
              />
            </label>
            <label className="flex items-center gap-1 text-xs text-slate-500">
              Texto
              <input
                type="color"
                value={colors.buttonText}
                onChange={(event) => onColor('buttonText', event.target.value)}
                className="h-9 w-10 cursor-pointer rounded border"
              />
            </label>
          </div>
        </div>
      ) : null}

      {selection.type === 'input' ? (
        <div className="space-y-2">
          <input
            value={theme.fields?.[selection.fieldName]?.label || ''}
            onChange={(event) => onField(selection.fieldName, 'label', event.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-400"
            placeholder="Etiqueta"
          />
          <input
            value={theme.fields?.[selection.fieldName]?.placeholder || ''}
            onChange={(event) => onField(selection.fieldName, 'placeholder', event.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-400"
            placeholder="Placeholder"
          />
          <div className="flex flex-wrap gap-3 pt-1">
            <label className="flex items-center gap-1 text-xs text-slate-500">
              Fondo
              <input
                type="color"
                value={colors.inputBg}
                onChange={(event) => onColor('inputBg', event.target.value)}
                className="h-8 w-9 cursor-pointer rounded border"
              />
            </label>
            <label className="flex items-center gap-1 text-xs text-slate-500">
              Borde
              <input
                type="color"
                value={colors.inputBorder}
                onChange={(event) => onColor('inputBorder', event.target.value)}
                className="h-8 w-9 cursor-pointer rounded border"
              />
            </label>
          </div>
        </div>
      ) : null}

      {selection.type === 'footerLink' ? (
        <div className="space-y-3">
          <input
            autoFocus
            value={theme.footerLinks?.[selection.index]?.label || ''}
            onChange={(event) => {
              const footerLinks = theme.footerLinks.map((item, index) =>
                index === selection.index ? { ...item, label: event.target.value } : item,
              )
              onPatch({ footerLinks })
            }}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-sky-400"
          />
          <label className="flex items-center gap-2 text-xs text-slate-500">
            Color
            <input
              type="color"
              value={colors.linkColor}
              onChange={(event) => onColor('linkColor', event.target.value)}
              className="h-9 w-12 cursor-pointer rounded border"
            />
          </label>
        </div>
      ) : null}
    </div>
  )
}

export default function ClientScreenThemeEditor() {
  const { clientScreenThemes, updateClientScreenThemes, showToast, can } = useApp()
  const [draft, setDraft] = useState(() => normalizeThemesState(clientScreenThemes))
  const [screenId, setScreenId] = useState('folio_acceso')
  const [selection, setSelection] = useState(null)
  const [saving, setSaving] = useState(false)
  const [syncKey, setSyncKey] = useState(() => JSON.stringify(clientScreenThemes))

  const remoteKey = JSON.stringify(clientScreenThemes)
  if (remoteKey !== syncKey) {
    setSyncKey(remoteKey)
    setDraft(normalizeThemesState(clientScreenThemes))
  }

  const theme = useMemo(() => getScreenTheme(draft, screenId), [draft, screenId])

  useEffect(() => {
    setSelection(null)
  }, [screenId])

  if (!can('manage_config')) {
    return (
      <p className="text-sm text-saas-muted">
        Solo administradores pueden usar el editor gráfico de pantallas.
      </p>
    )
  }

  const patchTheme = (patch) => {
    setDraft((prev) =>
      upsertScreenTheme(prev, {
        ...getScreenTheme(prev, screenId),
        ...patch,
        screenId,
      }),
    )
  }

  const patchColor = (key, value) => patchTheme({ colors: { ...theme.colors, [key]: value } })

  const patchField = (name, key, value) => {
    patchTheme({
      fields: {
        ...theme.fields,
        [name]: { ...theme.fields[name], [key]: value },
      },
    })
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const next = await updateClientScreenThemes({ ...draft, activeScreenId: screenId })
      setDraft(next)
      showToast('Pantalla visual guardada')
    } catch {
      /* deny */
    } finally {
      setSaving(false)
    }
  }

  return (
    <article className="overflow-hidden rounded-lg border border-saas-border bg-saas-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-saas-border px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold">Editor gráfico de pantalla</h3>
          <p className="text-xs text-saas-muted">
            La interfaz de abajo es editable: clic en cualquier objeto.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={screenId}
            onChange={(event) => setScreenId(event.target.value)}
            className="rounded-lg border border-saas-border bg-saas-dark px-3 py-2 text-sm"
          >
            {Object.keys(CLIENT_SCREENS).map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setDraft((prev) => upsertScreenTheme(prev, createScreenThemeFromBase(screenId)))
              setSelection(null)
            }}
          >
            <RotateCcw className="h-4 w-4" />
            Restaurar
          </button>
          <button type="button" className="btn-primary" disabled={saving} onClick={handleSave}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Guardar
          </button>
        </div>
      </div>

      <div className="relative flex min-h-[820px] justify-center bg-slate-200 px-4 py-8">
        <ThemedClientCanvas
          theme={theme}
          editMode
          selectedId={selection?.id || null}
          onSelect={setSelection}
        />
        <PopoverEditor
          selection={selection}
          theme={theme}
          onClose={() => setSelection(null)}
          onPatch={patchTheme}
          onColor={patchColor}
          onField={patchField}
        />
      </div>
    </article>
  )
}
