import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { getParkingTypes, getTicketTypes, refreshPrices, resetTariffOverrides, saveTariffOverrides } from '../application/index'
import { parseTariffPrice } from '../domain/index'

const currentPrices = () => Object.fromEntries([...getTicketTypes(), ...getParkingTypes()].map(({ id, price }) => [id, String(price)]))

export default function TariffEditor({ onBusyChange }: { onBusyChange: (busy: boolean) => void }) {
  const [prices, setPrices] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [ready, setReady] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [invalidPrice, setInvalidPrice] = useState<string | null>(null)
  const mutation = useRef(false)
  const version = useRef(0)
  const cancelLoad = useCallback(() => { version.current++ }, [])

  const load = useCallback(async () => {
    const current = ++version.current
    setLoading(true)
    setError('')
    try {
      await refreshPrices()
      if (current !== version.current) return
      setPrices(currentPrices())
      setReady(true)
    } catch {
      if (current === version.current) {
        setReady(false)
        setError('No se pudieron cargar las tarifas vigentes. Reintenta la carga para poder editarlas.')
      }
    } finally {
      if (current === version.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(load)
    return cancelLoad
  }, [load, cancelLoad])

  async function save(event: FormEvent) {
    event.preventDefault()
    if (mutation.current || loading || !ready) return
    const tariffs: { id: string; price: number }[] = []
    for (const { id } of [...getTicketTypes(), ...getParkingTypes()]) {
      const price = parseTariffPrice(prices[id] ?? '')
      if (price === null) {
        setInvalidPrice(id)
        setError('Completa la tarifa señalada con un número entre 0 y 999 y hasta dos decimales. Escribe 0 si corresponde GRATIS.')
        setNotice('')
        document.getElementById(`price-${id}`)?.focus()
        return
      }
      tariffs.push({ id, price })
    }
    await change(() => saveTariffOverrides(tariffs), 'Tarifas actualizadas. Ya se reflejan en el tarifario público.')
  }

  async function change(operation: () => Promise<void>, message: string) {
    if (mutation.current || loading || !ready) return
    mutation.current = true
    setSaving(true)
    onBusyChange(true)
    setError('')
    setNotice('')
    setInvalidPrice(null)
    try {
      await operation()
      setPrices(currentPrices())
      setNotice(message)
    } catch {
      setError('No se pudo confirmar el cambio de tarifas. Conservamos tus valores; comprueba la conexión y vuelve a intentarlo.')
    } finally {
      mutation.current = false
      setSaving(false)
      onBusyChange(false)
    }
  }

  return <section aria-label="Gestión de tarifas" aria-busy={loading || saving} className="mt-6">
    <form noValidate onSubmit={save} className="rounded-3xl border border-border bg-card p-6 sm:p-8">
      <h2 className="font-heading text-lg font-semibold text-foreground">Tarifas vigentes</h2>
      <p className="mt-1 text-sm text-muted-foreground">Ingreso y parqueo se guardan juntos. Las entradas se venden solo en boletería y en efectivo. La tarifa de S/ 0 se muestra como GRATIS.</p>
      {loading && <p role="status" className="mt-3 text-sm text-muted-foreground">Cargando tarifas…</p>}
      {error && <p id="price-error" role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      {!ready && !loading && <button type="button" onClick={() => void load()} className="text-action mt-3 min-h-11 text-primary">Reintentar carga de tarifas</button>}
      {notice && <p role="status" className="mt-3 text-sm text-primary">{notice}</p>}
      {[{ label: 'Entradas', types: getTicketTypes() }, { label: 'Parqueo vehicular', types: getParkingTypes() }].map(({ label, types }) => (
        <fieldset key={label} disabled={saving || loading || !ready} className="mt-6 min-w-0">
          <legend className="text-base font-semibold text-foreground">{label}</legend>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            {types.map(({ id, name }) => <div key={id} className="min-w-0">
              <label htmlFor={`price-${id}`} className="block text-base font-semibold text-foreground">{name} (S/)</label>
              <input id={`price-${id}`} type="number" inputMode="decimal" required min={0} max={999} step={0.01}
                aria-invalid={invalidPrice === id} aria-describedby={invalidPrice === id ? 'price-error' : undefined}
                value={prices[id] ?? ''} onChange={(event) => { setNotice(''); setPrices((previous) => ({ ...previous, [id]: event.target.value })) }}
                className="mt-2 w-full rounded-lg border border-border bg-background px-4 py-3 text-base text-foreground disabled:opacity-50" />
            </div>)}
          </div>
        </fieldset>
      ))}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="submit" disabled={saving || loading || !ready} className="min-h-12 rounded-xl bg-primary px-6 py-3 text-base font-semibold text-on-primary disabled:cursor-not-allowed disabled:opacity-50">{saving ? 'Procesando tarifas…' : 'Guardar tarifas'}</button>
        <button type="button" disabled={saving || loading || !ready} onClick={() => void change(resetTariffOverrides, 'Tarifas restablecidas a los valores base.')} className="min-h-12 rounded-xl border border-border px-6 py-3 text-base font-semibold text-foreground disabled:cursor-not-allowed disabled:opacity-50">Restablecer</button>
      </div>
    </form>
  </section>
}
