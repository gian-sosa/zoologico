import { birdProfiles } from './profiles/birds.ts'
import { mammalProfiles } from './profiles/mammals.ts'
import { otherProfiles } from './profiles/other.ts'
import { createAnimal } from './profiles/profile.ts'

export const additionalAnimals = [...mammalProfiles, ...birdProfiles, ...otherProfiles].map(createAnimal)
