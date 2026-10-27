import { Component } from 'react'
import type { ReactNode } from 'react'

/** No reintenta automáticamente: evita bucles cuando falta un chunk o hay un error de render. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="inner-container">
        <h1 className="font-heading text-3xl font-semibold">No pudimos mostrar esta página</h1>
        <p role="alert" className="mt-5 max-w-2xl text-muted-foreground">Ocurrió un error al cargar el contenido. Puedes recargar la página o volver al inicio. Si estabas completando un formulario, los datos no enviados podrían perderse al salir.</p>
        <div className="mt-6 flex flex-wrap gap-4">
          <button type="button" onClick={() => window.location.reload()} className="inner-button">Recargar página</button>
          <a href="/" className="inner-link">Volver al inicio</a>
        </div>
      </main>
    )
  }
}
