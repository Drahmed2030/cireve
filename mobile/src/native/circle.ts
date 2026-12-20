import type { MaisonProfile } from '../core/lib/types'

/** A card can carry at most two quiet Atelier Circle recommendations. */
export const MAX_CIRCLE = 2

export type CircleResult =
  | { status: 'added' | 'removed'; profile: MaisonProfile }
  | { status: 'full' }

/** Toggles a Maison in the Atelier Circle (pure; the caller persists). */
export function addToCircle(profile: MaisonProfile, name: string, city: string): CircleResult {
  if (profile.circle.some((p) => p.name === name)) {
    return { status: 'removed', profile: { ...profile, circle: profile.circle.filter((p) => p.name !== name) } }
  }
  if (profile.circle.length >= MAX_CIRCLE) return { status: 'full' }
  return { status: 'added', profile: { ...profile, circle: [...profile.circle, { name, city }] } }
}
