import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { formatTariff, getParkingTypes, getTicketTypes, refreshPrices, resetTariffOverrides, saveTariffOverrides } from '../application/index'
import { PARKING_TYPES, TICKET_TYPES, parseTariffPrice } from '../domain/index'
import {
  AlertCircleIcon,
  CheckIcon,
  RefreshIcon,
  TicketIcon,
} from '../../../components/icons'

const currentPrices = () => Object.fromEntries([...getTicketTypes(), ...getParkingTypes()].map(({ id, price }) => [id, String(price)]))
const basePrices = Object.fromEntries([...TICKET_TYPES, ...PARKING_TYPES].map(({ id, price }) => [id, price]))

const itemSubtitles: Record<string, string> = {
  adulto: 'Ingreso general para mayores de edad',
  puber: 'Jóvenes y adolescentes',
  ninos: 'Ingreso infantil',
  'park-auto': 'Vehículo particular o camioneta',
  'park-mototaxi': 'Vehículo menor de tres ruedas',
  'park-moto': 'Vehículo menor de dos ruedas',
}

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

  const savedPrices = currentPrices()
  const modifiedCount = [...getTicketTypes(), ...getParkingTypes()].filter(({ id }) => (prices[id] ?? '') !== (savedPrices[id] ?? '')).length
  const hasChanges = ready && !loading && modifiedCount > 0

  const sections = [
    {
      key: 'tickets',
      label: 'Entradas de acceso general',
      desc: 'Precios por persona según grupo de edad o condición',
      types: getTicketTypes(),
      borderCls: 'border-emerald-200/80',
      headerCls: 'border-emerald-100 bg-emerald-50/70',
      badgeCls: 'bg-emerald-700 text-white',
      titleCls: 'text-emerald-950',
      subCls: 'text-emerald-800/80',
      cardAccent: 'hover:border-emerald-300',
      icon: <TicketIcon className="size-5" />,
    },
    {
      key: 'parking',
      label: 'Parqueo y custodia vehicular',
      desc: 'Tarifa única por estacionamiento dentro del recinto',
      types: getParkingTypes(),
      borderCls: 'border-amber-200/80',
      headerCls: 'border-amber-100 bg-amber-50/70',
      badgeCls: 'bg-amber-600 text-white',
      titleCls: 'text-amber-950',
      subCls: 'text-amber-800/80',
      cardAccent: 'hover:border-amber-300',
      icon: (
        <svg className="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M6.5 3A2.5 2.5 0 0 0 4 5.5v9A2.5 2.5 0 0 0 6.5 17h7a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 13.5 3h-7ZM8 6.5h2.25a2.25 2.25 0 0 1 0 4.5H9.5v2.25a.75.75 0 0 1-1.5 0V6.5Zm1.5 1.5v1.5h.75a.75.75 0 0 0 0-1.5H9.5Z" />
        </svg>
      ),
    },
  ]

  return (
    <section aria-label="Gestión de tarifas" aria-busy={loading || saving} className="mt-8 space-y-6">
      <form noValidate onSubmit={save} className="space-y-6">
        {/* CABECERA */}
        <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                  Tarifario Vigente
                </span>
                <span className="text-xs font-medium text-muted-foreground">Precios en nuevos soles (S/)</span>
              </div>
              <h2 className="mt-2 font-heading text-2xl font-semibold tracking-tight text-foreground">
                Edición de tarifas y derechos de acceso
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Ingreso peatonal y parqueo vehicular se guardan juntos. Escribir <strong className="font-semibold text-foreground">0</strong> fijará la tarifa como <strong className="font-semibold text-emerald-700">GRATIS</strong>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-start">
              {ready && !loading && (
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${hasChanges ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
                  <span className={`size-1.5 rounded-full ${hasChanges ? 'bg-amber-500' : 'bg-emerald-600'}`} aria-hidden="true" />
                  {hasChanges ? `${modifiedCount} ${modifiedCount === 1 ? 'cambio pendiente' : 'cambios pendientes'}` : 'Tarifas sincronizadas'}
                </span>
              )}
              {!ready && !loading && (
                <button
                  type="button"
                  data-testid="tariff-retry"
                  onClick={() => void load()}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-primary hover:bg-muted"
                >
                  <RefreshIcon className="size-3.5" />
                  <span>Reintentar carga de tarifas</span>
                </button>
              )}
            </div>
          </div>

          {loading && (
            <div role="status" className="mt-6 flex items-center justify-center gap-2 rounded-2xl border border-border bg-background/60 py-8 text-sm text-muted-foreground">
              <RefreshIcon className="size-4 animate-spin text-primary" />
              <span>Cargando tarifas oficiales…</span>
            </div>
          )}

          {error && (
            <div id="price-error" role="alert" className="mt-5 flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-xs font-semibold text-red-800">
              <AlertCircleIcon className="size-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div role="status" className="mt-5 flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-xs font-semibold text-emerald-800">
              <CheckIcon className="size-4 shrink-0 text-emerald-600" />
              <span>{notice}</span>
            </div>
          )}
        </div>

        {/* SECCIONES POR CATEGORÍA */}
        {sections.map(({ key, label, desc, types, borderCls, headerCls, badgeCls, titleCls, subCls, cardAccent, icon }) => (
          <fieldset key={key} aria-labelledby={`tariff-section-${key}`} disabled={saving || loading || !ready} className={`min-w-0 overflow-hidden rounded-3xl border ${borderCls} bg-card shadow-sm`}>
            <div className={`flex items-center gap-3.5 border-b px-6 py-4 ${headerCls}`}>
              <span className={`grid size-9 shrink-0 place-items-center rounded-xl shadow-xs ${badgeCls}`} aria-hidden="true">
                {icon}
              </span>
              <div>
                <legend id={`tariff-section-${key}`} className={`font-heading text-lg font-bold ${titleCls}`}>{label}</legend>
                <p className={`text-xs ${subCls}`}>{desc}</p>
              </div>
            </div>

            <div className="p-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {types.map(({ id, name }) => {
                const raw = prices[id] ?? ''
                const parsed = parseTariffPrice(raw)
                const isInvalid = invalidPrice === id || (raw !== '' && parsed === null)
                const isModified = ready && raw !== (savedPrices[id] ?? '')
                const defaultVal = basePrices[id]
                const isFree = parsed === 0

                return (
                  <div
                    key={id}
                    className={`min-w-0 rounded-2xl border p-4 transition-all ${
                      isInvalid
                        ? 'border-red-300 bg-red-50/40'
                        : isModified
                          ? 'border-amber-300 bg-amber-50/35 shadow-2xs'
                          : `border-border/80 bg-background/70 ${cardAccent}`
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <label htmlFor={`price-${id}`} className="block text-base font-bold text-foreground">
                          {name}
                        </label>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {itemSubtitles[id] ?? 'Tarifa oficial'}
                        </p>
                      </div>
                      {isModified ? (
                        <span className="shrink-0 rounded-full border border-amber-200 bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                          Editado
                        </span>
                      ) : isFree ? (
                        <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                          GRATIS
                        </span>
                      ) : null}
                    </div>

                    <div className="relative mt-3.5">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center rounded-l-xl border-r border-border/80 bg-muted/60 px-3 text-sm font-bold text-muted-foreground">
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
                        value={raw}
                        onChange={(event) => {
                          setNotice('')
                          if (invalidPrice === id) setInvalidPrice(null)
                          setPrices((previous) => ({ ...previous, [id]: event.target.value }))
                        }}
                        className="w-full rounded-xl border border-border bg-card py-2.5 pl-12 pr-3 text-lg font-bold tabular-nums text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
                      />
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Base: {defaultVal !== undefined ? formatTariff(defaultVal) : '—'}</span>
                      <span className={`font-semibold ${isInvalid ? 'text-red-700' : isFree ? 'text-emerald-700' : 'text-foreground'}`}>
                        {parsed !== null ? `Público: ${formatTariff(parsed)}` : 'Valor inválido'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </fieldset>
        ))}

        {/* BARRA INFERIOR DE ACCIONES */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card px-6 py-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              data-testid="tariff-save"
              disabled={saving || loading || !ready}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              <TicketIcon className="size-4" />
              <span>{saving ? 'Guardando tarifas…' : 'Guardar tarifas'}</span>
            </button>

            {hasChanges && (
              <button
                type="button"
                disabled={saving || loading}
                onClick={() => {
                  setPrices(currentPrices())
                  setInvalidPrice(null)
                  setError('')
                  setNotice('')
                }}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-50"
              >
                <span>Descartar cambios</span>
              </button>
            )}

            <button
              type="button"
              disabled={saving || loading || !ready}
              onClick={() => void change(resetTariffOverrides, 'Tarifas restablecidas a los valores base.')}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshIcon className="size-4 text-muted-foreground" />
              <span>Restablecer valores predeterminados</span>
            </button>
          </div>

          <p className="text-xs text-muted-foreground">
            Los cambios se reflejan al instante en la página pública de tarifas.
          </p>
        </div>
      </form>
    </section>
  )
}
