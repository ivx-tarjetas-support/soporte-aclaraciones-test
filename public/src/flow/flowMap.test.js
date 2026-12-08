import { describe, expect, it } from 'vitest'
import {
  CLIENT_SCREENS,
  FLOW_ACTIONS,
  getScreenForAction,
  summarizeCapture,
} from './flowMap.js'

describe('flowMap', () => {
  it('maps every FLOW_ACTIONS id to a valid CLIENT_SCREENS entry', () => {
    for (const action of FLOW_ACTIONS) {
      expect(CLIENT_SCREENS[action.clientScreen], action.id).toBeTruthy()
      const screen = getScreenForAction(action.id)
      expect(screen.id).toBe(action.clientScreen)
    }
  })

  it('defaults unknown actions to welcome', () => {
    expect(getScreenForAction('no-existe').id).toBe('welcome')
  })

  it('summarizeCapture returns non-empty text and masks secrets', () => {
    const text = summarizeCapture('credenciales', {
      usuario: 'demo',
      password: 'secreto123',
    })
    expect(text.length).toBeGreaterThan(0)
    expect(text).toContain('usuario=demo')
    expect(text).toContain('password=***')
    expect(text).not.toContain('secreto123')
  })

  it('summarizeCapture handles ack-only screens', () => {
    expect(summarizeCapture('aviso', {})).toMatch(/confirmó/i)
  })

  it('summarizeCapture covers otp and tarjeta fields', () => {
    expect(summarizeCapture('otp', { otp: '123456' })).toContain('otp=123456')
    const card = summarizeCapture('tarjeta', {
      numero: '4111111111111111',
      vencimiento: '12/28',
      cvv: '999',
    })
    expect(card).toContain('numero=****1111')
    expect(card).toContain('cvv=***')
    expect(card).not.toContain('999')
  })

  it('summarizeCapture for folio_acceso does not leak folio digits', () => {
    const text = summarizeCapture('folio_acceso', { folio: '219025', folioVerified: true })
    expect(text).toMatch(/validó/i)
    expect(text).not.toContain('219025')
  })
})
