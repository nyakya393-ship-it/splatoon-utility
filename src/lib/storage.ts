export function readJson<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T : fallback
  } catch {
    return fallback
  }
}

export function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function validateBackup(value: unknown): value is {
  app: 'Splatoon Utility'
  version: 1
  exportedAt: string
  data: Record<string, string | null>
} {
  if (!value || typeof value !== 'object') return false
  const backup = value as Record<string, unknown>
  if (backup.app !== 'Splatoon Utility' || backup.version !== 1) return false
  if (typeof backup.exportedAt !== 'string' || !backup.exportedAt) return false
  if (!backup.data || typeof backup.data !== 'object' || Array.isArray(backup.data)) return false

  return Object.values(backup.data).every(value =>
    value === null || typeof value === 'string'
  )
}
