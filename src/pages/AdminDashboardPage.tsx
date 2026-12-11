import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCatalog } from '../modules/catalog/application/index'
import { getParkingTypes, getTicketTypes } from '../modules/tariffs/application/index'
import TariffEditor from '../modules/tariffs/presentation/TariffEditor'
import { attachmentUrl } from '../modules/documents/application/index'
import { useDocumentRequests } from '../modules/documents/application/index'
import { useAuth } from '../modules/auth/application/index'
import { useTeam } from '../modules/team/application/useTeam'
import { getUserFullName } from '../features/auth/user-name'
import { roleLabel, isManager } from '../features/auth/roles'
import StaffManagement from '../modules/staff/presentation/StaffManagement'
import { formatDateES } from '../shared/format'
import {
  AlertCircleIcon,
  ArrowRightIcon,
  BookIcon,
  CheckIcon,
  ClockIcon,
  DashboardIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileTextIcon,
  InboxIcon,
  LogOutIcon,
  PawIcon,
  RefreshIcon,
  SearchIcon,
  ShieldCheckIcon,
  TicketIcon,
  TrashIcon,
  UserIcon,
  UsersIcon,
  XIcon,
} from '../components/icons'

const FaunaManager = lazy(() => import('../modules/catalog/presentation/FaunaManager'))
const ClaimsInbox = lazy(() => import('../modules/claims/presentation/ClaimsInbox'))
const TeamManager = lazy(() => import('../modules/team/presentation/TeamManager'))

type Tab = 'resumen' | 'animales' | 'entradas' | 'solicitudes' | 'reclamaciones' | 'nosotros' | 'personal' | 'cuenta'

interface TabConfig {
  id: Tab
  label: string
  shortLabel?: string
  icon: typeof DashboardIcon
  badge?: number | string | null
  description: string
}

interface MetricCardProps {
  title: string
  value: string | number
  hint: string
  icon: typeof DashboardIcon
  iconBg: string
  iconColor: string
  actionLabel: string
  onClick: () => void
  disabled?: boolean
}

function MetricCard({
  title,
  value,
  hint,
  icon: Icon,
  iconBg,
  iconColor,
  actionLabel,
  onClick,
  disabled = false,
}: MetricCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group relative flex flex-col justify-between rounded-2xl border border-border bg-card p-6 text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md focus-visible:outline-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-60"
    >
      <div>
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {title}
          </span>
          <div className={`flex size-10 items-center justify-center rounded-xl ${iconBg} ${iconColor} transition-transform duration-200 group-hover:scale-110`}>
            <Icon className="size-5" />
          </div>
        </div>
        <p className="mt-3 font-heading text-3xl font-bold tracking-tight text-foreground lg:text-4xl">
          {value}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      </div>
      <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-primary transition-colors group-hover:text-primary-hover">
        <span>{actionLabel}</span>
        <ArrowRightIcon className="size-3.5 transition-transform duration-200 group-hover:translate-x-1" />
      </div>
    </button>
  )
}

