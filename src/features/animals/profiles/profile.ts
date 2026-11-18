import type { Animal } from '../animals.data'
import { conservationFields } from '../conservation.data.ts'

/** Una idea, su explicación y tres respuestas: la primera es la correcta. */
export type LearningPoint = readonly [title: string, detail: string, question: string, correct: string, other: string, another: string]

export interface AnimalProfile {
  slug: string
  name: string
  aliases?: string[]
  scientificName: string
  identificationNote?: string
  tagline: string
  description: string
  group: string
  activity: string
  reproduction: string
  trait: readonly [string, string]
  habitat: string[]
  diet: string[]
  learning: readonly [LearningPoint, LearningPoint, LearningPoint]
  heroImage?: string
  soundFile?: string
  imageIsPlaceholder?: boolean
  soundIsPlaceholder?: boolean
  soundLabel?: string
  conservationStatus?: string
  statusLevel?: Animal['statusLevel']
}

/** Los recursos prestados se declaran como provisionales, nunca como evidencia de la especie. */
export function createAnimal(profile: AnimalProfile): Animal {
  const { group, activity, reproduction, trait, learning, ...details } = profile
  const conservation = conservationFields(profile.slug)
  return {
    ...details,
    conservationStatus: profile.conservationStatus ?? conservation.conservationStatus,
    statusLevel: profile.statusLevel ?? conservation.statusLevel,
    accentHex: '#0d4a2e',
    accentSoftHex: '#edf1e7',
    heroImage: profile.heroImage ?? '/vizcacha.png',
    soundFile: profile.soundFile ?? '/vizcacha.mp3',
    imageIsPlaceholder: profile.imageIsPlaceholder ?? true,
    soundIsPlaceholder: profile.soundIsPlaceholder ?? true,
    soundLabel: profile.soundLabel ?? (profile.soundIsPlaceholder === false
      ? `Sonido de ${profile.name.toLowerCase()}`
      : 'Audio provisional de referencia; no corresponde necesariamente a esta especie'),
    stats: [
      { label: 'Grupo', value: group },
      { label: 'Actividad', value: activity },
      { label: 'Reproducción', value: reproduction },
      { label: trait[0], value: trait[1] },
    ],
    facts: learning.map(([title, detail]) => ({ title, detail })),
    quiz: learning.map(([, explanation, question, correct, other, another], index) => {
      const options = [correct, other, another]
      // Alternar la posición de la respuesta sin introducir aleatoriedad al renderizar.
      const correctIndex = index % options.length
      for (let i = 0; i < correctIndex; i++) options.unshift(options.pop()!)
      return { question, options, correctIndex, explanation }
    }),
  }
}
