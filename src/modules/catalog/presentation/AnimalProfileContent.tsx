import { useId } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Animal } from '../../../features/animals/animals.data.ts'
import { animalImageSrc } from '../../../features/animals/animals.media.ts'
import AnimalSound from '../../../components/AnimalSound.tsx'
import { DOMESTIC_STATUS, UICN_OPTIONS, uicnCategory, uicnReference } from '../../../features/animals/uicn'
import FlipFact from '../../../components/FlipFact.tsx'
import Quiz from '../../../components/Quiz.tsx'
import SpeciesDistribution from './SpeciesDistribution'
import '../../../styles/discovery-pages.css'
import './AnimalProfileContent.css'

/** Contenido compartido por la ficha pública y su previsualización administrativa. */
export default function AnimalProfileContent({ animal, version = 0, children, preview = false, enclosureNumbers = [] }: {
  animal: Animal
  version?: number
  children?: ReactNode
  preview?: boolean
  enclosureNumbers?: readonly number[]
}) {
  const id = useId()
  const Heading = preview ? 'h3' : 'h1'
  const reference = uicnReference(animal)
  const classification = animal.statusLevel === 'domestico' ? DOMESTIC_STATUS : UICN_OPTIONS[uicnCategory(animal)]
  return <article className={`discovery-page species-profile${preview ? ' species-profile--preview' : ''}`}>
    <section className="species-profile-intro" aria-labelledby={`${id}-animal`}>
      <div className="species-container">
        {!preview && <Link to="/explorar#fauna" className="species-return">Volver a Explorar</Link>}
        <div className={`species-sheet${animal.soundFile ? '' : ' species-sheet--no-audio'}`}>
          <header className="species-sheet-heading">
            <Heading id={`${id}-animal`} className="species-name">{animal.name || 'Ficha sin nombre'}</Heading>
            {animal.scientificName && <p className="species-scientific"><i>{reference?.taxon || animal.scientificName}</i>{reference && ' · especie de referencia'}</p>}
          </header>
          {!!enclosureNumbers.length && <div className="species-visit-enclosures">
            <span>{enclosureNumbers.length === 1 ? 'Recinto' : 'Recintos'}</span>
            <p>{enclosureNumbers.map((n, index) => <span key={n} className="species-enclosure-number">{n}{index < enclosureNumbers.length - 1 && <span className="sr-only">, </span>}</span>)}</p>
          </div>}
          {animal.heroImage && <figure className="species-portrait animal-figure">
            <img src={animalImageSrc(animal.heroImage)} alt={animal.imageIsPlaceholder ? 'Imagen provisional de otra especie, pendiente de sustitución' : animal.imageAlt || `Representación de ${animal.name.toLowerCase()} en su entorno natural`} width={960} height={720} fetchPriority={preview ? 'auto' : 'high'} />
            {animal.imageIsPlaceholder
              ? <figcaption>Imagen provisional reutilizada. No representa a {animal.name.toLowerCase()}.</figcaption>
              : animal.imageCredit && <figcaption>Foto de referencia: {animal.imageCredit}
                {animal.imageSourceUrl && <> · <a href={animal.imageSourceUrl} className="underline" target="_blank" rel="noreferrer">Fuente</a></>}
                {animal.imageLicenseUrl && <> · <a href={animal.imageLicenseUrl} className="underline" target="_blank" rel="noreferrer">Licencia</a></>}
              </figcaption>}
          </figure>}
          {children && <div className="species-visit-status">
            <span className="species-meta-label">Estado de la visita</span>
            {children}
          </div>}
          {animal.soundFile && <div className="species-audio">
            <span className="species-meta-label">Escuchar guía</span>
            <AnimalSound key={animal.slug} src={animal.soundFile} label={animal.soundLabel || `Sonido de ${animal.name.toLowerCase()}`} accentHex="var(--site-forest-muted)" />
            {animal.soundIsPlaceholder && <p className="species-resource-note">Audio provisional reutilizado de otra especie. No es una grabación de {animal.name.toLowerCase()}.</p>}
          </div>}
          <dl className="species-conservation">
            <div>
              <dt className="species-meta-label">{reference ? 'Clasificación UICN de la especie de referencia' : 'Clasificación UICN'}</dt>
              <dd>
                {reference?.label || classification || 'Pendiente de clasificación'}
                {reference && <span className="species-conservation-reference">
                  <i>{reference.taxon}</i><br />
                  No identifica al ejemplar del zoológico.<br />
                  <a href={reference.source} target="_blank" rel="noreferrer">Fuente: Lista Roja UICN</a>
                </span>}
              </dd>
            </div>
          </dl>
          <div className="species-summary">
            <p className="species-description">{animal.description}</p>
            {animal.identificationNote && <p className="species-identification">{animal.identificationNote}</p>}
          </div>
        </div>
      </div>
    </section>
    <div className="species-container species-content">
      {!!animal.stats.length && <section className="species-key-data" aria-labelledby={`${id}-stats`}>
        <h2 id={`${id}-stats`}>Datos clave.</h2>
        <dl className="species-stats">{animal.stats.map((stat, i) => <div key={i}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}</dl>
      </section>}
      {(!!animal.habitat.length || !!animal.diet.length) && <section aria-label="Hábitat y alimentación" className="species-environment">
        {!!animal.habitat.length && <div><h2>Hábitat</h2><ul>{animal.habitat.map((item, i) => <li key={i}>{item}</li>)}</ul></div>}
        {!!animal.diet.length && <div><h2>Alimentación</h2><ul>{animal.diet.map((item, i) => <li key={i}>{item}</li>)}</ul></div>}
      </section>}
      <SpeciesDistribution key={animal.slug} animal={animal} />
      {!!animal.facts.length && <section className="species-curiosities" aria-labelledby={`${id}-facts`}>
        <h2 id={`${id}-facts`}>¿Sabías que…?</h2>
        <div className="species-facts">{animal.facts.map((fact, i) => <FlipFact key={i} fact={fact} />)}</div>
      </section>}
      {!!animal.quiz.length && <section className="species-challenge" aria-labelledby={`${id}-quiz`}>
        <div className="species-challenge-heading">
          <h2 id={`${id}-quiz`}>Pon a prueba<br /> lo aprendido.</h2>
          <p>Responde {animal.quiz.length} preguntas sobre esta especie.</p>
        </div>
        <Quiz key={`${animal.slug}-${version}`} questions={animal.quiz} accentHex="var(--site-forest-muted)" />
      </section>}
    </div>
  </article>
}
