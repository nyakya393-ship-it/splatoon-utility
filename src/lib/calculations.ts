export function calculateGearPower(mainCount: number, subCount: number): number {
  const mains = Math.min(Math.max(0, Math.floor(mainCount)), 3)
  const subs = Math.min(Math.max(0, Math.floor(subCount)), 9)
  return Math.min(57, mains * 10 + subs * 3)
}

export function calculateDamage(damagePerHit: number, hitCount: number, targetHp: number) {
  const damage = Math.max(0, Math.floor(damagePerHit)) * Math.max(0, Math.floor(hitCount))
  return {
    damage,
    remainingHp: Math.max(0, targetHp - damage),
  }
}
