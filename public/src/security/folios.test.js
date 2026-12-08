import { describe, expect, it } from 'vitest'
import { foliosMatch, normalizeFolio } from './folios.js'

describe('folio access gate', () => {
  it('normalizes spaces and non-digits', () => {
    expect(normalizeFolio(' 219-025 ')).toBe('219025')
    expect(normalizeFolio('abc')).toBe('')
  })

  it('matches folio from panel against client input', () => {
    expect(foliosMatch('219025', '219025')).toBe(true)
    expect(foliosMatch('219025', '219-025')).toBe(true)
    expect(foliosMatch('219025', '000000')).toBe(false)
    expect(foliosMatch('219025', '')).toBe(false)
  })
})
