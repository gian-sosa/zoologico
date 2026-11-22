import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCatalog } from '../modules/catalog/application/index'
import { getParkingTypes, getTicketTypes } from '../modules/tariffs/application/index'
import TariffEditor from '../modules/tariffs/presentation/TariffEditor'
import { useVisitorPhotos } from '../modules/photos/application/index'
import { attachmentUrl } from '../modules/documents/application/index'
import { useDocumentRequests } from '../modules/documents/application/index'
import { useAuth } from '../modules/auth/application/index'
import { getUserFullName } from '../features/auth/user-name'
import { roleLabel, isManager } from '../features/auth/roles'
import StaffManagement from '../modules/staff/presentation/StaffManagement'
import { formatDateES } from '../shared/format'

const FaunaManager = lazy(() => import('../modules/catalog/presentation/FaunaManager'))
const ClaimsInbox = lazy(() => import('../modules/claims/presentation/ClaimsInbox'))

type Tab = 'resumen' | 'entradas' | 'solicitudes' | 'reclamaciones' | 'comunidad' | 'animales' | 'personal' | 'cuenta'

const TABS: { id: Tab; label: string }[] = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'entradas', label: 'Tarifas' },
  { id: 'solicitudes', label: 'Solicitudes' },
  { id: 'reclamaciones', label: 'Reclamaciones' },
  { id: 'comunidad', label: 'Blog' },
  { id: 'animales', label: 'Fauna' },
  { id: 'personal', label: 'Personal' },
  { id: 'cuenta', label: 'Cuenta' },
]

