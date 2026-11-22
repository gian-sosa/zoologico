import { useCallback, useEffect, useRef, useState } from 'react'
import { listClaims } from '../application/index'
import type { StoredClaim } from '../application/index'
import { claimSheetEntries } from '../../../../shared/claims.mjs'
import {
  AlertCircleIcon,
  BookIcon,
  CheckIcon,
  ClockIcon,
  RefreshIcon,
} from '../../../components/icons'

export default function ClaimsInbox() {
  const [claims, setClaims] = useState<StoredClaim[]>([])
  const [page, setPage] = useState(0)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const version = useRef(0)
  const cancelReads = useCallback(() => {
    version.current++
  }, [])

  const load = useCallback(async () => {
    const current = ++version.current
    setLoading(true)
    try {
      const result = await listClaims(page)
      if (current !== version.current) return
      setClaims(result)
      setError('')
    } catch {
      if (current === version.current) {
        setError('No se pudieron cargar las reclamaciones. Verifica la migración y los permisos del personal.')
      }
    } finally {
      if (current === version.current) setLoading(false)
    }
  }, [page])

  useEffect(() => {
    void Promise.resolve().then(load)
    return cancelReads
  }, [load, cancelReads])

  function changePage(next: number) {
    if (loading) return
    version.current++
    setClaims([])
    setLoading(true)
    setPage(Math.max(0, next))
  }

  return (
    <section
      aria-labelledby="claims-inbox-heading"
      className="mt-8 rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm"
    >
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-purple-100 px-2 py-0.5 text-xs font-bold text-purple-800">
              Libro Oficial INDECOPI
            </span>
            <span className="text-xs text-muted-foreground">Página {page + 1}</span>
          </div>
          <h2 id="claims-inbox-heading" className="mt-1 font-heading text-xl font-bold text-foreground">
            Bandeja del Libro de Reclamaciones
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Reclamos y quejas interpuestos conforme al Código de Protección y Defensa del Consumidor.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => {
            void load()
          }}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40 sm:self-center"
        >
          <RefreshIcon className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualizar</span>
        </button>
      </div>

      <div className="mt-6 rounded-2xl border border-purple-200/80 bg-purple-50/50 p-4 text-xs leading-relaxed text-purple-900">
        <strong className="block font-semibold mb-1">Obligación legal:</strong>
        Responde al consumidor por el medio formal elegido dentro del plazo improrrogable de 15 días hábiles y
        conserva la constancia de entrega. Esta bandeja permite auditar y consultar las hojas registradas.
      </div>

      {error && (
        <div role="alert" className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-800">
          <AlertCircleIcon className="size-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div role="status" className="mt-6 flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
          <RefreshIcon className="size-4 animate-spin text-primary" />
          <span>Cargando hojas de reclamación…</span>
        </div>
      )}

      {!loading && !claims.length && !error && (
        <div className="mt-6 rounded-2xl border border-dashed border-border py-12 text-center">
          <BookIcon className="mx-auto size-12 text-muted-foreground/60" />
          <p className="mt-3 text-sm font-semibold text-foreground">No hay hojas en esta página</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Actualmente no se registran reclamaciones en este tramo de consulta.
          </p>
        </div>
      )}

      <ul className="mt-6 space-y-4">
        {claims.map((claim) => (
          <li
            key={claim.id}
            className="rounded-2xl border border-border bg-background p-5 transition-all hover:border-primary/30 hover:shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${
                    claim.details.kind === 'Queja'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {claim.details.kind}
                </span>
                <span className="font-mono text-sm font-bold text-foreground">{claim.code}</span>
              </div>

              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <ClockIcon className="size-3" />
                {new Date(claim.created_at).toLocaleString('es-PE', { timeZone: 'America/Lima' })} · Lima
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-foreground">{claim.details.name}</span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  claim.response_sent_at
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {claim.response_sent_at ? (
                  <>
                    <CheckIcon className="size-3 text-emerald-700" />
                    Respuesta registrada
                  </>
                ) : (
                  <>
                    <span className="size-1.5 rounded-full bg-amber-600 animate-pulse" />
                    Pendiente de respuesta
                  </>
                )}
              </span>
            </div>

            <p className="mt-2 text-xs text-muted-foreground">
              Copia por correo:{' '}
              <span className="font-medium text-foreground">
                {(
                  {
                    pending: 'pendiente de envío (requiere seguimiento)',
                    sent: 'aceptada por el servicio de correo; verificar entrega',
                    not_requested: 'sin correo indicado',
                  } as const
                )[claim.receipt_email_status]}
              </span>
            </p>

            <details className="mt-4 rounded-xl border border-border/80 bg-muted/20 p-4">
              <summary className="cursor-pointer text-xs font-bold text-primary hover:underline">
                Consultar hoja completa y datos del consumidor
              </summary>
              <div className="mt-4 pt-3 border-t border-border">
                <p className="mb-4 text-xs text-muted-foreground">
                  {claim.provider.name} · RUC {claim.provider.ruc} · {claim.provider.address}
                </p>
                <dl className="grid gap-3 sm:grid-cols-2">
                  {claimSheetEntries(claim.details).map(({ key, label, value }) => (
                    <div key={key} className="rounded-lg bg-background p-2.5 text-xs border border-border/60">
                      <dt className="font-semibold text-foreground">{label}</dt>
                      <dd className="mt-1 whitespace-pre-wrap break-words text-muted-foreground">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-4 rounded-lg bg-background p-3 border border-border/60 text-xs">
                  <p className="font-semibold text-foreground">Acciones del proveedor:</p>
                  <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                    {claim.provider_actions || 'Pendientes de registrar.'}
                  </p>
                </div>
                {claim.response_text && (
                  <div className="mt-3 rounded-lg bg-background p-3 border border-border/60 text-xs">
                    <p className="font-semibold text-foreground">Respuesta formal:</p>
                    <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                      {claim.response_text}
                    </p>
                  </div>
                )}
              </div>
            </details>
          </li>
        ))}
      </ul>

      <nav aria-label="Páginas del libro" className="mt-8 flex items-center justify-between border-t border-border pt-6 text-sm">
        <span className="text-xs text-muted-foreground">
          Página <strong className="text-foreground">{page + 1}</strong>
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={loading || page === 0}
            onClick={() => changePage(page - 1)}
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-40"
          >
            ← Anterior
          </button>
          <button
            type="button"
            disabled={loading || claims.length < 50}
            onClick={() => changePage(page + 1)}
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-40"
          >
            Siguiente →
          </button>
        </div>
      </nav>
    </section>
  )
}
