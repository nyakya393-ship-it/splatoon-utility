import { describe, expect, it } from 'vitest'
import { normalizeGear, normalizeStages } from './externalData'

describe('normalizeGear', () => {
  it('normalizes Splatoon3.ink gear nodes', () => {
    const gear = normalizeGear({
      data: {
        gesotown: {
          limitedGears: [{
            gear: {
              id: 'gear-1',
              name: { jaJP: 'テストギア' },
              brand: { name: { jaJP: 'テストブランド' } },
              gearType: { name: { jaJP: 'アタマ' } },
              rarity: 3,
            },
          }],
        },
      },
    })
    expect(gear[0]).toMatchObject({
      id: 'gear-1',
      name: 'テストギア',
      brand: 'テストブランド',
      type: 'アタマ',
      rarity: 3,
    })
  })
})

describe('normalizeStages', () => {
  it('normalizes the vsStages node list', () => {
    const stages = normalizeStages({
      data: {
        vsStages: {
          nodes: [{
            id: 'stage-1',
            name: { jaJP: 'テストステージ' },
            originalImage: 'https://example.com/stage.jpg',
          }],
        },
      },
    })
    expect(stages).toEqual([{
      id: 'stage-1',
      name: 'テストステージ',
      type: 'ステージ',
      icon: '🗺️',
      color: '#55b9e9',
      image: 'https://example.com/stage.jpg',
    }])
  })
})
