import { Link } from 'react-router-dom'
import { PawIcon } from '../components/icons'

export default function NotFoundPage() {
  return (
    <main className="inner-container not-found">
      <span className="grid size-16 place-items-center rounded-full bg-muted text-muted-foreground">
        <PawIcon className="size-8" />
      </span>
      <h1 className="mt-6 font-heading text-3xl font-bold text-foreground">Página no encontrada</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        Esta ruta del zoológico no existe. Vuelve al inicio para explorar a nuestros animales.
      </p>
      <Link to="/" className="inner-button mt-8">
        Volver al inicio
      </Link>
    </main>
  )
}
