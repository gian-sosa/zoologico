import { useCallback, useEffect, useRef, useState } from 'react'
import { getSupabase } from '../../shared/supabase'
import { PARKING_TYPES, TICKET_TYPES } from './tickets.config'
import type { TicketType } from './tickets.config'

function tariffsClient() {
  const db = getSupabase()
  if (!db) throw new Error('Falta configurar Supabase para las tarifas.')
  return db
}

let overrides: Record<string, number> = {}
export async function refreshPrices(): Promise<void> {
  const { data, error } = await tariffsClient().from('tariff_overrides').select('id,price')
  if (error) throw error
  overrides = Object.fromEntries((data ?? []).map((r) => [r.id, Number(r.price)]))
}
export async function savePriceOverride(id: string, price: number): Promise<void> {
  const { error } = await tariffsClient().from('tariff_overrides').upsert({ id, price })
  if (error) throw error
  overrides = { ...overrides, [id]: price }
}
export const saveParkingOverride = savePriceOverride
async function reset(ids: string[]): Promise<void> {
  const { error } = await tariffsClient().from('tariff_overrides').delete().in('id', ids)
  if (error) throw error
  await refreshPrices()
}
export const resetPriceOverrides = () => reset(TICKET_TYPES.map((t) => t.id))
export const resetParkingOverrides = () => reset(PARKING_TYPES.map((t) => t.id))
const apply = (types: TicketType[]) => types.map((t) => ({ ...t, price: overrides[t.id] ?? t.price }))
export const getTicketTypes = () => apply(TICKET_TYPES)
export const getParkingTypes = () => apply(PARKING_TYPES)
export function useTariffs() {
  const [tariffs, setTariffs] = useState(getTicketTypes)
  const [parking, setParking] = useState(getParkingTypes)
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading')
  const version = useRef(0)
  const cancelReads = useCallback(() => { version.current++ }, [])
  const refresh = useCallback(async () => {
    const current = ++version.current
    setStatus('loading')
    try {
      await refreshPrices()
      if (current !== version.current) return
      setTariffs(getTicketTypes())
      setParking(getParkingTypes())
      setStatus('ready')
    } catch {
      if (current === version.current) setStatus('fallback')
    }
  }, [])
  useEffect(() => {
    void Promise.resolve().then(refresh)
    return cancelReads
  }, [refresh, cancelReads])
  return { tariffs, parking, status, refresh }
}
export function formatTariff(price: number): string {
  return price === 0 ? 'GRATIS' : `S/ ${price.toFixed(2)}`
}
