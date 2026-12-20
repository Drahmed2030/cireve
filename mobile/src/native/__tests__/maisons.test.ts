import { describe, expect, it } from 'vitest'
import { CITIES, DIRECTORY } from '../../core/data/directory'

describe('offline Maisons directory', () => {
  it('ships the full curated list across the six cities', () => {
    expect(DIRECTORY.length).toBeGreaterThanOrEqual(65)
    expect(CITIES.map((c) => c.id)).toEqual(['Riyadh', 'Jeddah', 'Dubai', 'London', 'Paris', 'Milan'])
  })
})
