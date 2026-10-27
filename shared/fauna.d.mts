import type { SpeciesRecord, EnclosureRecord, VisitState } from '../src/features/catalog/catalog.types'
export const VISIT_STATES: Record<VisitState,string>
export const PUBLICATIONS: string[]
export function mediaSource(value?: string, kind?: 'image'|'audio'): string
export function validateSpecies(raw: unknown): Omit<SpeciesRecord,'version'>
export function validateEnclosure(raw: unknown): Omit<EnclosureRecord,'version'>
export function visitState(species: Pick<SpeciesRecord,'enclosureIds'|'visitStatus'>, enclosures: Pick<EnclosureRecord,'id'|'status'>[], verified?:boolean): VisitState
