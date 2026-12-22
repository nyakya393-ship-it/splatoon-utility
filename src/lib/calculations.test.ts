import { describe, expect, it } from 'vitest'
import { calculateDamage, calculateGearPower } from './calculations'

describe('calculateGearPower', () => {
  it('calculates main and sub gear power', () => {
    expect(calculateGearPower(3, 1)).toBe(33)
  })

  it('caps a loadout at 57 GP', () => {
    expect(calculateGearPower(3, 9)).toBe(57)
  })

  it('limits invalid slot counts', () => {
    expect(calculateGearPower(99, 99)).toBe(57)
  })
})

describe('calculateDamage', () => {
  it('calculates total damage and remaining HP', () => {
    expect(calculateDamage(28, 4, 100)).toEqual({
      damage: 112,
      remainingHp: 0,
    })
  })

  it('does not return negative remaining HP', () => {
    expect(calculateDamage(28, 12, 100).remainingHp).toBe(0)
  })
})
