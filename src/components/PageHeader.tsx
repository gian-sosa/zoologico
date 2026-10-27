import { memo } from 'react'

interface Props {
  title: string
  description: string
}

/** Encabezado de las páginas internas, alineado con la guía de inicio. */
function PageHeader({ title, description }: Props) {
  return (
    <header className="page-heading">
      <h1>
        {title}
      </h1>
      <p>{description}</p>
    </header>
  )
}

export default memo(PageHeader)