function Card({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-6 text-center">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-2 font-heading text-3xl font-bold text-foreground">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function ManagementDashboard() {
  const { user, role, logout, loggingOut, logoutError } = useAuth()
  const fullName = getUserFullName(user)
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('resumen')
  const [faunaEditing,setFaunaEditing]=useState(false)
  const catalog=useCatalog()
  const animals=catalog.data.species.filter(s=>s.publication==='published').map(s=>s.profile)
  const { photos, total: photosTotal, moderatePhoto, moderatePhotos, moderating: photosBusy, error: photosError, notice: photosNotice, refresh: refreshPhotos,
    page: photosPage, hasMore: morePhotos, changePage: changePhotosPage, loading: photosLoading } = useVisitorPhotos(true)
  const { requests, total: requestsTotal, page: requestsPage, hasMore: moreRequests, loading: requestsLoading,
    error: requestsError, busy: requestsBusy, refresh: refreshRequests, changePage: changeRequestsPage, remove: removeRequests } = useDocumentRequests()
  const [downloading, setDownloading] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [confirmClearPhotos, setConfirmClearPhotos] = useState<string[] | null>(null)
  const [confirmClearRequests, setConfirmClearRequests] = useState<string[] | null>(null)
  const [savingPrices, setSavingPrices] = useState(false)
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    return () => { if (noticeTimer.current !== null) clearTimeout(noticeTimer.current) }
  }, [])

  const quizCount = animals.reduce((a, an) => a + an.quiz.length, 0)
  const tariffCount = useMemo(() => getTicketTypes().length + getParkingTypes().length, [])

  function flash(msg: string) {
    if (noticeTimer.current !== null) clearTimeout(noticeTimer.current)
    setNotice(msg)
    noticeTimer.current = setTimeout(() => setNotice(''), 7000)
  }

  function handleDeletePhoto(id: string) {
    void moderatePhoto(id, 'approve-delete')
  }

  async function handleClearPhotos() {
    if (photosBusy || photosLoading) return
    if (!confirmClearPhotos) {
      setConfirmClearPhotos(photos.map(({ id }) => id))
      return
    }
    const result = await moderatePhotos(confirmClearPhotos, 'approve-delete')
    setConfirmClearPhotos(null)
    if (result) flash(`${result.succeeded.length} foto(s) eliminada(s); ${result.failed.length} operación(es) fallida(s).`)
  }

  async function handleDeleteRequest(id: string) {
    const result = await removeRequests([id])
    if (result) flash(result.failed.length ? 'No se pudo eliminar la solicitud.' : 'Solicitud eliminada.')
  }

  async function handleDownloadDocument(id: string, path: string) {
    setDownloading(id)
    try {
      const url = await attachmentUrl(path)
      const link = document.createElement('a')
      link.href = url
      link.download = 'documento.pdf'
      link.rel = 'noopener noreferrer'
      link.click()
    } catch { flash('No se pudo descargar el adjunto.') }
    finally { setDownloading(null) }
  }

  async function handleClearRequests() {
    if (requestsBusy || requestsLoading) return
    if (!confirmClearRequests) {
      setConfirmClearRequests(requests.map(({ id }) => id))
      return
    }
    const result = await removeRequests(confirmClearRequests)
    setConfirmClearRequests(null)
    if (result) flash(`${result.succeeded.length} documento(s) eliminado(s); ${result.failed.length} operación(es) fallida(s). Solo se procesaron los documentos seleccionados de esta página.`)
  }

  async function handleLogout() {
    const closed = await logout()
    navigate(closed ? '/' : '/administracion', { replace: true })
  }

  return (
    <main className="inner-container">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="mt-2 font-heading text-4xl font-bold tracking-tight text-foreground">
            Panel de gestión
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Hola <strong className="text-foreground">{fullName}</strong> · {roleLabel(role)}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="shrink-0 cursor-pointer rounded-full border border-border bg-card px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
        >
          {loggingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </button>
      </header>

      {logoutError && <p role="alert" className="mt-5 text-sm text-red-700">{logoutError}</p>}

      {/* Tabs */}
      <nav aria-label="Secciones del panel" className="admin-tabs mt-8 flex flex-wrap gap-2">
        {TABS.filter(t => t.id !== 'personal' || isManager(role)).map((t) => (
          <button
            key={t.id}
            type="button"
            disabled={requestsBusy || photosBusy || savingPrices || faunaEditing}
            onClick={() => {
              setTab(t.id)
              setConfirmClearPhotos(null)
              setConfirmClearRequests(null)
            }}
            aria-pressed={tab === t.id}
            className={`cursor-pointer rounded-full px-5 py-2.5 text-sm font-medium transition-colors ${
              tab === t.id ? 'bg-primary text-on-primary' : 'bg-card text-muted-foreground hover:bg-muted'
            } border border-border`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {notice && (
        <p role="status" className="mt-4 rounded-2xl border border-primary/30 bg-primary-soft px-5 py-3 text-sm font-medium text-foreground">
          {notice}
        </p>
      )}

      {tab === 'resumen' && (
        <section aria-label="Resumen" className="admin-summary mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Card label="Fichas de fauna" value={String(animals.length)} hint={`${quizCount} preguntas de quiz`} />
          <Card label="Tarifas" value={String(tariffCount)} hint="Categorías en el tarifario" />
          <Card label="Solicitudes" value={requestsTotal === null ? '—' : String(requestsTotal)} hint="Total de documentos recibidos" />
          <Card label="Fotos" value={photosTotal === null ? '—' : String(photosTotal)} hint="Total en la bandeja de moderación" />
        </section>
      )}

      <div hidden={tab !== 'entradas'}>
        <TariffEditor onBusyChange={setSavingPrices} />
      </div>

      {tab === 'solicitudes' && (
        <section aria-label="Solicitudes de mesa de partes" aria-busy={requestsLoading || requestsBusy} className="mt-6 rounded-3xl border border-border bg-card p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-semibold text-foreground">
                Mesa de Partes · Página {requestsPage + 1}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Documentos recibidos. Los adjuntos son privados; descárgalos solo si confías en su procedencia.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClearRequests}
              disabled={requests.length === 0 || requestsLoading || requestsBusy || Boolean(requestsError)}
              className="cursor-pointer rounded-full border border-red-300 bg-background px-5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {requestsBusy ? 'Eliminando documentos…' : confirmClearRequests ? `Confirma: eliminar ${confirmClearRequests.length} documentos` : 'Eliminar documentos de esta página'}
            </button>
          </div>
          {confirmClearRequests && <button type="button" disabled={requestsBusy} onClick={() => setConfirmClearRequests(null)} className="text-action mt-3 min-h-11 px-3 text-sm text-primary">Cancelar eliminación</button>}
          <nav aria-label="Páginas de solicitudes" className="mt-4 flex flex-wrap items-center gap-4 text-sm">
            <button type="button" disabled={requestsPage === 0 || requestsLoading || requestsBusy} onClick={() => { setConfirmClearRequests(null); changeRequestsPage(requestsPage - 1) }} className="min-h-11 text-primary disabled:opacity-40">Anterior</button>
            <button type="button" disabled={!moreRequests || requestsLoading || requestsBusy} onClick={() => { setConfirmClearRequests(null); changeRequestsPage(requestsPage + 1) }} className="min-h-11 text-primary disabled:opacity-40">Siguiente</button>
            <button type="button" disabled={requestsLoading || requestsBusy} onClick={() => { setConfirmClearRequests(null); void refreshRequests() }} className="min-h-11 text-primary disabled:opacity-40">Actualizar bandeja</button>
          </nav>
          <p className="mt-2 text-sm text-muted-foreground">{requests.length} documentos cargados{requestsTotal !== null && ` de ${requestsTotal} en total`}.</p>
          {requestsError && <p role="alert" className="mt-3 text-sm text-red-700">{requestsError}</p>}
          {requestsLoading && <p role="status" className="mt-3 text-sm text-muted-foreground">Cargando documentos…</p>}
          {!requestsLoading && !requestsError && requests.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Aún no hay solicitudes registradas.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {requests.map((r) => (
                <li key={r.id} className="rounded-2xl border border-border bg-background px-5 py-4 text-sm">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="font-semibold text-foreground">
                         {r.subject} <span className="font-normal text-muted-foreground">· {r.document_type}{r.document_number ? ` ${r.document_number}` : ''}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                         {r.name}{r.institution ? ` · ${r.institution}` : ''} · {r.email}{r.phone ? ` · ${r.phone}` : ''}
                       </p>
                       <p className="mt-1 break-all text-xs text-muted-foreground">Registro: {r.id} · Recibido: {formatDateES(r.createdAt)}</p>
                       {r.visitDate && <p className="mt-1 text-xs text-muted-foreground">Presentación educativa anterior · Visita: {formatDateES(r.visitDate)}{r.students ? ` · ${r.students} estudiantes` : ''}</p>}
                      {r.message && (
                         <p className="mt-1.5 whitespace-pre-wrap wrap-break-words text-xs leading-relaxed text-muted-foreground">
                          “{r.message}”
                        </p>
                       )}
                       {r.attachment_path && <button type="button" disabled={downloading !== null} onClick={() => { void handleDownloadDocument(r.id, r.attachment_path!) }} className="mt-3 min-h-11 cursor-pointer rounded-full border border-border px-4 text-xs font-semibold text-primary disabled:opacity-50">{downloading === r.id ? 'Preparando descarga…' : 'Descargar documento PDF'}</button>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteRequest(r.id)}
                      disabled={requestsBusy || requestsLoading}
                      aria-label={`Eliminar solicitud ${r.id}`}
                      className="shrink-0 cursor-pointer rounded-full border border-border px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                    >
                      Eliminar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === 'comunidad' && (
        <section aria-label="Moderación del muro" className="mt-6 rounded-3xl border border-border bg-card p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-semibold text-foreground">
               Fotos de visitantes · página {photosPage + 1} ({photos.length} cargadas{photosTotal !== null && ` de ${photosTotal}`})
            </h2>
            <button
              type="button"
              onClick={handleClearPhotos}
              disabled={photos.length === 0 || photosBusy || photosLoading || Boolean(photosError)}
              className="cursor-pointer rounded-full border border-red-300 bg-background px-5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {photosBusy ? 'Procesando fotos…' : confirmClearPhotos ? `Confirma: eliminar ${confirmClearPhotos.length} fotos` : 'Eliminar fotos cargadas'}
            </button>
          </div>
          {confirmClearPhotos && <button type="button" disabled={photosBusy} onClick={() => setConfirmClearPhotos(null)} className="text-action mt-3 min-h-11 px-3 text-sm text-primary">Cancelar eliminación</button>}
          <button type="button" disabled={photosBusy || photosLoading} onClick={() => { setConfirmClearPhotos(null); void refreshPhotos() }} className="mt-3 cursor-pointer text-sm font-semibold text-primary">Actualizar revisión</button>
          {photosError && <p role="alert" className="mt-4 text-sm text-red-600">{photosError}</p>}
          {photosNotice && <p role="status" className="mt-3 text-sm text-primary">{photosNotice}</p>}
          <nav aria-label="Páginas de moderación" className="mt-4 flex gap-4 text-sm">
            <button type="button" disabled={photosPage === 0 || photosLoading || photosBusy} onClick={() => { setConfirmClearPhotos(null); changePhotosPage(photosPage - 1) }} className="cursor-pointer text-primary disabled:opacity-40">Anterior</button>
            <button type="button" disabled={!morePhotos || photosLoading || photosBusy} onClick={() => { setConfirmClearPhotos(null); changePhotosPage(photosPage + 1) }} className="cursor-pointer text-primary disabled:opacity-40">Siguiente</button>
          </nav>
          {photosLoading && <p role="status" className="mt-4 text-sm text-muted-foreground">Cargando fotos…</p>}
          {!photosLoading && !photosError && photos.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">El muro está vacío.</p>
          ) : (
            <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {photos.map((p) => (
                <li key={p.id} className="overflow-hidden rounded-2xl border border-border bg-background">
                  {p.url ? <img src={p.url} alt={`Foto de ${p.author}`} loading="lazy" className="aspect-square w-full object-cover" />
                    : <p className="grid aspect-square place-items-center p-4 text-sm text-muted-foreground">Archivo no disponible; reintenta su eliminación.</p>}
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                    <span className="truncate text-xs text-muted-foreground">{p.author}</span>
                    <span className="text-xs font-semibold">{({ pending: 'Pendiente', published: 'Publicada', rejected: 'Rechazada', deleting: 'Eliminación en curso' })[p.status]}</span>
                    {p.status === 'pending' && <div className="flex gap-2">
                      <button type="button" disabled={photosBusy || photosLoading} onClick={() => { void moderatePhoto(p.id, 'approve') }} className="cursor-pointer rounded-full bg-primary px-3 py-2 text-xs text-white">Aprobar</button>
                      <button type="button" disabled={photosBusy || photosLoading} onClick={() => { void moderatePhoto(p.id, 'reject') }} className="cursor-pointer rounded-full border border-border px-3 py-2 text-xs text-red-600">Rechazar</button>
                    </div>}
                    {p.deletion_requested && <div className="w-full text-xs">
                      <p className="mb-2 font-semibold">El propietario solicita eliminar esta foto.</p>
                      <button type="button" disabled={photosBusy || photosLoading} onClick={() => { void moderatePhoto(p.id, 'approve-delete') }} className="mr-2 cursor-pointer text-red-600">Aprobar eliminación</button>
                      <button type="button" disabled={photosBusy || photosLoading} onClick={() => { void moderatePhoto(p.id, 'reject-delete') }} className="cursor-pointer text-primary">Rechazar eliminación</button>
                    </div>}
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(p.id)}
                      disabled={photosBusy || photosLoading}
                      aria-label={`Aprobar eliminación de foto de ${p.author}`}
                      className="shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                    >
                      Eliminar como administrador
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <Suspense fallback={<p role="status" className="mt-6 text-sm text-muted-foreground">Cargando sección del panel…</p>}>
        {tab === 'reclamaciones' && <ClaimsInbox />}
        {tab === 'animales' && <FaunaManager onEditingChange={setFaunaEditing}/>}
      </Suspense>

      {tab === 'personal' && isManager(role) && <StaffManagement role={role} />}

      {tab === 'cuenta' && (
        <section aria-label="Cuenta" className="mt-6 max-w-md rounded-3xl border border-border bg-card p-6 sm:p-8">
          <h2 className="font-heading text-lg font-semibold text-foreground">Sesión actual</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Usuario</dt>
              <dd className="min-w-0 wrap-break-words text-right font-semibold text-foreground">{fullName}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Rol</dt>
              <dd className="font-semibold text-foreground">{roleLabel(role)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            La sesión se guarda en este navegador y su vigencia depende de la configuración de autenticación. Cierra sesión al terminar y no compartas este acceso.
          </p>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="mt-4 w-full cursor-pointer rounded-full bg-primary px-6 py-3 text-sm font-semibold text-on-primary transition-opacity hover:opacity-90"
          >
            {loggingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
          </button>
        </section>
      )}
    </main>
  )
}

function CollaboratorDashboard() {
  const { role, user, logout, loggingOut } = useAuth()
  const navigate = useNavigate()
  return (
    <main className="inner-container py-10">
      <section className="max-w-2xl rounded-3xl border border-border bg-card p-6 sm:p-9">
        <h1 className="font-heading text-3xl font-bold text-foreground">Acceso del personal</h1>
        <p className="mt-3 text-muted-foreground">Bienvenido, {getUserFullName(user)}.</p>
        <p className="mt-2 text-sm text-muted-foreground">Tu rol es <strong>{roleLabel(role)}</strong>. Las funciones administrativas están reservadas para los administradores del zoológico. Las funciones específicas de colaboradores se habilitarán cuando estén definidas.</p>
        <p className="mt-5 text-sm text-foreground">Cuenta: {user?.email}</p>
        <button type="button" disabled={loggingOut} className="mt-6 rounded-full bg-primary px-6 py-3 text-on-primary" onClick={async () => {
          if (await logout()) navigate('/', { replace: true })
        }}>{loggingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}</button>
      </section>
    </main>
  )
}

export default function AdminDashboardPage() {
  const { role } = useAuth()
  return role === 'colaborador' ? <CollaboratorDashboard/> : <ManagementDashboard/>
}