function ManagementDashboard() {
  const { user, role, logout, loggingOut, logoutError } = useAuth()
  const fullName = getUserFullName(user)
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('resumen')
  const [faunaEditing, setFaunaEditing] = useState(false)
  const [teamEditing, setTeamEditing] = useState(false)

  const catalog = useCatalog()
  const animals = catalog.data.species.filter((s) => s.publication === 'published').map((s) => s.profile)
  const { members: teamMembers } = useTeam()

  const {
    requests,
    total: requestsTotal,
    page: requestsPage,
    hasMore: moreRequests,
    loading: requestsLoading,
    error: requestsError,
    busy: requestsBusy,
    refresh: refreshRequests,
    changePage: changeRequestsPage,
    remove: removeRequests,
  } = useDocumentRequests()

  const [downloading, setDownloading] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [confirmClearRequests, setConfirmClearRequests] = useState<string[] | null>(null)
  const [deletingRequestId, setDeletingRequestId] = useState<string | null>(null)
  const [savingPrices, setSavingPrices] = useState(false)
  const [requestsSearch, setRequestsSearch] = useState('')
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (noticeTimer.current !== null) clearTimeout(noticeTimer.current)
    }
  }, [])

  const quizCount = animals.reduce((a, an) => a + an.quiz.length, 0)
  const tariffCount = useMemo(() => getTicketTypes().length + getParkingTypes().length, [])

  const initials = useMemo(() => {
    const parts = fullName.trim().split(/\s+/).filter(Boolean)
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    if (parts.length === 1 && parts[0].length >= 1) return parts[0].slice(0, 2).toUpperCase()
    return 'AD'
  }, [fullName])

  function flash(msg: string) {
    if (noticeTimer.current !== null) clearTimeout(noticeTimer.current)
    setNotice(msg)
    noticeTimer.current = setTimeout(() => setNotice(''), 7000)
  }

  async function handleDeleteRequest(id: string) {
    const result = await removeRequests([id])
    setDeletingRequestId(null)
    if (result) {
      flash(result.failed.length ? 'No se pudo eliminar la solicitud.' : 'Solicitud eliminada correctamente.')
    }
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
    } catch {
      flash('No se pudo descargar el adjunto.')
    } finally {
      setDownloading(null)
    }
  }

  async function handleClearRequests() {
    if (requestsBusy || requestsLoading) return
    if (!confirmClearRequests) {
      setConfirmClearRequests(requests.map(({ id }) => id))
      return
    }
    const result = await removeRequests(confirmClearRequests)
    setConfirmClearRequests(null)
    if (result) {
      flash(
        `${result.succeeded.length} documento(s) eliminado(s); ${result.failed.length} fallido(s). Solo se procesaron los de esta página.`
      )
    }
  }

  async function handleLogout() {
    const closed = await logout()
    navigate(closed ? '/' : '/administracion', { replace: true })
  }

  const isNavLocked = requestsBusy || savingPrices || faunaEditing || teamEditing

  const filteredRequests = useMemo(() => {
    const q = requestsSearch.trim().toLowerCase()
    if (!q) return requests
    return requests.filter(
      (r) =>
        r.subject?.toLowerCase().includes(q) ||
        r.name?.toLowerCase().includes(q) ||
        r.email?.toLowerCase().includes(q) ||
        r.institution?.toLowerCase().includes(q) ||
        r.document_number?.toLowerCase().includes(q) ||
        r.document_type?.toLowerCase().includes(q)
    )
  }, [requests, requestsSearch])

  const tabs: TabConfig[] = [
    {
      id: 'resumen',
      label: 'Resumen',
      icon: DashboardIcon,
      description: 'Panel de métricas y accesos rápidos',
    },
    {
      id: 'animales',
      label: 'Fauna',
      icon: PawIcon,
      badge: animals.length || undefined,
      description: 'Gestión de especies y recintos',
    },
    {
      id: 'entradas',
      label: 'Tarifas',
      icon: TicketIcon,
      badge: tariffCount || undefined,
      description: 'Precios de entradas y parqueo',
    },
    {
      id: 'solicitudes',
      label: 'Solicitudes',
      icon: InboxIcon,
      badge: requestsTotal ?? (requests.length || undefined),
      description: 'Bandeja de mesa de partes virtual',
    },
    {
      id: 'reclamaciones',
      label: 'Reclamaciones',
      icon: BookIcon,
      description: 'Hojas del libro de reclamaciones',
    },
    {
      id: 'nosotros',
      label: 'Nosotros',
      icon: UsersIcon,
      badge: teamMembers.length || undefined,
      description: 'Equipo institucional del zoológico',
    },
    ...(isManager(role)
      ? [
          {
            id: 'personal' as const,
            label: 'Personal',
            icon: ShieldCheckIcon,
            description: 'Gestión jerárquica y accesos del personal',
          },
        ]
      : []),
    {
      id: 'cuenta',
      label: 'Cuenta',
      icon: UserIcon,
      description: 'Perfil y sesión del administrador',
    },
  ]

  return (
    <main className="inner-container max-w-7xl">
      {/* Top Notification Toast / Notice */}
      {notice && (
        <div
          role="status"
          className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary-soft/80 px-5 py-3.5 text-sm font-medium text-foreground shadow-sm backdrop-blur-sm"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
              <CheckIcon className="size-3.5" />
            </span>
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Cerrar notificación"
            className="rounded-lg p-1 text-muted-foreground hover:bg-black/5 hover:text-foreground"
          >
            <XIcon className="size-4" />
          </button>
        </div>
      )}

      {logoutError && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-3 rounded-2xl border border-red-300 bg-red-50 px-5 py-3.5 text-sm font-medium text-red-800 shadow-sm"
        >
          <AlertCircleIcon className="size-5 shrink-0 text-red-600" />
          <span>{logoutError}</span>
        </div>
      )}

      {/* Main Executive Header */}
      <header className="rounded-3xl border border-border bg-gradient-to-br from-card via-card to-muted/40 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4 sm:gap-5">
            {/* User Initials Avatar */}
            <div
              className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-xl font-bold text-on-primary shadow-sm ring-4 ring-primary-soft/60"
              aria-hidden="true"
            >
              {initials}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
                  <span className="size-2 rounded-full bg-primary animate-pulse" />
                  Sesión activa
                </span>
                <span className="text-xs text-muted-foreground">Zoo Totorilla · Administración Central</span>
              </div>

              <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Panel de gestión
              </h1>

              <p className="mt-1.5 text-sm text-muted-foreground">
                Conectado como <strong className="font-semibold text-foreground">{fullName}</strong>{' '}
                <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {roleLabel(role)}
                </span>
              </p>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"
            >
              <ExternalLinkIcon className="size-4 text-muted-foreground" />
              <span>Ver sitio público</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-background px-4 py-2.5 text-sm font-semibold text-red-600 shadow-sm transition-colors hover:bg-red-50 hover:border-red-300 focus-visible:outline-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOutIcon className="size-4" />
              <span>{loggingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Modern Segmented Navigation Tabs */}
      <nav
        aria-label="Secciones del panel de gestión"
        className="mt-8 flex flex-wrap gap-2 rounded-2xl border border-border/80 bg-muted/50 p-2 backdrop-blur-sm"
      >
        {tabs.map((t) => {
          const Icon = t.icon
          const isActive = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              disabled={isNavLocked}
              aria-label={t.label}
              onClick={() => {
                setTab(t.id)
                setConfirmClearRequests(null)
                setDeletingRequestId(null)
              }}
              aria-pressed={isActive}
              title={t.description}
              className={`group flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 ${
                isActive
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-card text-muted-foreground hover:bg-card/90 hover:text-foreground'
              }`}
            >
              <Icon
                className={`size-4 transition-colors ${
                  isActive ? 'text-on-primary' : 'text-muted-foreground group-hover:text-foreground'
                }`}
              />
              <span className="font-semibold">{t.label}</span>
              {typeof t.badge !== 'undefined' && t.badge !== null && (
                <span
                  className={`ml-0.5 rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-on-primary'
                      : 'bg-muted text-muted-foreground group-hover:bg-muted/80 group-hover:text-foreground'
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* TAB 1: RESUMEN (OVERVIEW DASHBOARD) */}
      {tab === 'resumen' && (
        <div className="mt-8 space-y-8">
          {/* Welcome Info Banner */}
          <section className="relative overflow-hidden rounded-3xl border border-primary/20 bg-linear-to-r from-primary-soft/60 via-primary-soft/30 to-background p-6 sm:p-8">
            <div className="relative z-10 max-w-3xl">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                Centro de Operaciones
              </span>
              <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Bienvenido al Panel de Administración
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Supervisa y gestiona los recursos del Parque Zoológico Totorilla. Puedes actualizar las fichas
                educativas de fauna, modificar el tarifario oficial en tiempo real, tramitar expedientes de mesa
                de partes y responder oportunamente las hojas del libro de reclamaciones.
              </p>
            </div>
            <div className="absolute -right-8 -bottom-8 opacity-10 pointer-events-none" aria-hidden="true">
              <PawIcon className="size-64 text-primary" />
            </div>
          </section>

          {/* Interactive KPI Metrics Grid */}
          <section aria-label="Métricas principales">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-foreground">Métricas del zoológico</h3>
              <span className="text-xs text-muted-foreground">Haz clic en cualquier tarjeta para abrir la sección</span>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <MetricCard
                title="Fichas de fauna"
                value={animals.length}
                hint={`${quizCount} preguntas interactivas de trivia`}
                icon={PawIcon}
                iconBg="bg-emerald-100"
                iconColor="text-emerald-800"
                actionLabel="Gestionar especies y recintos"
                onClick={() => setTab('animales')}
                disabled={isNavLocked}
              />

              <MetricCard
                title="Tarifas activas"
                value={tariffCount}
                hint="Categorías de boletería y parqueo"
                icon={TicketIcon}
                iconBg="bg-amber-100"
                iconColor="text-amber-800"
                actionLabel="Actualizar tarifario vigente"
                onClick={() => setTab('entradas')}
                disabled={isNavLocked}
              />

              <MetricCard
                title="Mesa de partes"
                value={requestsTotal === null ? '—' : String(requestsTotal)}
                hint="Documentos recibidos por ciudadanos"
                icon={InboxIcon}
                iconBg="bg-blue-100"
                iconColor="text-blue-800"
                actionLabel="Revisar solicitudes oficiales"
                onClick={() => setTab('solicitudes')}
                disabled={isNavLocked}
              />

              <MetricCard
                title="Libro de reclamaciones"
                value="INDECOPI"
                hint="Plazo de respuesta: 15 días hábiles"
                icon={BookIcon}
                iconBg="bg-purple-100"
                iconColor="text-purple-800"
                actionLabel="Consultar hojas de reclamo"
                onClick={() => setTab('reclamaciones')}
                disabled={isNavLocked}
              />

              <MetricCard
                title="Equipo institucional"
                value={teamMembers.length}
                hint="Integrantes y perfiles públicos"
                icon={UsersIcon}
                iconBg="bg-teal-100"
                iconColor="text-teal-800"
                actionLabel="Administrar personal y directiva"
                onClick={() => setTab('nosotros')}
                disabled={isNavLocked}
              />

              <MetricCard
                title="Sesión y seguridad"
                value="Activa"
                hint="Credenciales y auditoría del sistema"
                icon={ShieldCheckIcon}
                iconBg="bg-slate-100"
                iconColor="text-slate-800"
                actionLabel="Ver detalles de mi cuenta"
                onClick={() => setTab('cuenta')}
                disabled={isNavLocked}
              />
            </div>
          </section>

          {/* Quick Actions Bar */}
          <section
            aria-label="Accesos rápidos directos"
            className="rounded-3xl border border-border bg-card p-6 sm:p-8"
          >
            <h3 className="font-heading text-lg font-bold text-foreground">Accesos y tareas frecuentes</h3>
            <p className="mt-1 text-xs text-muted-foreground">Atajos directos para las tareas administrativas más comunes</p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              <button
                type="button"
                onClick={() => setTab('animales')}
                disabled={isNavLocked}
                className="flex items-center gap-3 rounded-xl border border-border bg-background p-4 text-left transition-colors hover:border-primary/50 hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                  <PawIcon className="size-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Catálogo de Fauna</p>
                  <p className="text-xs text-muted-foreground">Editar especies, fotos y preguntas</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTab('entradas')}
                disabled={isNavLocked}
                className="flex items-center gap-3 rounded-xl border border-border bg-background p-4 text-left transition-colors hover:border-primary/50 hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                  <TicketIcon className="size-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Modificar Precios</p>
                  <p className="text-xs text-muted-foreground">Actualizar tarifas de ingreso y parqueo</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTab('solicitudes')}
                disabled={isNavLocked}
                className="flex items-center gap-3 rounded-xl border border-border bg-background p-4 text-left transition-colors hover:border-primary/50 hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-800">
                  <InboxIcon className="size-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Mesa de Partes</p>
                  <p className="text-xs text-muted-foreground">Descargar solicitudes y anexos PDF</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTab('reclamaciones')}
                disabled={isNavLocked}
                className="flex items-center gap-3 rounded-xl border border-border bg-background p-4 text-left transition-colors hover:border-primary/50 hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-purple-800">
                  <BookIcon className="size-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Libro de Reclamaciones</p>
                  <p className="text-xs text-muted-foreground">Consultar expedientes ciudadanos</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTab('nosotros')}
                disabled={isNavLocked}
                className="flex items-center gap-3 rounded-xl border border-border bg-background p-4 text-left transition-colors hover:border-primary/50 hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-800">
                  <UsersIcon className="size-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Equipo Institucional</p>
                  <p className="text-xs text-muted-foreground">Gestionar perfiles en /nosotros</p>
                </div>
              </button>

              <Link
                to="/explorar"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl border border-border bg-background p-4 text-left transition-colors hover:border-primary/50 hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                  <ExternalLinkIcon className="size-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Mapa Interactivo</p>
                  <p className="text-xs text-muted-foreground">Ver mapa público y recintos</p>
                </div>
              </Link>
            </div>
          </section>

          {/* Operational Guidelines & System Reference */}
          <section className="grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center gap-2 text-primary font-semibold text-sm">
                <FileTextIcon className="size-4" />
                <span>Mesa de Partes Virtual</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Los documentos y anexos en formato PDF son de carácter confidencial e institucional. Descarga
                únicamente expedientes remitidos por fuentes autorizadas.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center gap-2 text-primary font-semibold text-sm">
                <TicketIcon className="size-4" />
                <span>Política de Tarifas</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Las entradas y el estacionamiento se cobran en boletería física y en efectivo. Fijar un precio
                en S/ 0 lo publica automáticamente en la web con la etiqueta GRATIS.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center gap-2 text-primary font-semibold text-sm">
                <ClockIcon className="size-4" />
                <span>Normativa INDECOPI</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Toda hoja de reclamación debe responderse formalmente dentro del plazo perentorio de 15 días
                hábiles, conforme al Código de Protección y Defensa del Consumidor.
              </p>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: TARIFAS */}
      <div hidden={tab !== 'entradas'}>
        <TariffEditor onBusyChange={setSavingPrices} />
      </div>

      {/* TAB 3: SOLICITUDES (MESA DE PARTES) */}
      {tab === 'solicitudes' && (
        <section
          aria-label="Solicitudes de mesa de partes"
          aria-busy={requestsLoading || requestsBusy}
          className="mt-8 rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm"
        >
          {/* Header & Controls */}
          <div className="flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                  Mesa de Partes Virtual
                </span>
                {requestsTotal !== null && (
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
                    {requestsTotal} {requestsTotal === 1 ? 'expediente' : 'expedientes'}
                  </span>
                )}
              </div>
              <h2 className="mt-2 font-heading text-2xl font-semibold tracking-tight text-foreground">
                Expedientes y solicitudes recibidas
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={requestsLoading || requestsBusy}
                onClick={() => {
                  setConfirmClearRequests(null)
                  void refreshRequests()
                }}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40"
              >
                <RefreshIcon className={`size-3.5 ${requestsLoading ? 'animate-spin' : ''}`} />
                <span>Actualizar</span>
              </button>

              <button
                type="button"
                onClick={handleClearRequests}
                disabled={requests.length === 0 || requestsLoading || requestsBusy || Boolean(requestsError)}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-40 ${
                  confirmClearRequests
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                }`}
              >
                <TrashIcon className="size-3.5" />
                <span>
                  {requestsBusy
                    ? 'Eliminando…'
                    : confirmClearRequests
                    ? `Confirmar (${confirmClearRequests.length})`
                    : 'Vaciar página'}
                </span>
              </button>

              {confirmClearRequests && (
                <button
                  type="button"
                  disabled={requestsBusy}
                  onClick={() => setConfirmClearRequests(null)}
                  className="min-h-10 rounded-xl border border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted"
                >
                  Cancelar
                </button>
              )}
            </div>
          </div>

          {/* Search & Count */}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full max-w-md">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted-foreground">
                <SearchIcon className="size-4" />
              </div>
              <input
                type="search"
                value={requestsSearch}
                onChange={(e) => setRequestsSearch(e.target.value)}
                placeholder="Buscar por remitente, asunto o institución…"
                className="min-h-10 w-full rounded-xl border border-border bg-background py-2 pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              {requestsSearch && (
                <button
                  type="button"
                  onClick={() => setRequestsSearch('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground hover:text-foreground"
                >
                  <XIcon className="size-4" />
                </button>
              )}
            </div>

            <p className="text-xs font-medium text-muted-foreground tabular-nums">
              Mostrando {filteredRequests.length} de {requests.length}
            </p>
          </div>

          {/* Error & Loading Messages */}
          {requestsError && (
            <div role="alert" className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-800">
              {requestsError}
            </div>
          )}

          {requestsLoading && (
            <div role="status" className="mt-6 flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <RefreshIcon className="size-4 animate-spin text-primary" />
              <span>Cargando expedientes…</span>
            </div>
          )}

          {/* Empty States */}
          {!requestsLoading && !requestsError && requests.length === 0 && (
            <div className="mt-8 rounded-2xl border border-dashed border-border py-12 text-center">
              <InboxIcon className="mx-auto size-12 text-muted-foreground/60" />
              <p className="mt-3 text-sm font-semibold text-foreground">No hay solicitudes registradas</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Las nuevas solicitudes aparecerán aquí automáticamente.
              </p>
            </div>
          )}

          {!requestsLoading && !requestsError && requests.length > 0 && filteredRequests.length === 0 && (
            <div className="mt-6 rounded-2xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
              Sin resultados para “{requestsSearch}”.
            </div>
          )}

          {/* Requests List */}
          {!requestsLoading && filteredRequests.length > 0 && (
            <ul className="mt-5 space-y-3.5">
              {filteredRequests.map((r) => {
                const isDeleting = deletingRequestId === r.id
                const docNum = r.document_number
                  ? (/^n[º°]/i.test(r.document_number.trim()) ? r.document_number.trim() : `Nº ${r.document_number.trim()}`)
                  : ''

                return (
                  <li
                    key={r.id}
                    className="rounded-2xl border border-border/80 bg-background/60 p-5 transition-colors hover:border-primary/30 hover:bg-background"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1 space-y-2.5">
                        {/* Meta Badges */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                            {r.document_type || 'DOCUMENTO'}
                          </span>
                          {docNum && (
                            <span className="rounded-lg bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                              {docNum}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <ClockIcon className="size-3.5" />
                            {formatDateES(r.createdAt)}
                          </span>
                        </div>

                        {/* Subject & Sender */}
                        <div>
                          <h3 className="font-heading text-lg font-semibold text-foreground">
                            {r.subject}
                          </h3>
                          <p className="mt-0.5 text-sm font-medium text-foreground/90">
                            {r.name}
                            {r.institution && (
                              <span className="font-normal text-muted-foreground"> · {r.institution}</span>
                            )}
                          </p>
                        </div>

                        {/* Message */}
                        {r.message && (
                          <p className="rounded-xl bg-muted/50 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                            “{r.message}”
                          </p>
                        )}

                        {/* Compact Contact & Visit Chips */}
                        <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
                          <a
                            href={`mailto:${r.email}`}
                            className="inline-flex items-center rounded-lg border border-border/80 bg-card px-2.5 py-1 font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                          >
                            {r.email}
                          </a>
                          {r.phone && (
                            <a
                              href={`tel:${r.phone}`}
                              className="inline-flex items-center rounded-lg border border-border/80 bg-card px-2.5 py-1 font-medium text-foreground tabular-nums transition-colors hover:border-primary/40 hover:text-primary"
                            >
                              {r.phone}
                            </a>
                          )}
                          {r.visitDate && (
                            <span className="inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 font-medium text-blue-900">
                              Visita: {formatDateES(r.visitDate)}{r.students ? ` · ${r.students} est.` : ''}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Actions Column */}
                      <div className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:flex-col sm:items-end sm:self-start">
                        {r.attachment_path && (
                          <button
                            type="button"
                            disabled={downloading !== null}
                            onClick={() => {
                              void handleDownloadDocument(r.id, r.attachment_path!)
                            }}
                            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-xs transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
                          >
                            <DownloadIcon className="size-3.5" />
                            <span>{downloading === r.id ? 'Descargando…' : 'Descargar PDF'}</span>
                          </button>
                        )}

                        {isDeleting ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={requestsBusy}
                              onClick={() => handleDeleteRequest(r.id)}
                              className="min-h-9 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingRequestId(null)}
                              className="min-h-9 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeletingRequestId(r.id)}
                            disabled={requestsBusy || requestsLoading}
                            aria-label={`Eliminar solicitud ${r.id}`}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-red-600"
                          >
                            <TrashIcon className="size-3.5" />
                            <span>Eliminar</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          {/* Pagination Navigation */}
          <nav
            aria-label="Paginación de solicitudes"
            className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6"
          >
            <div className="text-xs text-muted-foreground">
              Página <strong className="text-foreground">{requestsPage + 1}</strong>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={requestsPage === 0 || requestsLoading || requestsBusy}
                onClick={() => {
                  setConfirmClearRequests(null)
                  changeRequestsPage(requestsPage - 1)
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-40"
              >
                <span>← Anterior</span>
              </button>

              <button
                type="button"
                disabled={!moreRequests || requestsLoading || requestsBusy}
                onClick={() => {
                  setConfirmClearRequests(null)
                  changeRequestsPage(requestsPage + 1)
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-40"
              >
                <span>Siguiente →</span>
              </button>
            </div>
          </nav>
        </section>
      )}

      {/* TABS: RECLAMACIONES, NOSOTROS, FAUNA */}
      <Suspense
        fallback={
          <div role="status" className="mt-8 flex items-center justify-center gap-3 rounded-3xl border border-border bg-card p-12 text-sm text-muted-foreground">
            <RefreshIcon className="size-5 animate-spin text-primary" />
            <span>Cargando sección del panel de gestión…</span>
          </div>
        }
      >
        {tab === 'reclamaciones' && <ClaimsInbox />}
        {tab === 'nosotros' && <TeamManager onEditingChange={setTeamEditing} />}
        {tab === 'animales' && <FaunaManager onEditingChange={setFaunaEditing} />}
      </Suspense>

      {/* TAB: PERSONAL (STAFF & HIERARCHY MANAGEMENT) */}
      {tab === 'personal' && isManager(role) && (
        <section aria-label="Gestión de personal y jerarquía" className="mt-8">
          <StaffManagement role={role} />
        </section>
      )}

      {/* TAB 7: CUENTA (PROFILE & SESSION SETTINGS) */}
      {tab === 'cuenta' && (
        <section
          aria-label="Información de la cuenta"
          className="mt-8 max-w-2xl rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm"
        >
          <div className="flex items-center gap-4 border-b border-border pb-6">
            <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-2xl font-bold text-on-primary shadow-sm ring-4 ring-primary-soft">
              {initials}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  {roleLabel(role)}
                </span>
                <span className="text-xs text-muted-foreground">Sesión local activa</span>
              </div>
              <h2 className="mt-1 font-heading text-xl font-bold text-foreground sm:text-2xl">
                {fullName}
              </h2>
              <p className="text-xs text-muted-foreground">{user?.email ?? 'Acceso administrativo'}</p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-border/80 bg-muted/30 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Detalles del acceso
              </h3>
              <dl className="mt-3 space-y-2.5 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Usuario</dt>
                  <dd className="font-semibold text-foreground text-right">{fullName}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Rol en el sistema</dt>
                  <dd className="font-semibold text-foreground text-right">{roleLabel(role)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Permisos</dt>
                  <dd className="font-semibold text-emerald-700">Fauna, Tarifas, Solicitudes, Reclamos, Equipo</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Seguridad</dt>
                  <dd className="font-semibold text-foreground">Supabase RLS + JWT verificado</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-900">
              <strong className="block font-semibold mb-1">Recomendaciones de seguridad:</strong>
              La sesión se mantiene autenticada en este navegador. Si estás trabajando desde un equipo compartido,
              recuerda cerrar la sesión al finalizar tus actividades y no compartas tus credenciales de acceso.
            </div>

            <div className="pt-2 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LogOutIcon className="size-4" />
                <span>{loggingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}</span>
              </button>

              <Link
                to="/"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
              >
                <span>Volver a la portada pública</span>
              </Link>
            </div>
          </div>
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
