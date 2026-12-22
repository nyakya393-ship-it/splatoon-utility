import { describe, expect, it } from 'vitest'
import { validateBackup } from './storage'

describe('validateBackup', () => {
  it('accepts the application backup format', () => {
    expect(validateBackup({
      app: 'Splatoon Utility',
      version: 1,
      exportedAt: '2026-12-22T00:00:00Z',
      data: { favorites: '["w1"]', theme: 'dark' },
    })).toBe(true)
  })

  it('rejects an unknown application', () => {
    expect(validateBackup({
      app: 'Other App',
      version: 1,
      exportedAt: '2026-12-22T00:00:00Z',
      data: {},
    })).toBe(false)
  })

  it('rejects a backup with invalid stored values', () => {
    expect(validateBackup({
      app: 'Splatoon Utility',
      version: 1,
      exportedAt: '2026-12-22T00:00:00Z',
      data: { favorites: { id: 'w1' } },
    })).toBe(false)
  })
})
