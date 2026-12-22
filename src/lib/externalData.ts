export type ExternalGear = {
  id: string
  name: string
  type: string
  brand: string
  rarity: number
  icon: string
  color: string
}

export type ExternalStage = {
  id: string
  name: string
  type: string
  icon: string
  color: string
  image?: string
}

export type ExternalDataStatus = {
  state: 'idle' | 'loading' | 'updated' | 'cached' | 'error'
  updatedAt?: string
  message: string
}

const GEAR_URL = 'https://splatoon3.ink/data/gear.json'
const SCHEDULES_URL = 'https://splatoon3.ink/data/schedules.json'
const CACHE_KEY = 'external-catalog-cache'

function text(value: unknown): string {
  if (typeof value === 'string') return value
  if (!value || typeof value !== 'object') return ''
  const object = value as Record<string, unknown>
  return text(object.name) || text(object.string) || text(object.jaJP)
}

function firstGearNode(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object') return null
  const object = value as Record<string, unknown>
  if (object.gear && typeof object.gear === 'object') {
    return object.gear as Record<string, unknown>
  }
  return object
}

export function normalizeGear(payload: unknown): ExternalGear[] {
  const root = payload as Record<string, unknown>
  const data = (root?.data ?? root) as Record<string, unknown>
  const gesotown = data?.gesotown as Record<string, unknown> | undefined
  const nodes: unknown[] = [
    ...((gesotown?.limitedGears as unknown[]) ?? []),
    ...((gesotown?.pickupBrand as Record<string, unknown>)?.brandGears as unknown[] ?? []),
  ]

  return nodes.flatMap((node, index) => {
    const gear = firstGearNode(node)
    if (!gear) return []
    const name = text(gear.name)
    if (!name) return []
    const brand = text((gear.brand as Record<string, unknown> | undefined)?.name)
    const equipment = gear.gear as Record<string, unknown> | undefined
    const equipmentGearType = equipment?.gearType as Record<string, unknown> | undefined
    const gearGearType = gear.gearType as Record<string, unknown> | undefined
    const type = text(equipmentGearType?.name) || text(gearGearType?.name) || 'ギア'
    const rarity = typeof gear.rarity === 'number' ? gear.rarity : Number(gear.rarity) || 1
    return [{
      id: text(gear.id) || `external_gear_${index}`,
      name,
      type,
      brand,
      rarity,
      icon: '🎽',
      color: '#42c8c8',
    }]
  }).filter((item, index, items) =>
    items.findIndex(candidate => candidate.id === item.id) === index
  )
}

export function normalizeStages(payload: unknown): ExternalStage[] {
  const root = payload as Record<string, unknown>
  const data = (root?.data ?? root) as Record<string, unknown>
  const nodes = (data?.vsStages as Record<string, unknown> | undefined)?.nodes
  if (!Array.isArray(nodes)) return []

  return nodes.flatMap((node, index) => {
    if (!node || typeof node !== 'object') return []
    const stage = node as Record<string, unknown>
    const name = text(stage.name)
    if (!name) return []
    const image = text(stage.originalImage) || text(stage.image)
    return [{
      id: text(stage.id) || `external_stage_${index}`,
      name,
      type: 'ステージ',
      icon: '🗺️',
      color: '#55b9e9',
      image: image || undefined,
    }]
  })
}

export function readExternalCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null')
    if (!cached || typeof cached !== 'object') return null
    return cached as { gear: ExternalGear[]; stages: ExternalStage[]; updatedAt: string }
  } catch {
    return null
  }
}

export async function fetchExternalCatalog(signal?: AbortSignal) {
  const [gearResponse, schedulesResponse] = await Promise.all([
    fetch(GEAR_URL, { signal, cache: 'no-store' }),
    fetch(SCHEDULES_URL, { signal, cache: 'no-store' }),
  ])
  if (!gearResponse.ok) throw new Error(`ギアデータ取得失敗: ${gearResponse.status}`)
  if (!schedulesResponse.ok) throw new Error(`ステージデータ取得失敗: ${schedulesResponse.status}`)

  const [gearPayload, schedulesPayload] = await Promise.all([
    gearResponse.json(),
    schedulesResponse.json(),
  ])
  const gear = normalizeGear(gearPayload)
  const stages = normalizeStages(schedulesPayload)
  if (!gear.length && !stages.length) throw new Error('利用可能な外部データが見つかりません')

  const cache = { gear, stages, updatedAt: new Date().toISOString() }
  localStorage.setItem(CACHE_KEY, JSON.stringify(cache))
  return cache
}
