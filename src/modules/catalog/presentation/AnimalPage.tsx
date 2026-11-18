import { Navigate, useParams } from 'react-router-dom'
import { useCatalog } from '../application/index'
import VisitStatus from './VisitStatus'
import { visitState } from '../../../../shared/fauna.mjs'
import { enclosureNotice } from '../domain/index'
import '../../../features/catalog/catalog.css'
import AnimalProfileContent from './AnimalProfileContent'
import NotFoundPage from '../../../pages/NotFoundPage.tsx'

export default function AnimalPage() {
  const { slug } = useParams<{ slug: string }>()
  const catalog=useCatalog()
  const record=catalog.data.species.find(s=>s.slug===slug&&s.publication==='published')
  const animal=record?.profile

  if(catalog.source==='loading') return <main className="inner-container"><p role="status">Cargando ficha…</p></main>
  if(catalog.source==='error'&&!animal) return <main className="inner-container"><h1>No pudimos consultar esta ficha</h1><p role="alert" className="mt-4">{catalog.error}</p><button type="button" onClick={()=>void catalog.refresh()} className="inner-button mt-4">Reintentar</button></main>
  if (slug && !animal) return <NotFoundPage />
  if (!animal) return <Navigate to="/" replace />

  return (
    <main>
      <AnimalProfileContent animal={animal} version={record?.version} enclosureNumbers={catalog.data.enclosures.filter(e=>record?.enclosureIds.includes(e.id)).map(e=>e.n).sort((a,b)=>a-b)}>
          {record&&<div><VisitStatus status={visitState(record,catalog.data.enclosures,catalog.source!=='error')}/>
            {record.publicNotice&&<p className="mt-2">{record.publicNotice}</p>}
            <p className="mt-2 text-sm">{enclosureNotice(catalog.data.enclosures.filter(e=>record.enclosureIds.includes(e.id)))}</p>
          </div>}
          {catalog.error&&<p role="alert" className="mt-4">{catalog.error} <button type="button" onClick={()=>void catalog.refresh()} className="inner-link">Reintentar</button></p>}
      </AnimalProfileContent>
    </main>
  )
}
