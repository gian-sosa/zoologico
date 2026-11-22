import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { getParkingTypes, getTicketTypes, refreshPrices, resetTariffOverrides, saveTariffOverrides } from '../application/index'
import { parseTariffPrice } from '../domain/index'
import {
  AlertCircleIcon,
  CheckIcon,
  RefreshIcon,
  TicketIcon,
} from '../../../components/icons'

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

  return (
    <section aria-label="Gestión de tarifas" aria-busy={loading || saving} className="mt-8">
      <form noValidate onSubmit={save} className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col gap-2 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                Tarifario Vigente
              </span>
              <span className="text-xs text-muted-foreground">Precios en nuevos soles (S/)</span>
            </div>
            <h2 className="mt-1 font-heading text-xl font-bold text-foreground">
              Edición de tarifas y derechos de acceso
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Ingreso peatonal y parqueo vehicular se guardan juntos. Escribir 0 fijará la tarifa como GRATIS.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            {!ready && !loading && (
              <button
                type="button"
                data-testid="tariff-retry"
                onClick={() => void load()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-xs font-semibold text-primary hover:bg-muted"
              >
                <RefreshIcon className="size-3.5" />
                <span>Reintentar carga de tarifas</span>
              </button>
            )}
          </div>
        </div>

        {loading && (
          <div role="status" className="mt-6 flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
            <RefreshIcon className="size-4 animate-spin text-primary" />
            <span>Cargando tarifas oficiales…</span>
          </div>
        )}

        {error && (
          <div id="price-error" role="alert" className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-800">
            <AlertCircleIcon className="size-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div role="status" className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-800">
            <CheckIcon className="size-4 shrink-0 text-emerald-600" />
            <span>{notice}</span>
          </div>
        )}

        {[{ label: 'Entradas de acceso general', desc: 'Precios por persona según grupo de edad o condición', types: getTicketTypes() },
          { label: 'Parqueo y custodia vehicular', desc: 'Tarifa única por estacionamiento dentro del recinto', types: getParkingTypes() }].map(({ label, desc, types }) => (
          <fieldset key={label} disabled={saving || loading || !ready} className="mt-8 min-w-0">
            <div className="border-b border-border/70 pb-2">
              <legend className="text-base font-bold text-foreground">{label}</legend>
              <p className="text-xs text-muted-foreground">{desc}</p>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {types.map(({ id, name }) => (
                <div key={id} className="min-w-0 rounded-2xl border border-border/80 bg-background p-4 transition-all hover:border-primary/30">
                  <label htmlFor={`price-${id}`} className="block text-sm font-semibold text-foreground">
                    {name}
                  </label>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">Tarifa oficial</p>
                  <div className="relative mt-2">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-xs font-bold text-muted-foreground">
                      S/
                    </div>
                    <input
                      id={`price-${id}`}
                      type="number"
                      inputMode="decimal"
                      required
                      min={0}
                      max={999}
                      step={0.01}
                      aria-invalid={invalidPrice === id}
                      aria-describedby={invalidPrice === id ? 'price-error' : undefined}
                      value={prices[id] ?? ''}
                      onChange={(event) => {
                        setNotice('')
                        setPrices((previous) => ({ ...previous, [id]: event.target.value }))
                      }}
                      className="w-full rounded-xl border border-border bg-card py-2.5 pl-9 pr-3 text-sm font-semibold text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
                    />
                  </div>
                </div>
              ))}
            </div>
          </fieldset>
        ))}

        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-border pt-6">
          <button
            type="submit"
            data-testid="tariff-save"
            disabled={saving || loading || !ready}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-on-primary shadow-sm transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            <TicketIcon className="size-4" />
            <span>{saving ? 'Guardando tarifas…' : 'Guardar tarifas'}</span>
          </button>

          <button
            type="button"
            disabled={saving || loading || !ready}
            onClick={() => void change(resetTariffOverrides, 'Tarifas restablecidas a los valores base.')}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshIcon className="size-4 text-muted-foreground" />
            <span>Restablecer valores predeterminados</span>
          </button>
        </div>
      </form>
    </section>
  )
}
