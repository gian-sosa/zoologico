import { Link } from 'react-router-dom'
import PhotoWall from '../components/PhotoWall'
import { ArrowRightIcon } from '../components/icons'
import { useVisitorPhotos } from '../features/community/useVisitorPhotos'
import PageHeader from '../components/PageHeader'

export default function CommunityPage() {
  const api = useVisitorPhotos()

  return (
    <main className="bg-background [&_:focus-visible]:outline-3">
      <div className="inner-container">
        <PageHeader title="Tu visita, en fotos" description="Comparte tus momentos favoritos del zoológico y descubre los recuerdos de nuestra comunidad." />

        <PhotoWall api={api} />

        <div className="mt-10 border-t border-border pt-5 text-sm text-muted-foreground">
          <Link to="/entradas" className="inline-flex min-h-11 items-center gap-2 rounded-lg font-semibold transition-colors hover:text-primary">
            ¿Aún no nos visitas? Horarios y tarifas
            <ArrowRightIcon />
          </Link>
        </div>
      </div>
    </main>
  )
}
