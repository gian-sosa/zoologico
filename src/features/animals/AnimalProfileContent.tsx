import { useId } from 'react'
import type { ReactNode } from 'react'
import type { Animal } from './animals.data'
import { animalImageSrc } from './animals.media'
import AnimalSound from '../../components/AnimalSound'
import FlipFact from '../../components/FlipFact'
import Quiz from '../../components/Quiz'

/** Contenido compartido por la ficha pública y su previsualización administrativa. */
export default function AnimalProfileContent({ animal, version = 0, children, preview = false }: {
  animal: Animal
  version?: number
  children?: ReactNode
  preview?: boolean
}) {
  const id = useId()
  const Heading = preview ? 'h3' : 'h1'
  return <>
    <section className="inner-container animal-intro" aria-labelledby={`${id}-animal`}>
      <div className="animal-intro-copy">
        <Heading id={`${id}-animal`}>{animal.name || 'Ficha sin nombre'}</Heading>
        {children}
        <p className="animal-scientific">{animal.scientificName}</p>
        <p className="animal-description">{animal.description}</p>
        {animal.identificationNote && <p className="mt-5 text-muted-foreground"><strong>Identificación por confirmar.</strong> {animal.identificationNote}</p>}
        <p className="animal-status">Estado de conservación<strong>{animal.conservationStatus}</strong></p>
        {animal.soundFile && <AnimalSound key={animal.slug} src={animal.soundFile} label={animal.soundLabel || `Sonido de ${animal.name.toLowerCase()}`} accentHex="#0d4a2e" />}
        {animal.soundIsPlaceholder && <p className="mt-3 text-sm text-muted-foreground">Audio provisional reutilizado de otra especie. No es una grabación de {animal.name.toLowerCase()}.</p>}
      </div>
      {animal.heroImage && <figure className="animal-figure">
        <img src={animalImageSrc(animal.heroImage)} alt={animal.imageIsPlaceholder ? 'Imagen provisional de otra especie, pendiente de sustitución' : animal.imageAlt || `Representación de ${animal.name.toLowerCase()} en su entorno natural`} width={960} height={720} fetchPriority={preview ? 'auto' : 'high'} />
        <figcaption>{animal.imageIsPlaceholder ? `Imagen provisional reutilizada. No representa a ${animal.name.toLowerCase()}.` : `${animal.name} · Imagen ilustrativa del catálogo`}</figcaption>
      </figure>}
    </section>
    <div className="inner-container animal-content space-y-14">
      {!!animal.images?.length && <section aria-labelledby={`${id}-gallery`}>
        <h2 id={`${id}-gallery`} className="text-3xl">Galería</h2>
        <div className="animal-gallery mt-6">{animal.images.map((image, i) => <figure key={i}><img src={image.src} alt={image.alt} loading="lazy" width={960} height={720} />{image.caption && <figcaption>{image.caption}</figcaption>}</figure>)}</div>
      </section>}
      {!!animal.stats.length && <section aria-labelledby={`${id}-stats`}>
        <h2 id={`${id}-stats`} className="text-3xl">Datos clave</h2>
        <dl className="animal-stats mt-6 grid grid-cols-2 lg:grid-cols-4">{animal.stats.map((stat, i) => <div key={i}><dt className="text-muted-foreground">{stat.label}</dt><dd className="mt-2 font-heading text-xl font-semibold sm:text-2xl">{stat.value}</dd></div>)}</dl>
      </section>}
      {(!!animal.habitat.length || !!animal.diet.length) && <section aria-label="Hábitat y alimentación" className="animal-habitat grid gap-8 sm:grid-cols-2">
        {!!animal.habitat.length && <div><h2>Hábitat</h2><ul className="mt-4">{animal.habitat.map((item, i) => <li key={i}>{item}</li>)}</ul></div>}
        {!!animal.diet.length && <div><h2>Alimentación</h2><ul className="mt-4">{animal.diet.map((item, i) => <li key={i}>{item}</li>)}</ul></div>}
      </section>}
      {!!animal.facts.length && <section aria-labelledby={`${id}-facts`}>
        <h2 id={`${id}-facts`} className="text-3xl">¿Sabías que…?</h2>
        <p className="mt-3 text-muted-foreground">Toca cada dato curioso para descubrir más sobre esta especie.</p>
        <div className="mt-6 grid gap-6 sm:grid-cols-3">{animal.facts.map((fact, i) => <FlipFact key={i} fact={fact} />)}</div>
      </section>}
      {!!animal.quiz.length && <section aria-labelledby={`${id}-quiz`}>
        <h2 id={`${id}-quiz`} className="text-3xl">Pon a prueba lo aprendido</h2>
        <p className="mb-6 mt-3 text-muted-foreground">Responde {animal.quiz.length} preguntas sobre esta especie.</p>
        <Quiz key={`${animal.slug}-${version}`} questions={animal.quiz} accentHex="#0d4a2e" />
      </section>}
    </div>
  </>
}
