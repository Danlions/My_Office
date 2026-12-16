import { useCallback, useSyncExternalStore } from 'react'
import type { OfficeSnapshot, OfficeSource } from '../domain/types'

export function useOfficeSnapshot(source: OfficeSource): OfficeSnapshot {
  const subscribe = useCallback((listener: () => void) => source.subscribe(listener), [source])
  return useSyncExternalStore(subscribe, () => source.getSnapshot())
}
