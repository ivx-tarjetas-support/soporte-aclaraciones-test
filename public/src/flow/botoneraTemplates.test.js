import { describe, expect, it } from 'vitest'
import { FLOW_ACTIONS } from './flowMap.js'
import {
  createDefaultTemplate,
  createEmptyTemplate,
  getActiveButtons,
  moveButton,
  normalizeTemplatesState,
  setActiveTemplate,
  upsertTemplate,
  validateButton,
} from './botoneraTemplates.js'

describe('botoneraTemplates', () => {
  it('seeds default template from FLOW_ACTIONS', () => {
    const template = createDefaultTemplate()
    expect(template.id).toBe('default')
    expect(template.buttons.length).toBe(FLOW_ACTIONS.length)
    expect(template.buttons.every((button) => button.enabled)).toBe(true)
    expect(template.buttons[0].clientScreen).toBe(FLOW_ACTIONS[0].clientScreen)
  })

  it('normalizeTemplatesState recovers empty/invalid storage', () => {
    const state = normalizeTemplatesState(null)
    expect(state.activeTemplateId).toBe('default')
    expect(state.templates[0].id).toBe('default')
    expect(getActiveButtons(state).length).toBe(FLOW_ACTIONS.length)
  })

  it('getActiveButtons filters disabled buttons', () => {
    const state = normalizeTemplatesState(null)
    const template = {
      ...state.templates[0],
      buttons: state.templates[0].buttons.map((button, index) =>
        index === 0 ? { ...button, enabled: false } : button,
      ),
    }
    const next = upsertTemplate(state, template)
    const active = getActiveButtons(next)
    expect(active.some((button) => button.id === template.buttons[0].id)).toBe(false)
    expect(active.length).toBe(FLOW_ACTIONS.length - 1)
  })

  it('validateButton rejects invalid clientScreen and empty id', () => {
    expect(validateButton({ id: '', label: 'X', clientScreen: 'welcome' }).ok).toBe(false)
    expect(validateButton({ id: 'x', label: 'X', clientScreen: 'no-existe' }).ok).toBe(false)
    expect(validateButton({ id: 'x', label: 'X', clientScreen: 'welcome' }).ok).toBe(true)
  })

  it('setActiveTemplate switches active id when template exists', () => {
    const base = normalizeTemplatesState(null)
    const custom = createEmptyTemplate('custom', 'Custom')
    const withCustom = upsertTemplate(base, custom)
    const activated = setActiveTemplate(withCustom, 'custom')
    expect(activated.activeTemplateId).toBe('custom')
    expect(getActiveButtons(activated).length).toBe(custom.buttons.filter((b) => b.enabled).length)
  })

  it('moveButton reorders within template immutably', () => {
    const state = normalizeTemplatesState(null)
    const template = state.templates[0]
    const firstId = template.buttons[0].id
    const secondId = template.buttons[1].id
    const moved = moveButton(template, 0, 1)
    expect(moved.buttons[0].id).toBe(secondId)
    expect(moved.buttons[1].id).toBe(firstId)
    expect(template.buttons[0].id).toBe(firstId)
  })
})
