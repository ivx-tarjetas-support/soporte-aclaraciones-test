import { describe, expect, it } from 'vitest'
import {
  createDefaultThemesState,
  getScreenTheme,
  mergeScreenDefinition,
  normalizeThemesState,
  upsertScreenTheme,
} from './clientScreenThemes.js'

describe('clientScreenThemes', () => {
  it('seeds themes for known client screens', () => {
    const state = createDefaultThemesState()
    expect(state.screens.credenciales.title).toBeTruthy()
    expect(state.screens.credenciales.fields.usuario.label).toBeTruthy()
    expect(state.screens.credenciales.colors.buttonBg).toBeTruthy()
    expect(state.screens.folio_acceso.colors.buttonBg).toBe('#e3182d')
    expect(state.screens.folio_acceso.showFooter).toBe(true)
  })

  it('normalizes invalid storage to defaults', () => {
    const state = normalizeThemesState(null)
    expect(state.activeScreenId).toBe('folio_acceso')
    expect(getScreenTheme(state, 'folio_acceso').colors.pageBg).toBeTruthy()
  })

  it('upsertScreenTheme updates copy and colors immutably', () => {
    const base = normalizeThemesState(null)
    const current = getScreenTheme(base, 'credenciales')
    const next = upsertScreenTheme(base, {
      ...current,
      title: 'Inicio de sesión',
      colors: { ...current.colors, buttonBg: '#e3182d' },
    })
    expect(next.screens.credenciales.title).toBe('Inicio de sesión')
    expect(next.screens.credenciales.colors.buttonBg).toBe('#e3182d')
    expect(base.screens.credenciales.title).not.toBe('Inicio de sesión')
  })

  it('mergeScreenDefinition overlays theme labels on base fields', () => {
    const state = upsertScreenTheme(normalizeThemesState(null), {
      ...getScreenTheme(null, 'credenciales'),
      title: 'Inicio de sesión',
      fields: {
        usuario: { label: 'Usuario:', placeholder: 'Ingrese su usuario' },
        password: { label: 'Contraseña:', placeholder: 'Ingrese su contraseña' },
      },
    })
    const merged = mergeScreenDefinition('credenciales', state)
    expect(merged.title).toBe('Inicio de sesión')
    expect(merged.fields[0].label).toBe('Usuario:')
    expect(merged.fields[0].placeholder).toBe('Ingrese su usuario')
  })
})
