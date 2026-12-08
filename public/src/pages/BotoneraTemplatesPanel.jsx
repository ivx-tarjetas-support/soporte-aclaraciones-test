import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import {
  BOTONERA_ICONS,
  BOTONERA_TONES,
  CLIENT_SCREEN_OPTIONS,
  PASO_OPTIONS,
  createButtonDraft,
  createDefaultTemplate,
  createEmptyTemplate,
  duplicateTemplate,
  getActiveTemplate,
  moveButton,
  normalizeTemplatesState,
  removeTemplate,
  setActiveTemplate,
  upsertTemplate,
  validateButton,
} from '../flow/botoneraTemplates'
import { getClientScreen } from '../flow/flowMap'

const fieldClass =
  'mt-1 w-full rounded-lg border border-saas-border bg-saas-dark px-2.5 py-2 text-sm outline-none focus:border-saas-accent'

const secondaryBtn =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-saas-border bg-saas-dark px-3 py-2 text-sm text-saas-text transition-colors hover:border-saas-accent disabled:opacity-50'

export default function BotoneraTemplatesPanel() {
  const { botoneraTemplates, updateBotoneraTemplates, showToast, can } = useApp()
  const [draft, setDraft] = useState(() => normalizeTemplatesState(botoneraTemplates))
  const [selectedId, setSelectedId] = useState(() =>
    normalizeTemplatesState(botoneraTemplates).activeTemplateId,
  )
  const [saving, setSaving] = useState(false)
  const [syncKey, setSyncKey] = useState(() => JSON.stringify(botoneraTemplates))

  const remoteKey = JSON.stringify(botoneraTemplates)
  if (remoteKey !== syncKey) {
    const next = normalizeTemplatesState(botoneraTemplates)
    setSyncKey(remoteKey)
    setDraft(next)
    if (!next.templates.some((item) => item.id === selectedId)) {
      setSelectedId(next.activeTemplateId)
    }
  }

  const selected = useMemo(
    () =>
      draft.templates.find((item) => item.id === selectedId) ||
      getActiveTemplate(draft) ||
      draft.templates[0],
    [draft, selectedId],
  )

  const previewButtons = useMemo(
    () => (selected?.buttons || []).filter((button) => button.enabled),
    [selected],
  )

  if (!can('manage_config')) {
    return (
      <p className="text-sm text-saas-muted">
        Solo administradores pueden editar las plantillas de botonera.
      </p>
    )
  }

  const patchSelected = (updater) => {
    setDraft((prev) => {
      const current = prev.templates.find((item) => item.id === selectedId) || selected
      if (!current) return prev
      const nextTemplate = updater({ ...current, buttons: current.buttons.map((b) => ({ ...b })) })
      return upsertTemplate(prev, nextTemplate)
    })
  }

  const handleSave = async () => {
    for (const button of selected?.buttons || []) {
      const check = validateButton(button)
      if (!check.ok) {
        showToast(check.error, 'error')
        return
      }
    }
    setSaving(true)
    try {
      const next = await updateBotoneraTemplates(draft)
      setDraft(next)
      showToast('Plantillas de botonera guardadas')
    } catch {
      /* deny toast */
    } finally {
      setSaving(false)
    }
  }

  const handleActivate = async () => {
    const next = setActiveTemplate(draft, selectedId)
    setDraft(next)
    setSaving(true)
    try {
      await updateBotoneraTemplates(next)
      showToast(`Plantilla activa: ${selected?.name || selectedId}`)
    } catch {
      /* deny toast */
    } finally {
      setSaving(false)
    }
  }

  return (
    <article className="rounded-lg border border-saas-border bg-saas-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Plantillas de botonera</h3>
          <p className="mt-1 text-xs text-saas-muted">
            Define botones del panel de folio, orden y pantalla cliente del catálogo actual.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving}
            className={secondaryBtn}
            onClick={() => {
              const created = createEmptyTemplate(crypto.randomUUID(), 'Nueva plantilla')
              const next = upsertTemplate(draft, created)
              setDraft(next)
              setSelectedId(created.id)
            }}
          >
            <Plus className="h-4 w-4" />
            Nueva
          </button>
          <button
            type="button"
            disabled={saving || !selected}
            className={secondaryBtn}
            onClick={() => {
              const next = duplicateTemplate(draft, selectedId)
              const copy = next.templates[next.templates.length - 1]
              setDraft(next)
              if (copy) setSelectedId(copy.id)
            }}
          >
            Duplicar
          </button>
          <button
            type="button"
            disabled={saving}
            className={secondaryBtn}
            onClick={() => {
              const restored = createDefaultTemplate()
              const next = upsertTemplate(draft, restored)
              setDraft(setActiveTemplate(next, 'default'))
              setSelectedId('default')
            }}
          >
            Restaurar default
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-[220px_1fr]">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-saas-muted">Plantillas</p>
          <ul className="space-y-1">
            {draft.templates.map((template) => {
              const isActive = draft.activeTemplateId === template.id
              const isSelected = selectedId === template.id
              return (
                <li key={template.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(template.id)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                      isSelected
                        ? 'border-saas-accent bg-saas-dark text-saas-text'
                        : 'border-saas-border text-saas-muted hover:border-saas-accent hover:text-saas-text'
                    }`}
                  >
                    <span className="truncate">{template.name}</span>
                    {isActive ? (
                      <span className="ml-2 shrink-0 text-[10px] uppercase text-emerald-300">
                        activa
                      </span>
                    ) : null}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>

        {selected ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
              <label className="block text-sm">
                Nombre
                <input
                  value={selected.name}
                  onChange={(event) =>
                    patchSelected((template) => ({ ...template, name: event.target.value }))
                  }
                  className={fieldClass}
                />
              </label>
              <button
                type="button"
                disabled={saving || draft.activeTemplateId === selected.id}
                onClick={handleActivate}
                className={`${secondaryBtn} self-end`}
              >
                Activar
              </button>
              <button
                type="button"
                disabled={saving || selected.id === 'default'}
                onClick={() => {
                  const next = removeTemplate(draft, selected.id)
                  setDraft(next)
                  setSelectedId(next.activeTemplateId)
                }}
                className={`${secondaryBtn} self-end text-red-300`}
              >
                <Trash2 className="h-4 w-4" />
                Eliminar
              </button>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-saas-muted">
                Vista previa
              </p>
              <div className="flex flex-wrap gap-2 rounded-lg border border-saas-border bg-saas-dark p-3">
                {previewButtons.map((button) => (
                  <span
                    key={button.id}
                    className={`inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold text-white ${button.tone}`}
                    title={`${button.label} → ${getClientScreen(button.clientScreen).title}`}
                  >
                    {button.icon || button.short || button.label.slice(0, 2)}
                    {button.showLabel ? <span>{button.label}</span> : null}
                  </span>
                ))}
                {previewButtons.length === 0 ? (
                  <span className="text-xs text-saas-muted">Sin botones activos</span>
                ) : null}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-saas-muted">
                  Botones
                </p>
                <button
                  type="button"
                  className={secondaryBtn}
                  onClick={() =>
                    patchSelected((template) => ({
                      ...template,
                      buttons: [...template.buttons, createButtonDraft()],
                    }))
                  }
                >
                  <Plus className="h-4 w-4" />
                  Agregar botón
                </button>
              </div>

              {selected.buttons.map((button, index) => (
                <div
                  key={`${button.id}-${index}`}
                  className="space-y-3 rounded-lg border border-saas-border bg-saas-dark p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-saas-text">
                      #{index + 1} · {button.label || button.id}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        className={`${secondaryBtn} px-2`}
                        disabled={index === 0}
                        onClick={() =>
                          patchSelected((template) => moveButton(template, index, index - 1))
                        }
                        aria-label="Subir"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        className={`${secondaryBtn} px-2`}
                        disabled={index >= selected.buttons.length - 1}
                        onClick={() =>
                          patchSelected((template) => moveButton(template, index, index + 1))
                        }
                        aria-label="Bajar"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        className={`${secondaryBtn} px-2 text-red-300`}
                        disabled={selected.buttons.length <= 1}
                        onClick={() =>
                          patchSelected((template) => ({
                            ...template,
                            buttons: template.buttons.filter((_, i) => i !== index),
                          }))
                        }
                        aria-label="Eliminar botón"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    <label className="block text-xs">
                      Id
                      <input
                        value={button.id}
                        onChange={(event) =>
                          patchSelected((template) => ({
                            ...template,
                            buttons: template.buttons.map((item, i) =>
                              i === index ? { ...item, id: event.target.value } : item,
                            ),
                          }))
                        }
                        className={fieldClass}
                      />
                    </label>
                    <label className="block text-xs">
                      Etiqueta
                      <input
                        value={button.label}
                        onChange={(event) =>
                          patchSelected((template) => ({
                            ...template,
                            buttons: template.buttons.map((item, i) =>
                              i === index ? { ...item, label: event.target.value } : item,
                            ),
                          }))
                        }
                        className={fieldClass}
                      />
                    </label>
                    <label className="block text-xs">
                      Short
                      <input
                        value={button.short || ''}
                        onChange={(event) =>
                          patchSelected((template) => ({
                            ...template,
                            buttons: template.buttons.map((item, i) =>
                              i === index
                                ? { ...item, short: event.target.value || null }
                                : item,
                            ),
                          }))
                        }
                        className={fieldClass}
                      />
                    </label>
                    <label className="block text-xs">
                      Icono
                      <select
                        value={button.icon || ''}
                        onChange={(event) =>
                          patchSelected((template) => ({
                            ...template,
                            buttons: template.buttons.map((item, i) =>
                              i === index
                                ? { ...item, icon: event.target.value || null }
                                : item,
                            ),
                          }))
                        }
                        className={fieldClass}
                      >
                        <option value="">(sin icono)</option>
                        {BOTONERA_ICONS.map((icon) => (
                          <option key={icon} value={icon}>
                            {icon}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs">
                      Tono
                      <select
                        value={button.tone}
                        onChange={(event) =>
                          patchSelected((template) => ({
                            ...template,
                            buttons: template.buttons.map((item, i) =>
                              i === index ? { ...item, tone: event.target.value } : item,
                            ),
                          }))
                        }
                        className={fieldClass}
                      >
                        {BOTONERA_TONES.map((tone) => (
                          <option key={tone} value={tone}>
                            {tone}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs">
                      Paso
                      <select
                        value={button.paso || ''}
                        onChange={(event) =>
                          patchSelected((template) => ({
                            ...template,
                            buttons: template.buttons.map((item, i) =>
                              i === index
                                ? { ...item, paso: event.target.value || null }
                                : item,
                            ),
                          }))
                        }
                        className={fieldClass}
                      >
                        <option value="">(sin cambio)</option>
                        {PASO_OPTIONS.map((paso) => (
                          <option key={paso} value={paso}>
                            {paso}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs sm:col-span-2 lg:col-span-2">
                      Pantalla cliente
                      <select
                        value={button.clientScreen}
                        onChange={(event) =>
                          patchSelected((template) => ({
                            ...template,
                            buttons: template.buttons.map((item, i) =>
                              i === index
                                ? { ...item, clientScreen: event.target.value }
                                : item,
                            ),
                          }))
                        }
                        className={fieldClass}
                      >
                        {CLIENT_SCREEN_OPTIONS.map((screenId) => (
                          <option key={screenId} value={screenId}>
                            {screenId} — {getClientScreen(screenId).title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="flex items-end gap-4 pb-1 text-xs">
                      <label className="inline-flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={button.enabled}
                          onChange={(event) =>
                            patchSelected((template) => ({
                              ...template,
                              buttons: template.buttons.map((item, i) =>
                                i === index ? { ...item, enabled: event.target.checked } : item,
                              ),
                            }))
                          }
                        />
                        Activo
                      </label>
                      <label className="inline-flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(button.showLabel)}
                          onChange={(event) =>
                            patchSelected((template) => ({
                              ...template,
                              buttons: template.buttons.map((item, i) =>
                                i === index
                                  ? { ...item, showLabel: event.target.checked }
                                  : item,
                              ),
                            }))
                          }
                        />
                        Mostrar etiqueta
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button type="button" disabled={saving} onClick={handleSave} className="btn-primary">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Guardar plantillas
            </button>
          </div>
        ) : null}
      </div>
    </article>
  )
}
